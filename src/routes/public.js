import { renderHomepage, renderArticlePage, renderStoryPage, renderBlogAuthorPage, renderNewsletterPage, renderRulesPage, renderNotFound, renderArchivePage, ARCHIVE_PAGE_SIZE, PRACTICE_TOPICS, viewsVisible } from "../lib/render.js";
import { handlePublicPushRoute } from "../lib/push.js";
import { ukrainianTypographyReplacer } from "../lib/typography.js";
import { pinActiveSql, pinnedAtSelectSql } from "../lib/pinning.js";
import { legacyNewsPath } from "../lib/legacyNews.js";
import { STORIES } from "../data/stories.js";
import { BLOG_AUTHORS, BLOG_TAG, blogFor, blogRepliesTo } from "../data/blogs.js";
import { withFrontLayout } from "../lib/reading.js";
import { withFrontFeed } from "../lib/frontFeed.js";

// Мова — перший сегмент шляху: /en/…, /crh/…, /de/… (uk — без префікса).
// Німецькою (/de/) показуємо лише вже перекладені матеріали: переклад робить ШІ через 2 години після останньої правки.
const DE_READY = " AND title_de IS NOT NULL AND title_de != ''";
// Польською (/pl/, з 29.11.2026) — так само лише перекладене (src/lib/translateLang.js, денний ліміт архіву).
const PL_READY = " AND title_pl IS NOT NULL AND title_pl != ''";
// Французькою (/fr/, з 30.11.2026) — так само лише перекладене.
const FR_READY = " AND title_fr IS NOT NULL AND title_fr != ''";
// Японською (/ja/, з 19.12.2026) — лише перекладене ШІ, лише новини.
const JA_READY = " AND title_ja IS NOT NULL AND title_ja != ''";
const LANG_READY = { de: DE_READY, pl: PL_READY, fr: FR_READY, ja: JA_READY };

const POPULAR_TTL_MS = 10 * 60 * 1000;
const popularMemo = new Map();

// «Найчитаніше» у правій колонці (owner, 07.12.2026 — у стилі трендів Bluesky):
// 7 найчитаніших (GA4) за останні 30 днів, без поточної новини.
export const POPULAR_ASIDE_SIZE = 7;
export function pickPopular(list, excludeId) {
  const items = (list || []).filter(a => a.id !== excludeId).slice(0, POPULAR_ASIDE_SIZE);
  return { period: "month", items };
}

async function popularList(db, lang) {
  const key = LANG_READY[lang] ? lang : "all";
  const hit = popularMemo.get(key);
  if (hit && Date.now() - hit.at < POPULAR_TTL_MS) return hit.list;
  try {
    const { results } = await db.prepare(
      "SELECT id, slug, title, title_en, title_crh, title_de, title_pl, title_fr, title_ja, published_at FROM articles LEFT JOIN article_views av ON av.article_id = articles.id WHERE status = 'published' AND deleted_at IS NULL" + (LANG_READY[key] || "") + " AND published_at >= datetime('now', '-30 days') ORDER BY COALESCE(av.ga4_views, 0) DESC, published_at DESC LIMIT 8"
    ).all();
    const list = results || [];
    popularMemo.set(key, { at: Date.now(), list });
    return list;
  } catch (_) {
    return hit ? hit.list : [];
  }
}
// Сусідні новини для гортання свайпом на телефоні: next — старіша, prev — новіша.
// Обидва запити йдуть за індексом (status, published_at), тож читають лічені рядки.
export async function articleNeighbours(db, article, lang) {
  const find = (op, order) => db.prepare(
    "SELECT slug, title, title_en, title_crh, title_de, title_pl, title_fr, title_ja FROM articles WHERE status = 'published' AND deleted_at IS NULL" + (LANG_READY[lang] || "") +
    " AND published_at " + op + " ? AND julianday(published_at) <= julianday('now') ORDER BY published_at " + order + " LIMIT 1"
  ).bind(article.published_at).first();
  try {
    const [next, prev] = await Promise.all([find("<", "DESC"), find(">", "ASC")]);
    return { prev: prev || null, next: next || null };
  } catch (_) {
    return { prev: null, next: null };
  }
}

