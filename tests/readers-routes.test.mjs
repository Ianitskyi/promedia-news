import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { handleReaderRoute } from "../src/routes/readers.js";
import { b64url, sha256b64url } from "../src/lib/readerAuth.js";
import { createUserSession } from "../src/lib/auth.js";

// Мінімальний D1 поверх node:sqlite.
function d1() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(readFileSync(new URL("../migrations/0001_init.sql", import.meta.url), "utf8"));
  db.exec(readFileSync(new URL("../migrations/0042_reader_accounts.sql", import.meta.url), "utf8"));
  db.exec(readFileSync(new URL("../migrations/0047_community.sql", import.meta.url), "utf8"));
  const wrap = (sql) => {
    let args = [];
    const stmt = {
      bind: (...a) => { args = a; return stmt; },
      first: async () => db.prepare(sql).get(...args) ?? null,
      all: async () => ({ results: db.prepare(sql).all(...args) }),
      run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: r.changes } }; },
    };
    return stmt;
  };
  return { raw: db, prepare: wrap };
}

const ISSUER = "https://acc.example/auth/v1";
const SUB = "8f2b6a3c-1d4e-4f5a-9b6c-7d8e9f0a1b2c";
const SUB2 = "1a2b3c4d-1d4e-4f5a-9b6c-7d8e9f0a1b2c";
const ORIGIN = "https://news.example";

