// Японська версія Новин (рішення Андрія Яніцького, 19.12.2026): лише новини, лише переклад ШІ без вичитки.
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { normalizeJapanese, ENABLED, LANGUAGES, runLanguageTranslations } from "../src/lib/translateLang.js";
import { escapeHtml } from "../src/lib/markdown.js";

const read = (p) => readFileSync(new URL("../" + p, import.meta.url), "utf8");

test("Japanese: Ukrainian-based place names (Government of Japan, 31.03.2022), not Russian forms", () => {
  assert.equal(normalizeJapanese("キエフとハリコフ、オデッサ"), "キーウとハルキウ、オデーサ");
  assert.equal(normalizeJapanese("チェルノブイリ原発とルガンスク州"), "チョルノービリ原発とルハンシク州");
  assert.equal(normalizeJapanese("Andrii Yanitskyi"), "Andrii Ianitskyi");
  const ok = "キーウ、ハルキウ、マリウポリ、クリミア、[NHK](https://www.nhk.or.jp/キエフ)";
  assert.equal(normalizeJapanese(ok), ok, "URLs stay untouched");
});

test("Japanese: news and projects, with the same daily archive limit for news", async () => {
  assert.equal(ENABLED.ja.articles, true);
  assert.equal(ENABLED.ja.projects, true);
  assert.equal(ENABLED.ja.articlesPerDay, 25);
  assert.ok(ENABLED.ja.maxArticlesPerRun <= 2);
  assert.equal(LANGUAGES.ja.name, "Japanese");
  assert.ok(LANGUAGES.ja.minLengthRatio < 0.5, "Japanese is much shorter in characters than Ukrainian");
  assert.match(LANGUAGES.ja.rules, /キーウ \(never キエフ\)/);
  const off = { ja: { projects: false, articles: false } };
  const env = { OPENAI_API_KEY: "x", DB: { prepare() { throw new Error("D1 must not be touched"); } } };
  assert.deepEqual(await runLanguageTranslations(env, off), {});
});

test("Japanese pages: hreflang, Japanese labels and the AI note", () => {
  const src = read("src/lib/render.js").replace(/^import .*?;\s*/gm, "").replace(/export /g, "");
  const r = new Function("normalizePolish", "normalizeFrench", "normalizeJapanese", "escapeHtml",
    src + ";return {baseHead, pick, SITE_NAME, LANGS, ALL_LABEL, BACK_TO_NEWS_LABEL};")((x) => x, (x) => x, normalizeJapanese, escapeHtml);
  assert.ok(r.LANGS.includes("ja"));
  assert.equal(r.pick(r.SITE_NAME, "ja"), "ProMediaニュース");
  assert.equal(r.pick(r.ALL_LABEL, "ja"), "すべて");
  const head = r.baseHead({ title: "t", description: "d", url: "https://news.promedia.report/ja/article/x", lang: "ja", hasJa: true });
  assert.match(head, /hreflang="ja" href="https:\/\/news.promedia.report\/ja\/article\/x"/);
  assert.match(head, /rel="canonical" href="https:\/\/news.promedia.report\/ja\/article\/x"/);
  const noJa = r.baseHead({ title: "t", description: "d", url: "https://news.promedia.report/article/x", lang: "uk", hasJa: false });
  assert.ok(!noJa.includes('hreflang="ja"'), "no hreflang ja for an untranslated story");
  assert.match(read("src/lib/render.js"), /この記事はAIの支援によりウクライナ語から翻訳されました/);
});

test("Japanese routing: only translated stories, news site only", () => {
  const pub = read("src/routes/public.js");
  assert.match(pub, /const LANG_PATH = \/\^\\\/\(en\|crh\|de\|pl\|fr\|ja\)/);
  assert.match(pub, /lang === "ja" && !article\.title_ja\) return Response\.redirect\(`\$\{baseUrl\}\/en\/article/);
  assert.match(pub, /ja: JA_READY/);
  const worker = read("src/worker.js");
  assert.match(worker, /host === "news\.promedia\.report" \|\| host === "projects\.promedia\.report" \? NEWS_LANGUAGES : SITE_LANGUAGES/);
  const shell = read("public/js/promedia-global-shell.js");
  assert.match(shell, /\["ja","JA","日本語"\]/);
  assert.match(shell, /const JA_HOSTS=\["news\.promedia\.report","promedia\.report","projects\.promedia\.report","about\.promedia\.report"\];/);
  assert.match(read(".github/workflows/deploy-worker.yml"), /ensure-language-columns\.mjs pl,fr,ja/);
});

test("Japanese projects: untranslated project redirects to English, labels in Japanese", async () => {
  const { handleProjectsPublicRoute } = await import("../src/routes/projects.js");
  const row = { slug: "test", title: "Тест", title_en: "Test", publication_status: "published", tags: "[]" };
  const db = { prepare: () => ({ bind: () => ({ first: async () => row }) }) };
  const url = new URL("https://projects.promedia.report/ja/project/test");
  const res = await handleProjectsPublicRoute(new Request(url), { DB: db }, url);
  assert.equal(res.status, 302);
  assert.equal(res.headers.get("Location"), "https://projects.promedia.report/en/project/test");
  row.title_ja = "テスト"; row.excerpt_ja = "説明";
  const page = await (await handleProjectsPublicRoute(new Request(url), { DB: db }, url)).text();
  assert.match(page, /<html lang="ja">/);
  assert.match(page, /hreflang="ja" href="https:\/\/projects.promedia.report\/ja\/project\/test"/);
  assert.match(page, /テスト/);
});

test("Japanese homepage promedia.report/ja/ and support page are built and linked", () => {
  const ja = read("main-site/static/ja/index.html");
  assert.match(ja, /<html lang="ja"/);
  assert.match(ja, /<link rel="canonical" href="https:\/\/promedia.report\/ja\/">/);
  assert.match(ja, /news\.promedia\.report\/ja\/\?sort=top">トップ</);
  assert.match(read("main-site/static/ja/support/index.html"), /<h1>ProMediaを支援する<\/h1>/);
  for (const p of ["main-site/static/index.html", "main-site/static/en/index.html", "main-site/static/fr/index.html"]) {
    assert.match(read(p), /hreflang="ja" href="https:\/\/promedia.report\/ja\/"/, p);
  }
  assert.match(read("main-site/static/sitemap.xml"), /https:\/\/promedia.report\/ja\//);
  assert.match(read("main-site/static-worker.js"), /"fr", "ja"\]; \/\/ pl/);
});

test("Japanese «About us» about.promedia.report/ja/ is built without Ukrainian text", () => {
  const ja = read("about-site/public/ja/index.html");
  assert.match(ja, /<html lang="ja">/);
  assert.match(ja, /<h1>2025年から、ウクライナで<em>独立系メディア<\/em>と責任あるコミュニケーションを育てています<\/h1>/);
  assert.match(read("about-site/public/index.html"), /hreflang="ja" href="https:\/\/about.promedia.report\/ja\/"/);
  assert.match(read("about-site/public/sitemap.xml"), /<loc>https:\/\/about.promedia.report\/ja\/<\/loc>/);
  assert.match(read("about-site/build-translations.py"), /for lang in \("en", "crh", "de", "pl", "fr", "ja"\):/);
});
