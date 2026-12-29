import { autoLanguageTarget, autoLanguageRedirect, withLanguageCookie, pathForLanguage } from "../src/lib/autoLanguage.js";
import { legacyNewsPath } from "../src/lib/legacyNews.js";

// Мовні версії promedia.report (перша — типова, без префікса). Нова мова з'явилася
// (наприклад, static/pl/) — допишіть її сюди, і новачків з такою мовою браузера
// відкриватиме нею. Правило вибору мови — src/lib/autoLanguage.js.
const SITE_LANGUAGES = ["uk", "en", "crh", "de", "pl", "fr", "ja"]; // pl — з 28.11.2026, fr — з 29.11.2026, ja — з 19.12.2026

// Заглушка «Сайт оновлюється». Щоб прибрати — поставити false.
const MAINTENANCE = false;
const MAINTENANCE_PAGE = `<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>ПроМедіа — оновлюємо сайт</title><style>body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:#f5f2ea;color:#0d0c5c;font-family:Montserrat,Arial,sans-serif;padding:24px;box-sizing:border-box}main{max-width:560px}img{width:120px;height:auto;margin-bottom:28px}h1{font-size:28px;line-height:1.2;margin:0 0 14px}p{font-size:17px;line-height:1.55;margin:0 0 12px}.line{width:40px;height:3px;background:#ffac33;margin:22px 0}.en{color:#4a4a7a;font-size:15px}a{color:#0d0c5c}</style></head><body><main><img src="/assets/logo.svg" alt="ПроМедіа"><h1>Сайт оновлюється</h1><p>Ми проводимо технічні роботи й скоро повернемося. Перепрошуємо за незручності.</p><p>Зв'язатися з нами: <a href="mailto:info@promedia.report">info@promedia.report</a></p><div class="line"></div><p class="en">The site is under maintenance. We'll be back shortly — sorry for the inconvenience.</p></main></body></html>`;

export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    // Старі адреси головного сайту (у т. ч. з мовним префіксом /en/, /crh/…) ведуть
    // туди, де ці розділи живуть тепер. Раніше /en/projects/… і /contacts давали 404,
    // а /projects/<slug> вело на неіснуючу адресу піддомену (Search Console, 30.11.2026).
    const legacy = url.pathname.match(/^(?:\/(en|crh|de|pl|fr|ja))?\/(news|projects|contacts)(\/.*)?$/);
    if (legacy) {
      const [, l = "", section, rest = ""] = legacy;
      const lp = (supported) => (l && supported.includes(l) ? `/${l}` : l ? "/en" : "");
      if (section === "news") {
        const old = legacyNewsPath(rest);
        if (old) return Response.redirect(`https://news.promedia.report${old.english && !l ? "/en" : lp(["en", "crh", "de", "pl", "fr", "ja"])}${old.path}`, 301);
        return Response.redirect(`https://news.promedia.report${lp(["en", "crh", "de", "pl", "fr", "ja"])}${rest || "/"}${url.search}`, 301);
      }
      if (section === "contacts") {
        return Response.redirect(`https://about.promedia.report${lp(["en", "crh", "de", "pl", "fr", "ja"])}/`, 301);
      }
      const base = `https://projects.promedia.report${lp(["en", "crh", "de", "pl", "fr", "ja"])}`;
      const slug = rest.match(/^\/([A-Za-z0-9-]+)\/?$/);
      if (slug && slug[1] !== "category") return Response.redirect(`${base}/project/${slug[1]}`, 301);
      return Response.redirect(`${base}/`, 301);
    }

    const isPage = !/\.[a-z0-9]{2,5}$/i.test(url.pathname) || url.pathname.endsWith(".html");
    if (MAINTENANCE && isPage) {
      return new Response(MAINTENANCE_PAGE, {
        status: 503,
        headers: { "content-type": "text/html; charset=utf-8", "retry-after": "3600", "cache-control": "no-store" }
      });
    }

    // Перший візит: відкриваємо мовою браузера, якщо така сторінка є в потрібній мові.
    const target = url.hostname === "promedia.report" ? autoLanguageTarget(request, url, SITE_LANGUAGES) : null;
    if (target) {
      const probe = new URL(url.href);
      probe.pathname = pathForLanguage(url.pathname, SITE_LANGUAGES, target);
      const exists = await env.ASSETS.fetch(new Request(probe.href, { method: "HEAD" }));
      if (exists.status < 400) return autoLanguageRedirect(url, SITE_LANGUAGES, target);
    }

    return withLanguageCookie(request, url, await env.ASSETS.fetch(request), SITE_LANGUAGES);
  }
};
