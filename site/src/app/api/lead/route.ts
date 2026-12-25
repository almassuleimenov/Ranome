// Заявка уходит на адрес из переменной LEAD_WEBHOOK_URL (CRM, почта, Telegram-бот).
// Пока адрес не задан, форма честно сообщает, что заявка не отправлена.
export async function POST(req: Request) {
  const b = (await req.json().catch(() => null)) as { name?: unknown; phone?: unknown; consent?: unknown; interest?: unknown } | null;
  const name = typeof b?.name === "string" ? b.name.trim().slice(0, 80) : "";
  const phone = typeof b?.phone === "string" ? b.phone.trim().slice(0, 24) : "";
  const interest = typeof b?.interest === "string" ? b.interest.trim().slice(0, 80) : "";
  if (!name || phone.replace(/\D/g, "").length < 10 || b?.consent !== true) return Response.json({ error: "invalid" }, { status: 400 });
  const url = process.env.LEAD_WEBHOOK_URL;
  if (!url) return Response.json({ error: "not_configured" }, { status: 503 });
  try {
    const r = await fetch(url, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ name, phone, interest, at: new Date().toISOString() }), signal: AbortSignal.timeout(8000) });
    return Response.json({ ok: r.ok }, { status: r.ok ? 200 : 502 });
  } catch { return Response.json({ error: "upstream" }, { status: 502 }); }
}
