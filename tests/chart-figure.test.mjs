import test from "node:test";
import assert from "node:assert/strict";
import { markdownToHtml } from "../src/lib/markdown.js";

test("інфографіка й карта отримують клас на всю ширину", () => {
  const html = markdownToHtml("![Інфографіка: щось](/img/news/a-uk.png)\n\nТекст\n\n![Карта Мексики](/img/news/b.png)");
  assert.equal((html.match(/article-figure--chart/g) || []).length, 2);
});

test("звичайне фото без класу інфографіки", () => {
  const html = markdownToHtml("![Протест у Мехіко](/img/news/c.jpg)");
  assert.ok(html.includes('class="article-figure"'));
  assert.ok(!html.includes("article-figure--chart"));
});
