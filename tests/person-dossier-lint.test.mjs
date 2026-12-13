import test from "node:test";
import assert from "node:assert/strict";
import { lintArticle, personTagsWithoutDossier } from "../src/lib/articleLint.js";

const base = {
  excerpt: "Лід.",
  bodyMd: "Короткий лід новини.\n\n==Фраза.==\n\n---\n\n*Фото: ProMedia.*\n\n*Цей текст згенеровано автоматично.*",
  tags: ["Новини"],
};

test("тег-ім'я без досьє — помилка для нових новин", () => {
  const r = lintArticle({ ...base, tags: ["Новини", "Іван Невідомченко"], publishAt: "2026-12-20T07:00:00+02:00" });
  assert.ok(r.issues.some(i => i.rule === "person-dossier" && i.level === "error"));
});

test("для старих новин — лише зауваження", () => {
  const r = lintArticle({ ...base, tags: ["Новини", "Іван Невідомченко"], publishAt: "2026-12-01T07:00:00+02:00" });
  assert.ok(r.issues.some(i => i.rule === "person-dossier" && i.level === "warning"));
});

test("людина з досьє і не-люди не спрацьовують", () => {
  assert.deepEqual(personTagsWithoutDossier(["Іван Магуряк", "Українське Радіо", "Суспільне Мовлення", "Новини"]), []);
});
