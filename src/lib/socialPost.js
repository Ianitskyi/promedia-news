// Автопостинг новин у Telegram-канал і Bluesky (07.12.2026).
//
// Ті самі правила, що й для Threads (src/lib/threads.js):
// - лише опубліковані новини з обкладинкою, яких не правили щонайменше 2 години;
// - кожна новина — один раз у кожну мережу, за запуск — не більше однієї на мережу;
// - архів не постується: відлік іде з першого запуску після підключення мережі;
// - після 3 невдалих спроб новина пропускається, причину видно на /api/social-status.
//
// Секрети (wrangler secret put). Без них відповідна мережа просто вимкнена.
//   Telegram: TELEGRAM_BOT_TOKEN (від @BotFather; бот — адмін каналу з правом публікації),
//             TELEGRAM_CHAT_ID — необов'язково, типово "@promedia_report".
//   Bluesky:  BLUESKY_HANDLE (напр. promedia.report) і BLUESKY_APP_PASSWORD
//             (Settings → Privacy and security → App passwords; не основний пароль).

import { markdownToPlainText } from "./markdown.js";
import { articleUrl, pickImage } from "./threads.js";
import { isSocialQuietTime } from "./quietHours.js";

const QUIET_MS = 2 * 60 * 60 * 1000;
// Новини, старші за добу, не постимо: після будь-якого збою мережа не «наздоганяє»
// пропущене потоком старих новин (рішення 15.12.2026).
const MAX_AGE_MS = 24 * 60 * 60 * 1000;
// Після простою мережа продовжує лише з новин, опублікованих після цього моменту.
// Bluesky мовчав 10–14.12.2026 через стерту змінну BLUESKY_HANDLE.
export const RESUME_FROM = { bluesky: "2026-12-14T23:00:00Z" };
const MAX_ATTEMPTS = 3;
const BSKY = "https://bsky.social/xrpc";
const BSKY_IMAGE_LIMIT = 976 * 1024;

export const SOCIAL_POSTS_SQL =
  "CREATE TABLE IF NOT EXISTS social_posts (network TEXT NOT NULL, slug TEXT NOT NULL, status TEXT NOT NULL, url TEXT, attempts INTEGER NOT NULL DEFAULT 0, error TEXT, created_at TEXT NOT NULL, posted_at TEXT, PRIMARY KEY (network, slug))";
export const SOCIAL_STATE_SQL =
  "CREATE TABLE IF NOT EXISTS social_state (network TEXT NOT NULL, key TEXT NOT NULL, value TEXT, PRIMARY KEY (network, key))";

async function ensureTables(db) {
  await db.prepare(SOCIAL_POSTS_SQL).run();
  await db.prepare(SOCIAL_STATE_SQL).run();
}
async function getState(db, network, key) {
  return (await db.prepare("SELECT value FROM social_state WHERE network = ? AND key = ?").bind(network, key).first())?.value ?? null;
}
async function setState(db, network, key, value) {
  await db.prepare(
    "INSERT INTO social_state (network, key, value) VALUES (?, ?, ?) ON CONFLICT(network, key) DO UPDATE SET value = excluded.value"
  ).bind(network, key, value).run();
}

// --- Текст ----------------------------------------------------------------------

const graphemes = s => {
  if (typeof Intl !== "undefined" && Intl.Segmenter) {
    return Array.from(new Intl.Segmenter("uk", { granularity: "grapheme" }).segment(s || ""), x => x.segment);
  }
  return Array.from(s || "");
};
export function clip(text, max) {
  const c = graphemes(text);
  if (c.length <= max) return text;
  const cut = c.slice(0, Math.max(0, max - 1)).join("");
  const atSpace = cut.replace(/\s+\S*$/, "");
  return (atSpace.length > cut.length * 0.6 ? atSpace : cut).replace(/[\s,.;:—–-]+$/, "") + "…";
}
const excerptOf = a => markdownToPlainText(a.excerpt || "", 1000).trim();
const escapeHtml = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

