"use client";
import { useEffect, useRef, useState } from "react";
import { site } from "@/content/site";
import { smooth } from "@/lib/scroll";
import { LinkButton } from "./Button";
import { Logo } from "./Logo";

const nav = [["#dom", "Дом"], ["#dvor", "Двор"], ["#lobbi", "Лобби"], ["#planirovki", "Планировки"], ["#karta", "На карте"]] as const;

export function Header() {
  const [state, setState] = useState<"top" | "shown" | "hidden">("top");
  const [theme, setTheme] = useState("night");
  const [open, setOpen] = useState(false);
  const last = useRef(0);
  const toggle = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const zones = [...document.querySelectorAll<HTMLElement>("[data-theme]")];
    const on = () => {
      const y = scrollY;
      if (y < 40) setState("top");
      else if (Math.abs(y - last.current) > 6) setState(y < last.current ? "shown" : "hidden");
      last.current = y;
      const under = zones.find((z) => { const r = z.getBoundingClientRect(); return r.top <= 40 && r.bottom > 40; });
      if (under) setTheme(under.dataset.theme!);
    };
    on();
    addEventListener("scroll", on, { passive: true });
    return () => removeEventListener("scroll", on);
  }, []);
  useEffect(() => {
    if (!open) return;
    smooth.lenis?.stop();
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") { setOpen(false); toggle.current?.focus(); } };
    addEventListener("keydown", key);
    return () => { removeEventListener("keydown", key); smooth.lenis?.start(); };
  }, [open]);

  return (
    // Шапка принимает цвет блока под собой: https://classica-beta.vercel.app/
    <header className="header" data-state={open ? "shown" : state} data-open={open} data-tone={open ? "night" : theme}>
      <a className="header-logo" href="#top" onClick={() => setOpen(false)}><Logo /></a>
      <nav id="menu" className="header-nav" aria-label="Разделы">
        {nav.map(([href, label]) => <a key={href} href={href} onClick={() => setOpen(false)}>{label}</a>)}
        <a className="header-nav-phone" href={site.phone.href}>{site.phone.label}</a>
      </nav>
      <a className="header-phone" href={site.phone.href}>{site.phone.label}</a>
      <span className="header-cta"><LinkButton small look={theme === "paper" ? "ink" : "gold"} href="#zayavka">Оставить заявку</LinkButton></span>
      <button ref={toggle} className="header-toggle" aria-expanded={open} aria-controls="menu" onClick={() => setOpen(!open)}>{open ? "Закрыть" : "Меню"}</button>
    </header>
  );
}
