import * as THREE from "three";
import { material as C } from "./colors";
import { createPlot } from "./plot";

/**
 * Дом «Реномэ» по рендерам snp.arch. Единицы: метры, Y вверх. Двор смотрит на +Z, задний фасад на -Z.
 * Пропорции сняты с картинок, это не обмерный чертёж.
 */
const FLOOR = 3.05;
const BELT = 6.6; // низ пояса над вторым этажом
const UPPER = 7.7; // пол третьего этажа
const TOP = UPPER + FLOOR * 8 + 0.35; // низ карниза
const R = 1.6; // скругление углов
const NICHE = 0.6; // глубина ниши, в которой стоят окна

type Strip = { u: number; kind: "win" | "glz"; w: number };
const win = (...u: number[]): Strip[] => u.map((x) => ({ u: x, kind: "win", w: 1.7 }));
const glz = (...u: number[]): Strip[] => u.map((x) => ({ u: x, kind: "glz", w: 3.3 }));

/** Обход дома: угол, окна на стене до следующего угла, световые контуры, светильники. */
type Side = { p: [number, number]; strips?: Strip[]; contours?: [number, number][]; up?: number[]; joint?: boolean };
const plan: Side[] = [
  { p: [4.5, 14], strips: win(2.6, 5.9, 9.2), contours: [[1.2, 10.5]], up: [4.25, 7.55] }, // двор, правое крыло
  { p: [16, 14], strips: [...win(3.1, 6.3), ...glz(10.4, 14), ...win(18, 20.8, 23.6)], contours: [[1.8, 7.6], [16.6, 24.9]], up: [4.7, 8.2, 16.2, 19.4, 22.2] }, // улица
  { p: [16, -12], strips: [...win(3.2, 6.6, 10), ...glz(13.8, 20.6, 24.1), ...win(17.2, 27.4)], contours: [[1.8, 11.4], [26, 28.8]], up: [4.9, 8.3, 30.2] }, // задний фасад
  { p: [-16, -12], strips: [...win(5, 12), ...glz(8.5)], contours: [[3.7, 13.3]], up: [2.4, 15.8] }, // торец
  { p: [-16, 8], strips: win(2.3, 5.8), contours: [[0.95, 7.1]], up: [4.05] }, // двор, левое крыло
  { p: [-8, 8] },
  { p: [-8, 6], strips: [{ u: 1.5, kind: "glz", w: 2.5 }] },
  { p: [-5, 6], strips: win(3.4) },
  { p: [-5, 0], strips: win(4.9), joint: true },
  { p: [1.5, 0], strips: [...win(3, 6.4), ...glz(9.6)], up: [4.7] },
  { p: [1.5, 11.5], strips: [{ u: 1.5, kind: "glz", w: 2.5 }] },
  { p: [4.5, 11.5] },
];

type Facade = { o: THREE.Vector2; dir: THREE.Vector2; n: THREE.Vector2; len: number } & Omit<Side, "p">;
const facades: Facade[] = plan.map(({ p, ...rest }, i) => {
  const a = new THREE.Vector2(...p), b = new THREE.Vector2(...plan[(i + 1) % plan.length].p), dir = b.clone().sub(a).normalize();
  return { o: a, dir, n: new THREE.Vector2(-dir.y, dir.x), len: a.distanceTo(b), ...rest };
});

type Pt = { x: number; z: number; nx: number; nz: number };
const at2 = (f: Facade, u: number, out: number, n: THREE.Vector2): Pt => ({ x: f.o.x + f.dir.x * u + f.n.x * out, z: f.o.y + f.dir.y * u + f.n.y * out, nx: n.x, nz: n.y });

