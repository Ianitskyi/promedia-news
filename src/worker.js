import { handleDonate } from "./lib/donate.js";
import { handleCommunity } from "./lib/community.js";
import { runDonationJobs } from "./lib/donations.js";
import { handlePublicRoute } from "./routes/public.js";
import { handleAuthRoute } from "./routes/auth.js";
import { handleAdminRoute } from "./routes/admin.js";
import { handleReaderRoute } from "./routes/readers.js";
import { purgeReaderData } from "./lib/readers.js";
import { handleLiveRoute } from "./routes/live.js";
import { handleProjectsAdminRoute } from "./routes/projectsAdmin.js";
import { handleProjectsPublicRoute } from "./routes/projects.js";
import { handleAnalyticsRoute } from "./routes/analytics.js";
import { publishDueArticles, schedulerStatus } from "./lib/scheduler.js";
import { handleInternalUpload } from "./lib/internalUpload.js";
import { handleEditorialReview } from "./lib/editorialReview.js";
import { handleApprovalRoute } from "./routes/approval.js";
import { auditPublished } from "./lib/approvalAudit.js";
import { aiCostsSummary } from "./lib/aiUsage.js";
import { runThreadsAutopost, refreshThreadsToken, threadsStatus } from "./lib/threads.js";
import { runSocialAutopost, socialStatus } from "./lib/socialPost.js";
import { runGermanTranslation, germanStatus } from "./lib/translateDe.js";
import { runLanguageTranslations, languageStatus, LANGUAGES } from "./lib/translateLang.js";
import { autoLanguageTarget, autoLanguageRedirect, withLanguageCookie } from "./lib/autoLanguage.js";

// Мовні версії news.promedia.report і projects.promedia.report (перша — типова, без префікса).
// Нова мова з'явилася — допишіть її сюди, і новачків з такою мовою браузера відкриватиме нею.
const SITE_LANGUAGES = ["uk", "en", "crh", "de", "pl", "fr"]; // pl — з 29.11.2026, fr — з 30.11.2026
// Японська (з 19.12.2026) — Новини, а з того ж дня й Проєкти (переклад ШІ).
const NEWS_LANGUAGES = [...SITE_LANGUAGES, "ja"];
const siteLanguages = (host) => (host === "news.promedia.report" || host === "projects.promedia.report" ? NEWS_LANGUAGES : SITE_LANGUAGES);
const AUTO_LANGUAGE_HOSTS = new Set(["news.promedia.report", "projects.promedia.report"]);

const EDGE_CACHE_SECONDS = 120;

// Сторінки, які рідко змінюються, але дорого читаються з D1 (перебирають усі новини),
// тримаємо в кеші довше. Головна й статті лишаються на 2 хвилини, щоб правки
// після публікації з'являлися швидко.
function edgeCacheSeconds(url) {
  const p = url.pathname.replace(/^\/(en|crh|de|pl|fr|ja)(?=\/|$)/, "") || "/";
  const q = url.searchParams;
  if (p === "/sitemap.xml") return 3600;
  if (p === "/news-sitemap.xml") return 600;
  if (/^\/archive(\/\d+)?\/?$/.test(p)) return 900;
  if (p === "/" && (q.has("tag") || q.has("topic") || q.get("sort") === "top")) return 600;
  if (p.startsWith("/tag/") || p.startsWith("/siuzhet/") || p.startsWith("/blohy/")) return 600;
  if (p === "/api/articles" && (q.has("tag") || q.has("mediaId") || q.has("before"))) return 600;
  if (p.startsWith("/project") || p.startsWith("/api/projects")) return 600;
  return EDGE_CACHE_SECONDS;
}
const NO_EDGE_CACHE = /^\/(admin|auth\/reader|api\/(admin|approvals|auth|me|reader|comments|setup|push|analytics|scheduler-status|threads-status|social-status|translation-status|export)|img-storage)(\/|$)/;

