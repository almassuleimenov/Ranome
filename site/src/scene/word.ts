import * as THREE from "three";
import { letters } from "@/content/logo";

const K = 5, GAP = 24, TOP = 435, HIGH = 111, LEFT = 308, WIDE = 574;

/** Имя дома во всю ширину экрана. Рисуется между небом и домом, поэтому крыша перекрывает буквы. */
export function createWord(color: string) {
  const boxes = letters.map((d) => {
    const n = d.match(/-?\d+(?:\.\d+)?/g)!.map(Number), xs = n.filter((_, i) => i % 2 === 0);
    return [Math.min(...xs) - 1, Math.max(...xs) + 1] as const;
  });
  const sheet = boxes.reduce((s, [a, b]) => s + b - a + GAP, 0);
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(sheet * K); canvas.height = HIGH * K;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  const pos: number[] = [], uv: number[] = [], order: number[] = [], idx: number[] = [];
  let at = GAP / 2;
  letters.forEach((d, i) => {
    const [a, b] = boxes[i];
    ctx.setTransform(K, 0, 0, K, (at - a) * K, -TOP * K);
    ctx.fill(new Path2D(d), "evenodd");
    const u0 = at / sheet, u1 = (at + b - a) / sheet, x0 = (a - LEFT) / WIDE, x1 = (b - LEFT) / WIDE, k = pos.length / 3;
    pos.push(x0, 0, 0, x1, 0, 0, x1, 1, 0, x0, 1, 0);
    uv.push(u0, 0, u1, 0, u1, 1, u0, 1);
    order.push(i, i, i, i);
    idx.push(k, k + 1, k + 2, k, k + 2, k + 3);
    at += b - a + GAP;
  });
  const map = new THREE.CanvasTexture(canvas);
  map.anisotropy = 4; map.minFilter = THREE.LinearMipmapLinearFilter;
  const geo = new THREE.BufferGeometry();
  geo.setAttribute("position", new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute("uv", new THREE.Float32BufferAttribute(uv, 2));
  geo.setAttribute("aI", new THREE.Float32BufferAttribute(order, 1));
  geo.setIndex(idx);
  const u = { uMap: { value: map }, uBox: { value: new THREE.Vector4(-1, 0, 2, 0.4) }, uRise: { value: 0 }, uSink: { value: 0 }, uColor: { value: new THREE.Color(color) } };
  const mat = new THREE.ShaderMaterial({
    uniforms: u, depthTest: false, depthWrite: false, side: THREE.DoubleSide,
    // Остаёмся в очереди непрозрачных объектов: дом рисуется следом и закрывает буквы
    transparent: false, blending: THREE.CustomBlending, blendSrc: THREE.SrcAlphaFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    vertexShader: /* glsl */ `
      uniform vec4 uBox; uniform float uRise, uSink; attribute float aI; varying vec2 vUv; varying float vA;
      void main() {
        vUv = uv;
        float r = clamp(uRise * 1.9 - aI * 0.18, 0.0, 1.0); r = 1.0 - pow(1.0 - r, 4.0);
        float s = clamp(uSink * 1.35 - aI * 0.07, 0.0, 1.0); s = s * s;
        vA = r * (1.0 - smoothstep(0.55, 1.0, s));
        gl_Position = vec4(uBox.x + position.x * uBox.z, uBox.y + position.y * uBox.w - ((1.0 - r) * 1.1 + s * 1.9) * uBox.w, 0.0, 1.0);
      }`,
    fragmentShader: /* glsl */ `
      uniform sampler2D uMap; uniform vec3 uColor; varying vec2 vUv; varying float vA;
      void main() { gl_FragColor = vec4(uColor, texture2D(uMap, vUv).a * vA); 
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.frustumCulled = false; mesh.renderOrder = -1;
  return {
    mesh, uniforms: u,
    /** Место слова на экране. Размеры в CSS-пикселях. */
    fit(w: number, h: number) {
      const g = Math.min(56, Math.max(20, w * 0.034)), ww = Math.min(w - 2 * g, h * 1.62), hh = (ww * HIGH) / WIDE, top = w > 820 ? 88 : 84;
      u.uBox.value.set((g / w) * 2 - 1, 1 - ((top + hh) / h) * 2, (ww / w) * 2, (hh / h) * 2);
    },
    dispose() { map.dispose(); geo.dispose(); mat.dispose(); },
  };
}
