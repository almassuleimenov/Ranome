"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { media } from "@/content/media";
import { stage } from "@/lib/stage";
import { calm } from "@/lib/useProgress";
import { Logo } from "./Logo";

const ease = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const hole = (x: number, y: number, w: number, h: number, r: number) =>
  `M${x + r} ${y}H${x + w - r}A${r} ${r} 0 0 1 ${x + w} ${y + r}V${y + h - r}A${r} ${r} 0 0 1 ${x + w - r} ${y + h}H${x + r}A${r} ${r} 0 0 1 ${x} ${y + h - r}V${y + r}A${r} ${r} 0 0 1 ${x + r} ${y}Z`;

/** Заставка. Контур окна дорисовывается по мере сборки сцены, потом окно раскрывается на весь экран. */
export function Intro() {
  const root = useRef<HTMLDivElement>(null), frame = useRef<HTMLDivElement>(null), line = useRef<SVGRectElement>(null);
  const wall = useRef<SVGPathElement>(null), edge = useRef<SVGPathElement>(null);
  const [state, setState] = useState<"wait" | "open" | "gone">("wait");

  useEffect(() => {
    let raf = 0, started = false;
    const timers: ReturnType<typeof setTimeout>[] = [];
    const born = performance.now(), seen = sessionStorage.getItem("renome-intro") === "1";
    const finish = () => { setState("gone"); stage.open(); };
    if (document.documentElement.dataset.intro === "off" || scrollY > 200) { finish(); return; }

    const open = () => {
      if (started) return;
      started = true;
      sessionStorage.setItem("renome-intro", "1");
      if (calm() || !frame.current) return finish();
      setState("open");
      stage.open();
      const b = frame.current.getBoundingClientRect(), W = innerWidth, H = innerHeight, t0 = performance.now(), R = 26;
      const draw = () => {
        const t = performance.now() - t0, up = ease(Math.min(1, t / 750)), out = ease(Math.min(1, Math.max(0, (t - 620) / 1150)));
        const x = mix(b.left, -4, out), y = mix(b.top, -4, out), w = mix(b.width, W + 8, out), h = mix(b.height, H + 8, out), r = mix(R, 0, out);
        const hh = Math.max(2 * r + 0.1, h * up), yy = y + h - hh;
        wall.current?.setAttribute("d", `M0 0H${W}V${H}H0Z${up > 0.02 ? hole(x, yy, w, hh, r) : ""}`);
        edge.current?.setAttribute("d", hole(x, y, w, h, r));
        if (t < 1780) raf = requestAnimationFrame(draw); else setState("gone");
      };
      draw();
    };
    const check = () => {
      line.current?.style.setProperty("stroke-dashoffset", String(1 - stage.value));
      if (stage.value >= 1) timers.push(setTimeout(open, Math.max(seen ? 250 : 520, (seen ? 500 : 1500) - (performance.now() - born))));
    };
    check();
    const off = stage.on(check);
    timers.push(setTimeout(open, 9000));
    return () => { off(); timers.forEach(clearTimeout); cancelAnimationFrame(raf); };
  }, []);

  if (state === "gone") return null;
  return (
    // Композиция A, заставка. Взгляд сквозь форму, которая раскрывается: https://ankrahebergement.ca/
    <div ref={root} className="intro" data-state={state} aria-hidden="true">
      <svg className="intro-wall" width="100%" height="100%"><path ref={wall} fillRule="evenodd" /><path ref={edge} className="intro-edge" /></svg>
      {/* Прогрев: видеокарта заранее готовит эффекты сайта, пока на экране заставка */}
      <div className="warm"><i className="warm-clip" /><i className="warm-glow" /><i className="warm-fade" /><b>Реномэ</b><svg width="60" height="60"><rect width="56" height="56" rx="14" pathLength={1} /></svg><span className="warm-pic"><Image src={media.cornice} alt="" fill sizes="200px" loading="eager" /></span></div>
      <div ref={frame} className="intro-frame">
        <svg width="100%" height="100%"><rect ref={line} width="100%" height="100%" rx="26" pathLength={1} /></svg>
        <Logo full className="intro-logo" />
      </div>
    </div>
  );
}
