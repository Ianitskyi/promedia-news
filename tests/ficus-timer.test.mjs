import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import vm from "node:vm";

const root = new URL("../ficus-site/", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
// Воркер імпортує cloudflare:workers, якого в Node немає: беремо чисті функції з тексту.
const src = read("worker.js").replace(/^import .*$/gm, "").replace(/^Object\.assign\(.*$/m, "").replace(/export class[\s\S]*$/, "").replace(/export const/g, "globalThis.x=0;const").replace(/export function/g, "function");
const { clean, bonusOf } = vm.runInNewContext(src + ";({clean,bonusOf})", { Response });
const plain = (v) => JSON.parse(JSON.stringify(v));

test("записи: зайві поля відкидаються, розміри обмежені", () => {
  const e = plain(clean("e1700000000000", { pid: "p1", start: 1700000000000, ms: 9e12, full: 1, note: "я".repeat(500), evil: "x" }));
  assert.equal(e.ms, 864e5); assert.equal(e.note.length, 200); assert.equal("evil" in e, false);
  assert.equal(clean("e1700000000000", null), null);
  for (const [k, v] of [["state", null], ["x1", {}], ["e1", { ms: 1, start: 1 }], ["e1700000000000", { ms: 0, start: 1 }], ["state", { projects: [] }], ["__proto__", {}]]) assert.equal(clean(k, v), undefined, k);
});
test("налаштування: межі й невідома фаза", () => {
  const s = plain(clean("state", { work: 999, projects: [{ id: "p1", name: "Новини" }], run: { phase: "hack" } }));
  assert.equal(s.work, 180); assert.equal(s.brk, 5); assert.equal(s.run, null);
});
test("розмір фікуса зі старої гри зберігається", () => assert.deepEqual([0, 1, 2, 4, 6, 7, 90].map(bonusOf), [0, 0, 3, 10, 10, 25, 25]));
test("сторінки збігаються з генератором, ключ і запрошення прибираються з адреси до аналітики", () => {
  const before = [read("public/index.html"), read("public/en/index.html")];
  execFileSync("python3", [new URL("build.py", root).pathname]);
  assert.deepEqual([read("public/index.html"), read("public/en/index.html")], before);
  for (const h of before) { const i = h.indexOf("history.replaceState"); assert.ok(i > 0 && i < h.indexOf("promedia-analytics.js")); }
});
test("англійський і український тексти мають однаковий набір", () => {
  const [, en, uk] = read("public/app.js").match(/const T = EN \? (\{[\s\S]*?\n\}) : (\{[\s\S]*?\n\});/);
  const keys = (o) => Object.keys(vm.runInNewContext(`(${o})`)).sort();
  assert.deepEqual(keys(en), keys(uk));
});
test("режим без ліміту проходить через сервер без втрат", () => {
  const s = plain(clean("state", { mode: "free", projects: [{ id: "p1", name: "Новини" }], run: { phase: "free", pid: "p1", start: 5, len: 0, ok: 72e5 } }));
  assert.equal(s.mode, "free"); assert.equal(s.run.phase, "free"); assert.equal(s.run.ok, 72e5);
  assert.equal(clean("e1700000000000", { pid: "p1", start: 1, ms: 6e6, free: true }).free, true);
  assert.equal(clean("e1700000000000", { pid: "p1", start: 1, ms: 6e6, rate: 300 }).rate, 300);
});

let teamOf;
function team() {
  const full = read("worker.js").replace(/^import .*$/gm, "").replace(/^Object\.assign\(.*$/m, "").replace(/export default[\s\S]*$/, "").replace(/export /g, "").replace("extends DurableObject", "");
  const { Ficus, teamBody } = vm.runInNewContext(full + ";({Ficus,teamBody})", { Response, crypto });
  const m = new Map(), f = new Ficus();
  f.ctx = { storage: {
    get: async (k) => structuredClone(m.get(k)), deleteAll: async () => m.clear(), delete: async (k) => [k].flat().forEach((x) => m.delete(x)),
    put: async (k, v) => (typeof k === "string" ? m.set(k, structuredClone(plain(v))) : Object.entries(plain(k)).forEach(([a, b]) => m.set(a, b))),
    list: async ({ prefix }) => new Map([...m].filter(([k]) => k.startsWith(prefix)).sort().map(([k, v]) => [k, structuredClone(v)])),
  } };
  teamOf = teamBody;
  return { f, go: (b) => f.team(teamBody(b)) };
}
// Правило Андрія Яніцького (28.12.2026): учасник не бачить інших людей і грошей керівника.
test("спільний проєкт: учасник отримує лише своє, керівник — усе", async () => {
  const { f, go } = team(), teamBody = teamOf;
  const e = (note) => ({ pid: "p1", start: 1700000000000, ms: 36e5, rate: 12345, note });
  const boss = await f.found(teamBody({ name: "Грант", who: "Керівник", rate: 900 }));
  await go({ op: "def", token: boss.token, rate: 300 });
  const a = await go({ op: "join", invite: boss.invite, who: "Олена" }), b = await go({ op: "join", invite: boss.invite, who: "Марко" });
  await go({ op: "push", token: boss.token, ops: [["e1700000000001", e("таємниця керівника")]] });
  await go({ op: "push", token: b.token, ops: [["e1700000000002", e("таємниця Марка")]] });
  const v = plain(await go({ op: "push", token: a.token, ops: [["e1700000000003", e("моє")]] }));
  assert.deepEqual(v, { name: "Грант", owner: "Керівник", cur: "₴", rate: 300, rates: { e1700000000003: 300 } });
  for (const op of ["report", "rate", "remove", "rename", "invite", "def"]) assert.equal((await go({ op, token: a.token, name: "x", m: "me" })).error, "denied", op);
  for (const token of ["", boss.invite, "undefined"]) assert.equal((await go({ op: "view", token })).error, "denied");
  assert.deepEqual(plain(await go({ op: "peek", invite: boss.invite })), { name: "Грант", owner: "Керівник" });
  const r = plain(await go({ op: "report", token: boss.token }));
  assert.equal(r.items.length, 3); assert.ok(r.members.every((x) => !("token" in x)));
  // Видалене учасником лишається в керівника (рішення 28.12.2026), прибрати може тільки він.
  const items = async () => plain(await go({ op: "report", token: boss.token })).items, oid = r.members.find((x) => x.who === "Олена").id, k = "e1700000000003";
  const seen = plain(await go({ op: "push", token: a.token, ops: [[k, null]] }));
  assert.deepEqual(seen.rates, {});
  assert.deepEqual((await items()).filter((x) => x.m === oid).map((x) => [x.ms, x.rate, x.note, x.del]), [[36e5, 300, "моє", true]]);
  assert.equal((await go({ op: "drop", token: a.token, m: oid, k })).error, "denied");
  await go({ op: "leave", token: a.token, erase: true });
  assert.equal((await items()).length, 3); assert.equal((await go({ op: "view", token: a.token })).error, "denied");
  const mk = r.members.find((x) => x.who === "Марко").id;
  await go({ op: "drop", token: boss.token, m: mk, k: "e1700000000002" }); assert.equal((await items()).length, 3); // невидалене не прибрати
  await go({ op: "drop", token: boss.token, m: oid, k }); assert.equal((await items()).length, 2);
  await go({ op: "remove", token: boss.token, m: r.members.find((x) => x.who === "Марко").id });
  assert.equal((await go({ op: "view", token: b.token })).error, "denied");
});

test("закритий спільний проєкт іде в архів, а не видаляється", async () => {
  const s = plain(clean("state", { projects: [{ id: "p1", name: "Грант", off: true, team: { id: "a".repeat(24), token: "b".repeat(24), admin: true, arch: true } }] }));
  assert.equal(s.projects[0].team.arch, true);
  const { f, go } = team(), e = (start) => ({ pid: "p1", start, ms: 36e5 });
  const boss = await f.found(teamOf({ name: "Грант", who: "Керівник" })), a = await go({ op: "join", invite: boss.invite, who: "Олена" });
  await go({ op: "push", token: a.token, ops: [["e1700000000001", e(1700000000001)]] });
  assert.equal((await go({ op: "archive", token: a.token })).error, "denied");
  assert.equal((await go({ op: "archive", token: boss.token })).arch, true);
  assert.equal((await go({ op: "join", invite: boss.invite, who: "Х" })).error, "invite");
  const late = Date.now() + 6e4; // офлайн-запис до закриття приймаємо, пізніший ні
  assert.equal((await go({ op: "push", token: a.token, ops: [["e1700000000002", e(1700000000002)], [`e${late}`, e(late)]] })).arch, true);
  const r = plain(await go({ op: "report", token: boss.token })); assert.equal(r.arch, true); assert.equal(r.items.length, 2);
  assert.equal((await go({ op: "reopen", token: boss.token })).arch, undefined);
  assert.ok((await go({ op: "join", invite: boss.invite, who: "Х" })).token);
});

test("спільний проєкт: керівник бачить історію змін запису", async () => {
  const { f, go } = team(), k = "e1700000000001", e = (ms, note) => ({ pid: "p1", start: 1700000000001, ms, note });
  const boss = await f.found(teamOf({ name: "Грант", who: "Керівник" })), a = await go({ op: "join", invite: boss.invite, who: "Олена" });
  const put = (v) => go({ op: "push", token: a.token, ops: [[k, v]] }), rep = async (x = {}) => plain(await go({ op: "report", token: boss.token, ...x }));
  await put(e(108e5, "")); await put(e(108e5, "Інтерв’ю")); await put(e(108e5, "Інтерв’ю"));
  assert.equal((await rep()).items[0].h, undefined); // перша нотатка й повторне надсилання — не правки
  await put(e(36e5, "Інтерв’ю")); await put(e(36e5, "Текст")); await put(null); await put(null);
  const view = plain(await put(e(36e5, "Текст"))); assert.ok(!JSON.stringify(view).includes("Інтерв"));
  const i = (await rep()).items[0];
  assert.deepEqual(i.h.map((x) => [x.ms, x.note, x.act]), [[108e5, "Інтерв’ю", undefined], [36e5, "Інтерв’ю", undefined], [36e5, "Текст", "del"], [36e5, "Текст", "back"]]);
  assert.equal(i.del, undefined);
  const now = await rep({ from: Date.now() - 6e4 }); assert.equal(now.items.length, 0); assert.equal(now.log.length, 1); // давній запис змінили сьогодні
});
