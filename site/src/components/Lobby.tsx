"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { media } from "@/content/media";

const rooms = [
  { img: media.lobby, name: "Лобби", text: "Реечный потолок, стены под дерево, светлый пол под камень.", alt: "Лобби с реечным потолком и стеклянной дверью на улицу" },
  { img: media.mirror, name: "Лифт", text: "Зеркало в полный рост и бронзовые двери лифта.", alt: "Лифтовой холл: бронзовые двери лифта и зеркало", focus: "84% 50%" },
  { img: media.stairs, name: "Лестница", text: "Чёрные металлические перила, вдоль марша горят бра.", alt: "Лестница с бра на стене" },
  { img: media.corridor, name: "Ваш этаж", text: "Дверь квартиры с бронзовой полосой на уровне ручки.", alt: "Коридор с дверью квартиры" },
];

export function Lobby() {
  const [on, setOn] = useState(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  // Открываем, когда курсор задержался, а не просто прошёл мимо
  const enter = (i: number, type: string) => { clearTimeout(timer.current); if (type === "mouse") timer.current = setTimeout(() => setOn(i), 110); };
  return (
    <section id="lobbi" className="lobby" data-theme="night">
      {/* Дорога домой, блок 4. Полноэкранный кадр между светлой и тёмной частью: https://tyshahello.win/ */}
      <div className="lobby-door">
        <Image src={media.entrance} alt="Входной портал из тёмных рам, внутри рейка с тёплой подсветкой" fill sizes="100vw" quality={82} placeholder="blur" />
        <div><h2>От двери подъезда до двери квартиры</h2><p>Портал входа собран из тёмных рам, внутри рейка с тёплой подсветкой.</p></div>
      </div>
      {/* Блок 5. Все помещения видны сразу, выбранное раскрывается: https://koesia.it/ */}
      <ul className="rooms" onPointerLeave={() => clearTimeout(timer.current)}>
        {rooms.map((r, i) => (
          <li key={r.name} data-on={i === on} onPointerEnter={(e) => enter(i, e.pointerType)}>
            <Image src={r.img} alt={r.alt} fill sizes="(max-width: 820px) 80vw, 55vw" quality={82} placeholder="blur" style={"focus" in r ? { objectPosition: r.focus } : undefined} />
            <button aria-expanded={i === on} onClick={() => setOn(i)}><b>{r.name}</b><span className="room-text">{r.text}</span></button>
          </li>
        ))}
      </ul>
    </section>
  );
}
