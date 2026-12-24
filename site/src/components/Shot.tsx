"use client";
import Image, { type StaticImageData } from "next/image";
import { useRef, useState } from "react";
import { calm, useProgress } from "@/lib/useProgress";
import { useSeen } from "@/lib/useSeen";

/** Кадр, который открывается как окно, когда картинка уже загружена. До этого на его месте чистый фон. */
export function Shot({ src, alt, sizes, className = "", caption, drift = 6, focus }: { src: StaticImageData; alt: string; sizes: string; className?: string; caption?: string; drift?: number; focus?: string }) {
  const ref = useRef<HTMLElement>(null), inner = useRef<HTMLDivElement>(null);
  const seen = useSeen(ref);
  const [ready, setReady] = useState(false);
  useProgress(ref, (p) => { if (inner.current && !calm()) inner.current.style.transform = `translate3d(0, ${(p - 0.5) * drift}%, 0) scale(${1 + Math.abs(drift) / 90})`; }, "through");
  return (
    <figure ref={ref} className={`shot ${className}`} data-on={seen && ready}>
      <div className="shot-frame">
        <div ref={inner} className="shot-move">
          <Image src={src} alt={alt} fill sizes={sizes} quality={82} style={focus ? { objectPosition: focus } : undefined} ref={(n) => { if (n?.complete && n.naturalWidth) setReady(true); }} onLoad={() => setReady(true)} onError={() => setReady(true)} />
        </div>
      </div>
      {caption && <figcaption>{caption}</figcaption>}
    </figure>
  );
}
