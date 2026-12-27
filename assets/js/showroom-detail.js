/* ==========================================================================
   DIGIFUND Tech Center · 3D showroom: surface detail (showroom.html)
   Posters, storage-cabinet doors and labels, bumper rails, wall/floor ambient
   occlusion, floor markings and ceiling fixtures. All static, so showroom-bake.js
   folds it into a handful of draw calls.
   ========================================================================== */
import * as THREE from "three";

const FONT = '"Geist", "Segoe UI", system-ui, sans-serif';
const DISPLAY = '"Be Vietnam Pro", "Geist", "Segoe UI", sans-serif';
const hex = (c) => "#" + c.toString(16).padStart(6, "0");
const rr = (g, x, y, w, h, r) => { g.beginPath(); g.roundRect(x, y, w, h, r); };

// line-art icon per bay, centred on (cx, cy) with radius s
function icon(g, key, cx, cy, s, col) {
    g.save(); g.translate(cx, cy); g.strokeStyle = col; g.fillStyle = col; g.lineWidth = s * 0.07; g.lineJoin = "round";
    if (key === "wafer") {
        g.beginPath(); g.arc(0, 0, s, 0, 7); g.stroke();
        for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) if (i * i + j * j < 11) g.fillRect(i * s * 0.26 - s * 0.09, j * s * 0.26 - s * 0.09, s * 0.18, s * 0.18);
    } else if (key === "litho") {
        rr(g, -s * 0.45, -s * 0.2, s * 0.9, s * 1.1, s * 0.15); g.stroke();
        rr(g, -s * 0.22, -s * 0.7, s * 0.44, s * 0.5, 4); g.stroke();
        g.fillRect(-s * 0.45, s * 0.25, s * 0.9, s * 0.2);
        g.beginPath(); g.arc(0, -s * 1.05, s * 0.1, 0, 7); g.fill();
    } else if (key === "pack") {
        rr(g, -s * 0.6, -s * 0.6, s * 1.2, s * 1.2, s * 0.1); g.stroke();
        rr(g, -s * 0.3, -s * 0.3, s * 0.6, s * 0.6, 4); g.fill();
        for (let k = -2; k <= 2; k++) { g.fillRect(k * s * 0.22 - 4, -s * 0.95, 8, s * 0.3); g.fillRect(k * s * 0.22 - 4, s * 0.65, 8, s * 0.3); g.fillRect(-s * 0.95, k * s * 0.22 - 4, s * 0.3, 8); g.fillRect(s * 0.65, k * s * 0.22 - 4, s * 0.3, 8); }
    } else if (key === "tool") {
        rr(g, -s * 0.9, 0, s * 1.8, s * 0.7, 6); g.stroke();
        g.beginPath(); g.ellipse(0, -s * 0.05, s * 0.5, s * 0.2, 0, 0, 7); g.stroke();
        g.beginPath(); g.moveTo(-s * 0.4, -s * 0.05); g.lineTo(-s * 0.55, -s * 0.8); g.lineTo(s * 0.55, -s * 0.8); g.lineTo(s * 0.4, -s * 0.05); g.stroke();
    } else {   // energy: battery cell with a bolt
        rr(g, -s * 0.8, -s * 0.45, s * 1.5, s * 0.9, 8); g.stroke();
        g.fillRect(s * 0.7, -s * 0.18, s * 0.18, s * 0.36);
        g.beginPath(); g.moveTo(s * 0.1, -s * 0.35); g.lineTo(-s * 0.35, s * 0.05); g.lineTo(0, s * 0.05); g.lineTo(-s * 0.1, s * 0.35); g.lineTo(s * 0.4, -s * 0.08); g.lineTo(s * 0.05, -s * 0.08); g.closePath(); g.fill();
    }
    g.restore();
}

