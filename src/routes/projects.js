import { renderProjectsHomepage, renderProjectPage } from "../lib/projectRender.js";
import { ukrainianTypographyReplacer } from "../lib/typography.js";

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

function parseJson(value) {
  try { return JSON.parse(value || "[]"); } catch { return []; }
}

function publicProjectCoverUrl(value) {
  const raw = String(value || "").trim();
  if (!raw) return "";

  const base = "https://projects.promedia.report";
  const projectMarker = "/storage/app/media/projects/";
  const mediaMarker = "/storage/app/media/";
  const lower = raw.toLowerCase();

  let i = lower.indexOf(projectMarker);
  if (i >= 0) {
    const file = decodeURIComponent(raw.slice(i + projectMarker.length));
    return `${base}/img/projects/${file.split("/").map(encodeURIComponent).join("/")}`;
  }

  i = lower.indexOf(mediaMarker);
  if (i >= 0) {
    const file = decodeURIComponent(raw.slice(i + mediaMarker.length));
    return `${base}/img/projects/${file.split("/").map(encodeURIComponent).join("/")}`;
  }

  if (raw.startsWith("projects/")) {
    const file = decodeURIComponent(raw.slice("projects/".length));
    return `${base}/img/projects/${file.split("/").map(encodeURIComponent).join("/")}`;
  }

  if (raw.startsWith("/img/projects/")) return base + raw;

  try { return new URL(raw, base).toString(); } catch { return ""; }
}

