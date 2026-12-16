import test from "node:test";
import assert from "node:assert/strict";
import { AUTO_RULES } from "../src/data/auto-rules.js";
import { lintArticle, autoRuleMatch } from "../src/lib/articleLint.js";
import { classify, renderLessons, weekOf, categoryIds } from "../scripts/lib/lessons.mjs";
import { validateRule } from "../scripts/learn.mjs";
import { conflicts, nextSlot, kyivIso, kyivParts } from "../scripts/schedule-check.mjs";

test("кожне самонавчене правило проходить власні приклади", () => {
  for (const r of AUTO_RULES) {
    assert.deepEqual(validateRule(r, AUTO_RULES.filter(x => x !== r), { recheck: true }), [], r.id);
    assert.ok(categoryIds().includes(r.category), r.id);
  }
});

test("validateRule відхиляє правило, що спрацьовує на хорошому прикладі", () => {
  const r = { id: "auto-test", category: "translation", level: "error", fields: ["bodyMdEn"], pattern: "Kyiv",
    message: "x", why: "y", examples: { bad: ["Kyiv"], good: ["in Kyiv"] } };
  assert.ok(validateRule(r).some(e => e.includes("хибно")));
});

test("validateRule не дає перезаписати наявне правило", () => {
  const r = { ...AUTO_RULES[0] };
  assert.ok(validateRule(r).some(e => e.includes("уже є")));
});

test("лінтер застосовує самонавчені правила й пропускає посилання та лапки", () => {
  const issues = lintArticle({ slug: "t", bodyMdCrh: "Kiyevde toplandılar" }).issues.map(i => i.rule);
  assert.ok(issues.includes("auto-crh-kyiv"));
  const r = AUTO_RULES.find(x => x.id === "auto-crh-kyiv");
  assert.equal(autoRuleMatch(r, { bodyMdCrh: "[maqale](https://example.com/Kiyev)" }), null);
  assert.equal(autoRuleMatch(r, { bodyMdCrh: "«Kiyev» gazetası" }), null);
});

test("виняток lintExceptions знімає самонавчене правило", () => {
  const rep = lintArticle({ slug: "t", bodyMdCrh: "Kiyevde", lintExceptions: [{ rule: "auto-crh-kyiv", why: "цитата" }] });
  assert.ok(!rep.issues.some(i => i.rule === "auto-crh-kyiv"));
});

test("класифікація зауважень рецензента", () => {
  assert.equal(classify("Контекст обов'язковий"), "context");
  assert.equal(classify("Завжди копаємо до першого джерела"), "first-source");
  assert.equal(classify("Джерело називаємо в реченні з посиланням на цих словах"), "source-link");
  assert.equal(classify("щось зовсім інше"), null);
});

test("LESSONS.md рахує категорії за 30 днів", () => {
  const ev = [
    { date: "2026-12-15", slug: "a", source: "review", category: "context", wrong: "ІМІ", right: "Інститут масової інформації" },
    { date: "2026-12-14", slug: "b", source: "review", category: "context", wrong: "НСЖУ", right: "" },
    { date: "2026-10-01", slug: "c", source: "review", category: "names", wrong: "старе", right: "" },
    { date: "2026-12-16", slug: "d", source: "qa", category: "translation", wrong: "Kiyev", right: "Kyiv" },
  ];
  const md = renderLessons(ev, { today: "2026-12-16", reviewsPerWeek: { "2026-12-14": 2 } });
  assert.match(md, /Бракує контексту — 2×/);
  assert.doesNotMatch(md, /Імена й посади людей/);
  assert.match(md, /знайдені після публікації/);
  assert.equal(weekOf("2026-12-16"), "2026-12-14");
});

test("розклад: пауза менше години, ніч без urgent, два великі за день", () => {
  const now = Date.parse("2026-12-16T12:00:00+02:00");
  const items = [
    { slug: "a", t: Date.parse("2026-12-17T09:00:00+02:00"), urgent: false, big: false },
    { slug: "b", t: Date.parse("2026-12-17T09:30:00+02:00"), urgent: false, big: false },
    { slug: "c", t: Date.parse("2026-12-17T02:45:00+02:00"), urgent: false, big: false },
    { slug: "d", t: Date.parse("2026-12-18T03:00:00+02:00"), urgent: true, big: false },
    { slug: "e", t: Date.parse("2026-12-19T07:00:00+02:00"), urgent: false, big: true },
    { slug: "f", t: Date.parse("2026-12-19T15:00:00+02:00"), urgent: false, big: true },
  ];
  const c = conflicts(items, now);
  assert.ok(c.some(x => x.kind === "gap" && x.slug === "b"));
  assert.ok(!c.some(x => x.kind === "gap" && x.slug === "a"));
  assert.ok(c.some(x => x.kind === "night" && x.slug === "c"));
  assert.ok(!c.some(x => x.slug === "d"));
  assert.ok(c.some(x => x.kind === "big"));
});

