/* ==========================================================================
   DIGIFUND Tech Center · 3D showroom: 30 product models (showroom.html)
   Each model is a THREE.Group built from boxes, cylinders and spheres, about
   1 m wide, ≤ 1 m tall, ≤ 0.45 m deep. Origin = centre of its base; local +z
   faces the viewer. Keyed by the item's `img` id in showroom.js BAYS.
   ========================================================================== */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { makeBunnySuit } from "./showroom-suit.js?v=20261227a";

const cache = new Map();
const mat = (c, o = {}) => {
    const k = c + JSON.stringify(o);
    if (!cache.has(k)) cache.set(k, new THREE.MeshStandardMaterial({ color: c, roughness: 0.45, metalness: 0, ...o }));
    return cache.get(k);
};
const glassy = (c, op = 0.35) => mat(c, { roughness: 0.05, transparent: true, opacity: op, depthWrite: false });
const metal = (c, r = 0.25) => mat(c, { metalness: 1, roughness: r });
const WHITE = mat(0xf4f6f9), DARK = mat(0x1f2a3a, { metalness: 0.3, roughness: 0.5 }), BLACK = mat(0x0d1117, { roughness: 0.6 });
const STEEL = metal(0xc9d1da, 0.3);

// wafer face texture: die grid clipped to the circle, with a laser-etched ring and a flat-side mark
const texCache = new Map();
function waferTex(key, bg, dieA, dieB, o = {}) {
    if (texCache.has(key)) return texCache.get(key);
    // 1024 px keeps dies sharp at close range; phones get 512
    const N = matchMedia("(pointer: coarse)").matches ? 512 : 1024, k = N / 256;
    const c = document.createElement("canvas"); c.width = c.height = N;
    const g = c.getContext("2d"), cx = N / 2, R = 124 * k;
    g.fillStyle = bg; g.beginPath(); g.arc(cx, cx, R, 0, 7); g.fill();
    g.save(); g.beginPath(); g.arc(cx, cx, R - 8 * k, 0, 7); g.clip();
    // dies: ~30 across a wafer, each with a bright frame and a small circuit pattern inside
    const n = (o.cell ? Math.max(8, o.cell * 0.55) : 11) * k;
    for (let x = 0; x < N; x += n) for (let y = 0; y < N; y += n) {
        const t = ((x / k * 7 + y / k * 13) % 11) / 11;
        g.fillStyle = t > 0.5 ? dieA : dieB; g.fillRect(x + k, y + k, n - 2 * k, n - 2 * k);
        g.fillStyle = "rgba(255,255,255,0.16)"; g.fillRect(x + 2 * k, y + 2 * k, n - 4 * k, k * 0.8);
        g.fillStyle = "rgba(0,0,0,0.22)";
        for (let j = 0; j < 3; j++) g.fillRect(x + 3 * k, y + (4 + j * 3) * k, (n - 6 * k) * (0.35 + ((j * 5 + x / k) % 7) / 11), k * 1.2);
    }
    if (o.glow) { const r = g.createRadialGradient(cx, cx, 10 * k, cx, cx, R); o.glow.forEach(([p, col]) => r.addColorStop(p, col)); g.fillStyle = r; g.fillRect(0, 0, N, N); }
    // rainbow diffraction sheen, like a polished wafer under cleanroom light
    if (g.createConicGradient) {
        const cg = g.createConicGradient(0.6, cx, cx);
        ["#ff6b6b", "#ffd36b", "#6bff9e", "#6bc5ff", "#b66bff", "#ff6b6b"].forEach((col, i) => cg.addColorStop(i / 5, col));
        g.globalCompositeOperation = "soft-light"; g.globalAlpha = 0.5; g.fillStyle = cg; g.fillRect(0, 0, N, N);
        g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    }
    const sp = g.createLinearGradient(N * 0.1, N * 0.05, N * 0.6, N * 0.7);
    sp.addColorStop(0, "rgba(255,255,255,0.35)"); sp.addColorStop(0.35, "rgba(255,255,255,0)"); sp.addColorStop(1, "rgba(255,255,255,0.08)");
    g.fillStyle = sp; g.fillRect(0, 0, N, N);
    g.restore();
    g.strokeStyle = "rgba(255,255,255,0.55)"; g.lineWidth = 3 * k; g.beginPath(); g.arc(cx, cx, R - 4 * k, 0, 7); g.stroke();
    g.fillStyle = "rgba(255,255,255,0.8)"; g.font = `600 ${13 * k}px sans-serif`; g.textAlign = "center"; g.fillText(o.label || "DIGIFUND", cx, 244 * k);
    g.fillStyle = "rgba(0,0,0,0.5)"; g.fillRect(cx - 28 * k, 3 * k, 56 * k, 6 * k);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
    texCache.set(key, t); return t;
}