// Telegram: жирний заголовок, лід, посилання. Підпис до фото — до 1024 символів.
export function telegramText(article, limit = 1024) {
  const title = (article.title || "").trim();
  const url = articleUrl(article.slug);
  const tail = `\n\n<a href="${escapeHtml(url)}">Читати на ПроМедіа →</a>`;
  const tailLen = graphemes("\n\nЧитати на ПроМедіа →").length;
  const titleClip = clip(title, Math.min(300, limit - tailLen - 4));
  let room = limit - tailLen - graphemes(titleClip).length - 2;
  const ex = excerptOf(article);
  const body = ex && room > 60 ? "\n\n" + escapeHtml(clip(ex, room)) : "";
  return `<b>${escapeHtml(titleClip)}</b>${body}${tail}`;
}

// Bluesky: до 300 графем. Посилання йде карткою (embed), тож у тексті лише заголовок і лід.
export function blueskyText(article, limit = 300) {
  const title = clip((article.title || "").trim(), limit);
  const room = limit - graphemes(title).length - 2;
  const ex = excerptOf(article);
  return ex && room > 40 ? `${title}\n\n${clip(ex, room)}` : title;
}

// --- Мережі ---------------------------------------------------------------------

async function jsonOrThrow(res, label) {
  let data = {};
  try { data = await res.json(); } catch (_) {}
  if (!res.ok || data.ok === false || data.error) {
    const msg = data.description || data.message || data.error || `HTTP ${res.status}`;
    throw new Error(`${label}: ${String(msg).slice(0, 280)}`);
  }
  return data;
}

const telegram = {
  name: "telegram",
  enabled: env => Boolean(env.TELEGRAM_BOT_TOKEN),
  async post(env, article, fetchImpl) {
    const chat = env.TELEGRAM_CHAT_ID || "@promedia_report";
    const api = `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}`;
    const image = pickImage(article);
    const call = (method, body) => fetchImpl(`${api}/${method}`, {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body)
    }).then(r => jsonOrThrow(r, method));
    let data;
    if (image) {
      data = await call("sendPhoto", { chat_id: chat, photo: image, caption: telegramText(article), parse_mode: "HTML" });
    } else {
      data = await call("sendMessage", {
        chat_id: chat, text: telegramText(article, 4000), parse_mode: "HTML",
        link_preview_options: { url: articleUrl(article.slug), prefer_large_media: true }
      });
    }
    const msg = data.result || {};
    const username = msg.chat?.username;
    return username && msg.message_id ? `https://t.me/${username}/${msg.message_id}` : null;
  },
  async checkAccount(env, fetchImpl) {
    const r = await fetchImpl(`https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/getMe`);
    const d = await jsonOrThrow(r, "getMe");
    return "@" + d.result.username + " → " + (env.TELEGRAM_CHAT_ID || "@promedia_report");
  }
};

async function bskySession(env, fetchImpl) {
  const r = await fetchImpl(`${BSKY}/com.atproto.server.createSession`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ identifier: env.BLUESKY_HANDLE, password: env.BLUESKY_APP_PASSWORD })
  });
  return jsonOrThrow(r, "createSession");
}

async function bskyThumb(session, imageUrl, fetchImpl) {
  if (!imageUrl) return null;
  try {
    const img = await fetchImpl(imageUrl);
    if (!img.ok) return null;
    const bytes = await img.arrayBuffer();
    if (bytes.byteLength > BSKY_IMAGE_LIMIT) return null;
    const type = img.headers.get("content-type") || (/\.png$/i.test(imageUrl) ? "image/png" : "image/jpeg");
    const up = await fetchImpl(`${BSKY}/com.atproto.repo.uploadBlob`, {
      method: "POST", headers: { "Content-Type": type, Authorization: `Bearer ${session.accessJwt}` }, body: bytes
    });
    return (await jsonOrThrow(up, "uploadBlob")).blob || null;
  } catch (_) {
    return null; // без мініатюри картка все одно буде
  }
}