// Сюжети (src/data/stories.js, 30.12.2026): опубліковані новини сюжету, від найновішої.
// slug унікальний, тож запит читає лише рядки цього сюжету; мову фільтруємо вже в пам'яті.
export async function storyArticles(db, story) {
  if (!story || !story.slugs.length) return [];
  const { results } = await db.prepare(
    "SELECT slug, title, title_en, title_crh, title_de, title_pl, title_fr, title_ja, excerpt, excerpt_en, excerpt_crh, excerpt_de, excerpt_pl, excerpt_fr, excerpt_ja, published_at FROM articles WHERE slug IN (" + story.slugs.map(() => "?").join(",") + ") AND status = 'published' AND deleted_at IS NULL AND julianday(published_at) <= julianday('now') ORDER BY published_at DESC"
  ).bind(...story.slugs).all();
  return results || [];
}
// Рядок «Стежимо»: активні сюжети й мови, якими вже опубліковано щонайменше три матеріали (31.12.2026).
// Українською, англійською й кримськотатарською новини виходять одразу; решта чекає на автопереклад.
const FOLLOW_MIN = 3;
export async function followedStories(db) {
  const active = STORIES.filter(s => !s.archived);
  const always = ["uk", "en", "crh"], waiting = Object.keys(LANG_READY);
  try {
    const { results } = await db.prepare(
      "SELECT slug, nullif(title_de, '') IS NOT NULL AS de, nullif(title_pl, '') IS NOT NULL AS pl, nullif(title_fr, '') IS NOT NULL AS fr, nullif(title_ja, '') IS NOT NULL AS ja FROM articles WHERE slug IN (SELECT value FROM json_each(?)) AND status = 'published' AND deleted_at IS NULL AND julianday(published_at) <= julianday('now')"
    ).bind(JSON.stringify(active.flatMap(s => s.slugs))).all();
    return active.map(s => {
      const rows = (results || []).filter(r => s.slugs.includes(r.slug));
      return { ...s, langs: [...always, ...waiting.filter(l => rows.filter(r => r[l]).length >= FOLLOW_MIN)] };
    });
  } catch (_) { return active.map(s => ({ ...s, langs: [...always, ...waiting] })); }
}
// Для плашки на promedia.report (public/js/promedia-featured-news.js): назва сюжету всіма мовами або null.
const storyLabel = (slug) => {
  const story = STORIES.find(s => s.slugs.includes(slug));
  return story ? { id: story.id, name: story.name } : null;
};
// Авторські блоги (src/data/blogs.js, 30.12.2026): опубліковані матеріали за списком slug-ів, від найновішого.
// Список передаємо одним JSON-параметром: D1 дозволяє не більше 100 параметрів у запиті.
export async function articlesBySlugs(db, slugs) {
  if (!slugs.length) return [];
  const { results } = await db.prepare(
    "SELECT slug, title, title_en, title_crh, title_de, title_pl, title_fr, title_ja, excerpt, excerpt_en, excerpt_crh, excerpt_de, excerpt_pl, excerpt_fr, excerpt_ja, published_at FROM articles WHERE slug IN (SELECT value FROM json_each(?)) AND status = 'published' AND deleted_at IS NULL AND julianday(published_at) <= julianday('now') ORDER BY published_at DESC"
  ).bind(JSON.stringify(slugs)).all();
  return results || [];
}
async function commentCounts(db, slugs) {
  try {
    const { results } = await db.prepare(
      "SELECT a.slug AS slug, COUNT(*) AS n FROM comments c JOIN articles a ON a.id = c.article_id WHERE a.slug IN (SELECT value FROM json_each(?)) AND c.status = 'approved' GROUP BY a.slug"
    ).bind(JSON.stringify(slugs)).all();
    return Object.fromEntries((results || []).map(r => [r.slug, r.n]));
  } catch (_) { return {}; }
}
// Для стрічки «Показати ще» й головної promedia.report: автор блогу або null.
const blogLabel = (slug) => {
  const blog = blogFor(slug);
  return blog ? { id: blog.author.id, name: blog.author.name, role: blog.author.role, photo: blog.author.photo } : null;
};
const storyInLang = (list, lang) => LANG_READY[lang] ? list.filter(a => a["title_" + lang]) : list;

const MIN_INDEXED_TAG_STORIES = 3;
const LANG_PATH = /^\/(en|crh|de|pl|fr|ja)(?=\/|$)/;

function getLang(url) {
  const m = url.pathname.match(LANG_PATH);
  return m ? m[1] : "uk";
}

function stripLangPrefix(pathname) {
  return pathname.replace(LANG_PATH, "") || "/";
}

// Старі адреси з ?lang=en|crh|uk (поширені в соцмережах, розсилках і пушах)
// переадресовуємо назавжди на шлях із мовним префіксом.
function legacyLangRedirect(url) {
  const lang = url.searchParams.get("lang");
  if (!url.searchParams.has("lang")) return null;
  const target = new URL(url);
  target.searchParams.delete("lang");
  const path = stripLangPrefix(target.pathname);
  const prefix = lang === "en" || lang === "crh" || lang === "de" || lang === "pl" || lang === "fr" || lang === "ja" ? `/${lang}` : "";
  target.pathname = path === "/" && prefix ? `${prefix}/` : prefix + path;
  return Response.redirect(target.toString(), 301);
}

function coverMetadata(data) {
  try { return (typeof data === "string" ? JSON.parse(data) : data) || {}; } catch (_) { return {}; }
}

function coverPosition(meta) {
  // 50/50 — значення адмінки за замовчуванням: кадр не виставлено, лишаємо типове для сайту.
  const point = (p) => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y)) && !(Number(p.x) === 50 && Number(p.y) === 50)
    ? Math.max(0, Math.min(100, Number(p.x))) + "% " + Math.max(0, Math.min(100, Number(p.y))) + "%" : null;
  const desktop = point(meta.desktop) || point(meta.feed);
  const mobile = point(meta.mobile) || desktop;
  return desktop ? { desktop, mobile } : null;
}

function corsJson(data, status) {
  return new Response(JSON.stringify(data, ukrainianTypographyReplacer), {
    status: status || 200,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Cache-Control": "public, max-age=60"
    }
  });
}

// Error and temporarily empty pages must not advertise the home URL or translations.
function unindexedPage(body, status) {
  const markup = body.replace(/<link rel="alternate"[^>]*hreflang[^>]*>|<link rel="canonical"[^>]*>/g, "")
    .replace(/<meta name="robots"[^>]*>/, '<meta name="robots" content="noindex, follow" />');
  return new Response(markup, { status, headers: {
    "Content-Type": "text/html; charset=utf-8", "X-Robots-Tag": "noindex", "Cache-Control": "no-store"
  } });
}

function html(body) {
  return new Response(body, { headers: { "Content-Type": "text/html; charset=utf-8" } });
}

function text(body) {
  return new Response(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=3600"
    }
  });
}

function xml(body) {
  return new Response(body, {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
      "Cache-Control": "public, max-age=3600"
    }
  });
}

