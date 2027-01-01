import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const read = (p) => readFileSync(new URL(`../${p}`, import.meta.url), "utf8");
const markdown = await import("data:text/javascript;base64," + Buffer.from(read("src/lib/markdown.js")).toString("base64"));
const typography = await import("data:text/javascript;base64," + Buffer.from(read("src/lib/typography.js")).toString("base64"));
const renderSource = read("src/lib/render.js").replace(/^import .*?;\s*/gm, "").replace(/export /g, "");
const R = new Function("markdownToHtml","markdownToPlainText","escapeHtml","normalizeUkrainianQuotes","normalizeUkrainianTitle",renderSource+";return {renderHomepage,renderArticlePage};")(markdown.markdownToHtml,markdown.markdownToPlainText,markdown.escapeHtml,typography.normalizeUkrainianQuotes,typography.normalizeUkrainianTitle);

test("Christmas stories badge sits in the date line, series tags stay out of topic tags", () => {
  const article = { slug: "s", title: "Вірш", title_en: "Poem", body_md: "Текст", published_at: "2026-12-05T09:00:00Z",
    tags: JSON.stringify(["Новини", "Різдвяні історії", "Різдвяні історії 1/6", "газети"]) };
  for (const [lang, label] of [["uk", "Різдвяні історії 1/6"], ["en", "Christmas stories 1/6"], ["de", "Weihnachtsgeschichten 1/6"]]) {
    for (const html of [R.renderHomepage({ articles: [article], lang, baseUrl: "https://news.promedia.report" }), R.renderArticlePage({ article, lang, baseUrl: "https://news.promedia.report", relatedMediaNames: [] })]) {
      assert.match(html, new RegExp(`class="series-badge"[^>]*><svg[^]*?<span>${label}</span>`));
      assert.doesNotMatch(html, /class="article-tag[^"]*"[^>]*>Різдвяні історії/);
    }
  }
  const anons = { ...article, tags: JSON.stringify(["Новини", "Різдвяні історії"]) };
  assert.match(R.renderArticlePage({ article: anons, lang: "uk", baseUrl: "https://news.promedia.report", relatedMediaNames: [] }), /<span>Різдвяні історії<\/span>/);
  const plain = { ...article, tags: JSON.stringify(["Новини"]) };
  assert.doesNotMatch(R.renderHomepage({ articles: [plain], lang: "uk", baseUrl: "https://news.promedia.report" }), /series-badge"/);
});

test("«Перші шпальти»: badge in the date line, no winter frame, tag stays out of topic tags", () => {
  const a = { slug: "s", title: "Обкладинки", title_en: "Covers", body_md: "Текст", published_at: "2027-01-01T11:00:00Z", cover_image_url: "https://example.org/c.jpg", card_style: "hero",
    tags: JSON.stringify(["Статті", "Перші шпальти", "газети"]) };
  for (const [lang, label] of [["uk", "Перші шпальти"], ["en", "Front covers"], ["de", "Titelseiten"]]) {
    for (const html of [R.renderHomepage({ articles: [a], lang, baseUrl: "https://news.promedia.report" }), R.renderArticlePage({ article: a, lang, baseUrl: "https://news.promedia.report", relatedMediaNames: [] })]) {
      assert.match(html, new RegExp(`class="series-badge"[^>]*><svg[^]*?<span>${label}</span>`));
      assert.doesNotMatch(html, /pm-xmas-frame/);
      assert.doesNotMatch(html, /class="article-tag[^"]*"[^>]*>(Перші шпальти|Front covers|Titelseiten)/);
    }
  }
});

test("Christmas stories get the winter frame on the cover (announcement and stories), other news do not", () => {
  const base = { slug: "s", title: "Вірш", body_md: "Текст", published_at: "2026-12-05T09:00:00Z", cover_image_url: "https://example.org/c.jpg", card_style: "hero" };
  for (const tags of [["Новини", "Різдвяні історії"], ["Новини", "Різдвяні історії", "Різдвяні історії 1/6"]]) {
    const a = { ...base, tags: JSON.stringify(tags) };
    assert.match(R.renderHomepage({ articles: [a], lang: "uk", baseUrl: "https://news.promedia.report" }), /pm-xmas-frame/);
    assert.match(R.renderArticlePage({ article: a, lang: "uk", baseUrl: "https://news.promedia.report", relatedMediaNames: [] }), /pm-xmas-frame pm-xmas-frame--article/);
  }
  const plain = { ...base, tags: JSON.stringify(["Новини"]) };
  assert.doesNotMatch(R.renderHomepage({ articles: [plain], lang: "uk", baseUrl: "https://news.promedia.report" }), /pm-xmas-frame/);
});
