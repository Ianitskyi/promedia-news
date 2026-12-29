import test from "node:test";
import assert from "node:assert/strict";
import { renderArticlePage, renderHomepage } from "../src/lib/render.js";
import { handlePublicRoute } from "../src/routes/public.js";
import mainSite from "../main-site/static-worker.js";
import { markdownToHtml } from "../src/lib/markdown.js";
import { publishedSources } from "../shared/published-links.mjs";

const baseUrl = "https://news.promedia.report";
const story = (id) => ({ id, slug: `s${id}`, title: "Новина", title_en: "News", title_de: "Nachricht", body_md: "Текст", body_md_de: "Text",
  tags: '["Слов\'янськ (місто)"]', card_style: "auto", published_at: "2026-12-01T10:00:00Z" });
const canonical = (html) => html.match(/<link rel="canonical" href="([^"]+)"/)?.[1].replace(/&#39;/g, "'").replace(/&amp;/g, "&");

test("Tag page canonical is exactly the address the browser requests for the tag link", () => {
  for (const tag of ["Штучний інтелект", "Слов'янськ (місто)", "R&D + AI", 'Тег "із лапками"']) {
    for (const [lang, prefix] of [["uk", ""], ["en", "/en"], ["de", "/de"]]) {
      const html = renderHomepage({ articles: [story(1)], lang, activeTag: tag, baseUrl });
      assert.equal(canonical(html), new URL(`${baseUrl}${prefix}/?tag=${encodeURIComponent(tag)}`).href);
    }
  }
});

test("Pages without parameters keep a clean canonical", () => {
  assert.equal(canonical(renderHomepage({ articles: [story(1)], lang: "en", baseUrl })), `${baseUrl}/en/`);
});

test("Media and university cards link to English where the sister site has no such language", () => {
  const media = [{ name: "Медіа", atlasUrl: "https://atlas.promedia.report/media/atlas-x" }];
  const universities = [{ id: "ucu", name: "УКУ" }];
  for (const [lang, prefix] of [["uk", ""], ["en", "/en"], ["crh", "/crh"], ["de", "/en"], ["pl", "/en"], ["fr", "/en"], ["ja", "/en"]]) {
    const html = renderArticlePage({ article: story(1), lang, baseUrl, relatedMediaNames: media, relatedUniversities: universities });
    assert.ok(html.includes(`"https://atlas.promedia.report${prefix}/media/atlas-x"`), lang);
    assert.ok(html.includes(`"https://ratings.promedia.report${prefix}/university/ucu/"`), lang);
  }
});

test("Tag pages with one or two stories are noindex, three or more are indexed", async () => {
  for (const [count, noindex] of [[1, true], [2, true], [3, false]]) {
    const rows = Array.from({ length: count }, (_, i) => story(i + 1));
    const DB = { prepare: (sql) => ({ bind: () => ({ all: async () => ({ results: /count\(\*\)/.test(sql) ? [{ total: count, de: count, pl: 0, fr: 0, ja: 0 }] : rows }) }) }) };
    const url = new URL(`${baseUrl}/?tag=test`);
    const res = await handlePublicRoute(new Request(url), { DB }, url);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("x-robots-tag") === "noindex", noindex);
    assert.equal(/name="robots" content="noindex, follow"/.test(await res.text()), noindex);
  }
});

test("Profile sources never expose our unpublished articles", () => {
  const src = ["https://news.promedia.report/article/live", "https://news.promedia.report/en/article/draft", "https://news.promedia.report/article/draft", "https://example.org/article/draft"].map(url => ({ url }));
  assert.deepEqual(publishedSources(src, new Set(["live"])).map(s => s.url), [src[0].url, src[3].url]);
});

test("News addresses of the old site lead straight to the article or to the news homepage", async () => {
  const main = async (path) => (await mainSite.fetch(new Request(`https://promedia.report${path}`), {})).headers.get("location");
  const news = async (path) => (await handlePublicRoute(new Request(baseUrl + path), {}, new URL(baseUrl + path))).headers.get("location");
  const uk = "rada-vidkrila-komiteti-dlya-zhurnalistiv", en = "parliament-opens-committee-meetings-to-journalists";
  for (const [path, target] of [[`/post/${uk}`, `/article/${uk}`], [`/post/${en}`, `/en/article/${uk}`], ["/post/", "/"], ["/statements", "/"]]) {
    assert.equal(await main(`/news${path}`), baseUrl + target);
    assert.equal(await news(path), baseUrl + target);
  }
  assert.equal(await main(`/en/news/post/${uk}`), `${baseUrl}/en/article/${uk}`);
  assert.equal(await news(`/en/post/${en}`), `${baseUrl}/en/article/${uk}`);
  assert.equal(await main("/en/news?page=2"), `${baseUrl}/en/?page=2`);
});

test("Links to People and Brands profiles in article text go straight to the final address", () => {
  const href = (url) => markdownToHtml(`**[Ім'я](${url})**`).match(/href="([^"]+)"/)[1];
  for (const host of ["people", "brands"]) {
    const base = `https://${host}.promedia.report`;
    assert.equal(href(`${base}/nadia-kelm`), `${base}/nadia-kelm/`);
    assert.equal(href(`${base}/en/nadia-kelm`), `${base}/en/nadia-kelm/`);
    assert.equal(href(`${base}/nadia-kelm#sources`), `${base}/nadia-kelm/#sources`);
    for (const same of [`${base}/`, `${base}/en/nadia-kelm/`, `${base}/sitemap.xml`]) assert.equal(href(same), same);
  }
  assert.equal(href("https://example.com/nadia-kelm"), "https://example.com/nadia-kelm");
});
