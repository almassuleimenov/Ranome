"use client";
import { useEffect, useRef, type RefObject } from "react";

/** Ход прокрутки блока: 0, когда верх блока у верха экрана, 1, когда низ у низа. leave: 1, когда блок ушёл вверх. */
export function useProgress(ref: RefObject<HTMLElement | null>, onChange: (p: number) => void, mode: "inside" | "through" | "leave" = "inside") {
  const cb = useRef(onChange);
  useEffect(() => { cb.current = onChange; });
  useEffect(() => {
    let raf = 0, last = -1;
    const read = () => {
      raf = 0;
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect(), vh = innerHeight;
      const raw = mode === "leave" ? -r.top / r.height : mode === "inside" ? -r.top / Math.max(1, r.height - vh) : (vh - r.top) / (vh + r.height);
      const p = Math.min(1, Math.max(0, raw));
      if (p !== last) { last = p; cb.current(p); }
    };
    const ask = () => { raf ||= requestAnimationFrame(read); };
    ask();
    addEventListener("scroll", ask, { passive: true });
    addEventListener("resize", ask);
    return () => { cancelAnimationFrame(raf); removeEventListener("scroll", ask); removeEventListener("resize", ask); };
  }, [ref, mode]);
}
export const calm = () => matchMedia("(prefers-reduced-motion: reduce)").matches;
