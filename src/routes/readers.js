// П3 етап 1: вхід читачів через спільний акаунт ПроМедіа, коментарі, монети, модерація.
// Усе вимкнено, доки READER_ACCOUNTS_ENABLED !== "true" і не задані секрети клієнта.
import {
  readerAuthConfig, buildAuthorizeUrl, exchangeCode, verifyIdToken, randomToken, sha256b64url,
  sessionCookie, clearSessionCookie, readSessionToken, safeReturnTo, SESSION_DAYS, LOGIN_STATE_MINUTES,
} from "../lib/readerAuth.js";
import {
  readerStats, rankLabel, initialCommentStatus, validateComment, validateDisplayName, awardCoins, revokeCoins,
  deleteReaderAccount, defaultDisplayName,
} from "../lib/readers.js";
import { getCurrentUser } from "../lib/auth.js";
import { sendMail } from "../lib/approvalAudit.js";

const READER_PATH = /^\/(auth\/reader|api\/reader|api\/comments)(\/|$)/;
const ADMIN_PATH = /^\/api\/admin\/(comments|readers)(\/|$)/;
const REPORT_REASONS = new Set(["spam", "abuse", "misinformation", "privacy", "other"]);
const COMMENTS_PER_10_MIN = 5;
const COMMENTS_NOTIFY_TO = "info@promedia.report";

function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status, headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", ...headers },
  });
}
const isSecure = (url) => url.protocol === "https:";

/** POST лише з нашого ж сайту (захист від CSRF разом із SameSite=Lax). */
function sameOrigin(request, url) {
  const origin = request.headers.get("Origin");
  return !origin || origin === url.origin;
}

let jwksCache = { at: 0, issuer: "", value: null };
async function loadJwks(issuer, { force = false } = {}) {
  if (!force && jwksCache.value && jwksCache.issuer === issuer && Date.now() - jwksCache.at < 3600_000) return jwksCache.value;
  const res = await fetch(`${issuer}/.well-known/jwks.json`);
  if (!res.ok) throw new Error(`jwks_${res.status}`);
  jwksCache = { at: Date.now(), issuer, value: await res.json() };
  return jwksCache.value;
}

/** Учасник Спільноти ПроМедіа: схвалена заявка з тією самою поштою (рішення Андрія Яніцького, 01.01.2027).
 *  Коментувати можуть лише учасники; підпис — ім'я із заявки. */
export async function communityMember(db, readerId) {
  try {
    return await db.prepare(
      `SELECT a.name FROM community_applications a JOIN readers r ON lower(r.email) = a.email
       WHERE r.id = ? AND a.status = 'member' ORDER BY a.id DESC LIMIT 1`
    ).bind(readerId).first();
  } catch { return null; } // таблиці ще немає — учасників немає
}

export async function currentReader(request, env) {
  const token = readSessionToken(request);
  if (!token) return null;
  const hash = await sha256b64url(token);
  return env.DB.prepare(
    `SELECT r.id, r.display_name, r.blocked_at FROM reader_sessions s JOIN readers r ON r.id = s.reader_id
     WHERE s.token_hash = ? AND s.expires_at > datetime('now') AND r.deleted_at IS NULL`
  ).bind(hash).first();
}

/** Лист редакції про новий коментар (рішення Андрія Яніцького, 22.12.2026). Пошти читача в листі немає. */
async function notifyNewComment(env, { origin, slug, title, author, body, pending }) {
  try {
    await sendMail(env, COMMENTS_NOTIFY_TO,
      `${pending ? "Коментар на перевірку" : "Новий коментар"}: ${title}`,
      `${author} пише до новини «${title}»:\n\n${body}\n\n` +
      (pending ? "Коментар з'явиться на сайті, коли ви його схвалите.\n" : "Коментар уже на сайті: автор має ранг «Репортер».\n") +
      `Модерація: ${origin}/admin/comments\nНовина: ${origin}/article/${slug}#comments\n`);
  } catch (e) {
    console.error("comment mail failed", String(e?.message || e)); // лист не має заважати коментарю
  }
}

