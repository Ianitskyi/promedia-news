import test from "node:test";
import assert from "node:assert/strict";
import { hryvniaWithoutUsd, lintArticle } from "../src/lib/articleLint.js";

test("сума в гривнях без доларів — помилка", () => {
  assert.equal(hryvniaWithoutUsd("They spent 304 billion hryvnias online."), "304 billion hryvnias");
  assert.ok(hryvniaWithoutUsd("A fine of UAH 17 (about €0.35)."));
  assert.ok(hryvniaWithoutUsd("Paid 5 hryvnias (about $0.11).\n\nThen 900 hryvnias."));
});
test("з доларами або без суми — гаразд", () => {
  assert.equal(hryvniaWithoutUsd("They spent 304 billion hryvnias (about $6.8 billion) online."), "");
  assert.equal(hryvniaWithoutUsd("The hryvnia lost value in 2014."), "");
});
test("правило діє для файлів від 30.12.2026", () => {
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
