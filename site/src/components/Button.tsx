import type { ButtonHTMLAttributes, ReactNode } from "react";

type Look = "gold" | "ghost" | "ink";
type Props = { look?: Look; small?: boolean; wide?: boolean; children: ReactNode };

const inside = (children: ReactNode) => (
  <>
    <span className="btn-fill" aria-hidden="true" />
    <span className="btn-label">{children}</span>
    <i className="lamp" aria-hidden="true" />
  </>
);
const name = ({ look = "gold", small, wide }: Omit<Props, "children">) => `btn btn-${look}${small ? " btn-small" : ""}${wide ? " btn-wide" : ""}`;

// Строение кнопки: https://classica-beta.vercel.app/. Знак свой: окно, в котором по наведению зажигается свет
export function LinkButton({ href, look, small, wide, onClick, children }: Props & { href: string; onClick?: () => void }) {
  return <a onClick={onClick} className={name({ look, small, wide })} href={href}>{inside(children)}</a>;
}
export function Button({ look, small, wide, children, ...rest }: Props & ButtonHTMLAttributes<HTMLButtonElement>) {
  return <button className={name({ look, small, wide })} {...rest}>{inside(children)}</button>;
}
