import test from "node:test";
import assert from "node:assert/strict";
import { renderHomepage } from "../src/lib/render.js";
import { withReadingBlock } from "../src/lib/readingPreview.js";

const page = (hero) => renderHomepage({ lang: "uk", baseUrl: "https://news.promedia.report", articles: Array.from({ length: 30 }, (_, i) => ({
  id: i + 1, slug: `n-${i}`, title: `Новина ${i}`, excerpt: "Опис", tags: '["Новини"]',
  card_style: i === hero ? "hero" : "auto", cover_image_url: "/img/a.jpg",
  published_at: new Date(Date.UTC(2026, 11, 30, 12) - i * 3600000).toISOString()
})) });

test("«Що читаємо»: три заголовки, на телефоні після шостої новини, на звичайній головній блоку немає", () => {
  for (const hero of [0, 3, 6, 8]) {
    const home = page(hero);
    assert.doesNotMatch(home, /class="reading"/);
    const html = withReadingBlock(home);
    assert.equal((html.match(/class="reading"/g) || []).length, 2);
    assert.equal((html.match(/class="reading-item"/g) || []).length, 6);
    assert.equal((html.match(/class="reading-lead /g) || []).length, 1);
    // Новини, видимі на телефоні над блоком, крім головної.
    const above = html.slice(0, html.indexOf('<li class="reading-phone"'));
    const visible = [...above.matchAll(/<li class="(feed-lead-item[^"]*)"/g)].filter(m => !m[1].includes("--newer"));
    assert.equal(visible.length, 6, `головна на місці ${hero}`);
  }
});
