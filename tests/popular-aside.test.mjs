import test from "node:test";
import assert from "node:assert/strict";
import { pickPopular } from "../src/routes/public.js";
import { renderArticlePage } from "../src/lib/render.js";

const now = Date.parse("2026-12-07T12:00:00Z");
const day = 24 * 60 * 60 * 1000;
const mk = (id, daysAgo) => ({ id, slug: "s" + id, title: "Новина " + id, published_at: new Date(now - daysAgo * day).toISOString() });

test("week list when at least five fresh items, max 7, current excluded", () => {
  const list = [mk(1, 1), mk(2, 2), mk(3, 20), mk(4, 3), mk(5, 4), mk(6, 5), mk(7, 6), mk(8, 1), mk(9, 2), mk(10, 3)];
  const r = pickPopular(list, 2, now);
  assert.equal(r.period, "week");
  assert.equal(r.items.length, 7);
  assert.ok(!r.items.some(a => a.id === 2 || a.id === 3));
});

test("falls back to month when the week is thin", () => {
  const r = pickPopular([mk(1, 1), mk(2, 10), mk(3, 12), mk(4, 2), mk(5, 20)], null, now);
  assert.equal(r.period, "month");
  assert.equal(r.items.length, 5);
});

test("aside label matches the period", () => {
  const article = { id: 99, slug: "x", title: "X", body_md: "Текст", published_at: "2026-12-06T10:00:00Z", tags: "[]" };
  const week = renderArticlePage({ article, lang: "uk", baseUrl: "https://news.promedia.report", popularArticles: { period: "week", items: [mk(1, 1)] } });
  assert.match(week, /Найчитаніше за тиждень/);
  const month = renderArticlePage({ article, lang: "uk", baseUrl: "https://news.promedia.report", popularArticles: { period: "month", items: [mk(1, 1)] } });
  assert.match(month, /Найчитаніше за місяць/);
});