// small kit of mesh adders bound to one group
function kit(g) {
    const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (m.transparent) o.renderOrder = 2; g.add(o); return o; };
    const kt = {
        bx: (w, h, d, m, x = 0, y = 0, z = 0) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z),
        cy: (r, h, m, x = 0, y = 0, z = 0, rb = r, seg = 16) => add(new THREE.CylinderGeometry(r, rb, h, seg), m, x, y, z),
        sp: (r, m, x = 0, y = 0, z = 0) => add(new THREE.SphereGeometry(r, 16, 12), m, x, y, z),
        disc: (r, t, m, x = 0, y = 0, z = 0) => { const o = kt.cy(r, t, m, x, y, z, r, 32); o.rotation.x = Math.PI / 2; return o; },
        face: (r, m, x = 0, y = 0, z = 0) => add(new THREE.CircleGeometry(r, 48), m, x, y, z),
        // flat ring (outer r, inner r, thickness), axis along z
        ring: (ro, ri, t, m, x = 0, y = 0, z = 0) => {
            const s = new THREE.Shape(); s.absarc(0, 0, ro, 0, Math.PI * 2);
            const h = new THREE.Path(); h.absarc(0, 0, ri, 0, Math.PI * 2, true); s.holes.push(h);
            const geo = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 40 });
            geo.translate(0, 0, -t / 2);
            return add(geo, m, x, y, z);
        },
    };
    return kt;
}

// slab with an upright disc (wafer, target, blade...) standing on it
function onStand(g, k, r, discMat, extra, tex) {
    k.bx(Math.max(0.5, r * 1.3), 0.04, 0.2, DARK, 0, 0.02, 0);
    k.bx(Math.max(0.5, r * 1.3), 0.04, 0.05, STEEL, 0, 0.06, 0.08);
    const d = k.disc(r, 0.014, discMat, 0, r + 0.07, 0);
    if (tex) k.face(r * 0.97, mat(0xffffff, { map: tex, metalness: 0.45, roughness: 0.22 }), 0, r + 0.07, 0.0075);
    if (extra) extra(d, r + 0.07);
    return d;
}

// bottle: body radius r, height h, optional liquid fill; cap and label colours
function bottle(g, k, x, z, { r = 0.15, h = 0.42, body = 0xd9e6f2, op = 0.35, liquid, fill = 0.7, cap = 0x1f2a3a, label = 0xffffff, stripe = 0x3b82f6, opaque = false }) {
    const bm = opaque ? mat(body, { roughness: 0.2 }) : glassy(body, op);
    k.cy(r, h, bm, x, h / 2, z, r);
    k.cy(r * 0.92, h * fill, mat(liquid ?? body, { roughness: 0.3 }), x, (h * fill) / 2 + 0.01, z, r * 0.92);
    k.cy(r * 0.38, h * 0.18, bm, x, h + h * 0.07, z, r, 20);        // shoulder
    k.cy(r * 0.38, h * 0.1, bm, x, h + h * 0.2, z);                   // neck
    k.cy(r * 0.46, h * 0.16, mat(cap), x, h + h * 0.33, z);
    k.cy(r * 1.02, h * 0.38, mat(label, { roughness: 0.6 }), x, h * 0.42, z);
    k.cy(r * 1.03, h * 0.07, mat(stripe, { roughness: 0.5 }), x, h * 0.55, z);
    return h * 1.4;
}

const wafer = (color, r, tex, o = {}) => (g, k) => onStand(g, k, r, o.glass ? glassy(color, 0.55) : metal(color, o.rough ?? 0.15), null, tex());

