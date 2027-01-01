/* ==========================================================================
   DIGIFUND Tech Center · 3D showroom (showroom.html)
   --------------------------------------------------------------------------
   A small cleanroom hall built from procedural geometry: lobby → air shower →
   five product bays (one per product group) → end wall. A guided camera tour
   flies from stop to stop; product models on the shelves open a detail dialog.
   No model files: everything is boxes, cylinders and canvas textures, so the
   page stays light (product photos are 512 px copies in images/showroom/).
   Falls back to a plain gallery when WebGL is unavailable.
   ========================================================================== */

import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { addCleanroom } from "./showroom-room.js?v=20261227a";
import { bakeStatic } from "./showroom-bake.js?v=20261123b";
import { addDetail } from "./showroom-detail.js?v=20261124e";
import { makeProduct } from "./showroom-products.js?v=20261227b";
import { createGuide } from "./showroom-guide.js?v=20261227e";
import { addFab } from "./showroom-fab.js?v=20261227c";
import { swapInGlb } from "./showroom-glb.js?v=20261227b";
import { makeCutout, faceCamera } from "./showroom-cutout.js?v=20261227d";

// shelf products: photo cut-outs (fake 3D). Add ?3d=1 to the URL to see the old procedural 3D models instead.
const CUTOUT = new URLSearchParams(location.search).get("3d") !== "1";

const $ = (s) => document.querySelector(s);
const S = (vi, en) => ({ vi, en: en || vi });
const IMG = (n) => `./assets/images/showroom/${n}.jpg`;
const BIG = (n) => `./assets/images/${n}.jpg`;

/* ------------------------------------------------------------------ copy */
const UI = {
    vi: {
        back: "Trang chủ", loading: "ĐANG TẢI…",
        hint: "Tour tự chạy · kéo để nhìn quanh · bấm vào sản phẩm để xem chi tiết",
        pause: "Tạm dừng tham quan", resume: "Tiếp tục tham quan", replay: "Xem lại từ đầu",
        viewGroup: "Xem nhóm sản phẩm", quote: "Nhận báo giá", next: "Tiếp", detail: "Xem chi tiết & thông số",
        cardMore: "XEM CHI TIẾT →", zone: "KHU", close: "Đóng", prev: "Khu trước", nextL: "Khu tiếp theo",
        navLabel: "Điều hướng tham quan", langBtn: "VI", langAria: "Chuyển sang English",
        title: "Tham quan Digifund Tech Center 3D | Digifund",
        fbTitle: "Digifund Tech Center", fbLead: "Trình duyệt này chưa hỗ trợ 3D, nên chuyến tham quan hiển thị dạng danh sách các khu sản phẩm.",
        home: "./index.html", contact: "./index.html#contact", catalog: "./assets/docs/digifund-profile-2026-vi.pdf", isoBlog: "./phong-sach-cap-do-iso.html",
    },
    en: {
        back: "Home", loading: "LOADING…",
        hint: "The tour plays by itself · drag to look around · click a product for details",
        pause: "Pause the tour", resume: "Resume the tour", replay: "Watch again",
        viewGroup: "View product group", quote: "Get a quote", next: "Next", detail: "Details & specifications",
        cardMore: "VIEW DETAILS →", zone: "ZONE", close: "Close", prev: "Previous bay", nextL: "Next bay",
        navLabel: "Tour navigation", langBtn: "EN", langAria: "Chuyển sang tiếng Việt",
        title: "Digifund Tech Center 3D Virtual Tour | Digifund",
        fbTitle: "Digifund Tech Center", fbLead: "This browser cannot show 3D, so the tour is shown as a list of product bays.",
        home: "./index-en.html", contact: "./index-en.html#contact", catalog: "./assets/docs/digifund-profile-2026-en.pdf", isoBlog: "./cleanroom-iso-classes.html",
    },
};

/* five bays = five product groups; items are representative picks from the catalog */
const BAYS = [
    {
        tint: 0x3b82f6, hero: "wafer",
        title: S("Silicon Wafer & Substrate", "Silicon Wafers & Substrates"),
        desc: S("Wafer silic CZ / FZ, SiC, sapphire, GaN, SiN và wafer mang, cỡ 2″–12″, cho phòng thí nghiệm đến dây chuyền sản xuất.",
            "CZ / FZ silicon, SiC, sapphire, GaN, SiN and carrier wafers, 2″–12″, from the lab bench to the production line."),
        url: S("./san-pham-silicon-wafer-substrate.html", "./silicon-wafer-substrate-products.html"),
        items: [
            { img: "siliconwafer", name: S("Silicon wafer"), desc: S("Wafer silic CZ / FZ, P / N-type, 2″–12″, đánh bóng một hoặc hai mặt.", "CZ / FZ silicon, P / N-type, 2″–12″, single- or double-side polished.") },
            { img: "wafercarbide", name: S("Wafer SiC", "SiC wafer"), desc: S("4H / 6H-SiC, N-type và bán cách điện HPSI, 2″–6″.", "4H / 6H-SiC, N-type and semi-insulating HPSI, 2″–6″.") },
            { img: "sapphire", name: S("Sapphire"), desc: S("Đế sapphire (Al₂O₃) cho epitaxy GaN, LED và quang học.", "Sapphire (Al₂O₃) substrates for GaN epitaxy, LEDs and optics.") },
            { img: "prod-gan-wafer", name: S("GaN wafer"), desc: S("GaN-on-Si, GaN-on-Sapphire, GaN-on-SiC và GaN tự đứng.", "GaN-on-Si, GaN-on-sapphire, GaN-on-SiC and free-standing GaN.") },
            { img: "prod-sin-wafer", name: S("Wafer SiN", "SiN wafer"), desc: S("Wafer phủ màng SiN (LPCVD / PECVD) cho MEMS và quang tử.", "SiN-coated wafers (LPCVD / PECVD) for MEMS and photonics.") },
            { img: "prod-carrier-si-glass", name: S("Wafer mang", "Carrier wafer"), desc: S("Wafer mang silic / thuỷ tinh cho mỏng hoá và bonding tạm thời.", "Silicon / glass carriers for thinning and temporary bonding.") },
        ],
    },
    {
        tint: 0xf59e0b, hero: "litho", yellow: true,
        title: S("Vật liệu chế tạo bán dẫn", "Semiconductor fabrication materials"),
        desc: S("Khu ánh sáng vàng như phòng quang khắc thật: photoresist, HMDS, slurry và pad CMP, bia phún xạ, vật liệu bốc bay.",
            "A yellow-light zone like a real lithography room: photoresists, HMDS, CMP slurries and pads, sputtering targets, evaporation materials."),
        url: S("./san-pham-hoa-chat-vat-tu.html", "./chemicals-and-supplies.html"),
        items: [
            { img: "photorerist", name: S("Photoresist"), desc: S("Photoresist dương / âm, SU-8, photoresist dày, developer TMAH.", "Positive / negative resists, SU-8, thick resists, TMAH developer.") },
            { img: "prod-hmds", name: S("HMDS"), desc: S("Chất tăng bám dính photoresist, cấp điện tử, prime pha hơi hoặc phủ quay.", "Electronic-grade adhesion promoter, vapour prime or spin coat.") },
            { img: "cmp", name: S("CMP slurry"), desc: S("Slurry đánh bóng hoá cơ cho oxide, đồng và tungsten.", "Chemical mechanical polishing slurries for oxide, copper and tungsten.") },
            { img: "prod-cmp-pad", name: S("Pad CMP", "CMP pad"), desc: S("Pad polyurethane cứng / poromeric mềm, rãnh XY, K-groove, đồng tâm.", "Hard polyurethane / soft poromeric pads, XY, K-groove or concentric grooves.") },
            { img: "biaphongxa_sanpham", name: S("Bia phún xạ", "Sputtering target"), desc: S("Bia kim loại, oxide, hợp kim cho lắng đọng màng mỏng PVD.", "Metal, oxide and alloy targets for PVD thin films.") },
            { img: "prod-evap", name: S("Vật liệu bốc bay", "Evaporation materials"), desc: S("Viên, dây kim loại 99,99–99,999% cho bốc bay nhiệt và e-beam.", "99.99–99.999% metal pellets and wire for thermal and e-beam evaporation.") },
        ],
    },
    {
        tint: 0x8b5cf6, hero: "pack",
        title: S("Vật liệu đóng gói tiên tiến", "Advanced packaging materials"),
        desc: S("Băng dicing, lưỡi cắt, underfill, keo epoxy bạc, màng gắn die và hợp chất đúc cho đóng gói chip.",
            "Dicing tapes, blades, underfill, silver epoxy, die attach film and mold compound for chip packaging."),
        url: S("./san-pham-vat-lieu-dong-goi.html", "./advanced-packaging-materials.html"),
        items: [
            { img: "pack-dicing-tape", name: S("Băng dicing", "Dicing tape"), desc: S("Băng UV và băng mài mặt sau cho cắt và mỏng hoá wafer.", "UV and back-grinding tapes for wafer dicing and thinning.") },
            { img: "pack-dicing-blade", name: S("Lưỡi cắt dicing", "Dicing blade"), desc: S("Lưỡi cắt kim cương cho cắt die từ wafer.", "Diamond blades for singulating dies from the wafer.") },
            { img: "prod-underfill", name: S("Underfill"), desc: S("Keo underfill gia cố mối hàn flip-chip.", "Underfill to reinforce flip-chip joints.") },
            { img: "prod-silver-epoxy", name: S("Epoxy bạc", "Silver epoxy"), desc: S("Keo epoxy bạc dẫn điện để gắn die.", "Electrically conductive silver epoxy for die attach.") },
            { img: "prod-daf", name: S("Màng gắn die", "Die attach film"), desc: S("Màng DAF gắn die mỏng, đều, không chảy keo.", "Thin, uniform die attach film without adhesive bleed.") },
            { img: "prod-mold", name: S("Hợp chất đúc", "Mold compound"), desc: S("EMC đúc vỏ chip, độn silica khoảng 70–90 wt%.", "Epoxy mold compound, about 70–90 wt% silica filler.") },
        ],
    },
    {
        tint: 0x06b6d4, hero: "tool",
        title: S("Thiết bị phòng sạch & công nghệ cao", "Cleanroom & hi-tech equipment"),
        desc: S("Thiết bị quy trình và phòng sạch: spin coater, mask aligner, wet bench, tủ hút, đồ phòng sạch, kính hiển vi.",
            "Process and cleanroom equipment: spin coaters, mask aligners, wet benches, fume hoods, cleanroom garments, microscopes."),
        url: S("./san-pham-thiet-bi-phong-sach.html", "./cleanroom-lab-equipment.html"),
        items: [
            { img: "prod-spin-coater", name: S("Spin coater"), desc: S("100–10 000 rpm, mẫu nhỏ đến 8″, giữ mẫu chân không.", "100–10,000 rpm, small samples up to 8″, vacuum chuck.") },
            { img: "prod-mask-aligner", name: S("Mask aligner"), desc: S("Đến 6″, UV 365–436 nm, độ phân giải khoảng 1–2 µm.", "Up to 6″, UV 365–436 nm, about 1–2 µm resolution.") },
            { img: "prod-wet-bench", name: S("Wet bench"), desc: S("PP / PVDF cho axit và HF, inox 316 cho dung môi, wafer 2″–12″.", "PP / PVDF for acids and HF, 316 stainless for solvents, 2″–12″ wafers.") },
            { img: "prod-fume-hood", name: S("Tủ hút", "Fume hood"), desc: S("1,2 / 1,5 / 1,8 m, vận tốc mặt 0,4–0,6 m/s, chuẩn EN 14175.", "1.2 / 1.5 / 1.8 m, 0.4–0.6 m/s face velocity, EN 14175.") },
            { img: "bunnysuit", name: S("Đồ phòng sạch", "Cleanroom garments"), desc: S("Bunny suit, găng tay, khẩu trang cho phòng sạch ISO 4 – ISO 7.", "Bunny suits, gloves and masks for ISO 4 – ISO 7 cleanrooms.") },
            { img: "prod-microscope", name: S("Kính hiển vi", "Microscope"), desc: S("50×–1000×, BF / DF / DIC, bàn mẫu wafer 4″–8″.", "50×–1000×, BF / DF / DIC, 4″–8″ wafer stage.") },
        ],
    },
    {
        tint: 0x10b981, hero: "energy",
        title: S("Năng lượng tái tạo & vật liệu nano", "Renewable energy & nanomaterials"),
        desc: S("Thiết bị nghiên cứu pin, pin nhiên liệu và vật liệu nano: graphene oxide, ống nano carbon, nano vàng, TiO₂.",
            "Battery and fuel-cell research equipment and nanomaterials: graphene oxide, carbon nanotubes, gold nanoparticles, TiO₂."),
        url: S("./san-pham-nang-luong-tai-tao.html", "./renewable-energy-materials.html"),
        items: [
            { img: "prod-battery", name: S("Nghiên cứu pin", "Battery research"), desc: S("Chế tạo điện cực, lắp cell trong glovebox, máy thử pin đa kênh.", "Electrode making, glovebox cell assembly, multichannel battery testers.") },
            { img: "prod-fuel-cell", name: S("Pin nhiên liệu", "Fuel cell"), desc: S("Trạm thử pin nhiên liệu PEMFC / DMFC, 50 W – 10 kW.", "PEMFC / DMFC fuel-cell test stations, 50 W – 10 kW.") },
            { img: "grapheneoxide", name: S("Graphene oxide"), desc: S("Graphene oxide phân tán 4 mg/mL.", "Graphene oxide dispersion, 4 mg/mL.") },
            { img: "ongnanocarbon", name: S("Ống nano carbon", "Carbon nanotubes"), desc: S("CNT đa lớp độ tinh khiết > 95%, Ø 10–20 nm.", "Multi-walled CNTs, > 95% purity, Ø 10–20 nm.") },
            { img: "nanovang", name: S("Nano vàng", "Gold nanoparticles"), desc: S("Nano vàng 20 nm dạng phân tán.", "20 nm gold nanoparticle dispersion.") },
            { img: "botnanotio2", name: S("TiO₂ nano"), desc: S("TiO₂ P25 anatase / rutile ≥ 99,5% và TiO₂ anatase 20 nm.", "TiO₂ P25 anatase / rutile ≥ 99.5% and 20 nm anatase TiO₂.") },
        ],
    },
];

