// Щоденний запис статистики соцмереж ПроМедіа (прохання Андрія Яніцького, 28.12.2026).
// Зараз: Telegram (підписники), Threads (підписники, перегляди, взаємодії, кліки),
// Facebook-сторінка й Instagram (підписники, перегляди, охоплення, взаємодії).
// Facebook/Instagram: безстроковий токен сторінки бере з social_state — його зберігає автопостинг
// (src/lib/socialPost.js). Підписникам досить дозволів автопостингу; решті потрібні read_insights
// (Facebook) та instagram_manage_insights (Instagram). Без них пишемо підписників і причину браку решти.
// Threads: токен бере з threads_state — його зберігає й щотижня оновлює автопостинг новин
// (src/lib/threads.js, та сама база D1). Для статистики токен має містити дозвіл
// threads_manage_insights; доки його немає, Threads віддає помилку, і вона видна у звіті.
// Охоплення різних мереж не додаємо: ті самі люди є в кількох мережах.

const THREADS_API = "https://graph.threads.net/v1.0";
const THREADS_METRICS = ["views", "likes", "replies", "reposts", "quotes", "clicks"];
const FB_API = "https://graph.facebook.com/v23.0";
// Кожен показник — окремим запитом: якщо Meta скасує один, решта працюватиме
const FACEBOOK_METRICS = { page_media_view: "views", page_total_media_view_unique: "reach", page_post_engagements: "interactions" };
const INSTAGRAM_METRICS = { views: "views", reach: "reach", total_interactions: "interactions", profile_links_taps: "profile_link_taps" };
const NOT_SUMMED = new Set(["followers", "reach"]); // охоплення за дні не додаємо: ті самі люди повторюються
const DAY = 86400_000;

