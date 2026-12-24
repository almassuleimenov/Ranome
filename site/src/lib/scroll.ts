import type Lenis from "lenis";

export const smooth: { lenis: Lenis | null } = { lenis: null };
export function scrollToY(y: number) {
  if (smooth.lenis) smooth.lenis.scrollTo(y, { duration: 1.6 });
  else scrollTo({ top: y, behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth" });
}