export function addDetail({ scene, M, plane, canvasTex, H, bays, L, small }) {
    const painters = [];
    const face = (s) => (s < 0 ? Math.PI / 2 : -Math.PI / 2);
    const textPlane = (w, h, pw, ph, draw, x, y, z, ry = 0, opts = {}) => {
        const mat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: !!opts.tr });
        const m = plane(w, h, mat); m.position.set(x, y, z); m.rotation.y = ry;
        painters.push(() => { mat.map = canvasTex(pw, ph, draw); mat.needsUpdate = true; });
        return m;
    };
    const lit = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, ...o });
    const mesh = (geo, mat, x, y, z, rx = 0, rz = 0) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.rotation.set(rx, 0, rz); scene.add(m); return m; };
    const bx = (w, h, d, mat, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), mat, x, y, z);
    const Z0 = 3.4, Z1 = -39.9, LEN = Z0 - Z1, ZC = (Z0 + Z1) / 2;
    const dark = lit(0x1f2a3a, { metalness: 0.3 }), steel = M.steel, white = M.white;

    /* ---- ambient occlusion: soft dark gradients where walls meet floor and ceiling, under shelves */
    const aoTex = canvasTex(8, 64, (g, w, h) => {
        const r = g.createLinearGradient(0, h, 0, 0); r.addColorStop(0, "rgba(25,38,60,0.34)"); r.addColorStop(1, "rgba(25,38,60,0)");
        g.fillStyle = r; g.fillRect(0, 0, w, h);
    });
    const aoMat = new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false, toneMapped: false });
    // across-the-floor gradients: dark edge on the wall side
    const aoSide = (right) => new THREE.MeshBasicMaterial({
        transparent: true, depthWrite: false, toneMapped: false,
        map: canvasTex(64, 8, (g, w) => {
            const r = g.createLinearGradient(0, 0, w, 0);
            r.addColorStop(right ? 1 : 0, "rgba(25,38,60,0.34)"); r.addColorStop(right ? 0 : 1, "rgba(25,38,60,0)");
            g.fillStyle = r; g.fillRect(0, 0, w, 8);
        }),
    });
    [-1, 1].forEach((s) => {
        const wall = plane(LEN, 0.9, aoMat); wall.rotation.y = -s * Math.PI / 2; wall.position.set(s * 6.985, 0.45, ZC); wall.renderOrder = 1;
        const flr = plane(0.7, LEN, aoSide(s > 0)); flr.rotation.x = -Math.PI / 2; flr.position.set(s * 6.65, 0.008, ZC); flr.renderOrder = 1;
        const top = plane(LEN, 0.7, aoMat); top.rotation.y = -s * Math.PI / 2; top.rotation.z = Math.PI; top.position.set(s * 6.985, H - 0.35, ZC); top.renderOrder = 1;
    });

    /* ---- bumper rail + kick strip along both walls */
    const railMat = lit(0xd7dde5, { metalness: 0.8, roughness: 0.3 }), stripMat = lit(0x2563eb, { roughness: 0.5 });
    [-1, 1].forEach((s) => {
        bx(0.05, 0.1, LEN, railMat, s * 6.96, 1.0, ZC);
        bx(0.012, 0.025, LEN, stripMat, s * 6.935, 0.88, ZC);
        for (let z = Z0 - 1; z > Z1; z -= 3) bx(0.05, 0.09, 0.05, steel, s * 6.97, 1.0, z);
    });

    /* ---- floor markings: yellow walkway edges, direction chevrons */
    const lineMat = new THREE.MeshBasicMaterial({ color: 0xfacc15, toneMapped: false });
    [-1, 1].forEach((s) => { const l = plane(0.06, LEN, lineMat); l.rotation.x = -Math.PI / 2; l.position.set(s * 3.3, 0.006, ZC); });
    const chev = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false });
    painters.push(() => {
        chev.map = canvasTex(128, 128, (g, w, h) => {
            g.strokeStyle = "#facc15"; g.lineWidth = 14; g.lineJoin = "miter";
            [30, 74].forEach((y) => { g.beginPath(); g.moveTo(14, y + 34); g.lineTo(w / 2, y); g.lineTo(w - 14, y + 34); g.stroke(); });
        }); chev.needsUpdate = true;
    });
    for (let z = Z0 - 4; z > Z1 + 2; z -= 4) { const c = plane(0.55, 0.55, chev); c.rotation.x = -Math.PI / 2; c.position.set(0, 0.007, z); c.renderOrder = 1; }

    /* ---- ceiling fixtures: sprinklers, smoke detectors, dome cameras, speakers */
    const sprMat = lit(0xc0392b, { roughness: 0.4 }), rose = lit(0xeef1f5), cam = lit(0x20262e, { roughness: 0.3, metalness: 0.4 });
    for (let z = Z0 - 2.4; z > Z1 + 1; z -= 4.8) {
        [-2.4, 2.4].forEach((x) => {
            mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.09, 8), steel, x, H - 0.045, z);
            mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.008, 20), rose, x, H - 0.004, z);
            mesh(new THREE.SphereGeometry(0.014, 8, 6), sprMat, x, H - 0.1, z);
        });
        mesh(new THREE.CylinderGeometry(0.06, 0.07, 0.04, 20), rose, 0, H - 0.02, z - 2.4);
        mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.012, 8), lit(0x22c55e, { emissive: 0x22c55e }), 0.045, H - 0.044, z - 2.4);
    }
    bays.forEach(({ s, z0 }) => {
        mesh(new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), cam, s * 3.3, H - 0.02, z0 - 1).rotation.x = Math.PI;
        mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.012, 18), rose, s * 3.3, H - 0.006, z0 - 1);
        mesh(new THREE.CylinderGeometry(0.09, 0.05, 0.1, 14), lit(0xdfe4ea), -s * 3.3, H - 0.05, z0 - 3);
    });

    /* ---- per bay */
    bays.forEach(({ s, zc, z0, bay }, i) => {
        const o = -s, no = String(i + 1).padStart(2, "0");
        const tint = hex(bay.tint);

        // storage cabinet under the shelves: door seams, handles, a label
        for (let k = -2; k <= 2; k++) bx(0.012, 0.52, 0.012, dark, s * 6.245, 0.3, zc + k * 0.8 + (k === 0 ? 0 : 0));
        for (let k = -2; k < 2; k++) {
            bx(0.016, 0.2, 0.02, steel, s * 6.235, 0.34, zc + k * 0.8 + 0.7);
            bx(0.016, 0.2, 0.02, steel, s * 6.235, 0.34, zc + k * 0.8 + 0.9);
        }
        textPlane(0.56, 0.14, 448, 112, (g, w, h) => {
            g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.fillStyle = tint; g.fillRect(0, 0, 14, h);
            g.fillStyle = "#0b1b3a"; g.font = `700 30px ${DISPLAY}`; g.textBaseline = "middle"; g.fillText(`STORAGE ${no}-A`, 32, 34);
            g.font = `500 21px ${FONT}`; g.fillStyle = "#475569"; g.fillText("MATERIALS · ESD SAFE", 32, 72);
            for (let b = 0; b < 26; b++) { g.fillStyle = "#0b1b3a"; g.fillRect(300 + b * 5, 18, b % 3 ? 2 : 4, 38); }
            g.beginPath(); g.moveTo(w - 60, 70); g.lineTo(w - 34, 96); g.lineTo(w - 60, 104); g.closePath();
        }, s * 6.243, 0.46, zc - 1.2, face(s));

        // poster above the display case: what this zone is about
        const cz = z0 + 2.45;
        const wallPoster = (w, h, pw, ph, draw, x, y, z, ry) => {
            bx(0.03, h + 0.07, w + 0.07, steel, Math.sign(x) * 6.985, y, z);
            return textPlane(w, h, pw, ph, draw, x, y, z, ry);
        };
        wallPoster(1.7, 1.1, 680, 440, (g, w, h) => {
            g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
            g.fillStyle = tint; g.fillRect(0, 0, w, 74);
            g.fillStyle = "#ffffff"; g.font = `800 34px ${DISPLAY}`; g.textBaseline = "middle"; g.fillText(`ZONE ${no}`, 26, 38);
            g.fillStyle = "#0b1b3a"; g.font = `700 38px ${DISPLAY}`;
            const t = L(bay.title); let fs = 38; do { g.font = `700 ${fs}px ${DISPLAY}`; fs -= 2; } while (g.measureText(t).width > 360 && fs > 22);
            g.textBaseline = "top"; g.fillText(t, 26, 96);
            g.font = `500 24px ${FONT}`; g.fillStyle = "#475569";
            bay.items.slice(0, 4).forEach((it, k) => { g.fillStyle = tint; g.fillRect(26, 190 + k * 52 + 8, 12, 12); g.fillStyle = "#334155"; g.fillText(L(it.name), 52, 190 + k * 52); });
            g.fillStyle = hex(bay.tint) + "22"; g.beginPath(); g.arc(520, 250, 130, 0, 7); g.fill();
            icon(g, bay.hero, 520, 250, 80, tint);
            g.fillStyle = "#94a3b8"; g.font = `600 18px ${FONT}`; g.fillText("DIGIFUND TECH CENTER · ISO 5", 26, 400);
        }, s * 6.955, 2.55, cz, face(s));

        // caption on the display case
        textPlane(0.92, 0.2, 552, 120, (g, w, h) => {
            g.fillStyle = "#0b1b3a"; rr(g, 0, 0, w, h, 14); g.fill(); g.fillStyle = tint; g.fillRect(0, 0, 12, h);
            g.fillStyle = "#93c5fd"; g.font = `600 22px ${FONT}`; g.textBaseline = "middle"; g.fillText("FEATURED · ZONE " + no, 30, 32);
            g.fillStyle = "#ffffff"; const t = L(bay.title); let fs = 36; do { g.font = `700 ${fs}px ${DISPLAY}`; fs -= 2; } while (g.measureText(t).width > w - 50 && fs > 18);
            g.fillText(t, 30, 82);
        }, s * 5.95 - s * 0.555, 0.62, cz, face(s));

        // opposite wall: cleanroom rules poster above the bench
        wallPoster(1.5, 1.0, 600, 400, (g, w, h) => {
            g.fillStyle = "#0b1b3a"; g.fillRect(0, 0, w, h);
            g.fillStyle = "#ffffff"; g.font = `800 34px ${DISPLAY}`; g.textBaseline = "middle"; g.fillText("CLEANROOM RULES", 24, 40);
            g.fillStyle = tint; g.fillRect(24, 68, 90, 5);
            [["ESD", "Wrist strap", "#60a5fa"], ["ISO 5", "Bunny suit", "#34d399"], ["NO", "Paper / pencil", "#f87171"], ["NO", "Food · drink", "#fbbf24"]].forEach(([a, b, c], k) => {
                const x = 24 + k * 142;
                g.strokeStyle = c; g.lineWidth = 7; g.beginPath(); g.arc(x + 54, 190, 50, 0, 7); g.stroke();
                if (a === "NO") { g.beginPath(); g.moveTo(x + 20, 224); g.lineTo(x + 88, 156); g.stroke(); }
                g.fillStyle = "#ffffff"; g.font = `800 ${a === "ISO 5" ? 26 : 32}px ${DISPLAY}`; g.textAlign = "center"; g.fillText(a, x + 54, 190);
                g.font = `500 21px ${FONT}`; g.fillStyle = "#cbd5e1"; g.fillText(b, x + 54, 276);
                g.textAlign = "left";
            });
            g.fillStyle = "#64748b"; g.font = `500 18px ${FONT}`; g.fillText("Gown up in the lobby · wash hands · keep doors closed", 24, 360);
        }, o * 6.955, 2.2, zc + 1.4, face(o));
    });


    /* ---- lobby: banners over the front wall, floor inlay, benches, plants, side-wall posters */
    const zone = (g, b, k, cx, cy, sz) => { icon(g, b.bay.hero, cx, cy, sz, hex(b.bay.tint)); };
    const banner = (x, draw, w = 2.8, h = 0.85) => {
        bx(w + 0.06, h + 0.06, 0.03, steel, x, 2.78, 6.63);
        return textPlane(w, h, Math.round(w * 280), Math.round(h * 280), draw, x, 2.78, 6.665);
    };
    banner(-3.6, (g, w, h) => {      // the five zones as a route
        g.fillStyle = "#0b1b3a"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#93c5fd"; g.font = `600 22px ${FONT}`; g.textBaseline = "top"; g.fillText("FIVE ZONES · ONE TOUR", 24, 16);
        bays.forEach((b, k) => {
            const cx = 70 + k * (w - 100) / 4;
            g.strokeStyle = "rgba(147,197,253,0.4)"; g.lineWidth = 3;
            if (k) { g.beginPath(); g.moveTo(cx - (w - 100) / 4 + 34, 120); g.lineTo(cx - 34, 120); g.stroke(); }
            g.fillStyle = hex(b.bay.tint) + "33"; g.beginPath(); g.arc(cx, 120, 32, 0, 7); g.fill();
            icon(g, b.bay.hero, cx, 120, 17, hex(b.bay.tint));
            g.fillStyle = "#ffffff"; g.font = `700 22px ${DISPLAY}`; g.textAlign = "center"; g.fillText(String(k + 1).padStart(2, "0"), cx, 168);
            g.textAlign = "left";
        });
    });
    banner(3.5, (g, w, h) => {
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#2563eb"; g.fillRect(0, 0, 14, h);
        g.fillStyle = "#0b1b3a"; g.textBaseline = "top"; g.font = `800 40px ${DISPLAY}`; g.fillText("30 product lines", 40, 22);
        g.fillStyle = "#475569"; g.font = `500 24px ${FONT}`;
        g.fillText("Wafers · process chemicals · packaging", 40, 84); g.fillText("Cleanroom tools · energy & nanomaterials", 40, 120);
        g.fillStyle = "#2563eb"; g.font = `600 22px ${FONT}`; g.fillText("Supplied in Vietnam by DIGIFUND  →", 40, 176);
    }, 2.6);

    // floor inlay in the lobby
    const inlay = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true, depthWrite: false });
    painters.push(() => {
        inlay.map = canvasTex(512, 512, (g, w) => {
            g.clearRect(0, 0, w, w);
            g.strokeStyle = "#2563eb"; g.lineWidth = 10; g.beginPath(); g.arc(256, 256, 236, 0, 7); g.stroke();
            g.lineWidth = 3; g.beginPath(); g.arc(256, 256, 214, 0, 7); g.stroke();
            g.fillStyle = "#0b1b3a"; g.font = `800 70px ${DISPLAY}`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillText("DIGIFUND", 256, 236);
            g.fillStyle = "#2563eb"; g.font = `700 36px ${DISPLAY}`; g.fillText("TECH CENTER", 256, 296);
        }); inlay.needsUpdate = true;
    });
    const inl = plane(2.4, 2.4, inlay); inl.rotation.x = -Math.PI / 2; inl.position.set(0, 0.0075, 10.6); inl.renderOrder = 1;

    // benches along both side walls and potted plants in the corners
    const wood = lit(0xb9835a, { roughness: 0.7 }), pot = lit(0xe5e7eb, { roughness: 0.6 }), leaf = lit(0x2f9e63, { roughness: 0.8 }), soil = lit(0x3b2a1e);
    [-1, 1].forEach((sd) => {
        bx(0.45, 0.05, 1.8, wood, sd * 6.5, 0.45, 11.6);
        [-0.8, 0.8].forEach((dz) => { bx(0.38, 0.43, 0.05, steel, sd * 6.5, 0.22, 11.6 + dz); });
        bx(0.05, 0.4, 1.8, wood, sd * 6.72, 0.7, 11.6);
        const px = sd * 6.35, pz = 7.2;
        mesh(new THREE.CylinderGeometry(0.22, 0.17, 0.4, 18), pot, px, 0.2, pz);
        mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.02, 18), soil, px, 0.4, pz);
        for (let k = 0; k < 9; k++) {
            const a = k * 2.4, r = 0.12 + (k % 3) * 0.05;
            const lf = mesh(new THREE.SphereGeometry(0.16, 10, 8), leaf, px + Math.cos(a) * r, 0.62 + (k % 4) * 0.17, pz + Math.sin(a) * r);
            lf.scale.set(1, 1.5, 0.45); lf.rotation.y = a; lf.rotation.z = Math.cos(a) * 0.5;
        }
    });

    // side-wall posters (visible when the visitor looks around)
    const sidePoster = (sd, draw) => {
        bx(0.03, 1.47, 2.47, steel, sd * 6.985, 1.9, 10.4);
        textPlane(2.4, 1.4, 960, 560, draw, sd * 6.955, 1.9, 10.4, face(sd));
    };
    sidePoster(-1, (g, w, h) => {      // zone directory
        g.fillStyle = "#ffffff"; g.fillRect(0, 0, w, h); g.fillStyle = "#0b1b3a"; g.fillRect(0, 0, w, 90);
        g.fillStyle = "#ffffff"; g.font = `800 44px ${DISPLAY}`; g.textBaseline = "middle"; g.fillText("ZONE DIRECTORY", 36, 46);
        bays.forEach((b, k) => {
            const y = 120 + k * 84;
            g.fillStyle = hex(b.bay.tint); rr(g, 36, y, 70, 60, 12); g.fill();
            g.fillStyle = "#ffffff"; g.font = `800 34px ${DISPLAY}`; g.textAlign = "center"; g.fillText(String(k + 1).padStart(2, "0"), 71, y + 31); g.textAlign = "left";
            g.fillStyle = "#0b1b3a"; g.font = `700 32px ${DISPLAY}`; g.fillText(L(b.bay.title), 128, y + 22);
            g.fillStyle = "#64748b"; g.font = `500 22px ${FONT}`; g.fillText(b.bay.items.map((it) => L(it.name)).slice(0, 3).join(" · "), 128, y + 50);
        });
    });
    sidePoster(1, (g, w, h) => {       // gowning steps
        g.fillStyle = "#0b1b3a"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#ffffff"; g.font = `800 44px ${DISPLAY}`; g.textBaseline = "middle"; g.fillText("GOWNING STEPS", 36, 56);
        [["1", "Sticky mat", "Clean shoe soles"], ["2", "Hood & mask", "Cover hair and face"], ["3", "Bunny suit", "Zip to the chin"], ["4", "Gloves & boots", "Tape cuffs if needed"], ["5", "Air shower", "Wait for the green light"]].forEach(([n, a, b], k) => {
            const y = 118 + k * 82;
            g.fillStyle = "#2563eb"; g.beginPath(); g.arc(62, y + 30, 28, 0, 7); g.fill();
            g.fillStyle = "#ffffff"; g.font = `800 32px ${DISPLAY}`; g.textAlign = "center"; g.fillText(n, 62, y + 32); g.textAlign = "left";
            g.font = `700 32px ${DISPLAY}`; g.fillText(a, 114, y + 16);
            g.fillStyle = "#93c5fd"; g.font = `500 24px ${FONT}`; g.fillText(b, 114, y + 50);
        });
    });

    return { paint: () => painters.forEach((f) => f()) };
}
