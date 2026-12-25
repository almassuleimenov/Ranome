"use client";
import Image from "next/image";
import { useState } from "react";
import { plans, type Plan } from "@/content/media";
import { choice } from "@/lib/choice";
import { LinkButton } from "./Button";

const filters = [[0, "Все"], [1, "1 комната"], [2, "2 комнаты"], [3, "3 комнаты"]] as const;
const views = [["plan", "План"], ["interior", "Интерьер"]] as const;

export function Plans() {
  const [rooms, setRooms] = useState(0);
  const [plan, setPlan] = useState<Plan>(plans[0]);
  const [view, setView] = useState<"plan" | "interior">("plan");
  const list = plans.filter((p) => !rooms || p.rooms === rooms);
  const pick = (r: number) => {
    setRooms(r);
    const next = plans.filter((p) => !r || p.rooms === r);
    if (!next.includes(plan)) setPlan(next[0]);
  };
  return (
    // Композиция A, блок 7. Список, лист с планом, описание: https://classica-beta.vercel.app/
    <section id="planirovki" className="plans" data-theme="paper">
      <h2>Планировки</h2>
      <div className="plans-bar">
        <div className="switch" role="group" aria-label="Число комнат">
          {filters.map(([v, label]) => <button key={v} aria-pressed={rooms === v} onClick={() => pick(v)}>{label}</button>)}
        </div>
        <div className="switch" role="group" aria-label="Что показать">
          {views.map(([v, label]) => <button key={v} aria-pressed={view === v} onClick={() => setView(v)}>{label}</button>)}
        </div>
      </div>
      <div className="plans-body">
        <ul className="plans-list">
          {list.map((p) => (
            <li key={p.id}>
              <button aria-label={`${p.code}, ${p.title.toLowerCase()}`} aria-pressed={p.id === plan.id} onClick={() => setPlan(p)}>
                <b>{p.code}</b><span>{p.title}</span>{p.area ? <span>{p.area.toLocaleString("ru-RU")} м²</span> : <i className="lamp" aria-hidden="true" />}
              </button>
            </li>
          ))}
        </ul>
        <figure key={`${plan.id}-${view}`} className="plans-sheet">
          <Image src={plan[view]} alt={`${plan.title}: ${view === "plan" ? "планировка" : "интерьер"} (временная картинка)`} sizes="(max-width: 820px) 80vw, 420px" />
          <figcaption>{view === "plan" ? "Здесь встанет чертёж квартиры" : "Здесь встанет интерьер квартиры"} {plan.code}</figcaption>
        </figure>
        <div className="plans-card">
          <b key={plan.id}><span>{plan.code}</span></b>
          <h3>{plan.title} квартира</h3>
          <p>{plan.area ? `Площадь ${plan.area.toLocaleString("ru-RU")} м².` : "Площадь, этажи и цену назовёт менеджер отдела продаж."}</p>
          <LinkButton look="ink" wide href="#forma" onClick={() => choice.set({ plan: plan.code })}>Узнать цену</LinkButton>
        </div>
      </div>
    </section>
  );
}