function escapeXml(value) {
  return String(value || "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

const NEWS_PUBLICATION_NAME = "ПроМедіа";

function sitemapUrl(loc, urls, lastmod) {
  const alternates = Object.entries(urls).map(([l, href]) => `\n  <xhtml:link rel="alternate" hreflang="${l}" href="${escapeXml(href)}" />`).join("");
  return `<url>\n  <loc>${escapeXml(loc)}</loc>${lastmod ? `\n  <lastmod>${escapeXml(lastmod)}</lastmod>` : ""}${alternates}\n  <xhtml:link rel="alternate" hreflang="x-default" href="${escapeXml(urls.uk)}" />\n</url>`;
}

function sitemapDate(value) {
  const parsed = new Date(value || "");
  return Number.isNaN(parsed.getTime()) ? "" : parsed.toISOString().slice(0, 10);
}

function parseJsonArray(value) {
  try {
    const parsed = JSON.parse(value || "[]");
    return Array.isArray(parsed) ? parsed : [];
  } catch (err) {
    return [];
  }
}

async function loadAsset(env, baseUrl, path, fallback) {
  try {
    const res = await env.ASSETS.fetch(new Request(`${baseUrl}${path}`));
    return res.ok ? await res.json() : fallback;
  } catch { return fallback; }
}

// relatedMediaIds: id медіа з Атласу чи карти спільнот, а також «univ:<id>» — університет
// з рейтингу журфаків (ratings.promedia.report).
async function fetchRelatedMediaNames(allIds, env, baseUrl) {
  const mediaIds = allIds.filter(id => !String(id).startsWith("univ:"));
  if (!mediaIds.length) return [];
  try {
    const [communityRes, atlasRes, sitesRes] = await Promise.allSettled([
      fetch("https://communities.promedia.report/data/communities.json").then(res => res.ok ? res.json() : []),
      env.ASSETS.fetch(new Request(`${baseUrl}/data/atlas-brands.json`)).then(res => res.ok ? res.json() : []),
      env.ASSETS.fetch(new Request(`${baseUrl}/data/media-sites.json`)).then(res => res.ok ? res.json() : {})
    ]);
    const all = communityRes.status === "fulfilled" && Array.isArray(communityRes.value) ? communityRes.value : [];
    const atlas = atlasRes.status === "fulfilled" && Array.isArray(atlasRes.value) ? atlasRes.value : [];
    const sites = sitesRes.status === "fulfilled" && sitesRes.value && typeof sitesRes.value === "object" ? sitesRes.value : {};
    // Одне медіа може бути і в Атласі, і на карті спільнот: Атлас зберігає id спільноти в newsIds.
    return mediaIds.map((id) => {
      const brand = atlas.find(m => m.id === id || (m.newsIds || []).includes(id));
      const linkIds = new Set([id, ...(brand ? [brand.id, ...(brand.newsIds || [])] : [])]);
      const community = all.find((m) => linkIds.has(m.id) && m.status !== "rejected" && !m.example);
      if (!brand && !community) {
        // Українське медіа, якого немає ні в Атласі (не зареєстроване в Нацраді), ні на карті спільнот:
        // картка лише з назвою й сайтом, якщо його вручну додано в public/data/media-sites.json.
        const manual = sites[id];
        const manualSite = typeof manual === "string" ? manual : (manual && manual.site) || "";
        if (manual && manual.name && manualSite) {
          return { id, name: manual.name, city: manual.city || "", website: manualSite, logo: faviconFor(manualSite), manual: true, community: null };
        }
        return { id, name: id };
      }
      // Сайт медіа: з карти спільнот або з ручного довідника public/data/media-sites.json.
      // Значення в media-sites.json — адреса сайту або {"site": "...", "name": "..."}.
      const curated = [...linkIds].map(k => sites[k]).find(Boolean);
      const curatedSite = typeof curated === "string" ? curated : (curated && curated.site) || "";
      const website = (community && community.website) || curatedSite;
      return {
        id,
        // На карті спільнот назва написана по-людськи, в Атласі — як у реєстрі Нацради (часто великими літерами).
        name: (curated && curated.name) || (community && community.name) || readableRegistryName(brand.name),
        city: (brand && brand.city) || "",
        url: brand ? brand.url : undefined,
        atlasUrl: brand ? brand.url : undefined,
        website,
        logo: (community && community.logo) || faviconFor(website),
        community: community || null
      };
    });
  } catch (err) {
    return mediaIds.map((id) => ({ id, name: id }));
  }
}

// Назва з реєстру Нацради: прибираємо опис логотипа («та графічний елемент…») і великі літери.
function readableRegistryName(name) {
  let n = String(name || "").replace(/\s+та\s+графічн.*$/iu, "").trim();
  if (n && n === n.toUpperCase() && /[А-ЯІЇЄҐ]{2}/u.test(n)) {
    n = n.toLowerCase().replace(/(^|[\s«"(-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  }
  return n || name;
}

function faviconFor(website) {
  try { return website ? `https://www.google.com/s2/favicons?domain=${new URL(website).hostname}&sz=128` : ""; } catch { return ""; }
}

async function fetchRelatedUniversities(allIds, env, baseUrl) {
  const ids = allIds.filter(id => String(id).startsWith("univ:")).map(id => String(id).slice(5));
  if (!ids.length) return [];
  const list = await loadAsset(env, baseUrl, "/data/ratings-universities.json", []);
  return ids.map(id => (Array.isArray(list) ? list : []).find(u => u.id === id)).filter(Boolean);
}

export async function handlePublicRoute(request, env, url) {
  const lang = getLang(url);
  const pagePath = stripLangPrefix(url.pathname);
  if (request.method === "GET" || request.method === "HEAD") {
    // Historical /en/de/, /en/pl/ and /en/fr/ links. Keep the inner edition
    // and the original query string, including encoded Cyrillic tags.
    if (lang === "en" && /^\/(de|pl|fr|ja)\/(?:article\/[a-z0-9-]+)?$/.test(pagePath)) {
      return Response.redirect(url.origin + pagePath + url.search, 301);
    }
    const old = legacyNewsPath(pagePath);
    if (old) return Response.redirect(`${url.origin}${lang !== "uk" ? `/${lang}` : old.english ? "/en" : ""}${old.path}`, 301);
    if (lang !== "uk" && /^\/rozsylka\/?$/.test(pagePath)) {
      return Response.redirect(url.origin + "/rozsylka/" + url.search, 301);
    }
    if (lang !== "uk" && /^\/rules\/?$/.test(pagePath)) {
      return Response.redirect(url.origin + "/rules/" + url.search, 301);
    }
    if (url.pathname === "/choho-mediinykam-chekaty-u-2027-rotsi-pershi-prohnozy-nieman-lab") {
      return Response.redirect(url.origin + "/article" + url.pathname + url.search, 301);
    }
  }
  const isPage = request.method === "GET" && (pagePath === "/" || /^\/article\/[a-z0-9-]+$/.test(pagePath) || /^\/archive(\/\d+)?\/?$/.test(pagePath) || /^\/(siuzhet|blohy)\/[a-z0-9-]+\/?$/.test(pagePath));
  if (isPage) {
    const redirect = legacyLangRedirect(url);
    if (redirect) return redirect;
    // /en і /crh без слеша → /en/ і /crh/
    if (lang !== "uk" && url.pathname === `/${lang}`) return Response.redirect(`${url.origin}/${lang}/${url.search}`, 301);
  }
  const baseUrl = `${url.protocol}//${url.host}`;
  const db = env.DB;

  if (url.pathname.startsWith("/api/push/")) {
    const res = await handlePublicPushRoute(request, env, url);
    if (res) return res;
  }

  if (url.pathname === "/robots.txt" && request.method === "GET") {
    return text(`User-agent: *
Allow: /
Disallow: /admin
Disallow: /api/admin/
Disallow: /api/auth/
Disallow: /api/me
Disallow: /api/setup

Sitemap: ${baseUrl}/sitemap.xml
Sitemap: ${baseUrl}/news-sitemap.xml
`);
  }

  if (url.pathname === "/sitemap.xml" && request.method === "GET") {
    const { results } = await db.prepare(`
      SELECT slug, published_at, updated_at, (title_de IS NOT NULL AND title_de != '') AS has_de, (title_pl IS NOT NULL AND title_pl != '') AS has_pl, (title_fr IS NOT NULL AND title_fr != '') AS has_fr, (title_ja IS NOT NULL AND title_ja != '') AS has_ja
      FROM articles
      WHERE status = 'published' AND deleted_at IS NULL AND julianday(published_at) <= julianday('now')
      ORDER BY published_at DESC
    `).all();
    const forLangs = (path, withDe = true, withPl = false, withFr = false, withJa = false) => ({ uk: `${baseUrl}${path}`, en: `${baseUrl}/en${path}`, crh: `${baseUrl}/crh${path}`, ...(withDe ? { de: `${baseUrl}/de${path}` } : {}), ...(withPl ? { pl: `${baseUrl}/pl${path}` } : {}), ...(withFr ? { fr: `${baseUrl}/fr${path}` } : {}), ...(withJa ? { ja: `${baseUrl}/ja${path}` } : {}) });
    // Польська головна й архів — у sitemap, щойно є хоч один польський переклад.
    const anyPl = results.some((a) => a.has_pl);
    const anyFr = results.some((a) => a.has_fr);
    const anyJa = results.some((a) => a.has_ja);
    const home = forLangs("/", true, anyPl, anyFr, anyJa);
    const entries = Object.keys(home).map((l) => sitemapUrl(home[l], home, ""));
    const archive = forLangs("/archive/", true, anyPl, anyFr, anyJa);
    Object.keys(archive).forEach((l) => entries.push(sitemapUrl(archive[l], archive, "")));
    STORIES.forEach((story) => {
      const urls = forLangs(`/siuzhet/${story.id}/`, false);
      Object.keys(urls).forEach((l) => entries.push(sitemapUrl(urls[l], urls, "")));
    });
    const publishedSlugs = new Set(results.map(a => a.slug));
    BLOG_AUTHORS.filter(b => b.posts.some(p => publishedSlugs.has(p.slug))).forEach((author) => {
      const urls = forLangs(`/blohy/${author.id}/`, false);
      Object.keys(urls).forEach((l) => entries.push(sitemapUrl(urls[l], urls, "")));
    });
    results.forEach((article) => {
      const urls = forLangs(`/article/${article.slug}`, Boolean(article.has_de), Boolean(article.has_pl), Boolean(article.has_fr), Boolean(article.has_ja));
      const lastmod = sitemapDate(article.updated_at || article.published_at);
      Object.keys(urls).forEach((l) => entries.push(sitemapUrl(urls[l], urls, lastmod)));
    });
    return xml(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">
${entries.join("\n")}
</urlset>
`);
  }


  // Google News sitemap: лише матеріали за останні 48 годин (вимога Google News).
  // Назва видання має збігатися з назвою в Google Publisher Center.
  if (url.pathname === "/news-sitemap.xml" && request.method === "GET") {
    const { results } = await db.prepare(`
      SELECT slug, title, title_en, title_de, title_pl, title_fr, title_ja, published_at
      FROM articles
      WHERE status = 'published' AND deleted_at IS NULL
        AND julianday(published_at) BETWEEN julianday('now', '-48 hours') AND julianday('now')
      ORDER BY published_at DESC
      LIMIT 1000
    `).all();
    const entries = [];
    results.forEach((a) => {
      const date = escapeXml(new Date(a.published_at).toISOString());
      const item = (loc, language, title) => `<url>
  <loc>${escapeXml(loc)}</loc>
  <news:news>
    <news:publication><news:name>${escapeXml(NEWS_PUBLICATION_NAME)}</news:name><news:language>${language}</news:language></news:publication>
    <news:publication_date>${date}</news:publication_date>
    <news:title>${escapeXml(title)}</news:title>
  </news:news>
</url>`;
      entries.push(item(`${baseUrl}/article/${a.slug}`, "uk", a.title));
      if (a.title_en) entries.push(item(`${baseUrl}/en/article/${a.slug}`, "en", a.title_en));
      if (a.title_de) entries.push(item(`${baseUrl}/de/article/${a.slug}`, "de", a.title_de));
      if (a.title_pl) entries.push(item(`${baseUrl}/pl/article/${a.slug}`, "pl", a.title_pl));
      if (a.title_fr) entries.push(item(`${baseUrl}/fr/article/${a.slug}`, "fr", a.title_fr));
      if (a.title_ja) entries.push(item(`${baseUrl}/ja/article/${a.slug}`, "ja", a.title_ja));
    });
    return xml(`<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:news="http://www.google.com/schemas/sitemap-news/0.9">
${entries.slice(0, 1000).join("\n")}
</urlset>
`);
  }

  // GET /api/articles?tag=&mediaId=&limit=
  if (url.pathname === "/api/articles" && request.method === "GET") {
    const tag = url.searchParams.get("tag");
    const mediaId = url.searchParams.get("mediaId");
    const important = url.searchParams.get("important");
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "50", 10) || 50, 100);

    let query = "SELECT id, slug, title, title_en, title_crh, title_de, title_pl, title_fr, title_ja, excerpt, excerpt_en, excerpt_crh, excerpt_de, excerpt_pl, excerpt_fr, excerpt_ja, cover_image_url, cover_image_url_en, cover_image_url_crh, cover_crop_data, cover_crop_data_en, cover_crop_data_crh, tags, related_media_ids, is_important, card_style, " + pinnedAtSelectSql() + ", published_at , (length(body_md) - length(replace(body_md, '![', ''))) / 2 AS media_photos, (length(body_md) - length(replace(body_md, '[youtube](', ''))) / 10 AS media_video, instr(body_md, '[audio](') > 0 AS media_audio, av.ga4_views AS view_count, av.synced_at AS views_updated_at FROM articles LEFT JOIN article_views av ON av.article_id = articles.id WHERE status = 'published' AND deleted_at IS NULL";
    const binds = [];
    // ?lang=de|pl|fr|ja — лише перекладене (кнопка «Показати ще» у мовних версіях, 19.12.2026).
    const feedLang = url.searchParams.get("lang");
    if (LANG_READY[feedLang]) query += LANG_READY[feedLang];
    if (tag) {
      query += " AND EXISTS (SELECT 1 FROM json_each(CASE WHEN json_valid(tags) THEN tags ELSE '[]' END) AS tag_filter WHERE tag_filter.value = ?)";
      binds.push(tag);
    }
    if (mediaId) {
      query += " AND EXISTS (SELECT 1 FROM json_each(CASE WHEN json_valid(related_media_ids) THEN related_media_ids ELSE '[]' END) AS media_filter WHERE media_filter.value = ?)";
      binds.push(mediaId);
    }
    if (important === "1" || important === "true") {
      query += " AND is_important = 1";
    }
    // ?before=<published_at> — наступна сторінка стрічки («Показати ще» на мобільному).
    const before = url.searchParams.get("before");
    if (before) {
      query += " AND published_at < ?";
      binds.push(before);
    }
    query += " ORDER BY published_at DESC LIMIT ?";
    binds.push(limit);

    let { results } = await db.prepare(query).bind(...binds).all();
    // ?withHero=1 (promedia.report): add the editor's lead story even if it is older than the list.
    if (url.searchParams.get("withHero") === "1" && !tag && !mediaId && !results.some(a => a.card_style === "hero")) {
      const lead = await db.prepare(query.replace(" WHERE status = 'published'", " WHERE card_style = 'hero' AND status = 'published'").replace(/LIMIT \?$/, "LIMIT 1")).bind(...binds.slice(0, -1)).first();
      if (lead) results = [...results, lead];
    }
    // Закріплена новина (📌) теж потрібна promedia.report, навіть якщо вона старша за список.
    if (url.searchParams.get("withHero") === "1" && !tag && !mediaId && !before && !results.some(a => a.pinned_at)) {
      const pinned = await db.prepare(query.replace(" WHERE status = 'published'", " WHERE " + pinActiveSql() + " AND status = 'published'").replace(/LIMIT \?$/, "LIMIT 1")).bind(...binds.slice(0, -1)).first();
      if (pinned) results = [...results, pinned];
    }
    const items = results.map((a) => ({
      slug: a.slug,
      title: a.title,
      titleEn: a.title_en,
      titleCrh: a.title_crh,
      titleDe: a.title_de,
      titlePl: a.title_pl,
      titleFr: a.title_fr,
      titleJa: a.title_ja,
      excerpt: a.excerpt,
      excerptEn: a.excerpt_en,
      excerptCrh: a.excerpt_crh,
      excerptDe: a.excerpt_de,
      excerptPl: a.excerpt_pl,
      excerptFr: a.excerpt_fr,
      excerptJa: a.excerpt_ja,
      coverImageUrl: a.cover_image_url,
      coverImageUrlEn: a.cover_image_url_en,
      coverImageUrlCrh: a.cover_image_url_crh,
      coverAlt: coverMetadata(a.cover_crop_data).alt || "",
      coverFit: coverMetadata(a.cover_crop_data).fit || "cover",
      coverHideMobile: Boolean(coverMetadata(a.cover_crop_data).hideMobile),
      coverMotion: String(coverMetadata(a.cover_crop_data).motion || ""), // «живе» фото; promedia-featured-news.js бере лише відомі ефекти
      coverVideo: /^\/img(-storage)?\/[a-z0-9/_-]+\.(mp4|webm)$/i.test(coverMetadata(a.cover_crop_data).video || "") ? coverMetadata(a.cover_crop_data).video : "",
      coverAnimated: coverMetadata(a.cover_crop_data).animated === true,
      coverPosition: coverPosition(coverMetadata(a.cover_crop_data)),
      // Окрема версія обкладинки для телефона (cover.variants.mobile, 26.12.2026) — для віджета на promedia.report.
      coverMobile: /^\/img\/[\w./-]+\.(jpe?g|png|webp)$/i.test((coverMetadata(a.cover_crop_data).variants || {}).mobile || "") ? coverMetadata(a.cover_crop_data).variants.mobile : "",
      tags: parseJsonArray(a.tags),
      story: storyLabel(a.slug),
      blog: blogLabel(a.slug),
      relatedMediaIds: parseJsonArray(a.related_media_ids),
      isImportant: Boolean(a.is_important),
      isPinned: Boolean(a.pinned_at),
      cardStyle: a.card_style || "auto",
      publishedAt: a.published_at,
      viewCount: viewsVisible(a.published_at) ? (a.view_count ?? null) : null,
      viewsUpdatedAt: a.views_updated_at ?? null,
      url: `https://news.promedia.report/article/${a.slug}`
    }));
    // Рядок «Стежимо» на promedia.report: активні сюжети в порядку реєстру (новіші — вище).
    if (url.searchParams.get("withHero") === "1") {
      return corsJson({ items, stories: (await followedStories(db)).map(({ id, name, langs }) => ({ id, name, langs })) });
    }
    return corsJson({ items });
  }

  // A versioned, machine-readable archive of public content. Drafts, accounts,
  // and other private editorial data intentionally remain in D1 only.
  if (url.pathname === "/api/export/published-news.json" && request.method === "GET") {
    const { results } = await db.prepare(`
      SELECT slug, title, title_en, excerpt, excerpt_en, body_md, body_md_en,
        cover_image_url, cover_image_url_en, cover_image_url_crh, cover_crop_data, cover_crop_data_en, cover_crop_data_crh, tags, related_media_ids, is_important, card_style,
        published_at, created_at, updated_at
      FROM articles
      WHERE status = 'published' AND deleted_at IS NULL
      ORDER BY published_at DESC
    `).all();
    return corsJson({
      schemaVersion: 1,
      exportedAt: new Date().toISOString(),
      items: results.map((article) => ({
        slug: article.slug,
        title: article.title,
        titleEn: article.title_en,
        excerpt: article.excerpt,
        excerptEn: article.excerpt_en,
        bodyMd: article.body_md,
        bodyMdEn: article.body_md_en,
        coverImageUrl: article.cover_image_url,
        coverImageUrlEn: article.cover_image_url_en,
        coverImageUrlCrh: article.cover_image_url_crh,
        tags: parseJsonArray(article.tags),
        relatedMediaIds: parseJsonArray(article.related_media_ids),
        isImportant: Boolean(article.is_important),
        cardStyle: article.card_style || "auto",
        publishedAt: article.published_at,
        createdAt: article.created_at,
        updatedAt: article.updated_at
      }))
    });
  }

  // GET /api/articles/:slug
  const apiSlugMatch = url.pathname.match(/^\/api\/articles\/([a-z0-9-]+)$/);
  if (apiSlugMatch && request.method === "GET") {
    const article = await db.prepare(
      "SELECT articles.*, av.ga4_views AS view_count, av.synced_at AS views_updated_at FROM articles LEFT JOIN article_views av ON av.article_id = articles.id WHERE slug = ? AND status = 'published' AND deleted_at IS NULL"
    ).bind(apiSlugMatch[1]).first();
    if (!article) return corsJson({ error: "not_found" }, 404);
    return corsJson({
      slug: article.slug,
      title: article.title,
      titleEn: article.title_en,
      titleCrh: article.title_crh,
      excerpt: article.excerpt,
      excerptEn: article.excerpt_en,
      excerptCrh: article.excerpt_crh,
      bodyMd: article.body_md,
      bodyMdEn: article.body_md_en,
      bodyMdCrh: article.body_md_crh,
      coverImageUrl: article.cover_image_url,
      coverImageUrlEn: article.cover_image_url_en,
        coverImageUrlCrh: article.cover_image_url_crh,
      tags: parseJsonArray(article.tags),
      relatedMediaIds: parseJsonArray(article.related_media_ids),
      isImportant: Boolean(article.is_important),
      cardStyle: article.card_style || "auto",
      publishedAt: article.published_at,
      viewCount: viewsVisible(article.published_at) ? (article.view_count ?? null) : null,
      viewsUpdatedAt: article.views_updated_at ?? null
    });
  }

  if (url.pathname === "/api/articles" && request.method === "OPTIONS") {
    return corsJson({}, 204);
  }

  // GET /rozsylka/ — newsletter signup page (Ukrainian only).
  if ((url.pathname === "/rozsylka" || url.pathname === "/rozsylka/") && request.method === "GET") {
    if (url.pathname === "/rozsylka") return Response.redirect(`${url.origin}/rozsylka/${url.search}`, 301);
    return html(renderNewsletterPage({ baseUrl }));
  }

  // GET /rules/ — правила обговорень (лише українською).
  if ((url.pathname === "/rules" || url.pathname === "/rules/") && request.method === "GET") {
    if (url.pathname === "/rules") return Response.redirect(`${url.origin}/rules/${url.search}`, 301);
    return html(renderRulesPage({ baseUrl }));
  }

  // GET /article/:slug
  // Normalize only known articles. A missing slug must remain a real 404.
  const articlePath = lang === "uk" ? pagePath.replace(/^\/uk\/article\//, "/article/") : pagePath;
  const articleMatch = articlePath.match(/^\/article\/([a-z0-9-]+)(?:\/|\.html)?$/);
  if (articleMatch && request.method === "GET") {
    const article = await db.prepare(
      "SELECT articles.*, av.ga4_views AS view_count, av.synced_at AS views_updated_at FROM articles LEFT JOIN article_views av ON av.article_id = articles.id WHERE slug = ? AND status = 'published' AND deleted_at IS NULL AND julianday(published_at) <= julianday('now')"
    ).bind(articleMatch[1]).first();
    // Німецького перекладу ще немає (з'явиться приблизно через 2 години після останньої правки) — показуємо англійську.
    if (article && lang === "de" && !article.title_de) return Response.redirect(`${baseUrl}/en/article/${article.slug}${url.search}`, 302);
    // Польського перекладу ще немає (архів перекладається поступово) — показуємо англійську.
    if (article && lang === "pl" && !article.title_pl) return Response.redirect(`${baseUrl}/en/article/${article.slug}${url.search}`, 302);
    if (article && lang === "fr" && !article.title_fr) return Response.redirect(`${baseUrl}/en/article/${article.slug}${url.search}`, 302);
    if (article && lang === "ja" && !article.title_ja) return Response.redirect(`${baseUrl}/en/article/${article.slug}${url.search}`, 302);
    if (!article) {
      return unindexedPage(renderNotFound(lang, baseUrl), 404);
    }
    const canonicalPath = (lang === "uk" ? "" : "/" + lang) + "/article/" + article.slug;
    if (url.pathname !== canonicalPath) {
      const target = new URL(canonicalPath, url.origin);
      target.search = url.search;
      return legacyLangRedirect(target) || Response.redirect(target.toString(), 301);
    }
    const relatedIds = parseJsonArray(article.related_media_ids);
    const story = STORIES.find(s => s.slugs.includes(article.slug));
    const blog = blogFor(article.slug);
    const linkedSlugs = blog ? [blog.post.replyTo].filter(Boolean) : blogRepliesTo(article.slug);
    const [relatedMediaNames, relatedUniversities, popularArticles, neighbours, storyItems, blogLinks] = await Promise.all([
      fetchRelatedMediaNames(relatedIds, env, baseUrl),
      fetchRelatedUniversities(relatedIds, env, baseUrl),
      // «Найчитаніше» у правій колонці: найпопулярніші (GA4) за місяць, без поточної.
      // Список однаковий для всіх статей, тож тримаємо його в пам'яті воркера 10 хвилин,
      // а не читаємо з D1 на кожній сторінці (27.11.2026 — ліміт читань).
      popularList(db, lang).then(list => pickPopular(list, article.id)),
      articleNeighbours(db, article, lang),
      storyArticles(db, story).then(list => storyInLang(list, lang)).catch(() => []),
      articlesBySlugs(db, linkedSlugs).then(list => storyInLang(list, lang)).catch(() => [])
    ]);
    return html(renderArticlePage({ article, lang, baseUrl, relatedMediaNames, relatedUniversities, popularArticles, neighbours, storyItems, blogLinks, comments: env.READER_ACCOUNTS_ENABLED === "true" }));
  }


  // GET /siuzhet/<id>/ — сторінка сюжету: уся хронологія.
  const storyMatch = pagePath.match(/^\/siuzhet\/([a-z0-9-]+)(\/)?$/);
  if (storyMatch && request.method === "GET") {
    const story = STORIES.find(s => s.id === storyMatch[1]);
    if (!story) return unindexedPage(renderNotFound(lang, baseUrl), 404);
    const path = `/siuzhet/${story.id}/`;
    if (!storyMatch[2]) return Response.redirect(`${baseUrl}${lang === "uk" ? "" : `/${lang}`}${path}`, 301);
    const all = await storyArticles(db, story);
    if (!all.length) return unindexedPage(renderNotFound(lang, baseUrl), 404);
    const list = storyInLang(all, lang);
    // Цією мовою ще нічого не перекладено — показуємо англійську, як і для статей.
    if (!list.length) return Response.redirect(`${baseUrl}/en${path}`, 302);
    const has = (l) => all.some(a => a["title_" + l]);
    return html(renderStoryPage({ story, articles: list, lang, baseUrl, hasDe: has("de"), hasPl: has("pl"), hasFr: has("fr"), hasJa: has("ja") }));
  }

  // GET /blohy/<id>/ — сторінка автора блогу; /blohy/ — усі дописи.
  if (request.method === "GET" && /^\/blohy\/?$/.test(pagePath)) {
    return Response.redirect(`${baseUrl}${lang === "uk" ? "" : `/${lang}`}/?tag=${encodeURIComponent(BLOG_TAG)}`, 302);
  }
  const blogMatch = pagePath.match(/^\/blohy\/([a-z0-9-]+)(\/)?$/);
  if (blogMatch && request.method === "GET") {
    const author = BLOG_AUTHORS.find(b => b.id === blogMatch[1]);
    if (!author) return unindexedPage(renderNotFound(lang, baseUrl), 404);
    const path = `/blohy/${author.id}/`;
    if (!blogMatch[2]) return Response.redirect(`${baseUrl}${lang === "uk" ? "" : `/${lang}`}${path}`, 301);
    const published = await articlesBySlugs(db, BLOG_AUTHORS.flatMap(b => b.posts.map(p => p.slug)));
    const all = published.filter(a => author.posts.some(p => p.slug === a.slug));
    if (!all.length) return unindexedPage(renderNotFound(lang, baseUrl), 404);
    const list = storyInLang(all, lang);
    if (!list.length) return Response.redirect(`${baseUrl}/en${path}`, 302);
    const others = BLOG_AUTHORS.filter(b => b !== author && b.posts.some(p => published.some(a => a.slug === p.slug))).slice(0, 6);
    const counts = await commentCounts(db, list.map(a => a.slug));
    const has = (l) => all.some(a => a["title_" + l]);
    return html(renderBlogAuthorPage({ author, articles: list, others, counts, lang, baseUrl, hasDe: has("de"), hasPl: has("pl"), hasFr: has("fr"), hasJa: has("ja") }));
  }

  // GET /archive/, /archive/2/ … — легкий архів: лише дати й заголовки, без фото й скриптів.
  // Потрібен, щоб старші новини мали звичайні посилання, які бачить Google.
  const archiveMatch = pagePath.match(/^\/archive(?:\/(\d+))?\/?$/);
  if (archiveMatch && request.method === "GET") {
    const page = Math.max(1, parseInt(archiveMatch[1] || "1", 10) || 1);
    const canonicalPath = page === 1 ? "/archive/" : `/archive/${page}/`;
    if (pagePath !== canonicalPath) return Response.redirect(`${baseUrl}${lang === "uk" ? "" : `/${lang}`}${canonicalPath}`, 301);
    const langFilter = LANG_READY[lang] || "";
    const total = (await db.prepare("SELECT COUNT(*) AS n FROM articles WHERE status = 'published' AND deleted_at IS NULL" + langFilter).first())?.n || 0;
    const pages = Math.max(1, Math.ceil(total / ARCHIVE_PAGE_SIZE));
    if (page > pages) return unindexedPage(renderNotFound(lang, baseUrl), 404);
    const { results } = await db.prepare(
      "SELECT slug, title, title_en, title_crh, title_de, title_pl, title_fr, title_ja, tags, published_at FROM articles WHERE status = 'published' AND deleted_at IS NULL" + langFilter + " ORDER BY published_at DESC LIMIT ? OFFSET ?"
    ).bind(ARCHIVE_PAGE_SIZE, (page - 1) * ARCHIVE_PAGE_SIZE).all();
    return html(renderArchivePage({ articles: results, lang, baseUrl, page, pages, total }));
  }

  // GET / (homepage, optional ?tag=)
  // Адреса, за якою погоджували «Що читаємо» (01.01.2027), тепер веде на головну.
  if (pagePath === "/pereglyad/shcho-chytaiemo/") return Response.redirect(`${baseUrl}/`, 302);
  if (pagePath === "/" && request.method === "GET") {
    const tag = url.searchParams.get("tag");
    // «Анонс» об'єднано з «Можливостями» (12.12.2026): старі посилання ведуть на новий розділ.
    if (tag === "Анонс") return Response.redirect(`${baseUrl}${lang === "uk" ? "" : `/${lang}`}/?tag=${encodeURIComponent("Можливості")}`, 301);
    let query = "SELECT id, slug, title, title_en, title_crh, title_de, title_pl, title_fr, title_ja, excerpt, excerpt_en, excerpt_crh, excerpt_de, excerpt_pl, excerpt_fr, excerpt_ja, cover_image_url, cover_image_url_en, cover_image_url_crh, cover_crop_data, cover_crop_data_en, cover_crop_data_crh, tags, is_important, card_style, deadline_at, " + pinnedAtSelectSql() + ", published_at , (length(body_md) - length(replace(body_md, '![', ''))) / 2 AS media_photos, (length(body_md) - length(replace(body_md, '[youtube](', ''))) / 10 AS media_video, instr(body_md, '[audio](') > 0 AS media_audio, av.ga4_views AS view_count, av.synced_at AS views_updated_at FROM articles LEFT JOIN article_views av ON av.article_id = articles.id WHERE status = 'published' AND deleted_at IS NULL";
    query += " AND julianday(published_at) <= julianday('now')";
    let filters = "";
    const binds = [];
    if (tag) {
      filters += " AND EXISTS (SELECT 1 FROM json_each(CASE WHEN json_valid(tags) THEN tags ELSE '[]' END) AS tag_filter WHERE tag_filter.value = ?)";
      binds.push(tag);
    }
    const topic = PRACTICE_TOPICS.find(item => item.id === url.searchParams.get("topic"));
    if (topic) {
      filters += " AND EXISTS (SELECT 1 FROM json_each(CASE WHEN json_valid(tags) THEN tags ELSE '[]' END) AS topic_filter WHERE topic_filter.value IN (" + topic.tags.map(() => "?").join(",") + "))";
      binds.push(...topic.tags);
    }
    // Count matching stories across languages before applying the current locale or feed limit.
    let availability;
    if (tag || topic) {
      const { results: counts } = await db.prepare(`
        SELECT count(*) AS total, count(nullif(title_de, '')) AS de,
          count(nullif(title_pl, '')) AS pl, count(nullif(title_fr, '')) AS fr, count(nullif(title_ja, '')) AS ja
        FROM articles WHERE status = 'published' AND deleted_at IS NULL
          AND julianday(published_at) <= julianday('now')${filters}
      `).bind(...binds).all();
      availability = counts[0];
      if (tag && !topic && !availability.total) return unindexedPage(renderNotFound(lang, baseUrl), 404);
    }
    query += filters;
    if (LANG_READY[lang]) query += LANG_READY[lang];
    // ?sort=top — the most-read stories first (GA4 views), newest first among equals.
    const top = !tag && !topic && url.searchParams.get("sort") === "top";
    // «Можливості» сортує рендер за дедлайном, тож тут беремо всі (з запасом), а не 60 найсвіжіших.
    query += top ? " ORDER BY COALESCE(av.ga4_views, 0) DESC, published_at DESC LIMIT 30" : tag === "Можливості" ? " ORDER BY published_at DESC LIMIT 300" : " ORDER BY published_at DESC LIMIT 60";
    const { results } = await db.prepare(query).bind(...binds).all();
    let leadArticle = null;
    if (!tag && !topic && !top && !results.some(a => a.card_style === "hero")) {
      leadArticle = await db.prepare(query.replace(" WHERE status = 'published'", " WHERE card_style = 'hero' AND status = 'published'").replace(/LIMIT \d+$/, "LIMIT 1")).bind(...binds).first();
    }
    // Закріплена новина може бути старшою за 60 останніх — тоді беремо її окремо.
    let pinnedArticle = null;
    if (!tag && !topic && !top) {
      pinnedArticle = results.find(a => a.pinned_at) || await db.prepare(query.replace(" WHERE status = 'published'", " WHERE " + pinActiveSql() + " AND status = 'published'").replace(/LIMIT \d+$/, "LIMIT 1")).bind(...binds).first();
    }
    const stories = !tag && !topic && !top ? (await followedStories(db)).filter(s => s.langs.includes(lang)) : [];
    const markup = renderHomepage({ articles: results, leadArticle, pinnedArticle, stories, lang, activeTag: tag, activeTopic: topic?.id, activeSort: top ? "top" : null, baseUrl });
    if (!availability) {
      if (top) return html(markup);
      const front = withFrontLayout(markup, lang);
      // Плитка на комп'ютері — лише статті й блоги: серед 60 останніх матеріалів їх замало, беремо окремо.
      const { results: articles } = await db.prepare(query.replace(/ ORDER BY published_at DESC LIMIT \d+$/,
        " AND EXISTS (SELECT 1 FROM json_each(CASE WHEN json_valid(tags) THEN tags ELSE '[]' END) AS front_filter WHERE front_filter.value IN ('Статті', ?)) ORDER BY published_at DESC LIMIT 32")).bind(BLOG_TAG).all();
      return html(withFrontFeed(front, { articles: articles || [], lang, baseUrl }));
    }
    if (!results.length) return unindexedPage(markup, 200);
    // Сторінка тегу з 1–2 матеріалами майже порожня: читачам показуємо, пошуковикам — noindex, follow
    // (Search Console, 24.12.2026). Щойно матеріалів стане MIN_INDEXED_TAG_STORIES, вона індексується знову.
    if (tag && !topic && results.length < MIN_INDEXED_TAG_STORIES) return unindexedPage(markup, 200);
    return html(markup.replace(/<link rel="alternate" hreflang="(de|pl|fr|ja)"[^>]*>/g,
      (link, locale) => availability[locale] ? link : ""));
  }

  return null;
}
