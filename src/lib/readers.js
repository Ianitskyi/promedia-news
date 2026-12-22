// Акаунти читачів, коментарі й монети (П3, етап 1). Чиста логіка + запити до D1.
// Правило: читацькі посади не дають жодних службових прав (адмінка news, events, crm, letters).

export const RANKS = [
  { id: "reader", uk: "Читач" },
  { id: "intern", uk: "Стажер" },
  { id: "reporter", uk: "Репортер" },
];

export const COIN_RULES = {
  comment_approved: 10,   // за кожен схвалений коментар
  comment_helpful: 2,     // за кожну позначку «корисний» від іншого читача
};
export const DAILY_COIN_CAP = 50;          // не більше стільки монет на день з коментарів
export const REPORTER_COINS = 100;
export const REPORTER_APPROVED = 5;
export const COMMENT_MIN = 2;
export const COMMENT_MAX = 2000;

/** Посада з показників. Відхилений за 30 днів коментар повертає до «Стажера». */
export function computeRank({ approvedComments = 0, coins = 0, rejectedLast30 = 0 } = {}) {
  if (approvedComments >= REPORTER_APPROVED && coins >= REPORTER_COINS && rejectedLast30 === 0) return "reporter";
  if (approvedComments >= 1) return "intern";
  return "reader";
}

export function rankLabel(id) {
  return RANKS.find((r) => r.id === id)?.uk ?? "Читач";
}

/** Чи йде новий коментар на премодерацію. Заблокований читач не коментує взагалі. */
export function initialCommentStatus(rank, { blocked = false } = {}) {
  if (blocked) return null;
  return rank === "reporter" ? "approved" : "pending";
}

/** Нормалізує текст коментаря; повертає {ok, body} або {ok:false, error}. */
export function validateComment(raw) {
  if (typeof raw !== "string") return { ok: false, error: "empty" };
  const body = raw.replace(/\r\n?/g, "\n").replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/g, "").replace(/\n{3,}/g, "\n\n").trim();
  if (body.length < COMMENT_MIN) return { ok: false, error: "too_short" };
  if (body.length > COMMENT_MAX) return { ok: false, error: "too_long" };
  return { ok: true, body };
}

/** Публічне ім'я: 2–40 символів, без посилань і службових слів. */
export function validateDisplayName(raw) {
  const name = String(raw ?? "").replace(/\s+/g, " ").trim();
  if (name.length < 2 || name.length > 40) return { ok: false, error: "length" };
  if (/https?:|www\.|@/i.test(name)) return { ok: false, error: "links" };
  if (/(promedia|проме?діа|редакці|admin|адмін|модератор)/i.test(name)) return { ok: false, error: "reserved" };
  return { ok: true, name };
}

/** Технічне ім'я, поки читач не вказав свого: «Читач 3717». */
export function defaultDisplayName(readerId) {
  return `Читач ${readerId.replace(/-/g, "").slice(0, 4).toUpperCase()}`;
}

/** Скільки монет ще можна нарахувати сьогодні з урахуванням денного ліміту. */
export function cappedAmount(amount, earnedToday) {
  return Math.max(0, Math.min(amount, DAILY_COIN_CAP - earnedToday));
}

// ---------- D1 ----------

export async function readerStats(db, readerId) {
  const row = await db.prepare(
    `SELECT
       (SELECT COUNT(*) FROM comments WHERE reader_id = ?1 AND status = 'approved') AS approved,
       (SELECT COUNT(*) FROM comments WHERE reader_id = ?1 AND status = 'rejected' AND moderated_at >= datetime('now','-30 days')) AS rejected30,
       (SELECT COALESCE(SUM(amount),0) FROM reader_coins WHERE reader_id = ?1 AND revoked_at IS NULL) AS coins`
  ).bind(readerId).first();
  const stats = { approvedComments: row?.approved ?? 0, rejectedLast30: row?.rejected30 ?? 0, coins: row?.coins ?? 0 };
  return { ...stats, rank: computeRank(stats) };
}