const bluesky = {
  name: "bluesky",
  enabled: env => Boolean(env.BLUESKY_HANDLE && env.BLUESKY_APP_PASSWORD),
  async post(env, article, fetchImpl, now) {
    const session = await bskySession(env, fetchImpl);
    const url = articleUrl(article.slug);
    const thumb = await bskyThumb(session, pickImage(article), fetchImpl);
    const external = { uri: url, title: clip((article.title || "").trim(), 300), description: clip(excerptOf(article), 600) };
    if (thumb) external.thumb = thumb;
    const record = {
      $type: "app.bsky.feed.post",
      text: blueskyText(article),
      langs: ["uk"],
      createdAt: now.toISOString(),
      embed: { $type: "app.bsky.embed.external", external }
    };
    const r = await fetchImpl(`${BSKY}/com.atproto.repo.createRecord`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.accessJwt}` },
      body: JSON.stringify({ repo: session.did, collection: "app.bsky.feed.post", record })
    });
    const data = await jsonOrThrow(r, "createRecord");
    const rkey = String(data.uri || "").split("/").pop();
    return rkey ? `https://bsky.app/profile/${session.handle || env.BLUESKY_HANDLE}/post/${rkey}` : null;
  },
  async checkAccount(env, fetchImpl) {
    const s = await bskySession(env, fetchImpl);
    return "@" + (s.handle || env.BLUESKY_HANDLE);
  }
};


// --- Facebook-сторінка і Instagram (Meta, 15.12.2026) ------------------------------
// Обидві мережі — через Graph API сторінки ПроМедіа у Facebook: Instagram @promediaua
// прив'язаний до цієї сторінки (окремий вхід через Instagram для нових застосунків Meta недоступний).
//   FACEBOOK_PAGE_ID — ID сторінки (у wrangler.toml [vars]).
//   Ключ сторінки — один із двох способів:
//     FACEBOOK_PAGE_TOKEN — готовий безстроковий токен сторінки; або
//     FACEBOOK_USER_TOKEN + FACEBOOK_APP_SECRET — токен із Graph API Explorer (живе годину)
//       і секрет застосунку; Worker сам обміняє їх на безстроковий токен сторінки й збереже.
//   Дозволи: pages_show_list, pages_read_engagement, pages_manage_posts,
//            instagram_basic, instagram_content_publish.
//   INSTAGRAM_ENABLED = "1" — вмикає Instagram (у wrangler.toml [vars]).
const FB_API = "https://graph.facebook.com/v23.0";
const META_APP_ID = "1666463251597048"; // застосунок «ProMedia News»
const IG_WAIT_MS = 30 * 1000;

export function facebookText(article) {
  const title = (article.title || "").trim();
  const ex = excerptOf(article);
  return ex ? `${title}\n\n${clip(ex, 1500)}` : title;
}

// Instagram: посилання в підписі не клікабельні, тому — адреса сайту текстом.
export function instagramText(article) {
  const title = clip((article.title || "").trim(), 300);
  const ex = excerptOf(article);
  const tail = "\n\nПовний текст — на news.promedia.report (посилання в профілі)";
  return ex ? `${title}\n\n${clip(ex, 1500)}${tail}` : `${title}${tail}`;
}

const metaConfigured = env => Boolean(env.FACEBOOK_PAGE_ID &&
  (env.FACEBOOK_PAGE_TOKEN || (env.FACEBOOK_USER_TOKEN && env.FACEBOOK_APP_SECRET)));

// Безстроковий токен сторінки: готовий секрет, збережений раніше, або обмін користувацького.
export async function pageToken(env, fetchImpl = fetch) {
  if (env.FACEBOOK_PAGE_TOKEN) return env.FACEBOOK_PAGE_TOKEN;
  await ensureTables(env.DB);
  const stored = await getState(env.DB, "facebook", "page_token");
  const source = await getState(env.DB, "facebook", "page_token_source");
  // Якщо в Cloudflare вставили новий користувацький токен — обмінюємо заново.
  const fingerprint = String(env.FACEBOOK_USER_TOKEN).slice(-12);
  if (stored && source === fingerprint) return stored;
  const ex = new URL(`${FB_API}/oauth/access_token`);
  ex.searchParams.set("grant_type", "fb_exchange_token");
  ex.searchParams.set("client_id", env.META_APP_ID || META_APP_ID);
  ex.searchParams.set("client_secret", env.FACEBOOK_APP_SECRET);
  ex.searchParams.set("fb_exchange_token", env.FACEBOOK_USER_TOKEN);
  const longUser = (await jsonOrThrow(await fetchImpl(ex.toString()), "token_exchange")).access_token;
  const page = await jsonOrThrow(await fetchImpl(
    `${FB_API}/${env.FACEBOOK_PAGE_ID}?fields=access_token&access_token=${encodeURIComponent(longUser)}`), "page_token");
  if (!page.access_token) throw new Error("page_token: немає доступу до сторінки");
  await setState(env.DB, "facebook", "page_token", page.access_token);
  await setState(env.DB, "facebook", "page_token_source", fingerprint);
  return page.access_token;
}

