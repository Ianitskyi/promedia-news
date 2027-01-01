// Перегляд блоку «Що читаємо» на живій головній (прохання Андрія Яніцького, 01.01.2027, 14:26).
// Сторінка /pereglyad/shcho-chytaiemo/ — копія головної з блоком: noindex, без посилань із сайту.
// На звичайній головній блоку немає, доки вигляд не погоджено. Після рішення модуль або переноситься
// в постійний рендер, або видаляється разом із маршрутом у src/routes/public.js.
export const READING_PREVIEW_PATH = "/pereglyad/shcho-chytaiemo/";

const ITEMS = [
  { title: "Найкращі проєкти журналістики даних 2026 року. Вибір редакторки", source: "GIJN", lang: "англійською", url: "https://gijn.org/stories/2026-editors-picks-data-journalism/" },
  { title: "Міхал Фуя став журналістом року. Анджей Почобут — журналіст тридцятиліття", source: "Press.pl", lang: "польською", url: "https://www.press.pl/tresc/96315,michal-fuja-zostal-dziennikarzem-roku-2026_-andrzej-poczobut-z-tytulem-dziennikarza-xxx-lecia" },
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
.reading-side{flex:1 1 300px;min-width:0}
@media (max-width:620px){.reading-phone{display:block;margin:14px 0}.reading-side{display:none}}
/* Комп'ютер: та сама сітка на три колонки, що й у стрічці нижче. Головна з вищим фото — дві колонки,
   у третій — заголовки й «Що читаємо». */
@media (min-width:861px){
.feed-lead{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:auto 1fr;gap:20px}
.feed-lead>*{grid-column:3}
.feed-lead>.reading-lead{grid-column:1/3;grid-row:1/3}
.feed-lead>.feed-lead-side{grid-row:1}
.feed-lead>.reading-side{grid-row:2;align-self:start}
.feed-lead .feed-lead-media{aspect-ratio:4/3}
.feed-lead .feed-lead-title{font-size:clamp(26px,2.5vw,34px)}
.feed-lead .feed-lead-excerpt{font-size:18px}
.feed-lead-side .feed-lead-item:not(.feed-lead-item--pinned){padding:10px 0}
.feed-lead>.feed-lead-side{padding:16px 20px}
.feed-lead>.feed-lead-side .feed-lead-item:last-child{border-bottom:0;padding-bottom:0}
.reading-side .reading{padding:16px 20px 4px}
.reading-side .reading-item{padding:10px 0;gap:4px}
}
</style>`;

const block = () => `<section class="reading" aria-label="Що читаємо"><h2 class="reading-title">Що читаємо</h2>${ITEMS.map(i =>
  `<a class="reading-item" href="${i.url}" target="_blank" rel="noopener"><b>${i.title}</b><span>${i.source} (${i.lang})</span></a>`).join("")}</section>`;

const PHONE_AFTER = 6; // на телефоні — після шостої новини (Андрій Яніцький, 01.01.2027, 14:39)

// Позиція перед n-м <li> або, якщо пунктів рівно n-1, перед кінцем списку.
function slot(list, n, item) {
  const hits = [...list.matchAll(item)];
  if (hits.length >= n) return hits[n - 1].index;
  return list.indexOf("</ol>");
}

export function withReadingBlock(markup) {
  const start = markup.indexOf('<aside class="feed-lead-side"');
  const end = markup.indexOf("</aside>", start);
  if (start < 0 || end < 0) return markup;
  let head = markup.slice(0, start), side = markup.slice(start, end);
  const phone = `<li class="reading-phone">${block()}</li>`;
  // На телефоні новіші за головну стоять над нею окремим списком, решта — під нею.
  const newerAt = head.indexOf('<aside class="feed-lead-newer"');
  const newer = newerAt < 0 ? 0 : (head.slice(newerAt).match(/<li\b/g) || []).length;
  if (newer >= PHONE_AFTER) {
    const at = newerAt + slot(head.slice(newerAt), PHONE_AFTER + 1, /<li\b/g);
    head = head.slice(0, at) + phone + head.slice(at);
  } else {
    const at = slot(side, PHONE_AFTER - newer + 1, /<li class="(?![^"]*--newer)/g);
    side = side.slice(0, at) + phone + side.slice(at);
  }
  // Обгортка головної (з рядком «Стежимо» або без нього) отримує клас для сітки.
  head = head.replace(/<div class="feed-lead-col/, '<div class="reading-lead feed-lead-col');
  if (!head.includes("reading-lead")) head = head.replace('<article class="feed-lead-main', '<article class="reading-lead feed-lead-main');
  // Вище фото (4:3) на комп'ютері бере ту саму версію обкладинки, що й телефон, якщо вона є.
  const at = head.lastIndexOf('<a class="feed-lead-media');
  if (at >= 0) head = head.slice(0, at) + head.slice(at).replace(/(<source[^>]*media=")(\([^"]*\))"/, '$1$2, (min-width: 861px)"');
  return (head + side + `</aside><div class="reading-side">${block()}</div>` + markup.slice(end + 8)).replace("</head>", `${STYLE}</head>`);
}