// Параметри, від яких справді залежить відповідь публічних сторінок і API.
// Усе інше (fbclid, utm_*, gclid, випадкові хвости від ботів) у ключ кешу не йде:
// інакше кожен перехід із Facebook/Telegram мав унікальну адресу, кеш промахувався
// й запит ішов у D1 (27.11.2026 знову вичерпали денний ліміт читань).
const CACHE_KEY_PARAMS = new Set(["tag", "topic", "sort", "before", "limit", "mediaId", "important", "withHero", "lang", "featured", "status"]);

function edgeCacheKey(url) {
  const key = new URL(url.origin + url.pathname);
  [...url.searchParams.keys()].filter(k => CACHE_KEY_PARAMS.has(k)).sort()
    .forEach(k => key.searchParams.set(k, url.searchParams.get(k)));
  return new Request(key.toString(), { method: "GET" });
}

function edgeCacheable(request, url) {
  return request.method === "GET"
    && !request.headers.has("Authorization")
    && !url.searchParams.has("nocache")
    && !NO_EDGE_CACHE.test(url.pathname);
}

// Сторінки адмінки не можна вбудувати в чужий сайт (захист від підміни кліків). Для статичних
// сторінок /admin/* ті самі заголовки задає public/_headers: вони віддаються повз воркер.
const isAdminPage = (url) => url.pathname === "/admin" || url.pathname.startsWith("/admin/");

function protectAdminPage(response) {
  const res = new Response(response.body, response);
  res.headers.set("X-Frame-Options", "SAMEORIGIN");
  res.headers.set("Content-Security-Policy", "frame-ancestors 'self'");
  res.headers.set("X-Content-Type-Options", "nosniff");
  if (!res.headers.has("Referrer-Policy")) res.headers.set("Referrer-Policy", "same-origin");
  return res;
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    if (isAdminPage(url)) return protectAdminPage(await handleRequest(request, env, ctx, url));
    if (!AUTO_LANGUAGE_HOSTS.has(url.hostname.toLowerCase())) return handleRequest(request, env, ctx, url);
    // Перший візит: відкриваємо мовою браузера (src/lib/autoLanguage.js).
    const languages = siteLanguages(url.hostname.toLowerCase());
    const target = autoLanguageTarget(request, url, languages);
    if (target) return autoLanguageRedirect(url, languages, target);
    return withLanguageCookie(request, url, await handleRequest(request, env, ctx, url), languages);
  },

  scheduled
};

