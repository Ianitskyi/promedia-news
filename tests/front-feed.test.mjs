import test from "node:test";
import assert from "node:assert/strict";
import { renderHomepage } from "../src/lib/render.js";
import { withFrontLayout } from "../src/lib/reading.js";
import { withFrontFeed } from "../src/lib/frontFeed.js";

const baseUrl = "https://news.promedia.report";
const row = (i, tag) => ({ id: i + 1, slug: `${tag === "Статті" ? "a" : "n"}-${i}`, title: `Матеріал ${i}`, title_en: `Story ${i}`, excerpt: "Опис",
  tags: JSON.stringify([tag]), card_style: i === 0 ? "hero" : "auto", cover_image_url: "/img/a.jpg",
  published_at: new Date(Date.UTC(2026, 11, 30, 12) - i * 3600000).toISOString() });
const all = Array.from({ length: 40 }, (_, i) => row(i, i % 5 === 0 ? "Статті" : "Новини"));
const articles = all.filter(a => a.tags.includes("Статті"));
const build = (lang, list = articles) => {
  const plain = withFrontLayout(renderHomepage({ lang, baseUrl, articles: all }), lang);
  return { plain, html: withFrontFeed(plain, { articles: list, lang, baseUrl }) };
};

test("комп'ютер: у плитці лише статті, без головної", () => {
  for (const lang of ["uk", "en"]) {
    const { html } = build(lang);
    const tiles = html.slice(html.indexOf("restored-feed front-articles"), html.indexOf('<p class="archive-link"'));
    assert.deepEqual([...new Set([...tiles.matchAll(/data-content-kind="([^"]+)"/g)].map(m => m[1]))], ["article"]);
    assert.doesNotMatch(tiles, /\/article\/a-0"|front-stub/);
    for (const a of articles.slice(1)) assert.match(tiles, new RegExp(`/article/${a.slug}"`));
  }
});

test("комп'ютер: усі новини — у правій колонці, кожна один раз", () => {
  const { html } = build("uk");
  const side = html.slice(html.indexOf('<aside class="feed-lead-side"'), html.indexOf('<div class="pm-nl-slot"'));
  for (const a of all.filter(x => x.tags.includes("Новини"))) {
    assert.equal(side.split(`/article/${a.slug}"`).length - 1, 1, a.slug);
  }
  assert.match(side, /front-more/);
  for (const li of side.match(/<li class="[^"]*"[\s\S]*?<\/li>/g).filter(x => /\/article\/a-/.test(x))) assert.match(li, /front-dup/);
});

test("телефон: звичайна стрічка лишається першою й без змін", () => {
  const { plain, html } = build("uk");
  const grid = (h) => h.slice(h.indexOf('<div class="article-grid restored-feed">')).split(/<div class="article-grid restored-feed front-articles|<p class="archive-link"/)[0].trim();
  assert.equal(grid(html), grid(plain));
});

test("замало статей мовою сторінки — звичайна головна", () => {
  const { plain, html } = build("uk", articles.slice(0, 3));
  assert.equal(html, plain);
});
