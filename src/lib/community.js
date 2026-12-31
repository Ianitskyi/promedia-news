// Спільнота ПроМедіа: заявки на вступ (рішення Андрія Яніцького, 31.12.2026).
// Вступ не автоматичний: заявку розглядає Правління, потім людина отримує посилання на внесок.
// Зберігаємо лише те, що людина вписала у форму. Лист-сповіщення йде на info@promedia.report.

const LEVELS = { kolonka: "Колонка (від 500 грн/міс)", shpalta: "Шпальта (від 1000 грн/міс)", persha: "Перша шпальта (від 2000 грн/міс)" };
const DIRECTIONS = { journalism: "Журналістика", comms: "Комунікації", research: "Дослідження медіа і комунікацій" };
const NOTIFY_TO = "info@promedia.report";

function allowedOrigin(origin) {
  try {
    const host = new URL(origin || "").hostname.toLowerCase();
    return host === "promedia.report" || host.endsWith(".promedia.report") ? origin : "";
  } catch { return ""; }
}
function json(body, status, origin) {
  const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", Vary: "Origin" };
  if (origin) Object.assign(headers, { "Access-Control-Allow-Origin": origin, "Access-Control-Allow-Methods": "POST, OPTIONS", "Access-Control-Allow-Headers": "Content-Type" });
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
}
const clip = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

export function validateApplication(body) {
  const a = {
    name: clip(body.name, 120), email: clip(body.email, 254).toLowerCase(), work: clip(body.work, 300),
    links: clip(body.links, 1500), about: clip(body.about, 2000),
    direction: DIRECTIONS[body.direction] ? body.direction : "journalism", rec1: clip(body.rec1, 200), rec2: clip(body.rec2, 200),
    level: LEVELS[body.level] ? body.level : "kolonka", lang: body.lang === "en" ? "en" : "uk"
  };
  if (clip(body.website, 200)) return { spam: true };
  if (!a.name || !a.work || !a.rec1 || !a.rec2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(a.email) || !body.consent) return { error: "fields" };
  return { app: a };
}

export async function handleCommunity(request, env, url) {
  if (url.pathname !== "/api/community/apply") return null;
  const origin = allowedOrigin(request.headers.get("Origin"));
  if (request.method === "OPTIONS") return json({}, 204, origin);
  if (request.method !== "POST") return json({ error: "method" }, 405, origin);
  if (!origin) return json({ error: "origin" }, 403, "");
  let body;
  try { body = await request.json(); } catch { return json({ error: "bad_json" }, 400, origin); }
  const v = validateApplication(body || {});
  if (v.spam) return json({ ok: true }, 200, origin);
  if (v.error) return json({ error: v.error }, 400, origin);
  const a = v.app;
  // Не більше 3 заявок з однієї пошти за добу.
  const recent = await env.DB.prepare("SELECT count(*) AS c FROM community_applications WHERE email = ? AND created_at > datetime('now', '-1 day')").bind(a.email).first();
  if ((recent?.c || 0) >= 3) return json({ error: "too_many" }, 429, origin);
  await env.DB.prepare("INSERT INTO community_applications (name, email, work, links, about, level, lang, direction, rec1, rec2) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)")
    .bind(a.name, a.email, a.work, a.links, a.about, a.level, a.lang, a.direction, a.rec1, a.rec2).run();
  const from = env.DONATION_EMAIL_FROM || env.RESET_EMAIL_FROM;
  if (env.RESEND_API_KEY && from) {
    const html = `<h2>Нова заявка до Спільноти ПроМедіа</h2><p><b>${esc(a.name)}</b> — ${esc(a.email)}</p><p><b>Рівень:</b> ${esc(LEVELS[a.level])}</p><p><b>Напрям:</b> ${DIRECTIONS[a.direction]}</p><p><b>Рекомендації:</b><br>1. ${esc(a.rec1)}<br>2. ${esc(a.rec2)}</p><p><b>Робота:</b> ${esc(a.work)}</p><p><b>Посилання:</b><br>${esc(a.links).replace(/\n/g, "<br>")}</p><p><b>Чому:</b><br>${esc(a.about).replace(/\n/g, "<br>")}</p><p>Відповідайте на цей лист — відповідь піде заявникові.</p>`;
    await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
      body: JSON.stringify({ from, to: [NOTIFY_TO], reply_to: a.email, subject: `Заявка до Спільноти: ${a.name}`, html })
    }).catch((e) => console.error("community notify", e));
  }
  return json({ ok: true }, 200, origin);
}
