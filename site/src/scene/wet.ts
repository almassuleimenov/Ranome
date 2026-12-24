import * as THREE from "three";
import { Reflector } from "three/addons/objects/Reflector.js";

/**
 * Мокрый асфальт: зеркальный проход в четверть разрешения, размытый по вертикали и смешанный с шумом.
 * Облака и листву в зеркало не рисуем: под размытием их не видно, а встроенной видеокарте они стоят половины кадров.
 */
export function createWet(hide: THREE.Object3D[]) {
  const geo = new THREE.PlaneGeometry(260, 190);
  const mirror = new Reflector(geo, {
    textureWidth: 512, textureHeight: 512, clipBias: 0.02, multisample: 0,
    shader: {
      name: "Wet",
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null }, uWet: { value: 0.5 } },
      vertexShader: /* glsl */ `
        uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 vP;
        void main() { vUv = textureMatrix * vec4(position, 1.0); vec4 w = modelMatrix * vec4(position, 1.0); vP = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }`,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse; uniform float uWet; varying vec4 vUv; varying vec3 vP;
        float h(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
        float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(h(i), h(i + vec2(1, 0)), f.x), mix(h(i + vec2(0, 1)), h(i + vec2(1, 1)), f.x), f.y); }
        void main() {
          vec2 uv = vUv.xy / vUv.w;
          float rough = n(vP.xz * vec2(1.6, 0.5)), fine = n(vP.xz * 7.0);
          uv.x += (rough - 0.5) * 0.012 + (fine - 0.5) * 0.007;
          vec3 c = vec3(0.0); float sum = 0.0;
          for (int i = 0; i < 5; i++) {
            float t = float(i) / 4.0, w = 1.0 - t * 0.75;
            c += texture2D(tDiffuse, uv + vec2((fine - 0.5) * 0.004 * t, (t - 0.25) * 0.11 * (0.5 + rough))).rgb * w; sum += w;
          }
          c /= sum;
          vec3 v = normalize(cameraPosition - vP);
          float fres = 0.16 + 0.84 * pow(1.0 - clamp(v.y, 0.0, 1.0), 4.0);
          float puddle = 0.25 + 0.75 * smoothstep(0.38, 0.72, n(vP.xz * vec2(0.13, 0.22) + 4.0));
          float far = 1.0 - smoothstep(60.0, 130.0, length(vP.xz));
          gl_FragColor = vec4(c * fres * puddle * far * uWet, 1.0);
          #include <colorspace_fragment>
        }`,
    },
  });
  mirror.rotation.x = -Math.PI / 2; mirror.position.set(0, 0.03, 40);
  const mat = mirror.material as THREE.ShaderMaterial;
  mat.transparent = true; mat.blending = THREE.AdditiveBlending; mat.depthWrite = false;
  const pass = mirror.onBeforeRender;
  mirror.onBeforeRender = (...a) => { hide.forEach((o) => { o.visible = false; }); pass.apply(mirror, a); hide.forEach((o) => { o.visible = true; }); };
  return {
    mesh: mirror, target: mirror.getRenderTarget(), wet: mat.uniforms.uWet as { value: number },
    fit(w: number, h: number) { mirror.getRenderTarget().setSize(Math.max(64, Math.round(w * 0.28)), Math.max(64, Math.round(h * 0.28))); },
    dispose() { mirror.dispose(); geo.dispose(); },
  };
}
