/* ==========================================================================
   "Fab" layer of the showroom: what makes the hall read as a working semiconductor
   cleanroom instead of an empty exhibition space.
   - OHT: two overhead-hoist-transport rails with FOUP carriers gliding along the hall
   - ladder-type cable trays above both walls
   - the process tool in every bay gets a chamber window, touch screen, handles, vents and a name plate
   Carriers are InstancedMeshes (2 draw calls); everything else is static and gets baked.
   ========================================================================== */

import * as THREE from "three";
import { makeBunnySuit } from "./showroom-suit.js?v=20261227a";

const TOOLS = ["WAFER INSPECTION", "LITHO TRACK", "DIE BONDER", "PARTICLE COUNTER", "CELL ASSEMBLY"];

export function addFab({ scene, M, box, plane, canvasTex, H, bays, tints, small }) {
    const Z_A = 3.0, Z_B = -38.5, L = Z_A - Z_B, CY = 3.2;
    const dummy = new THREE.Object3D();

    /* ---------------- OHT rails + hangers */
    const RAIL_X = [-3.8, 3.8];
    RAIL_X.forEach((x) => {
        box(0.1, 0.07, L, M.steel, x, CY, (Z_A + Z_B) / 2);
        box(0.05, 0.02, L, M.dark, x, CY - 0.045, (Z_A + Z_B) / 2);
        for (let z = Z_A - 1; z > Z_B; z -= 3) box(0.025, H - CY - 0.03, 0.025, M.steel, x, (H + CY) / 2, z);
    });

    /* ---------------- FOUP carriers: body + hoist grip, 9 per rail */
    const N = small ? 5 : 9;
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0xe8a33d, roughness: 0.35, metalness: 0.05 });
    const doorMat = new THREE.MeshStandardMaterial({ color: 0x2a3446, roughness: 0.5 });
    const body = new THREE.InstancedMesh(new THREE.BoxGeometry(0.3, 0.26, 0.31), bodyMat, N * 2);
    const grip = new THREE.InstancedMesh(new THREE.BoxGeometry(0.14, 0.12, 0.22), doorMat, N * 2);
    body.frustumCulled = grip.frustumCulled = false;      // instances span the whole hall
    scene.add(body, grip);
    const seed = Array.from({ length: N * 2 }, (_, k) => (k * 0.618034) % 1);

    /* ---------------- ladder cable trays + cables */
    [-4.2, 4.2].forEach((x) => {
        box(0.04, 0.05, L, M.steel, x - 0.18, 3.3, (Z_A + Z_B) / 2);
        box(0.04, 0.05, L, M.steel, x + 0.18, 3.3, (Z_A + Z_B) / 2);
        for (let z = Z_A; z > Z_B; z -= 0.45) box(0.36, 0.015, 0.025, M.steel, x, 3.285, z);
        [[-0.09, 0x2563eb], [0, 0xf59e0b], [0.09, 0x64748b]].forEach(([dx, c]) =>
            box(0.04, 0.035, L, new THREE.MeshStandardMaterial({ color: c, roughness: 0.6 }), x + dx, 3.31, (Z_A + Z_B) / 2));
        for (let z = Z_A - 1.5; z > Z_B; z -= 3) box(0.02, H - 3.33, 0.02, M.steel, x, (H + 3.33) / 2, z);
    });

    /* ---------------- process tool detailing, one per bay */
    const glowMats = [], repaint = [];
    // canvas text needs the web fonts: paint now, and again from paint() once they have loaded
    const paintable = (w, h, draw) => {
        const t = canvasTex(w, h, draw);
        repaint.push(() => { draw(t.image.getContext("2d"), w, h); t.needsUpdate = true; });
        return t;
    };
    const lab = new THREE.MeshStandardMaterial({ color: 0x9aa7b6, roughness: 0.3, metalness: 0.8 });
    bays.forEach(({ s, zc }, i) => {
        const o = -s, tz = zc - 1.2, rot = -o * Math.PI / 2, tint = "#" + tints[i].toString(16).padStart(6, "0");
        // chamber window: lit interior with a wafer on its chuck; pulses like a running process
        const win = new THREE.MeshBasicMaterial({
            toneMapped: false,
            map: canvasTex(256, 176, (g, w, h) => {
                const bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, "#0c1a33"); bg.addColorStop(1, "#16335f");
                g.fillStyle = bg; g.fillRect(0, 0, w, h);
                const r = g.createRadialGradient(w / 2, h * 0.62, 6, w / 2, h * 0.62, w * 0.5);
                r.addColorStop(0, tint + "cc"); r.addColorStop(1, "rgba(0,0,0,0)");
                g.fillStyle = r; g.fillRect(0, 0, w, h);
                g.fillStyle = "#cfd8e3"; g.beginPath(); g.ellipse(w / 2, h * 0.66, 62, 14, 0, 0, 7); g.fill();        // wafer on the chuck
                g.fillStyle = "#7f8da1"; g.fillRect(w / 2 - 6, h * 0.7, 12, 30);
                g.strokeStyle = "#8aa0bd"; g.lineWidth = 6; g.lineCap = "round";                                       // transfer arm
                g.beginPath(); g.moveTo(40, 48); g.lineTo(104, 74); g.lineTo(150, 62); g.stroke();
                g.fillStyle = "#e2e8f0"; g.beginPath(); g.arc(40, 48, 9, 0, 7); g.fill();
            }),
        });
        glowMats.push(win);
        const wp = plane(0.62, 0.42, win); wp.position.set(o * 5.516, 1.45, tz); wp.rotation.y = rot;
        box(0.012, 0.46, 0.66, lab, o * 5.512, 1.45, tz);                    // metal frame behind the glass
        const gl = plane(0.62, 0.42, M.glass); gl.position.set(o * 5.514, 1.45, tz); gl.rotation.y = rot; gl.renderOrder = 2;

        // touch screen with a few readouts
        const ui = new THREE.MeshBasicMaterial({
            toneMapped: false,
            map: canvasTex(256, 160, (g, w, h) => {
                g.fillStyle = "#0b1730"; g.fillRect(0, 0, w, h);
                g.fillStyle = tint; g.fillRect(0, 0, w, 20);
                g.fillStyle = "#fff"; g.font = "700 13px sans-serif"; g.fillText("RECIPE  RUN 07 / 25", 8, 15);
                for (let k = 0; k < 5; k++) {
                    g.fillStyle = "#1e3a66"; g.fillRect(10, 34 + k * 22, 170, 10);
                    g.fillStyle = k === 2 ? "#f59e0b" : "#22c55e"; g.fillRect(10, 34 + k * 22, 40 + ((k * 37) % 110), 10);
                    g.fillStyle = "#9fb4d6"; g.font = "11px monospace"; g.fillText((20 + k * 3.1).toFixed(1), 192, 43 + k * 22);
                }
            }),
        });
        const sp = plane(0.38, 0.24, ui); sp.position.set(o * 5.546, 0.95, tz + 0.05); sp.rotation.y = rot;
        box(0.02, 0.28, 0.42, M.dark, o * 5.552, 0.95, tz + 0.05);
        box(0.06, 0.03, 0.34, M.steel, o * 5.53, 0.78, tz + 0.05);                          // ledge under the screen

        // door handles, vent slots, name plate
        [-0.36, 0.36].forEach((dz) => box(0.03, 0.34, 0.03, M.steel, o * 5.496, 1.45, tz + dz));
        for (let k = 0; k < 7; k++) box(0.006, 0.018, 0.56, M.dark, o * 5.55, 0.28 + k * 0.045, tz);
        const plate = plane(0.7, 0.13, new THREE.MeshBasicMaterial({
            toneMapped: false,
            map: paintable(512, 96, (g, w, h) => {
                g.fillStyle = "#0b1730"; g.fillRect(0, 0, w, h);
                g.fillStyle = tint; g.fillRect(0, 0, 10, h);
                g.fillStyle = "#fff"; g.font = "700 38px 'Be Vietnam Pro', sans-serif"; g.fillText(TOOLS[i % TOOLS.length], 28, 44);
                g.fillStyle = "#8aa0bd"; g.font = "500 22px 'Geist', monospace"; g.fillText("DGF-" + String(i + 1).padStart(2, "0") + "  ·  ISO 5  ·  ONLINE", 28, 78);
            }),
        }));
        plate.position.set(o * 5.546, 1.97, tz); plate.rotation.y = rot;
    });

    /* ---------------- operators in bunny suits working at the tools (3 bays; none on phones) */
    const staff = [];
    if (!small) bays.forEach(({ s, zc }, i) => {
        if (i % 2) return;
        const o = -s, p = makeBunnySuit({ pose: "work" });
        p.position.set(o * 4.95, 0, zc - 1.2); p.rotation.y = o * Math.PI / 2;     // faces the tool
        p.userData.dynamic = true;                                                   // animated: keep out of the static bake
        scene.add(p); staff.push(p);
    });

    return {
        update(time) {
            staff.forEach((p, i) => {                       // slow breathing and a small weight shift
                p.scale.y = 1 + Math.sin(time * 1.3 + i) * 0.004;
                p.rotation.z = Math.sin(time * 0.5 + i * 2) * 0.012;
            });
            for (let k = 0; k < N * 2; k++) {
                const rail = k < N ? 0 : 1, dir = rail ? 1 : -1;
                const u = (seed[k] * L + time * 0.75) % L;
                const z = dir < 0 ? Z_A - u : Z_B + u;
                dummy.position.set(RAIL_X[rail], 2.9, z); dummy.updateMatrix(); body.setMatrixAt(k, dummy.matrix);
                dummy.position.set(RAIL_X[rail], 3.09, z); dummy.updateMatrix(); grip.setMatrixAt(k, dummy.matrix);
            }
            body.instanceMatrix.needsUpdate = grip.instanceMatrix.needsUpdate = true;
            glowMats.forEach((m, i) => m.color.setScalar(0.8 + 0.2 * Math.sin(time * 1.6 + i * 1.7)));
        },
        paint: () => repaint.forEach((f) => f()),
    };
}