test("розклад: найближче вільне вікно", () => {
  const items = [{ slug: "a", t: Date.parse("2026-12-17T07:00:00+02:00"), big: true }];
  assert.equal(kyivIso(nextSlot(items, Date.parse("2026-12-17T01:10:00+02:00"))), "2026-12-17T08:00:00+02:00");
  assert.equal(kyivIso(nextSlot(items, Date.parse("2026-12-17T01:10:00+02:00"), { big: true })), "2026-12-18T07:00:00+02:00");
  assert.equal(kyivParts(Date.parse("2027-07-01T07:00:00+03:00")).hour, 7);
  assert.equal(kyivIso(Date.parse("2027-07-01T07:00:00+03:00")), "2027-07-01T07:00:00+03:00");
});

import { checkSelfCheck, checkInfographicSources } from "../scripts/lib/proofGates.mjs";
import { todaySummary, reviewFeedback, topCategories } from "../scripts/lib/lessons.mjs";

const ART = {
  title: "МКС видав ордер",
  bodyMd: "**Міжнародний кримінальний суд (МКС)** у Гаазі видав ордер, [повідомив суд](https://icc.example/a). Рішення ухвалили 17 березня 2023 року, [пише Укрінформ](https://ukrinform.example/b).",
};
const TOP = ["context", "first-source"];
const good = [
  { lesson: "fact-sources", evidence: "Дата 17 березня 2023 — https://icc.example/a ; ордер — https://ukrinform.example/b" },
  { lesson: "context", evidence: "Пояснив абревіатуру при першій згадці: «Міжнародний кримінальний суд (МКС) у Гаазі»" },
  { lesson: "first-source", evidence: "Факт про ордер — із сайту самого суду https://icc.example/a, а не з переказу" },
];

test("selfCheck: правдивий доказ проходить", () => {
  assert.deepEqual(checkSelfCheck({ ...ART, selfCheck: good }, TOP), []);
});

test("selfCheck: без пункту, вигадана цитата, відписка й чуже посилання не проходять", () => {
  assert.match(checkSelfCheck({ ...ART }, TOP)[0], /немає selfCheck/);
  const errs = checkSelfCheck({ ...ART, selfCheck: [
    good[0],
    { lesson: "context", evidence: "Пояснив абревіатуру: «Європейський суд з прав людини у Страсбурзі»" },
    { lesson: "first-source", evidence: "перевірено" },
  ] }, [...TOP, "names"]);
  assert.ok(errs.some(e => /цитати немає в тексті/.test(e)));
  assert.ok(errs.some(e => /відписка/.test(e)));
  assert.ok(errs.some(e => /names/.test(e)));
  const e2 = checkSelfCheck({ ...ART, selfCheck: [{ lesson: "fact-sources", evidence: "Усе з першоджерел, наприклад https://other.example/x і далі за списком" }, good[1], good[2]] }, TOP);
  assert.ok(e2.some(e => /посилання немає в тексті/.test(e)));
});

test("інфографіка без реєстру джерел блокується, з реєстром — ні", () => {
  assert.ok(checkInfographicSources({ bodyMd: "![x](/img/news/nova-khronolohiia-uk.png)" }).length);
  assert.deepEqual(checkInfographicSources({ bodyMd: "![x](/img/news/samar-pravo-tot-khronolohiia-uk.png)" }), []);
});

test("уроки: зворотний зв'язок після перевірки, підсумок дня, п'ятірка", () => {
  const ev = [
    { date: "2026-12-16", slug: "a", file: "a-p1.json", source: "review", category: "context", wrong: "МКС" },
    { date: "2026-12-10", slug: "b", file: "b-p1.json", source: "review", category: "context", wrong: "ІМІ" },
    { date: "2026-12-16", slug: "a", file: "a-p1.json", source: "review", category: "fact-doubtful", wrong: "усі" },
    { date: "2026-12-16", slug: "c", source: "editor", category: "fact-wrong", wrong: "1864 — Перша", right: "1864" },
  ];
  assert.match(reviewFeedback(ev, "a-p1.json", { today: "2026-12-16" }), /повтор \(1×/);
  assert.match(reviewFeedback(ev, "a-p1.json", { today: "2026-12-16" }), /вперше — категорія «з першого разу»/);
  const day = todaySummary(ev, { today: "2026-12-16", ruleCommits: ["Правило: жодного факту з пам'яті"] });
  assert.match(day, /Чого навчився сьогодні/);
  assert.match(day, /1864 — Перша/);
  assert.match(day, /жодного факту з пам'яті/);
  assert.deepEqual(topCategories(ev, "2026-12-16").slice(0, 2), ["context", "fact-doubtful"]);
});
