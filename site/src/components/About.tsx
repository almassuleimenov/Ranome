"use client";
import Image, { type StaticImageData } from "next/image";
import { useRef } from "react";
import { media } from "@/content/media";
import { calm, useProgress } from "@/lib/useProgress";
import { Shot } from "./Shot";

const phrase: (string | StaticImageData)[] = [
  ..."Светлая штукатурка,".split(" "), media.cornice, ..."графитовые рамы".split(" "), media.portal,
  "и\u00a0линия", "света,", "которая", "с\u00a0темнотой", "обводит", "фасад",
];

export function About() {
  const ref = useRef<HTMLElement>(null), el = useRef<(HTMLElement | null)[]>([]);
  useProgress(ref, (p) => {
    if (calm()) return;
    const x = Math.min(1, p * 1.18) * (phrase.length + 2);
    el.current.forEach((n, i) => n?.style.setProperty("--k", String(Math.min(1, Math.max(0, (x - i) / 2)))));
  });
  return (
    <>
      {/* Композиция A, блок 2. Одна мысль на экран: https://dwell.au/. Свет идёт по словам так же, как по фасаду */}
      <section ref={ref} id="dom" className="phrase" data-theme="paper">
        <h2>
          {phrase.map((w, i) => typeof w === "string"
            ? <span key={i} ref={(n) => { el.current[i] = n; }} className="phrase-word">{w} </span>
            : <span key={i} ref={(n) => { el.current[i] = n; }} className="phrase-window" aria-hidden="true"><Image src={w} alt="" fill sizes="200px" /></span>)}
        </h2>
      </section>
      {/* Композиция A, блок 3. Кадры разной величины: https://casa-tori.com/ */}
      <section className="details" data-theme="paper" aria-label="Детали фасада">
        <Shot className="details-a" src={media.cornice} alt="Угол дома: карниз со световой линией и окна с корзинами для кондиционеров" caption="Скруглённый карниз, под ним световая линия" sizes="(max-width: 820px) 80vw, 36vw" drift={8} />
        <Shot className="details-b" src={media.courtyard} alt="Фасад со стороны двора" caption="Фасад со стороны двора" sizes="(max-width: 820px) 92vw, 50vw" drift={-7} />
        <Shot className="details-c" src={media.side} alt="Торцевой фасад с подсветкой" caption="Торец с лентой остекления" sizes="(max-width: 820px) 92vw, 50vw" drift={-7} />
        <Shot className="details-d" src={media.portal} alt="Входной портал и клумба перед ним" caption="Портал входа" sizes="(max-width: 820px) 80vw, 32vw" drift={8} />
      </section>
    </>
  );
}
