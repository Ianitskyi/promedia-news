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