/** Нараховує монети один раз за дію (UNIQUE reader_id, kind, ref) з денним лімітом. */
export async function awardCoins(db, readerId, kind, ref) {
  const base = COIN_RULES[kind];
  if (!base) throw new Error(`unknown coin kind ${kind}`);
  const today = await db.prepare(
    `SELECT COALESCE(SUM(amount),0) AS s FROM reader_coins WHERE reader_id = ? AND created_at >= date('now') AND revoked_at IS NULL`
  ).bind(readerId).first();
  const amount = cappedAmount(base, today?.s ?? 0);
  if (amount <= 0) return 0;
  const res = await db.prepare(
    `INSERT OR IGNORE INTO reader_coins (reader_id, kind, ref, amount) VALUES (?, ?, ?, ?)`
  ).bind(readerId, kind, ref, amount).run();
  return res?.meta?.changes ? amount : 0;
}

/** Скасовує монети за дію (наприклад, коментар знято після схвалення). */
export async function revokeCoins(db, readerId, kind, ref) {
  await db.prepare(
    `UPDATE reader_coins SET revoked_at = datetime('now') WHERE reader_id = ? AND kind = ? AND ref = ? AND revoked_at IS NULL`
  ).bind(readerId, kind, ref).run();
}

// ---------- Строки зберігання і видалення акаунта (рішення Андрія 14–15.12.2026) ----------

export const DELETED_AUTHOR_LABEL = "Автор видалив свій акаунт";
export const MODERATION_RETENTION_DAYS = 30; // відхилені/видалені коментарі й розглянуті скарги

/**
 * Видаляє акаунт читача на news. Опубліковані коментарі лишаються без імені
 * (reader_id → NULL, підпис DELETED_AUTHOR_LABEL), якщо людина не попросила видалити й тексти.
 * Сесії, монети й позначки «корисний» видаляються каскадом.
 */
export async function deleteReaderAccount(db, readerId, { deleteComments = false } = {}) {
  if (deleteComments) await db.prepare(`DELETE FROM comments WHERE reader_id = ?`).bind(readerId).run();
  else await db.prepare(`UPDATE comments SET reader_id = NULL WHERE reader_id = ?`).bind(readerId).run();
  await db.prepare(`UPDATE comment_reports SET reader_id = NULL WHERE reader_id = ?`).bind(readerId).run();
  await db.prepare(`DELETE FROM comment_helpful WHERE reader_id = ?`).bind(readerId).run();
  await db.prepare(`DELETE FROM reader_coins WHERE reader_id = ?`).bind(readerId).run();
  await db.prepare(`DELETE FROM reader_sessions WHERE reader_id = ?`).bind(readerId).run();
  const res = await db.prepare(`DELETE FROM readers WHERE id = ?`).bind(readerId).run();
  return (res?.meta?.changes ?? 0) > 0;
}

/** Щоденне прибирання: відхилені й видалені коментарі та розглянуті скарги старші за місяць, прострочені сесії. */
export async function purgeReaderData(db, days = MODERATION_RETENTION_DAYS) {
  const cutoff = `-${Number(days)} days`;
  await db.prepare(`DELETE FROM comment_reports WHERE resolved_at IS NOT NULL AND datetime(resolved_at) <= datetime('now', ?)`).bind(cutoff).run();
  const res = await db.prepare(
    `DELETE FROM comments WHERE status IN ('rejected','removed') AND moderated_at IS NOT NULL AND datetime(moderated_at) <= datetime('now', ?)`
  ).bind(cutoff).run();
  await db.prepare(`DELETE FROM reader_sessions WHERE datetime(expires_at) <= datetime('now')`).bind().run();
  await db.prepare(`DELETE FROM reader_login_states WHERE datetime(created_at) <= datetime('now', '-1 day')`).bind().run();
  return res?.meta?.changes ?? 0;
}
