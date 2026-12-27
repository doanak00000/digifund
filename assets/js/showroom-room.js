/* ==========================================================================
   DIGIFUND Tech Center · 3D showroom: cleanroom detail (showroom.html)
   Lobby reception and gowning area, air-shower interlock lights, pipe chase,
   cable trays, wall coving, viewing windows, safety props and soft contact
   shadows. Everything is procedural; signage is English, as in real fabs.
   ========================================================================== */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";

const FONT = '"Geist", "Segoe UI", system-ui, sans-serif';
const DISPLAY = '"Be Vietnam Pro", "Geist", "Segoe UI", sans-serif';
const RED = 0xff3b30, GREEN = 0x22c55e;

// ctx: scene, M (shared materials), box/plane/canvasTex helpers from showroom.js,
// H/W hall size, DOOR half width, bays [{ s, zc, z0 }], small (phone tier)
export function addCleanroom({ scene, M, box, plane, canvasTex, H, DOOR, bays, small }) {
    const painters = [];   // canvas text waits for the web fonts
    const textPlane = (w, h, pw, ph, draw, x, y, z, ry = 0) => {
        const mat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true });
        const m = plane(w, h, mat);
        m.position.set(x, y, z); m.rotation.y = ry;
        painters.push(() => { mat.map = canvasTex(pw, ph, draw); mat.needsUpdate = true; });
        return m;
    };
    const glow = (c) => new THREE.MeshBasicMaterial({ color: c, toneMapped: false });
    const mesh = (geo, mat, x, y, z, parent = scene) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); parent.add(m); return m; };
    const face = (s) => (s < 0 ? Math.PI / 2 : -Math.PI / 2);   // turns a +z plane on wall side s toward the aisle

    /* soft contact shadows: one radial blob texture, a plane under each object */
    const blobMat = new THREE.MeshBasicMaterial({
        transparent: true, depthWrite: false,
        map: canvasTex(128, 128, (g, s) => {
            const r = g.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
            r.addColorStop(0, "rgba(20,32,52,0.5)"); r.addColorStop(0.55, "rgba(20,32,52,0.22)"); r.addColorStop(1, "rgba(20,32,52,0)");
            g.fillStyle = r; g.fillRect(0, 0, s, s);
        }),
    });
    const shadow = (w, d, x, z) => { const m = plane(w * 1.4, d * 1.4, blobMat); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.0065, z); m.renderOrder = 1; };

    /* ---------------- lobby: reception (right) */
    const desk = new THREE.Group();
    const T0 = -Math.PI / 4 - Math.PI / 3, TL = (2 * Math.PI) / 3;   // arc opens toward the room centre
    const deskMat = M.white.clone(); deskMat.side = THREE.DoubleSide;
    mesh(new THREE.CylinderGeometry(1.1, 1.1, 1.04, 40, 1, true, T0, TL), deskMat, 0, 0.52, 0, desk);
    const top = mesh(new THREE.RingGeometry(0.85, 1.18, 40, 1, T0 - Math.PI / 2, TL), M.dark, 0, 1.05, 0, desk);
    top.rotation.x = -Math.PI / 2;
    mesh(new THREE.CylinderGeometry(1.112, 1.112, 0.025, 40, 1, true, T0, TL), glow(0x3b82f6), 0, 0.1, 0, desk);
    desk.position.set(3.4, 0, 9.0);
    scene.add(desk);
    const a = -Math.PI / 4;
    textPlane(0.9, 0.2, 512, 112, (g, w, h) => {
        g.clearRect(0, 0, w, h);
        g.fillStyle = "#0b1b3a"; g.font = `800 64px ${DISPLAY}`; g.textBaseline = "middle"; g.textAlign = "center";
        g.fillText("DIGIFUND", w / 2, h / 2 + 4);
    }, 3.4 + 1.115 * Math.sin(a), 0.66, 9.0 + 1.115 * Math.cos(a), a);
    shadow(2.2, 2.2, 3.2, 9.2);

    // welcome screen on the front wall
    box(1.42, 0.84, 0.05, M.dark, 2.85, 1.75, 6.63);
    textPlane(1.34, 0.76, 640, 362, (g, w, h) => {
        const bg = g.createLinearGradient(0, 0, w, h); bg.addColorStop(0, "#0b1b3a"); bg.addColorStop(1, "#1d3f8f");
        g.fillStyle = bg; g.fillRect(0, 0, w, h);
        g.fillStyle = "#93c5fd"; g.font = `500 30px ${FONT}`; g.textBaseline = "top"; g.fillText("Welcome to", 40, 60);
        g.fillStyle = "#ffffff"; g.font = `800 58px ${DISPLAY}`; g.fillText("DIGIFUND", 40, 104);
        g.fillStyle = "#60a5fa"; g.fillText("TECH CENTER", 40, 168);
        g.fillStyle = "#bfdbfe"; g.font = `500 24px ${FONT}`; g.fillText("ISO 5–7 cleanroom showroom", 40, 262);
        g.fillStyle = "#22c55e"; g.beginPath(); g.arc(48, 318, 7, 0, 6.3); g.fill();
        g.fillStyle = "#bbf7d0"; g.font = `500 20px ${FONT}`; g.fillText("Open · 08:00–17:30", 64, 306);
    }, 2.85, 1.75, 6.66);

    /* ---------------- lobby: gowning area (left) */
    const suitMat = new THREE.MeshStandardMaterial({ color: 0xf5f8fc, roughness: 0.85 });
    [-5.75, -3.25].forEach((x) => box(0.04, 2.1, 0.04, M.steel, x, 1.05, 6.95));
    const rail = mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.5, 10), M.steel, -4.5, 2.08, 6.95); rail.rotation.z = Math.PI / 2;
    [-5.1, -4.5, -3.9].forEach((x) => {
        mesh(new THREE.CapsuleGeometry(0.17, 0.85, 4, 12), suitMat, x, 1.3, 6.98);                 // body
        mesh(new THREE.SphereGeometry(0.12, 16, 12), suitMat, x, 1.92, 6.98);                        // hood
        [-1, 1].forEach((k) => {                                                                     // sleeves
            const s = mesh(new THREE.CapsuleGeometry(0.055, 0.55, 3, 8), suitMat, x + k * 0.21, 1.45, 6.98);
            s.rotation.z = k * 0.12;
        });
        mesh(new THREE.TorusGeometry(0.05, 0.008, 6, 16, Math.PI), M.steel, x, 2.06, 6.95);         // hanger hook
    });
    shadow(2.6, 0.5, -4.5, 7.0);
    // crossover bench
    box(3.0, 0.06, 0.42, M.white, -4.1, 0.46, 8.4);
    box(2.9, 0.4, 0.26, M.white, -4.1, 0.22, 8.4);
    box(2.92, 0.02, 0.28, glow(0x3b82f6), -4.1, 0.03, 8.4);
    shadow(3.0, 0.5, -4.1, 8.4);
    // glove & mask dispenser
    box(0.5, 0.3, 0.12, M.white, -2.55, 1.3, 6.66);
    [[0x3b82f6, -0.15], [0x60a5fa, 0], [0xe2e8f0, 0.15]].forEach(([c, dx]) =>
        box(0.12, 0.08, 0.01, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }), -2.55 + dx, 1.28, 6.725));
    // sticky mat in front of the air shower
    const mat = plane(2.4, 0.9, new THREE.MeshStandardMaterial({ color: 0x9fd3e8, roughness: 0.9 }));
    mat.rotation.x = -Math.PI / 2; mat.position.set(0, 0.0055, 7.1);

    /* ---------------- gauges by the air-shower door */
    textPlane(0.62, 0.2, 310, 100, (g, w, h) => {
        g.fillStyle = "#0b1b3a"; g.beginPath(); g.roundRect(0, 0, w, h, 12); g.fill();
        g.fillStyle = "#ffffff"; g.font = `700 36px ${DISPLAY}`; g.textBaseline = "middle"; g.fillText("ISO 7", 18, 36);
        g.fillStyle = "#93c5fd"; g.font = `500 20px ${FONT}`; g.fillText("GOWNING AREA", 18, 74);
    }, -1.9, 2.18, 6.62);
    box(0.3, 0.3, 0.04, M.steel, -1.9, 1.72, 6.62);
    textPlane(0.26, 0.26, 256, 256, (g, s) => {                      // magnehelic differential-pressure gauge
        g.clearRect(0, 0, s, s);
        g.fillStyle = "#ffffff"; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 4, 0, 6.3); g.fill();
        g.strokeStyle = "#0b1b3a"; g.lineWidth = 3;
        for (let k = 0; k <= 10; k++) {
            const t = Math.PI * (0.75 + k * 0.15);
            g.beginPath(); g.moveTo(s / 2 + Math.cos(t) * 96, s / 2 + Math.sin(t) * 96); g.lineTo(s / 2 + Math.cos(t) * (k % 5 ? 108 : 114), s / 2 + Math.sin(t) * (k % 5 ? 108 : 114)); g.stroke();
        }
        g.strokeStyle = "#16a34a"; g.lineWidth = 8; g.beginPath(); g.arc(s / 2, s / 2, 86, Math.PI * 1.4, Math.PI * 1.85); g.stroke();
        g.fillStyle = "#0b1b3a"; g.font = `600 22px ${FONT}`; g.textAlign = "center"; g.fillText("ΔP  Pa", s / 2, s / 2 + 58);
        const n = Math.PI * 1.62;
        g.strokeStyle = "#dc2626"; g.lineWidth = 5; g.beginPath(); g.moveTo(s / 2, s / 2); g.lineTo(s / 2 + Math.cos(n) * 96, s / 2 + Math.sin(n) * 96); g.stroke();
        g.fillStyle = "#0b1b3a"; g.beginPath(); g.arc(s / 2, s / 2, 10, 0, 6.3); g.fill();
    }, -1.9, 1.72, 6.645);
    box(0.4, 0.3, 0.06, M.white, 1.78, 1.38, 6.63);                   // particle counter
    textPlane(0.34, 0.22, 340, 220, (g, w, h) => {
        g.fillStyle = "#0b1b3a"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#93c5fd"; g.font = `600 20px ${FONT}`; g.textBaseline = "top"; g.fillText("PARTICLE COUNTER", 18, 16);
        g.fillStyle = "#ffffff"; g.font = `700 38px ${DISPLAY}`; g.fillText("0.5 µm: 2", 18, 56);
        g.fillStyle = "#bfdbfe"; g.font = `500 20px ${FONT}`; g.fillText("particles / ft³", 18, 104);
        g.fillStyle = "#22c55e"; g.font = `700 30px ${DISPLAY}`; g.fillText("ISO 5 ✓", 18, 150);
    }, 1.78, 1.38, 6.665);

    /* ---------------- air-shower interlock: red while the jets run, green to pass */
    const lights = [6.64, 3.64].map((z) => {
        box(0.2, 0.1, 0.04, M.dark, 0, 2.5, z - 0.02);
        return mesh(new THREE.BoxGeometry(0.15, 0.06, 0.01), glow(GREEN), 0, 2.5, z + 0.005).material;
    });
    textPlane(1.7, 0.374, 800, 176, (g, w, h) => {
        g.fillStyle = "#0b1b3a"; g.beginPath(); g.roundRect(0, 0, w, h, 16); g.fill();
        g.fillStyle = "#2563eb"; g.beginPath(); g.roundRect(14, 14, 170, h - 28, 12); g.fill();
        g.fillStyle = "#ffffff"; g.font = `800 54px ${DISPLAY}`; g.textBaseline = "middle"; g.textAlign = "center"; g.fillText("ISO 5", 99, h / 2 + 2);
        g.textAlign = "left"; g.font = `700 46px ${DISPLAY}`; g.fillText("CLEANROOM", 214, 62);
        g.fillStyle = "#bfdbfe"; g.font = `500 28px ${FONT}`; g.fillText("Bunny suit · Gloves · Mask · Goggles", 214, 122);
    }, 0, 2.78, 3.62);

    /* ---------------- cleanroom shell: coving, pipe chase */
    const Z0 = 3.4, Z1 = -39.9, LEN = Z0 - Z1, ZC = (Z0 + Z1) / 2;
    const coveMat = M.white.clone(); coveMat.side = THREE.DoubleSide;
    [-1, 1].forEach((s) => {
        const c = mesh(new THREE.CylinderGeometry(0.1, 0.1, LEN, 8, 1, true, s > 0 ? 0 : -Math.PI / 2, Math.PI / 2), coveMat, s * 6.9, 0.1, ZC);
        c.rotation.x = Math.PI / 2;
        [3.2, 3.31, 3.42].forEach((y) => { const p = mesh(new THREE.CylinderGeometry(0.028, 0.028, LEN, 12), M.steel, s * 6.9, y, ZC); p.rotation.x = Math.PI / 2; });
    });
    // gas labels on the pipes, near each partition
    const GAS = [["N₂", "#facc15", "#422006", 3.2], ["CDA", "#38bdf8", "#082f49", 3.31], ["PCW", "#4ade80", "#052e16", 3.42]];
    const labelZ = bays.map((b) => b.z0 + 4.0);
    GAS.forEach(([name, bg, fg, y]) => {
        const lm = new THREE.MeshBasicMaterial({ toneMapped: false });
        painters.push(() => {
            lm.map = canvasTex(256, 64, (g, w, h) => {
                g.fillStyle = bg; g.fillRect(0, 0, w, h);
                g.fillStyle = fg; g.font = `700 40px ${DISPLAY}`; g.textBaseline = "middle"; g.fillText(name, 18, h / 2 + 2);
                g.beginPath(); g.moveTo(w - 70, 20); g.lineTo(w - 24, h / 2); g.lineTo(w - 70, h - 20); g.fill();
            });
            lm.needsUpdate = true;
        });
        const inst = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.3, 0.075), lm, labelZ.length * 2);
        const o = new THREE.Object3D();
        let k = 0;
        labelZ.forEach((z) => [-1, 1].forEach((s) => {
            o.position.set(s * 6.86, y, z); o.rotation.set(0, face(s), 0); o.updateMatrix();
            inst.setMatrixAt(k++, o.matrix);
        }));
        scene.add(inst);
    });

    /* ---------------- per bay: viewing window, safety props, signal tower */
    const fabTex = canvasTex(512, 352, (g, w, h) => {          // dim fab corridor seen through the glass
        const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#0d1a33"); bg.addColorStop(1, "#18284a");
        g.fillStyle = bg; g.fillRect(0, 0, w, h);
        g.strokeStyle = "rgba(96,165,250,0.25)"; g.lineWidth = 2;
        for (let k = -6; k <= 6; k++) { g.beginPath(); g.moveTo(w / 2, h * 0.45); g.lineTo(w / 2 + k * 90, h); g.stroke(); }
        for (let k = 0; k < 7; k++) {                             // tool silhouettes with status LEDs
            const x = 20 + k * 72, th = 90 + (k % 3) * 26;
            g.fillStyle = "#24365c"; g.fillRect(x, h * 0.62 - th, 56, th);
            g.fillStyle = k % 3 ? "#22c55e" : "#f59e0b"; g.fillRect(x + 40, h * 0.62 - th - 10, 6, 10);
        }
        g.fillStyle = "rgba(147,197,253,0.6)";
        for (let k = 0; k < 9; k++) g.fillRect(10 + k * 58, 18, 36, 5);
    });
    const fabMat = new THREE.MeshBasicMaterial({ map: fabTex, toneMapped: false });
    const stripeTex = canvasTex(128, 16, (g, w, h) => {
        g.fillStyle = "#facc15"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#111827";
        for (let x = -h; x < w; x += 32) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 16, h); g.lineTo(x + 32, 0); g.lineTo(x + 16, 0); g.fill(); }
    });
    stripeTex.wrapS = THREE.RepeatWrapping; stripeTex.repeat.set(10, 1);
    const tape = new THREE.MeshBasicMaterial({ map: stripeTex });
    const towerMats = { r: glow(0x5b1a1a), y: glow(0x5a4310), g: glow(GREEN) };
    const red = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.35, metalness: 0.2 });
    const yellow = new THREE.MeshStandardMaterial({ color: 0xfacc15, roughness: 0.5 });
    const foupMat = new THREE.MeshStandardMaterial({ color: 0x8a95a5, roughness: 0.25, metalness: 0.1, transparent: true, opacity: 0.85 });

    bays.forEach(({ s, zc, z0 }, i) => {
        const o = -s;                       // the side opposite the shelves holds the tool and bench
        // viewing window into the fab
        const wz = zc + 4.05;
        box(0.04, 1.22, 1.72, M.steel, o * 6.98, 1.6, wz);
        const win = plane(1.6, 1.1, fabMat); win.position.set(o * 6.955, 1.6, wz); win.rotation.y = face(o);
        const gl = plane(1.6, 1.1, M.glass); gl.position.set(o * 6.95, 1.6, wz); gl.rotation.y = face(o); gl.renderOrder = 2;

        // hazard tape around the tool footprint (tool: 1.3 × 1.0 m at o*6.2, zc-1.2)
        const tx = o * 6.2, tz = zc - 1.2, hw = 0.75, hd = 0.7;
        [[0, -hd, 2 * hw, false], [0, hd, 2 * hw, false], [-hw, 0, 2 * hd, true]].forEach(([dx, dz, len, alongZ]) => {
            const p = plane(len, 0.06, tape); p.rotation.x = -Math.PI / 2; if (alongZ) p.rotation.z = Math.PI / 2;
            p.position.set(tx + o * dx, 0.0075, tz + dz);
        });
        shadow(1.3, 1.0, tx, tz);
        shadow(0.7, 2.0, o * 6.3, zc + 1.4);   // bench
        shadow(1.1, 1.1, s * 5.95, z0 + 2.45); // display case
        shadow(0.6, 4.9, s * 6.55, zc);        // shelving

        // signal tower on the tool
        box(0.02, 0.12, 0.02, M.steel, o * 6.55, 2.16, tz - 0.35);
        [["r", 2.25], ["y", 2.32], ["g", 2.39]].forEach(([c, y]) => mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.065, 16), towerMats[c], o * 6.55, y, tz - 0.35));

        // emergency-off button and CO₂ extinguisher by the tool
        box(0.02, 0.22, 0.22, yellow, o * 6.985, 1.35, zc - 2.3);
        const emo = mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 20), red, o * 6.955, 1.35, zc - 2.3); emo.rotation.z = Math.PI / 2;
        mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.52, 20), red, o * 6.72, 0.28, zc - 2.7);
        mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.1, 12), M.dark, o * 6.72, 0.59, zc - 2.7);
        shadow(0.2, 0.2, o * 6.72, zc - 2.7);

        // wafer cart with FOUPs near two of the bays (skipped on phones)
        if (small || (i !== 0 && i !== 3)) return;
        const cart = new THREE.Group();
        [0.25, 0.88].forEach((y) => box(0.9, 0.03, 0.55, M.steel, 0, y, 0, cart));
        [[-0.42, -0.25], [-0.42, 0.25], [0.42, -0.25], [0.42, 0.25]].forEach(([x, z]) => {
            box(0.025, 0.86, 0.025, M.steel, x, 0.5, z, cart);
            mesh(new THREE.SphereGeometry(0.04, 10, 8), M.dark, x, 0.04, z, cart);
        });
        [-0.2, 0.2].forEach((x) => {
            mesh(new RoundedBoxGeometry(0.34, 0.32, 0.33, 3, 0.04), foupMat, x, 1.06, 0, cart);
            box(0.16, 0.03, 0.06, M.dark, x, 1.235, 0, cart);
        });
        cart.position.set(s * 3.6, 0, z0 + 4.7); cart.rotation.y = 0.15 * s;
        scene.add(cart);
        shadow(0.9, 0.55, s * 3.6, z0 + 4.7);
    });

    return {
        paint: () => painters.forEach((f) => f()),
        update(time, airBurst) {
            const c = airBurst > 0 ? RED : GREEN;
            lights.forEach((m) => m.color.setHex(c));
            towerMats.g.color.setHex(GREEN).multiplyScalar(0.55 + 0.45 * (0.5 + 0.5 * Math.sin(time * 2.4)));
        },
    };
}
