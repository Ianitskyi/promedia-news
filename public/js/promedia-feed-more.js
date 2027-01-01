// Мобільна стрічка news.promedia.report: на першому екрані 20 новин (10 угорі + 10 у стрічці),
// далі кнопка «Показати ще» — по 20, а коли завантажені новини скінчаться, догружаємо старіші з API.
(() => {
  if (!window.matchMedia("(max-width: 620px)").matches) return;
  const grid = document.querySelector(".restored-feed");
  if (!grid) return;
  // Мова сторінки; для de/pl/fr/ja — лише перекладені новини з API (19.12.2026).
  const htmlLang = (document.documentElement.lang || "uk").toLowerCase();
  const lang = ["en", "crh", "de", "pl", "fr", "ja"].find((l) => htmlLang.startsWith(l)) || "uk";
  const prefix = lang === "uk" ? "" : "/" + lang;
  const LABEL = { uk: "Показати ще", en: "Show more", crh: "Daa köster", de: "Mehr anzeigen", pl: "Pokaż więcej", fr: "Afficher plus", ja: "もっと見る" }[lang];
  const LOCALE = { en: "en-GB", de: "de-DE", pl: "pl-PL", fr: "fr-FR", ja: "ja-JP" }[lang] || "uk-UA";
  const FIRST = 10, STEP = 20;
  const feedCells = () => [...grid.querySelectorAll(".mosaic-cell")].filter(c =>
    !c.classList.contains("mosaic-cell--promo") && !c.classList.contains("mosaic-cell--mobile-listed") && !c.hasAttribute("data-promo-repeat"));
  feedCells().forEach((c, i) => { if (i >= FIRST) c.classList.add("mosaic-cell--later"); });

  const btn = document.createElement("button");
  btn.type = "button";
  btn.className = "feed-more";
  btn.textContent = LABEL;
  grid.after(btn);

  const fmt = (v) => {
    const d = new Date(v);
    return isNaN(d) ? "" : new Intl.DateTimeFormat(LOCALE, { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Kyiv" }).format(d);
  };
  const esc = (v) => String(v || "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const RUBRICS = {
    news: { uk: "Новини", en: "News", crh: "Haberler", de: "Nachrichten", pl: "Wiadomości", fr: "Actualités", ja: "ニュース" },
    articles: { uk: "Статті", en: "Articles", crh: "Maqaleler", de: "Artikel", pl: "Artykuły", fr: "Articles", ja: "記事" },
    statements: { uk: "Заяви", en: "Statements", crh: "Beyanatlar", de: "Erklärungen", pl: "Oświadczenia", fr: "Déclarations", ja: "声明" },
    press: { uk: "Пресреліз", en: "Press release", crh: "Basın bildirisi", de: "Pressemitteilung", pl: "Komunikat prasowy", fr: "Communiqué de presse", ja: "プレスリリース" },
    announce: { uk: "Можливості", en: "Opportunities", crh: "İmkânlar", de: "Chancen", pl: "Możliwości", fr: "Opportunités", ja: "募集・機会" }
  };
  let loading = false;

  btn.addEventListener("click", async () => {
    const hidden = feedCells().filter(c => c.classList.contains("mosaic-cell--later"));
    if (hidden.length) {
      hidden.slice(0, STEP).forEach(c => c.classList.remove("mosaic-cell--later"));
      return;
    }
    // «Топ» і тематичні добірки — фіксований список без догрузки з API.
    const q = new URLSearchParams(location.search);
    if (q.get("sort") || q.get("topic")) { btn.remove(); return; }
    if (loading) return;
    loading = true;
    const cells = feedCells();
    const last = cells[cells.length - 1]?.dataset.published;
    const params = new URLSearchParams({ limit: String(STEP) });
    if (last) params.set("before", last);
    const tag = new URLSearchParams(location.search).get("tag");
    if (tag) params.set("tag", tag);
    if (["de", "pl", "fr", "ja"].includes(lang)) params.set("lang", lang);
    try {
      const res = await fetch("/api/articles?" + params, { cache: "no-store" });
      const data = await res.json();
      const items = Array.isArray(data.items) ? data.items : [];
      const shown = new Set([...document.querySelectorAll("a[href*='/article/']")].filter(a => !a.closest(".front-articles, .front-more")).map(a => a.getAttribute("href").split("/article/")[1]));
      for (const item of items) {
        if (shown.has(item.slug)) continue;
        const title = item["title" + lang.charAt(0).toUpperCase() + lang.slice(1)] || item.title;
        const cell = document.createElement("div");
        cell.className = "mosaic-cell";
        cell.dataset.published = item.publishedAt || "";
        // Та сама картка, що й у стрічці: рубрика · час над заголовком (14.12.2026).
        const tags = Array.isArray(item.tags) ? item.tags : [];
        const kind = tags.includes("Статті") ? "article" : tags.includes("Пресреліз") ? "press-release" : (tags.includes("Можливості") || tags.includes("Анонс")) ? "announcement" : tags.includes("Заяви") ? "statement" : "news";
        const rubricKey = tags.includes("Пресреліз") ? "press" : (tags.includes("Можливості") || tags.includes("Анонс")) ? "announce" : tags.includes("Статті") ? "articles" : tags.includes("Заяви") ? "statements" : tags.includes("Новини") ? "news" : "";
        const rubric = RUBRICS[rubricKey] ? `<span class="feed-lead-rubric${rubricKey === "press" ? " feed-lead-rubric--press" : rubricKey === "announce" ? " feed-lead-rubric--announce" : rubricKey !== "news" ? " feed-lead-rubric--alt" : ""}">${esc(RUBRICS[rubricKey][lang])}</span> · ` : "";
        const when = item.publishedAt ? `<time datetime="${esc(item.publishedAt)}" data-pm-time="feed">${esc(fmt(item.publishedAt))}</time>` : "";
        // Допис у блозі — картка з портретом автора (src/lib/render.js, blogCard).
        if (item.blog && item.blog.name) {
          const b = item.blog, t = (d) => esc((d && (d[lang] || (lang !== "uk" && d.en) || d.uk)) || "");
          const initials = esc(String(b.name[lang] || b.name.en || b.name.uk).split(/\s+/).map(w => w[0]).slice(0, 2).join(""));
          cell.innerHTML = `<article class="article-card blog-card" data-content-kind="blog"><span class="blog-avatar" aria-hidden="true"><span>${initials}</span><img src="${esc(b.photo)}" alt="" loading="lazy" onerror="this.remove()"></span><div class="blog-card-text"><p class="blog-name">${t(b.name)}</p><p class="blog-role">${lang === "uk" ? "Блог" : lang === "ja" ? "ブログ" : "Blog"} · ${t(b.role)}</p><h3><a href="${prefix}/article/${esc(item.slug)}">${esc(title)}</a></h3></div></article>`;
          grid.appendChild(cell);
          continue;
        }
        cell.innerHTML = `<article class="article-card article-card--visual${item.isImportant ? " article-card--important" : ""}" data-content-kind="${kind === "article" ? "news" : kind}"><div class="article-card-body"><p class="feed-lead-meta article-card-kicker">${rubric}${when}</p><h3><a href="${prefix}/article/${esc(item.slug)}">${esc(title)}</a></h3></div></article>`;
        grid.appendChild(cell);
      }
      if (window.PMTime && typeof window.PMTime.refresh === "function") window.PMTime.refresh(grid);
      if (items.length < STEP) btn.remove();
    } catch {
      // Мережа недоступна — кнопка лишається, можна спробувати ще раз.
    } finally {
      loading = false;
    }
  });
})();
