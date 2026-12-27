// Саундтрек до статті (:::soundtrack … :::), рішення Андрія Яніцького 28.12.2026.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const markdown = await import("data:text/javascript;base64," + Buffer.from(read("src/lib/markdown.js")).toString("base64"));

const MD = "До.\n\n:::soundtrack Саундтрек до статті | Patria y <b>Vida</b>\nПояснення.\n\n[youtube](https://www.youtube.com/watch?v=pP9Bto5lOEQ)\n*Підпис.*\n:::\n\nПісля.";

test("саундтрек — згорнутий блок із міткою, назвою й відео", () => {
  const html = markdown.markdownToHtml(MD);
  assert.match(html, /<details class="article-soundtrack"><summary>/);
  assert.match(html, /__label">Саундтрек до статті<\/span>/);
  assert.match(html, /Patria y &lt;b&gt;Vida&lt;\/b&gt;/);
  assert.match(html, /<figure class="article-video">.*loading="lazy"/);
  assert.match(html, /<p>Після\.<\/p>/);
  assert.doesNotMatch(html, /:::/);
});

test("саундтрек не потрапляє в анонси", () => {
  assert.equal(markdown.markdownToPlainText(MD), "До. Після.");
});
