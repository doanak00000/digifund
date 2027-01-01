/* ==========================================================================
   Tour guide robot for the 3D showroom.
   Uses the CC0 "RobotExpressive" model (Tomás Laulhé, via three.js examples),
   hosted locally in assets/models/ (~450 KB, one skinned mesh, 14 animations),
   so nothing heavy is built procedurally and nothing external is fetched.
   The robot walks a couple of metres ahead of the camera, waves on arrival
   and talks through a speech bubble (+ optional spoken narration).
   If the model fails to load the tour simply runs without a guide.
   ========================================================================== */

import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

const UP = new THREE.Vector3(0, 1, 0);
const HEIGHT = 1.15;                     // metres, after normalising the model

export function createGuide(scene, camera, { url, reduceMotion, getLang, onReady }) {
    const g = { ready: false };
    const root = new THREE.Group();
    root.visible = false;
    scene.add(root);

    // speech bubble (DOM, so text stays crisp and selectable by screen readers)
    const bubble = document.createElement("div");
    bubble.className = "sr-guide";
    bubble.setAttribute("role", "status");
    bubble.hidden = true;
    bubble.innerHTML = '<b class="sr-guide__name">Dig</b><p class="sr-guide__text"></p>';
    document.body.appendChild(bubble);
    const textEl = bubble.querySelector("p");

    let mixer, actions = {}, current = null, emoteT = 0, hideT = 0, speakOn = false;
    const pos = new THREE.Vector3(), target = new THREE.Vector3(), fwd = new THREE.Vector3(), right = new THREE.Vector3();
    const head = new THREE.Vector3();
    let yaw = 0, placed = false;

    function play(name, { once = false, fade = 0.3 } = {}) {
        const a = actions[name];
        if (!a || a === current) return;
        a.reset();
        a.setLoop(once ? THREE.LoopOnce : THREE.LoopRepeat, Infinity);
        a.clampWhenFinished = once;
        a.enabled = true;
        a.fadeIn(fade).play();
        if (current) current.fadeOut(fade);
        current = a;
    }

    new GLTFLoader().load(url, (gltf) => {
        const model = gltf.scene;
        model.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(model);
        const k = HEIGHT / Math.max(0.0001, box.max.y - box.min.y);
        model.scale.multiplyScalar(k);
        model.position.y -= box.min.y * k;       // feet on the floor
        model.traverse((o) => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; } });
        root.add(model);
        mixer = new THREE.AnimationMixer(model);
        gltf.animations.forEach((c) => { actions[c.name] = mixer.clipAction(c); });
        mixer.addEventListener("finished", (e) => { e.action.fadeOut(0.3); current = null; play("Idle"); });
        play("Idle");
        g.ready = true;
        if (onReady) onReady();
    }, undefined, (e) => console.warn("guide model failed", e));

    /* ------------ speech */
    function speak(text) {
        if (!speakOn || !("speechSynthesis" in window)) return;
        speechSynthesis.cancel();
        const u = new SpeechSynthesisUtterance(text);
        u.lang = getLang() === "en" ? "en-US" : "vi-VN";
        u.rate = 1.02;
        speechSynthesis.speak(u);
    }
    g.say = (text) => {
        if (!g.ready) return;
        textEl.textContent = text;
        bubble.hidden = false;
        bubble.classList.add("is-on");
        clearTimeout(hideT);
        hideT = setTimeout(() => bubble.classList.remove("is-on"), 9000);
        speak(text);
    };
    g.setVoice = (on) => { speakOn = on; if (!on && "speechSynthesis" in window) speechSynthesis.cancel(); else if (on) speak(textEl.textContent); };
    g.hush = () => { bubble.classList.remove("is-on"); if ("speechSynthesis" in window) speechSynthesis.cancel(); };

    /* ------------ one-shot gesture when the camera arrives somewhere */
    g.emote = (name) => { if (g.ready && actions[name] && !reduceMotion) { play(name, { once: true }); emoteT = 2.2; } };

    /* ------------ per-frame */
    // side: sideways offset in metres (+ right of the view); the tour passes a negative one in the bays, where the shelves sit on the right
    g.update = (dt, camP, camT, moving, side = 1.4, ahead = 4.6) => {
        if (!g.ready) return;
        fwd.copy(camT).sub(camP); fwd.y = 0;
        if (fwd.lengthSq() < 1e-4) fwd.set(0, 0, -1); else fwd.normalize();
        right.crossVectors(fwd, UP);
        // further ahead so the whole robot is in frame; tucked nearer the middle on portrait screens
        target.copy(camP).addScaledVector(fwd, ahead).addScaledVector(right, camera.aspect < 1 ? side * 0.35 : side); target.y = 0;
        if (!placed) { pos.copy(target); placed = true; root.visible = true; }

        const px = pos.x, pz = pos.z;
        const a = 1 - Math.exp(-dt * 3.2);
        pos.lerp(target, a);
        const speed = Math.hypot(pos.x - px, pos.z - pz) / Math.max(dt, 1e-3);

        // face the direction of travel while walking, otherwise turn to the visitor
        let want;
        if (speed > 0.35) want = Math.atan2(pos.x - px, pos.z - pz);
        else want = Math.atan2(camP.x - pos.x, camP.z - pos.z) - 0.35;
        let d = want - yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
        yaw += d * Math.min(1, dt * 5);

        root.position.copy(pos);
        root.rotation.y = yaw;

        emoteT = Math.max(0, emoteT - dt);
        if (emoteT === 0 && current !== actions.Wave) {
            if (speed > 0.35) play("Walking", { fade: 0.2 });
            else if (!current || current === actions.Walking) play("Idle");
        } else if (speed > 0.8 && emoteT > 0) { emoteT = 0; }      // walked off mid-gesture
        mixer.update(dt * (current === actions.Walking ? Math.min(1.6, 0.6 + speed * 0.5) : 1));

        if (moving) bubble.classList.remove("is-on");
        if (!bubble.hidden && bubble.classList.contains("is-on")) {
            const w = innerWidth, h = innerHeight, bw = Math.min(300, w - 24);
            head.copy(pos); head.y = HEIGHT + 0.25; head.project(camera);
            const hx = (head.x * 0.5 + 0.5) * w, hy = (-head.y * 0.5 + 0.5) * h;
            let x, y, tail;
            const panel = document.getElementById("srPanel");
            if (w > 720 && side < 0 && panel && !panel.hidden) {
                // bays: park the bubble on the free wall above the info panel, never over the shelves
                const r = panel.getBoundingClientRect();
                x = r.left + bw / 2; y = r.top - 14; tail = bw - 30;
            } else if (w <= 720 && side < 0) {
                // phones in the bays: under the top bar, clear of the shelves
                x = w / 2; y = 64 + bubble.offsetHeight; tail = 0;
            } else {
                x = Math.min(w - bw / 2 - 12, Math.max(bw / 2 + 12, hx)); y = Math.max(70, hy);
                tail = Math.min(bw - 22, Math.max(22, hx - (x - bw / 2)));
            }
            bubble.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) translate(-50%, -100%)`;
            bubble.style.width = bw + "px";
            bubble.style.setProperty("--tail", tail.toFixed(0) + "px");
            bubble.classList.toggle("no-tail", tail === 0);
        }
    };
    return g;
}