async function handleRequest(request, env, ctx, url) {
    try {
      const uploadRes = await handleInternalUpload(request, env, url);
      if (uploadRes) return uploadRes;

      // Пожертва через віджет WayForPay на сайті: підпис запиту (src/lib/donate.js).
      const donateRes = await handleDonate(request, env, url);
      if (donateRes) return donateRes;
      // Заявки до Спільноти ПроМедіа (src/lib/community.js).
      const communityRes = await handleCommunity(request, env, url);
      if (communityRes) return communityRes;

      // Текстові трансляції «Наживо» — до кешу: сторінка закрита й оновлюється щохвилини (src/routes/live.js).
      const liveRes = await handleLiveRoute(request, env, url);
      if (liveRes) return liveRes;

      // Перегляд новини перед публікацією й кнопки «Погодити» / «Правки» (src/routes/approval.js, handoff 61).
      if (url.pathname.startsWith("/admin/preview/") || url.pathname === "/api/admin/approvals" || url.pathname.startsWith("/api/approvals/")) {
        const approvalRes = await handleApprovalRoute(request, env, url);
        if (approvalRes) return approvalRes;
      }

      // Незалежна перевірка тексту ChatGPT перед погодженням (src/lib/editorialReview.js).
      const reviewRes = await handleEditorialReview(request, env, url);
      if (reviewRes) return reviewRes;

      // Витрати на OpenAI (оцінка): сьогодні, місяць, 30 днів — без текстів і ключів.
      if (url.pathname === "/api/ai-costs") {
        return new Response(JSON.stringify(await aiCostsSummary(env)), {
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
        });
      }

      const analyticsRes = await handleAnalyticsRoute(request, env, url);
      if (analyticsRes) return analyticsRes;

      // Перевірка роботи розкладу: коли востаннє спрацював таймер і скільки новин чекає (без їхнього змісту).
      if (url.pathname === "/api/scheduler-status") {
        return new Response(JSON.stringify(await schedulerStatus(env.DB)), {
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
        });
      }

      // Стан автопостингу в Threads: що й коли пішло, остання помилка (без токенів).
      if (url.pathname === "/api/threads-status") {
        return new Response(JSON.stringify(await threadsStatus(env)), {
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
        });
      }

      // Стан автопостингу в Telegram і Bluesky (без токенів). ?check=1 — перевірити вхід у мережі.
      if (url.pathname === "/api/social-status") {
        return new Response(JSON.stringify(await socialStatus(env, { check: url.searchParams.get("check") === "1" })), {
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
        });
      }

      // Стан німецького автоперекладу: скільки перекладено, останні помилки (без текстів).
      // ?lang=pl — стан інших мов (src/lib/translateLang.js); без параметра — німецька, як і раніше.
      if (url.pathname === "/api/translation-status") {
        const statusLang = url.searchParams.get("lang");
        const status = statusLang && LANGUAGES[statusLang] ? await languageStatus(env.DB, statusLang) : await germanStatus(env.DB);
        return new Response(JSON.stringify(status), {
          headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
        });
      }

      // Роздача картинок з R2, якщо не налаштовано публічний домен бакета
      // (env.IMAGES_PUBLIC_BASE_URL). Зручно для локальної розробки.
      if (url.pathname.startsWith("/img-storage/")) {
        const key = url.pathname.replace("/img-storage/", "");
        // Range-запити потрібні відео: Safari на iPhone без них не програє MP4 (29.11.2026).
        const range = request.headers.get("Range");
        const object = await env.IMAGES.get(key, range ? { range: request.headers } : undefined);
        if (!object) return new Response("Not found", { status: 404 });
        const headers = new Headers();
        object.writeHttpMetadata(headers);
        headers.set("Cache-Control", "public, max-age=31536000, immutable");
        headers.set("Accept-Ranges", "bytes");
        if (range && object.range && "offset" in object.range) {
          const start = object.range.offset || 0;
          const length = object.range.length ?? (object.size - start);
          headers.set("Content-Range", `bytes ${start}-${start + length - 1}/${object.size}`);
          headers.set("Content-Length", String(length));
          return new Response(object.body, { status: 206, headers });
        }
        return new Response(object.body, { headers });
      }

      if (url.pathname.startsWith("/api/admin/projects")) {
        const res = await handleProjectsAdminRoute(request, env, url);
        if (res) return res;
      }

      // Акаунти читачів, коментарі, модерація (П3, src/routes/readers.js). Вимкнено без READER_ACCOUNTS_ENABLED.
      {
        const res = await handleReaderRoute(request, env, url, ctx);
        if (res) return res;
      }

      if (url.pathname.startsWith("/api/admin/")) {
        const res = await handleAdminRoute(request, env, url);
        if (res) return res;
      }

      if (url.pathname.startsWith("/api/auth/") || url.pathname === "/api/me" || url.pathname === "/api/setup") {
        const res = await handleAuthRoute(request, env, url);
        if (res) return res;
      }

      // Публічні сторінки й API однакові для всіх читачів, тож тримаємо їх у кеші
      // Cloudflare коротко (EDGE_CACHE_SECONDS): боти й сплески трафіку більше не
      // б'ють щоразу в D1 (25.11.2026 вичерпували денний ліміт читань).
      const cache = edgeCacheable(request, url) ? caches.default : null;
      const cacheKey = cache ? edgeCacheKey(url) : null;
      if (cache) {
        const hit = await cache.match(cacheKey);
        if (hit) return hit;
      }

      const publicRes = (await handleProjectsPublicRoute(request, env, url)) || (await handlePublicRoute(request, env, url));
      if (publicRes) {
        if (cache && publicRes.status === 200 && !publicRes.headers.has("Set-Cookie")) {
          const cached = new Response(publicRes.body, publicRes);
          if (!cached.headers.has("Cache-Control")) cached.headers.set("Cache-Control", "public, max-age=0, must-revalidate");
          const edge = cached.clone();
          edge.headers.set("Cache-Control", `public, max-age=${edgeCacheSeconds(url)}`);
          ctx.waitUntil(cache.put(cacheKey, edge));
          return cached;
        }
        return publicRes;
      }

      // Усе інше (статика: css, favicon, /admin SPA-шел, картинки логотипу)
      // віддається binding'ом assets — сюди доходимо лише якщо жоден
      // динамічний маршрут вище не спрацював.
      return env.ASSETS.fetch(request);
    } catch (err) {
      console.error(err);
      return new Response(JSON.stringify({ error: "internal_error" }), {
        status: 500,
        headers: { "Content-Type": "application/json; charset=utf-8" }
      });
    }
}

