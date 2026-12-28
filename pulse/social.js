// Щоденний запис статистики соцмереж ПроМедіа (прохання Андрія Яніцького, 28.12.2026).
// Зараз: Telegram (підписники) і Threads (підписники, перегляди, взаємодії, кліки).
// Threads: токен бере з threads_state — його зберігає й щотижня оновлює автопостинг новин
// (src/lib/threads.js, та сама база D1). Для статистики токен має містити дозвіл
// threads_manage_insights; доки його немає, Threads віддає помилку, і вона видна у звіті.
// Охоплення різних мереж не додаємо: ті самі люди є в кількох мережах.

const THREADS_API = "https://graph.threads.net/v1.0";
const THREADS_METRICS = ["views", "likes", "replies", "reposts", "quotes", "clicks"];
const DAY = 86400_000;

let ready = false;
async function schema(db) {
  if (ready) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS pulse_social (date TEXT NOT NULL, platform TEXT NOT NULL, metric TEXT NOT NULL, value INTEGER NOT NULL, PRIMARY KEY (date, platform, metric))"),
    db.prepare("CREATE TABLE IF NOT EXISTS pulse_social_status (platform TEXT PRIMARY KEY, ok_date TEXT, error TEXT, checked_at TEXT)"),
  ]);
  ready = true;
}

// Одне число з відповіді Threads: total_value, сума по посиланнях або сума по днях
export function threadsValue(item) {
  if (typeof item?.total_value?.value === "number") return item.total_value.value;
  if (Array.isArray(item?.link_total_values)) return item.link_total_values.reduce((s, x) => s + (Number(x.value) || 0), 0);
  if (Array.isArray(item?.values) && item.values.length) return item.values.reduce((s, x) => s + (Number(x.value) || 0), 0);
  return null; // немає даних — не нуль
}

async function threadsGet(db, fetchImpl, params) {
  const row = await db.prepare("SELECT value FROM threads_state WHERE key = 'access_token'").first().catch(() => null);
  if (!row?.value) throw new Error("Threads: немає токена.");
  const url = new URL(`${THREADS_API}/me/threads_insights`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  url.searchParams.set("access_token", row.value);
  const res = await fetchImpl(url.toString());
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(`Threads: ${String(data.error?.message || res.status).slice(0, 200)}`);
  return data.data || [];
}

// date — сьогодні за Києвом (YYYY-MM-DD). Підписники — на сьогодні, решта — за попередню добу (UTC).
async function collectThreads(db, fetchImpl, date) {
  const today = Date.parse(`${date}T00:00:00Z`);
  const yesterday = new Date(today - DAY).toISOString().slice(0, 10);
  const daily = await threadsGet(db, fetchImpl, { metric: THREADS_METRICS.join(","), since: (today - DAY) / 1000, until: today / 1000 });
  const out = daily.map((i) => [yesterday, i.name, threadsValue(i)]);
  const followers = await threadsGet(db, fetchImpl, { metric: "followers_count" });
  out.push([date, "followers", threadsValue(followers[0])]);
  return out;
}

async function collectTelegram(telegram, date) {
  return [[date, "followers", await telegram("getChatMemberCount", { chat_id: "@promedia_report" })]];
}

// Викликається кілька разів поспіль: мережу, яку за сьогодні вже записано, пропускає.
export async function collectSocial(db, { date, telegram, fetchImpl = fetch }) {
  await schema(db);
  const jobs = { telegram: () => collectTelegram(telegram, date), threads: () => collectThreads(db, fetchImpl, date) };
  for (const [platform, job] of Object.entries(jobs)) {
    const st = await db.prepare("SELECT ok_date FROM pulse_social_status WHERE platform = ?").bind(platform).first();
    if (st?.ok_date === date) continue;
    let error = null;
    try {
      const rows = (await job()).filter(([, , v]) => Number.isFinite(v));
      if (!rows.length) throw new Error(`${platform}: порожня відповідь.`);
      await db.batch(rows.map(([d, metric, v]) =>
        db.prepare("INSERT OR REPLACE INTO pulse_social (date, platform, metric, value) VALUES (?, ?, ?, ?)").bind(d, platform, metric, v)));
    } catch (e) { error = String(e.message).slice(0, 300); }
    await db.prepare("INSERT INTO pulse_social_status (platform, ok_date, error, checked_at) VALUES (?, ?, ?, ?) ON CONFLICT(platform) DO UPDATE SET ok_date = COALESCE(excluded.ok_date, ok_date), error = excluded.error, checked_at = excluded.checked_at")
      .bind(platform, error ? null : date, error, new Date().toISOString()).run();
  }
}

export function summarize(rows, statuses) {
  const names = [...new Set([...rows.map((r) => r.platform), ...statuses.map((s) => s.platform)])].sort();
  return names.map((platform) => {
    const mine = rows.filter((r) => r.platform === platform);
    const f = mine.filter((r) => r.metric === "followers").sort((a, b) => a.date.localeCompare(b.date));
    const totals = {};
    for (const r of mine) if (r.metric !== "followers") totals[r.metric] = (totals[r.metric] || 0) + r.value;
    const st = statuses.find((s) => s.platform === platform) || {};
    return {
      platform,
      followers: f.length ? f[f.length - 1].value : null,
      followers_change: f.length > 1 ? f[f.length - 1].value - f[0].value : null,
      since: f[0]?.date || null,
      totals,
      last_ok: st.ok_date || null,
      error: st.error || null,
    };
  });
}

export async function socialReport(db, days = 28) {
  await schema(db);
  const d = Math.max(1, Math.min(730, Number(days) || 28));
  const from = new Date(Date.now() - (d - 1) * DAY).toISOString().slice(0, 10);
  const { results: rows } = await db.prepare("SELECT date, platform, metric, value FROM pulse_social WHERE date >= ? ORDER BY date").bind(from).all();
  const { results: statuses } = await db.prepare("SELECT platform, ok_date, error FROM pulse_social_status").all();
  return {
    days: d,
    note: "Мережі показано окремо й не додано: ті самі люди є в кількох мережах. null — даних немає, це не нуль. Переходи на сайт — у pulse_today, sources.",
    platforms: summarize(rows || [], statuses || []),
    rows: rows || [],
  };
}
