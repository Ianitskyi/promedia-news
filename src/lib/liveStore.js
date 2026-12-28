// Текстові трансляції «Наживо» — дані (D1). Рішення Андрія Яніцького, 28.12.2026.
// Спільний код для двох воркерів: сайт показує сторінку (src/routes/live.js),
// «Пульс» дає Claude інструменти для запису з чату (pulse/live.js).
//
// ЗАРАЗ ЛИШЕ ЗАКРИТА ТЕСТОВА ВЕРСІЯ: сторінка відкривається тільки з ключем в адресі.
// Публічного режиму в коді навмисно немає — його додаємо окремо після «так» Андрія.

import { normalizeUkrainianQuotes } from "./typography.js";

export const SITE = "https://news.promedia.report";
export const STALE_MS = 2 * 60 * 60 * 1000; // 2 години без записів — позначка «Наживо» зникає
export const UPLOAD_TTL_MS = 15 * 60 * 1000;
export const PHOTO_TYPES = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp" };
export const PHOTO_RE = /^\/img-storage\/live\/[a-z0-9-]+\/[a-f0-9]{32}\.(jpg|png|webp)$/;
const SLUG_RE = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;

const SCHEMA = [
  `CREATE TABLE IF NOT EXISTS live_streams (
    slug TEXT PRIMARY KEY, title TEXT NOT NULL, lead TEXT NOT NULL DEFAULT '', summary TEXT NOT NULL DEFAULT '[]',
    access_key TEXT NOT NULL, status TEXT NOT NULL DEFAULT 'live', version INTEGER NOT NULL DEFAULT 1,
    started_at TEXT NOT NULL, last_entry_at TEXT, ended_at TEXT)`,
  `CREATE TABLE IF NOT EXISTS live_entries (
    id INTEGER PRIMARY KEY AUTOINCREMENT, stream TEXT NOT NULL, request_id TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '', body_md TEXT NOT NULL DEFAULT '', context_md TEXT NOT NULL DEFAULT '',
    correction TEXT NOT NULL DEFAULT '', author TEXT NOT NULL DEFAULT '',
    photo_url TEXT NOT NULL DEFAULT '', photo_alt TEXT NOT NULL DEFAULT '', photo_caption TEXT NOT NULL DEFAULT '',
    created_at TEXT NOT NULL, updated_at TEXT NOT NULL, deleted_at TEXT, UNIQUE(stream, request_id))`,
  "CREATE TABLE IF NOT EXISTS live_uploads (token_hash TEXT PRIMARY KEY, object_key TEXT NOT NULL, content_type TEXT NOT NULL, expires_at TEXT NOT NULL)"
];

export async function ensureLiveSchema(db) {
  await db.batch(SCHEMA.map((sql) => db.prepare(sql)));
}