async function scheduled(event, env, ctx) {
    // Кожні 5 хвилин: відкрити новини, час публікації яких настав (src/lib/scheduler.js).
    ctx.waitUntil(publishDueArticles(env.DB).catch(e => console.error("scheduler", e)));
    // Threads і німецький переклад щоразу переглядають усю таблицю новин, а чекають
    // 2 години після правки — тож їм досить запуску раз на 15 хвилин (економія читань D1).
    const minute = new Date(event.scheduledTime || Date.now()).getUTCMinutes();
    if (minute % 15 < 5) {
      // Автопостинг у Threads (src/lib/threads.js) — після розкладу, щоб не заважати публікації.
      ctx.waitUntil(runThreadsAutopost(env).catch(e => console.error("threads", e)));
      // Telegram-канал і Bluesky — за тими самими правилами (src/lib/socialPost.js).
      ctx.waitUntil(runSocialAutopost(env).catch(e => console.error("social", e)));
      // Німецька версія: через 2 години після останньої правки (src/lib/translateDe.js).
      ctx.waitUntil(runGermanTranslation(env).catch(e => console.error("de-translate", e)));
      // Інші мови (польська з 28.11.2026): лише те, що увімкнено в ENABLED (src/lib/translateLang.js).
      ctx.waitUntil(runLanguageTranslations(env).catch(e => console.error("lang-translate", e)));
    }
    // Раз на годину: опубліковане збігається з погодженим Андрієм? Якщо ні — лист йому (src/lib/approvalAudit.js).
    if (minute < 5) ctx.waitUntil(auditPublished(env).catch(e => console.error("approval-audit", e)));
    if (event.cron === "17 3 * * *") {
      // Пожертви: нагадування за 3 дні до списання й листи тим, хто припинив підтримку (src/lib/donations.js).
      ctx.waitUntil(runDonationJobs(env).catch(e => console.error("donations", e)));
      ctx.waitUntil(refreshThreadsToken(env).catch(e => console.error("threads-token", e)));
      // Коментарі читачів: відхилені й видалені та розглянуті скарги живуть місяць (src/lib/readers.js).
      if (env.READER_ACCOUNTS_ENABLED === "true") ctx.waitUntil(purgeReaderData(env.DB).catch(e => console.error("reader-purge", e)));
      ctx.waitUntil(
        env.DB.prepare(
          "DELETE FROM articles WHERE deleted_at IS NOT NULL AND datetime(deleted_at) <= datetime('now', '-30 days')"
        ).run()
      );
    }
  }
