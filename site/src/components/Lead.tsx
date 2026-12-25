"use client";
import { useRef, useState, type FormEvent } from "react";
import { site } from "@/content/site";
import { choice, useChoice } from "@/lib/choice";
import { useSeen } from "@/lib/useSeen";
import { Button } from "./Button";

type State = "idle" | "sending" | "sent" | "failed";

/** +7 (999) 999-99-99. Стирание через скобку или дефис убирает цифру, а не застревает. */
function mask(raw: string, prev: string) {
  let d = raw.replace(/\D/g, "").replace(/^[78]/, "");
  const was = prev.replace(/\D/g, "").replace(/^[78]/, "");
  if (raw.length < prev.length && d === was) d = d.slice(0, -1);
  d = d.slice(0, 10);
  if (!d) return raw.startsWith("+") && raw.length >= prev.length ? "+7 (" : "";
  return `+7 (${d.slice(0, 3)}${d.length > 3 ? `) ${d.slice(3, 6)}` : ""}${d.length > 6 ? `-${d.slice(6, 8)}` : ""}${d.length > 8 ? `-${d.slice(8)}` : ""}`;
}

export function Lead() {
  const [state, setState] = useState<State>("idle");
  const [error, setError] = useState("");
  const [phone, setPhone] = useState("");
  const box = useRef<HTMLDivElement>(null);
  const { floor, plan } = useChoice();
  const picked = [
    plan && { key: "plan" as const, label: `Квартира ${plan}` },
    floor && { key: "floor" as const, label: `${floor} этаж` },
  ].filter((p) => !!p);
  const seen = useSeen(box, "0px 0px -25% 0px");
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, data = new FormData(form);
    if (phone.replace(/\D/g, "").length < 11) {
      setError("Проверьте телефон: после +7 нужно 10 цифр.");
      (form.elements.namedItem("phone") as HTMLInputElement).focus();
      return;
    }
    setError(""); setState("sending");
    try {
      const r = await fetch("/api/lead", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name: data.get("name"), phone, consent: data.get("consent") === "on", interest: picked.map((p) => p.label).join(", ") }) });
      setState(r.ok ? "sent" : "failed");
    } catch { setState("failed"); }
  }
  return (
    // Композиция A, блок 9. Контакты слева, форма в рамке: https://classica-beta.vercel.app/. Рамка здесь световой контур фасада
    <section id="zayavka" className="lead" data-theme="night">
      <div className="lead-info">
        <h2>Расскажем<br />о квартирах</h2>
        <a className="lead-phone" href={site.phone.href}>{site.phone.label}</a>
        <dl>
          <div><dt>Отдел продаж</dt><dd>{site.office.address}</dd></div>
          <div><dt>Режим работы</dt><dd>{site.office.hours.map((h) => <span key={h}>{h}</span>)}</dd></div>
          <div><dt>Почта</dt><dd><a href={`mailto:${site.office.mail}`}>{site.office.mail}</a></dd></div>
          <div><dt>Мы в сети</dt><dd>{site.office.social.map((s) => <a key={s.href} href={s.href} target="_blank" rel="noreferrer">{s.label}</a>)}</dd></div>
        </dl>
      </div>
      <div ref={box} id="forma" className="lead-box" data-on={seen}>
        <svg className="lead-line" width="100%" height="100%" aria-hidden="true"><rect width="100%" height="100%" rx="26" pathLength={1} /></svg>
        {state === "sent" ? (
          <p className="lead-done" role="status">Заявка отправлена. Менеджер позвонит по указанному номеру.</p>
        ) : (
          <form onSubmit={send}>
            <h3>Оставьте номер, и менеджер перезвонит</h3>
            {picked.length > 0 && (
              <div className="lead-pick" role="group" aria-label="Что вы выбрали">
                {picked.map((p) => <button key={p.key} type="button" aria-label={`Убрать: ${p.label}`} onClick={() => choice.set({ [p.key]: null })}>{p.label}</button>)}
              </div>
            )}
            <label>Ваше имя<input name="name" autoComplete="name" required maxLength={80} /></label>
            <label>Телефон<input name="phone" type="tel" inputMode="tel" autoComplete="tel" required maxLength={24} placeholder="+7 (___) ___-__-__" value={phone} onChange={(e) => { setPhone(mask(e.target.value, phone)); if (error) setError(""); }} aria-invalid={!!error} aria-describedby={error ? "phone-error" : undefined} /></label>
            {error && <p id="phone-error" className="lead-error" role="alert">{error}</p>}
            <div className="lead-consent"><label><input type="checkbox" name="consent" required /><i className="tick" aria-hidden="true" /><span>Согласен на обработку персональных данных</span></label><a href={site.privacy} target="_blank" rel="noreferrer">Политика</a></div>
            <Button wide disabled={state === "sending"}>{state === "sending" ? "Отправляем" : "Жду звонка"}</Button>
            {state === "failed" && <p className="lead-error" role="alert">Заявка не ушла. Позвоните нам: <a href={site.phone.href}>{site.phone.label}</a></p>}
          </form>
        )}
      </div>
    </section>
  );
}