const ready = new WeakSet();
async function schema(db) {
  if (ready.has(db)) return;
  await db.batch([
    db.prepare("CREATE TABLE IF NOT EXISTS pulse_social (date TEXT NOT NULL, platform TEXT NOT NULL, metric TEXT NOT NULL, value INTEGER NOT NULL, PRIMARY KEY (date, platform, metric))"),
    db.prepare("CREATE TABLE IF NOT EXISTS pulse_social_status (platform TEXT PRIMARY KEY, ok_date TEXT, error TEXT, checked_at TEXT)"),
  ]);
  ready.add(db);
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

async function metaGet(token, fetchImpl, path, params) {
  const url = new URL(`${FB_API}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, String(v));
  url.searchParams.set("access_token", token);
  const res = await fetchImpl(url.toString());
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(String(data.error?.message || res.status).slice(0, 160));
  return data;
}

async function pageTokenFromState(db) {
  const row = await db.prepare("SELECT value FROM social_state WHERE network = 'facebook' AND key = 'page_token'").first().catch(() => null);
  if (!row?.value) throw new Error("немає токена сторінки в social_state.");
  return row.value;
}

// Показники за попередню добу; причини невдач — одним рядком, без повторів
async function metaInsights(token, fetchImpl, id, metrics, extra, date) {
  const today = Date.parse(`${date}T00:00:00Z`);
  const yesterday = new Date(today - DAY).toISOString().slice(0, 10);
  const rows = [], failed = new Map();
  for (const [metric, name] of Object.entries(metrics)) {
    try {
      const d = await metaGet(token, fetchImpl, `${id}/insights`, { metric, period: "day", since: (today - DAY) / 1000, until: today / 1000, ...extra });
      rows.push([yesterday, name, threadsValue(d.data?.[0])]);
    } catch (e) { failed.set(e.message, [...(failed.get(e.message) || []), name]); }
  }
  return { rows, warning: [...failed].map(([m, names]) => `${names.join(", ")} — ${m}`).join(" ") || null };
}

async function collectFacebook(db, fetchImpl, date) {
  const token = await pageTokenFromState(db);
  const page = await metaGet(token, fetchImpl, "me", { fields: "id,followers_count" }); // «me» для токена сторінки — сама сторінка
  const { rows, warning } = await metaInsights(token, fetchImpl, page.id, FACEBOOK_METRICS, {}, date);
  return { rows: [[date, "followers", page.followers_count], ...rows], warning };
}

async function collectInstagram(db, fetchImpl, date) {
  const token = await pageTokenFromState(db);
  const page = await metaGet(token, fetchImpl, "me", { fields: "instagram_business_account{id,followers_count}" });
  const ig = page.instagram_business_account;
  if (!ig?.id) throw new Error("до сторінки не прив'язано Instagram.");
  const { rows, warning } = await metaInsights(token, fetchImpl, ig.id, INSTAGRAM_METRICS, { metric_type: "total_value" }, date);
  return { rows: [[date, "followers", ig.followers_count], ...rows], warning };
}

// Bluesky: відкритий API, ключ не потрібен; переглядів Bluesky не показує.
// Взаємодії — ті, що зібрали дописи попередньої доби (UTC) на момент запису.
const BLUESKY_API = "https://public.api.bsky.app/xrpc";
const BLUESKY_ACTOR = "promedia.report";
const BLUESKY_COUNTS = { likes: "likeCount", reposts: "repostCount", replies: "replyCount", quotes: "quoteCount" };

async function collectBluesky(fetchImpl, date) {
  const get = async (method, params) => {
    const res = await fetchImpl(`${BLUESKY_API}/${method}?${new URLSearchParams({ actor: BLUESKY_ACTOR, ...params })}`);
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(String(data.message || res.status).slice(0, 160));
    return data;
  };
  const yesterday = new Date(Date.parse(`${date}T00:00:00Z`) - DAY).toISOString().slice(0, 10);
  const profile = await get("app.bsky.actor.getProfile", {});
  const out = [[date, "followers", profile.followersCount]];
  const feed = await get("app.bsky.feed.getAuthorFeed", { limit: "100", filter: "posts_no_replies" });
  const posts = (feed.feed || []).filter((i) => !i.reason && String(i.post?.record?.createdAt).startsWith(yesterday)).map((i) => i.post);
  out.push([yesterday, "posts", posts.length]);
  for (const [name, field] of Object.entries(BLUESKY_COUNTS)) out.push([yesterday, name, posts.reduce((s, p) => s + (Number(p[field]) || 0), 0)]);
  return out;
}

// Викликається кілька разів поспіль: мережу, яку за сьогодні вже записано, пропускає.
export async function collectSocial(db, { date, telegram, fetchImpl = fetch }) {
  await schema(db);
  const jobs = { telegram: () => collectTelegram(telegram, date), threads: () => collectThreads(db, fetchImpl, date),
    facebook: () => collectFacebook(db, fetchImpl, date), instagram: () => collectInstagram(db, fetchImpl, date),
    bluesky: () => collectBluesky(fetchImpl, date) };
  for (const [platform, job] of Object.entries(jobs)) {
    const st = await db.prepare("SELECT ok_date FROM pulse_social_status WHERE platform = ?").bind(platform).first();
    if (st?.ok_date === date) continue;
    let error = null, warning = null;
    try {
      const got = await job();
      warning = got.warning ? `${platform}: ${got.warning}`.slice(0, 300) : null;
      const rows = (got.rows || got).filter(([, , v]) => Number.isFinite(v));
      if (!rows.length) throw new Error(`${platform}: порожня відповідь.`);
      await db.batch(rows.map(([d, metric, v]) =>
        db.prepare("INSERT OR REPLACE INTO pulse_social (date, platform, metric, value) VALUES (?, ?, ?, ?)").bind(d, platform, metric, v)));
    } catch (e) { const m = String(e.message); error = (m.toLowerCase().startsWith(platform) ? m : `${platform}: ${m}`).slice(0, 300); }
    await db.prepare("INSERT INTO pulse_social_status (platform, ok_date, error, checked_at) VALUES (?, ?, ?, ?) ON CONFLICT(platform) DO UPDATE SET ok_date = COALESCE(excluded.ok_date, ok_date), error = excluded.error, checked_at = excluded.checked_at")
      .bind(platform, error ? null : date, error || warning, new Date().toISOString()).run();
  }
}

export function summarize(rows, statuses) {
  const names = [...new Set([...rows.map((r) => r.platform), ...statuses.map((s) => s.platform)])].sort();
  return names.map((platform) => {
    const mine = rows.filter((r) => r.platform === platform);
    const f = mine.filter((r) => r.metric === "followers").sort((a, b) => a.date.localeCompare(b.date));
    const totals = {};
    for (const r of mine) if (!NOT_SUMMED.has(r.metric)) totals[r.metric] = (totals[r.metric] || 0) + r.value;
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
    note: "Мережі показано окремо й не додано: ті самі люди є в кількох мережах. null — даних немає, це не нуль. Охоплення (reach) — лише по днях у rows, без суми. Переходи на сайт — у pulse_today, sources.",
    platforms: summarize(rows || [], statuses || []),
    rows: rows || [],
  };
}
