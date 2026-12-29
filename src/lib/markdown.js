// Мінімальний markdown -> HTML конвертер без залежностей.
// Весь вхідний текст спершу екранується як plain text, тому довільний
// HTML/скрипти в тілі статті не можуть виконатись (XSS-safe за дизайном) —
// підтримуються лише явно розпізнані markdown-конструкції нижче.

export function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, (ch) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[ch]));
}

// Картки «Людей» і «Брендів» відкриваються лише зі скісною рискою в кінці; без неї — зайве
// переспрямування (307) для читача й Google. Дописуємо риску під час показу, тексти не змінюємо.
const profileUrl = (url) => url.replace(/^(https:\/\/(?:people|brands)\.promedia\.report(?:\/[a-z0-9-]+)+)(?=$|[?#])/, "$1/");

function inline(text) {
  let out = escapeHtml(text);
  // Keep URLs and image descriptions outside inline formatting rules.
  const tokens = [];
  let prefix = "\u0000PM";
  while (out.includes(prefix)) prefix += "X";
  const token = (html) => prefix + (tokens.push(html) - 1) + "\u0000";
  // зображення: ![alt](url)
  out = out.replace(/!\[([^\]]*)\]\((https?:\/\/[^\s)]+|\/img\/[^\s)]+)\)/g,
    (_, alt, url) => token('<img src="' + url + '" alt="' + alt + '" loading="lazy" />'));
  // посилання: [text](url)
  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g,
    (_, label, url) => token('<a href="' + profileUrl(url) + '" target="_blank" rel="noopener">' + formatInline(label) + '</a>'));
  // пошта: [text](mailto:адреса) — відкривається в поштовій програмі, без нової вкладки
  out = out.replace(/\[([^\]]+)\]\((mailto:[^\s()@]+@[^\s()@]+)\)/g,
    (_, label, url) => token('<a href="' + url + '">' + formatInline(label) + '</a>'));
  out = formatInline(out);
  return out.replace(new RegExp(prefix + "(\\d+)\\u0000", "g"), (_, index) => tokens[Number(index)]);
}

// Підпис або коротка примітка: той самий безпечний inline-рендер.
export function inlineMarkdown(text) {
  return inline(text);
}

function formatInline(text) {
  let out = text;
  // жирний / курсив
  out = out.replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>");
  out = out.replace(/(?<!\*)\*([^*]+)\*(?!\*)/g, "<em>$1</em>");
  // Жовтий маркер: ==ключова фраза==.
  out = out.replace(/==([^\n]+?)==/g, "<mark>$1</mark>");
  // Довідка до слова: {{слово::коротка довідка}} — підказка при наведенні або дотику, без JS.
  out = out.replace(/\{\{([^{}\n]+?)::([^{}\n]+?)\}\}/g,
    '<span class="term-note" tabindex="0"><span class="term-note__word">$1</span>' +
    '<span class="term-note__text" role="note">$2</span></span>');
  return out;
}

