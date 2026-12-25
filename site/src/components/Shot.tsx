"use client";
import Image, { type StaticImageData } from "next/image";
import { useRef } from "react";
import { calm, useProgress } from "@/lib/useProgress";

/** Кадр, который чуть плывёт при прокрутке. Виден сразу: пока грузится, на его месте размытая копия, а не пустота. */
export function Shot({ src, alt, sizes, className = "", drift = 6, focus }: { src: StaticImageData; alt: string; sizes: string; className?: string; drift?: number; focus?: string }) {
  const ref = useRef<HTMLElement>(null), inner = useRef<HTMLDivElement>(null);
  useProgress(ref, (p) => { if (inner.current && !calm()) inner.current.style.transform = `translate3d(0, ${(p - 0.5) * drift}%, 0) scale(${1 + Math.abs(drift) / 90})`; }, "through");
  return (
    <figure ref={ref} className={`shot ${className}`}>
      <div className="shot-frame">
        <div ref={inner} className="shot-move"><Image src={src} alt={alt} fill sizes={sizes} quality={82} placeholder="blur" style={focus ? { objectPosition: focus } : undefined} /></div>
      </div>
    </figure>
  );
}