/* stops of the tour: lobby, air shower, five bays, end wall */
const STOP_INFO = [
    { title: S("Sảnh Digifund Tech Center", "Digifund Tech Center lobby"),
      desc: S("Mô phỏng một trung tâm công nghệ kiểu phòng sạch, nơi trưng bày năm nhóm sản phẩm bán dẫn Digifund cung cấp tại Việt Nam.",
          "A cleanroom-style technology center showcasing the five semiconductor product groups Digifund supplies in Vietnam."),
      cta: [["catalogL", "catalog"], ["quote", "contact"]] },
    { title: S("Buồng thổi khí (air shower)", "Air shower"),
      desc: S("Luồng khí lọc HEPA thổi bụi khỏi đồ bảo hộ trước khi vào phòng sạch. Bên trong, dòng khí thổi đều từ trần xuống sàn để giữ cấp sạch ISO 5–7.",
          "HEPA-filtered jets blow particles off garments before entering the cleanroom. Inside, air flows evenly from ceiling to floor to hold ISO 5–7 cleanliness."),
      cta: [["isoL", "isoBlog"]] },
    ...BAYS.map((b) => ({ bay: b })),
    { title: S("Cảm ơn bạn đã ghé thăm", "Thanks for visiting"),
      desc: S("Gửi nhu cầu vật liệu hoặc thiết bị, đội ngũ kỹ thuật Digifund sẽ tư vấn và báo giá trong 24 giờ làm việc.",
          "Tell us the materials or equipment you need and Digifund's technical team will advise and quote within 24 business hours."),
      cta: [["quote", "contact"], ["catalogL", "catalog"]] },
];
UI.vi.hintTouch = "Tour tự chạy · vuốt để nhìn quanh · chạm vào sản phẩm để xem chi tiết";
UI.en.hintTouch = "The tour plays by itself · swipe to look around · tap a product for details";
UI.vi.catalogL = "Xem catalog"; UI.en.catalogL = "View catalog";
UI.vi.isoL = "Tìm hiểu cấp độ phòng sạch"; UI.en.isoL = "About cleanroom classes";
UI.vi.voiceOn = "Bật thuyết minh bằng giọng nói"; UI.en.voiceOn = "Turn on spoken narration";
UI.vi.voiceOff = "Tắt thuyết minh"; UI.en.voiceOff = "Turn off narration";

/* what the robot guide "Dig" says at each stop */
function guideLine(k) {
    const info = STOP_INFO[k];
    if (info.bay) {
        const n = String(BAYS.indexOf(info.bay) + 1).padStart(2, "0");
        return lang === "en"
            ? `Zone ${n}: ${info.bay.title.en}. Click any product to see its details.`
            : `Khu ${n}: ${info.bay.title.vi}. Bấm vào sản phẩm bất kỳ để xem thông số nhé.`;
    }
    const L8 = [
        S("Xin chào, mình là Dig, hướng dẫn viên của Digifund Tech Center. Cứ đi theo mình nhé!", "Hi, I'm Dig, your guide at Digifund Tech Center. Follow me!"),
        S("Đây là buồng thổi khí. Luồng khí HEPA thổi sạch bụi trước khi mình vào phòng sạch.", "This is the air shower. HEPA jets blow the dust off before we enter the cleanroom."),
    ];
    if (k < 2) return L8[k][lang];
    return lang === "en" ? "Thanks for visiting! Ask Digifund for a quote anytime." : "Cảm ơn bạn đã ghé thăm! Cần báo giá cứ nhắn Digifund nhé.";
}

/* ------------------------------------------------------------------ language */
let lang = (() => {
    const q = new URLSearchParams(location.search).get("lang");
    if (q === "en" || q === "vi") return q;
    try { return localStorage.getItem("digifund-lang") === "en" ? "en" : "vi"; } catch (e) { return "vi"; }
})();
const t = (k) => UI[lang][k];
const L = (o) => (o ? o[lang] : "");

function applyStaticCopy() {
    document.documentElement.lang = lang;
    document.title = t("title");
    document.querySelectorAll("[data-t]").forEach((el) => {
        const k = el.dataset.t === "hint" && coarse ? "hintTouch" : el.dataset.t;
        el.textContent = t(k);
    });
    $("#srBack").href = t("home") + "#value-chain";
    $("#srLang").textContent = t("langBtn");
    $("#srLang").setAttribute("aria-label", t("langAria"));
    $("#srPrev").setAttribute("aria-label", t("prev"));
    $("#srNext").setAttribute("aria-label", t("nextL"));
    $("#srNav").setAttribute("aria-label", t("navLabel"));
    $("#srModalClose").setAttribute("aria-label", t("close"));
    $("#srModalQuote").href = t("contact");
}

