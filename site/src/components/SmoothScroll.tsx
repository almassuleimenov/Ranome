"use client";
import Lenis from "lenis";
import { useEffect } from "react";
import { smooth } from "@/lib/scroll";
import { calm } from "@/lib/useProgress";

export function SmoothScroll() {
  useEffect(() => {
    if (calm() || matchMedia("(pointer: coarse)").matches) return;
    const lenis = new Lenis({ autoRaf: true, anchors: { duration: 1.6 }, lerp: 0.1 });
    smooth.lenis = lenis;
    return () => { lenis.destroy(); smooth.lenis = null; };
  }, []);
  return null;
}
