import test from "node:test";
import assert from "node:assert/strict";
import { hryvniaWithoutUsd, hryvniaInTitle, lintArticle } from "../src/lib/articleLint.js";
import { missesDollars, translateArticleDelta } from "../src/lib/translateDelta.js";

test("сума в гривнях без доларів — помилка", () => {
  assert.equal(hryvniaWithoutUsd("They spent 304 billion hryvnias online."), "304 billion hryvnias");
  assert.ok(hryvniaWithoutUsd("A fine of UAH 17 (about €0.35)."));
  assert.ok(hryvniaWithoutUsd("Paid 5 hryvnias (about $0.11).\n\nThen 900 hryvnias."));
});
test("з доларами або без суми — гаразд", () => {
  assert.equal(hryvniaWithoutUsd("They spent 304 billion hryvnias (about $6.8 billion) online."), "");
  assert.equal(hryvniaWithoutUsd("The hryvnia lost value in 2014."), "");
});
test("правило діє для матеріалів від 30.12.2026", () => {
  const a = { bodyMdEn: "It costs 900 hryvnias." };
  const has = file => lintArticle(a, { file }).issues.some(i => i.rule === "usd-equivalent" && i.level === "error");
  assert.equal(has("content/articles/2026-12-30-x.json"), true);
  assert.equal(has("content/articles/2026-12-16-x.json"), false);
});
test("заголовок — одразу в доларах", () => {
  const bad = titleEn => lintArticle({ titleEn }, { file: "2026-12-30-x.json" }).issues.some(i => i.rule === "usd-equivalent");
  assert.equal(bad("Ukrainians spent 304 billion hryvnias (about $6.8 billion) online"), true);
  assert.equal(bad("Ukrainians spent about $6.8 billion online"), false);
});

test("дивимося на день виходу, а не лише на дату файлу", () => {
  const has = (publishAt, file) => lintArticle({ bodyMdEn: "It costs 900 hryvnias.", publishAt }, { file }).issues.some(i => i.rule === "usd-equivalent");
  assert.equal(has("2027-01-12T07:00:00+02:00", "2026-12-29-x.json"), true);
  assert.equal(has("2026-12-30T00:30:00+02:00", "2026-12-28-x.json"), true);
  assert.equal(has("2026-12-29T23:00:00+02:00", "2026-12-28-x.json"), false);
});
test("гривні в заголовках усіма іноземними мовами", () => {
  for (const t of ["Up to UAH 2.45 million for research", "582 Millionen Hrywnja mehr", "Do 2,45 mln hrywien na badania", "582 millions de hryvnias de plus", "最大245万フリブニャ"]) assert.ok(hryvniaInTitle(t), t);
  for (const t of ["Up to $54,700 for research", "Why the hryvnia is falling", "Do 54 700 dolarów"]) assert.equal(hryvniaInTitle(t), "", t);
  assert.ok(lintArticle({ titleFr: "582 millions de hryvnias" }, { file: "2026-12-30-x.json" }).issues.some(i => i.rule === "usd-equivalent" && i.level === "error"));
});
test("долари додано лише в англійську — переклад робимо наново", async () => {
  const row = { id: 1, title: "Т", body_md: "Сума 900 гривень.", body_md_en: "It is 900 hryvnias (about $20).", title_pl: "K", body_md_pl: "To 900 hrywien." };
  assert.equal(missesDollars(row, "pl"), true);
  assert.equal(missesDollars({ ...row, body_md_pl: "To 900 hrywien (około 20 dolarów)." }, "pl"), false);
  const snap = { title: "Т", excerpt: "", body_md: row.body_md };
  const db = { prepare: () => ({ run: async () => {}, bind: () => ({ first: async () => snap }) }) };
  let calls = 0;
  const full = async () => { calls++; return { title_pl: "K", body_md_pl: "To 900 hrywien (około 20 dolarów)." }; };
  assert.equal((await translateArticleDelta(db, "pl", row, full)).mode, "full");
  assert.equal((await translateArticleDelta(db, "pl", { ...row, body_md_pl: "To 900 hrywien (około 20 dolarów)." }, full)).mode, "unchanged");
  assert.equal(calls, 1);
});
