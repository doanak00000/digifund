/* ==========================================================================
   Cleanroom "bunny suit" (coverall + hood + goggles + mask + nitrile gloves + boots).
   One builder used for the hanging suits in the gowning area, the shelf model and the
   operators standing at the process tools. Parts are merged per material, so a whole
   suit costs 5 draw calls. Origin = floor under the feet, front = +z, 1.78 m tall.
   ========================================================================== */

import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

let M = null;
function mats() {
    if (M) return M;
    // woven-fabric bump: fine cross-hatch plus a few soft fold lines
    const c = document.createElement("canvas"); c.width = c.height = 128;
    const g = c.getContext("2d");
    g.fillStyle = "#808080"; g.fillRect(0, 0, 128, 128);
    for (let i = 0; i < 128; i += 2) {
        g.fillStyle = i % 4 ? "#8c8c8c" : "#737373"; g.fillRect(i, 0, 1, 128); g.fillRect(0, i, 128, 1);
    }
    g.strokeStyle = "rgba(0,0,0,0.25)"; g.lineWidth = 3;
    for (let i = 0; i < 4; i++) { g.beginPath(); g.moveTo(10 + i * 34, 0); g.quadraticCurveTo(30 + i * 30, 64, 6 + i * 36, 128); g.stroke(); }
    const bump = new THREE.CanvasTexture(c); bump.wrapS = bump.wrapT = THREE.RepeatWrapping; bump.repeat.set(5, 5);
    M = {
        // roughness 0.91 keeps this material distinct from the plain ones when the hall is baked
        suit: new THREE.MeshStandardMaterial({ color: 0xf4f7fb, roughness: 0.91, metalness: 0.01, bumpMap: bump, bumpScale: 0.8 }),
        glove: new THREE.MeshStandardMaterial({ color: 0x4aa3e8, roughness: 0.42 }),
        dark: new THREE.MeshStandardMaterial({ color: 0x18253a, roughness: 0.16, metalness: 0.35 }),
        mask: new THREE.MeshStandardMaterial({ color: 0xcfe7f6, roughness: 0.8 }),
        trim: new THREE.MeshStandardMaterial({ color: 0x8e99a8, roughness: 0.55, metalness: 0.2 }),
    };
    return M;
}

// pose: "hang" (arms down) or "work" (forearms forward, as if using a tool)
export function makeBunnySuit({ pose = "hang" } = {}) {
    const m = mats();
    const root = new THREE.Group();
    const parts = [];                                   // [geometry, material key, object that carries the transform]
    const add = (geo, key, parent, x = 0, y = 0, z = 0, set) => {
        const o = new THREE.Mesh(geo); o.position.set(x, y, z); if (set) set(o);
        parent.add(o); parts.push([geo, key, o]); return o;
    };

    // torso: lathe profile, squashed front-to-back
    const prof = [[0.001, 0.86], [0.17, 0.9], [0.19, 1.0], [0.17, 1.1], [0.19, 1.25], [0.21, 1.38], [0.16, 1.47], [0.075, 1.53]]
        .map(([r, y]) => new THREE.Vector2(r, y));
    add(new THREE.LatheGeometry(prof, 28), "suit", root, 0, 0, 0, (o) => o.scale.set(1.15, 1, 0.78));
    // legs, ankle elastics, boots
    [-1, 1].forEach((k) => {
        add(new THREE.CylinderGeometry(0.105, 0.068, 0.8, 16), "suit", root, k * 0.085, 0.49, 0, (o) => { o.rotation.z = -k * 0.025; });
        add(new THREE.TorusGeometry(0.07, 0.012, 6, 16), "trim", root, k * 0.1, 0.12, 0, (o) => { o.rotation.x = Math.PI / 2; });
        add(new THREE.BoxGeometry(0.12, 0.1, 0.27), "suit", root, k * 0.1, 0.07, 0.05);
        add(new THREE.BoxGeometry(0.125, 0.03, 0.285), "trim", root, k * 0.1, 0.015, 0.05);
    });
    // arms: shoulder pivot -> upper arm -> elbow pivot -> forearm -> cuff -> glove
    [-1, 1].forEach((k) => {
        const sh = new THREE.Object3D(); sh.position.set(k * 0.225, 1.42, 0); root.add(sh);
        sh.rotation.z = k * (pose === "work" ? 0.06 : 0.14);
        if (pose === "work") sh.rotation.x = -0.55;
        add(new THREE.SphereGeometry(0.07, 14, 10), "suit", sh);
        add(new THREE.CylinderGeometry(0.062, 0.05, 0.3, 14), "suit", sh, 0, -0.15, 0);
        const el = new THREE.Object3D(); el.position.y = -0.3; sh.add(el);
        if (pose === "work") el.rotation.x = -1.0;
        add(new THREE.SphereGeometry(0.05, 12, 8), "suit", el);
        add(new THREE.CylinderGeometry(0.05, 0.044, 0.27, 14), "suit", el, 0, -0.135, 0);
        add(new THREE.TorusGeometry(0.046, 0.011, 6, 14), "trim", el, 0, -0.27, 0, (o) => { o.rotation.x = Math.PI / 2; });
        add(new THREE.CapsuleGeometry(0.042, 0.07, 3, 10), "glove", el, 0, -0.33, 0.005);
        add(new THREE.CapsuleGeometry(0.014, 0.05, 2, 6), "glove", el, -k * 0.04, -0.3, 0.03, (o) => { o.rotation.z = -k * 0.5; });   // thumb
    });
    // hood: shell, shoulder cape, face opening, goggles, mask
    add(new THREE.SphereGeometry(0.125, 24, 18), "suit", root, 0, 1.665, -0.005, (o) => o.scale.set(1, 1.12, 1.08));
    add(new THREE.CylinderGeometry(0.1, 0.205, 0.13, 24), "suit", root, 0, 1.5, 0, (o) => o.scale.set(1.1, 1, 0.8));
    add(new THREE.TorusGeometry(0.087, 0.011, 8, 28), "trim", root, 0, 1.655, 0.1, (o) => o.scale.set(1, 1.2, 1));
    add(new THREE.BoxGeometry(0.17, 0.045, 0.045), "dark", root, 0, 1.68, 0.108);
    add(new THREE.BoxGeometry(0.185, 0.012, 0.05), "trim", root, 0, 1.703, 0.106);
    add(new THREE.SphereGeometry(0.09, 16, 12), "mask", root, 0, 1.615, 0.082, (o) => o.scale.set(1.0, 0.62, 0.62));
    // front zipper and name tag
    add(new THREE.BoxGeometry(0.012, 0.56, 0.012), "trim", root, 0, 1.15, 0.168);
    add(new THREE.BoxGeometry(0.06, 0.03, 0.01), "glove", root, 0.09, 1.3, 0.172);

    // merge by material: 5 draw calls per suit
    root.updateMatrixWorld(true);
    const by = {};
    parts.forEach(([geo, key, o]) => {
        const gg = geo.index ? geo.toNonIndexed() : geo.clone();
        gg.applyMatrix4(o.matrixWorld);
        for (const n of Object.keys(gg.attributes)) if (n !== "position" && n !== "normal" && n !== "uv") gg.deleteAttribute(n);
        (by[key] = by[key] || []).push(gg);
    });
    root.clear();
    Object.entries(by).forEach(([key, list]) => root.add(new THREE.Mesh(mergeGeometries(list), m[key])));
    return root;
}
