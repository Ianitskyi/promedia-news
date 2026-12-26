import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL("../" + path, import.meta.url), "utf8");
const markdown = await import("data:text/javascript;base64," + Buffer.from(read("src/lib/markdown.js")).toString("base64"));
const MD = "До.\n\n:::fold Лист <b>ProMedia</b>\nПерший абзац.\n\n- пункт\n:::\n\n:::fold Відповідь\nДруга.\n:::\n\nПісля.";

test("Fold blocks render as closed details with escaped titles", () => {
  const html = markdown.markdownToHtml(MD);
  assert.equal((html.match(/<details class="article-fold"><summary>/g) || []).length, 2);
  assert.match(html, /<summary>Лист &lt;b&gt;ProMedia&lt;\/b&gt;<\/summary><div class="article-fold__body"><p>Перший абзац\.<\/p>\n<ul><li>пункт<\/li><\/ul><\/div><\/details>/);
  assert.match(html, /<p>Після\.<\/p>$/);
});

test("Fold blocks are left out of plain text", () => {
  assert.equal(markdown.markdownToPlainText(MD), "До. Після.");
});
