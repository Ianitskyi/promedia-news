// Правило brand-tag (рішення Андрія Яніцького, 16.12.2026, новина про AAM/LMC):
// бренд із досьє в заголовку чи ліді без тегу блокує публікацію; деінде в тексті — лише зауваження.
import test from "node:test";
import assert from "node:assert/strict";
import { lintArticle, brandsWithoutTag } from "../src/lib/articleLint.js";

const base = {
  slug: "x", title: "Медійні асоціації США допоможуть видавцям",
  excerpt: "Лід.",
  bodyMd: "Alliance for Audited Media і Local Media Consortium створюють робочу групу.\n\nПідтримку обіцяє IAB Tech Lab.\n\n---\n\n*Фото: PxHere, CC0.*\n\n*Текст підготовлено за допомогою ШІ.*",
  tags: ["Пресреліз"]
};

test("бренд у ліді без тегу — помилка", () => {
  const r = lintArticle(base, { file: "2026-12-16-x.json" });
  const errs = r.issues.filter(i => i.rule === "brand-tag" && i.level === "error");
  assert.equal(errs.length, 1);
  assert.match(errs[0].fragment, /Alliance for Audited Media/);
});

test("бренд лише в тексті — зауваження, не помилка", () => {
  const w = brandsWithoutTag(base);
  assert.deepEqual(w.body, ["IAB Tech Lab"]);
});

test("з тегами помилки немає", () => {
  const a = { ...base, tags: ["Пресреліз", "Alliance for Audited Media", "Local Media Consortium", "IAB Tech Lab"] };
  assert.equal(lintArticle(a, { file: "2026-12-16-x.json" }).issues.filter(i => i.rule === "brand-tag").length, 0);
});

test("старі новини — лише зауваження", () => {
  const r = lintArticle(base, { file: "2026-12-01-x.json" });
  assert.equal(r.issues.filter(i => i.rule === "brand-tag" && i.level === "error").length, 0);
});
