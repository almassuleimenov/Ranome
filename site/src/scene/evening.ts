import { built } from "./built";
import * as THREE from "three";
import { createHouse } from "./house";
import { createSurroundings } from "./surroundings";
import { sky } from "./colors";
import { createWet } from "./wet";
import { createWord } from "./word";

type Shot = { p: number; pos: [number, number, number]; look: [number, number, number]; fov: number };

// Ракурсы. Первый повторяет обложку презентации: дом справа, стела у дороги.
const wide: Shot[] = [
  { p: 0, pos: [47, 3.2, 96], look: [-7, 23, 0], fov: 39 },
  { p: 0.2, pos: [40, 3.4, 54], look: [-9, 18.5, 2], fov: 42 },
  { p: 0.42, pos: [35, 16, 40], look: [-6, 23, 2], fov: 40 },
  { p: 0.6, pos: [32, 29, 32], look: [-4, 31, 1], fov: 38 },
  { p: 0.8, pos: [2, 18, 68], look: [-12, 16, 0], fov: 40 },
  { p: 1, pos: [-26, 3.4, 78], look: [-11, 15, 0], fov: 38 },
];
const tall: Shot[] = [
  { p: 0, pos: [46, 2.4, 108], look: [1, 13, 0], fov: 46 },
  { p: 0.2, pos: [42, 4, 58], look: [5, 10, 2], fov: 48 },
  { p: 0.42, pos: [38, 15, 44], look: [9, 15, 4], fov: 48 },
  { p: 0.6, pos: [36, 30, 38], look: [9, 23, 4], fov: 46 },
  { p: 0.8, pos: [4, 25, 78], look: [0, 9, 0], fov: 46 },
  { p: 1, pos: [-28, 9, 88], look: [0, 8, 0], fov: 46 },
];

const ease = (x: number) => x * x * (3 - 2 * x);
const span = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

export type Evening = { set: (p: number) => void; open: () => void; resize: () => void; dispose: () => void };

const breathe = () => new Promise<void>((r) => setTimeout(r, 0));

