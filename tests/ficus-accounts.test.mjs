// «Редакційний фікус» з акаунтами ПроМедіа (02.01.2027): ролі, приватність учасника, запрошення, перенесення старих записів.
// Рішення Андрія Яніцького: дві ролі — керівник бачить усіх і ставки, учасник лише свої години й загальний час проєкту, без грошей.
import test from "node:test";
import assert from "node:assert/strict";
import { AccountMethods, handleApi, handleAuth, cleanSettings } from "../ficus-site/account.js";

function world() {
  const objs = new Map();
  const stub = (name) => {
    if (!objs.has(name)) {
      const m = new Map(), o = Object.create(AccountMethods);
      o.ctx = { storage: {
        get: async (k) => structuredClone(m.get(k)),
        put: async (k, v) => (typeof k === "string" ? m.set(k, structuredClone(v)) : Object.entries(k).forEach(([a, b]) => m.set(a, structuredClone(b)))),
        delete: async (k) => [k].flat().forEach((x) => m.delete(x)),
        deleteAll: async () => m.clear(),
        list: async ({ prefix } = {}) => new Map([...m].filter(([k]) => !prefix || k.startsWith(prefix)).sort().map(([k, v]) => [k, structuredClone(v)])),
      } };
      objs.set(name, o);
    }
    return objs.get(name);
  };
  const env = { FICUS: { idFromName: (n) => n, get: (n) => stub(n) }, FICUS_DEV_LOGIN: "true", FICUS_ACCOUNTS_ENABLED: "false" };
  const legacy = new Map();
  const legacyRead = async (key) => legacy.get(key) || null;
  async function login(u) {
    const url = new URL(`http://localhost/auth/dev?u=${u}&return=/`);
    const r = await handleAuth(new Request(url), env, url);
    return r.headers.get("set-cookie").split(";")[0];
  }
  function as(cookie) {
    return async (path, body, method) => {
      const url = new URL("http://localhost/api/" + path);
      const req = new Request(url, { method: method || (body ? "POST" : "GET"), headers: { cookie: cookie || "", "content-type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const r = await handleApi(req, env, url, legacyRead);
      return { status: r.status, body: await r.json() };
    };
  }
  return { env, login, as, legacy };
}
const E = (start, min, note = "") => ["e" + start, { start, ms: min * 60000, note }];
const T0 = Date.UTC(2027, 0, 2, 9);
const range = `from=${T0 - 864e5}&to=${T0 + 864e5}`;

test("без входу API відповідає 401, а вхід для перевірки не працює, коли справжній вхід увімкнено", async () => {
  const w = world();
  assert.equal((await w.as("")("me")).status, 401);
  const url = new URL("http://localhost/auth/dev?u=x");
  const r = await handleAuth(new Request(url), { ...w.env, FICUS_ACCOUNTS_ENABLED: "true" }, url);
  assert.ok(!r || !String(r.headers.get("set-cookie") || "").includes("pm_ficus="));
  const r2 = await handleAuth(new Request(url), { ...w.env, FICUS_DEV_LOGIN: undefined }, url);
  assert.ok(!r2 || !String(r2.headers.get("set-cookie") || "").includes("pm_ficus="));
});

test("два проєкти, перемикання й облік окремо та разом", async () => {
  const w = world(), me = w.as(await w.login("andrii"));
  const a = (await me("projects", { name: "Грант", rate: 300, cur: "₴" })).body;
  const b = (await me("projects", { name: "Новини" })).body;
  assert.match(a.link, /#join=[a-z0-9]{24}\.[a-z0-9]{24}$/);
  await me(`projects/${a.id}/entries`, { ops: [E(T0, 90), E(T0 + 2 * 36e5, 30)] });
  await me(`projects/${b.id}/entries`, { ops: [E(T0 + 36e5 * 1.6, 20)] });
  const all = (await me(`mine?${range}`)).body.projects;
  const sum = (p) => p.items.reduce((s, x) => s + x.ms, 0) / 60000;
  assert.deepEqual(all.map((p) => [p.name, sum(p)]).sort(), [["Грант", 120], ["Новини", 20]]);
  assert.equal((await me("me")).body.projects.length, 2);
});

test("учасник бачить лише свої години й загальний час, без ставок і чужих записів", async () => {
  const w = world(), boss = w.as(await w.login("boss")), olena = w.as(await w.login("olena"));
  const p = (await boss("projects", { name: "Грант", rate: 500 })).body;
  const [, inv] = p.link.split("#join=")[1].split(".");
  assert.equal((await olena(`join?id=${p.id}&invite=${inv}`)).body.name, "Грант");
  assert.equal((await olena("join", { id: p.id, invite: "wrong" + inv.slice(5) })).status >= 400, true);
  assert.equal((await olena("join", { id: p.id, invite: inv })).status, 200);
  await boss(`projects/${p.id}/entries`, { ops: [E(T0, 60, "секретна нотатка керівника")] });
  await olena(`projects/${p.id}/entries`, { ops: [E(T0 + 36e5, 30, "інтерв'ю")] });
  const mine = (await olena(`projects/${p.id}?${range}`)).body, text = JSON.stringify(mine);
  assert.equal(mine.role, "member");
  assert.equal(mine.items.length, 1); assert.equal(mine.items[0].note, "інтерв'ю");
  assert.equal(mine.totalMs, 90 * 60000); assert.equal(mine.people, 2);
  for (const bad of ["секретна", "500", "rate", "members", "log", "pending", "boss@"]) assert.equal(text.includes(bad), false, bad);
  // керівник бачить усіх і суми
  const rep = (await boss(`projects/${p.id}?${range}`)).body;
  assert.equal(rep.role, "admin"); assert.equal(rep.items.length, 2); assert.equal(rep.members.length, 2);
  assert.ok(rep.items.every((x) => x.rate === 500));
  // учасник не може керувати проєктом
  for (const op of [{ op: "rate", m: "x", rate: 1 }, { op: "invite" }, { op: "delete" }, { op: "rename", name: "Мій" }]) assert.equal((await olena(`projects/${p.id}`, op)).status, 403, op.op);
});

test("зміни учасника видно керівнику в історії, видалений запис позначено, а не стерто", async () => {
  const w = world(), boss = w.as(await w.login("boss")), olena = w.as(await w.login("olena"));
  const p = (await boss("projects", { name: "Грант" })).body, [, inv] = p.link.split("#join=")[1].split(".");
  await olena("join", { id: p.id, invite: inv });
  await olena(`projects/${p.id}/entries`, { ops: [E(T0, 30)] });
  await olena(`projects/${p.id}/entries`, { ops: [E(T0, 240)] });
  await olena(`projects/${p.id}/entries`, { ops: [["e" + T0, null]] });
  const rep = (await boss(`projects/${p.id}?${range}`)).body;
  assert.equal(rep.items.length, 1); assert.equal(rep.items[0].del, true);
  assert.ok(rep.log.length >= 1 && rep.log[0].h.length >= 2);
});

test("запрошення поштою видно людині після входу; ставка може змінити й старі записи", async () => {
  const w = world(), boss = w.as(await w.login("boss")), olena = w.as(await w.login("olena"));
  const p = (await boss("projects", { name: "Грант", rate: 100 })).body;
  const sent = (await boss(`projects/${p.id}`, { op: "mail", email: "olena@example.com" })).body;
  assert.equal(sent.mailed, false); // ключа Resend немає — лист не йде, але запрошення лишається
  const inv = (await olena("me")).body.invites;
  assert.equal(inv.length, 1); assert.equal(inv[0].name, "Грант");
  await olena("join", { id: inv[0].pid, invite: inv[0].invite });
  assert.equal((await olena("me")).body.invites.length, 0);
  await olena(`projects/${p.id}/entries`, { ops: [E(T0, 60)] });
  const rep = (await boss(`projects/${p.id}?${range}`)).body, m = rep.members.find((x) => x.role !== "admin");
  await boss(`projects/${p.id}`, { op: "rate", m: m.id, rate: 200, past: false });
  assert.equal((await boss(`projects/${p.id}?${range}`)).body.items[0].rate, 100);
  await boss(`projects/${p.id}`, { op: "rate", m: m.id, rate: 200, past: true });
  assert.equal((await boss(`projects/${p.id}?${range}`)).body.items[0].rate, 200);
});

test("прибраний учасник більше не бачить проєкт, а його години лишаються у звіті", async () => {
  const w = world(), boss = w.as(await w.login("boss")), olena = w.as(await w.login("olena"));
  const p = (await boss("projects", { name: "Грант" })).body, [, inv] = p.link.split("#join=")[1].split(".");
  await olena("join", { id: p.id, invite: inv });
  await olena(`projects/${p.id}/entries`, { ops: [E(T0, 45)] });
  const m = (await boss(`projects/${p.id}?${range}`)).body.members.find((x) => x.role !== "admin");
  await boss(`projects/${p.id}`, { op: "remove", m: m.id });
  assert.equal((await olena(`projects/${p.id}?${range}`)).status, 403);
  assert.equal((await olena(`projects/${p.id}/entries`, { ops: [E(T0 + 36e5, 10)] })).status, 403);
  assert.equal((await boss(`projects/${p.id}?${range}`)).body.items.length, 1);
});

test("старі записи з посилання переносяться в акаунт один раз", async () => {
  const w = world(), me = w.as(await w.login("andrii")), key = "a".repeat(24);
  w.legacy.set(key, { rev: 3, docs: { state: { projects: [{ id: "p1", name: "Книжка", rate: 250 }, { id: "p2", name: "Подкаст" }, { id: "p3", name: "Спільний", team: "g1" }] }, ["e" + T0]: { pid: "p1", start: T0, ms: 36e5, note: "розділ 1" }, ["e" + (T0 + 5e6)]: { pid: "p2", start: T0 + 5e6, ms: 18e5 } } });
  const r = (await me("import", { key })).body;
  assert.equal(r.projects, 2); assert.equal(r.entries, 2);
  assert.equal((await me("import", { key })).body.already, true);
  const all = (await me(`mine?${range}`)).body.projects;
  assert.deepEqual(all.map((p) => p.name).sort(), ["Книжка", "Подкаст"]);
});

test("налаштування: нагадування кожні 50 хв за замовчуванням, чужі значення відкидаються", () => {
  assert.equal(cleanSettings({}).remind, 50);
  assert.equal(cleanSettings({}).brk, 10);
  assert.equal(cleanSettings({ remind: 7, brk: 999, evil: 1 }).remind, 50);
  assert.equal("evil" in cleanSettings({ evil: 1 }), false);
  assert.equal(cleanSettings({ remind: 0 }).remind, 0);
});
