/* Merge static meshes into one draw call per material. The hall is small, so losing
   frustum culling costs the GPU far less than the draw calls cost the CPU.
   Plain-colour materials that differ only in colour share one vertex-colour material.
   Skipped (left as they are): meshes under an ancestor with userData.dynamic (below `root`),
   picking boxes, multi-material meshes, mirrored meshes. */
import * as THREE from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";

const base = (m) => [m.type, m.opacity, m.transparent, m.side, m.depthWrite, m.roughness, m.metalness,
    m.emissive && m.emissive.getHex(), m.emissiveIntensity, m.toneMapped, m.map && m.map.uuid, m.roughnessMap && m.roughnessMap.uuid].join("|");
// text planes get their canvas map after the bake, so they keep their own material
const own = (m) => m.isMeshBasicMaterial && m.transparent && !m.map;
const plain = (m) => !m.map && !m.roughnessMap && !m.wireframe && !own(m);

// root: the scene, or a moving group whose static parts are merged in its own space
export function bakeStatic(scene, root = scene) {
    scene.updateMatrixWorld(true);
    const inv = root.matrixWorld.clone().invert(), canon = new Map(), buckets = new Map(), olds = [], mm = new THREE.Matrix4();
    root.traverse((o) => {
        const m = o.material;
        if (!o.isMesh || o.isInstancedMesh || Array.isArray(m) || m.visible === false || o.userData.item) return;
        for (let p = o; p && p !== root; p = p.parent) if (p.userData.dynamic) return;
        if (o.matrixWorld.determinant() < 0) return;   // mirrored: merging would flip the winding

        let mat = m;
        if (plain(m)) {
            const k = base(m);
            if (!canon.has(k)) { const c = m.clone(); c.color.set(0xffffff); c.vertexColors = true; canon.set(k, c); }
            mat = canon.get(k);
        }
        const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(mm.multiplyMatrices(inv, o.matrixWorld));
        for (const n of Object.keys(geo.attributes)) if (n !== "position" && n !== "normal" && n !== "uv") geo.deleteAttribute(n);
        if (!geo.attributes.normal) geo.computeVertexNormals();
        const n = geo.attributes.position.count;
        if (!geo.attributes.uv) geo.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(n * 2), 2));
        if (mat.vertexColors) {
            const col = new Float32Array(n * 3);
            for (let i = 0; i < n; i++) { col[i * 3] = m.color.r; col[i * 3 + 1] = m.color.g; col[i * 3 + 2] = m.color.b; }
            geo.setAttribute("color", new THREE.BufferAttribute(col, 3));
        }
        const key = `${mat.uuid}|${o.renderOrder}`;
        if (!buckets.has(key)) buckets.set(key, { mat, ro: o.renderOrder, geos: [] });
        buckets.get(key).geos.push(geo); olds.push(o);
    });
    olds.forEach((o) => o.removeFromParent());
    buckets.forEach(({ mat, ro, geos }) => {
        const mesh = new THREE.Mesh(mergeGeometries(geos), mat);
        mesh.renderOrder = ro; root.add(mesh);
    });
}
