import test from "node:test";
import assert from "node:assert/strict";
import { pickPopular } from "../src/routes/public.js";
import { renderArticlePage } from "../src/lib/render.js";

const mk = id => ({ id, slug: "s" + id, title: "Новина " + id });

test("seven most-read of the month, current article excluded", () => {
  const r = pickPopular([1, 2, 3, 4, 5, 6, 7, 8].map(mk), 2);
  assert.equal(r.period, "month");
  assert.deepEqual(r.items.map(a => a.id), [1, 3, 4, 5, 6, 7, 8]);
});

test("aside shows the month label and at most seven items", () => {
  const article = { id: 99, slug: "x", title: "X", body_md: "Текст", published_at: "2026-12-06T10:00:00Z", tags: "[]" };
  const html = renderArticlePage({ article, lang: "uk", baseUrl: "https://news.promedia.report", popularArticles: pickPopular([1, 2, 3, 4, 5, 6, 7, 8, 9].map(mk), null) });
  assert.match(html, /Найчитаніше за місяць/);
  const block = html.slice(html.indexOf("article-aside-popular"), html.indexOf("</ol>"));
  assert.equal((block.match(/<li>/g) || []).length, 7);
});