export async function handleReaderRoute(request, env, url, ctx) {
  if (ADMIN_PATH.test(url.pathname)) return handleModeration(request, env, url);
  if (!READER_PATH.test(url.pathname)) return null;
  const cfg = readerAuthConfig(env);
  if (!cfg.ready) return json({ error: "reader_accounts_disabled" }, 404);
  const db = env.DB;

  // ---- Вхід ----
  if (url.pathname === "/auth/reader/login" && request.method === "GET") {
    const state = randomToken(24), codeVerifier = randomToken(48);
    await db.prepare(`DELETE FROM reader_login_states WHERE created_at < datetime('now', ?)`).bind(`-${LOGIN_STATE_MINUTES} minutes`).run();
    await db.prepare(`INSERT INTO reader_login_states (state, code_verifier, return_to) VALUES (?, ?, ?)`)
      .bind(state, codeVerifier, safeReturnTo(url.searchParams.get("return"))).run();
    return Response.redirect(await buildAuthorizeUrl(cfg, { state, codeVerifier }), 302);
  }

  if (url.pathname === "/auth/reader/callback" && request.method === "GET") {
    const state = url.searchParams.get("state") || "";
    const row = await db.prepare(
      `DELETE FROM reader_login_states WHERE state = ? AND created_at >= datetime('now', ?) RETURNING code_verifier, return_to`
    ).bind(state, `-${LOGIN_STATE_MINUTES} minutes`).first();
    if (!row) return json({ error: "invalid_state" }, 400);
    if (url.searchParams.get("error")) return Response.redirect(`${url.origin}${row.return_to}`, 302); // читач відмовився
    const code = url.searchParams.get("code");
    if (!code) return json({ error: "missing_code" }, 400);
    let identity;
    try {
      const idToken = await exchangeCode(cfg, { code, codeVerifier: row.code_verifier });
      try {
        identity = await verifyIdToken(idToken, cfg, () => loadJwks(cfg.issuer));
      } catch (e) {
        if (String(e?.message) !== "kid") throw e;
        identity = await verifyIdToken(idToken, cfg, () => loadJwks(cfg.issuer, { force: true })); // ключ змінено в Supabase
      }
    } catch (e) {
      console.error("reader login failed", String(e?.message || e));
      return json({ error: "login_failed" }, 400);
    }
    await db.prepare(
      `INSERT INTO readers (id, display_name, email, last_login_at) VALUES (?, ?, ?, datetime('now'))
       ON CONFLICT(id) DO UPDATE SET email = excluded.email, last_login_at = datetime('now'), deleted_at = NULL`
    ).bind(identity.sub, defaultDisplayName(identity.sub), identity.email).run();
    // Замість технічного «Читач 3717» беремо ім'я з профілю акаунта, якщо воно там є.
    // Ім'я, яке читач уже вказав сам, вхід не змінює.
    const profileName = validateDisplayName(identity.name);
    if (profileName.ok) {
      await db.prepare(`UPDATE readers SET display_name = ? WHERE id = ? AND display_name = ?`)
        .bind(profileName.name, identity.sub, defaultDisplayName(identity.sub)).run();
    }
    const token = randomToken(32);
    await db.prepare(`INSERT INTO reader_sessions (token_hash, reader_id, expires_at) VALUES (?, ?, datetime('now', ?))`)
      .bind(await sha256b64url(token), identity.sub, `+${SESSION_DAYS} days`).run();
    return new Response(null, { status: 302, headers: { Location: `${url.origin}${row.return_to}`, "Set-Cookie": sessionCookie(token, { secure: isSecure(url) }), "Cache-Control": "no-store" } });
  }

  if (url.pathname === "/auth/reader/logout" && request.method === "POST") {
    if (!sameOrigin(request, url)) return json({ error: "bad_origin" }, 403);
    const token = readSessionToken(request);
    if (token) await db.prepare(`DELETE FROM reader_sessions WHERE token_hash = ?`).bind(await sha256b64url(token)).run();
    return json({ ok: true }, 200, { "Set-Cookie": clearSessionCookie({ secure: isSecure(url) }) });
  }

  const reader = await currentReader(request, env);

  // ---- Профіль ----
  if (url.pathname === "/api/reader/me" && request.method === "GET") {
    if (!reader) return json({ loggedIn: false, loginUrl: "/auth/reader/login" });
    const m = await communityMember(db, reader.id);
    if (m && m.name !== reader.display_name) {
      await db.prepare(`UPDATE readers SET display_name = ? WHERE id = ?`).bind(m.name, reader.id).run();
      reader.display_name = m.name;
    }
    return json({ loggedIn: true, displayName: reader.display_name, needsName: !m && reader.display_name === defaultDisplayName(reader.id), member: !!m, blocked: !!reader.blocked_at });
  }
  if (url.pathname === "/api/reader/me" && request.method === "POST") {
    if (!reader) return json({ error: "unauthenticated" }, 401);
    if (!sameOrigin(request, url)) return json({ error: "bad_origin" }, 403);
    if (await communityMember(db, reader.id)) return json({ error: "member_name_fixed" }, 403);
    const body = await request.json().catch(() => ({}));
    const v = validateDisplayName(body.displayName);
    if (!v.ok) return json({ error: `display_name_${v.error}` }, 400);
    await db.prepare(`UPDATE readers SET display_name = ? WHERE id = ?`).bind(v.name, reader.id).run();
    return json({ ok: true, displayName: v.name });
  }

  // ---- Коментарі ----
  if (url.pathname === "/api/comments" && request.method === "GET") {
    const slug = url.searchParams.get("article") || "";
    const article = await db.prepare(`SELECT id FROM articles WHERE slug = ? AND status = 'published'`).bind(slug).first();
    if (!article) return json({ comments: [] });
    const { results } = await db.prepare(
      `SELECT c.id, c.body, c.status, c.editors_pick, c.created_at, c.reader_id,
              COALESCE(r.display_name, 'Автор видалив свій акаунт') AS author,
              (SELECT COUNT(*) FROM comment_helpful h WHERE h.comment_id = c.id) AS helpful
       FROM comments c LEFT JOIN readers r ON r.id = c.reader_id
       WHERE c.article_id = ? AND (c.status = 'approved' OR (c.status = 'pending' AND c.reader_id = ?))
       ORDER BY c.editors_pick DESC, helpful DESC, c.created_at ASC LIMIT 200`
    ).bind(article.id, reader?.id ?? "").all();
    return json({
      comments: results.map((c) => ({ id: c.id, body: c.body, author: c.author, createdAt: c.created_at, helpful: c.helpful, editorsPick: !!c.editors_pick, pending: c.status === "pending", mine: !!reader && c.reader_id === reader.id })),
    });
  }

  if (url.pathname === "/api/comments" && request.method === "POST") {
    if (!reader) return json({ error: "unauthenticated" }, 401);
    if (!sameOrigin(request, url)) return json({ error: "bad_origin" }, 403);
    if (reader.blocked_at) return json({ error: "blocked" }, 403);
    const member = await communityMember(db, reader.id);
    if (!member) return json({ error: "members_only" }, 403);
    const payload = await request.json().catch(() => ({}));
    const v = validateComment(payload.body);
    if (!v.ok) return json({ error: `comment_${v.error}` }, 400);
    const article = await db.prepare(`SELECT id, slug, title FROM articles WHERE slug = ? AND status = 'published'`).bind(String(payload.article || "")).first();
    if (!article) return json({ error: "article_not_found" }, 404);
    const recent = await db.prepare(`SELECT COUNT(*) AS n FROM comments WHERE reader_id = ? AND created_at >= datetime('now','-10 minutes')`).bind(reader.id).first();
    if ((recent?.n ?? 0) >= COMMENTS_PER_10_MIN) return json({ error: "rate_limited" }, 429);
    // Учасників схвалює команда під час вступу, тому їхні коментарі виходять одразу, без попередньої модерації.
    const status = "approved";
    if (member.name !== reader.display_name) {
      await db.prepare(`UPDATE readers SET display_name = ? WHERE id = ?`).bind(member.name, reader.id).run();
      reader.display_name = member.name;
    }
    const row = await db.prepare(`INSERT INTO comments (article_id, reader_id, body, status) VALUES (?, ?, ?, ?) RETURNING id`)
      .bind(article.id, reader.id, v.body, status).first();
    const mail = notifyNewComment(env, { origin: url.origin, slug: article.slug, title: article.title, author: reader.display_name, body: v.body, pending: status === "pending" });
    if (ctx?.waitUntil) ctx.waitUntil(mail); else await mail;
    return json({ ok: true, id: row.id, pending: status === "pending" }, 201);
  }

  const helpful = url.pathname.match(/^\/api\/comments\/(\d+)\/helpful$/);
  if (helpful && request.method === "POST") {
    if (!reader) return json({ error: "unauthenticated" }, 401);
    if (!sameOrigin(request, url)) return json({ error: "bad_origin" }, 403);
    const c = await db.prepare(`SELECT id, reader_id FROM comments WHERE id = ? AND status = 'approved'`).bind(Number(helpful[1])).first();
    if (!c) return json({ error: "not_found" }, 404);
    if (c.reader_id === reader.id) return json({ error: "own_comment" }, 400);
    await db.prepare(`INSERT OR IGNORE INTO comment_helpful (comment_id, reader_id) VALUES (?, ?)`).bind(c.id, reader.id).run();
    return json({ ok: true });
  }

  const report = url.pathname.match(/^\/api\/comments\/(\d+)\/report$/);
  if (report && request.method === "POST") {
    if (!reader) return json({ error: "unauthenticated" }, 401);
    if (!sameOrigin(request, url)) return json({ error: "bad_origin" }, 403);
    const body = await request.json().catch(() => ({}));
    if (!REPORT_REASONS.has(body.reason)) return json({ error: "bad_reason" }, 400);
    const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) || null : null;
    await db.prepare(`INSERT OR IGNORE INTO comment_reports (comment_id, reader_id, reason, note) VALUES (?, ?, ?, ?)`)
      .bind(Number(report[1]), reader.id, body.reason, note).run();
    return json({ ok: true });
  }

  return json({ error: "not_found" }, 404);
}

