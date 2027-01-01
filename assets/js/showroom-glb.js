/* Real (AI-generated, optimised) GLB models that replace the procedural shelf models.
   Each file is < 100 KB (meshopt + WebP) and is fetched only after the hall is up; if a file
   fails to load, the procedural model simply stays. Key = product `img` id in showroom.js. */
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { MeshoptDecoder } from "three/addons/libs/meshopt_decoder.module.js";

export const GLB = {
    photorerist: { url: "./assets/models/photoresist.glb", height: 0.62 },
};

const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
const cache = new Map();

// swaps the procedural meshes inside group g for the GLB, keeping children flagged as plate/hit box
export function swapInGlb(g, key) {
    const spec = GLB[key];
    if (!spec) return;
    g.userData.dynamic = true;   // keep out of the static bake so the procedural meshes can be removed later
    if (!cache.has(key)) cache.set(key, new Promise((res) => loader.load(spec.url, (x) => res(x.scene), undefined, () => res(null))));
    cache.get(key).then((src) => {
        if (!src) return;
        const model = src.clone(true);
        const box = new THREE.Box3().setFromObject(model);
        const k = spec.height / (box.max.y - box.min.y);
        model.scale.setScalar(k);
        model.position.set(-(box.min.x + box.max.x) / 2 * k, -box.min.y * k, -(box.min.z + box.max.z) / 2 * k);
        model.traverse((o) => { if (o.isMesh && o.material) { o.material.roughness = Math.max(o.material.roughness ?? 0.6, 0.35); o.material.metalness = Math.min(o.material.metalness ?? 0, 0.2); } });
        g.children.filter((c) => c.isMesh && !c.userData.bay && !c.userData.dynamic && !c.userData.item).forEach((c) => c.removeFromParent());
        g.add(model);
    });
}