/** Сцена собирается частями и компилирует шейдеры в фоне, чтобы не держать страницу. */
export async function createEvening(canvas: HTMLCanvasElement, opts: { light: boolean; word: string; onStep: (x: number) => void; onReady: () => void }): Promise<Evening> {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: "high-performance" });
  let ratio = Math.min(devicePixelRatio, opts.light ? 1.5 : 1.75);
  renderer.setPixelRatio(ratio);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  renderer.shadowMap.autoUpdate = false;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, 1, 0.5, 900);
  opts.onStep(0.45);
  const house = createHouse();
  await breathe();
  const site = createSurroundings(opts.light);
  const word = createWord(opts.word);
  scene.add(house.group, site.group, word.mesh);
  opts.onStep(0.65);
  await breathe();
  // Отражение стоит второго прохода сцены, поэтому на телефонах его нет
  const unseen: THREE.Object3D[] = [word.mesh], foliage = site.group.getObjectByName("foliage");
  if (foliage) unseen.push(foliage);
  const wet = opts.light ? null : createWet(unseen);
  if (wet) { wet.mesh.visible = false; scene.add(wet.mesh); }
  let wetness = 0, wetReady = false, wetOff = !wet;
  // Для отражения шейдеры собираются второй раз. Делаем это в фоне, когда страница уже открыта
  async function soak() {
    if (!wet || wetOff || dead) return;
    renderer.setRenderTarget(wet.target);
    renderer.compile(scene, camera);
    renderer.setRenderTarget(null);
    await built(renderer, () => dead);
    if (dead || wetOff) return;
    wetReady = true; wet.mesh.visible = true; wake();
  }

  const zenith = house.uniforms.uZenith.value, horizon = house.uniforms.uHorizon.value;
  const glow = { value: new THREE.Color() }, power = { value: 1 }, night = { value: 0 };
  scene.fog = new THREE.Fog(horizon.clone(), 90, 300);

  const hemi = new THREE.HemisphereLight("#ffffff", "#6b5648", 1);
  const sun = new THREE.DirectionalLight("#ffe0c6", 1);
  sun.position.set(58, 34, 46);
  sun.castShadow = true;
  sun.shadow.mapSize.set(opts.light ? 1024 : 2048, opts.light ? 1024 : 2048);
  Object.assign(sun.shadow.camera, { left: -48, right: 48, top: 48, bottom: -30, near: 5, far: 170 });
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.08;
  const spill = new THREE.PointLight("#f19d5f", 0, 60, 1.4);
  spill.position.set(-2, 5, 11);
  const steleLight = new THREE.PointLight("#f19d5f", 0, 16, 1.6);
  steleLight.position.set(17.2, 0.7, 32);
  scene.add(hemi, sun, spill, steleLight);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(600, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide, depthWrite: false, fog: false,
      uniforms: { uZenith: house.uniforms.uZenith, uHorizon: house.uniforms.uHorizon, uGlow: glow, uPower: power, uNight: night },
      vertexShader: `varying vec3 vP; void main() { vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: /* glsl */ `
        uniform vec3 uZenith, uHorizon, uGlow; uniform float uPower, uNight; varying vec3 vP;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        float fbm(vec2 p) { float a = 0.5, s = 0.0; for (int i = 0; i < 4; i++) { s += a * n(p); p = mat2(0.8, -0.6, 0.6, 0.8) * p * 2.07; a *= 0.5; } return s; }
        void main() {
          vec3 d = normalize(vP);
          float y = max(d.y, 0.0);
          vec3 c = mix(uHorizon, uZenith, smoothstep(0.0, 0.62, y));
          // солнце село слева за домом
          float az = 0.5 + 0.5 * dot(normalize(d.xz + 1e-4), normalize(vec2(-0.86, -0.5)));
          float band = exp(-y * 5.5) * pow(az, 2.2);
          c = mix(c, uGlow, clamp(band * uPower * 0.9, 0.0, 1.0));
          vec2 q = d.xz / (y + 0.16) * vec2(0.75, 1.5);
          float f = fbm(q + n(q * 0.6) * 0.8), veil = smoothstep(0.42, 0.78, f) * smoothstep(0.03, 0.22, y);
          float lit = smoothstep(0.42, 0.6, f) - smoothstep(0.6, 0.84, f) * 0.55;
          vec3 cloud = mix(mix(uZenith, uHorizon, 0.45), mix(uHorizon, uGlow, 0.35 + 0.5 * az), lit);
          c = mix(c, cloud * (1.02 + 0.14 * uPower * az), veil * 0.72);
          vec2 g = d.xz / (y + 0.55) * 170.0; float st = h(floor(g));
          c += vec3(1.0, 0.92, 0.82) * step(0.9965, st) * smoothstep(0.22, 0.0, length(fract(g) - 0.5)) * uNight * (1.0 - veil) * smoothstep(0.12, 0.4, y) * 0.5;
          c += (h(gl_FragCoord.xy) - 0.5) / 255.0;
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    }),
  );
  dome.renderOrder = -2;
  unseen.push(dome);
  scene.add(dome);

  const keys = sky.map((k) => ({ ...k, z: new THREE.Color(k.zenith), h: new THREE.Color(k.horizon), g: new THREE.Color(k.glow) }));
  const look = new THREE.Vector3(), a = new THREE.Vector3(), b = new THREE.Vector3();
  let shots = wide, target = 0, cur = -1, raf = 0, visible = true, dead = false, ready = false, compiled = false;

  function apply(p: number) {
    const i = Math.max(0, Math.min(keys.length - 2, keys.findIndex((k) => k.t > p) - 1 < 0 ? keys.length - 2 : keys.findIndex((k) => k.t > p) - 1));
    const t = span(p, keys[i].t, keys[i + 1].t), k0 = keys[i], k1 = keys[i + 1];
    zenith.copy(k0.z).lerp(k1.z, t); horizon.copy(k0.h).lerp(k1.h, t); glow.value.copy(k0.g).lerp(k1.g, t);
    power.value = k0.power + (k1.power - k0.power) * t; night.value = span(p, 0.45, 0.9);
    if (wet) wet.wet.value = (k0.wet + (k1.wet - k0.wet) * t) * wetness;
    word.uniforms.uSink.value = span(p, 0.015, 0.17); word.mesh.visible = p < 0.17;
    (scene.fog as THREE.Fog).color.copy(horizon);
    sun.intensity = k0.sun + (k1.sun - k0.sun) * t;
    hemi.intensity = k0.ambient + (k1.ambient - k0.ambient) * t;
    hemi.color.copy(zenith).lerp(new THREE.Color("#ffffff"), 0.55);

    const u = house.uniforms;
    u.uContour.value = ease(span(p, 0.12, 0.4));
    u.uCornice.value = ease(span(p, 0.4, 0.58));
    u.uUplight.value = ease(span(p, 0.44, 0.64));
    u.uWindows.value = span(p, 0.6, 0.94);
    spill.intensity = u.uUplight.value * 90;
    steleLight.intensity = 30 + u.uUplight.value * 20;
    house.sync();

    let s = shots.findIndex((x) => x.p > p) - 1;
    if (s < 0) s = p <= 0 ? 0 : shots.length - 2;
    const A = shots[s], B = shots[s + 1], e = ease(span(p, A.p, B.p));
    camera.position.copy(a.fromArray(A.pos)).lerp(b.fromArray(B.pos), e);
    look.copy(a.fromArray(A.look)).lerp(b.fromArray(B.look), e);
    // первый кадр подъезжает к дому, дальше камера чуть следует за курсором
    const far = Math.pow(1 - intro, 3), sway = 1 - span(p, 0.94, 1) * 0.4;
    camera.position.x += far * 9 + drift.x * 2.6 * sway; camera.position.y += far * 5 + Math.max(-0.4, -drift.y * 1.1 * sway); camera.position.z += far * 26;
    word.uniforms.uRise.value = intro;
    camera.fov = A.fov + (B.fov - A.fov) * e;
    camera.lookAt(look);
    camera.updateProjectionMatrix();
  }
  const drift = new THREE.Vector2(), aim = new THREE.Vector2();
  let intro = 0, opened = 0, tick = 0, soaked = false;
  function frame() {
    raf = 0;
    if (dead || !visible || !compiled) return;
    if (opened && intro < 1) intro = Math.min(1, (performance.now() - opened) / 2400);
    const now = performance.now(), dt = Math.min(0.1, (now - tick) / 1000 || 0.016); tick = now;
    if (wetReady && wetness < 1) wetness = Math.min(1, wetness + dt / 1.4);
    if (opened && intro === 1 && !soaked) { soaked = true; void soak(); }
    drift.lerp(aim, 1 - Math.exp(-dt * 3.4));
    const d = target - cur;
    cur = cur < 0 || Math.abs(d) < 0.0004 ? target : cur + d * (1 - Math.exp(-dt * 9));
    apply(cur);
    renderer.render(scene, camera);
    pace();
    if (!ready) { ready = true; opts.onReady(); }
    if (cur !== target || (opened && intro < 1) || (wetReady && wetness < 1) || drift.distanceToSquared(aim) > 1e-5) wake();
    else stamp = 0; // сцена замерла, пауза до следующего кадра не считается медленной
  }
  // Если устройство не успевает за прокруткой, снижаем разрешение сцены
  let stamp = 0, slow = 0, count = 0, bad = 0;
  const floor = Math.min(1, ratio);
  function pace() {
    const now = performance.now(), dt = Math.min(250, now - stamp), first = !stamp;
    stamp = now;
    if (first || now - born < 4000) return;
    slow += dt; count++;
    if (count < 40 && slow < 1200) return; // очень медленные кадры решают раньше
    bad = slow / count > 26 ? bad + 1 : 0;
    if (bad >= 2 && wet?.mesh.visible) { bad = 0; wetOff = true; wet.mesh.visible = false; } // отражение самое дорогое, снимаем первым
    else if (bad >= 2 && ratio > floor) { bad = 0; ratio = Math.max(floor, ratio - 0.25); renderer.setPixelRatio(ratio); resize(); }
    slow = count = 0;
  }
  const wake = () => { if (!raf && !dead) { if (performance.now() - tick > 200) tick = performance.now(); raf = requestAnimationFrame(frame); } };
  function resize() {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    word.fit(w, h); wet?.fit(w * ratio, h * ratio);
    camera.aspect = w / h;
    shots = w / h < 0.95 ? tall : wide;
    wake();
  }
  const io = new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) wake(); });
  io.observe(canvas);
  renderer.shadowMap.needsUpdate = true;
  resize();
  apply(0);
  opts.onStep(0.8);
  const born = performance.now();
  const point = (e: PointerEvent) => { if (e.pointerType !== "mouse") return; aim.set((e.clientX / innerWidth) * 2 - 1, (e.clientY / innerHeight) * 2 - 1); if (visible) wake(); };
  addEventListener("pointermove", point, { passive: true });
  renderer.compile(scene, camera);
  void built(renderer, () => dead).then(() => { compiled = true; wake(); });

  return {
    set(p) { target = p; wake(); },
    open() { opened ||= performance.now(); wake(); },
    resize,
    dispose() {
      dead = true; cancelAnimationFrame(raf); io.disconnect(); removeEventListener("pointermove", point);
      house.dispose(); site.dispose(); word.dispose(); wet?.dispose(); dome.geometry.dispose(); dome.material.dispose(); renderer.dispose();
    },
  };
}
