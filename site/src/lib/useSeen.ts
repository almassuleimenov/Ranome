"use client";
import { useEffect, useState, type RefObject } from "react";

/** true, когда блок впервые показался на экране. */
export function useSeen(ref: RefObject<Element | null>, margin = "0px 0px -12% 0px") {
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    if (!ref.current) return;
    const io = new IntersectionObserver(([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect(); } }, { rootMargin: margin });
    io.observe(ref.current);
    return () => io.disconnect();
  }, [ref, margin]);
  return seen;
}