const facebook = {
  name: "facebook",
  enabled: metaConfigured,
  async post(env, article, fetchImpl) {
    const body = new URLSearchParams({
      message: facebookText(article), link: articleUrl(article.slug), access_token: await pageToken(env, fetchImpl)
    });
    const data = await jsonOrThrow(await fetchImpl(`${FB_API}/${env.FACEBOOK_PAGE_ID}/feed`, { method: "POST", body }), "page/feed");
    return data.id ? `https://www.facebook.com/${data.id}` : null;
  },
  async checkAccount(env, fetchImpl) {
    const t = await pageToken(env, fetchImpl);
    const d = await jsonOrThrow(await fetchImpl(`${FB_API}/${env.FACEBOOK_PAGE_ID}?fields=name,username&access_token=${encodeURIComponent(t)}`), "page");
    return d.username ? `${d.name} (@${d.username})` : d.name;
  }
};

async function igAccount(env, token, fetchImpl) {
  const d = await jsonOrThrow(await fetchImpl(
    `${FB_API}/${env.FACEBOOK_PAGE_ID}?fields=instagram_business_account{id,username}&access_token=${encodeURIComponent(token)}`), "instagram_account");
  if (!d.instagram_business_account?.id) throw new Error("до сторінки не прив'язано Instagram");
  return d.instagram_business_account;
}
const sleep = ms => new Promise(res => setTimeout(res, ms));

const instagram = {
  name: "instagram",
  enabled: env => metaConfigured(env) && String(env.INSTAGRAM_ENABLED) === "1",
  async post(env, article, fetchImpl, now, { waitMs = IG_WAIT_MS, pollMs = 3000 } = {}) {
    const image = pickImage(article);
    // Instagram приймає лише JPEG; без придатної обкладинки новину пропускаємо одразу.
    if (!image || !/\.jpe?g$/i.test(new URL(image).pathname)) throw new Error("no_jpeg_cover");
    const token = await pageToken(env, fetchImpl);
    const ig = await igAccount(env, token, fetchImpl);
    const create = await fetchImpl(`${FB_API}/${ig.id}/media`, {
      method: "POST", body: new URLSearchParams({ image_url: image, caption: instagramText(article), access_token: token })
    });
    const container = (await jsonOrThrow(create, "media")).id;
    const until = Date.now() + waitMs;
    for (;;) {
      const st = await jsonOrThrow(await fetchImpl(`${FB_API}/${container}?fields=status_code&access_token=${encodeURIComponent(token)}`), "status");
      if (st.status_code === "FINISHED") break;
      if (st.status_code === "ERROR" || st.status_code === "EXPIRED") throw new Error(`container ${st.status_code}`);
      if (Date.now() > until) throw new Error("container timeout");
      await sleep(pollMs);
    }
    const pub = await fetchImpl(`${FB_API}/${ig.id}/media_publish`, {
      method: "POST", body: new URLSearchParams({ creation_id: container, access_token: token })
    });
    const mediaId = (await jsonOrThrow(pub, "media_publish")).id;
    try {
      const m = await jsonOrThrow(await fetchImpl(`${FB_API}/${mediaId}?fields=permalink&access_token=${encodeURIComponent(token)}`), "permalink");
      return m.permalink || null;
    } catch (_) { return null; }
  },
  async checkAccount(env, fetchImpl) {
    const ig = await igAccount(env, await pageToken(env, fetchImpl), fetchImpl);
    return "@" + ig.username;
  }
};

export const NETWORKS = [telegram, bluesky, facebook, instagram];

// --- Основний цикл ----------------------------------------------------------------

