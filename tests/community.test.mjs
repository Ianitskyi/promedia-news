import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { handleCommunity, validateApplication } from "../src/lib/community.js";

function d1() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../migrations/0047_community.sql", import.meta.url), "utf8"));
  const stmt = (sql, args = []) => ({ bind: (...a) => stmt(sql, a), first: async () => db.prepare(sql).get(...args) ?? null, run: async () => db.prepare(sql).run(...args) });
  return { prepare: (sql) => stmt(sql), raw: db };
}
const url = new URL("https://news.promedia.report/api/community/apply");
const req = (body, origin = "https://promedia.report") => new Request(url, { method: "POST", headers: { Origin: origin, "Content-Type": "application/json" }, body: JSON.stringify(body) });
const good = { name: "Олена Коваль", email: "O@Example.org", work: "редакторка регіонального медіа", level: "shpalta", direction: "comms", rec1: "Іван Петренко, редактор", rec2: "Марія Шевчук, медіаюристка", consent: "1" };

test("заявка зберігається, пошта в нижньому регістрі", async () => {
  const env = { DB: d1() };
  const r = await handleCommunity(req(good), env, url);
  assert.equal(r.status, 200);
  const row = env.DB.raw.prepare("SELECT * FROM community_applications").get();
  assert.equal(row.email, "o@example.org");
  assert.equal(row.level, "shpalta");
  assert.equal(row.status, "new");
  assert.equal(row.direction, "comms");
  assert.equal(validateApplication({ ...good, direction: "research" }).app.direction, "research");
  assert.equal((await handleCommunity(req({ ...good, rec2: "" }), env, url)).status, 400, "без двох рекомендацій не приймаємо");
});

test("без згоди чи з чужого сайту не приймаємо; пастка для ботів", async () => {
  const env = { DB: d1() };
  assert.equal((await handleCommunity(req({ ...good, consent: "" }), env, url)).status, 400);
  assert.equal((await handleCommunity(req(good, "https://evil.example"), env, url)).status, 403);
  assert.equal(validateApplication({ ...good, website: "x" }).spam, true);
  const r = await handleCommunity(req({ ...good, website: "spam" }), env, url);
  assert.equal(r.status, 200);
  assert.equal(env.DB.raw.prepare("SELECT count(*) c FROM community_applications").get().c, 0);
});

test("не більше 3 заявок на добу з однієї пошти; preflight 204", async () => {
  const env = { DB: d1() };
  for (let i = 0; i < 3; i++) assert.equal((await handleCommunity(req(good), env, url)).status, 200);
  assert.equal((await handleCommunity(req(good), env, url)).status, 429);
  const pre = await handleCommunity(new Request(url, { method: "OPTIONS", headers: { Origin: "https://promedia.report" } }), env, url);
  assert.equal(pre.status, 204);
});