/* ------------------------------------------------------------------ fallback */
function webgl() {
    try { const c = document.createElement("canvas"); return !!(c.getContext("webgl2") || c.getContext("webgl")); } catch (e) { return false; }
}
function fallback() {
    document.body.classList.add("is-fallback");
    ["#srCanvas", "#srIntro", "#srPanel", "#srNav"].forEach((s) => { const el = $(s); if (el) el.hidden = true; });
    $("#srCanvas").style.display = "none";
    $("#srIntro").style.display = "none";
    const fb = $("#srFallback");
    fb.hidden = false;
    fb.innerHTML = `<h1>${t("fbTitle")}</h1><p>${t("fbLead")}</p>` + BAYS.map((b, i) => `
        <section class="sr-fb-bay"><h2>${String(i + 1).padStart(2, "0")} · ${L(b.title)}</h2><p>${L(b.desc)}</p>
        <div class="sr-fb-grid">${b.items.map((it) => `<a class="sr-fb-card" href="${L(b.url)}"><img src="${IMG(it.img)}" alt="${L(it.name)}" loading="lazy"><span>${L(it.name)}</span></a>`).join("")}</div></section>`).join("");
}

/* ------------------------------------------------------------------ state */
let started = null, autoplay = false;
const coarse = matchMedia("(pointer: coarse)").matches;
const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;
const small = matchMedia("(max-width: 720px), (pointer: coarse)").matches;

$("#srLang").addEventListener("click", () => {
    lang = lang === "vi" ? "en" : "vi";
    try { localStorage.setItem("digifund-lang", lang); } catch (e) {}
    const u = new URL(location.href); u.searchParams.set("lang", lang); history.replaceState(null, "", u);
    applyStaticCopy();
    if (scene3d) scene3d.relabel();
    if (document.body.classList.contains("is-fallback")) fallback();
    else if (scene3d) showStop(scene3d.stop, true);
});
applyStaticCopy();

let scene3d = null;
if (!webgl()) fallback();
else {
    try { scene3d = build(); } catch (err) { console.error(err); fallback(); }
}

/* ======================================================================
   3D scene
   ====================================================================== */
