import * as THREE from "three";
import { SVGLoader } from "three/addons/loaders/SVGLoader.js";
import { letters, subtitle } from "@/content/logo";
import { material as C } from "./colors";

/** Участок вокруг дома: асфальт, волнистый забор, стела, деревья. Всё это есть на рендерах. */
export function createSurroundings(light: boolean) {
  const group = new THREE.Group();
  const trash: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => (trash.push(x), x);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  const asphalt = keep(new THREE.MeshStandardMaterial({ color: "#2b2624", roughness: 0.96 }));
  const lawn = keep(new THREE.MeshStandardMaterial({ color: "#39382a", roughness: 1 }));
  const curb = keep(new THREE.MeshStandardMaterial({ color: "#8d7a6e", roughness: 0.95 }));

  const ground = new THREE.Mesh(keep(new THREE.CircleGeometry(420, 48)), asphalt);
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true;
  group.add(ground);

  const slab = (x0: number, x1: number, z0: number, z1: number, y: number, mat: THREE.Material) => {
    const s = new THREE.Shape(), r = 2.4, w = x1 - x0, h = z1 - z0;
    s.moveTo(r, 0); s.lineTo(w - r, 0); s.absarc(w - r, r, r, -Math.PI / 2, 0, false);
    s.lineTo(w, h - r); s.absarc(w - r, h - r, r, 0, Math.PI / 2, false);
    s.lineTo(r, h); s.absarc(r, h - r, r, Math.PI / 2, Math.PI, false);
    s.lineTo(0, r); s.absarc(r, r, r, Math.PI, Math.PI * 1.5, false);
    const g = keep(new THREE.ExtrudeGeometry(s, { depth: y, bevelEnabled: false, curveSegments: 6 }));
    g.rotateX(-Math.PI / 2); g.translate(x0, 0, z1);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; group.add(m);
  };
  const beds: [number, number, number, number][] = [
    [-34, 21, -19, -13.4], [17.6, 21.4, -12, 19], [-34, -17.6, -12, 22], [-3, 21.4, 17.5, 22.4], [-60, -36, -40, 40], [32, 74, -60, 14],
  ];
  for (const [a, b, c, d] of beds) { slab(a - 0.25, b + 0.25, c - 0.25, d + 0.25, 0.16, curb); slab(a, b, c, d, 0.26, lawn); }

  // Улица: тротуар вдоль участка и прерывистая разметка
  slab(-140, 11, 24.6, 26.6, 0.14, curb); slab(27, 150, 24.6, 26.6, 0.14, curb); slab(-140, 150, 47, 49, 0.14, curb);
  const paint = keep(new THREE.MeshStandardMaterial({ color: "#b9aca2", roughness: 0.9 }));
  const dash = keep(new THREE.PlaneGeometry(3, 0.16)); dash.rotateX(-Math.PI / 2);
  for (let x = -120; x < 130; x += 7) { const d = new THREE.Mesh(dash, paint); d.position.set(x, 0.035, 38); d.receiveShadow = true; group.add(d); }

  // Забор: рейки, высота идёт волной
  const slats: [number, number, number][] = [];
  const step = light ? 0.62 : 0.36;
  const wave = (t: number) => 1.5 + 1.25 * Math.abs(Math.sin((t * Math.PI) / 6.4));
  for (let x = -34; x < 22; x += step) slats.push([x, 23.4, wave(x)]);
  for (let z = -20; z < 23.4; z += step) slats.push([22.2, z, wave(z)]);
  const fence = keep(new THREE.InstancedMesh(keep(new THREE.BoxGeometry(0.16, 1, 0.16)), keep(new THREE.MeshStandardMaterial({ color: "#6b4636", roughness: 0.7 })), slats.length));
  const m = new THREE.Matrix4();
  slats.forEach(([x, z, h], i) => fence.setMatrixAt(i, m.makeScale(1, h, 1).setPosition(x, h / 2, z)));
  fence.castShadow = true; fence.frustumCulled = false;
  group.add(fence);

  // Стела с логотипом
  const stele = new THREE.Group();
  const stone = new THREE.Mesh(keep(new THREE.BoxGeometry(9.4, 4, 1)), keep(new THREE.MeshStandardMaterial({ color: "#eaded4", roughness: 0.85 })));
  stone.position.y = 2; stone.castShadow = true;
  stele.add(stone);
  const gold = keep(new THREE.MeshStandardMaterial({ color: C.bronze, roughness: 0.5, emissive: C.slat, emissiveIntensity: 0.2 }));
  const parsed = new SVGLoader().parse(`<svg xmlns="http://www.w3.org/2000/svg">${[...letters, ...subtitle].map((d) => `<path fill-rule="evenodd" d="${d}"/>`).join("")}</svg>`);
  const scale = 7.4 / 572;
  for (const p of parsed.paths)
    for (const shape of p.toShapes()) {
      const g = keep(new THREE.ExtrudeGeometry(shape, { depth: 5, bevelEnabled: false, curveSegments: 5 }));
      g.scale(scale, -scale, scale); g.translate(-595.5 * scale, 452 * scale + 1.95, 0.5);
      const idx = g.getIndex();
      if (idx) { const a = idx.array; for (let i = 0; i < a.length; i += 3) [a[i], a[i + 1]] = [a[i + 1], a[i]]; }
      else { const pos = g.getAttribute("position").array; for (let i = 0; i < pos.length; i += 9) for (let j = 0; j < 3; j++) [pos[i + j], pos[i + 3 + j]] = [pos[i + 3 + j], pos[i + j]]; }
      g.computeVertexNormals();
      stele.add(new THREE.Mesh(g, gold));
    }
  stele.position.set(16, 0, 28); stele.rotation.y = 0.24;
  stele.visible = !light; // на телефоне она попадает точно под логотип
  group.add(stele);

  // Деревья и кусты: облака листьев
  const leaves: THREE.Matrix4[] = [], tones: THREE.Color[] = [];
  const base = new THREE.Color("#3d4027"), hi = new THREE.Color("#77663f");
  const q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s3 = new THREE.Vector3();
  const cloud = (x: number, y: number, z: number, rx: number, ry: number, count: number, size: number) => {
    for (let i = 0; i < count; i++) {
      const a = rnd() * Math.PI * 2, t = Math.acos(2 * rnd() - 1), r = Math.pow(rnd(), 0.4) * (0.82 + 0.18 * Math.sin(a * 5 + x));
      v.set(x + Math.sin(t) * Math.cos(a) * rx * r, Math.max(0.1, y + Math.cos(t) * ry * r), z + Math.sin(t) * Math.sin(a) * rx * r);
      q.setFromEuler(e.set(rnd() * 6, rnd() * 6, rnd() * 6));
      const k = size * (0.6 + rnd() * 0.8);
      leaves.push(new THREE.Matrix4().compose(v, q, s3.set(k, k, k)));
      tones.push(base.clone().lerp(hi, rnd() * 0.5 * (0.4 + 0.6 * ((Math.cos(t) + 1) / 2))).multiplyScalar(0.55 + rnd() * 0.6));
    }
  };
  const trunks: [number, number, number][] = [];
  const trees: [number, number, number][] = [
    [-26, -4, 9], [-30, 9, 11], [-24, 17, 7.5], [-42, 2, 13], [-46, 18, 11], [-40, -16, 14], [-52, -4, 12], [-56, 26, 13],
    [38, 2, 9], [43, -8, 12], [37, -22, 12], [48, -2, 14], [52, -18, 15], [60, 6, 12], [44, -38, 14], [64, -34, 15],
    [-24, -30, 13], [-10, -34, 12], [4, -32, 14], [18, -34, 12], [30, -36, 13],
  ];
  for (const [x, z, h] of trees) {
    trunks.push([x, z, h * 0.5]);
    const n = light ? 110 : 420;
    cloud(x, h * 0.62, z, h * 0.3, h * 0.36, n, light ? 0.95 : 0.56);
    cloud(x + h * 0.12, h * 0.48, z + h * 0.08, h * 0.24, h * 0.22, n / 2, light ? 0.9 : 0.52);
  }
  const row = (x0: number, x1: number, z0: number, z1: number, n: number) => {
    for (let i = 0; i < n; i++) { const t = i / (n - 1); cloud(x0 + (x1 - x0) * t, 0.75, z0 + (z1 - z0) * t, 0.95, 0.72, light ? 22 : 80, light ? 0.42 : 0.28); }
  };
  row(-33, 20, 21, 21, 40); row(20.4, 20.4, -11, 18, 24); row(-15, 15, -14.6, -14.6, 22);
  row(26, 46, 27.5, 24, 15);

  const leafGeo = keep(new THREE.CircleGeometry(0.5, 5));
  const foliage = keep(new THREE.InstancedMesh(leafGeo, keep(new THREE.MeshLambertMaterial({ side: THREE.DoubleSide })), leaves.length));
  foliage.name = "foliage";
  leaves.forEach((l, i) => { foliage.setMatrixAt(i, l); foliage.setColorAt(i, tones[i]); });
  foliage.frustumCulled = false; foliage.receiveShadow = false;
  group.add(foliage);

  const trunk = keep(new THREE.InstancedMesh(keep(new THREE.CylinderGeometry(0.1, 0.2, 1, 6)), keep(new THREE.MeshStandardMaterial({ color: "#2f241d", roughness: 1 })), trunks.length));
  trunks.forEach(([x, z, h], i) => trunk.setMatrixAt(i, m.makeScale(1, h, 1).setPosition(x, h / 2, z)));
  trunk.frustumCulled = false;
  group.add(trunk);

  return { group, dispose: () => trash.forEach((t) => t.dispose()) };
}