/** Угол между стеной и следующей: наружный скруглён, внутренний острый. */
function corner(f: Facade, g: Facade, off: number): Pt[] {
  const b = g.o;
  if (f.n.dot(g.dir) > 0) return [f.n, g.n].map((n) => ({ x: b.x + (f.n.x + g.n.x) * off, z: b.y + (f.n.y + g.n.y) * off, nx: n.x, nz: n.y }));
  const c = b.clone().addScaledVector(f.n, -R).addScaledVector(g.n, -R), out: Pt[] = [];
  for (let i = 0; i <= 8; i++) {
    const a = (i / 8) * Math.PI / 2, nx = f.n.x * Math.cos(a) + g.n.x * Math.sin(a), nz = f.n.y * Math.cos(a) + g.n.y * Math.sin(a), r = Math.max(0.05, R + off);
    out.push({ x: c.x + nx * r, z: c.y + nz * r, nx, nz });
  }
  return out;
}
const ring = (off: number) => facades.flatMap((f, i) => corner(f, facades[(i + 1) % facades.length], off));
/** Контур стен с нишами под окна. */
const walls = () => facades.flatMap((f, i) => {
  const back = f.dir.clone().negate();
  const niches = [...(f.strips ?? [])].sort((a, b) => a.u - b.u).flatMap(({ u, w }) => {
    const l = u - w / 2, r = u + w / 2;
    return [at2(f, l, 0, f.n), at2(f, l, 0, f.dir), at2(f, l, -NICHE, f.dir), at2(f, l, -NICHE, f.n), at2(f, r, -NICHE, f.n), at2(f, r, -NICHE, back), at2(f, r, 0, back), at2(f, r, 0, f.n)];
  });
  return [...niches, ...corner(f, facades[(i + 1) % facades.length], 0)];
});
/** Пояс идёт по стенам и прерывается у лоджий. */
function belts(off: number): Pt[][] {
  const runs: Pt[][] = [[]];
  facades.forEach((f, i) => {
    for (const { u, w, kind } of [...(f.strips ?? [])].sort((a, b) => a.u - b.u)) if (kind === "glz" || f.joint) {
      runs[runs.length - 1].push(at2(f, u - w / 2 - 0.05, off, f.n)); runs.push([at2(f, u + w / 2 + 0.05, off, f.n)]);
    }
    runs[runs.length - 1].push(...corner(f, facades[(i + 1) % facades.length], off));
  });
  const tail = runs.pop()!; runs[0] = [...tail, ...runs[0]];
  return runs;
}