function build() {
    const canvas = $("#srCanvas");
    const renderer = new THREE.WebGLRenderer({ canvas, antialias: !small, powerPreference: "high-performance" });
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, small ? 1.25 : 1.5));
    renderer.setSize(innerWidth, innerHeight, false);
    // GPU reset / tab-memory pressure: drop to the plain gallery instead of a frozen black canvas
    canvas.addEventListener("webglcontextlost", (e) => { e.preventDefault(); setTimeout(() => { if (renderer.getContext().isContextLost()) fallback(); }, 3000); });
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    const maxAniso = renderer.capabilities.getMaxAnisotropy();

    const scene = new THREE.Scene();
    const BGC = 0xe6edf5;
    scene.background = new THREE.Color(BGC);
    scene.fog = new THREE.Fog(BGC, 16, 46);
    const pmrem = new THREE.PMREMGenerator(renderer);
    scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.55;

    const camera = new THREE.PerspectiveCamera(50, innerWidth / innerHeight, 0.05, 120);

    scene.add(new THREE.HemisphereLight(0xffffff, 0xd5dde8, 1.6));
    const sun = new THREE.DirectionalLight(0xffffff, 1.1);
    sun.position.set(3, 10, 4);
    scene.add(sun);

    /* ---------------- textures */
    const manager = new THREE.LoadingManager();
    const loader = new THREE.TextureLoader(manager);
    const logoTex = loader.load("./assets/images/logo-2.png");
    manager.onProgress = (_, done, total) => { $("#srProgress").style.transform = `scaleX(${done / total})`; };

    const canvasTex = (w, h, draw, repeat) => {
        const c = document.createElement("canvas");
        c.width = w; c.height = h;
        draw(c.getContext("2d"), w, h);
        const tx = new THREE.CanvasTexture(c);
        tx.colorSpace = THREE.SRGBColorSpace;
        tx.anisotropy = maxAniso;
        if (repeat) { tx.wrapS = tx.wrapT = THREE.RepeatWrapping; tx.repeat.set(repeat[0], repeat[1]); }
        return tx;
    };
    const hex = (n) => "#" + n.toString(16).padStart(6, "0");

    // raised-floor tiles (0.6 m) with perforations; one texture covers 2.4 m
    const floorTex = canvasTex(512, 512, (g, s) => {
        g.fillStyle = "#e4e9ef"; g.fillRect(0, 0, s, s);
        const n = 4, q = s / n;
        for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) {
            const shade = 226 + ((i * 7 + j * 3) % 5);
            g.fillStyle = `rgb(${shade},${shade + 4},${shade + 9})`;
            g.fillRect(i * q + 2, j * q + 2, q - 4, q - 4);
            if ((i + j) % 3 === 0) {           // perforated tile
                g.fillStyle = "rgba(120,135,155,0.28)";
                for (let a = 0; a < 9; a++) for (let b = 0; b < 9; b++) {
                    g.beginPath(); g.arc(i * q + 14 + a * 12.5, j * q + 14 + b * 12.5, 2.2, 0, 6.3); g.fill();
                }
            }
        }
        g.strokeStyle = "#c3ccd7"; g.lineWidth = 3;
        for (let i = 0; i <= n; i++) { g.beginPath(); g.moveTo(i * q, 0); g.lineTo(i * q, s); g.stroke(); g.beginPath(); g.moveTo(0, i * q); g.lineTo(s, i * q); g.stroke(); }
    }, [14 / 2.4, 56 / 2.4]);

    // ceiling: fan-filter units 1.2 × 0.6 m in an aluminium grid; texture covers 2.4 m
    const ceilTex = canvasTex(512, 512, (g, s) => {
        g.fillStyle = "#b9c3cf"; g.fillRect(0, 0, s, s);
        const cw = s / 2, ch = s / 4;
        for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) {
            const x = i * cw + 5, y = j * ch + 5, w = cw - 10, h = ch - 10;
            g.fillStyle = "#f7f9fc"; g.fillRect(x, y, w, h);
            g.fillStyle = "rgba(150,165,185,0.22)";
            for (let a = 8; a < w - 4; a += 9) for (let b = 8; b < h - 4; b += 9) g.fillRect(x + a, y + b, 2, 2);
        }
    }, [14 / 2.4, 56 / 2.4]);

    // wall: white sandwich panels 1.2 m wide, return-air grille near the floor
    const wallTex = canvasTex(256, 768, (g, w, h) => {
        g.fillStyle = "#f2f5f9"; g.fillRect(0, 0, w, h);
        g.fillStyle = "#d3dbe5"; g.fillRect(0, 0, 3, h); g.fillRect(w - 3, 0, 3, h);
        g.fillStyle = "#e4e9f0"; g.fillRect(0, h * 0.72, w, 3);
        g.fillStyle = "#c9d2dd"; g.fillRect(40, h - 120, w - 80, 70);
        g.fillStyle = "#aab5c3";
        for (let y = h - 114; y < h - 54; y += 8) g.fillRect(46, y, w - 92, 3);
    }, [56 / 1.2, 1]);

    // brushed stainless: horizontal streaks drive the roughness
    const brushed = canvasTex(256, 256, (g, s) => {
        g.fillStyle = "#5c5c5c"; g.fillRect(0, 0, s, s);
        for (let k = 0; k < 900; k++) {
            const v = 84 + Math.random() * 16 | 0;
            g.fillStyle = `rgb(${v},${v},${v})`; g.fillRect(Math.random() * s, Math.random() * s, 20 + Math.random() * 90, 1);
        }
    }, [2, 2]);
    brushed.colorSpace = THREE.NoColorSpace;

    /* ---------------- materials */
    const M = {
        floor: new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.32, metalness: 0.05 }),
        ceil: new THREE.MeshBasicMaterial({ map: ceilTex, color: 0xffffff }),
        wall: new THREE.MeshStandardMaterial({ map: wallTex, roughness: 0.6 }),
        white: new THREE.MeshStandardMaterial({ color: 0xf6f8fb, roughness: 0.45 }),
        steel: new THREE.MeshStandardMaterial({ color: 0xc9d1da, roughness: 1, metalness: 1, roughnessMap: brushed }),
        dark: new THREE.MeshStandardMaterial({ color: 0x1f2a3a, roughness: 0.5, metalness: 0.3 }),
        glass: new THREE.MeshStandardMaterial({ color: 0xd6e6f7, roughness: 0.05, metalness: 0.1, transparent: true, opacity: 0.2, depthWrite: false }),
        lamp: new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false }),
        lampY: new THREE.MeshBasicMaterial({ color: 0xffcf5a, toneMapped: false }),
    };
    const box = (w, h, d, mat, x, y, z, parent = scene) => {
        const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
        m.position.set(x, y, z); parent.add(m); return m;
    };
    const plane = (w, h, mat, parent = scene) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat); parent.add(m); return m; };

    /* ---------------- hall shell: z from +14 (lobby) to -40 (end wall), x ±7, height 3.6 */
    const H = 3.6, W = 14, Z0 = 14, Z1 = -40, LEN = Z0 - Z1, ZC = (Z0 + Z1) / 2;
    const floor = plane(W, LEN, M.floor); floor.rotation.x = -Math.PI / 2; floor.position.set(0, 0, ZC);
    const ceil = plane(W, LEN, M.ceil); ceil.rotation.x = Math.PI / 2; ceil.position.set(0, H, ZC);
    [-1, 1].forEach((s) => { const w = plane(LEN, H, M.wall); w.rotation.y = -s * Math.PI / 2; w.position.set(s * W / 2, H / 2, ZC); });
    const endWall = plane(W, H, M.wall); endWall.position.set(0, H / 2, Z1);
    const backWall = plane(W, H, M.wall); backWall.rotation.y = Math.PI; backWall.position.set(0, H / 2, Z0);
    // lobby carpet
    const rug = plane(W - 0.2, 7.2, new THREE.MeshStandardMaterial({ color: 0xc9d4e2, roughness: 0.85 }));
    rug.rotation.x = -Math.PI / 2; rug.position.set(0, 0.004, 10.4);

    // ceiling light strips along the aisle (every 2.4 m), yellow inside the lithography bay
    const yellowBayZ = -3 - 8 * BAYS.findIndex((b) => b.yellow) - 1.3;
    for (let z = 12; z > -39; z -= 2.4) {
        const yellow = Math.abs(z - yellowBayZ) < 4.2;
        [-2.6, 2.6].forEach((x) => box(0.22, 0.03, 1.5, yellow ? M.lampY : M.lamp, x, H - 0.02, z));
    }

    // aisle guide lines on the floor
    const lineMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6, transparent: true, opacity: 0.55 });
    [-1.7, 1.7].forEach((x) => { const l = plane(0.06, 42.5, lineMat); l.rotation.x = -Math.PI / 2; l.position.set(x, 0.006, -18.5 + 0.0); });

    /* ---------------- entrance: front wall z=6.5 (lobby side), inner wall z=3.5, air shower between */
    const DOOR = 1.3, DOOR_H = 2.4;
    function wallAcross(z, windows) {
        [-1, 1].forEach((s) => {
            const x0 = s * DOOR, x1 = s * W / 2, cx = (x0 + x1) / 2, w = Math.abs(x1 - x0);
            if (!windows) { box(w, H, 0.2, M.white, cx, H / 2, z); return; }
            box(w, 1.0, 0.2, M.white, cx, 0.5, z);                 // sill
            box(w, H - 2.3, 0.2, M.white, cx, 2.3 + (H - 2.3) / 2, z); // header
            const gl = plane(w, 1.3, M.glass); gl.position.set(cx, 1.65, z);
            for (let x = x0; Math.abs(x) <= W / 2 + 0.01; x += s * 1.425) box(0.08, 1.3, 0.22, M.steel, x, 1.65, z);
        });
        box(DOOR * 2, H - DOOR_H, 0.2, M.white, 0, DOOR_H + (H - DOOR_H) / 2, z);
    }
    wallAcross(6.5, false);
    wallAcross(3.5, true);
    // air-shower side walls with nozzle grid
    const nozzleTex = canvasTex(256, 256, (g, s) => {
        g.fillStyle = "#d9e0e8"; g.fillRect(0, 0, s, s);
        for (let a = 0; a < 4; a++) for (let b = 0; b < 4; b++) {
            const x = 32 + a * 64, y = 32 + b * 64;
            g.fillStyle = "#9aa7b7"; g.beginPath(); g.arc(x, y, 15, 0, 6.3); g.fill();
            g.fillStyle = "#4b5868"; g.beginPath(); g.arc(x, y, 7, 0, 6.3); g.fill();
        }
    }, [3, 2.4]);
    const nozzleMat = new THREE.MeshStandardMaterial({ map: nozzleTex, roughness: 0.35, metalness: 0.6 });
    [-1, 1].forEach((s) => { const p = plane(3, H, nozzleMat); p.rotation.y = -s * Math.PI / 2; p.position.set(s * DOOR, H / 2, 5); });
    box(DOOR * 2, 0.02, 3, M.steel, 0, 0.01, 5);   // steel floor plate

    // sliding glass doors (two leaves per opening), opened by camera proximity
    const doors = [6.5, 3.5].map((z) => {
        const leaves = [-1, 1].map((s) => {
            const g = new THREE.Group(); g.userData.dynamic = true;
            const glassLeaf = box(DOOR, DOOR_H, 0.03, M.glass, 0, DOOR_H / 2, 0, g);
            glassLeaf.renderOrder = 2;
            const frame = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(DOOR, DOOR_H, 0.03)), new THREE.LineBasicMaterial({ color: 0x8794a6 }));
            frame.position.y = DOOR_H / 2; g.add(frame);
            box(0.04, 0.5, 0.06, M.steel, -s * (DOOR / 2 - 0.12), 1.1, 0.03, g);   // handle
            g.position.set(s * DOOR / 2, 0, z);
            scene.add(g);
            return { g, s };
        });
        return { z, leaves, open: 0 };
    });

    // entrance sign (lobby side)
    const entranceSign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.85), new THREE.MeshBasicMaterial({ toneMapped: false }));
    entranceSign.position.set(0, 3.0, 6.62);
    scene.add(entranceSign);

    const pickables = [];          // card meshes
    const heroes = [];             // rotating hero models
    const relabelers = [];         // redraw functions run on language change
    const bayFrames = [];          // per bay: shelf geometry for camera framing

    // end wall sign
    const endMat = new THREE.MeshBasicMaterial({ toneMapped: false });
    const endSign = new THREE.Mesh(new THREE.PlaneGeometry(4.8, 2.4), endMat);
    endSign.position.set(0, 1.85, Z1 + 0.02); scene.add(endSign);

    /* ---------------- hero models (≈0.6 m, sit inside a 1 m glass case) */
    function HERO_dieTex() {
        return canvasTex(512, 512, (g, s) => {
            g.fillStyle = "#0b1532"; g.fillRect(0, 0, s, s);
            g.save(); g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 6, 0, 6.3); g.clip();
            const n = 14, q = s / n;
            for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
                const hue = 200 + ((a * 13 + b * 29) % 90);
                g.fillStyle = `hsl(${hue},70%,${48 + ((a + b) % 3) * 6}%)`;
                g.fillRect(a * q + 3, b * q + 3, q - 6, q - 6);
            }
            g.restore();
            g.strokeStyle = "#c7d2fe"; g.lineWidth = 8; g.beginPath(); g.arc(s / 2, s / 2, s / 2 - 6, 0, 6.3); g.stroke();
        });
    }
    const HERO = {
        wafer() {
            const g = new THREE.Group();
            const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.012, 64),
                [new THREE.MeshStandardMaterial({ color: 0xaab4c4, metalness: 0.8, roughness: 0.25 }),
                 new THREE.MeshStandardMaterial({ map: HERO_dieTex(), metalness: 0.55, roughness: 0.2 }),
                 new THREE.MeshStandardMaterial({ color: 0x8b95a5, metalness: 0.8, roughness: 0.3 })]);
            disc.rotation.x = Math.PI / 2; disc.position.y = 0.18;
            g.add(disc);
            const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.08, 0.2, 24), M.steel); stand.position.y = -0.1; g.add(stand);
            for (let k = 0; k < 4; k++) {   // small stack of bare wafers
                const w = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.008, 48), new THREE.MeshStandardMaterial({ color: 0x9aa6b8, metalness: 0.9, roughness: 0.15 }));
                w.position.set(0.28, -0.32 + k * 0.03, 0.2); g.add(w);
            }
            g.userData.spin = (dt) => { g.rotation.y += dt * 0.45; };
            return g;
        },
        litho(tint) {
            const g = new THREE.Group();
            const amberGlass = new THREE.MeshStandardMaterial({ color: 0x7a3d06, roughness: 0.15, metalness: 0.1, transparent: true, opacity: 0.88 });
            const cap = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 });
            const label = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 });
            [[-0.2, 0.08], [0, -0.12], [0.2, 0.08]].forEach(([x, z], k) => {
                const b = new THREE.Group();
                b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.28, 32), amberGlass));
                const l = new THREE.Mesh(new THREE.CylinderGeometry(0.077, 0.077, 0.12, 32, 1, true), label); l.position.y = -0.01; b.add(l);
                const n = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.06, 0.06, 24), amberGlass); n.position.y = 0.17; b.add(n);
                const c = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.05, 24), cap); c.position.y = 0.22; b.add(c);
                b.position.set(x, -0.2, z); b.scale.setScalar(k === 1 ? 1.15 : 1);
                g.add(b);
            });
            const target = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.04, 48), new THREE.MeshStandardMaterial({ color: 0xc8834a, metalness: 1, roughness: 0.22 }));
            target.position.set(0, 0.2, 0.05); target.rotation.x = Math.PI / 2.6; g.add(target);
            g.userData.spin = (dt) => { g.rotation.y += dt * 0.35; };
            return g;
        },
        pack(tint) {
            const g = new THREE.Group();
            const ring = new THREE.Shape(); ring.absarc(0, 0, 0.36, 0, Math.PI * 2);
            const hole = new THREE.Path(); hole.absarc(0, 0, 0.3, 0, Math.PI * 2, true); ring.holes.push(hole);
            const frame = new THREE.Mesh(new THREE.ExtrudeGeometry(ring, { depth: 0.012, bevelEnabled: false, curveSegments: 48 }), M.steel);
            frame.rotation.x = -Math.PI / 2; g.add(frame);
            const tape = new THREE.Mesh(new THREE.CircleGeometry(0.3, 48), new THREE.MeshStandardMaterial({ color: 0x7cc4f2, transparent: true, opacity: 0.55, roughness: 0.3, side: THREE.DoubleSide }));
            tape.rotation.x = -Math.PI / 2; tape.position.y = 0.006; g.add(tape);
            const wafer = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.01, 48),
                [M.steel, new THREE.MeshStandardMaterial({ map: HERO_dieTex(), metalness: 0.5, roughness: 0.25 }), M.steel]);
            wafer.position.y = 0.014; g.add(wafer);
            const chip = new THREE.Group();
            chip.add(new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.035, 0.2), new THREE.MeshStandardMaterial({ color: 0x14161b, roughness: 0.45 })));
            const gold = new THREE.MeshStandardMaterial({ color: 0xd4a945, metalness: 1, roughness: 0.25 });
            for (let k = 0; k < 6; k++) [-1, 1].forEach((sd) => {
                const p = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.012, 0.05), gold);
                p.position.set(-0.08 + k * 0.032, -0.01, sd * 0.12); chip.add(p);
            });
            const top = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.002, 0.08), new THREE.MeshBasicMaterial({ color: tint, toneMapped: false }));
            top.position.y = 0.019; chip.add(top);
            chip.position.y = 0.3; chip.userData.dynamic = true; g.add(chip);
            g.position.y = -0.15;
            g.userData.spin = (dt, time) => { g.rotation.y += dt * 0.3; chip.position.y = 0.3 + Math.sin(time * 1.4) * 0.04; chip.rotation.y -= dt * 0.8; };
            return g;
        },
        tool(tint) {
            const g = new THREE.Group();
            box(0.56, 0.24, 0.5, M.white, 0, -0.22, 0, g);
            box(0.2, 0.04, 0.01, new THREE.MeshBasicMaterial({ color: tint, toneMapped: false }), 0.12, -0.18, 0.256, g);
            const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.17, 0.12, 48, 1, true), new THREE.MeshStandardMaterial({ color: 0x9aa5b4, metalness: 0.7, roughness: 0.3, side: THREE.DoubleSide }));
            bowl.position.y = -0.04; g.add(bowl);
            const chuck = new THREE.Group();
            chuck.add(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.06, 24), M.dark));
            const w = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.006, 48),
                [M.steel, new THREE.MeshStandardMaterial({ map: HERO_dieTex(), metalness: 0.5, roughness: 0.2 }), M.steel]);
            w.position.y = 0.035; chuck.add(w);
            chuck.position.y = -0.04; chuck.userData.dynamic = true; g.add(chuck);
            const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.01, 48), M.glass);
            lid.position.set(0, 0.2, -0.12); lid.rotation.x = -0.9; g.add(lid);
            g.userData.spin = (dt) => { chuck.rotation.y += dt * 9; g.rotation.y += dt * 0.2; };
            return g;
        },
        energy(tint) {
            const g = new THREE.Group();
            const cellTex = canvasTex(256, 384, (c, w, h) => {
                c.fillStyle = "#cbd5e1"; c.fillRect(0, 0, w, h);
                for (let a = 0; a < 4; a++) for (let b = 0; b < 6; b++) {
                    c.fillStyle = "#13265c"; c.fillRect(6 + a * 62, 6 + b * 63, 56, 57);
                    c.strokeStyle = "rgba(180,200,255,0.35)"; c.lineWidth = 1;
                    for (let k = 1; k < 4; k++) { c.beginPath(); c.moveTo(6 + a * 62 + k * 14, 6 + b * 63); c.lineTo(6 + a * 62 + k * 14, 63 + b * 63); c.stroke(); }
                }
            });
            const panel = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.012, 0.6), [M.steel, M.steel, new THREE.MeshStandardMaterial({ map: cellTex, metalness: 0.4, roughness: 0.18 }), M.steel, M.steel, M.steel]);
            panel.rotation.x = -0.55; panel.position.set(-0.1, 0.05, 0); g.add(panel);
            const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.3, 12), M.steel); leg.position.set(-0.1, -0.2, 0.05); g.add(leg);
            const wrap = new THREE.MeshStandardMaterial({ color: tint, roughness: 0.35, metalness: 0.2 });
            [0.2, 0.3].forEach((x, k) => {
                const b = new THREE.Group();
                b.add(new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.2, 32), wrap));
                const tp = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.046, 0.012, 32), M.steel); tp.position.y = 0.105; b.add(tp);
                b.position.set(x, -0.25, k ? -0.12 : 0.1); g.add(b);
            });
            g.userData.spin = (dt) => { g.rotation.y += dt * 0.3; };
            return g;
        },
    };

    /* ---------------- canvas labels (redrawn per language) */
    const FONT = '"Geist", "Segoe UI", system-ui, sans-serif';
    const DISPLAY = '"Be Vietnam Pro", "Geist", "Segoe UI", sans-serif';
    function wrap(g, text, maxW, maxLines) {
        const words = text.split(" "), lines = [];
        let cur = "";
        words.forEach((w) => {
            const tryL = cur ? cur + " " + w : w;
            if (g.measureText(tryL).width > maxW && cur) { lines.push(cur); cur = w; } else cur = tryL;
        });
        if (cur) lines.push(cur);
        return lines.slice(0, maxLines);
    }
    function roundRect(g, x, y, w, h, r) { g.beginPath(); g.roundRect(x, y, w, h, r); }
    function plateTexture(it, bay) {
        return canvasTex(768, 128, (g, w, h) => {
            g.fillStyle = "#ffffff"; roundRect(g, 0, 0, w, h, 16); g.fill();
            g.fillStyle = hex(bay.tint); g.fillRect(14, 16, 10, h - 32);
            g.fillStyle = "#0b1b3a"; g.textBaseline = "middle";
            let fs = 62;
            do { g.font = `700 ${fs}px ${DISPLAY}`; fs -= 2; } while (g.measureText(L(it.name)).width > w - 50 && fs > 20);
            g.fillText(L(it.name), 44, h / 2 + 3);
        });
    }
    function signTexture(i, bay) {
        return canvasTex(1280, 160, (g, w, h) => {
            g.fillStyle = "#0b1b3a"; roundRect(g, 0, 0, w, h, 18); g.fill();
            g.fillStyle = hex(bay.tint); roundRect(g, 14, 14, 132, h - 28, 12); g.fill();
            g.fillStyle = "#ffffff"; g.font = `600 30px ${FONT}`; g.textBaseline = "middle"; g.textAlign = "center";
            g.fillText(t("zone"), 80, 58); g.font = `800 46px ${DISPLAY}`; g.fillText(String(i + 1).padStart(2, "0"), 80, 104);
            g.textAlign = "left";
            const title = L(bay.title).toUpperCase();
            let fs = 60;
            do { g.font = `700 ${fs}px ${DISPLAY}`; fs -= 2; } while (g.measureText(title).width > w - 210 && fs > 30);
            g.fillText(title, 176, h / 2 + 2);
        });
    }
    function monitorTex(tint) {
        return canvasTex(256, 160, (g, w, h) => {
            g.fillStyle = "#0b1b3a"; g.fillRect(0, 0, w, h);
            g.strokeStyle = hex(tint); g.lineWidth = 3; g.beginPath();
            for (let x = 0; x <= w; x += 8) g.lineTo(x, 100 - Math.sin(x / 22) * 22 - (x % 40 === 0 ? 10 : 0));
            g.stroke();
            g.fillStyle = "#93c5fd"; g.font = `600 18px ${FONT}`; g.fillText("ISO 5 · 21.0 °C · 45 %RH", 14, 30);
            g.fillStyle = "rgba(147,197,253,0.4)"; for (let k = 0; k < 5; k++) g.fillRect(14, 130 + (k % 2) * 8, 40 + k * 30, 3);
        });
    }
    function entranceTexture() {
        return canvasTex(1344, 272, (g, w, h) => {
            g.fillStyle = "#0b1b3a"; roundRect(g, 0, 0, w, h, 20); g.fill();
            const img = logoTex.image;
            if (img && img.width) g.drawImage(img, 40, 46, 180, 180 * img.height / img.width);
            g.fillStyle = "#ffffff"; g.font = `800 76px ${DISPLAY}`; g.textBaseline = "middle";
            g.fillText("DIGIFUND", 250, 108);
            const w1 = g.measureText("DIGIFUND ").width;
            g.fillStyle = "#60a5fa"; g.font = `700 76px ${DISPLAY}`;
            g.fillText("TECH CENTER", 250 + w1, 108);
            g.fillStyle = "#bfdbfe"; g.font = `500 38px ${FONT}`;
            g.fillText(lang === "vi" ? "Phòng sạch ISO 5–7 · Vật liệu & thiết bị bán dẫn" : "ISO 5–7 cleanroom · Semiconductor materials & equipment", 252, 200);
        });
    }
    function endTexture() {
        return canvasTex(1200, 600, (g, w, h) => {
            g.fillStyle = "#0b1b3a"; roundRect(g, 0, 0, w, h, 26); g.fill();
            const img = logoTex.image;
            if (img && img.width) g.drawImage(img, w / 2 - 95, 40, 190, 190 * img.height / img.width);
            g.textAlign = "center"; g.textBaseline = "middle";
            g.fillStyle = "#ffffff"; g.font = `800 84px ${DISPLAY}`; g.fillText("DIGIFUND", w / 2, 280);
            g.fillStyle = "#bfdbfe"; g.font = `500 38px ${FONT}`;
            g.fillText(lang === "vi" ? "Vật liệu & thiết bị bán dẫn tại Việt Nam" : "Semiconductor materials & equipment in Vietnam", w / 2, 360);
            g.fillStyle = "#60a5fa"; g.font = `600 40px ${FONT}`;
            g.fillText("semiconductor@digifund.vn  ·  +84 979 324 567", w / 2, 450);
        });
    }
    relabelers.push(() => {
        entranceSign.material.map = entranceTexture(); entranceSign.material.needsUpdate = true;
        endMat.map = endTexture(); endMat.needsUpdate = true;
    });
    const relabel = () => relabelers.forEach((f) => { const m = f(); });

    /* ---------------- bays */

    BAYS.forEach((bay, i) => {
        const s = i % 2 === 0 ? -1 : 1;
        const z0 = -3 - 8 * i;
        const zc = z0 - 1.3;                  // shelf centre
        const xb = s * 6.85;                   // back panel
        const tint = bay.tint;
        const tintMat = new THREE.MeshBasicMaterial({ color: tint, toneMapped: false });
        const face = s < 0 ? Math.PI / 2 : -Math.PI / 2;   // rotation that turns a +z plane toward the aisle

        // floor zone
        const zone = plane(2.7, 7.6, new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.07, depthWrite: false }));
        zone.rotation.x = -Math.PI / 2; zone.position.set(s * 5.6, 0.005, z0 - 0.3);
        const edge = plane(0.05, 7.6, new THREE.MeshBasicMaterial({ color: tint, transparent: true, opacity: 0.7 }));
        edge.rotation.x = -Math.PI / 2; edge.position.set(s * 4.25, 0.007, z0 - 0.3);

        // shelving: back, sides, base cabinet, two boards, top cap, LED edges
        box(0.06, 3.1, 4.9, M.white, xb, 1.55, zc);
        [-1, 1].forEach((k) => box(0.6, 3.1, 0.06, M.white, s * 6.55, 1.55, zc + k * 2.45));
        box(0.6, 0.6, 4.84, M.white, s * 6.55, 0.3, zc);
        box(0.02, 0.08, 4.84, M.dark, s * 6.24, 0.04, zc);
        [0.62, 1.86].forEach((y) => {
            box(0.6, 0.04, 4.84, M.steel, s * 6.55, y, zc);
            box(0.015, 0.012, 4.8, tintMat, s * 6.25, y - 0.03, zc);
        });
        box(0.62, 0.06, 4.9, M.white, s * 6.55, 3.1, zc);
        box(0.015, 0.012, 4.8, tintMat, s * 6.25, 3.06, zc);

        // product models: 3 columns × 2 rows, standing on the two shelf boards, name plate in front
        bay.items.forEach((it, k) => {
            const col = k % 3, row = Math.floor(k / 3);
            // old: procedural 3D model (kept; still used with ?3d=1)
            // const g = makeProduct(it.img); g.scale.setScalar(1.15);
            const g = CUTOUT ? makeCutout(loader, it.img, maxAniso) : makeProduct(it.img);
            g.scale.setScalar(1.15);
            const plateMat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true });
            const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.15), plateMat);
            plate.position.set(0, 0.075, 0.25); plate.rotation.x = -0.9; plate.userData.dynamic = true; g.add(plate);
            // invisible hit box: the picking target for the whole model
            const hit = new THREE.Mesh(new THREE.BoxGeometry(1.1, 1.0, 0.5), new THREE.MeshBasicMaterial({ visible: false }));
            hit.position.y = 0.5; hit.userData = { bay, item: it, group: plate, cut: CUTOUT ? g.userData.card : null }; g.add(hit);
            g.position.set(s * 6.55, (row === 0 ? 1.86 : 0.62) + 0.02, zc + (col - 1) * 1.55 * s);
            g.rotation.y = face;
            scene.add(g);
            if (!CUTOUT) swapInGlb(g, it.img);
            pickables.push(hit);
            relabelers.push(() => { plateMat.map = plateTexture(it, bay); plateMat.needsUpdate = true; });
        });

        // hanging zone sign
        const signMat = new THREE.MeshBasicMaterial({ toneMapped: false, transparent: true });
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(3.6, 0.45), signMat);
        sign.position.set(s * 6.0, 3.32, zc); sign.rotation.y = face; scene.add(sign);
        [-1, 1].forEach((k) => box(0.012, 0.1, 0.012, M.steel, s * 6.0, 3.56, zc + k * 1.6));
        relabelers.push(() => { signMat.map = signTexture(i, bay); signMat.needsUpdate = true; });

        // display case with hero model
        const cz = z0 + 2.45, cx = s * 5.95;
        box(1.1, 0.95, 1.1, M.white, cx, 0.475, cz);
        box(1.12, 0.03, 1.12, tintMat, cx, 0.94, cz);
        const glassCase = box(1.0, 1.0, 1.0, M.glass, cx, 1.47, cz); glassCase.renderOrder = 2;
        const caseEdges = new THREE.LineSegments(new THREE.EdgesGeometry(new THREE.BoxGeometry(1.0, 1.0, 1.0)), new THREE.LineBasicMaterial({ color: 0xa3b0c2 }));
        caseEdges.position.copy(glassCase.position); scene.add(caseEdges);
        const hero = HERO[bay.hero](tint);
        hero.position.set(cx, 1.3, cz); hero.scale.setScalar(1.25);
        hero.userData.dynamic = true; scene.add(hero); heroes.push(hero);

        // the opposite side: a process tool and a workbench with a monitor
        const o = -s;
        const tool = new THREE.Group();
        box(1.3, 2.1, 1.0, M.white, 0, 1.05, 0, tool);
        box(0.04, 0.5, 0.7, M.dark, o * -0.66, 1.45, 0, tool);
        box(0.02, 0.06, 0.7, tintMat, o * -0.67, 1.85, 0, tool);
        box(1.32, 0.1, 1.02, M.steel, 0, 0.05, 0, tool);
        tool.position.set(o * 6.2, 0, zc - 1.2); scene.add(tool);
        const bench = new THREE.Group();
        box(0.7, 0.04, 2.0, M.steel, 0, 0.9, 0, bench);
        [[-0.3, -0.95], [-0.3, 0.95], [0.3, -0.95], [0.3, 0.95]].forEach(([x, z]) => box(0.04, 0.9, 0.04, M.steel, x, 0.45, z, bench));
        const mon = box(0.03, 0.42, 0.7, new THREE.MeshBasicMaterial({ map: monitorTex(tint), toneMapped: false }), o * -0.12, 1.3, 0.2, bench);
        mon.rotation.y = 0;
        box(0.03, 0.4, 0.04, M.dark, o * -0.1, 1.05, 0.2, bench);
        bench.position.set(o * 6.3, 0, zc + 1.4); scene.add(bench);
        mon.rotation.y = o > 0 ? 0 : Math.PI;

        // glass partitions between bays
        [-1, 1].forEach((k) => {
            const pz = z0 + 4.1;
            if (pz > 3.3) return;
            const p = plane(2.4, H - 0.2, M.glass); p.position.set(k * 5.8, (H - 0.2) / 2, pz); p.renderOrder = 2;
            if (bay.yellow) p.material = new THREE.MeshStandardMaterial({ color: 0xffc94d, transparent: true, opacity: 0.22, depthWrite: false, roughness: 0.1 });
            box(0.06, H, 0.06, M.steel, k * 4.6, H / 2, pz);
        });

        if (bay.yellow) {                        // amber safelight wash for the lithography zone
            const amber = new THREE.PointLight(0xffb02a, 40, 0, 1.5);
            amber.position.set(s * 4.2, 3.0, zc); scene.add(amber);
        }   // the other bays have no point light: each one costs every material a lighting loop
        bayFrames.push({ s, zc, z0 });
    });
    const room = addCleanroom({ scene, M, box, plane, canvasTex, H, DOOR, bays: bayFrames, small });
    relabelers.push(room.paint);
    const detail = addDetail({ scene, M, plane, canvasTex, H, L, small, bays: bayFrames.map((f, i) => ({ ...f, bay: BAYS[i] })) });
    relabelers.push(detail.paint);
    const fab = addFab({ scene, M, box, plane, canvasTex, H, small, bays: bayFrames, tints: BAYS.map((b) => b.tint) });
    relabelers.push(fab.paint);

    /* ---------------- laminar-flow particles + air-shower jets */
    const flowN = small ? 260 : 650;
    const flowPos = new Float32Array(flowN * 3);
    for (let k = 0; k < flowN; k++) {
        flowPos[k * 3] = (Math.random() * 2 - 1) * 6.6;
        flowPos[k * 3 + 1] = Math.random() * H;
        flowPos[k * 3 + 2] = 3.2 - Math.random() * 42.5;
    }
    const flowGeo = new THREE.BufferGeometry(); flowGeo.setAttribute("position", new THREE.BufferAttribute(flowPos, 3));
    const flow = new THREE.Points(flowGeo, new THREE.PointsMaterial({ color: 0x7fb0ff, size: 0.022, transparent: true, opacity: 0.45, depthWrite: false }));
    scene.add(flow);
    const jetN = 220, jetPos = new Float32Array(jetN * 3), jetSeed = new Float32Array(jetN);
    const jetGeo = new THREE.BufferGeometry(); jetGeo.setAttribute("position", new THREE.BufferAttribute(jetPos, 3));
    const jetMat = new THREE.PointsMaterial({ color: 0xffffff, size: 0.03, transparent: true, opacity: 0, depthWrite: false });
    scene.add(new THREE.Points(jetGeo, jetMat));
    for (let k = 0; k < jetN; k++) jetSeed[k] = Math.random();

    /* ---------------- camera tour */
    // part of the screen the UI covers: the info panel sits left on desktop, at the bottom on phones
    const reserved = () => (innerWidth > 900 ? { x: Math.min(470, innerWidth * 0.34), y: 0 } : { x: 0, y: Math.min(300, innerHeight * 0.38) });
    const stops = () => {
        const R = reserved();
        const vt = Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
        const ht = vt * (innerWidth - R.x) / innerHeight;          // horizontal half-fov tangent of the free area
        const vtFree = vt * (innerHeight - R.y) / innerHeight;
        const fit = (width, height) => THREE.MathUtils.clamp(Math.max((width / 2) / ht, (height / 2) / vtFree), 3.4, 7.4);
        return [
            { p: new THREE.Vector3(0, 1.65, 13.4), t: new THREE.Vector3(0.4, 1.7, 3) },
            { p: new THREE.Vector3(0, 1.62, 6.4), t: new THREE.Vector3(0, 2.6, -4) },
            ...bayFrames.map(({ s, zc }) => {
                const d = fit(7.3, 3.8);
                const cz = zc + 0.9;
                // seen at a slight angle from the aisle (not straight on) so the hall, the tools and the OHT rails stay in frame
                return { p: new THREE.Vector3(s * (6.55 - d) * 0.8, 1.68, cz + 2.2), t: new THREE.Vector3(s * 6.55, 1.6, cz - 0.3) };
            }),
            { p: new THREE.Vector3(0, 1.7, -33.2), t: new THREE.Vector3(0, 1.85, -40) },
        ];
    };
    let stopList = stops();
    const cam = { p: stopList[0].p.clone(), t: stopList[0].t.clone() };
    let tour = null;      // active flight
    let stop = 0;
    let dwell = 0, shownP = -1;  // seconds spent at the current stop while autoplaying
    const DWELL = (k) => (k === 0 ? 3 : k === 1 ? 3.6 : 8);   // lobby, air shower (jets run 3.2 s), bays
    const nextBtn = $("#srNext"), modalEl = $("#srModal");

    function flyTo(k) {
        if (k < 0 || k >= stopList.length) return;
        const to = stopList[k];
        const from = { p: cam.p.clone(), t: cam.t.clone() };
        const dz = to.p.z - from.p.z;
        const pts = [from.p.clone()];
        if (Math.abs(dz) > 1) {
            pts.push(new THREE.Vector3(from.p.x * 0.3, 1.7, from.p.z + dz * 0.25));
            pts.push(new THREE.Vector3(to.p.x * 0.3, 1.7, to.p.z - dz * 0.25));
        }
        pts.push(to.p.clone());
        const curve = pts.length > 2 ? new THREE.CatmullRomCurve3(pts, false, "centripetal") : new THREE.LineCurve3(pts[0], pts[1]);
        const dur = reduceMotion ? 0.01 : THREE.MathUtils.clamp(1.3 + Math.abs(dz) * 0.2, 1.4, 3.6);
        tour = { from, to, curve, dur, time: 0 };
        stop = k; dwell = 0;
        if (guide) guide.hush();
        look.yaw = 0; look.pitch = 0;
        showStop(k);
    }
    const ease = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);

    /* ---------------- look-around (drag) and picking */
    const look = { yaw: 0, pitch: 0, cy: 0, cp: 0, px: 0, py: 0 };
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
    let drag = null, hovered = null;
    canvas.addEventListener("pointerdown", (e) => {
        setAuto(false);
        drag = { x: e.clientX, y: e.clientY, yaw: look.yaw, pitch: look.pitch, moved: false };
        canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener("pointermove", (e) => {
        look.px = (e.clientX / innerWidth) * 2 - 1; look.py = (e.clientY / innerHeight) * 2 - 1;
        if (drag) {
            const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
            if (Math.abs(dx) + Math.abs(dy) > 6) { drag.moved = true; canvas.classList.add("is-dragging"); }
            look.yaw = THREE.MathUtils.clamp(drag.yaw + dx * 0.004, -0.75, 0.75);
            look.pitch = THREE.MathUtils.clamp(drag.pitch + dy * 0.003, -0.3, 0.3);
        } else if (e.pointerType === "mouse") pick(e, false);
    });
    const endDrag = (e) => {
        if (drag && !drag.moved) pick(e, true);
        drag = null; canvas.classList.remove("is-dragging");
    };
    canvas.addEventListener("pointerup", endDrag);
    canvas.addEventListener("pointercancel", () => { drag = null; canvas.classList.remove("is-dragging"); });

    function pick(e, click) {
        if (started !== true) return;
        ndc.set((e.clientX / innerWidth) * 2 - 1, -(e.clientY / innerHeight) * 2 + 1);
        ray.setFromCamera(ndc, camera);
        const hit = ray.intersectObjects(pickables, false)[0];
        const card = hit && hit.distance < 9 ? hit.object : null;
        if (hovered !== card) {
            if (hovered) hovered.userData.group.scale.setScalar(1); if (hovered.userData.cut) hovered.userData.cut.scale.setScalar(1);
            hovered = card;
            if (hovered) { hovered.userData.group.scale.setScalar(1.18); if (hovered.userData.cut) hovered.userData.cut.scale.setScalar(1.08); setAuto(false); }
            canvas.classList.toggle("is-pointing", !!hovered);
        }
        if (click && card) openModal(card.userData.bay, card.userData.item);
    }

    /* ---------------- resize, loop */
    function resize() {
        renderer.setSize(innerWidth, innerHeight, false);
        camera.aspect = innerWidth / innerHeight;
        camera.fov = camera.aspect < 1 ? 62 : 50;
        const R = reserved();
        // shift the projection so the scene centres in the area the panel leaves free
        camera.setViewOffset(innerWidth, innerHeight, -R.x / 2, R.y / 2, innerWidth, innerHeight);
        camera.updateProjectionMatrix();
        stopList = stops();
        if (!tour) { cam.p.copy(stopList[stop].p); cam.t.copy(stopList[stop].t); }
    }
    addEventListener("resize", resize);
    resize();

    const clock = new THREE.Clock();
    const tmp = new THREE.Vector3(), dir = new THREE.Vector3(), ahead = new THREE.Vector3();
    let airBurst = 0, guide = null;
    // adaptive resolution: when frames average > 24 ms, render at a lower pixel ratio (never raised again)
    const perf = { n: 0, sum: 0, last: performance.now(), warm: 90 };
    function adapt() {
        const now = performance.now(), d = now - perf.last; perf.last = now;
        if (d > 250 || perf.warm-- > 0) return;   // tab was hidden, or shaders still compiling
        perf.sum += d;
        if (++perf.n < 40) return;
        const pr = renderer.getPixelRatio();
        if (perf.sum / 40 > 24 && pr > 0.7) { renderer.setPixelRatio(Math.max(0.7, pr * 0.8)); renderer.setSize(innerWidth, innerHeight, false); }
        perf.n = 0; perf.sum = 0;
    }

    function frame() {
        adapt();
        const dt = Math.min(clock.getDelta(), 0.05), time = clock.elapsedTime;

        if (tour) {
            tour.time += dt;
            const u = Math.min(1, tour.time / tour.dur), e = ease(u);
            tour.curve.getPoint(e, cam.p);
            const base = tmp.copy(tour.from.t).lerp(tour.to.t, e);
            tour.curve.getPoint(Math.min(1, e + 0.12), ahead);
            dir.copy(ahead).sub(cam.p); dir.y = 0;
            if (dir.lengthSq() > 1e-4) { dir.normalize().multiplyScalar(5); ahead.copy(cam.p).add(dir); ahead.y = 1.62; }
            const w = Math.pow(Math.sin(Math.PI * u), 1.5) * 0.8;
            cam.t.copy(base).lerp(ahead, w);
            if (u >= 1) { tour = null; if (stop === 1) airBurst = 3.2; if (guide) guideArrive(); }
        }

        // autoplay: wait at each stop, then move on; stops for good at the end wall
        let p = 0;
        if (autoplay && !tour && !modalEl.open) {
            dwell += dt;
            p = Math.min(1, dwell / DWELL(stop));
            if (p >= 1) { if (stop < stopList.length - 1) flyTo(stop + 1); else setAuto(false); p = 0; }
        }
        if (Math.abs(p - shownP) > 0.004) { nextBtn.style.setProperty("--p", p.toFixed(3)); shownP = p; }

        // eased look offsets: drag + a little mouse parallax
        const tyaw = look.yaw - (drag || small ? 0 : look.px * 0.06), tpitch = look.pitch + (drag || small ? 0 : look.py * 0.04);
        look.cy += (tyaw - look.cy) * Math.min(1, dt * 6);
        look.cp += (tpitch - look.cp) * Math.min(1, dt * 6);
        camera.position.copy(cam.p);
        dir.copy(cam.t).sub(cam.p);
        dir.applyAxisAngle(THREE.Object3D.DEFAULT_UP, look.cy);
        dir.y += look.cp * dir.length();
        camera.lookAt(tmp.copy(cam.p).add(dir));

        // doors slide open as the camera nears them
        doors.forEach((d) => {
            // interlock: the inner door stays shut while the air-shower jets run
            const want = Math.abs(cam.p.z - d.z) < 2.6 && !(d.z < 5 && airBurst > 0) ? 1 : 0;
            d.open += (want - d.open) * Math.min(1, dt * 3.5);
            d.leaves.forEach(({ g, s }) => { g.position.x = s * (DOOR / 2 + d.open * (DOOR - 0.08)); });
        });

        // laminar flow: slow fall from the filters to the floor
        const fp = flowGeo.attributes.position.array;
        for (let k = 0; k < flowN; k++) {
            fp[k * 3 + 1] -= dt * 0.45;
            if (fp[k * 3 + 1] < 0) fp[k * 3 + 1] = H;
        }
        flowGeo.attributes.position.needsUpdate = true;

        // air-shower jets for a few seconds after arriving
        airBurst = Math.max(0, airBurst - dt);
        jetMat.opacity += ((airBurst > 0 && !reduceMotion ? 0.8 : 0) - jetMat.opacity) * Math.min(1, dt * 4);
        if (jetMat.opacity > 0.01) {
            const jp = jetGeo.attributes.position.array;
            for (let k = 0; k < jetN; k++) {
                const ph = (jetSeed[k] + time * 0.9) % 1, side = k % 2 ? 1 : -1;
                jp[k * 3] = side * (DOOR - 0.05) * (1 - ph);
                jp[k * 3 + 1] = 0.4 + ((k * 0.618) % 1) * 1.9 - ph * 0.3;
                jp[k * 3 + 2] = 3.7 + ((k * 0.377) % 1) * 2.6;
            }
            jetGeo.attributes.position.needsUpdate = true;
        }

        if (CUTOUT) faceCamera(camera.position);
        if (guide) guide.update(dt, cam.p, cam.t, !!tour, STOP_INFO[stop].bay ? -1.0 : 1.4, STOP_INFO[stop].bay ? 3.9 : 4.6);
        fab.update(time);
        room.update(time, airBurst);
        heroes.forEach((h) => h.userData.spin && h.userData.spin(reduceMotion ? 0 : dt, time));
        renderer.render(scene, camera);
        requestAnimationFrame(frame);
    }

    /* ---------------- ready */
    // canvas text needs the web fonts (incl. the Vietnamese subset) loaded first
    const VI_SAMPLE = "Aa ăâđêôơư ạảấầẩẫậắằẳẵặẹẻẽếềểễệỉịọỏốồổỗộớờởỡợụủứừửữựỳỵỷỹ";
    const fontsReady = document.fonts && document.fonts.load
        ? Promise.all(['700 40px "Be Vietnam Pro"', '800 40px "Be Vietnam Pro"', '500 20px "Geist"', '600 20px "Geist"']
            .map((f) => document.fonts.load(f, VI_SAMPLE))).catch(() => {})
        : Promise.resolve();
    const texReady = new Promise((res) => { manager.onLoad = res; manager.onError = res; });
    Promise.all([fontsReady, texReady]).then(() => {
        relabel();
        // merge static meshes now that every canvas texture is painted
        bakeStatic(scene);
        heroes.forEach((h) => bakeStatic(scene, h));
        doors.forEach((d) => d.leaves.forEach((l) => bakeStatic(scene, l.g)));
        // guide is added after baking: a skinned mesh must not be merged into the static batches
        guide = createGuide(scene, camera, { url: "./assets/models/RobotExpressive.glb", reduceMotion, getLang: () => lang, onReady: () => { if (!tour) guideArrive(); } });

                // deep link: showroom.html?stop=3 opens straight at that stop, paused
        const q = parseInt(new URLSearchParams(location.search).get("stop"), 10);
        const deep = q >= 0 && q < stopList.length;
        if (deep) { stop = q; cam.p.copy(stopList[q].p); cam.t.copy(stopList[q].t); }
        beginTour(stop, !deep && !reduceMotion);
    });
    requestAnimationFrame(frame);

    function guideArrive() {
        guide.say(guideLine(stop));
        guide.emote(stop === 0 ? "Wave" : stop === stopList.length - 1 ? "ThumbsUp" : stop >= 2 ? "Yes" : "Idle");
    }
    return {
        get stop() { return stop; },
        get guide() { return guide; },
        flyTo, relabel, stopCount: () => stopList.length,
    };
}

/* ======================================================================
   UI: intro, panel, nav, modal
   ====================================================================== */
const STOPS_N = STOP_INFO.length;
const dots = $("#srDots");
STOP_INFO.forEach((_, k) => {
    const li = document.createElement("li");
    const b = document.createElement("button");
    b.type = "button";
    b.addEventListener("click", () => go(k));
    li.appendChild(b); dots.appendChild(li);
});

function beginTour(at, auto) {
    started = true;
    $("#srIntro").classList.add("is-gone");
    $("#srPanel").hidden = false;
    $("#srNav").hidden = false;
    if ("speechSynthesis" in window) { voiceBtn.hidden = false; voiceBtn.setAttribute("aria-label", t("voiceOn")); }
    showStop(at, true);
    setAuto(auto);
    showToast();
}

/* autoplay on/off; any manual move or look pauses it */
function setAuto(on) {
    autoplay = !!on;
    syncPlay();
}
function syncPlay() {
    const b = $("#srPlay"), atEnd = scene3d && scene3d.stop === STOPS_N - 1;
    const label = autoplay ? t("pause") : atEnd ? t("replay") : t("resume");
    b.classList.toggle("is-paused", !autoplay);
    b.setAttribute("aria-label", label);
    b.title = label;
    $("#srPlayLabel").textContent = autoplay ? "" : label;
    $("#srPlayIcon").setAttribute("d", autoplay ? "M9 6v12M15 6v12" : "M8 5.5l10 6.5-10 6.5z");
}
$("#srPlay").addEventListener("click", () => {
    if (!scene3d) return;
    if (autoplay) return setAuto(false);
    if (scene3d.stop === STOPS_N - 1) scene3d.flyTo(0);
    setAuto(true);
});

/* spoken narration by the robot guide: off by default (browsers block unrequested audio) */
const voiceBtn = $("#srVoice");
voiceBtn.addEventListener("click", () => {
    const on = voiceBtn.getAttribute("aria-pressed") !== "true";
    voiceBtn.setAttribute("aria-pressed", String(on));
    voiceBtn.setAttribute("aria-label", t(on ? "voiceOff" : "voiceOn"));
    if (scene3d && scene3d.guide) scene3d.guide.setVoice(on);
});

function showToast() {
    try { if (sessionStorage.getItem("sr-hint")) return; sessionStorage.setItem("sr-hint", "1"); } catch (e) {}
    const el = $("#srToast");
    el.textContent = t(coarse ? "hintTouch" : "hint");
    el.hidden = false;
    setTimeout(() => el.classList.add("is-gone"), 4500);
    setTimeout(() => { el.hidden = true; }, 5000);
}

const go = (k) => { if (!scene3d) return; setAuto(false); scene3d.flyTo(k); };
$("#srPrev").addEventListener("click", () => scene3d && go(scene3d.stop - 1));
$("#srNext").addEventListener("click", () => scene3d && go(scene3d.stop + 1));
addEventListener("keydown", (e) => {
    if (!scene3d || started !== true || $("#srModal").open) return;
    if (e.key === "ArrowRight" || e.key === "PageDown") { e.preventDefault(); go(scene3d.stop + 1); }
    if (e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(scene3d.stop - 1); }
});

let panelTimer = 0;
function showStop(k, instant) {
    const info = STOP_INFO[k];
    const panel = $("#srPanel");
    const fill = () => {
        const bayIdx = info.bay ? BAYS.indexOf(info.bay) : -1;
        $("#srNo").textContent = bayIdx >= 0
            ? `${t("zone")} ${String(bayIdx + 1).padStart(2, "0")} / ${String(BAYS.length).padStart(2, "0")}`
            : (k === 0 ? "LOBBY" : k === 1 ? "AIR SHOWER" : "DIGIFUND");
        $("#srTitle").textContent = L(info.bay ? info.bay.title : info.title);
        $("#srDesc").textContent = L(info.bay ? info.bay.desc : info.desc);
        const a = $("#srGroup"), b = $("#srQuote");
        if (info.bay) {
            a.href = L(info.bay.url); a.firstElementChild.textContent = t("viewGroup");
            b.hidden = false; b.href = t("contact"); b.firstElementChild.textContent = t("quote");
        } else {
            const [c1, c2] = info.cta;
            a.href = t(c1[1]); a.firstElementChild.textContent = t(c1[0]);
            b.hidden = !c2;
            if (c2) { b.href = t(c2[1]); b.firstElementChild.textContent = t(c2[0]); }
        }
        panel.classList.remove("is-moving");
    };
    clearTimeout(panelTimer);
    if (instant || reduceMotion) fill();
    else { panel.classList.add("is-moving"); panelTimer = setTimeout(fill, 450); }
    dots.querySelectorAll("button").forEach((b, i) => {
        if (i === k) b.setAttribute("aria-current", "step"); else b.removeAttribute("aria-current");
        const inf = STOP_INFO[i];
        b.setAttribute("aria-label", L(inf.bay ? inf.bay.title : inf.title));
    });
    $("#srPrev").disabled = k === 0;
    $("#srNext").disabled = k === STOPS_N - 1;
    syncPlay();
}

const modal = $("#srModal");
function openModal(bay, it) {
    $("#srModalImg").src = BIG(it.img);
    $("#srModalImg").alt = L(it.name);
    $("#srModalGroup").textContent = L(bay.title);
    $("#srModalTitle").textContent = L(it.name);
    $("#srModalDesc").textContent = L(it.desc);
    $("#srModalLink").href = L(bay.url);
    $("#srModalQuote").href = t("contact");
    if (typeof modal.showModal === "function") modal.showModal(); else modal.setAttribute("open", "");
}
$("#srModalClose").addEventListener("click", () => modal.close());
modal.addEventListener("click", (e) => { if (e.target === modal) modal.close(); });