// ---- Модерація (лише редакція news: admin, author) ----
async function handleModeration(request, env, url) {
  const user = await getCurrentUser(request, env);
  if (!user || !["admin", "author"].includes(user.role)) return json({ error: "unauthenticated" }, 401);
  const db = env.DB;

  if (url.pathname === "/api/admin/comments" && request.method === "GET") {
    const status = ["pending", "approved", "rejected", "removed", "reported"].includes(url.searchParams.get("status")) ? url.searchParams.get("status") : "pending";
    const where = status === "reported"
      ? `c.id IN (SELECT comment_id FROM comment_reports WHERE resolved_at IS NULL)`
      : `c.status = '${status}'`;
    const { results } = await db.prepare(
      `SELECT c.id, c.body, c.status, c.editors_pick, c.created_at, a.slug, a.title,
              r.id AS reader_id, COALESCE(r.display_name, 'Автор видалив свій акаунт') AS author, r.blocked_at,
              (SELECT COUNT(*) FROM comment_reports cr WHERE cr.comment_id = c.id AND cr.resolved_at IS NULL) AS open_reports
       FROM comments c JOIN articles a ON a.id = c.article_id LEFT JOIN readers r ON r.id = c.reader_id
       WHERE ${where} ORDER BY c.created_at ASC LIMIT 200`
    ).all();
    return json({ comments: results });
  }

  const act = url.pathname.match(/^\/api\/admin\/comments\/(\d+)$/);
  if (act && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    const c = await db.prepare(`SELECT id, reader_id, status FROM comments WHERE id = ?`).bind(Number(act[1])).first();
    if (!c) return json({ error: "not_found" }, 404);
    const set = { approve: "approved", reject: "rejected", remove: "removed" }[body.action];
    if (set) {
      await db.prepare(`UPDATE comments SET status = ?, moderated_by = ?, moderated_at = datetime('now') WHERE id = ?`).bind(set, user.id, c.id).run();
      await db.prepare(`UPDATE comment_reports SET resolved_at = datetime('now'), resolved_by = ? WHERE comment_id = ? AND resolved_at IS NULL`).bind(user.id, c.id).run();
      return json({ ok: true, status: set });
    }
    if (body.action === "pick" || body.action === "unpick") {
      await db.prepare(`UPDATE comments SET editors_pick = ? WHERE id = ?`).bind(body.action === "pick" ? 1 : 0, c.id).run();
      return json({ ok: true });
    }
    if (body.action === "dismiss_reports") {
      await db.prepare(`UPDATE comment_reports SET resolved_at = datetime('now'), resolved_by = ? WHERE comment_id = ? AND resolved_at IS NULL`).bind(user.id, c.id).run();
      return json({ ok: true });
    }
    return json({ error: "bad_action" }, 400);
  }

  // Видалення акаунта на прохання читача (лист на info@): лише адміністратор.
  // Акаунт у спільному входi (Supabase) адміністратор видаляє окремо.
  const del = url.pathname.match(/^\/api\/admin\/readers\/([0-9a-f-]{36})\/delete$/i);
  if (del && request.method === "POST") {
    if (user.role !== "admin") return json({ error: "forbidden" }, 403);
    const body = await request.json().catch(() => ({}));
    const ok = await deleteReaderAccount(db, del[1].toLowerCase(), { deleteComments: body.deleteComments === true });
    return json(ok ? { ok: true } : { error: "not_found" }, ok ? 200 : 404);
  }

  const block = url.pathname.match(/^\/api\/admin\/readers\/([0-9a-f-]{36})\/(block|unblock)$/i);
  if (block && request.method === "POST") {
    const body = await request.json().catch(() => ({}));
    if (block[2] === "block") {
      await db.prepare(`UPDATE readers SET blocked_at = datetime('now'), blocked_by = ?, block_reason = ? WHERE id = ?`)
        .bind(user.id, String(body.reason || "").slice(0, 300) || null, block[1]).run();
    } else {
      await db.prepare(`UPDATE readers SET blocked_at = NULL, blocked_by = NULL, block_reason = NULL WHERE id = ?`).bind(block[1]).run();
    }
    return json({ ok: true });
  }
  return json({ error: "not_found" }, 404);
}