/** Поверхность вдоль контура. Профиль: [вынос, высота]. */
function loft(path: (off: number) => Pt[], profile: [number, number][], closed = true): THREE.BufferGeometry {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  const cum = [0];
  for (let i = 1; i < profile.length; i++) cum.push(cum[i - 1] + Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]));
  for (let s = 0; s < profile.length - 1; s++) {
    const lo = path(profile[s][0]), hi = path(profile[s + 1][0]), base = pos.length / 3, n = lo.length;
    const dOff = profile[s + 1][0] - profile[s][0], dY = profile[s + 1][1] - profile[s][1], L = Math.hypot(dOff, dY) || 1;
    for (let i = 0; i < n + (closed ? 1 : 0); i++) {
      const a = lo[i % n], b = hi[i % n];
      pos.push(a.x, profile[s][1], a.z, b.x, profile[s + 1][1], b.z);
      for (const q of [a, b]) nor.push(q.nx * dY / L, -dOff / L, q.nz * dY / L);
      uv.push(0, cum[s] / cum[cum.length - 1], 0, cum[s + 1] / cum[cum.length - 1]);
    }
    for (let i = 0; i < n - (closed ? 0 : 1); i++) { const k = base + i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
}
/** Горизонтальная плита по контуру дома. */
function slab(off: number, y: number) {
  const pts = ring(off).map((p) => new THREE.Vector2(p.x, -p.z));
  const g = new THREE.ShapeGeometry(new THREE.Shape(pts.reverse()));
  return g.rotateX(-Math.PI / 2).translate(0, y, 0);
}

const at = (f: Facade, u: number, y: number, out: number) => { const p = at2(f, u, out, f.n); return new THREE.Vector3(p.x, y, p.z); };
type Item = { f: Facade; u: number; y: number; out: number; w: number; h: number; d?: number };
function place(mesh: THREE.InstancedMesh, items: Item[]) {
  const m = new THREE.Matrix4();
  items.forEach((it, i) => {
    m.makeBasis(new THREE.Vector3(it.f.dir.x, 0, it.f.dir.y), new THREE.Vector3(0, 1, 0), new THREE.Vector3(it.f.n.x, 0, it.f.n.y))
      .scale(new THREE.Vector3(it.w, it.h, it.d ?? 1)).setPosition(at(it.f, it.u, it.y, it.out));
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
}

/** Световая линия: яркая нить и тонкий ореол по стене. */
type Path = { pts: THREE.Vector3[]; side: THREE.Vector3[] };
function ribbon(paths: Path[], half: number) {
  const pos: number[] = [], across: number[] = [], idx: number[] = [];
  for (const p of paths) {
    const base = pos.length / 3;
    p.pts.forEach((v, i) => {
      for (const s of [-1, 1]) { pos.push(v.x + p.side[i].x * half * s, v.y + p.side[i].y * half * s, v.z + p.side[i].z * half * s); across.push(s * half); }
      if (i < p.pts.length - 1) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aAcross", new THREE.Float32BufferAttribute(across, 1));
  g.setIndex(idx);
  return g;
}
/** Две стойки контура, загнутые к окнам сверху и снизу, как на рендере. */
function contour(f: Facade, u0: number, u1: number): Path[] {
  const y0 = BELT + 0.95, y1 = TOP - 0.2, r = 0.95;
  return ([[u0, 1], [u1, -1]] as const).map(([u, s]) => {
    const p: [number, number, number, number][] = [];
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; p.push([u + s * (r - r * Math.sin(a)), y0 + r - r * Math.cos(a), -s * Math.sin(a), -Math.cos(a)]); }
    for (let i = 0; i <= 8; i++) { const a = (i / 8) * Math.PI / 2; p.push([u + s * (r - r * Math.cos(a)), y1 - r + r * Math.sin(a), -s * Math.cos(a), Math.sin(a)]); }
    return { pts: p.map(([x, y]) => at(f, x, y, 0.07)), side: p.map(([, , n, y]) => new THREE.Vector3(f.dir.x * n, y, f.dir.y * n)) };
  });
}

export type House = {
  scene: THREE.Scene;
  /** Подсветить этаж, null: обычные окна. Возвращает true, пока свет ещё меняется. */
  floor: (n: number | null) => void;
  tick: (dt: number) => boolean;
  dispose: () => void;
};

export function createHouse(): House {
  const scene = new THREE.Scene(), group = new THREE.Group();
  const trash: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => (trash.push(x), x);
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, cast = true) => {
    const m = new THREE.Mesh(keep(geo), mat);
    m.castShadow = cast; m.receiveShadow = true;
    group.add(m);
    return m;
  };
  const paint = (color: string, roughness = 0.9) => keep(new THREE.MeshStandardMaterial({ color, roughness }));
  const wall = paint(C.wall, 0.94), dark = paint(C.graphite, 0.7), soot = paint(C.soot), basket = paint(C.basket, 0.6), roof = paint(C.roof, 1);

  // Стены с нишами, пояс, карниз с подсветкой снизу, кровля за парапетом
  add(loft(walls, [[0, 0], [0, TOP + 0.4]]), wall);
  const ramp = keep(new THREE.DataTexture(new Uint8Array([255, 205, 150, 96, 48, 14, 0, 0].flatMap((v) => [v, v, v, 255])), 1, 8));
  ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true;
  const flare = keep(new THREE.MeshStandardMaterial({ color: C.wall, roughness: 0.9, side: THREE.DoubleSide, emissive: C.bronze, emissiveMap: ramp, emissiveIntensity: 1.15 }));
  belts(0).forEach((_, i) => add(loft((o) => belts(o)[i], [[0, BELT - 0.2], [0.12, BELT], [0.5, BELT + 0.35], [0.8, BELT + 0.5], [0.85, BELT + 0.75], [0, BELT + 0.85]], false), flare));
  add(loft(ring, [[0, TOP], [0.2, TOP + 0.3], [0.65, TOP + 0.8], [1.2, TOP + 1.2], [1.45, TOP + 1.38]]), flare);
  add(loft(ring, [[1.45, TOP + 1.38], [1.5, TOP + 1.45], [1.5, TOP + 1.9], [1.42, TOP + 2], [0.1, TOP + 2], [0.1, TOP + 1.3]]), wall);
  add(slab(0.15, TOP + 1.35), roof);

  const cube = keep(new THREE.BoxGeometry(1, 1, 1)), plane = keep(new THREE.PlaneGeometry(1, 1));
  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, items: Item[], cast = false) => {
    const m = new THREE.InstancedMesh(geo, mat, items.length);
    m.castShadow = cast; m.receiveShadow = true;
    place(m, items); keep(m); group.add(m);
    return m;
  };
  const block = (w: number, h: number, d: number, x: number, y: number, z: number, mat: THREE.Material) => { const m = add(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y + h / 2, z); };
  // Надстройки на кровле: выход лифта и вентиляция
  const deck = TOP + 1.35;
  block(6.4, 2.7, 4.6, -1.5, deck, -5.6, wall); block(6.9, 0.25, 5.1, -1.5, deck + 2.7, -5.6, dark);
  for (const [x, z] of [[9, -6], [12.4, 3], [-11, -3.4], [8, 8], [-12, 3.6]]) { block(1.3, 1.1, 0.9, x, deck, z, wall); block(1.6, 0.16, 1.2, x, deck + 1.1, z, dark); }

  // Окна
  const backs: Item[] = [], slabs: Item[] = [], racks: Item[] = [], glass: (Item & { grid: [number, number]; floor: number })[] = [];
  for (const f of facades) for (const s of f.strips ?? []) {
    backs.push({ f, u: s.u, y: TOP / 2 + 0.1, out: -NICHE + 0.02, w: s.w, h: TOP, d: 0.06 });
    for (let i = 0; i < 10; i++) {
      if (f.joint && i < 2) continue;
      const y = i < 2 ? 0.35 + i * FLOOR : UPPER + (i - 2) * FLOOR;
      if (s.kind === "win") {
        glass.push({ f, u: s.u, y: y + 1.72, out: -0.2, w: s.w - 0.14, h: 1.75, grid: [2, 1], floor: i + 1 });
        racks.push({ f, u: s.u, y: y + 0.6, out: 0.02, w: s.w - 0.2, h: 0.55, d: 0.75 });
      } else {
        glass.push({ f, u: s.u, y: y + 1.5, out: -0.2, w: s.w - 0.12, h: 2.55, grid: [s.w > 3 ? 4 : 3, 2], floor: i + 1 });
        slabs.push({ f, u: s.u, y: y + 0.02, out: -0.14, w: s.w, h: 0.42, d: 0.4 });
        if (s.w > 3) racks.push({ f, u: s.u + (i % 2 ? 0.95 : -0.95), y: y + 0.55, out: 0.06, w: 1.2, h: 0.55, d: 0.7 });
      }
    }
  }
  inst(cube, dark, backs); inst(cube, dark, slabs);
  inst(cube, soot, racks.map((r) => ({ ...r, w: r.w * 0.94, d: r.d! * 0.9, h: r.h * 0.8 })), true);
  inst(cube, basket, racks.flatMap((r) => [0.23, 0, -0.23].map((k) => ({ ...r, y: r.y + k, h: 0.08 }))));

  const state = { uFloor: { value: 0 }, uPick: { value: 0 } };
  const glassMat = keep(new THREE.ShaderMaterial({
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -40, // у карты грубая глубина
    uniforms: { ...state, uFrame: { value: new THREE.Color(C.soot) }, uZenith: { value: new THREE.Color(C.zenith) }, uHorizon: { value: new THREE.Color(C.horizon) }, uWarm: { value: new THREE.Color(C.uplight) }, uLed: { value: new THREE.Color(C.led) } },
    vertexShader: /* glsl */ `
      attribute vec4 aWin; attribute vec2 aSeed;
      varying vec2 vUv; flat varying vec4 vWin; flat varying vec2 vSeed; varying vec3 vPos; varying vec3 vN;
      void main() {
        vUv = uv; vWin = aWin; vSeed = aSeed;
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vPos = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uFloor, uPick; uniform vec3 uFrame, uZenith, uHorizon, uWarm, uLed;
      varying vec2 vUv; flat varying vec4 vWin; flat varying vec2 vSeed; varying vec3 vPos; varying vec3 vN;
      float h(float n) { return fract(sin(n) * 43758.5453); }
      void main() {
        vec2 cell = vWin.xy / vWin.zw;
        vec2 e = (0.5 - abs(fract(vUv * vWin.zw) - 0.5)) * cell;
        vec2 aa = fwidth(vUv * vWin.xy) + 0.001;
        vec2 bar = 1.0 - smoothstep(vec2(0.05), vec2(0.05) + aa, e);
        float frame = max(bar.x, bar.y) * clamp(0.12 / max(aa.x, aa.y), 0.35, 1.0);
        vec3 r = reflect(normalize(vPos - cameraPosition), vN);
        float cloud = sin(vPos.y * 0.42 + vPos.x * 0.21 + vPos.z * 0.17) * 0.12;
        vec3 pane = mix(uHorizon, uZenith, clamp(r.y * 1.1 + 0.62 + cloud, 0.0, 1.0));
        float mine = uPick * (1.0 - step(0.5, abs(vSeed.y - uFloor)));
        float on = max(step(0.6, h(vSeed.x * 91.7)) * mix(0.85, 0.1, uPick), mine);
        float curtain = 0.86 + 0.14 * sin(vUv.x * vWin.x * 14.0 + vSeed.x * 40.0);
        vec3 room = mix(uWarm, uLed, 0.12 + 0.33 * h(vSeed.x * 17.0) + mine * 0.3);
        room *= (0.55 + 0.5 * vUv.y) * mix(1.0, curtain, smoothstep(0.25, 0.4, abs(vUv.x - 0.5)));
        room *= 1.0 + mine * 0.35;
        vec3 col = mix(mix(pane * (1.0 - uPick * 0.25), room, on), uFrame, frame * 0.9);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  const paneGeo = keep(plane.clone());
  const seedAt = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  paneGeo.setAttribute("aWin", new THREE.InstancedBufferAttribute(new Float32Array(glass.flatMap((g) => [g.w, g.h, ...g.grid])), 4));
  paneGeo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(glass.flatMap((g, i) => [seedAt(i), g.floor])), 2));
  inst(paneGeo, glassMat, glass);

  // Тёмная стена в глубине двора и портал входа
  const joint = facades.find((f) => f.joint)!;
  inst(cube, soot, [{ f: joint, u: 1.9, y: TOP / 2, out: 0.03, w: 3.8, h: TOP, d: 0.3 }, { f: joint, u: 6.1, y: TOP / 2, out: 0.03, w: 0.7, h: TOP, d: 0.3 }]);
  inst(cube, dark, [{ f: joint, u: 0.7, y: 2.2, out: 1.2, w: 0.7, h: 4.4, d: 2.4 }, { f: joint, u: 5.2, y: 2.2, out: 1.2, w: 0.7, h: 4.4, d: 2.4 }, { f: joint, u: 2.95, y: 4.3, out: 1.2, w: 5.2, h: 0.7, d: 2.4 }], true);
  inst(plane, keep(new THREE.MeshBasicMaterial({ color: C.uplight })), [{ f: joint, u: 2.95, y: 2, out: 0.5, w: 3.8, h: 4 }]);

  // Контуры и линия под карнизом
  const light = (core: number, halo: number) => keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uCore: { value: core }, uSoft: { value: halo }, uLed: { value: new THREE.Color(C.led) }, uHalo: { value: new THREE.Color(C.uplight) } },
    vertexShader: /* glsl */ `attribute float aAcross; varying float vA; void main() { vA = aAcross; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uCore, uSoft; uniform vec3 uLed, uHalo; varying float vA;
      void main() {
        float a = abs(vA), aa = fwidth(vA);
        // тоньше пикселя: нить не толстеет, а тускнеет
        float line = (1.0 - smoothstep(uCore, uCore + aa, a)) * clamp(uCore * 2.4 / aa, 0.45, 1.0);
        float halo = exp(-a * 5.0) * uSoft * (1.0 - smoothstep(0.6, 0.9, a));
        gl_FragColor = vec4(uLed * line + uHalo * halo, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  const led = new THREE.Mesh(keep(ribbon(facades.flatMap((f) => (f.contours ?? []).flatMap(([a, b]) => contour(f, a, b))), 0.9)), light(0.05, 0.24));
  const o = ring(0.1), rim = new THREE.Mesh(keep(ribbon([{ pts: [...o, o[0]].map((p) => new THREE.Vector3(p.x, TOP - 0.02, p.z)), side: [...o, o[0]].map(() => new THREE.Vector3(0, 1, 0)) }], 0.9)), light(0.06, 0.3));
  led.renderOrder = rim.renderOrder = 3;
  group.add(led, rim);

  // Светильники: лучи вверх от пояса и от земли
  const beamMat = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uWarm: { value: new THREE.Color(C.uplight) } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform vec3 uWarm; varying vec2 vUv;
      void main() {
        float y = vUv.y, x = (vUv.x - 0.5) * 2.0, w = 0.14 + 0.6 * sqrt(y);
        float i = exp(-pow(x / w, 2.0) * 2.2) * exp(-y * 3.6) * (1.0 - smoothstep(0.7, 1.0, y)) * (1.0 - smoothstep(0.8, 1.0, abs(x)));
        gl_FragColor = vec4(uWarm * i * 0.75, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  inst(plane, beamMat, facades.flatMap((f) => (f.up ?? []).flatMap((u) => [{ f, u, y: BELT + 3.4, out: 0.04, w: 1.8, h: 5 }, { f, u, y: 2.9, out: 0.04, w: 1.8, h: 5 }]))).renderOrder = 2;

  // Участок и свет: низкое тёплое солнце с улицы, холодная тень с неба
  const path = add(slab(1.9, 0.34), paint(C.paving, 1)); path.castShadow = false;
  group.add(createPlot(keep));
  const sun = new THREE.DirectionalLight(C.sun, 2.6);
  sun.position.set(46, 58, 62); sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.06; sun.shadow.radius = 3;
  Object.assign(sun.shadow.camera, { left: -46, right: 46, top: 46, bottom: -46, near: 10, far: 180 });
  trash.push({ dispose: () => sun.dispose() });
  scene.add(group, sun, sun.target, new THREE.HemisphereLight(C.skylight, C.bounce, 0.95));

  let goal = 0;
  return {
    scene,
    floor(n) { goal = n ? 1 : 0; if (n) { if (state.uFloor.value !== n) state.uPick.value = 0; state.uFloor.value = n; } },
    tick(dt) {
      const p = state.uPick, d = goal - p.value;
      if (Math.abs(d) < 0.01) { p.value = goal; return false; }
      p.value += d * (1 - Math.exp(-dt / 220));
      return true;
    },
    dispose() { trash.forEach((t) => t.dispose()); },
  };
}
