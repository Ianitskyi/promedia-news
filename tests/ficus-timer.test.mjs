import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import vm from "node:vm";

const root = new URL("../ficus-site/", import.meta.url);
const read = (p) => readFileSync(new URL(p, root), "utf8");
// Воркер імпортує cloudflare:workers, якого в Node немає: беремо чисті функції з тексту.
const src = read("worker.js").replace(/^import .*$/m, "").replace(/export class[\s\S]*$/, "").replace(/export const/g, "globalThis.x=0;const").replace(/export function/g, "function");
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
test("сторінки збігаються з генератором, ключ прибирається до аналітики", () => {
  const before = [read("public/index.html"), read("public/en/index.html")];
  execFileSync("python3", [new URL("build.py", root).pathname]);
  assert.deepEqual([read("public/index.html"), read("public/en/index.html")], before);
  for (const h of before) assert.ok(h.indexOf("FICUS_KEY") < h.indexOf("promedia-analytics.js"));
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
