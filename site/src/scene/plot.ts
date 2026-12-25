import * as THREE from "three";
import { material as C } from "./colors";

/** Границы участка в метрах от центра дома. Условные: межевого плана пока нет. */
const X0 = -24, X1 = 23, Z0 = -19, Z1 = 24;
const random = (i: number) => { const s = Math.sin(i * 91.3 + 3.1) * 43758.5453; return s - Math.floor(s); };

/** Двор вокруг дома: газон, проезд, площадка, изгородь, забор волной и деревья. Всё это есть на рендерах. */
export function createPlot(keep: <T extends { dispose: () => void }>(x: T) => T) {
  const group = new THREE.Group();
  const paint = (color: string, flat = false) => keep(new THREE.MeshStandardMaterial({ color, roughness: 1, flatShading: flat }));
  const cube = keep(new THREE.BoxGeometry(1, 1, 1)), leaf = keep(new THREE.IcosahedronGeometry(1, 1)), trunk = keep(new THREE.CylinderGeometry(0.12, 0.2, 1, 5));

  /** Скруглённая плита: x0, z0, x1, z1, радиус, верх, толщина. */
  const plate = (x0: number, z0: number, x1: number, z1: number, r: number, y: number, h: number, mat: THREE.Material) => {
    const s = new THREE.Shape();
    s.moveTo(x0 + r, z0); s.lineTo(x1 - r, z0); s.quadraticCurveTo(x1, z0, x1, z0 + r); s.lineTo(x1, z1 - r); s.quadraticCurveTo(x1, z1, x1 - r, z1);
    s.lineTo(x0 + r, z1); s.quadraticCurveTo(x0, z1, x0, z1 - r); s.lineTo(x0, z0 + r); s.quadraticCurveTo(x0, z0, x0 + r, z0);
    const g = keep(new THREE.ExtrudeGeometry(s, { depth: h, bevelEnabled: false, curveSegments: 6 })).rotateX(Math.PI / 2).translate(0, y, 0);
    const m = new THREE.Mesh(g, mat); m.receiveShadow = true; group.add(m);
  };
  const many = (geo: THREE.BufferGeometry, mat: THREE.Material, list: [number, number, number, number, number, number, number?][], cast = true) => {
    const m = keep(new THREE.InstancedMesh(geo, mat, list.length)), o = new THREE.Object3D();
    list.forEach(([x, y, z, sx, sy, sz, turn = 0], i) => { o.position.set(x, y, z); o.scale.set(sx, sy, sz); o.rotation.y = turn; o.updateMatrix(); m.setMatrixAt(i, o.matrix); });
    m.castShadow = cast; m.receiveShadow = true; m.frustumCulled = false; group.add(m);
    return m;
  };

  const curb = paint(C.paving), asphalt = paint(C.asphalt);
  plate(X0, Z0, X1, Z1, 5, 0.18, 0.18, paint(C.lawn));
  // проезд от улицы ко входу
  plate(-5.6, 15.6, X1, 22.2, 1.6, 0.24, 0.1, curb); plate(-5.2, 16, X1, 21.8, 1.4, 0.3, 0.1, asphalt);
  plate(-5.6, 7, 1.9, 18, 1, 0.24, 0.1, curb); plate(-5.2, 7.4, 1.5, 18, 0.8, 0.301, 0.1, asphalt);
  // детская площадка
  plate(-21.4, 11, -8, 21.8, 2.4, 0.24, 0.1, curb); plate(-21, 11.4, -8.4, 21.4, 2.2, 0.3, 0.1, paint(C.playground));
  const toy = paint(C.toy);
  many(cube, toy, [[-17.4, 1.5, 15.4, 2.6, 1.6, 1.7], [-17.4, 3, 15.4, 1.3, 1.5, 1.3], [-13.6, 1.3, 16.6, 2.2, 1.3, 1.5], [-15.5, 1.55, 16, 2, 0.16, 0.9]]);
  many(cube, paint(C.fence), [[-11.2, 1, 13.4, 0.2, 1.4, 2.6], [-19.6, 0.65, 19.4, 2.4, 0.3, 0.6], [-14.6, 0.65, 19.9, 2.4, 0.3, 0.6]]);

  // Забор из реек с волнистым верхом вдоль улицы
  const slats: [number, number, number, number, number, number][] = [];
  const wave = (t: number) => 1.5 + 0.75 * Math.abs(Math.sin(t * 0.52));
  for (let z = -13.5; z < 14.8; z += 0.42) { const h = wave(z); slats.push([X1 - 0.8, h / 2 + 0.15, z, 0.12, h, 0.22]); }
  for (let x = -18.5; x < X1 - 5; x += 0.42) { const h = wave(x); slats.push([x, h / 2 + 0.15, Z1 - 0.9, 0.22, h, 0.12]); }
  many(cube, paint(C.fence), slats);
  // Стела у въезда
  many(cube, keep(new THREE.MeshStandardMaterial({ color: C.wall, emissive: C.uplight, emissiveIntensity: 0.25, roughness: 0.9 })), [[X1 - 1.4, 1.2, 14.2, 0.5, 2, 3.6]]);

  // Изгородь и кусты
  const shrubs: [number, number, number, number, number, number, number][] = [];
  const bush = (x: number, z: number, k = 1) => { const i = shrubs.length, s = (0.75 + random(i) * 0.35) * k; shrubs.push([x + (random(i + 9) - 0.5) * 0.4, 0.45 * k, z + (random(i + 5) - 0.5) * 0.4, s, s * 0.85, s, random(i) * 6]); };
  for (let z = -13; z < 14; z += 1.15) bush(X1 - 2.1, z);
  for (let x = -17; x < 17; x += 1.15) bush(x, Z1 - 0.05 - 1.9 + 0.75, 0.8);
  for (let x = -19; x < 19; x += 1.15) bush(x, Z0 + 1.4);
  for (let z = -14; z < 9.5; z += 1.15) bush(X0 + 1.5, z);
  for (const [x, z] of [[5, 15.1], [6.6, 15.1], [8.6, 15.1], [10.4, 15.1], [12.4, 15.1], [-15, 10], [-13.2, 10], [-11.2, 10], [-9.4, 10]]) bush(x, z, 0.85);
  many(leaf, paint(C.hedge, true), shrubs);

  // Деревья стоят по краям и не закрывают дом со стороны улицы
  const trunks: [number, number, number, number, number, number][] = [], crowns: typeof shrubs = [];
  ([[-21, -15, 7.5], [-14, -16.4, 6.4], [-5, -16.6, 7.8], [4, -16.2, 6.2], [12.5, -16.6, 7.4], [19.4, -15, 6.6], [-21.6, -6, 6.8], [-21.8, 2.4, 7.6], [-22, 9, 5.8], [20.4, -6.4, 4.8], [20.5, 2.5, 4.4], [19.6, 10.6, 4.6], [-5.8, 20.4, 4.6], [-22, 22, 5.2], [12, 13.9, 3.2]] as const).forEach(([x, z, h], i) => {
    trunks.push([x, h * 0.25, z, h / 6, h * 0.5, h / 6]);
    for (let k = 0; k < 4; k++) { const a = k * 2.1 + i, r = h * (k ? 0.15 : 0), s = h * (k ? 0.21 : 0.27); crowns.push([x + Math.cos(a) * r, h * (k ? 0.56 + random(i + k) * 0.12 : 0.74), z + Math.sin(a) * r, s, s * 1.08, s, a]); }
  });
  many(trunk, paint(C.fence), trunks); many(leaf, paint(C.tree, true), crowns);

  // Пятна света от фонарей
  const pool = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uWarm: { value: new THREE.Color(C.uplight) } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `uniform vec3 uWarm; varying vec2 vUv; void main() { float d = length(vUv - 0.5) * 2.0; gl_FragColor = vec4(uWarm * pow(max(0.0, 1.0 - d), 2.0) * 0.55, 1.0);
      #include <colorspace_fragment>
    }`,
  }));
  many(keep(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2)), pool, [[-1.8, 0.36, 9, 11, 1, 11], [8, 0.36, 18.6, 11, 1, 11], [19, 0.36, 17, 10, 1, 10], [-14.6, 0.36, 16, 13, 1, 13], [19, 0.36, -2, 9, 1, 14]], false).renderOrder = 1;
  const posts: [number, number, number][] = [[8, 2.4, 15.7], [19, 2.4, 15.2], [-7, 2.4, 14.6], [-3.9, 2.4, 22.5]];
  many(cube, paint(C.graphite), posts.map(([x, y, z]) => [x, y, z, 0.14, 4.4, 0.14]));
  many(leaf, keep(new THREE.MeshBasicMaterial({ color: C.led })), posts.map(([x, , z]) => [x, 4.7, z, 0.26, 0.26, 0.26]), false);
  return group;
}
