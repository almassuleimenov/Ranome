"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { media } from "@/content/media";
import { calm, useProgress } from "@/lib/useProgress";

const facts = [
  ["Углы", "Скруглены по всей высоте дома"],
  ["Рамы", "Графитовые, в лоджиях от пола до потолка"],
  ["Кондиционеры", "Спрятаны в корзины в цвет рам"],
] as const;
const ease = (x: number) => x * x * (3 - 2 * x);

export function Facade() {
  const ref = useRef<HTMLElement>(null), pic = useRef<HTMLDivElement>(null), edge = useRef<HTMLDivElement>(null), text = useRef<HTMLDListElement>(null);
  const [ready, setReady] = useState(false);
  useProgress(ref, (p) => {
    if (calm() || !pic.current || !edge.current || !text.current) return;
    const k = 1 - ease(Math.min(1, p / 0.62)), W = innerWidth, H = pic.current.offsetHeight;
    const w = Math.min(W * 0.62, H * 0.46), h = Math.min(H * 0.7, w * 1.45), x = ((W - w) / 2) * k, y = ((H - h) / 2) * k, r = 34 * k;
    pic.current.style.clipPath = `inset(${y}px ${x}px round ${r}px)`;
    (pic.current.firstElementChild as HTMLElement).style.transform = `scale(${1.04 + k * 0.16})`;
    Object.assign(edge.current.style, { inset: `${y - 9}px ${x - 9}px`, borderRadius: `${r + 9}px`, opacity: String(Math.min(1, k * 5)) });
    const t = Math.min(1, Math.max(0, (p - 0.64) / 0.16));
    pic.current.style.setProperty("--dim", String(t));
    text.current.style.opacity = String(t); text.current.style.transform = `translateY(${(1 - t) * 40}px)`;
  });
  return (
    // Композиция A, блок 4. Окно раскрывается на весь экран: https://ankrahebergement.ca/
    <section ref={ref} className="facade" data-theme="paper" aria-label="Фасад">
      <div className="facade-stage">
        <div ref={edge} className="facade-edge" aria-hidden="true" />
        <div ref={pic} className="facade-pic" data-ready={ready}><Image src={media.corner} alt="Угол дома в сумерках: световая линия обводит окна и карниз" fill sizes="100vw" quality={82} loading="eager" fetchPriority="low" ref={(n) => { if (n?.complete && n.naturalWidth) setReady(true); }} onLoad={() => setReady(true)} />
          <dl ref={text} className="facade-facts">{facts.map(([a, b]) => <div key={a}><dt>{a}</dt><dd>{b}</dd></div>)}</dl>
        </div>
      </div>
    </section>
  );
}
