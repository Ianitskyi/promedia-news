// Перегляд блоку «Що читаємо» на живій головній (прохання Андрія Яніцького, 01.01.2027, 14:26).
// Сторінка /pereglyad/shcho-chytaiemo/ — копія головної з блоком: noindex, без посилань із сайту.
// На звичайній головній блоку немає, доки вигляд не погоджено. Після рішення модуль або переноситься
// в постійний рендер, або видаляється разом із маршрутом у src/routes/public.js.
export const READING_PREVIEW_PATH = "/pereglyad/shcho-chytaiemo/";

const ITEMS = [
  { title: "Найкращі проєкти журналістики даних 2026 року. Вибір редакторки", source: "GIJN", lang: "англійською", url: "https://gijn.org/stories/2026-editors-picks-data-journalism/" },
  { title: "Колапс Google, скорочення в RTL і нацистське минуле. Злети й провали медіа 2026 року", source: "Medieninsider", lang: "німецькою", url: "https://medieninsider.com/google-kollaps-rtl-kuerzungen-und-nsdap-vergangenheiten-die-medien-tops-und-flops-2026/29173/" },
  { title: "Міхал Фуя став журналістом року. Анджей Почобут — журналіст тридцятиліття", source: "Press.pl", lang: "польською", url: "https://www.press.pl/tresc/96315,michal-fuja-zostal-dziennikarzem-roku-2026_-andrzej-poczobut-z-tytulem-dziennikarza-xxx-lecia" },
  { title: "ШІ робить моніторинг. А хто зробить репортаж?", source: "Giak", lang: "французькою", url: "https://giak.substack.com/p/lia-fait-la-veille-qui-fera-le-reportage" },
  { title: "Як 2026 рік змінив журналістику. Висновки Інституту Reuters", source: "Reuters Institute", lang: "англійською", url: "https://reutersinstitute.politics.ox.ac.uk/news/how-2026-shaped-journalism-insights-reuters-institutes-work" }
];

const STYLE = `<style>
.reading{background:#FEF3E8;border-radius:16px;padding:20px 20px 6px;box-sizing:border-box;font-family:var(--sans);color:#0D0C5C}
.reading-title{margin:0 0 4px;font-size:22px;line-height:1.2;font-weight:800}
.reading-item{display:flex;flex-direction:column;gap:6px;padding:14px 0;border-top:1px solid #f0dcc6;color:#0D0C5C;text-decoration:none}
.reading-title+.reading-item{border-top:0}
.reading-item b{font-size:16px;line-height:1.3;font-weight:600}
.reading-item span{font-size:13px;line-height:1.35;color:#5b5470}
@media (hover:hover){.reading-item:hover b{color:#9a5b00}}
.reading-item:focus-visible{outline:2px solid #0D0C5C;outline-offset:3px}
.reading-phone{display:none;list-style:none}
@media (max-width:620px){.reading-phone{display:block;margin:12px 0}.reading-cell{display:none!important}}
</style>`;

const block = () => `<section class="reading" aria-label="Що читаємо"><h2 class="reading-title">Що читаємо</h2>${ITEMS.map(i =>
  `<a class="reading-item" href="${i.url}" target="_blank" rel="noopener"><b>${i.title}</b><span>${i.source} (${i.lang})</span></a>`).join("")}</section>`;

// Вставляє html перед n-м збігом шаблону, рахуючи від позиції from.
function insertBefore(markup, pattern, n, from, html) {
  if (from < 0) return markup;
  const hits = [...markup.slice(from).matchAll(pattern)];
  const hit = hits[n - 1];
  return hit ? markup.slice(0, from + hit.index) + html + markup.slice(from + hit.index) : markup;
}

export function withReadingBlock(markup) {
  // Комп'ютер: третя клітинка мозаїки, тобто верх правої колонки.
  let out = insertBefore(markup, /<[a-z]+[^>]*class="mosaic-cell[^>]*>/g, 3, markup.search(/class="[^"]*restored-feed/),
    `<div class="mosaic-cell reading-cell">${block()}</div>`);
  // Телефон: після третього заголовка в списку під головною новиною.
  out = insertBefore(out, /<li\b/g, 4, out.search(/class="feed-lead-list/), `<li class="reading-phone">${block()}</li>`);
  return out.replace("</head>", `${STYLE}</head>`);
}
