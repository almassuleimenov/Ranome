"use client";
import Image from "next/image";
import { useRef } from "react";
import { media } from "@/content/media";
import { calm, useProgress } from "@/lib/useProgress";
import { LinkButton } from "./Button";
import { Logo } from "./Logo";

/** Обложка. Название стоит в небе между двумя слоями одного рендера: сам кадр и вырезанный из него дом. */
export function Arrival() {
  const ref = useRef<HTMLElement>(null), word = useRef<HTMLDivElement>(null);
  useProgress(ref, (p) => { if (word.current && !calm()) word.current.style.transform = `translate3d(${p * 9}%, 0, 0)`; }, "leave");
  return (
    // Дорога домой, блок 1. Рендер во весь экран, имя поверх: https://koesia.it/
    <section ref={ref} id="top" className="arrival" data-theme="paper">
      <div className="arrival-pic">
        <Image src={media.street} alt="Жилой комплекс «Реномэ» с улицы: въезд со шлагбаумом, стела с названием и дом с подсветкой фасада" fill sizes="(max-width: 820px) 160vw, 100vw" quality={82} preload placeholder="blur" />
        <div ref={word} className="arrival-word" aria-hidden="true"><Logo /></div>
        <Image src={media.streetHouse} alt="" fill sizes="(max-width: 820px) 160vw, 100vw" quality={82} preload />
      </div>
      <div className="arrival-text">
        <h1><span className="sr">Реномэ. </span>Жилой комплекс на улице Голосова в{"\u00a0"}Тольятти</h1>
        <div className="actions">
          <LinkButton look="ink" href="#planirovki">Выбрать планировку</LinkButton>
          <LinkButton look="ghost" href="#karta">Дом на карте</LinkButton>
        </div>
      </div>
    </section>
  );
}