function youtubeEmbed(url) {
  let parsed;
  try { parsed = new URL(url); } catch (_) { return ""; }
  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  let id = "";
  if (host === "youtu.be") id = parsed.pathname.slice(1).split("/")[0];
  else if (host === "youtube.com" || host === "m.youtube.com" || host === "youtube-nocookie.com") {
    if (parsed.pathname === "/watch") id = parsed.searchParams.get("v") || "";
    else if (/^\/(embed|shorts|live)\//.test(parsed.pathname)) id = parsed.pathname.split("/")[2];
  }
  if (!/^[a-zA-Z0-9_-]{11}$/.test(id)) return "";
  // Start time: ?t=2855, ?t=47m35s, ?start=2855 (e.g. to open a long podcast at the right moment)
  const rawStart = parsed.searchParams.get("start") || parsed.searchParams.get("t") || "";
  let start = 0;
  if (/^\d+s?$/.test(rawStart)) start = parseInt(rawStart, 10);
  else {
    const m = rawStart.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
    if (m && rawStart) start = (+(m[1] || 0)) * 3600 + (+(m[2] || 0)) * 60 + (+(m[3] || 0));
  }
  const startParam = start > 0 ? "?start=" + start : "";
  return '<div class="youtube-embed"><iframe src="https://www.youtube-nocookie.com/embed/' + id + startParam +
    '" title="YouTube video player" loading="lazy" allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>';
}

// Markdown pipe-table support. Input is always escaped by inline(), never treated as HTML.
function tableCells(line) {
  const trimmed = line.trim().replace(/^\|/, "").replace(/\|$/, "");
  return trimmed.split(/(?<!\\)\|/).map((cell) => cell.replace(/\\\|/g, "|").trim());
}
function tableDivider(line, count) {
  const cells = tableCells(line);
  return cells.length === count && cells.every((cell) => /^:?-{3,}:?$/.test(cell));
}

export function markdownToHtml(md) {
  if (!md) return "";
  const lines = md.replace(/\r\n/g, "\n").split("\n");
  const htmlBlocks = [];
  let paragraph = [];
  let list = null; // { type: 'ul' | 'ol', items: [] }

  function flushParagraph() {
    if (paragraph.length) {
      htmlBlocks.push("<p>" + inline(paragraph.join(" ")) + "</p>");
      paragraph = [];
    }
  }
  function flushList() {
    if (list) {
      const tag = list.type;
      htmlBlocks.push(`<${tag}>` + list.items.map((it) => "<li>" + inline(it) + "</li>").join("") + `</${tag}>`);
      list = null;
    }
  }

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i].trim();
    if (i + 1 < lines.length && line.includes("|")) {
      const headers = tableCells(line);
      if (headers.length >= 2 && tableDivider(lines[i + 1], headers.length)) {
        flushParagraph(); flushList();
        const rows = [];
        i += 2;
        while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
          const cells = tableCells(lines[i]);
          rows.push(cells.slice(0, headers.length));
          i++;
        }
        i--;
        const cellsHtml = (cells, tag) => "<tr>" + headers.map((_, index) =>
          "<" + tag + ">" + inline(cells[index] || "") + "</" + tag + ">"
        ).join("") + "</tr>";
        htmlBlocks.push('<div class="article-table-scroll"><table><thead>' +
          cellsHtml(headers, "th") + "</thead><tbody>" +
          rows.map((row) => cellsHtml(row, "td")).join("") +
          "</tbody></table></div>");
        continue;
      }
    }

    if (line === "") {
      flushParagraph();
      flushList();
      continue;
    }

    // Тонка лінія: відокремлює службові примітки (підпис фото, виправлення, джерела) від тексту.
    if (/^(-{3,}|\*{3,})$/.test(line)) {
      flushParagraph();
      flushList();
      htmlBlocks.push('<hr class="article-notes-divider" />');
      continue;
    }

    // Фото на окремому рядку → <figure>; наступний рядок курсивом (*…*) → підпис одразу під фото.
    const image = line.match(/^!\[([^\]]*)\]\((https?:\/\/[^\s)]+|\/img\/[^\s)]+)\)$/);
    if (image) {
      flushParagraph(); flushList();
      // Підпис — рядок курсивом одразу під фото або через один порожній рядок
      // (так зберігає адмінка: фото й підпис — окремі абзаци).
      let captionAt = i + 1;
      if (!(lines[captionAt] || "").trim() && /^\*[^*].*[^*]\*$/.test((lines[captionAt + 1] || "").trim())) captionAt++;
      const next = (lines[captionAt] || "").trim();
      const caption = /^\*[^*].*[^*]\*$/.test(next) ? next.slice(1, -1) : "";
      if (caption) i = captionAt;
      // Інфографіки й карти (alt починається з «Інфографіка» / «Карта» / «Infographic» / «Map»)
      // на телефоні показуємо на всю ширину екрана, без бічних полів.
      const isChart = /^(Інфографіка|Карта|Infographic|Map)(?=[\s:]|$)/i.test(image[1].trim());
      htmlBlocks.push('<figure class="article-figure' + (isChart ? " article-figure--chart" : "") + '">' + inline(line) +
        (caption ? '<figcaption class="article-caption">' + inline(caption) + "</figcaption>" : "") + "</figure>");
      continue;
    }

    // Відео (29.11.2026): [video](url.mp4) — звичайний плеєр з кнопками, без автозапуску;
    // [loop](url.mp4) — коротке беззвучне зациклене відео замість GIF (вмикається, коли на екрані).
    // Рядок курсивом під ним — підпис (одразу або через порожній рядок).
    const video = line.match(/^\[(video|loop)\]\(([^\s)]+)\)$/i);
    if (video && isVideoUrl(video[2])) {
      flushParagraph(); flushList();
      let captionAt = i + 1;
      if (!(lines[captionAt] || "").trim() && /^\*[^*].*[^*]\*$/.test((lines[captionAt + 1] || "").trim())) captionAt++;
      const next = (lines[captionAt] || "").trim();
      const caption = /^\*[^*].*[^*]\*$/.test(next) ? next.slice(1, -1) : "";
      if (caption) i = captionAt;
      const src = video[2];
      const player = video[1].toLowerCase() === "loop"
        ? '<span class="pm-video-frame">' + loopVideoTag({ src, className: "article-video-el", label: caption.replace(/[*_]/g, "") }) + "</span>"
        : '<video class="article-video-el" controls preload="metadata" playsinline src="' + escapeHtml(src) + '"></video>';
      htmlBlocks.push('<figure class="article-video">' + player +
        (caption ? '<figcaption class="article-caption">' + inline(caption) + "</figcaption>" : "") + "</figure>");
      continue;
    }

    // Звукова доріжка: [audio](https://…/file.mp3) на окремому рядку; рядок курсивом під нею — підпис.
    const audio = line.match(/^\[audio\]\((https?:\/\/[^\s)]+\.(?:mp3|m4a|ogg|oga|wav|aac)(?:\?[^\s)]*)?)\)$/i);
    if (audio) {
      flushParagraph(); flushList();
      const next = (lines[i + 1] || "").trim();
      const caption = /^\*[^*].*[^*]\*$/.test(next) ? next.slice(1, -1) : "";
      if (caption) i++;
      htmlBlocks.push('<figure class="article-audio"><audio controls preload="none" src="' + escapeHtml(audio[1]) + '"></audio>' +
        (caption ? '<figcaption class="article-caption">' + inline(caption) + "</figcaption>" : "") + "</figure>");
      continue;
    }

    // Блок «Від редакції» (26.12.2026, рішення Андрія Яніцького): помітна врізка на блакитному тлі в рамці,
    // окремо від основного тексту (розкриття, примітка редакції). Синтаксис:
    //   :::note Від редакції
    //   абзаци, посилання, фото…
    //   :::
    // Мітка після «:::note» необов'язкова. Усередині — звичайна розмітка.
    const noteOpen = line.match(/^:::note(?:\s+(.*))?$/i);
    if (noteOpen) {
      flushParagraph(); flushList();
      const inner = [];
      let j = i + 1;
      while (j < lines.length && lines[j].trim() !== ":::") inner.push(lines[j++]);
      i = j;
      const label = (noteOpen[1] || "").trim();
      htmlBlocks.push('<aside class="editor-note">' +
        (label ? '<span class="editor-note__label">' + escapeHtml(label) + "</span>" : "") +
        markdownToHtml(inner.join("\n")) + "</aside>");
      continue;
    }

    // Розгортний блок (26.12.2026, рішення Андрія Яніцького): довгий додаток (повний текст листа, документа),
    // який читач розгортає й згортає сам, без JS. Синтаксис:
    //   :::fold Заголовок
    //   абзаци, списки, посилання…
    //   :::
    const foldOpen = line.match(/^:::fold\s+(.+)$/i);
    if (foldOpen) {
      flushParagraph(); flushList();
      const inner = [];
      let j = i + 1;
      while (j < lines.length && lines[j].trim() !== ":::") inner.push(lines[j++]);
      i = j;
      htmlBlocks.push('<details class="article-fold"><summary>' + escapeHtml(foldOpen[1].trim()) + "</summary>" +
        '<div class="article-fold__body">' + markdownToHtml(inner.join("\n")) + "</div></details>");
      continue;
    }

    // Саундтрек до статті (28.12.2026, рішення Андрія Яніцького): блакитний блок, що згортається.
    //   :::soundtrack Саундтрек до статті | Назва композиції
    //   пояснення, [youtube](…), *підпис*
    //   :::
    // Згорнутий за замовчуванням; відео вантажиться лише після розгортання (iframe loading="lazy").
    const trackOpen = line.match(/^:::soundtrack\s+([^|]+)\|\s*(.+)$/i);
    if (trackOpen) {
      flushParagraph(); flushList();
      const inner = [];
      let j = i + 1;
      while (j < lines.length && lines[j].trim() !== ":::") inner.push(lines[j++]);
      i = j;
      htmlBlocks.push('<details class="article-soundtrack"><summary><span class="article-soundtrack__head">' +
        '<span class="article-soundtrack__label">' + escapeHtml(trackOpen[1].trim()) + "</span>" +
        '<span class="article-soundtrack__title">' + escapeHtml(trackOpen[2].trim()) + "</span></span></summary>" +
        '<div class="article-soundtrack__body">' + markdownToHtml(inner.join("\n")) + "</div></details>");
      continue;
    }

    // «Читайте також» (13.12.2026, рішення Андрія Яніцького): окремий рядок
    // [Читайте також: Заголовок](https://…) — внутрішній банер на дотичний матеріал, а не згадка в тексті.
    // Мітка — те, що до двокрапки (Read also / Okuñız da / Lesen Sie auch / Czytaj także / À lire aussi).
    const readAlso = line.match(/^\[(Читайте також|Read also|Okuñız da|Lesen Sie auch|Czytaj także|À lire aussi):\s*([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/i);
    if (readAlso) {
      flushParagraph(); flushList();
      htmlBlocks.push('<aside class="read-also"><span class="read-also__label">' + escapeHtml(readAlso[1]) + '</span>' +
        '<a class="read-also__link" href="' + escapeHtml(readAlso[3]) + '">' + inline(readAlso[2]) + '</a></aside>');
      continue;
    }

    // Інтерактивна вставка (13.12.2026): [embed](/embeds/<назва>) — власна сторінка сайту з public/embeds/
    // (карта, інтерактивна діаграма) в iframe. Лише свої адреси /embeds/…, зовнішні не вставляємо.
    // Висоту сторінка повідомляє сама (postMessage pmEmbedHeight). Рядок курсивом під нею — підпис.
    const embedLine = line.match(/^\[embed\]\((\/embeds\/[a-z0-9-]+(?:\.html)?(?:\?[a-z0-9=&_-]*)?)\)$/i);
    if (embedLine) {
      flushParagraph(); flushList();
      let captionAt = i + 1;
      if (!(lines[captionAt] || "").trim() && /^\*[^*].*[^*]\*$/.test((lines[captionAt + 1] || "").trim())) captionAt++;
      const next = (lines[captionAt] || "").trim();
      const caption = /^\*[^*].*[^*]\*$/.test(next) ? next.slice(1, -1) : "";
      if (caption) i = captionAt;
      const src = embedLine[1];
      htmlBlocks.push('<figure class="article-embed"><iframe class="article-embed-frame" src="' + escapeHtml(src) +
        '" loading="lazy" title="' + escapeHtml(caption.replace(/[*_]/g, "") || "Інтерактивна графіка") + '"></iframe>' +
        (caption ? '<figcaption class="article-caption">' + inline(caption) + "</figcaption>" : "") +
        '<script>(function(f){window.addEventListener("message",function(e){if(e.origin!==location.origin||!e.data||!e.data.pmEmbedHeight)return;' +
        'document.querySelectorAll("iframe.article-embed-frame").forEach(function(x){if(x.contentWindow===e.source)x.style.height=Math.ceil(e.data.pmEmbedHeight)+"px"})})})();</script></figure>');
      continue;
    }

    const youtube = line.match(/^\[youtube\]\((https?:\/\/[^\s)]+)\)$/i);
    if (youtube) {
      flushParagraph(); flushList();
      const embed = youtubeEmbed(youtube[1]);
      const next = (lines[i + 1] || "").trim();
      const caption = embed && /^\*[^*].*[^*]\*$/.test(next) ? next.slice(1, -1) : "";
      if (caption) i++;
      htmlBlocks.push(embed
        ? (caption ? '<figure class="article-video">' + embed + '<figcaption class="article-caption">' + inline(caption) + "</figcaption></figure>" : embed)
        : "<p>" + inline(line) + "</p>");
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      flushParagraph();
      flushList();
      const level = heading[1].length;
      htmlBlocks.push(`<h${level}>` + inline(heading[2]) + `</h${level}>`);
      continue;
    }

    const quote = line.match(/^>\s?(.*)$/);
    if (quote) {
      flushParagraph();
      flushList();
      htmlBlocks.push("<blockquote><p>" + inline(quote[1]) + "</p></blockquote>");
      continue;
    }

    const ulItem = line.match(/^[-*]\s+(.*)$/);
    if (ulItem) {
      flushParagraph();
      if (!list || list.type !== "ul") { flushList(); list = { type: "ul", items: [] }; }
      list.items.push(ulItem[1]);
      continue;
    }

    const olItem = line.match(/^\d+\.\s+(.*)$/);
    if (olItem) {
      flushParagraph();
      if (!list || list.type !== "ol") { flushList(); list = { type: "ol", items: [] }; }
      list.items.push(olItem[1]);
      continue;
    }

    flushList();
    paragraph.push(line);
  }
  flushParagraph();
  flushList();

  return groupGalleries(htmlBlocks).join("\n");
}

