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