async function runNetwork(net, env, now, fetchImpl) {
  const db = env.DB;
  const nowIso = now.toISOString();
  const startAt = await getState(db, net.name, "start_at");
  if (!startAt) {
    await setState(db, net.name, "start_at", nowIso);
    return { started: nowIso };
  }
  const quietIso = new Date(now - QUIET_MS).toISOString();
  const resume = RESUME_FROM[net.name] ? new Date(RESUME_FROM[net.name]) : 0;
  const minPublished = new Date(Math.max(new Date(startAt), resume, now - MAX_AGE_MS)).toISOString();
  const article = await db.prepare(
    `SELECT a.* FROM articles a
     WHERE a.status = 'published' AND a.deleted_at IS NULL
       AND a.cover_image_url IS NOT NULL AND TRIM(a.cover_image_url) <> ''
       AND datetime(a.published_at) >= datetime(?) AND datetime(a.updated_at) <= datetime(?)
       AND NOT EXISTS (SELECT 1 FROM social_posts p WHERE p.network = ? AND p.slug = a.slug AND p.status <> 'retry')
     ORDER BY datetime(a.published_at) ASC LIMIT 1`
  ).bind(minPublished, quietIso, net.name).first();
  if (!article) return { idle: true };

  const prev = await db.prepare("SELECT attempts FROM social_posts WHERE network = ? AND slug = ?").bind(net.name, article.slug).first();
  const attempts = prev?.attempts || 0;
  try {
    const url = await net.post(env, article, fetchImpl, now);
    await db.prepare(
      `INSERT INTO social_posts (network, slug, status, url, attempts, created_at, posted_at) VALUES (?, ?, 'posted', ?, ?, ?, ?)
       ON CONFLICT(network, slug) DO UPDATE SET status = 'posted', url = excluded.url, posted_at = excluded.posted_at, error = NULL`
    ).bind(net.name, article.slug, url, attempts, nowIso, nowIso).run();
    return { posted: article.slug, url };
  } catch (e) {
    const next = e.message === "no_jpeg_cover" ? MAX_ATTEMPTS : attempts + 1;
    await db.prepare(
      `INSERT INTO social_posts (network, slug, status, attempts, error, created_at) VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT(network, slug) DO UPDATE SET status = excluded.status, attempts = excluded.attempts, error = excluded.error, created_at = excluded.created_at`
    ).bind(net.name, article.slug, next >= MAX_ATTEMPTS ? "error" : "retry", next, String(e.message || e).slice(0, 300), nowIso).run();
    console.error(net.name, article.slug, e.message || e);
    return { error: article.slug, message: e.message };
  }
}

export async function runSocialAutopost(env, now = new Date(), fetchImpl = fetch) {
  const active = NETWORKS.filter(n => n.enabled(env));
  if (!active.length) return { skipped: "not_configured" };
  // З 20:00 до 08:00 за Києвом не постимо (src/lib/quietHours.js).
  if (isSocialQuietTime(now)) return { skipped: "quiet_hours" };
  await ensureTables(env.DB);
  const out = {};
  for (const net of active) out[net.name] = await runNetwork(net, env, now, fetchImpl);
  return out;
}

// Стан для перевірки (без токенів і паролів). ?check=1 — ще й перевірити вхід у кожну мережу.
export async function socialStatus(env, { check = false } = {}, fetchImpl = fetch) {
  await ensureTables(env.DB);
  const out = {};
  for (const net of NETWORKS) {
    if (!net.enabled(env)) { out[net.name] = { enabled: false }; continue; }
    const recent = (await env.DB.prepare(
      "SELECT slug, status, url, error, posted_at FROM social_posts WHERE network = ? ORDER BY created_at DESC LIMIT 10"
    ).bind(net.name).all()).results || [];
    const info = { enabled: true, startAt: await getState(env.DB, net.name, "start_at"), recent };
    // Перевірка входу не частіше разу на хвилину: адреса публічна, а Bluesky обмежує кількість входів.
    const lastCheck = await getState(env.DB, net.name, "last_check");
    if (check && (!lastCheck || Date.now() - new Date(lastCheck) > 60 * 1000)) {
      await setState(env.DB, net.name, "last_check", new Date().toISOString());
      try { info.account = await net.checkAccount(env, fetchImpl); }
      catch (e) { info.accountError = String(e.message || e).slice(0, 300); }
    }
    out[net.name] = info;
  }
  return out;
}
