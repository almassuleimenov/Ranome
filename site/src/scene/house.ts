import * as THREE from "three";
import { material as C } from "./colors";

/**
 * Дом «Реномэ», собранный по рендерам snp.arch. Единицы: метры, Y вверх.
 * Двор смотрит на +Z, задний фасад на -Z. Пропорции сняты с картинок, это не обмерный чертёж.
 */
const FLOOR = 3.05;
const BELT = 6.9; // низ пояса над вторым этажом
const UPPER = 7.75; // низ третьего этажа
const TOP = UPPER + FLOOR * 8; // низ карниза
const R = 1.6; // радиус скругления углов

type Box = { x0: number; x1: number; z0: number; z1: number };
const volumes: Box[] = [
  { x0: -16, x1: 16, z0: -12, z1: 0 },
  { x0: 1.5, x1: 16, z0: -4, z1: 14 },
  { x0: -16, x1: -6, z0: -4, z1: 8 },
];

type Strip = { u: number; kind: "win" | "glz"; from?: number };
type Facade = {
  o: [number, number]; // левый край фасада (x, z), если смотреть снаружи
  dir: [number, number]; // вправо вдоль фасада
  n: [number, number]; // наружу
  len: number;
  strips: Strip[];
  contours: [number, number][];
  up: number[]; // где стоят светильники
  dark?: boolean;
};
const win = (...u: number[]): Strip[] => u.map((x) => ({ u: x, kind: "win" }));
const glz = (...u: number[]): Strip[] => u.map((x) => ({ u: x, kind: "glz" }));

const facades: Facade[] = [
  // двор, правое крыло
  { o: [1.5, 14], dir: [1, 0], n: [0, 1], len: 14.5, strips: win(3, 7.25, 11.5), contours: [[1.95, 12.6]], up: [5.1, 9.4] },
  // улица
  { o: [16, 14], dir: [0, -1], n: [1, 0], len: 26, strips: [...win(3, 6), ...glz(10.4, 14), ...win(18, 20.8, 23.6)], contours: [[1.95, 7.2], [16.8, 24.4]], up: [4.5, 8, 16.2, 19.4, 22.2] },
  // задний фасад
  { o: [16, -12], dir: [-1, 0], n: [0, -1], len: 32, strips: [...win(5, 15.7, 22.8, 26.2, 29.4), ...glz(8.8, 12.2, 19.1)], contours: [[3.8, 6.2], [21.7, 30.4]], up: [1.8, 6.8, 21.2, 24.5, 27.8] },
  // торец
  { o: [-16, -12], dir: [0, 1], n: [-1, 0], len: 20, strips: [...win(5, 12), ...glz(8.5)], contours: [[3.7, 13.3]], up: [2.4, 6.4, 10.6, 15.8] },
  // двор, левое крыло
  { o: [-16, 8], dir: [1, 0], n: [0, 1], len: 10, strips: [...win(2.8, 5.5), ...glz(8.1)], contours: [[1.75, 6.5]], up: [4.15] },
  // внутренние стены двора
  { o: [1.5, 0], dir: [0, 1], n: [-1, 0], len: 14, strips: [...win(3, 6.5), ...glz(10.6)], contours: [], up: [4.8] },
  { o: [-6, 8], dir: [0, -1], n: [1, 0], len: 8, strips: win(3, 6), contours: [], up: [4.5] },
  { o: [-6, 0], dir: [1, 0], n: [0, 1], len: 7.5, strips: [...win(6.1), { u: 2.7, kind: "glz", from: 2 }], contours: [], up: [4.7], dark: true },
];

export type HouseUniforms = {
  uContour: { value: number };
  uCornice: { value: number };
  uUplight: { value: number };
  uWindows: { value: number };
  uZenith: { value: THREE.Color };
  uHorizon: { value: THREE.Color };
};

export type House = {
  group: THREE.Group;
  uniforms: HouseUniforms;
  sync: () => void;
  dispose: () => void;
};

function outline(b: Box, off: number, seg = 7): THREE.Vector2[] {
  const r = R + Math.max(off, -R + 0.05);
  const pts: THREE.Vector2[] = [];
  const corners: [number, number, number][] = [
    [b.x1 - R, b.z1 - R, 0],
    [b.x0 + R, b.z1 - R, Math.PI / 2],
    [b.x0 + R, b.z0 + R, Math.PI],
    [b.x1 - R, b.z0 + R, Math.PI * 1.5],
  ];
  for (const [cx, cz, a0] of corners)
    for (let i = 0; i <= seg; i++) {
      const a = a0 + (i / seg) * (Math.PI / 2);
      pts.push(new THREE.Vector2(cx + Math.cos(a) * r, cz + Math.sin(a) * r));
    }
  return pts;
}

