import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { audienceReport, demographic, groupVersions } from "../pulse/audience.js";
import { collectSocial, socialReport, summarize, threadsValue } from "../pulse/social.js";

test("Мовні версії рахуються за першою частиною адреси", () => {
  const rows = [["/", 5], ["/article/en", 2], ["/en/article/x", 4], ["/crh/", 1]].map(([pagePath, screenPageViews]) => ({ pagePath, screenPageViews }));
  assert.deepEqual(groupVersions(rows), [{ version: "uk", views: 7 }, { version: "en", views: 4 }, { version: "crh", views: 1 }]);
});

test("Лише «unknown» — це «даних немає»", () => {
  const d = demographic([{ userGender: "unknown", activeUsers: 9 }], "userGender", "gender");
  assert.deepEqual(d, { available: false, rows: [], unknown_users: 9 });
});

test("Збій віку чи статі не ламає звіт, фільтр ботів передається", async () => {
  const seen = [];
  const r = await audienceReport(async (b) => {
    seen.push(b);
    if (b.dimensions[0].name.startsWith("user")) throw new Error("ні");
    return b.dimensions[0].name === "city" ? [{ city: "Kyiv", country: "Ukraine", activeUsers: 3 }] : [];
  }, { startDate: "today", endDate: "today" }, { dimensionFilter: "F" }, { dimensionFilter: "HOST" });
  assert.equal(r.cities[0].city, "Kyiv");
  assert.equal(r.age.available, false);
  assert.equal(r.age.error, "ні");
  assert.ok(seen.every((b) => b.dimensionFilter === (b.dimensions[0].name.startsWith("user") ? "HOST" : "F")));
});

test("Число Threads: різні форми відповіді, відсутнє — null", () => {
  assert.equal(threadsValue({ total_value: { value: 4 } }), 4);
  assert.equal(threadsValue({ values: [{ value: 2 }, { value: 3 }] }), 5);
  assert.equal(threadsValue({ link_total_values: [{ value: 1 }, { value: 6 }] }), 7);
  assert.equal(threadsValue({}), null);
});

// Мінімальна обгортка D1 над SQLite
function fakeD1() {
  const db = new DatabaseSync(":memory:");
  const prepare = (sql) => { let a = []; const o = {
    bind: (...x) => { a = x; return o; }, run: async () => db.prepare(sql).run(...a),
    first: async () => db.prepare(sql).get(...a) || null, all: async () => ({ results: db.prepare(sql).all(...a) }) }; return o; };
  return { prepare, batch: async (l) => { for (const s of l) await s.run(); }, db };
}

test("Збір: збій Threads не зупиняє Telegram, токен не потрапляє у звіт, повтор не дублює", async () => {
  const d1 = fakeD1();
  d1.db.exec("CREATE TABLE threads_state (key TEXT PRIMARY KEY, value TEXT); INSERT INTO threads_state VALUES ('access_token','SECRET')");
  let tgCalls = 0, allow = false;
  const date = new Date().toISOString().slice(0, 10);
  const opts = { date, telegram: async () => { tgCalls++; return 42; }, fetchImpl: async (u) => {
    if (!allow) return { ok: false, status: 400, json: async () => ({ error: { message: "no permission" } }) };
    const m = new URL(u).searchParams.get("metric");
    return { ok: true, json: async () => ({ data: m === "followers_count" ? [{ name: m, total_value: { value: 300 } }] : [{ name: "views", values: [{ value: 10 }] }, { name: "likes" }] }) };
  } };
  await collectSocial(d1, opts);
  let r = await socialReport(d1, 28);
  assert.equal(r.platforms.find((p) => p.platform === "telegram").followers, 42);
  assert.match(r.platforms.find((p) => p.platform === "threads").error, /no permission/);
  assert.ok(!JSON.stringify(r).includes("SECRET"));
  allow = true;
  await collectSocial(d1, opts);
  r = await socialReport(d1, 28);
  const th = r.platforms.find((p) => p.platform === "threads");
  assert.deepEqual([th.followers, th.totals.views, th.totals.likes, th.error], [300, 10, undefined, null]);
  assert.equal(tgCalls, 1);
});

test("Зміна підписників: без другого запису — null", () => {
  const f = (date, value) => ({ date, platform: "telegram", metric: "followers", value });
  assert.equal(summarize([f("2026-12-28", 10)], [])[0].followers_change, null);
  assert.equal(summarize([f("2026-12-28", 10), f("2026-12-30", 14)], [])[0].followers_change, 4);
});