const MODELS = {
    siliconwafer: wafer(0x9aa8c0, 0.4, () => waferTex("si", "#7f8fae", "#6c7fa6", "#9aa9c6", { glow: [[0, "rgba(255,160,200,0.18)"], [0.6, "rgba(120,170,255,0.22)"], [1, "rgba(80,230,200,0.2)"]], label: "Si 300 mm" })),
    wafercarbide: wafer(0x2b3640, 0.36, () => waferTex("sic", "#16211f", "#2b4741", "#1c2f2c", { cell: 16, label: "4H-SiC" }), { rough: 0.2 }),
    sapphire: (g, k) => {
        onStand(g, k, 0.38, glassy(0xcfe4f6, 0.5), null, waferTex("sap", "#cfe3f5", "#b9d6f0", "#e3f0fb", { cell: 36, glow: [[0, "rgba(255,255,255,0.5)"], [1, "rgba(120,170,230,0.3)"]], label: "Al₂O₃" }));
        k.ring(0.38, 0.35, 0.018, metal(0xe8eef6, 0.2), 0, 0.45, 0);
    },
    "prod-gan-wafer": wafer(0xb09a62, 0.38, () => waferTex("gan", "#9a7e36", "#c9a64a", "#a8873a", { cell: 14, label: "GaN-on-Si" })),
    "prod-sin-wafer": wafer(0x5d86a8, 0.38, () => waferTex("sin", "#2f5f86", "#3f7eb0", "#2a5578", { glow: [[0, "rgba(120,255,200,0.3)"], [0.5, "rgba(255,210,120,0.22)"], [1, "rgba(180,120,255,0.3)"]], label: "Si₃N₄" })),
    "prod-carrier-si-glass": (g, k) => {
        onStand(g, k, 0.4, metal(0x8da0b8, 0.15), null, waferTex("car", "#8798b4", "#7b8eae", "#9db0cc", { cell: 40, label: "Carrier Si" }));
        k.disc(0.4, 0.012, glassy(0xdceaf7, 0.4), 0, 0.47, 0.05);
        k.ring(0.4, 0.375, 0.016, glassy(0xf4f8fc, 0.7), 0, 0.47, 0.05);
    },

    photorerist: (g, k) => {
        bottle(g, k, -0.2, 0, { r: 0.15, h: 0.46, body: 0x6b3a12, liquid: 0x6b3a12, opaque: true, fill: 0.9, cap: 0x111111, stripe: 0xf59e0b });
        bottle(g, k, 0.2, 0.05, { r: 0.12, h: 0.34, body: 0x6b3a12, liquid: 0x6b3a12, opaque: true, fill: 0.9, cap: 0x111111, stripe: 0xf59e0b });
    },
    "prod-hmds": (g, k) => {
        bottle(g, k, 0, 0, { r: 0.17, h: 0.5, body: 0xe6f0f8, liquid: 0xf7fbff, fill: 0.62, cap: 0xf59e0b, stripe: 0xf59e0b });
        bottle(g, k, 0.33, 0.04, { r: 0.07, h: 0.22, body: 0xe6f0f8, liquid: 0xf7fbff, fill: 0.6, cap: 0x111111, stripe: 0xf59e0b });
    },
    cmp: (g, k) => {  // HDPE jug
        k.bx(0.42, 0.55, 0.3, mat(0xeef2f6, { roughness: 0.5 }), 0, 0.275, 0);
        k.bx(0.43, 0.2, 0.31, mat(0xf59e0b, { roughness: 0.5 }), 0, 0.26, 0);
        k.cy(0.06, 0.07, mat(0x1f2a3a), 0.12, 0.585, 0);
        k.bx(0.1, 0.03, 0.22, mat(0xeef2f6), -0.1, 0.57, 0);
        k.bx(0.04, 0.17, 0.2, mat(0xeef2f6), -0.14, 0.64, 0);
        k.cy(0.12, 0.4, mat(0xd9dee5, { roughness: 0.6 }), 0.5, 0.2, 0.0, 0.12);   // second small drum
        k.cy(0.125, 0.04, mat(0x1f2a3a), 0.5, 0.42, 0);
    },
    "prod-cmp-pad": (g, k) => {
        const pad = mat(0x7d8794, { roughness: 0.8 });
        [0, 1, 2].forEach((i) => k.cy(0.4, 0.04, pad, 0, 0.02 + i * 0.045, 0, 0.4, 40));
        for (let i = 1; i <= 5; i++) k.ring(0.07 * i + 0.012, 0.07 * i, 0.004, mat(0x3a4350, { roughness: 0.8 }), 0, 0.132, 0).rotation.x = Math.PI / 2;
        const lean = k.disc(0.3, 0.035, mat(0xf0c14b, { roughness: 0.7 }), 0.15, 0.4, -0.12); lean.rotation.x = Math.PI / 2 - 0.5;
    },
    biaphongxa_sanpham: (g, k) => {
        onStand(g, k, 0.34, metal(0xd08b55, 0.22));
        k.disc(0.4, 0.02, STEEL, 0, 0.47, -0.03);
    },
    "prod-evap": (g, k) => {
        [[-0.3, 0xd9a520], [0, 0xc0c6cf], [0.3, 0xb87333]].forEach(([x, c]) => {
            k.cy(0.12, 0.2, glassy(0xe8f1fa, 0.3), x, 0.1, 0, 0.12, 20);
            k.cy(0.125, 0.05, DARK, x, 0.225, 0);
            for (let i = 0; i < 7; i++) k.sp(0.03, metal(c, 0.25), x + ((i * 53) % 7 - 3) * 0.02, 0.04 + (i % 3) * 0.045, ((i * 31) % 5 - 2) * 0.025);
        });
        for (let i = 0; i < 10; i++) k.sp(0.026, metal(0xd9a520, 0.25), -0.15 + i * 0.033, 0.026, 0.25 + (i % 2) * 0.03);
    },

    "pack-dicing-tape": (g, k) => {
        k.bx(0.5, 0.04, 0.2, DARK, 0, 0.02, 0);
        k.ring(0.4, 0.34, 0.016, STEEL, 0, 0.47, 0);
        k.disc(0.36, 0.006, glassy(0x3b82f6, 0.55), 0, 0.47, 0);
        for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) if ((i - 2) ** 2 + (j - 2) ** 2 < 7) k.bx(0.05, 0.05, 0.008, metal(0x7b8aa6, 0.2), (i - 2) * 0.056, 0.47 + (j - 2) * 0.056, 0.008);
    },
    "pack-dicing-blade": (g, k) => {
        onStand(g, k, 0.34, metal(0x2a2f38, 0.3), (d, cy) => {
            k.ring(0.34, 0.31, 0.02, metal(0xe5e9ef, 0.1), 0, cy, 0);
            k.ring(0.12, 0.04, 0.03, metal(0xd9a520, 0.25), 0, cy, 0);
        });
    },
    "prod-underfill": (g, k) => {
        k.bx(0.62, 0.1, 0.4, mat(0x2a3441, { roughness: 0.6 }), 0, 0.05, 0);   // tray lifts the syringes clear of the name plate
        [[0.1, 0xf3f4f6], [-0.1, 0xdbe0e6]].forEach(([z, c], i) => {
            const s = new THREE.Group(); s.position.set(0, 0.18, z * 1.2); g.add(s);
            const q = kit(s); s.rotation.y = i ? 0.15 : -0.1;
            const tube = q.cy(0.07, 0.5, glassy(0xe7eef7, 0.35), 0, 0, 0); tube.rotation.z = Math.PI / 2;
            const fl = q.cy(0.062, 0.36, mat(c, { roughness: 0.4 }), -0.04, 0, 0); fl.rotation.z = Math.PI / 2;
            const pl = q.cy(0.05, 0.03, DARK, 0.27, 0, 0); pl.rotation.z = Math.PI / 2;
            const rod = q.cy(0.014, 0.12, STEEL, 0.34, 0, 0); rod.rotation.z = Math.PI / 2;
            const fg = q.cy(0.05, 0.02, mat(0x8b5cf6), -0.27, 0, 0); fg.rotation.z = Math.PI / 2;
            const nz = q.cy(0.025, 0.07, mat(0xe5e7eb), -0.31, 0, 0, 0.012); nz.rotation.z = Math.PI / 2;
        });
    },
    "prod-silver-epoxy": (g, k) => {
        k.cy(0.18, 0.28, metal(0xd5dae1, 0.35), -0.12, 0.14, 0);
        k.cy(0.19, 0.08, DARK, -0.12, 0.32, 0);
        k.cy(0.12, 0.012, metal(0xf1f3f6, 0.2), -0.12, 0.286, 0);
        const s = new THREE.Group(); s.position.set(0.25, 0.07, 0.08); s.rotation.y = -0.4; g.add(s);
        const q = kit(s);
        const t = q.cy(0.06, 0.42, glassy(0xe7eef7, 0.35), 0, 0, 0); t.rotation.z = Math.PI / 2;
        const f = q.cy(0.052, 0.3, metal(0xe6e9ee, 0.3), 0, 0, 0); f.rotation.z = Math.PI / 2;
        const n = q.cy(0.02, 0.06, mat(0xe5e7eb), -0.24, 0, 0, 0.01); n.rotation.z = Math.PI / 2;
    },
    "prod-daf": (g, k) => {
        k.cy(0.32, 0.3, glassy(0xf0b429, 0.55), 0, 0.33, 0).rotation.x = Math.PI / 2;
        k.cy(0.11, 0.34, mat(0xf4f6f9), 0, 0.33, 0).rotation.x = Math.PI / 2;
        k.cy(0.1, 0.36, DARK, 0, 0.33, 0, 0.1, 16).rotation.x = Math.PI / 2;
        k.bx(0.5, 0.008, 0.3, glassy(0xf0b429, 0.6), 0, 0.006, 0.25);
        k.bx(0.5, 0.04, 0.3, mat(0x8b5cf6, { roughness: 0.5 }), 0, -0.02, 0);
    },
    "prod-mold": (g, k) => {
        k.bx(0.42, 0.58, 0.16, mat(0x1b2230, { roughness: 0.55 }), -0.22, 0.29, -0.02);
        k.bx(0.3, 0.2, 0.01, WHITE, -0.22, 0.32, 0.065);
        k.bx(0.3, 0.04, 0.012, mat(0x8b5cf6), -0.22, 0.4, 0.07);
        for (let i = 0; i < 9; i++) {
            const o = k.cy(0.05, 0.045, BLACK, 0.16 + (i % 3) * 0.1 - (Math.floor(i / 3) === 1 ? 0.03 : 0), 0.0225 + Math.floor(i / 6) * 0.045, 0.05 + (Math.floor(i / 3) % 2) * 0.1, 0.05, 20);
            o.rotation.y = i;
        }
    },

    "prod-spin-coater": (g, k) => {
        k.bx(0.72, 0.2, 0.5, WHITE, 0, 0.1, 0);
        k.bx(0.74, 0.02, 0.52, mat(0x06b6d4), 0, 0.01, 0);
        k.cy(0.21, 0.1, STEEL, -0.06, 0.25, 0.0, 0.19);
        k.cy(0.17, 0.02, DARK, -0.06, 0.3, 0);
        k.cy(0.05, 0.02, metal(0x8b95a3, 0.2), -0.06, 0.28, 0);
        k.cy(0.22, 0.03, glassy(0xd6e6f7, 0.35), -0.06, 0.32, 0);
        k.bx(0.2, 0.12, 0.02, DARK, 0.26, 0.26, 0.08).rotation.x = -0.4;
        k.bx(0.14, 0.05, 0.012, mat(0x7dd3fc, { emissive: 0x22d3ee, emissiveIntensity: 0.6 }), 0.26, 0.262, 0.088).rotation.x = -0.4;
        k.cy(0.015, 0.08, DARK, 0.3, 0.24, -0.1);
    },
    "prod-mask-aligner": (g, k) => {
        k.bx(0.82, 0.3, 0.42, WHITE, 0, 0.15, 0);
        k.bx(0.84, 0.02, 0.44, mat(0x06b6d4), 0, 0.01, 0);
        k.bx(0.5, 0.03, 0.3, STEEL, 0, 0.32, 0.02);
        k.cy(0.13, 0.015, metal(0x69758a, 0.2), 0, 0.345, 0.02);
        k.bx(0.12, 0.5, 0.12, WHITE, 0, 0.6, -0.12);
        k.bx(0.3, 0.12, 0.2, DARK, 0, 0.78, -0.05);
        k.cy(0.06, 0.14, STEEL, 0, 0.9, -0.12);
        k.cy(0.035, 0.18, DARK, -0.09, 0.5, 0.06).rotation.x = 0.3;
        k.cy(0.035, 0.18, DARK, 0.09, 0.5, 0.06).rotation.x = 0.3;
        k.bx(0.2, 0.03, 0.14, mat(0x7dd3fc, { emissive: 0x22d3ee, emissiveIntensity: 0.8 }), 0, 0.46, 0.2).rotation.x = 0.0;
        k.bx(0.12, 0.1, 0.01, DARK, 0.33, 0.22, 0.215);
    },
    "prod-wet-bench": (g, k) => {
        k.bx(1.0, 0.36, 0.44, mat(0x5c6672, { metalness: 0.6, roughness: 0.4 }), 0, 0.18, 0);
        k.bx(1.02, 0.04, 0.46, STEEL, 0, 0.38, 0);
        [-0.25, 0.25].forEach((x) => k.bx(0.38, 0.03, 0.3, DARK, x, 0.404, 0.0));
        k.bx(1.0, 0.5, 0.02, glassy(0xd6e6f7, 0.25), 0, 0.66, 0.2);
        [-0.5, 0.5].forEach((x) => k.bx(0.03, 0.5, 0.44, WHITE, x, 0.66, 0));
        k.bx(1.04, 0.05, 0.46, WHITE, 0, 0.93, 0);
        k.bx(1.0, 0.5, 0.02, WHITE, 0, 0.66, -0.2);
        [-0.25, 0.25].forEach((x) => { k.cy(0.015, 0.18, STEEL, x, 0.5, -0.12); k.cy(0.012, 0.12, STEEL, x, 0.58, -0.06).rotation.x = Math.PI / 2; });
        k.bx(0.1, 0.03, 0.01, mat(0xef4444, { emissive: 0xef4444, emissiveIntensity: 0.8 }), 0.4, 0.24, 0.225);
    },
    "prod-fume-hood": (g, k) => {
        k.bx(0.9, 0.34, 0.45, WHITE, 0, 0.17, 0);
        k.bx(0.9, 0.04, 0.46, mat(0x2a3441, { roughness: 0.5 }), 0, 0.36, 0);
        k.bx(0.9, 0.52, 0.02, glassy(0xd6e6f7, 0.28), 0, 0.64, 0.2);
        [-1, 1].forEach((s) => k.bx(0.04, 0.54, 0.44, WHITE, s * 0.43, 0.64, 0));
        k.bx(0.88, 0.5, 0.02, mat(0xe9eef4), 0, 0.64, -0.2);
        k.bx(0.9, 0.12, 0.46, WHITE, 0, 0.96, 0);
        k.bx(0.88, 0.02, 0.1, mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.6 }), 0, 0.89, 0.12);
        k.cy(0.12, 0.2, STEEL, 0, 1.06, -0.1);
        k.bx(0.3, 0.05, 0.01, DARK, 0.25, 0.92, 0.232);
        k.bx(0.06, 0.03, 0.012, mat(0x22c55e, { emissive: 0x22c55e, emissiveIntensity: 0.9 }), 0.17, 0.92, 0.238);
        k.cy(0.05, 0.1, glassy(0xd6e6f7, 0.5), -0.15, 0.43, 0.0);
    },
    bunnysuit: (g, k) => {
        const suit = mat(0xf5f7fa, { roughness: 0.85 });
        k.cy(0.18, 0.04, DARK, 0, 0.02, 0, 0.18);
        k.cy(0.015, 0.9, STEEL, 0, 0.45, -0.06);
        const body = makeBunnySuit({ pose: "hang" });
        body.scale.setScalar(0.5); body.position.set(0, 0.04, 0.04);
        g.add(body);
        k.bx(0.18, 0.1, 0.12, mat(0xdfe6ee), 0.42, 0.05, 0.05);  // glove box
        k.bx(0.18, 0.025, 0.125, mat(0x06b6d4), 0.42, 0.1, 0.05);
        k.bx(0.18, 0.1, 0.12, mat(0xdfe6ee), -0.42, 0.05, 0.05);
        k.bx(0.18, 0.025, 0.125, mat(0x3b82f6), -0.42, 0.1, 0.05);
    },
    "prod-microscope": (g, k) => {
        const body = mat(0x2f3c4f, { metalness: 0.2, roughness: 0.45 });
        k.bx(0.4, 0.06, 0.34, body, 0, 0.03, 0);
        k.bx(0.1, 0.5, 0.1, body, 0, 0.3, -0.12);
        k.bx(0.3, 0.025, 0.28, STEEL, 0, 0.3, 0.04);
        k.disc(0.1, 0.01, metal(0x95a2b5, 0.15), 0, 0.322, 0.04).rotation.x = 0;
        k.bx(0.12, 0.26, 0.12, body, 0, 0.62, -0.08);
        k.cy(0.06, 0.05, DARK, 0, 0.52, 0.0);
        [-0.03, 0.03].forEach((x, i) => k.cy(0.016, 0.1 + i * 0.02, STEEL, x * 1.2, 0.47, 0.04 + i * 0.01));
        const eye = k.cy(0.035, 0.26, DARK, 0, 0.88, 0.06); eye.rotation.x = -0.5;
        k.cy(0.04, 0.03, STEEL, 0, 1.0, 0.13).rotation.x = -0.5;
        k.bx(0.06, 0.06, 0.06, mat(0x06b6d4), 0.11, 0.1, 0.12);
    },

    "prod-battery": (g, k) => {
        k.bx(0.68, 0.34, 0.34, DARK, -0.15, 0.17, -0.04);
        for (let i = 0; i < 8; i++) k.bx(0.04, 0.025, 0.01, mat(0x22c55e, { emissive: 0x22c55e, emissiveIntensity: 1 }), -0.38 + i * 0.075, 0.28, 0.14);
        for (let i = 0; i < 8; i++) k.bx(0.05, 0.05, 0.01, STEEL, -0.38 + i * 0.075, 0.18, 0.14);
        k.bx(0.24, 0.1, 0.01, mat(0x7dd3fc, { emissive: 0x22d3ee, emissiveIntensity: 0.5 }), -0.15, 0.06, 0.14);
        for (let i = 0; i < 4; i++) { const c = k.cy(0.032, 0.14, mat(0x10b981, { roughness: 0.4 }), 0.27, 0.032, 0.06 + i * 0.0, 0.032, 16); c.rotation.z = Math.PI / 2; c.position.set(0.3, 0.032, -0.1 + i * 0.075); k.cy(0.02, 0.012, STEEL, 0.375, 0.032, -0.1 + i * 0.075).rotation.z = Math.PI / 2; }
        for (let i = 0; i < 5; i++) k.cy(0.04, 0.012, metal(0xdde2e8, 0.2), 0.1 + i * 0.1, 0.006 + (i % 2) * 0.012, 0.2, 0.04, 20);
    },
    "prod-fuel-cell": (g, k) => {
        k.bx(0.06, 0.52, 0.5, STEEL, -0.34, 0.3, 0);
        k.bx(0.06, 0.52, 0.5, STEEL, 0.34, 0.3, 0);
        for (let i = 0; i < 11; i++) k.bx(0.04, 0.46, 0.46, i % 2 ? mat(0x10b981, { roughness: 0.4 }) : DARK, -0.25 + i * 0.05, 0.3, 0);
        [-0.34, 0.34].forEach((x) => { k.cy(0.01, 0.4, STEEL, x * 0.9, 0.04, 0.2).rotation.z = Math.PI / 2; });
        const rods = [-0.18, 0.18];
        rods.forEach((z) => k.cy(0.012, 0.76, STEEL, 0, 0.58, z).rotation.z = Math.PI / 2);
        [-0.12, 0.12].forEach((x) => { k.cy(0.025, 0.2, mat(0x1d4ed8), x, 0.65, 0.1); k.cy(0.025, 0.2, mat(0xdc2626), x + 0.0, 0.65, -0.1); });
        k.bx(0.8, 0.04, 0.5, DARK, 0, 0.02, 0);
    },
    grapheneoxide: (g, k) => {
        k.bx(0.9, 0.04, 0.3, DARK, 0, 0.02, 0);
        [-0.28, 0, 0.28].forEach((x, i) => bottle(g, k, x, 0, { r: 0.09, h: 0.28 - i * 0.02, body: 0xe6eef6, liquid: 0x2a1c14, fill: 0.7, cap: 0xffffff, stripe: 0x10b981 }));
    },
    ongnanocarbon: (g, k) => {
        bottle(g, k, -0.3, 0.05, { r: 0.13, h: 0.34, body: 0xe6eef6, liquid: 0x0d0d10, fill: 0.55, cap: 0xffffff, stripe: 0x10b981 });
        const wire = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.7, 14, 12, true), new THREE.MeshBasicMaterial({ color: 0x10b981, wireframe: true, toneMapped: false }));
        wire.position.set(0.15, 0.4, 0); g.add(wire);
        const core = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.7, 14, 1, true), glassy(0x0d1117, 0.35));
        core.material.side = THREE.DoubleSide; core.position.copy(wire.position); g.add(core);
        k.bx(0.5, 0.03, 0.34, DARK, 0.15, 0.015, 0);
        k.sp(0.025, mat(0xf4f6f9), 0.15, 0.02, 0.1);
    },
    nanovang: (g, k) => {
        bottle(g, k, -0.12, 0, { r: 0.12, h: 0.36, body: 0xf0f4f8, liquid: 0x9f1239, fill: 0.7, cap: 0x1f2a3a, stripe: 0xd9a520 });
        bottle(g, k, 0.17, 0.05, { r: 0.07, h: 0.2, body: 0xf0f4f8, liquid: 0x9f1239, fill: 0.7, cap: 0x1f2a3a, stripe: 0xd9a520 });
        for (let i = 0; i < 12; i++) k.sp(0.018 + (i % 3) * 0.006, metal(0xe6b422, 0.15), 0.3 + ((i * 37) % 9 - 4) * 0.03, 0.02 + ((i * 13) % 3) * 0.01, 0.12 + (i % 4) * 0.04 - 0.1);
    },
    botnanotio2: (g, k) => {
        k.cy(0.17, 0.3, mat(0xf4f6f9, { roughness: 0.5 }), -0.2, 0.15, 0);
        k.cy(0.18, 0.06, mat(0x1f2a3a), -0.2, 0.33, 0);
        k.cy(0.17, 0.08, mat(0x10b981), -0.2, 0.17, 0.0, 0.175);
        k.bx(0.2, 0.08, 0.01, WHITE, -0.2, 0.17, 0.176).material = mat(0xffffff);
        k.cy(0.01, 0.2, STEEL, 0.1, 0.3, 0.13, 0.01).rotation.z = 0.4;
        k.cy(0.2, 0.012, glassy(0xdceaf7, 0.5), 0.28, 0.012, 0.08, 0.2, 32);
        const cone = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.2, 24), mat(0xffffff, { roughness: 0.95 }));
        cone.position.set(0.28, 0.12, 0.08); g.add(cone);
    },
};

// one mesh per material: a model is ~15 parts, 30 models would be hundreds of draw calls
function merge(g) {
    g.updateMatrixWorld(true);
    const by = new Map(), old = [];
    g.traverse((o) => {
        if (!o.isMesh) return;
        const geo = o.geometry.clone().toNonIndexed().applyMatrix4(o.matrixWorld);
        for (const n of Object.keys(geo.attributes)) if (n !== "position" && n !== "normal" && n !== "uv") geo.deleteAttribute(n);
        if (!by.has(o.material)) by.set(o.material, []);
        by.get(o.material).push(geo); old.push(o);
    });
    old.forEach((o) => { o.parent.remove(o); o.geometry.dispose(); });
    by.forEach((geos, m) => {
        const mesh = new THREE.Mesh(mergeGeometries(geos), m);
        if (m.transparent) mesh.renderOrder = 2;
        g.add(mesh);
    });
}

// returns a Group; falls back to a plain crate for an unknown key
export function makeProduct(key) {
    const g = new THREE.Group();
    (MODELS[key] || ((gr, k) => k.bx(0.5, 0.5, 0.4, WHITE, 0, 0.25, 0)))(g, kit(g));
    merge(g);
    return g;
}