/** Поверхность, протянутая по контуру объёма. Профиль: [вынос, высота]. */
function loft(boxes: Box[], profile: [number, number][], cap = false): THREE.BufferGeometry {
  const pos: number[] = [], uv: number[] = [], idx: number[] = [];
  let total = 0;
  const cum = [0];
  for (let i = 1; i < profile.length; i++) {
    total += Math.hypot(profile[i][0] - profile[i - 1][0], profile[i][1] - profile[i - 1][1]);
    cum.push(total);
  }
  for (const b of boxes) {
    for (let s = 0; s < profile.length - 1; s++) {
      const base = pos.length / 3;
      const lo = outline(b, profile[s][0]), hi = outline(b, profile[s + 1][0]);
      const n = lo.length;
      for (let i = 0; i <= n; i++) {
        const a = lo[i % n], c = hi[i % n];
        pos.push(a.x, profile[s][1], a.y, c.x, profile[s + 1][1], c.y);
        uv.push(i / n, cum[s] / total, i / n, cum[s + 1] / total);
      }
      for (let i = 0; i < n; i++) {
        const k = base + i * 2;
        idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2);
      }
    }
    if (cap) {
      const [off, y] = profile[profile.length - 1];
      const ring = outline(b, off), base = pos.length / 3;
      pos.push((b.x0 + b.x1) / 2, y, (b.z0 + b.z1) / 2);
      uv.push(0, 1);
      for (const p of ring) { pos.push(p.x, y, p.y); uv.push(0, 1); }
      for (let i = 0; i < ring.length; i++) idx.push(base, base + 1 + ((i + 1) % ring.length), base + 1 + i);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

const at = (f: Facade, u: number, y: number, out: number) =>
  new THREE.Vector3(f.o[0] + f.dir[0] * u + f.n[0] * out, y, f.o[1] + f.dir[1] * u + f.n[1] * out);

const basis = (f: Facade) =>
  new THREE.Matrix4().makeBasis(new THREE.Vector3(f.dir[0], 0, f.dir[1]), new THREE.Vector3(0, 1, 0), new THREE.Vector3(f.n[0], 0, f.n[1]));

type Item = { f: Facade; u: number; y: number; out: number; w: number; h: number; d?: number };
function place(mesh: THREE.InstancedMesh, items: Item[]) {
  const m = new THREE.Matrix4();
  items.forEach((it, i) => {
    m.copy(basis(it.f)).scale(new THREE.Vector3(it.w, it.h, it.d ?? 1)).setPosition(at(it.f, it.u, it.y, it.out));
    mesh.setMatrixAt(i, m);
  });
  mesh.instanceMatrix.needsUpdate = true;
  mesh.frustumCulled = false;
}

/** Светящаяся лента: яркая нить посередине и мягкий ореол по стене. */
function ribbon(paths: { pts: THREE.Vector3[]; side: THREE.Vector3[]; delay: number }[], half: number) {
  const pos: number[] = [], across: number[] = [], len: number[] = [], delay: number[] = [], idx: number[] = [];
  for (const p of paths) {
    const base = pos.length / 3;
    const d = [0];
    for (let i = 1; i < p.pts.length; i++) d.push(d[i - 1] + p.pts[i].distanceTo(p.pts[i - 1]));
    const L = d[d.length - 1];
    p.pts.forEach((v, i) => {
      for (const s of [-1, 1]) {
        pos.push(v.x + p.side[i].x * half * s, v.y + p.side[i].y * half * s, v.z + p.side[i].z * half * s);
        across.push(s * half); len.push(d[i] / L); delay.push(p.delay);
      }
      if (i < p.pts.length - 1) { const k = base + i * 2; idx.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute("aAcross", new THREE.Float32BufferAttribute(across, 1));
  g.setAttribute("aLen", new THREE.Float32BufferAttribute(len, 1));
  g.setAttribute("aDelay", new THREE.Float32BufferAttribute(delay, 1));
  g.setIndex(idx);
  return g;
}

function contourPath(f: Facade, u0: number, u1: number, delay: number) {
  const y0 = UPPER + 0.12, y1 = TOP - 0.34, r = 1.05, out = 0.16;
  const p: [number, number, number, number][] = []; // u, y, нормаль в плоскости фасада
  const arc = (cx: number, cy: number, a0: number) => {
    for (let i = 0; i <= 8; i++) {
      const a = a0 - (i / 8) * (Math.PI / 2);
      p.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r, Math.cos(a), Math.sin(a)]);
    }
  };
  const mid = (u0 + u1) / 2;
  p.push([mid, y0, 0, -1]);
  arc(u0 + r, y0 + r, Math.PI * 1.5);
  arc(u0 + r, y1 - r, Math.PI);
  arc(u1 - r, y1 - r, Math.PI / 2);
  arc(u1 - r, y0 + r, 0);
  p.push([mid, y0, 0, -1]);
  return {
    pts: p.map(([u, y]) => at(f, u, y, out)),
    side: p.map(([, , nu, ny]) => new THREE.Vector3(f.dir[0] * nu, ny, f.dir[1] * nu)),
    delay,
  };
}

export function createHouse(): House {
  const group = new THREE.Group();
  const trash: { dispose: () => void }[] = [];
  const keep = <T extends { dispose: () => void }>(x: T) => (trash.push(x), x);
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, shadow = true) => {
    const m = new THREE.Mesh(keep(geo), mat);
    m.castShadow = shadow; m.receiveShadow = true;
    group.add(m);
    return m;
  };

  const uniforms: HouseUniforms = {
    uContour: { value: 0 }, uCornice: { value: 0 }, uUplight: { value: 0 }, uWindows: { value: 0 },
    uZenith: { value: new THREE.Color("#59606c") }, uHorizon: { value: new THREE.Color("#a28b7e") },
  };

  const wall = keep(new THREE.MeshStandardMaterial({ color: C.wall, roughness: 0.94, side: THREE.DoubleSide }));
  const dark = keep(new THREE.MeshStandardMaterial({ color: C.graphite, roughness: 0.75 }));
  const soot = keep(new THREE.MeshStandardMaterial({ color: C.soot, roughness: 0.9 }));

  // Подсветка карниза гаснет от стены к краю
  const ramp = keep(new THREE.DataTexture(new Uint8Array([255, 200, 120, 60, 24, 8, 0, 0].flatMap((v) => [v, v, v, 255])), 1, 8));
  ramp.magFilter = THREE.LinearFilter; ramp.needsUpdate = true;
  const flare = keep(new THREE.MeshStandardMaterial({ color: C.wall, roughness: 0.9, side: THREE.DoubleSide, emissive: C.bronze, emissiveMap: ramp, emissiveIntensity: 0 }));

  add(loft(volumes, [[0, 0], [0, TOP + 0.4]]), wall);
  add(loft(volumes, [[0, BELT - 0.35], [0.12, BELT], [0.5, BELT + 0.3], [0.85, BELT + 0.45], [0.9, BELT + 0.7], [0, BELT + 0.8]]), flare);
  add(loft(volumes, [[0, TOP - 0.05], [0.25, TOP + 0.25], [0.8, TOP + 0.75], [1.45, TOP + 1.15], [1.7, TOP + 1.3], [1.72, TOP + 1.7], [1.5, TOP + 1.95]], true), flare);

  const cube = keep(new THREE.BoxGeometry(1, 1, 1));
  const plane = keep(new THREE.PlaneGeometry(1, 1));
  const strips: Item[] = [], piers: Item[] = [], baskets: Item[] = [], glass: (Item & { grid: [number, number] })[] = [];

  for (const f of facades) {
    for (const s of f.strips) {
      const w = s.kind === "win" ? 1.55 : 3.1;
      const y0 = s.from ? 0.4 + FLOOR * (s.from - 1) : 0.3;
      strips.push({ f, u: s.u, y: (y0 + TOP) / 2, out: 0.03, w: w + 0.12, h: TOP - y0 - 0.05, d: 0.1 });
      if (s.kind === "glz" && !f.dark)
        for (const k of [-1, 1]) piers.push({ f, u: s.u + k * (w / 2 + 0.22), y: TOP / 2, out: 0.12, w: 0.34, h: TOP, d: 0.42 });
      for (let i = (s.from ?? 1) - 1; i < 10; i++) {
        const y = i < 2 ? 0.75 + i * FLOOR : UPPER + 0.3 + (i - 2) * FLOOR;
        if (s.kind === "win") {
          glass.push({ f, u: s.u, y: y + 1.4, out: 0.1, w: 1.4, h: 1.65, grid: [2, 1] });
          baskets.push({ f, u: s.u, y: y + 0.27, out: 0.36, w: 1.3, h: 0.5, d: 0.55 });
        } else {
          glass.push({ f, u: s.u, y: y + 1.08, out: 0.1, w: 3, h: 2.35, grid: [4, 2] });
          if (i % 2 === 0 || f.len > 20) baskets.push({ f, u: s.u + 0.9, y: y + 0.1, out: 0.36, w: 1.2, h: 0.5, d: 0.55 });
        }
      }
    }
  }

  const inst = (geo: THREE.BufferGeometry, mat: THREE.Material, items: Item[], shadow = false) => {
    const m = new THREE.InstancedMesh(geo, mat, items.length);
    m.castShadow = shadow; m.receiveShadow = true;
    place(m, items); keep(m); group.add(m);
    return m;
  };
  inst(cube, dark, strips);
  inst(cube, wall, piers, true);

  // Корзина кондиционера: три рейки, а не сплошной ящик
  const slats: Item[] = baskets.flatMap((b) => [
    { ...b, y: b.y + 0.19, h: 0.09 }, { ...b, y: b.y, h: 0.09 }, { ...b, y: b.y - 0.19, h: 0.09 },
    { ...b, h: 0.4, w: b.w * 0.92, d: 0.4 },
  ]);
  inst(cube, soot, slats, false);

  // Остекление
  const glassMat = keep(new THREE.ShaderMaterial({
    uniforms: { ...uniforms, uFrame: { value: new THREE.Color(C.soot) }, uGlass: { value: new THREE.Color(C.glass) }, uWarm: { value: new THREE.Color(C.uplight) }, uLed: { value: new THREE.Color(C.led) } },
    vertexShader: /* glsl */ `
      attribute vec4 aWin; attribute float aSeed;
      varying vec2 vUv; varying vec4 vWin; varying float vSeed; varying vec3 vPos; varying vec3 vN;
      void main() {
        vUv = uv; vWin = aWin; vSeed = aSeed;
        vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vPos = w.xyz; vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * w;
      }`,
    fragmentShader: /* glsl */ `
      uniform float uWindows; uniform vec3 uZenith, uHorizon, uFrame, uGlass, uWarm, uLed;
      varying vec2 vUv; varying vec4 vWin; varying float vSeed; varying vec3 vPos; varying vec3 vN;
      float h(float n) { return fract(sin(n) * 43758.5453); }
      void main() {
        vec2 cell = vWin.xy / vWin.zw;
        vec2 e = (0.5 - abs(fract(vUv * vWin.zw) - 0.5)) * cell;
        float d = min(e.x, e.y);
        float aa = fwidth(d) + 0.001;
        float frame = 1.0 - smoothstep(0.045, 0.045 + aa, d);
        vec3 r = reflect(normalize(vPos - cameraPosition), vN);
        float wob = sin(vPos.y * 0.7 + vSeed * 6.0) * 0.06;
        vec3 sky = mix(uHorizon, uZenith, clamp(r.y * 1.6 + 0.25 + wob, 0.0, 1.0));
        vec3 pane = mix(sky, uGlass * (0.25 + dot(sky, vec3(0.33))), 0.45) * 0.8;
        float inUse = step(h(vSeed * 91.7), 0.66);
        float on = inUse * smoothstep(vSeed * 0.85, vSeed * 0.85 + 0.12, uWindows);
        float curtain = 0.82 + 0.18 * sin(vUv.x * vWin.x * 22.0 + vSeed * 40.0);
        float side = smoothstep(0.32, 0.5, abs(vUv.x - 0.5));
        vec3 room = mix(uWarm, uLed, 0.25 + 0.5 * h(vSeed * 17.0));
        room *= (0.45 + 0.55 * smoothstep(0.0, 0.9, vUv.y)) * mix(1.0, curtain, 0.4 + side * 0.6);
        vec3 col = mix(pane, room, on * 0.92);
        col = mix(col, uFrame * (0.7 + on * 0.6), frame);
        gl_FragColor = vec4(col, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  const paneGeo = keep(plane.clone());
  const seedAt = (i: number) => { const s = Math.sin(i * 127.1 + 11.7) * 43758.5453; return s - Math.floor(s); };
  paneGeo.setAttribute("aWin", new THREE.InstancedBufferAttribute(new Float32Array(glass.flatMap((g) => [g.w, g.h, ...g.grid])), 4));
  paneGeo.setAttribute("aSeed", new THREE.InstancedBufferAttribute(new Float32Array(glass.map((_, i) => seedAt(i))), 1));
  inst(paneGeo, glassMat, glass);

  // Тёмная стена и портал входа
  const joint = facades[7];
  inst(cube, soot, [{ f: joint, u: 3.75, y: TOP / 2, out: -0.02, w: 7.5, h: TOP, d: 0.06 }]);
  inst(cube, dark, [
    { f: joint, u: 0.75, y: 2.3, out: 1, w: 0.7, h: 4.6, d: 2 },
    { f: joint, u: 4.65, y: 2.3, out: 1, w: 0.7, h: 4.6, d: 2 },
    { f: joint, u: 2.7, y: 4.35, out: 1, w: 4.6, h: 0.6, d: 2 },
  ], true);

  // Свет: контур фасада и линия под карнизом
  const ledMat = (reveal: { value: number }, core: number) => keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
    polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2,
    uniforms: { uReveal: reveal, uCore: { value: core }, uLed: { value: new THREE.Color(C.led) }, uHalo: { value: new THREE.Color(C.uplight) } },
    vertexShader: /* glsl */ `
      attribute float aAcross, aLen, aDelay; varying float vA, vL, vD;
      void main() { vA = aAcross; vL = aLen; vD = aDelay; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uReveal, uCore; uniform vec3 uLed, uHalo; varying float vA, vL, vD;
      void main() {
        float p = clamp((uReveal - vD) / (1.0 - vD), 0.0, 1.0) * 1.04;
        float on = 1.0 - smoothstep(p - 0.02, p, vL);
        float head = exp(-abs(vL - p) * 60.0) * step(0.001, p) * step(p, 1.03);
        float a = abs(vA), aa = fwidth(vA);
        float line = 1.0 - smoothstep(uCore, uCore + aa * 1.5, a);
        float halo = exp(-a * 3.4) * 0.6 + 0.16;
        halo *= pow(max(0.0, 1.0 - a), 1.6);
        vec3 col = uLed * line * 1.1 + mix(uHalo, uLed, 0.45) * halo;
        gl_FragColor = vec4(col * (on + head * 1.5), 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  let k = 0;
  const contours = facades.flatMap((f) => f.contours.map(([a, b]) => contourPath(f, a, b, (k++ % 4) * 0.12)));
  const led = new THREE.Mesh(keep(ribbon(contours, 1)), ledMat(uniforms.uContour, 0.075));
  const rim = new THREE.Mesh(
    keep(ribbon(volumes.map((b) => {
      const o = outline(b, 0.12);
      const pts = [...o, o[0]].map((p) => new THREE.Vector3(p.x, TOP + 0.02, p.y));
      return { pts, side: pts.map(() => new THREE.Vector3(0, 1, 0)), delay: 0 };
    }), 1)),
    ledMat(uniforms.uCornice, 0.06),
  );
  led.renderOrder = 3; rim.renderOrder = 3;
  group.add(led, rim);

  // Настенные светильники: лучи вверх от пояса и от земли
  const beams: Item[] = facades.flatMap((f) => f.up.flatMap((u) => [
    { f, u, y: UPPER + 2.4, out: 0.09, w: 2.6, h: 5 },
    { f, u, y: 2.8, out: 0.09, w: 2.6, h: 5 },
  ]));
  const beamMat = keep(new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { uUplight: uniforms.uUplight, uWarm: { value: new THREE.Color(C.uplight) } },
    vertexShader: /* glsl */ `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`,
    fragmentShader: /* glsl */ `
      uniform float uUplight; uniform vec3 uWarm; varying vec2 vUv;
      void main() {
        float y = vUv.y, x = (vUv.x - 0.5) * 2.0;
        float w = 0.1 + 0.62 * sqrt(y);
        float i = exp(-pow(x / w, 2.0) * 2.2) * exp(-y * 4.2) * (1.0 - smoothstep(0.7, 1.0, y)) * (1.0 - smoothstep(0.8, 1.0, abs(x)));
        gl_FragColor = vec4(uWarm * i * uUplight * 0.95, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  inst(plane, beamMat, beams).renderOrder = 2;

  // Портал светится изнутри
  const doorMat = keep(new THREE.MeshBasicMaterial({ color: C.slat }));
  const door = inst(plane, doorMat, [{ f: joint, u: 2.7, y: 2, out: 0.14, w: 3.3, h: 4 }]);
  door.receiveShadow = false;
  const slat = new THREE.Color(C.slat), warm = new THREE.Color(C.uplight);

  return {
    group, uniforms,
    sync() {
      flare.emissiveIntensity = uniforms.uCornice.value * 1.25;
      doorMat.color.copy(slat).lerp(warm, uniforms.uUplight.value * 0.75);
    },
    dispose() { trash.forEach((t) => t.dispose()); },
  };
}
