import { letters, subtitle } from "@/content/logo";

export function Logo({ full = false, className }: { full?: boolean; className?: string }) {
  return (
    <svg className={className} viewBox={full ? "308 350 574 196" : "308 435 574 111"} role="img" aria-label={full ? "Жилой комплекс Реномэ" : "Реномэ"} fill="currentColor">
      {full && <g fillRule="evenodd">{subtitle.map((d) => <path key={d.slice(0, 24)} d={d} />)}</g>}
      {full && <rect x="308" y="417" width="574" height="1" />}
      <g fillRule="evenodd">{letters.map((d, i) => <path key={d.slice(0, 24)} className="logo-letter" style={{ "--i": i } as React.CSSProperties} d={d} />)}</g>
    </svg>
  );
}
