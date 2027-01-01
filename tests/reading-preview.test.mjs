import test from "node:test";
import assert from "node:assert/strict";
import { renderHomepage } from "../src/lib/render.js";
import { withReadingBlock } from "../src/lib/readingPreview.js";

const articles = Array.from({ length: 30 }, (_, i) => ({
  id: i + 1, slug: `n-${i}`, title: `Новина ${i}`, excerpt: "Опис", tags: '["Новини"]',
  card_style: i === 0 ? "hero" : "auto", cover_image_url: "/img/a.jpg",
  published_at: new Date(Date.UTC(2026, 11, 30, 12) - i * 3600000).toISOString()
}));

test("«Що читаємо»: на головній блоку немає, у перегляді він є для комп'ютера й телефона", () => {
  const home = renderHomepage({ articles, lang: "uk", baseUrl: "https://news.promedia.report" });
  assert.doesNotMatch(home, /class="reading"/);
  const html = withReadingBlock(home);
  const grid = html.slice(html.search(/class="[^"]*restored-feed/));
  const cells = [...grid.matchAll(/class="mosaic-cell[^"]*"/g)].map(m => m[0]);
  assert.match(cells[2], /reading-cell/);
  const list = html.slice(html.indexOf('class="feed-lead-list'));
  const items = [...list.matchAll(/<li\b[^>]*>/g)].map(m => m[0]);
  assert.match(items[3], /reading-phone/);
  assert.equal((html.match(/class="reading"/g) || []).length, 2);
  assert.equal((html.match(/class="reading-item"/g) || []).length, 10);
});