// Галерея: два й більше фото поспіль (між ними лише порожні рядки) → карусель.
// Кожне фото зберігає свій підпис. Без JS гортається свайпом (scroll-snap);
// стрілки й лічильник додає public/js/promedia-gallery.js.
const FIGURE_PREFIX = '<figure class="article-figure">';
function groupGalleries(blocks) {
  const out = [];
  for (let i = 0; i < blocks.length; i++) {
    if (!blocks[i].startsWith(FIGURE_PREFIX)) { out.push(blocks[i]); continue; }
    const run = [];
    while (i < blocks.length && blocks[i].startsWith(FIGURE_PREFIX)) run.push(blocks[i++]);
    i--;
    if (run.length < 2) { out.push(run[0]); continue; }
    const slides = run.map((fig, n) => fig.replace(FIGURE_PREFIX,
      '<figure class="article-figure article-gallery-slide" data-index="' + (n + 1) + '">')).join("");
    out.push('<div class="article-gallery" data-gallery data-count="' + run.length + '">' +
      '<div class="article-gallery-track" tabindex="0">' + slides + '</div></div>');
  }
  return out;
}

// Проста версія без розмітки — для excerpt/OG-опису, коли він не задан вручну.
export function markdownToPlainText(md, maxLength) {
  const text = String(md ?? "")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, "")
    .replace(/\[youtube\]\([^)]+\)/gi, "")
    .replace(/\[audio\]\([^)]+\)/gi, "")
    .replace(/^:::(?:fold|soundtrack)\s[\s\S]*?^:::[ \t]*$/gim, "")
    .replace(/^:::(?:note)?.*$/gim, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/==([^\n]+?)==/g, "$1")
    .replace(/\{\{([^{}\n]+?)::[^{}\n]+?\}\}/g, "$1")
    .replace(/[#>*_`]/g, "")
    .replace(/\s+/g, " ")
    .trim();
  if (maxLength && text.length > maxLength) {
    return text.slice(0, maxLength - 1).trim() + "…";
  }
  return text;
}

// ---- Відео (29.11.2026): тут, а не в liveMedia.js, бо тести завантажують цей файл без імпортів. ----
const VIDEO_URL = /^(?:\/img\/[a-z0-9/_-]+|\/img-storage\/[a-z0-9/_-]+|https:\/\/[^\s"'<>]+)\.(?:mp4|webm)(?:\?[^\s"'<>]*)?$/i;

export function isVideoUrl(url) {
  return VIDEO_URL.test(String(url || "").trim());
}

function escapeAttr(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}

const PAUSE_LABEL = { uk: "Пауза", en: "Pause", crh: "Toqtat", de: "Pause", pl: "Pauza" };

// Беззвучне зациклене відео: без JS видно лише постер; promedia-live-media.js вмикає його,
// коли воно на екрані, і не вмикає при «зменшити рух» чи економії трафіку.
export function loopVideoTag({ src, poster = "", className = "", style = "", label = "", lang = "uk" }) {
  return `<video class="${escapeAttr(className)}" src="${escapeAttr(src)}"${poster ? ` poster="${escapeAttr(poster)}"` : ""}${style} muted loop playsinline preload="none" data-pm-autoplay${label ? ` aria-label="${escapeAttr(label)}"` : ""}></video>` +
    `<button type="button" class="pm-video-toggle" data-pm-video-toggle aria-label="${escapeAttr(PAUSE_LABEL[lang] || PAUSE_LABEL.en)}" hidden></button>`;
}

// ---- «Живі» обкладинки (29.11.2026) ----
// Рух — лише поверх кадру: повільне наближення, відблиск, легке мерехтіння світла.
// Сам знімок не змінюється (жодних «оживлених» облич, жестів, підморгувань): так вимагають
// редакційні стандарти ProMedia (п. 1 — не подаємо згенероване як документальне).
// Налаштування лежать у cover_crop_data (без нової міграції):
//   motion: "zoom" | "glint" | "shimmer" або кілька через «+» ("zoom+glint")
//   video:  "/img/news/файл.mp4" або "/img-storage/articles/….mp4" — коротке беззвучне
//           зациклене відео замість фото; фото обкладинки стає постером (і лишається для соцмереж).

export const COVER_MOTIONS = ["zoom", "glint", "shimmer"];

// Нормалізований список ефектів у сталому порядку.
export function coverMotions(meta) {
  const raw = meta && meta.motion;
  const list = Array.isArray(raw) ? raw : String(raw || "").split(/[+,\s]+/);
  const wanted = new Set(list.map((m) => String(m).trim().toLowerCase()));
  return COVER_MOTIONS.filter((m) => wanted.has(m));
}

export function coverVideoUrl(meta) {
  const v = meta && typeof meta.video === "string" ? meta.video.trim() : "";
  return isVideoUrl(v) ? v : "";
}

// Класи для контейнера, в якому лежить фото обкладинки.
export function liveClasses(meta) {
  const motions = coverMotions(meta);
  return motions.length ? " pm-live" + motions.map((m) => " pm-live--" + m).join("") : "";
}

// Позначка поверх анімованого знімка (cover_crop_data.animated = true): читач має бачити,
// що рух — справа редакції, а не документальне відео (правило Андрія Яніцького, 29.11.2026).
const ANIMATED_LABEL = { uk: "Анімоване фото", en: "Animated photo", crh: "Animatsiyalı fotoresim", de: "Animiertes Foto", pl: "Animowane zdjęcie" };
export function animatedBadge(meta, lang = "uk") {
  return meta && meta.animated === true
    ? `<span class="pm-animated-badge">${ANIMATED_LABEL[lang] || ANIMATED_LABEL.en}</span>` : "";
}

// render.js у тестах збирається без import-ів і отримує лише markdownToHtml та кілька інших функцій,
// тому помічники для обкладинок доступні й як властивість markdownToHtml.live.
markdownToHtml.live = { coverMotions, coverVideoUrl, liveClasses, loopVideoTag, animatedBadge };
