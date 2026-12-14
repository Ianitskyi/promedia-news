import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { runSocialAutopost, instagramText, pageToken } from "../src/lib/socialPost.js";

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
  const add = (slug, cover, pub) => db.prepare("INSERT INTO articles (slug,title,excerpt,status,cover_image_url,published_at,updated_at) VALUES (?,?,?,?,?,?,?)")
    .run(slug, "Заголовок " + slug, "Лід новини.", "published", cover, pub, pub);
  return { db, add };
}
const ok = b => new Response(JSON.stringify(b), { status: 200, headers: { "content-type": "application/json" } });
function fakeMeta(log) {
  return async (url, opts = {}) => {
    const u = String(url); log.push({ u, body: opts.body ? String(opts.body) : "" });
    if (u.includes("/oauth/access_token")) return ok({ access_token: "long-user" });
    if (u.includes("/999?fields=access_token")) return ok({ access_token: "page-forever" });
    if (u.includes("/999?fields=instagram_business_account")) return ok({ instagram_business_account: { id: "17841", username: "promediaua" } });
    if (u.includes("/999/feed")) return ok({ id: "123_456" });
    if (u.includes("/17841/media_publish")) return ok({ id: "M1" });
    if (u.includes("/17841/media")) return ok({ id: "C1" });
    if (u.includes("/C1?fields=status_code")) return ok({ status_code: "FINISHED" });
    if (u.includes("/M1?fields=permalink")) return ok({ permalink: "https://www.instagram.com/p/abc/" });
    return new Response("{}", { status: 404 });
  };
}
const ENV = db => ({ DB: d1(db), FACEBOOK_PAGE_ID: "999", FACEBOOK_USER_TOKEN: "short-user-token-1", FACEBOOK_APP_SECRET: "sec", INSTAGRAM_ENABLED: "1" });

test("Facebook і Instagram постять нову новину по разу", async () => {
  const { db, add } = setup(); const env = ENV(db); const log = [];
  await runSocialAutopost(env, new Date("2026-12-15T08:00:00Z"), fakeMeta(log));
  add("n1", "/img/news/n1.jpg", "2026-12-15T08:10:00Z");
  const r = await runSocialAutopost(env, new Date("2026-12-15T11:00:00Z"), fakeMeta(log));
  assert.equal(r.facebook.url, "https://www.facebook.com/123_456");
  assert.equal(r.instagram.url, "https://www.instagram.com/p/abc/");
  const fb = log.find(l => l.u.includes("/feed"));
  assert.match(fb.body, /link=https%3A%2F%2Fnews.promedia.report%2Farticle%2Fn1/);
  const ig = log.find(l => l.u.endsWith("/17841/media"));
  assert.match(decodeURIComponent(ig.body), /image_url=https:\/\/news.promedia.report\/img\/news\/n1.jpg/);
  const again = await runSocialAutopost(env, new Date("2026-12-15T11:15:00Z"), fakeMeta(log));
  assert.deepEqual([again.facebook, again.instagram], [{ idle: true }, { idle: true }]);
});

test("Instagram без JPEG-обкладинки пропускає новину одразу, Facebook постить", async () => {
  const { db, add } = setup(); const env = ENV(db); const log = [];
  await runSocialAutopost(env, new Date("2026-12-15T08:00:00Z"), fakeMeta(log));
  add("png", "/img/news/x.png", "2026-12-15T08:10:00Z");
  const r = await runSocialAutopost(env, new Date("2026-12-15T11:00:00Z"), fakeMeta(log));
  assert.ok(r.facebook.posted);
  assert.equal(db.prepare("SELECT status FROM social_posts WHERE network='instagram'").get().status, "error");
});

test("користувацький токен обмінюється на безстроковий токен сторінки один раз", async () => {
  const { db } = setup(); const env = ENV(db); const log = [];
  assert.equal(await pageToken(env, fakeMeta(log)), "page-forever");
  assert.equal(await pageToken(env, fakeMeta(log)), "page-forever");
  assert.equal(log.filter(l => l.u.includes("/oauth/access_token")).length, 1);
  // Новий токен у Cloudflare — новий обмін.
  env.FACEBOOK_USER_TOKEN = "short-user-token-2";
  await pageToken(env, fakeMeta(log));
  assert.equal(log.filter(l => l.u.includes("/oauth/access_token")).length, 2);
});

test("Instagram вимкнений без INSTAGRAM_ENABLED", async () => {
  const { db } = setup(); const env = ENV(db); delete env.INSTAGRAM_ENABLED;
  const r = await runSocialAutopost(env, new Date("2026-12-15T08:00:00Z"), fakeMeta([]));
  assert.ok(r.facebook && !r.instagram);
});

test("підпис Instagram вказує, де шукати повний текст", () => {
  assert.match(instagramText({ title: "Т", excerpt: "Л" }), /посилання в профілі/);
});