async function setup() {
  const DB = d1();
  DB.raw.exec(`INSERT INTO users (email, password_hash, name, role) VALUES ('ed@example.test','x','Ed','author');
               INSERT INTO articles (slug, title, body_md, status, author_id) VALUES ('a1','T','B','published',1), ('draft1','T','B','draft',1);`);
  const keyPair = await crypto.subtle.generateKey({ name: "ECDSA", namedCurve: "P-256" }, true, ["sign", "verify"]);
  const pub = await crypto.subtle.exportKey("jwk", keyPair.publicKey);
  const kid = "k" + Math.random().toString(36).slice(2);
  const env = {
    DB, AUTH_SECRET: "test-secret-test-secret-test-secret",
    READER_ACCOUNTS_ENABLED: "true", READER_AUTH_ISSUER: ISSUER, READER_OAUTH_CLIENT_ID: "cid",
    READER_OAUTH_CLIENT_SECRET: "sec", READER_OAUTH_REDIRECT_URI: `${ORIGIN}/auth/reader/callback`,
  };
  const enc = new TextEncoder();
  const idToken = async (sub) => {
    const sec = Math.floor(Date.now() / 1000);
    const h = b64url(enc.encode(JSON.stringify({ alg: "ES256", kid })));
    const p = b64url(enc.encode(JSON.stringify({ iss: ISSUER, aud: "cid", sub, email: `${sub.slice(0, 4)}@example.test`, exp: sec + 300, iat: sec })));
    const s = await crypto.subtle.sign({ name: "ECDSA", hash: "SHA-256" }, keyPair.privateKey, enc.encode(`${h}.${p}`));
    return `${h}.${p}.${b64url(s)}`;
  };
  let nextSub = SUB;
  globalThis.fetch = async (u, init) => {
    const s = String(u);
    if (s.endsWith("/.well-known/jwks.json")) return new Response(JSON.stringify({ keys: [{ ...pub, kid }] }));
    if (s.endsWith("/oauth/token")) {
      assert.match(init.headers.authorization, /^Basic /);
      const body = new URLSearchParams(init.body);
      assert.ok(body.get("code_verifier"));
      return new Response(JSON.stringify({ id_token: await idToken(nextSub), access_token: "dropped", refresh_token: "dropped" }));
    }
    throw new Error("unexpected fetch " + s);
  };
  const call = (path, { method = "GET", body, cookie, origin = ORIGIN } = {}) => {
    const headers = { Origin: origin };
    if (cookie) headers.cookie = cookie;
    if (body) headers["content-type"] = "application/json";
    return handleReaderRoute(new Request(`${ORIGIN}${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined }), env, new URL(`${ORIGIN}${path}`));
  };
  const login = async (sub) => {
    nextSub = sub;
    const r = await call("/auth/reader/login?return=/a1");
    const state = new URL(r.headers.get("location")).searchParams.get("state");
    const cb = await call(`/auth/reader/callback?code=c&state=${state}`);
    assert.equal(cb.status, 302);
    assert.equal(cb.headers.get("location"), `${ORIGIN}/a1`);
    return cb.headers.get("set-cookie").split(";")[0];
  };
  const staffCookie = `pm_session=${await createUserSession({ id: 1, role: "author", password_hash: "x" }, env.AUTH_SECRET)}`;
  // Робить читача учасником Спільноти: схвалена заявка з тією самою поштою.
  const makeMember = (sub, name) => DB.raw.prepare(`INSERT INTO community_applications (name, email, work, level, status) VALUES (?, ?, 'редакція', 'member', 'member')`).run(name, `${sub.slice(0, 4)}@example.test`);
  return { env, DB, call, login, staffCookie, makeMember };
}

test("disabled by default: routes answer 404 without the flag", async () => {
  const r = await handleReaderRoute(new Request(`${ORIGIN}/api/reader/me`), { DB: d1() }, new URL(`${ORIGIN}/api/reader/me`));
  assert.equal(r.status, 404);
  assert.equal(await handleReaderRoute(new Request(`${ORIGIN}/uk/x`), {}, new URL(`${ORIGIN}/uk/x`)), null);
});

test("login: state is single-use, session cookie set, tokens dropped", async () => {
  const { call, login, DB } = await setup();
  const cookie = await login(SUB);
  const me = await (await call("/api/reader/me", { cookie })).json();
  assert.equal(me.loggedIn, true); assert.equal(me.member, false); assert.equal(me.rank, undefined); assert.equal(me.coins, undefined); assert.match(me.displayName, /^Читач /);
  const bad = await call("/auth/reader/callback?code=c&state=reused");
  assert.equal(bad.status, 400);
  assert.equal(DB.raw.prepare("SELECT COUNT(*) n FROM reader_sessions").get().n, 1);
  const stored = DB.raw.prepare("SELECT token_hash FROM reader_sessions").get().token_hash;
  assert.notEqual(stored, cookie.split("=")[1]); // зберігається лише хеш
  assert.equal(stored, await sha256b64url(cookie.split("=")[1]));
});

test("unsafe return_to falls back to /", async () => {
  const { call } = await setup();
  const r = await call("/auth/reader/login?return=https://evil.example");
  const state = new URL(r.headers.get("location")).searchParams.get("state");
  const cb = await call(`/auth/reader/callback?code=c&state=${state}`);
  assert.equal(cb.headers.get("location"), `${ORIGIN}/`);
});

test("comments are for Community members only: no premoderation, real name, helpful, report, removal, block", async () => {
  const { call, login, staffCookie, DB, makeMember } = await setup();
  const alice = await login(SUB);
  const bob = await login(SUB2);

  // Не учасник не може коментувати, навіть із акаунтом.
  let r = await call("/api/comments", { method: "POST", cookie: alice, body: { article: "a1", body: "Перший коментар" } });
  assert.equal(r.status, 403); assert.equal((await r.json()).error, "members_only");
  assert.equal((await call("/api/comments", { method: "POST", body: { article: "a1", body: "anon" } })).status, 401);

  makeMember(SUB, "Аліса Коваль");
  makeMember(SUB2, "Богдан Шевчук");
  let me = await (await call("/api/reader/me", { cookie: alice })).json();
  assert.equal(me.member, true); assert.equal(me.displayName, "Аліса Коваль"); assert.equal(me.needsName, false);
  // Учасник не може змінити підпис на псевдонім.
  assert.equal((await call("/api/reader/me", { method: "POST", cookie: alice, body: { displayName: "Петя П'яточкін" } })).status, 403);

  r = await call("/api/comments", { method: "POST", cookie: alice, body: { article: "a1", body: "Перший коментар" } });
  assert.equal(r.status, 201); const c1 = await r.json(); assert.equal(c1.pending, false);
  assert.equal((await call("/api/comments", { method: "POST", cookie: alice, body: { article: "draft1", body: "ok ok" } })).status, 404);
  assert.equal((await call("/api/comments", { method: "POST", cookie: alice, body: { article: "a1", body: "ok" }, origin: "https://evil.example" })).status, 403);

  // Коментар одразу видно всім, з іменем із заявки, без рангу.
  const seen = (await (await call("/api/comments?article=a1")).json()).comments;
  assert.equal(seen.length, 1); assert.equal(seen[0].author, "Аліса Коваль"); assert.equal(seen[0].pending, false); assert.equal(seen[0].rank, undefined);

  // Читачі не модерують. Монет немає.
  assert.equal((await call(`/api/admin/comments/${c1.id}`, { method: "POST", cookie: alice, body: { action: "approve" } })).status, 401);
  assert.equal(DB.raw.prepare("SELECT COUNT(*) n FROM reader_coins").get().n, 0);

  // «Корисний»: не на власний коментар; монет не дає.
  assert.equal((await call(`/api/comments/${c1.id}/helpful`, { method: "POST", cookie: alice })).status, 400);
  await call(`/api/comments/${c1.id}/helpful`, { method: "POST", cookie: bob });
  assert.equal((await (await call("/api/comments?article=a1")).json()).comments[0].helpful, 1);
  assert.equal(DB.raw.prepare("SELECT COUNT(*) n FROM reader_coins").get().n, 0);

  // Скарга потрапляє в чергу; редакція може прибрати коментар після публікації.
  await call(`/api/comments/${c1.id}/report`, { method: "POST", cookie: bob, body: { reason: "abuse" } });
  const reported = await (await call("/api/admin/comments?status=reported", { cookie: staffCookie })).json();
  assert.equal(reported.comments.length, 1);
  assert.equal((await call(`/api/admin/comments/${c1.id}`, { method: "POST", cookie: staffCookie, body: { action: "remove" } })).status, 200);
  assert.equal((await (await call("/api/comments?article=a1")).json()).comments.length, 0);

  // Блокування зупиняє коментування навіть для учасника.
  await call(`/api/admin/readers/${SUB2}/block`, { method: "POST", cookie: staffCookie, body: { reason: "spam" } });
  assert.equal((await call("/api/comments", { method: "POST", cookie: bob, body: { article: "a1", body: "ще коментар" } })).status, 403);

  // Вихід завершує сесію.
  await call("/auth/reader/logout", { method: "POST", cookie: alice });
  assert.equal((await (await call("/api/reader/me", { cookie: alice })).json()).loggedIn, false);
  assert.equal(DB.raw.prepare("SELECT COUNT(*) n FROM users").get().n, 1); // читачі не потрапили в users
});

test("old comments stay visible; rate limit applies to members", async () => {
  const { call, login, DB, makeMember } = await setup();
  const alice = await login(SUB);
  DB.raw.exec(`INSERT INTO comments (article_id, reader_id, body, status) SELECT 1, '${SUB}', 'старий коментар ' || value, 'approved' FROM json_each('[1,2,3,4,5]');`);
  DB.raw.exec(`UPDATE comments SET created_at = datetime('now','-1 day')`);
  assert.equal((await (await call("/api/comments?article=a1")).json()).comments.length, 5);
  makeMember(SUB, "Аліса Коваль");
  const r = await (await call("/api/comments", { method: "POST", cookie: alice, body: { article: "a1", body: "Коментар учасниці" } })).json();
  assert.equal(r.pending, false);
  for (let i = 0; i < 4; i++) await call("/api/comments", { method: "POST", cookie: alice, body: { article: "a1", body: `ще ${i} коментар` } });
  assert.equal((await call("/api/comments", { method: "POST", cookie: alice, body: { article: "a1", body: "забагато" } })).status, 429);
});

test("display name: a new reader is asked for a name, and the next login keeps it", async () => {
  const { call, login } = await setup();
  const cookie = await login(SUB);
  assert.equal((await (await call("/api/reader/me", { cookie })).json()).needsName, true);
  const saved = await call("/api/reader/me", { method: "POST", cookie, body: { displayName: "Олена Тестова" } });
  assert.equal(saved.status, 200);
  const me = await (await call("/api/reader/me", { cookie: await login(SUB) })).json();
  assert.equal(me.displayName, "Олена Тестова");
  assert.equal(me.needsName, false);
});

test("a new comment is mailed to the newsroom without the reader's address; a mail failure does not block it", async () => {
  const { env, call, login, makeMember } = await setup();
  const cookie = await login(SUB);
  makeMember(SUB, "Аліса Коваль");
  Object.assign(env, { RESEND_API_KEY: "test", RESET_EMAIL_FROM: "news@example.test" });
  const sent = [];
  globalThis.fetch = async (u, init) => { sent.push(JSON.parse(init.body)); return new Response("{}"); };
  const post = () => call("/api/comments", { method: "POST", cookie, body: { article: "a1", body: "Перевірка листа" } });
  assert.equal((await post()).status, 201);
  assert.equal(sent.length, 1);
  assert.match(sent[0].text, /Перевірка листа/);
  assert.match(sent[0].text, /\/admin\/comments/);
  assert.doesNotMatch(JSON.stringify(sent[0]), /8f2b@example/);
  globalThis.fetch = async () => { throw new Error("mail down"); };
  assert.equal((await post()).status, 201);
});
