// Комп'ютер (рішення Андрія Яніцького, 01.01.2027): права колонка — стрічка новин до самого низу сторінки,
// а в плитці з великими картинками ліворуч — лише статті й блоги. Телефон і планшет без змін.
import { renderHomepage } from "./render.js";

const STYLE = `<style>
.front-side{display:contents}
.front-articles.restored-feed,.feed-lead-side.front-more{display:none}
@media (min-width:861px){
.front{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:auto auto 1fr;column-gap:20px;margin:8px 0 40px}
.front>*{grid-column:1/3}
.front>.feed-lead{display:contents}
.front .reading-lead{grid-column:1/3;grid-row:1}
.front>.pm-nl-slot{grid-row:2}
.magazine-home .front>.restored-feed{display:none}
.magazine-home .front>.front-articles.restored-feed{display:block;grid-row:3;align-self:start;margin-top:24px}
.front-side{display:flex;flex-direction:column;gap:20px;grid-column:3;grid-row:1/4;align-self:start;min-width:0}
.front-side>*{flex:none;width:100%}
.front-side .feed-lead-item--extra{display:flex}
.front-articles .front-cut{display:none}
.front-side .front-dup,.front-side .reading-phone,.front-side .front-cut{display:none}
.front-side .feed-lead-side{padding:16px 20px}
.front-side .feed-lead-side.front-more{display:block}
.front-side .feed-lead-side.front-more.front-cut{display:none}
.front-side .feed-lead-item:not(.feed-lead-item--pinned){padding:10px 0}
}
</style>`;

const MIN_TILES = 4; // замало статей цією мовою — лишаємо звичайну плитку

const slugOf = (cell) => (cell.match(/href="[^"]*\/article\/([a-z0-9-]+)"/) || [])[1] || "";
const kindOf = (cell) => (cell.match(/data-content-kind="([^"]+)"/) || [])[1] || "";

// Клітинки плитки: [розмітка до плитки, масив клітинок, решта сторінки].
function splitGrid(markup) {
  const open = '<div class="article-grid restored-feed">';
  const start = markup.indexOf(open);
  const end = markup.indexOf('<p class="archive-link"', start);
  if (start < 0 || end < 0) return null;
  const inner = markup.slice(start + open.length, end).replace(/<\/div>\s*$/, "");
  return { start, end, cells: inner.split(/(?=<div class="mosaic-cell)/).filter(c => c.startsWith("<div")) };
}

// Картки статей малює той самий рендер: перші шість місць (головна й заголовки) займають заглушки.
function articleTiles(articles, lang, baseUrl) {
  const stub = Array.from({ length: 6 }, (_, i) => ({
    id: -1 - i, slug: `front-stub-${i}`, title: "—", excerpt: "", tags: "[]",
    card_style: i ? "auto" : "hero", published_at: new Date(Date.now() - i * 1000).toISOString()
  }));
  const grid = splitGrid(renderHomepage({ articles: [...stub, ...articles], stories: [], lang, baseUrl }));
  return (grid ? grid.cells : []).filter(c => !slugOf(c).startsWith("front-stub-"))
    .map(c => c.replace(" mosaic-cell--mobile-listed", ""));
}

// Рядок стрічки з картки: рубрика · час і заголовок.
function headline(cell) {
  const meta = (cell.match(/<p class="feed-lead-meta article-card-kicker">([\s\S]*?)<\/p>/) || [])[1];
  const link = (cell.match(/<h3[^>]*>\s*(<a [\s\S]*?<\/a>)/) || [])[1];
  if (!link) return "";
  const important = cell.includes("article-card--important") ? " feed-lead-item--important" : "";
  return `<li class="feed-lead-item${important}">${meta ? `<p class="feed-lead-meta">${meta}</p>` : ""}${link}</li>`;
}

export function withFrontFeed(markup, { articles, lang, baseUrl }) {
  const open = markup.indexOf('<section class="feed-lead');
  const side = markup.indexOf('<aside class="feed-lead-side"');
  const sectionEnd = markup.indexOf("</section>", markup.indexOf("</aside>", side));
  if (open < 0 || side < 0) return markup;

  // Головна й закріплена вже на першому екрані, у плитці їх не повторюємо.
  const lead = slugOf(markup.slice(markup.indexOf("<article", open), side));
  const pinnedItem = (markup.slice(open, sectionEnd).match(/<li class="[^"]*--pinned[\s\S]*?<\/li>/) || [])[0] || "";
  const pinned = slugOf(pinnedItem);
  const tiles = articleTiles(articles.filter(a => a.slug !== lead && a.slug !== pinned), lang, baseUrl);
  const tiled = new Set(tiles.map(slugOf).filter(Boolean));
  const grid = splitGrid(markup);
  if (!grid || tiled.size < MIN_TILES) return markup;

  // Статті з плитки не дублюємо заголовком у правій колонці.
  let column = markup.slice(side, markup.lastIndexOf("</section>", markup.indexOf('<div class="pm-nl-slot"', side) < 0 ? grid.start : markup.indexOf('<div class="pm-nl-slot"', side)));
  const columnEnd = side + column.length;
  column = column.replace(/<li class="(feed-lead-item[^"]*)"([\s\S]*?)<\/li>/g, (li, cls, rest) =>
    !cls.includes("--pinned") && tiled.has(slugOf(rest)) ? `<li class="${cls} front-dup"${rest}</li>` : li);
  const listed = new Set([...column.matchAll(/\/article\/([a-z0-9-]+)"/g)].map(m => m[1]));
  const more = grid.cells.filter(c => !["article", "blog", ""].includes(kindOf(c)) && !listed.has(slugOf(c)) && slugOf(c) !== lead)
    .map(headline).join("");

  const label = (column.match(/aria-label="([^"]*)"/) || [])[1] || "";
  return (markup.slice(0, open) + '<div class="front">' + markup.slice(open, side)
    + `<div class="front-side">${column}${more ? `<aside class="feed-lead-side front-more" aria-label="${label}"><ol class="feed-lead-list">${more}</ol></aside>` : ""}</div>`
    + markup.slice(columnEnd, grid.end)
    + `<div class="article-grid restored-feed front-articles">${tiles.join("")}</div></div>`
    + markup.slice(grid.end)).replace("</head>", `${STYLE}</head>`);
}
