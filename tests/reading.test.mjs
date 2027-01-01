import test from "node:test";
import assert from "node:assert/strict";
import { renderHomepage } from "../src/lib/render.js";
import { withFrontLayout, freshReading } from "../src/lib/reading.js";
import { READING } from "../src/data/reading.js";

const fresh = Date.parse(READING.updated) + 86400000;

const page = (hero) => renderHomepage({ lang: "uk", baseUrl: "https://news.promedia.report", articles: Array.from({ length: 30 }, (_, i) => ({
  id: i + 1, slug: `n-${i}`, title: `Новина ${i}`, excerpt: "Опис", tags: '["Новини"]',
  card_style: i === hero ? "hero" : "auto", cover_image_url: "/img/a.jpg",
  published_at: new Date(Date.UTC(2026, 11, 30, 12) - i * 3600000).toISOString()
})) });

test("«Що читаємо»: три заголовки, на телефоні після шостої новини", () => {
  for (const hero of [0, 3, 6, 8]) {
    const home = page(hero);
    const html = withFrontLayout(home, "uk", fresh);
    assert.equal((html.match(/class="reading"/g) || []).length, 2);
    assert.equal((html.match(/class="reading-item"/g) || []).length, 6);
    assert.match(html, /class="feed-lead has-reading"/);
    assert.equal((html.match(/class="reading-lead /g) || []).length, 1);
    // Новини, видимі на телефоні над блоком, крім головної.
    const above = html.slice(0, html.indexOf('<li class="reading-phone"'));
    const visible = [...above.matchAll(/<li class="(feed-lead-item[^"]*)"/g)].filter(m => !m[1].includes("--newer"));
    assert.equal(visible.length, 6, `головна на місці ${hero}`);
  }
});

test("«Що читаємо»: ховається без оновлення понад тиждень і в інших мовах, сітка лишається", () => {
  for (const [lang, now] of [["uk", fresh + 8 * 86400000], ["en", fresh]]) {
    const html = withFrontLayout(page(0), lang, now);
    assert.doesNotMatch(html, /class="reading"|has-reading"/);
    assert.match(html, /class="reading-lead /);
  }
});

test("«Що читаємо»: добірка повна, посилання https", () => {
  assert.equal(READING.items.length, 3);
  assert.equal(freshReading("uk", fresh).length, 3);
  for (const i of READING.items) assert.ok(i.title && i.source && i.lang && i.url.startsWith("https://"));
});
