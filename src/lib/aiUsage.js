// Облік витрат на OpenAI (рішення Андрія Яніцького, 01.12.2026: «давай все рахувати»).
// Кожен виклик OpenAI з Worker записує токени й кількість вебпошуків; вартість рахуємо за
// прайсом нижче (USD за 1 млн токенів, станом на 01.12.2026; оновлюйте, якщо OpenAI змінить ціни).
// Зведення: GET /api/ai-costs — витрати за сьогодні, за поточний місяць і за 30 днів, за видами робіт.
// Без текстів і без ключів.

export const PRICES = {
  "gpt-5": { input: 1.25, cached: 0.125, output: 10 },
  "gpt-5.1": { input: 1.25, cached: 0.125, output: 10 },
  "gpt-5-mini": { input: 0.25, cached: 0.025, output: 2 },
  "gpt-5-nano": { input: 0.05, cached: 0.005, output: 0.4 },
  "gpt-5.4": { input: 2.5, cached: 0.25, output: 15 },
  "gpt-5.4-mini": { input: 0.75, cached: 0.075, output: 4.5 },
  "gpt-5.4-nano": { input: 0.2, cached: 0.02, output: 1.25 }, // 20.12.2026: без цього рядка nano рахувався за ціною gpt-5
  "gpt-6-luna": { input: 0.1, cached: 0.01, output: 0.5 }
};
export const WEB_SEARCH_USD = 0.01; // 10 $ за 1000 пошукових запитів

const TABLE_SQL = `CREATE TABLE IF NOT EXISTS ai_usage (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  at TEXT NOT NULL,
  kind TEXT NOT NULL,
  model TEXT,
  input_tokens INTEGER,
  cached_tokens INTEGER,
  output_tokens INTEGER,
  web_searches INTEGER,
  cost_usd REAL
)`;

function priceFor(model) {
  const m = String(model || "");
  // "gpt-5-mini-2025-08-07" → "gpt-5-mini": беремо найдовший відомий префікс.
  const key = Object.keys(PRICES).filter(k => m === k || m.startsWith(k + "-")).sort((a, b) => b.length - a.length)[0];
  return PRICES[key] || PRICES["gpt-5"];
}

export function estimateCost(data) {
  const u = data?.usage || {};
  const input = Number(u.input_tokens || 0);
  const cached = Number(u.input_tokens_details?.cached_tokens || 0);
  const output = Number(u.output_tokens || 0);
  const searches = (data?.output || []).filter(i => i.type === "web_search_call").length;
  const p = priceFor(data?.model);
  const cost = ((input - cached) * p.input + cached * p.cached + output * p.output) / 1e6 + searches * WEB_SEARCH_USD;
  return { input, cached, output, searches, cost };
}

// Ніколи не ламає основну роботу: помилка обліку лише пишеться в лог.
export async function logAiUsage(env, kind, data) {
  try {
    if (!env?.DB || !data?.usage) return;
    const e = estimateCost(data);
    await env.DB.prepare(TABLE_SQL).run();
    await env.DB.prepare(`INSERT INTO ai_usage (at, kind, model, input_tokens, cached_tokens, output_tokens, web_searches, cost_usd)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`)
      .bind(new Date().toISOString(), kind, String(data.model || ""), e.input, e.cached, e.output, e.searches, e.cost).run();
  } catch (err) {
    console.warn("ai usage log failed", err && err.message);
  }
}

function kyivDate(d = new Date()) {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Kyiv" }).format(d);
}

export async function aiCostsSummary(env) {
  await env.DB.prepare(TABLE_SQL).run();
  const today = kyivDate();
  const month = today.slice(0, 7);
  const since30 = new Date(Date.now() - 30 * 864e5).toISOString();
  const rows = (await env.DB.prepare(
    "SELECT at, kind, cost_usd, web_searches FROM ai_usage WHERE at >= ? ORDER BY at"
  ).bind(new Date(Date.now() - 62 * 864e5).toISOString()).all()).results || [];
  const empty = () => ({ calls: 0, webSearches: 0, usd: 0, byKind: {} });
  const out = { currency: "USD", note: "Оцінка за прайсом OpenAI; точна сума — у кабінеті platform.openai.com", today: empty(), month: empty(), last30days: empty() };
  for (const r of rows) {
    const day = kyivDate(new Date(r.at));
    const buckets = [];
    if (day === today) buckets.push(out.today);
    if (day.startsWith(month)) buckets.push(out.month);
    if (r.at >= since30) buckets.push(out.last30days);
    for (const b of buckets) {
      b.calls += 1;
      b.webSearches += r.web_searches || 0;
      b.usd += r.cost_usd || 0;
      b.byKind[r.kind] = (b.byKind[r.kind] || 0) + (r.cost_usd || 0);
    }
  }
  for (const b of [out.today, out.month, out.last30days]) {
    b.usd = Math.round(b.usd * 100) / 100;
    for (const k of Object.keys(b.byKind)) b.byKind[k] = Math.round(b.byKind[k] * 100) / 100;
  }
  return out;
}
