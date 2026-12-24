"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { media } from "@/content/media";
import { site } from "@/content/site";
import { scrollToY } from "@/lib/scroll";
import { stage } from "@/lib/stage";
import { calm, useProgress } from "@/lib/useProgress";
import type { Evening } from "@/scene/evening";
import { LinkButton } from "./Button";
import { Logo } from "./Logo";

const notes = [
  { from: 0.17, to: 0.39, title: "В сумерках по фасаду проходит свет", text: "Линия обводит группы окон с третьего этажа до самого карниза." },
  { from: 0.43, to: 0.62, title: "Карниз собирает его наверху", text: "Скруглённый карниз с подсветкой идёт по периметру крыши." },
  { from: 0.68, to: 0.94, title: "Потом загораются окна", text: "Лоджии остеклены на всю высоту этажа." },
];

const hours = [17, 18, 19, 20, 21, 22];

export function EveningHero() {
  const track = useRef<HTMLElement>(null), canvas = useRef<HTMLCanvasElement>(null);
  const clock = useRef<HTMLTimeElement>(null), intro = useRef<HTMLDivElement>(null), note = useRef<(HTMLDivElement | null)[]>([]), rail = useRef<HTMLDivElement>(null);
  const scene = useRef<Evening | null>(null), progress = useRef(0);
  const [mode, setMode] = useState<"wait" | "live" | "still">("wait");

  useEffect(() => {
    let gone = false;
    let ro: ResizeObserver | undefined, off = () => {};
    const still = () => { setMode("still"); stage.step(1); };
    import("@/scene/evening").then(async ({ createEvening }) => {
      if (gone || !canvas.current) return;
      try {
        const light = innerWidth < 820 || (navigator.hardwareConcurrency ?? 8) <= 4;
        const s = await createEvening(canvas.current, {
          light, word: getComputedStyle(document.documentElement).getPropertyValue("--color-glow").trim(),
          onStep: stage.step, onReady: () => { setMode("live"); stage.step(1); },
        });
        if (gone || !canvas.current) return s.dispose();
        scene.current = s;
        if (stage.opened) s.open(); else off = stage.on(() => { if (stage.opened) s.open(); });
        s.set(calm() ? 0.97 : progress.current);
        ro = new ResizeObserver(() => s.resize());
        ro.observe(canvas.current);
      } catch { still(); }
    }).catch(still);
    return () => { gone = true; off(); ro?.disconnect(); scene.current?.dispose(); scene.current = null; };
  }, []);

  useProgress(track, (p) => {
    progress.current = p;
    if (calm()) return;
    scene.current?.set(p);
    const min = 17 * 60 + Math.round((p * 300) / 5) * 5;
    if (clock.current) clock.current.textContent = `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;
    if (rail.current) { rail.current.style.setProperty("--p", String(p)); const v = Math.min(1, Math.max(0, (p - 0.1) / 0.06)); rail.current.style.opacity = String(v); rail.current.style.visibility = v ? "visible" : "hidden"; }
    rail.current?.querySelectorAll("button").forEach((b, i) => { b.dataset.on = String(p >= i / 5 - 0.012); });
    if (intro.current) {
      const o = 1 - Math.min(1, Math.max(0, (p - 0.03) / 0.08));
      intro.current.style.opacity = String(o);
      intro.current.style.transform = `translateY(${(1 - o) * -48}px)`;
      intro.current.style.visibility = o === 0 ? "hidden" : "visible";
    }
    notes.forEach((n, i) => {
      const el = note.current[i];
      if (!el) return;
      const o = Math.min(1, Math.max(0, Math.min((p - n.from) / 0.05, (n.to - p) / 0.05)));
      el.style.opacity = String(o);
      el.style.transform = `translateY(${p < (n.from + n.to) / 2 ? (1 - o) * 32 : (1 - o) * -32}px)`;
    });
  });

  return (
    // Композиция A, блок 1. Время суток на прокрутке: https://latentelight.com/, дом из линий света: https://www.vensaone.com/
    <section ref={track} id="top" className="evening" data-mode={mode} data-theme="night">
      <div className="evening-stage">
        {mode === "still" && <Image className="evening-still" src={media.street} alt="Жилой комплекс «Реномэ» в сумерках, вид с улицы" fill sizes="100vw" priority />}
        <canvas ref={canvas} className="evening-canvas" role="img" aria-label="3D-модель дома: при прокрутке наступает вечер и загорается подсветка фасада" />
        <div ref={intro} className="evening-intro">
          <h1 className="evening-title"><span className="sr">Жилой комплекс «Реномэ»</span>{mode === "still" && <Logo full className="evening-logo" />}</h1>
          <p className="evening-place">Жилой комплекс<br />{site.city}, {site.street}</p>
          <div className="actions">
            <LinkButton href="#planirovki">Выбрать планировку</LinkButton>
            <LinkButton look="ghost" href="#karta">Дом на карте</LinkButton>
          </div>
        </div>
        <div className="evening-notes">
          {notes.map((n, i) => (
            <div key={n.title} ref={(el) => { note.current[i] = el; }} className="evening-note"><h2>{n.title}</h2><p>{n.text}</p></div>
          ))}
        </div>
        <div ref={rail} className="rail" role="group" aria-label="Время суток">
          {hours.map((h, i) => <button key={h} data-on={i === 0} onClick={() => { const el = track.current!; scrollToY(el.offsetTop + (i / 5) * (el.offsetHeight - innerHeight)); }}><span className="sr">Показать дом в </span>{h}:00</button>)}
        </div>
        <time ref={clock} className="evening-clock" aria-hidden="true">17:00</time>
      </div>
    </section>
  );
}