export function randomHex(bytes) {
  return [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");
}
export async function sha256Hex(text) {
  const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(d)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function str(value, name, max, required = false) {
  const v = value === undefined || value === null ? "" : String(value).trim();
  if (required && !v) throw new Error(`Бракує поля ${name}`);
  if (v.length > max) throw new Error(`Поле ${name} задовге: ${v.length} знаків, можна до ${max}`);
  return normalizeUkrainianQuotes(v);
}
function summaryJson(value) {
  if (!Array.isArray(value) || value.length > 7) throw new Error("summary — список до 7 пунктів");
  return JSON.stringify(value.map((x, i) => str(x, `summary[${i}]`, 300, true)));
}

export function isLive(stream, now = Date.now()) {
  return stream.status === "live" && now - Date.parse(stream.last_entry_at || stream.started_at) < STALE_MS;
}
export function streamUrl(stream) {
  return `${SITE}/live/${stream.slug}?k=${stream.access_key}`;
}

export async function getStream(db, slug) {
  return SLUG_RE.test(slug || "") ? db.prepare("SELECT * FROM live_streams WHERE slug = ?").bind(slug).first() : null;
}
async function needStream(db, slug, open = false) {
  const s = await getStream(db, slug);
  if (!s) throw new Error(`Трансляції «${slug}» немає`);
  if (open && s.status !== "live") throw new Error("Трансляцію завершено: нові записи не приймаються");
  return s;
}
export async function listEntries(db, slug) {
  const { results } = await db.prepare("SELECT * FROM live_entries WHERE stream = ? AND deleted_at IS NULL ORDER BY id DESC LIMIT 500").bind(slug).all();
  return results || [];
}
const bump = (db, slug) => db.prepare("UPDATE live_streams SET version = version + 1 WHERE slug = ?").bind(slug);

export async function startStream(db, args, now = new Date()) {
  const slug = String(args.slug || "");
  if (!SLUG_RE.test(slug) || slug.length > 80) throw new Error("slug — латиниця, цифри й дефіси, до 80 знаків");
  await ensureLiveSchema(db);
  if (await getStream(db, slug)) throw new Error(`Трансляція «${slug}» уже є`);
  await db.prepare("INSERT INTO live_streams (slug, title, lead, summary, access_key, started_at) VALUES (?, ?, ?, ?, ?, ?)")
    .bind(slug, str(args.title, "title", 200, true), str(args.lead, "lead", 600), summaryJson(args.summary || []), randomHex(16), now.toISOString()).run();
  return getStream(db, slug);
}

function photoFields(args, slug) {
  const url = str(args.photo_url, "photo_url", 300);
  if (!url) return ["", "", ""];
  if (!PHOTO_RE.test(url) || !url.startsWith(`/img-storage/live/${slug}/`)) throw new Error("photo_url — лише адреса, яку повернув live_photo_upload для цієї трансляції");
  return [url, str(args.photo_alt, "photo_alt", 300, true), str(args.photo_caption, "photo_caption", 400, true)];
}

export async function addEntry(db, args, now = new Date()) {
  const s = await needStream(db, args.stream, true);
  const requestId = str(args.request_id, "request_id", 80, true);
  const body = str(args.text, "text", 5000);
  const photo = photoFields(args, s.slug);
  if (!body && !photo[0]) throw new Error("Запис порожній: потрібен text або фото");
  const at = now.toISOString();
  // Повтор того самого виклику (обрив зв'язку) не створює дубль.
  const res = await db.prepare(`INSERT OR IGNORE INTO live_entries (stream, request_id, title, body_md, author, photo_url, photo_alt, photo_caption, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(s.slug, requestId, str(args.title, "title", 200), body, str(args.author, "author", 100, true), ...photo, at, at).run();
  if (res.meta.changes) {
    await db.prepare("UPDATE live_streams SET version = version + 1, last_entry_at = ? WHERE slug = ?").bind(at, s.slug).run();
  }
  const entry = await db.prepare("SELECT * FROM live_entries WHERE stream = ? AND request_id = ?").bind(s.slug, requestId).first();
  return { stream: s, entry, duplicate: !res.meta.changes };
}

export async function updateEntry(db, args, now = new Date()) {
  const s = await needStream(db, args.stream);
  const old = await db.prepare("SELECT * FROM live_entries WHERE stream = ? AND id = ? AND deleted_at IS NULL").bind(s.slug, Number(args.entry_id)).first();
  if (!old) throw new Error(`Запису ${args.entry_id} немає`);
  const at = now.toISOString();
  const next = (key, col, max) => (args[key] === undefined ? old[col] : str(args[key], key, max));
  const body = next("text", "body_md", 5000);
  if (!body && !old.photo_url) throw new Error("Запис не може стати порожнім: видаліть його через remove");
  await db.batch([
    db.prepare("UPDATE live_entries SET title = ?, body_md = ?, context_md = ?, correction = ?, photo_alt = ?, photo_caption = ?, updated_at = ?, deleted_at = ? WHERE id = ?")
      .bind(next("title", "title", 200), body, next("context", "context_md", 3000), next("correction", "correction", 600),
        next("photo_alt", "photo_alt", 300), next("photo_caption", "photo_caption", 400), at, args.remove === true ? at : null, old.id),
    bump(db, s.slug)
  ]);
  return { stream: s, entry_id: old.id, removed: args.remove === true };
}

export async function updateStream(db, args) {
  const s = await needStream(db, args.stream);
  await db.prepare("UPDATE live_streams SET title = ?, lead = ?, summary = ?, version = version + 1 WHERE slug = ?").bind(
    args.title === undefined ? s.title : str(args.title, "title", 200, true),
    args.lead === undefined ? s.lead : str(args.lead, "lead", 600),
    args.summary === undefined ? s.summary : summaryJson(args.summary), s.slug).run();
  return getStream(db, s.slug);
}

export async function finishStream(db, args, now = new Date()) {
  const s = await needStream(db, args.stream);
  if (s.status === "live") {
    await db.prepare("UPDATE live_streams SET status = 'ended', ended_at = ?, version = version + 1 WHERE slug = ?").bind(now.toISOString(), s.slug).run();
  }
  return getStream(db, s.slug);
}

// Одноразовий дозвіл завантажити одне фото саме в одне місце сховища (діє 15 хвилин).
export async function createUpload(db, args, now = Date.now()) {
  const s = await needStream(db, args.stream, true);
  const ext = PHOTO_TYPES[args.content_type];
  if (!ext) throw new Error("content_type — image/jpeg, image/png або image/webp");
  const token = randomHex(24);
  const key = `live/${s.slug}/${randomHex(16)}.${ext}`;
  await db.batch([
    db.prepare("DELETE FROM live_uploads WHERE expires_at < ?").bind(new Date(now).toISOString()),
    db.prepare("INSERT INTO live_uploads (token_hash, object_key, content_type, expires_at) VALUES (?, ?, ?, ?)")
      .bind(await sha256Hex(token), key, args.content_type, new Date(now + UPLOAD_TTL_MS).toISOString())
  ]);
  return { token, photo_url: `/img-storage/${key}` };
}
export async function takeUpload(db, token, now = Date.now()) {
  if (!/^[a-f0-9]{48}$/.test(token || "")) return null;
  try {
    return await db.prepare("DELETE FROM live_uploads WHERE token_hash = ? AND expires_at >= ? RETURNING object_key, content_type")
      .bind(await sha256Hex(token), new Date(now).toISOString()).first();
  } catch (_) { return null; } // таблиць ще немає
}
