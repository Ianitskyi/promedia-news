import test from "node:test";
import assert from "node:assert/strict";
import { markNewsLead } from "../src/lib/render.js";

test("лід новини виділяється, решта абзаців — ні", () => {
  assert.equal(markNewsLead("<p>Лід.</p>\n<p>Далі.</p>", ["Новини"]), '<p class="article-lead">Лід.</p>\n<p>Далі.</p>');
});
test("примітку «Оновлено» пропускаємо", () => {
  assert.equal(markNewsLead("<p><em>Оновлено 30 грудня.</em></p>\n<p>Лід.</p>", ["Новини"]), '<p><em>Оновлено 30 грудня.</em></p>\n<p class="article-lead">Лід.</p>');
});
test("статті й блоги не змінюємо", () => {
  assert.equal(markNewsLead("<p>Сцена.</p>", ["Статті"]), "<p>Сцена.</p>");
  assert.equal(markNewsLead("<p>Думка.</p>", ["Блоги"], true), "<p>Думка.</p>");
});
