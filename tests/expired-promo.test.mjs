import test from "node:test";
import assert from "node:assert/strict";
import { lintArticle } from "../src/lib/articleLint.js";

// Рішення Андрія Яніцького, 16.12.2026: не просуваємо анонси з минулим дедлайном;
// у «Читайте також» — довгі, постійно актуальні тексти.
const linked = new Map([
  ["anons-shkoly", { deadline: "2026-12-11", tags: ["Можливості"] }],
  ["hrant-2027", { deadline: "2027-02-01", tags: ["Можливості"] }],
  ["dovha-stattia", { deadline: null, tags: ["Статті"] }],
  ["korotka-novyna", { deadline: null, tags: ["Новини"] }]
]);
const base = (body) => ({ slug: "x", title: "Т", excerpt: "Л", tags: [], bodyMd: body });
const rules = (r) => r.issues.map(i => `${i.rule}:${i.level}`);
const now = "2026-12-16T18:00:00+02:00";

test("банер на анонс із минулим дедлайном — помилка", () => {
  const r = lintArticle(base("Лід.\n\n[Читайте також: Анонс](https://news.promedia.report/article/anons-shkoly)\n"), { linkedArticles: linked, now });
  assert.ok(rules(r).includes("expired-promo:error"));
});

test("посилання в тексті на минулий анонс — зауваження", () => {
  const r = lintArticle(base("Лід, [анонс](https://news.promedia.report/article/anons-shkoly).\n"), { linkedArticles: linked, now });
  assert.ok(rules(r).includes("expired-promo:warning"));
  assert.ok(!rules(r).includes("expired-promo:error"));
});

test("банер на чинну можливість не блокує, але радить довгий текст", () => {
  const r = lintArticle(base("Лід.\n\n[Читайте також: Грант](https://news.promedia.report/article/hrant-2027)\n"), { linkedArticles: linked, now });
  assert.ok(!rules(r).some(x => x.startsWith("expired-promo")));
  assert.ok(rules(r).includes("evergreen-promo:warning"));
});

test("банер на статтю — без зауважень про просування", () => {
  const r = lintArticle(base("Лід.\n\n[Читайте також: Стаття](https://news.promedia.report/en/article/dovha-stattia)\n"), { linkedArticles: linked, now });
  assert.ok(!rules(r).some(x => /promo/.test(x)));
});

test("без довідника перевірка не запускається (воркер)", () => {
  const r = lintArticle(base("Лід.\n\n[Читайте також: Анонс](https://news.promedia.report/article/anons-shkoly)\n"));
  assert.ok(!rules(r).some(x => /promo/.test(x)));
});
