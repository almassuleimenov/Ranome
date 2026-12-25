"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { media } from "@/content/media";
import { windows } from "@/content/windows";
import { choice, useChoice } from "@/lib/choice";
import { calm } from "@/lib/useProgress";
import { LinkButton } from "./Button";

const floors = [10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => {
  const row = windows.filter((w) => w[0] === n), [, , y, , h] = row[0];
  return { n, y: y + h / 2 };
});
const total = floors.length;
const random = (i: number) => { const s = Math.sin(i * 127.1 + 4.7) * 43758.5453; return s - Math.floor(s); };
/** Окна, где уже кто-то дома: они горят сами, чтобы дом не стоял тёмным. */
const home = windows.map((_, i) => random(i) < 0.3);

/** Ближайшее окно к точке кадра. Вне дома окна нет. */
function windowAt(x: number, y: number) {
  if (x < 0.23 || x > 0.84 || y < 0.15 || y > 0.88) return -1;
  let best = -1, far = Infinity;
  windows.forEach(([, wx, wy, ww, wh], i) => {
    const dx = Math.max(wx - x, 0, x - wx - ww), dy = Math.max(wy - y, 0, y - wy - wh), d = dx * dx + dy * dy;
    if (d < far) { far = d; best = i; }
  });
  return best;
}

/** Фасад, на котором зажигают свет. Холст рисует только горящие окна поверх рендера и молчит, когда ничего не меняется. */
function createLights(canvas: HTMLCanvasElement, picture: HTMLImageElement, still: boolean) {
  const g = canvas.getContext("2d")!;
  const level = windows.map(() => 0), touched = windows.map(() => -1e9), due = windows.map(() => Infinity);
  let picked: number | null = null, raf = 0, last = 0;

  const glow = document.createElement("canvas");
  glow.width = glow.height = 128;
  const q = glow.getContext("2d")!, r = q.createRadialGradient(64, 64, 0, 64, 64, 64), warm = getComputedStyle(canvas).color;
  r.addColorStop(0, warm); r.addColorStop(1, "transparent");
  q.fillStyle = r; q.fillRect(0, 0, 128, 128);

  function draw(t: number) {
    raf = 0;
    const dt = Math.min(50, t - last || 16); last = t;
    const W = canvas.width, H = canvas.height, sw = picture.naturalWidth, sh = picture.naturalHeight;
    let busy = false;
    g.clearRect(0, 0, W, H);
    windows.forEach(([floor, x, y, w, h], i) => {
      const rest = t < due[i] ? 0 : picked === null ? (home[i] ? 0.9 : 0) : floor === picked ? 1 : home[i] ? 0.3 : 0;
      const goal = t - touched[i] < 620 ? 1 : rest;
      if (t < due[i] && due[i] < Infinity || t - touched[i] < 620) busy = true;
      const step = still ? 1 : 1 - Math.exp(-dt / (goal > level[i] ? 70 : 420));
      level[i] += (goal - level[i]) * step;
      if (Math.abs(goal - level[i]) > 0.004) busy = true; else level[i] = goal;
      if (level[i] < 0.01) return;
      const p = 0.002;
      g.globalCompositeOperation = "lighter"; g.globalAlpha = level[i] * 0.2;
      const gw = (w + 0.05) * W, gh = (h + 0.06) * H;
      g.drawImage(glow, (x + w / 2) * W - gw / 2, (y + h / 2) * H - gh / 2, gw, gh);
      g.globalCompositeOperation = "source-over"; g.globalAlpha = level[i];
      g.drawImage(picture, (x - p) * sw, (y - p) * sh, (w + 2 * p) * sw, (h + 2 * p) * sh, (x - p) * W, (y - p) * H, (w + 2 * p) * W, (h + 2 * p) * H);
    });
    if (busy) ask();
  }
  const ask = () => { raf ||= requestAnimationFrame(draw); };
  return {
    size() {
      const b = canvas.getBoundingClientRect(), k = Math.min(devicePixelRatio, 2);
      canvas.width = Math.min(2050, Math.round(b.width * k)); canvas.height = Math.round(canvas.width * b.height / b.width);
      ask();
    },
    /** Дом просыпается: окна загораются одно за другим. */
    wake() { const t = performance.now(); due.forEach((d, i) => { if (d === Infinity) due[i] = still ? 0 : t + 250 + random(i + 50) * 2200; }); ask(); },
    touch(i: number) { touched[i] = performance.now(); ask(); },
    /** Свет расходится по этажу от выбранного окна. */
    pick(floor: number | null, from: number) {
      picked = floor;
      const t = performance.now(), x0 = from < 0 ? 0.2 : windows[from][1];
      windows.forEach(([f, x], i) => { due[i] = f === floor && !still ? t + Math.abs(x - x0) * 900 : 0; });
      ask();
    },
    stop() { cancelAnimationFrame(raf); },
  };
}

