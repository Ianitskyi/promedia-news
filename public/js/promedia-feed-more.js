// Мобільна стрічка news.promedia.report: на першому екрані 20 новин (10 угорі + 10 у стрічці),
// далі кнопка «Показати ще» — по 20, а коли завантажені новини скінчаться, догружаємо старіші з API.
(() => {
  if (!window.matchMedia("(max-width: 620px)").matches) return;
  const grid = document.querySelector(".restored-feed");
  if (!grid) return;
  const lang = (document.documentElement.lang || "uk").toLowerCase().startsWith("en") ? "en"
    : (document.documentElement.lang || "").toLowerCase().startsWith("crh") ? "crh" : "uk";
  const prefix = lang === "uk" ? "" : "/" + lang;
  const LABEL = { uk: "Показати ще", en: "Show more", crh: "Daa köster" }[lang];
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
    return isNaN(d) ? "" : new Intl.DateTimeFormat(lang === "en" ? "en-GB" : "uk-UA", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Kyiv" }).format(d);
  };
  const esc = (v) => String(v || "").replace(/[&<>"]/g, (ch) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[ch]));
  const RUBRICS = {
    news: { uk: "Новини", en: "News", crh: "Haberler" },
    articles: { uk: "Статті", en: "Articles", crh: "Maqaleler" },
    statements: { uk: "Заяви", en: "Statements", crh: "Beyanatlar" },
    press: { uk: "Пресреліз", en: "Press release", crh: "Basın bildirisi" },
    announce: { uk: "Можливості", en: "Opportunities", crh: "İmkânlar" }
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
    try {
      const res = await fetch("/api/articles?" + params, { cache: "no-store" });
      const data = await res.json();
      const items = Array.isArray(data.items) ? data.items : [];
      const shown = new Set([...document.querySelectorAll("a[href*='/article/']")].map(a => a.getAttribute("href").split("/article/")[1]));
      for (const item of items) {
        if (shown.has(item.slug)) continue;
        const title = (lang === "en" && item.titleEn) || (lang === "crh" && item.titleCrh) || item.title;
        const cell = document.createElement("div");
        cell.className = "mosaic-cell";
        cell.dataset.published = item.publishedAt || "";
        // Та сама картка, що й у стрічці: рубрика · час над заголовком (14.12.2026).
        const tags = Array.isArray(item.tags) ? item.tags : [];
        const kind = tags.includes("Статті") ? "article" : tags.includes("Пресреліз") ? "press-release" : (tags.includes("Можливості") || tags.includes("Анонс")) ? "announcement" : tags.includes("Заяви") ? "statement" : "news";
        const rubricKey = tags.includes("Пресреліз") ? "press" : (tags.includes("Можливості") || tags.includes("Анонс")) ? "announce" : tags.includes("Статті") ? "articles" : tags.includes("Заяви") ? "statements" : tags.includes("Новини") ? "news" : "";
        const rubric = RUBRICS[rubricKey] ? `<span class="feed-lead-rubric${rubricKey === "press" ? " feed-lead-rubric--press" : rubricKey === "announce" ? " feed-lead-rubric--announce" : rubricKey !== "news" ? " feed-lead-rubric--alt" : ""}">${esc(RUBRICS[rubricKey][lang])}</span> · ` : "";
        const when = item.publishedAt ? `<time datetime="${esc(item.publishedAt)}" data-pm-time="feed">${esc(fmt(item.publishedAt))}</time>` : "";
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
