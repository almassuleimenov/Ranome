"use client";
import { useEffect, useRef, useState } from "react";
import { developerMark, developerText } from "@/content/developer";
import { site } from "@/content/site";
import { calm } from "@/lib/useProgress";
import { Logo } from "./Logo";

const ROWS = 3;
const lit = (i: number) => { const s = Math.sin(i * 91.7 + 4.1) * 43758.5453; return s - Math.floor(s) < 0.24; };

/** Верхние этажи дома: окна зажигаются под курсором и гаснут сами. */
function Windows() {
  const ref = useRef<HTMLDivElement>(null);
  const [cols, setCols] = useState(24);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => setCols(Math.max(8, Math.round(el.clientWidth / (innerWidth > 820 ? 58 : 42))));
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    const off = new Map<Element, ReturnType<typeof setTimeout>>();
    const flash = (c: HTMLElement, ms: number) => {
      c.dataset.on = "true"; clearTimeout(off.get(c));
      off.set(c, setTimeout(() => { c.dataset.on = c.dataset.home ?? "false"; }, ms));
    };
    const move = (e: PointerEvent) => {
      for (const c of el.children as unknown as HTMLElement[]) {
        const r = c.getBoundingClientRect(), d = Math.hypot(r.left + r.width / 2 - e.clientX, r.top + r.height / 2 - e.clientY);
        if (d < 92) flash(c, 900 + d * 9);
      }
    };
    el.addEventListener("pointermove", move);
    let timer: ReturnType<typeof setInterval> | undefined;
    const io = new IntersectionObserver(([e]) => {
      clearInterval(timer);
      if (e.isIntersecting && !calm()) timer = setInterval(() => { const c = el.children[Math.floor(Math.random() * el.children.length)] as HTMLElement | undefined; if (c) { c.dataset.home = String(c.dataset.home !== "true"); c.dataset.on = c.dataset.home; } }, 700);
    });
    io.observe(el);
    return () => { ro.disconnect(); io.disconnect(); clearInterval(timer); off.forEach(clearTimeout); el.removeEventListener("pointermove", move); };
  }, []);
  return (
    <div className="floors" aria-hidden="true">
      <div ref={ref} className="floors-grid" style={{ "--cols": cols } as React.CSSProperties}>
        {Array.from({ length: cols * ROWS }, (_, i) => <i key={i} data-home={lit(i)} data-on={lit(i)} />)}
      </div>
    </div>
  );
}

export function Footer() {
  return (
    // Композиция A, блок 10. Логотип застройщика и правовая строка: https://classica-beta.vercel.app/
    <footer className="footer" data-theme="night">
      <div className="footer-row">
        <div className="footer-logos">
          <Logo full className="footer-logo" />
          <a className="footer-dev" href={site.developerSite} target="_blank" rel="noreferrer" aria-label="Единение, строительно-девелоперская компания">
            <svg viewBox="0 0 318 58" aria-hidden="true"><g fill="currentColor">{developerText.map((d, i) => <path key={i} d={d} />)}</g><g className="footer-mark">{developerMark.map((d, i) => <path key={i} d={d} />)}</g></svg>
          </a>
        </div>
        <p>Застройщик {site.developer}. Проектная декларация на сайте <a href="https://наш.дом.рф" target="_blank" rel="noreferrer">наш.дом.рф</a>.</p>
        <p>Изображения и 3D-модель показывают замысел проекта. Информация на сайте ознакомительная и не является публичной офертой.</p>
        <p><a href={site.privacy} target="_blank" rel="noreferrer">Политика обработки персональных данных</a></p>
      </div>
      <Windows />
    </footer>
  );
}
