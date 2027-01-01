/* "Fake 3D" shelf products: the product photo with its background removed, drawn on a flat card
   that always turns toward the camera (rotation about the vertical axis only). Looks right from
   any angle in the tour, costs one quad + one 10-40 KB WebP per product, and needs no model.
   Cut-outs live in assets/images/showroom/cutout/ (made with rembg, see tools/showroom-cutout). */
import * as THREE from "three";

const MAX_W = 0.85, MAX_H = 0.8;
const cards = [];

let blob = null;   // soft contact shadow, shared
function blobTex() {
    if (blob) return blob;
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), r = g.createRadialGradient(32, 32, 2, 32, 32, 30);
    r.addColorStop(0, "rgba(10,20,40,0.45)"); r.addColorStop(1, "rgba(10,20,40,0)");
    g.fillStyle = r; g.fillRect(0, 0, 64, 64);
    return (blob = new THREE.CanvasTexture(c));
}

// loader: the showroom's TextureLoader (shares its LoadingManager, so the intro waits for these too)
export function makeCutout(loader, key, anisotropy = 4) {
    const g = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.04, side: THREE.DoubleSide });
    const card = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
    card.visible = false;
    const pivot = new THREE.Group();   // turns to face the camera and pops up on hover; the card keeps its own size
    pivot.add(card); g.add(pivot);
    g.userData.dynamic = true;         // must stay out of the static bake: it moves every frame
    const sh = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, depthWrite: false }));
    sh.rotation.x = -Math.PI / 2; sh.position.y = 0.004; sh.renderOrder = 1;
    g.add(sh);
    const apply = (tex) => {
        tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = anisotropy;
        const a = tex.image.width / tex.image.height;
        const w = a >= MAX_W / MAX_H ? MAX_W : MAX_H * a, h = w / a;
        mat.map = tex; mat.needsUpdate = true;
        card.scale.set(w, h, 1); card.position.y = h / 2 + 0.01; card.visible = true;
        sh.scale.set(w * 0.95, Math.min(0.3, w * 0.35), 1);
    };
    // prefer the Gemini studio shot (cutout-gemini/), fall back to the cut-out of the original photo
    loader.load(`./assets/images/showroom/cutout-gemini/${key}.webp`, apply, undefined,
        () => loader.load(`./assets/images/showroom/cutout/${key}.webp`, apply));
    g.userData.card = pivot;
    cards.push(g);
    return g;
}

// call once per frame: turn every card to face the camera, but never more than ±55° off the aisle direction
export function faceCamera(camPos) {
    for (const g of cards) {
        const p = g.getWorldPosition(_v), base = g.rotation.y;
        let a = Math.atan2(camPos.x - p.x, camPos.z - p.z) - base;
        a = Math.atan2(Math.sin(a), Math.cos(a));
        g.userData.card.rotation.y = Math.max(-0.96, Math.min(0.96, a));
    }
}
const _v = new THREE.Vector3();