function publicProjectImageUrl(raw) {
  if (!raw) return null;
  const value = String(raw).trim();

  const marker = "/storage/app/media/projects/";
  const lower = value.toLowerCase();
  const markerIndex = lower.indexOf(marker);
  if (markerIndex >= 0) {
    const file = value.slice(markerIndex + marker.length);
    return `https://projects.promedia.report/img/projects/${file}`;
  }

  if (value.startsWith("projects/")) {
    return `https://projects.promedia.report/img/${value}`;
  }

  if (/^https?:\/\//i.test(value)) return value;
  if (value.startsWith("/img/projects/")) return `https://projects.promedia.report${value}`;
  if (value.startsWith("img/projects/")) return `https://projects.promedia.report/${value}`;

  return value.startsWith("/")
    ? `https://projects.promedia.report${value}`
    : `https://projects.promedia.report/${value}`;
}

function serialize(project) {
  return {
    slug: project.slug,
    title: project.title,
    titleEn: project.title_en,
    titleCrh: project.title_crh,
    titleDe: project.title_de, titlePl: project.title_pl, titleFr: project.title_fr, titleJa: project.title_ja,
    excerpt: project.excerpt,
    excerptEn: project.excerpt_en,
    excerptCrh: project.excerpt_crh,
    excerptDe: project.excerpt_de, excerptPl: project.excerpt_pl, excerptFr: project.excerpt_fr, excerptJa: project.excerpt_ja,
    bodyMd: project.body_md,
    bodyMdEn: project.body_md_en,
    bodyMdCrh: project.body_md_crh,
    workMd: project.work_md, workMdEn: project.work_md_en, workMdCrh: project.work_md_crh,
    resultsMd: project.results_md, resultsMdEn: project.results_md_en, resultsMdCrh: project.results_md_crh,
    coverImageUrl: publicProjectImageUrl(project.cover_image_url),
    coverImageUrlEn: publicProjectImageUrl(project.cover_image_url_en),
    coverCropData: project.cover_crop_data,
    partner: project.partner,
    partnerEn: project.partner_en,
    partnerCrh: project.partner_crh,
    donor: project.donor,
    donorEn: project.donor_en,
    donorCrh: project.donor_crh,
    projectStatus: project.project_status,
    startDate: project.start_date,
    endDate: project.end_date,
    periodLabel: project.period_label, periodLabelEn: project.period_label_en, periodLabelCrh: project.period_label_crh, periodLabelDe: project.period_label_de, periodLabelPl: project.period_label_pl, periodLabelFr: project.period_label_fr, periodLabelJa: project.period_label_ja,
    websiteUrl: project.website_url,
    tags: parseJson(project.tags),
    isFeatured: Boolean(project.is_featured),
    isKey: Boolean(project.is_key),
    publishedAt: project.published_at,
    url: `https://projects.promedia.report/project/${project.slug}`
  };
}

export async function handleProjectsPublicRoute(request, env, url) {
  const host = url.hostname.toLowerCase();
  const isProjectsHost = host === "projects.promedia.report" || host.startsWith("projects.");
  const pathMatch = url.pathname.match(/^\/(en|crh|de|pl|fr|ja)(?=\/|$)/);
  const lang = pathMatch ? pathMatch[1] : "uk";
  const path = pathMatch ? (url.pathname.replace(/^\/(en|crh|de|pl|fr|ja)/, "") || "/") : url.pathname;
  const db = env.DB;

  if (url.pathname === "/api/projects" && request.method === "OPTIONS") return corsJson({}, 204);

  if (url.pathname === "/api/projects" && request.method === "GET") {
    const featured = url.searchParams.get("featured");
    const status = url.searchParams.get("status");
    const limit = Math.min(parseInt(url.searchParams.get("limit") || "50", 10) || 50, 100);
    let query = "SELECT * FROM projects WHERE publication_status = 'published' AND deleted_at IS NULL";
    const binds = [];
    // The main ProMedia site consumes this endpoint without query parameters.
    // Keep that integration limited to the selected projects; callers that need
    // the full catalogue can explicitly request `featured=0`.
    if (featured === null || featured === "" || featured === "1" || featured === "true") query += " AND is_featured = 1";
    if (["upcoming", "active", "completed"].includes(status)) { query += " AND project_status = ?"; binds.push(status); }
    // Record creation is an editorial timestamp, not the project's chronology.
    // Keep undated projects below every project with a start date.
    query += " ORDER BY CASE WHEN start_date IS NULL OR start_date = '' THEN 1 ELSE 0 END ASC, start_date DESC, id DESC LIMIT ?";
    binds.push(limit);
    const { results } = await db.prepare(query).bind(...binds).all();
    return corsJson({ items: results.map(serialize) });
  }

  const apiMatch = url.pathname.match(/^\/api\/projects\/([a-z0-9-]+)$/);
  if (apiMatch && request.method === "GET") {
    const project = await db.prepare("SELECT * FROM projects WHERE slug = ? AND publication_status = 'published' AND deleted_at IS NULL").bind(apiMatch[1]).first();
    return project ? corsJson({ item: serialize(project) }) : corsJson({ error: "not_found" }, 404);
  }

  if (!isProjectsHost) return null;

  const baseUrl = "https://projects.promedia.report";
  const prefix = lang === "uk" ? "" : `/${lang}`;

  // Новини живуть лише на news.promedia.report. Раніше projects.promedia.report віддавав
  // ті самі ~640 сторінок новин (статті, архів, розсилка) — Google бачив повні дублікати
  // й відмовлявся їх індексувати (Search Console, 30.11.2026). Тепер — 301 на оригінал.
  if (request.method === "GET" && (/^\/(article\/|archive(\/|$)|rozsylka(\/|$)|tag\/)/.test(path) || url.pathname === "/news-sitemap.xml")) {
    return Response.redirect(`https://news.promedia.report${url.pathname}${url.search}`, 301);
  }

  // robots.txt і sitemap.xml саме проєктів (раніше тут віддавався sitemap новин).
  if (url.pathname === "/robots.txt" && request.method === "GET") {
    return new Response(`User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin/\n\nSitemap: ${baseUrl}/sitemap.xml\n`, {
      headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" }
    });
  }
  if (url.pathname === "/sitemap.xml" && request.method === "GET") {
    const { results } = await db.prepare("SELECT slug, published_at, updated_at, title_de, title_pl, title_fr, title_ja FROM projects WHERE publication_status = 'published' AND deleted_at IS NULL ORDER BY id DESC").all();
    const esc = (v) => String(v || "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
    const forLangs = (p, withDe, withPl, withFr, withJa) => ({ uk: `${baseUrl}${p}`, en: `${baseUrl}/en${p}`, crh: `${baseUrl}/crh${p}`, ...(withDe ? { de: `${baseUrl}/de${p}` } : {}), ...(withPl ? { pl: `${baseUrl}/pl${p}` } : {}), ...(withFr ? { fr: `${baseUrl}/fr${p}` } : {}), ...(withJa ? { ja: `${baseUrl}/ja${p}` } : {}) });
    const entry = (urls, lastmod) => Object.values(urls).map((loc) => `<url>\n  <loc>${esc(loc)}</loc>${lastmod ? `\n  <lastmod>${esc(lastmod)}</lastmod>` : ""}${Object.entries(urls).map(([l, href]) => `\n  <xhtml:link rel="alternate" hreflang="${l}" href="${esc(href)}" />`).join("")}\n  <xhtml:link rel="alternate" hreflang="x-default" href="${esc(urls.uk)}" />\n</url>`).join("\n");
    const day = (v) => { const d = new Date(v || ""); return Number.isNaN(d.getTime()) ? "" : d.toISOString().slice(0, 10); };
    const parts = [entry(forLangs("/", true, results.some((p) => p.title_pl), results.some((p) => p.title_fr), results.some((p) => p.title_ja)), "")];
    results.forEach((p) => parts.push(entry(forLangs(`/project/${p.slug}`, Boolean(p.title_de), Boolean(p.title_pl), Boolean(p.title_fr), Boolean(p.title_ja)), day(p.updated_at || p.published_at))));
    return new Response(`<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"\n        xmlns:xhtml="http://www.w3.org/1999/xhtml">\n${parts.join("\n")}\n</urlset>\n`, {
      headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=3600" }
    });
  }

  // Старі адреси з promedia.report/projects/… приходять сюди як /<slug> і /category/<x>
  // (без /project/) і давали 404. Ведемо на сторінку проєкту або на каталог.
  if (request.method === "GET" && /^\/category\/[A-Za-z0-9-]+\/?$/.test(path)) {
    return Response.redirect(`${baseUrl}${prefix}/`, 301);
  }
  const legacySlug = request.method === "GET" && path.match(/^\/([A-Za-z0-9-]+)\/?$/);
  if (legacySlug && legacySlug[1] !== "project") {
    const found = await db.prepare("SELECT slug FROM projects WHERE lower(slug) = lower(?) AND publication_status = 'published' AND deleted_at IS NULL").bind(legacySlug[1]).first();
    if (found) return Response.redirect(`${baseUrl}${prefix}/project/${found.slug}`, 301);
  }
  if (path === "/" && request.method === "GET") {
    // The projects site is the complete catalogue. The four selected cards are
    // reserved for the main ProMedia homepage, which reads the public API.
    const { results } = await db.prepare("SELECT * FROM projects WHERE publication_status = 'published' AND deleted_at IS NULL ORDER BY CASE WHEN start_date IS NULL OR start_date = '' THEN 1 ELSE 0 END ASC, start_date DESC, id DESC").all();
    const allTags = Array.from(new Set(results.flatMap((project) => parseJson(project.tags)))).sort((a, b) => String(a).localeCompare(String(b), "uk"));
    const selectedTag = url.searchParams.get("tag") || "";
    // Німецькою — лише вже перекладені проєкти (переклад робить ШІ, src/lib/translateDe.js).
    // Польською (29.11.2026) — так само лише перекладені (src/lib/translateLang.js).
    const inLang = lang === "de" ? results.filter((project) => project.title_de) : lang === "pl" ? results.filter((project) => project.title_pl) : lang === "fr" ? results.filter((project) => project.title_fr) : lang === "ja" ? results.filter((project) => project.title_ja) : results;
    const filtered = selectedTag ? inLang.filter((project) => parseJson(project.tags).includes(selectedTag)) : inLang;
    return new Response(renderProjectsHomepage({ projects: filtered, lang, baseUrl, allTags, selectedTag }), { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  const projectMatch = path.match(/^\/project\/([A-Za-z0-9-]+)$/);
  if (projectMatch && request.method === "GET") {
    const project = await db.prepare("SELECT * FROM projects WHERE slug = ? AND publication_status = 'published' AND deleted_at IS NULL").bind(projectMatch[1]).first();
    if (!project) return new Response("Not found", { status: 404 });
    if (lang === "de" && !project.title_de) return Response.redirect(`${baseUrl}/en/project/${project.slug}`, 302);
    if (lang === "pl" && !project.title_pl) return Response.redirect(`${baseUrl}/en/project/${project.slug}`, 302);
    if (lang === "fr" && !project.title_fr) return Response.redirect(`${baseUrl}/en/project/${project.slug}`, 302);
    if (lang === "ja" && !project.title_ja) return Response.redirect(`${baseUrl}/en/project/${project.slug}`, 302);
    return new Response(renderProjectPage({ project, lang, baseUrl }), { headers: { "Content-Type": "text/html; charset=utf-8" } });
  }

  return null;
}
