// Обмеження спроб входу в адмінку (рішення Андрія Яніцького, 01.01.2027).
// Рахуємо спроби у вікнах по 15 хвилин. IP і пошту зберігаємо лише як HMAC-відбиток, не відкритим текстом.
//   pair  — одна адреса пробує один акаунт: 10 спроб;
//   ip    — одна адреса пробує різні акаунти: 40 спроб;
//   email — багато адрес пробують один акаунт: 100 спроб.
// Порядок важливий: спершу pair, тож одна адреса не може сама заблокувати чужий акаунт.
// Якщо акаунт усе ж заблокували сторонні, лист «Не пам'ятаєте пароль?» відкриває вхід одразу.

const WINDOW_SECONDS = 15 * 60;
const LIMITS = { pair: 10, ip: 40, email: 100, reset: 10 };
const TABLE_SQL =
  "CREATE TABLE IF NOT EXISTS login_attempts (key TEXT PRIMARY KEY, count INTEGER NOT NULL, expires_at INTEGER NOT NULL)";

async function fingerprint(env, value) {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey("raw", enc.encode(env.AUTH_SECRET), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const sig = new Uint8Array(await crypto.subtle.sign("HMAC", key, enc.encode(`login-throttle:${value}`)));
  return [...sig.slice(0, 16)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

const clientIp = (request) => request.headers.get("CF-Connecting-IP") || "unknown";

// Лічильник збільшуємо одним запитом іще до перевірки пароля: паралельні спроби не обійдуть ліміт.
async function hit(env, kind, value, now) {
  const row = await env.DB.prepare(
    `INSERT INTO login_attempts (key, count, expires_at) VALUES (?, 1, ?)
     ON CONFLICT(key) DO UPDATE SET
       count = CASE WHEN expires_at <= ? THEN 1 ELSE count + 1 END,
       expires_at = CASE WHEN expires_at <= ? THEN excluded.expires_at ELSE expires_at END
     RETURNING count, expires_at`
  ).bind(`${kind}:${await fingerprint(env, value)}`, now + WINDOW_SECONDS, now, now).first();
  return row.count > LIMITS[kind] ? Math.max(1, row.expires_at - now) : 0;
}

async function prepare(env, now) {
  await env.DB.prepare(TABLE_SQL).run();
  await env.DB.prepare("DELETE FROM login_attempts WHERE expires_at <= ?").bind(now).run();
}

/** 0 — можна перевіряти пароль; інакше — через скільки секунд спробувати знову. */
export async function throttleLogin(request, env, email, now = Math.floor(Date.now() / 1000)) {
  await prepare(env, now);
  const ip = clientIp(request);
  return (await hit(env, "pair", `${ip}|${email}`, now))
    || (await hit(env, "ip", ip, now))
    || (await hit(env, "email", email, now));
}

/** Після вдалого входу забуваємо невдалі спроби цієї людини з цієї адреси. */
export async function clearLoginThrottle(request, env, email) {
  await env.DB.prepare("DELETE FROM login_attempts WHERE key = ?")
    .bind(`pair:${await fingerprint(env, `${clientIp(request)}|${email}`)}`).run();
}

/** Запити листа для відновлення пароля: не більше 10 з однієї адреси за 15 хвилин. */
export async function throttleReset(request, env, now = Math.floor(Date.now() / 1000)) {
  await prepare(env, now);
  return hit(env, "reset", clientIp(request), now);
}
