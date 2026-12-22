import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { runSocialAutopost, telegramText, blueskyText, socialStatus } from "../src/lib/socialPost.js";

function d1(db) {
  return { prepare(sql) { let args = []; const st = {
    bind(...a) { args = a; return st; },
    async run() { db.prepare(sql).run(...args); return { success: true }; },
    async all() { return { results: db.prepare(sql).all(...args) }; },
    async first() { return db.prepare(sql).get(...args) ?? null; } }; return st; } };
}
function setup() {
  const db = new DatabaseSync(":memory:");
  db.exec(`CREATE TABLE articles (slug TEXT PRIMARY KEY, title TEXT, excerpt TEXT, status TEXT, deleted_at TEXT,
    cover_image_url TEXT, cover_crop_data TEXT, published_at TEXT, updated_at TEXT, social_cover_url TEXT)`);
  const add = (slug, o = {}) => db.prepare("INSERT INTO articles (slug,title,excerpt,status,deleted_at,cover_image_url,published_at,updated_at) VALUES (?,?,?,?,?,?,?,?)")
    .run(slug, o.title || "Заголовок " + slug, "Лід новини.", "published", null,
      o.cover === undefined ? "/img/" + slug + ".jpg" : o.cover, o.pub, o.upd || o.pub);
  return { db, add };
}
function fakeFetch(log) {
  return async (url, opts = {}) => {
    log.push({ url: String(url), body: opts.body });
    const ok = b => new Response(JSON.stringify(b), { status: 200, headers: { "content-type": "application/json" } });
    if (url.includes("api.telegram.org")) return ok({ ok: true, result: { message_id: 7, chat: { username: "promedia_report" } } });
    if (url.includes("createSession")) return ok({ accessJwt: "jwt", did: "did:plc:x", handle: "promedia.report" });
    if (url.includes("uploadBlob")) return ok({ blob: { $type: "blob", ref: { $link: "b" }, mimeType: "image/jpeg", size: 3 } });
    if (url.includes("createRecord")) return ok({ uri: "at://did:plc:x/app.bsky.feed.post/abc" });
    return new Response(new Uint8Array([1, 2, 3]), { status: 200, headers: { "content-type": "image/jpeg" } });
  };
}
const ENV = db => ({ DB: d1(db), TELEGRAM_BOT_TOKEN: "t", BLUESKY_HANDLE: "promedia.report", BLUESKY_APP_PASSWORD: "p" });

test("перший запуск лише ставить старт, потім постить нову новину в обидві мережі один раз", async () => {
  const { db, add } = setup();
  const env = ENV(db); const log = [];
  const t0 = new Date("2026-12-17T10:00:00Z");
  add("old", { pub: "2026-12-06T10:00:00Z" });
  assert.ok((await runSocialAutopost(env, t0, fakeFetch(log))).telegram.started);
  add("fresh", { pub: "2026-12-17T10:30:00Z" });
  // ще не минуло 2 години після правки
  assert.deepEqual((await runSocialAutopost(env, new Date("2026-12-17T11:00:00Z"), fakeFetch(log))).bluesky, { idle: true });
  const r = await runSocialAutopost(env, new Date("2026-12-17T13:00:00Z"), fakeFetch(log));
  assert.equal(r.telegram.posted, "fresh");
  assert.equal(r.telegram.url, "https://t.me/promedia_report/7");
  assert.equal(r.bluesky.url, "https://bsky.app/profile/promedia.report/post/abc");
  const rec = JSON.parse(log.find(l => l.url.includes("createRecord")).body).record;
  assert.equal(rec.embed.external.uri, "https://news.promedia.report/article/fresh");
  assert.ok(rec.embed.external.thumb);
  const again = await runSocialAutopost(env, new Date("2026-12-17T13:15:00Z"), fakeFetch(log));
  assert.deepEqual(again, { telegram: { idle: true }, bluesky: { idle: true } });
});

test("без секретів нічого не робить; статус не показує токенів", async () => {
  const { db } = setup();
  assert.deepEqual(await runSocialAutopost({ DB: d1(db) }), { skipped: "not_configured" });
  const st = await socialStatus(ENV(db));
  assert.ok(!JSON.stringify(st).includes("\"t\""));
});

test("помилка мережі: повтор, після трьох — пропуск", async () => {
  const { db, add } = setup();
  const env = { DB: d1(db), TELEGRAM_BOT_TOKEN: "t" };
  await runSocialAutopost(env, new Date("2026-12-07T10:00:00Z"));
  add("x", { pub: "2026-12-07T10:10:00Z" });
  const bad = async () => new Response(JSON.stringify({ ok: false, description: "chat not found" }), { status: 400 });
  for (let i = 0; i < 3; i++) await runSocialAutopost(env, new Date("2026-12-07T13:00:00Z"), bad);
  const row = db.prepare("SELECT status, attempts, error FROM social_posts").get();
  assert.equal(row.status, "error"); assert.equal(row.attempts, 3); assert.match(row.error, /chat not found/);
});

test("тексти вкладаються в ліміти й екранують HTML", () => {
  const a = { slug: "s", title: "Довгий <заголовок> & ще", excerpt: "слово ".repeat(500) };
  const tg = telegramText(a);
  assert.ok(Array.from(tg.replace(/<[^>]+>/g, "")).length <= 1100);
  assert.match(tg, /&lt;заголовок&gt; &amp;/);
  assert.ok(Array.from(blueskyText(a)).length <= 300);
});

test("після простою новини, старші за добу, не постяться; Bluesky продовжує з RESUME_FROM", async () => {
  const { db, add } = setup(); const env = ENV(db); const log = [];
  await runSocialAutopost(env, new Date("2026-12-07T10:00:00Z"), fakeFetch(log));
  add("tyzhden-tomu", { pub: "2026-12-11T10:00:00Z" });
  add("uchora-vden", { pub: "2026-12-14T15:00:00Z" });
  add("svizha", { pub: "2026-12-15T07:00:00Z" });
  const r1 = await runSocialAutopost(env, new Date("2026-12-15T09:30:00Z"), fakeFetch(log));
  assert.equal(r1.telegram.posted, "uchora-vden"); // тижнева не йде
  assert.equal(r1.bluesky.posted, "svizha");       // Bluesky — лише після відновлення
});