export function House() {
  const { floor } = useChoice();
  const [over, setOver] = useState<number | null>(null);
  const canvas = useRef<HTMLCanvasElement>(null), frame = useRef<HTMLDivElement>(null);
  const lights = useRef<ReturnType<typeof createLights>>(null), at = useRef(-1), from = useRef(-1);

  useEffect(() => {
    const box = frame.current, c = canvas.current;
    if (!box || !c) return;
    let gone = false, clean = () => {};
    // Слой света скачиваем, когда до блока остаётся экран
    const near = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      near.disconnect();
      const picture = new window.Image();
      picture.src = media.lit.src;
      picture.decode().then(() => {
        if (gone) return;
        const l = lights.current = createLights(c, picture, calm());
        const size = new ResizeObserver(() => l.size()), seen = new IntersectionObserver(([s]) => { if (s.isIntersecting) { seen.disconnect(); l.wake(); } }, { threshold: 0.35 });
        size.observe(box); seen.observe(box);
        if (choice.get().floor !== null) l.pick(choice.get().floor, -1);
        clean = () => { size.disconnect(); seen.disconnect(); l.stop(); lights.current = null; };
      }).catch(() => {}); // без слоя света остаётся рендер и выбор этажа
    }, { rootMargin: "100% 0px" });
    near.observe(box);
    return () => { gone = true; near.disconnect(); clean(); };
  }, []);
  useEffect(() => { lights.current?.pick(floor, from.current); from.current = -1; }, [floor]);

  const find = (e: React.PointerEvent | React.MouseEvent) => {
    const b = frame.current!.getBoundingClientRect();
    return windowAt((e.clientX - b.left) / b.width, (e.clientY - b.top) / b.height);
  };
  const move = (e: React.PointerEvent) => {
    const i = find(e);
    if (i >= 0) lights.current?.touch(i);
    if (i !== at.current) { at.current = i; setOver(i < 0 ? null : windows[i][0]); }
  };
  const leave = () => { at.current = -1; setOver(null); };
  const press = (e: React.MouseEvent) => {
    const i = find(e);
    if (i < 0) return;
    from.current = i;
    lights.current?.touch(i);
    choice.set({ floor: windows[i][0] });
  };
  const hoverFloor = (n: number | null) => { setOver(n); if (n) windows.forEach((w, i) => { if (w[0] === n) lights.current?.touch(i); }); };
  const shown = over ?? floor;

  return (
    // Дорога домой, блок 2. Фасад сам служит выбором: свет в окнах, как в подвале сайта. Выбор помещения кадром: https://koesia.it/
    <section id="dom" className="house" data-theme="night">
      <div className="house-text">
        <h2>Зажгите своё окно</h2>
        <p>Проведите по дому, и в окнах загорится свет. Нажмите на своё, и этаж попадёт в заявку.</p>
      </div>
      <div ref={frame} className="house-frame" data-aim={over !== null}>
        <div className="house-pic"><Image src={media.dusk} alt="Фасад дома в сумерках: световая линия обводит окна и карниз" fill sizes="(max-width: 820px) 660px, 72vw" quality={82} placeholder="blur" /></div>
        <canvas ref={canvas} aria-hidden="true" onPointerMove={move} onPointerLeave={leave} onPointerCancel={leave} onClick={press} />
        <div className="house-floors" role="group" aria-label="Этаж">
          {floors.map((f) => (
            <button key={f.n} style={{ top: `${f.y * 100}%` }} aria-label={`${f.n} этаж`} aria-pressed={floor === f.n} data-over={over === f.n}
              onPointerEnter={(e) => { if (e.pointerType === "mouse") hoverFloor(f.n); }} onPointerLeave={() => setOver(null)}
              onClick={() => choice.set({ floor: floor === f.n ? null : f.n })}>{f.n}</button>
          ))}
        </div>
      </div>
      <div className="house-pick">
        <p aria-live="polite"><b>{shown ?? total}</b><span>{shown ? "этаж" : "этажей, выберите\u00a0свой"}</span></p>
        {floor ? <LinkButton href="#forma">Узнать про {floor} этаж</LinkButton> : <LinkButton look="ghost" href="#planirovki">Выбрать планировку</LinkButton>}
      </div>
    </section>
  );
}
