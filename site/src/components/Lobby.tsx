"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import { media } from "@/content/media";
import { scrollToY } from "@/lib/scroll";
import { calm, useProgress } from "@/lib/useProgress";
import { useSeen } from "@/lib/useSeen";

const steps = [
  { img: media.entrance, name: "Вход", text: "Портал из тёмных рам, внутри рейка с тёплой подсветкой.", alt: "Входной портал с подсветкой" },
  { img: media.lobby, name: "Лобби", text: "Реечный потолок, стены под дерево, светлый пол под камень.", alt: "Лобби с реечным потолком" },
  { img: media.mirror, name: "Лифт", text: "Зеркало в полный рост и бронзовые двери лифта.", alt: "Лифтовой холл с зеркалом" },
  { img: media.stairs, name: "Лестница", text: "Чёрные металлические перила, вдоль марша горят бра.", alt: "Лестница с бра на стене" },
  { img: media.corridor, name: "Ваш этаж", text: "Дверь квартиры с бронзовой полосой на уровне ручки.", alt: "Коридор с дверью квартиры" },
];

export function Lobby() {
  const ref = useRef<HTMLElement>(null), frames = useRef<(HTMLElement | null)[]>([]);
  const [active, setActive] = useState(0);
  const near = useSeen(ref, "250% 0px"); // кадры грузим заранее, за два с половиной экрана
  const ready = useRef<boolean[]>([]), last = useRef(0);
  const draw = (p: number) => {
    last.current = p;
    if (calm()) return;
    const x = p * (steps.length - 1);
    frames.current.forEach((f, i) => {
      if (!f) return;
      // Кадр без картинки не открываем, на экране остаётся предыдущий
      const open = i === 0 ? 1 : ready.current[i] ? Math.min(1, Math.max(0, (x - i + 1 - 0.3) / 0.6)) : 0;
      const next = ready.current[i + 1] ? Math.min(1, Math.max(0, (x - i - 0.3) / 0.6)) : 0;
      f.style.clipPath = `inset(${(1 - open) * 100}% 0 ${open < 1 ? -60 : 0}px 0 round ${(1 - open) * 40}px)`;
      f.style.visibility = open === 0 || next === 1 ? "hidden" : "visible";
      (f.firstElementChild as HTMLElement).style.transform = `scale(${1.14 - open * 0.14 + next * 0.05}) translateY(${next * -6}%)`;
    });
    setActive(Math.min(steps.length - 1, Math.round(x)));
  };
  useProgress(ref, draw);
  const loaded = (i: number) => { if (!ready.current[i]) { ready.current[i] = true; draw(last.current); } };
  const go = (i: number) => { const el = ref.current!; scrollToY(el.offsetTop + (i / (steps.length - 1)) * (el.offsetHeight - innerHeight)); };
  return (
    // Композиция A, блок 6. Кадры сменяются со скроллом: https://tyshahello.win/
    <section ref={ref} id="lobbi" className="lobby" data-theme="night" style={{ "--n": steps.length } as React.CSSProperties}>
      <div className="lobby-stage">
        <div className="lobby-frames">
          {steps.map((s, i) => (
            <figure key={s.name} ref={(n) => { frames.current[i] = n; }} style={i ? { clipPath: "inset(100% 0 0 0)" } : undefined}>
              <div><Image src={s.img} alt={s.alt} fill sizes="(max-width: 820px) 100vw, 58vw" quality={82} loading={near ? "eager" : "lazy"} onLoad={() => loaded(i)} ref={(n) => { if (n?.complete && n.naturalWidth) ready.current[i] = true; }} /></div>
            </figure>
          ))}
        </div>
        <div className="lobby-text">
          <h2>От двери подъезда до двери квартиры</h2>
          <div className="lobby-now" key={active}><h3><span>{steps[active].name}</span></h3><p>{steps[active].text}</p></div>
          <ol className="lobby-list">
            {steps.map((s, i) => <li key={s.name}><button data-on={i <= active} aria-current={i === active ? "step" : undefined} onClick={() => go(i)}><i className="lamp" aria-hidden="true" />{s.name}</button><p className="lobby-still">{s.text}</p></li>)}
          </ol>
        </div>
      </div>
    </section>
  );
}
