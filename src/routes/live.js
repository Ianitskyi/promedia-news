// Сторінка текстової трансляції «Наживо» (закрита тестова версія, 28.12.2026).
//   GET  /live/<slug>?k=<ключ>             — сторінка
//   GET  /live/<slug>?k=<ключ>&view=cover  — як виглядатиме позначка на обкладинці
//   GET  /api/live/<slug>?k=<ключ>&v=<n>   — оновлення для відкритої сторінки
//   POST /api/live/photo                   — завантаження фото за одноразовим токеном
import { markdownToHtml, inlineMarkdown, escapeHtml } from "../lib/markdown.js";
import { getStream, listEntries, isLive, takeUpload } from "../lib/liveStore.js";

const MAX_PHOTO = 10 * 1024 * 1024;
const CLOSED = { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex, nofollow", "Referrer-Policy": "no-referrer" };
const json = (data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "Content-Type": "application/json; charset=utf-8", ...CLOSED } });
const notFound = () => new Response("Сторінку не знайдено", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8", ...CLOSED } });

function kyiv(iso, opts) { return new Intl.DateTimeFormat("uk-UA", { timeZone: "Europe/Kyiv", ...opts }).format(new Date(iso)); }
const hm = (iso) => kyiv(iso, { hour: "2-digit", minute: "2-digit", hourCycle: "h23" });
const day = (iso) => kyiv(iso, { day: "numeric", month: "long" });

function sameKey(a, b) {
  if (!a || !b || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

export function renderEntry(e) {
  const time = `<a class="lv-time" href="#e${e.id}"><time datetime="${escapeHtml(e.created_at)}">${hm(e.created_at)}</time><span class="lv-day">${day(e.created_at)}</span></a>`;
  return `<article class="lv-entry" id="e${e.id}" data-v="${escapeHtml(e.updated_at)}">${time}<div class="lv-body">
${e.title ? `<h2>${escapeHtml(e.title)}</h2>` : ""}
${e.photo_url ? `<figure><img src="${escapeHtml(e.photo_url)}" alt="${escapeHtml(e.photo_alt)}" /><figcaption>${inlineMarkdown(e.photo_caption)}</figcaption></figure>` : ""}
${markdownToHtml(e.body_md)}
${e.context_md ? `<aside class="lv-context"><b>Контекст</b>${markdownToHtml(e.context_md)}</aside>` : ""}
${e.correction ? `<p class="lv-fix">${inlineMarkdown(e.correction)}</p>` : ""}
<p class="lv-author">${escapeHtml(e.author)}</p></div></article>`;
}

export function renderStatus(s, now = Date.now()) {
  const last = s.last_entry_at || s.started_at;
  if (isLive(s, now)) return `<span class="lv-badge"><i></i>Наживо</span><span>Оновлено о ${hm(last)}</span>`;
  return `<span class="lv-over">${s.status === "ended" ? "Трансляцію завершено" : "Оновлень поки немає"}</span><span>Останній запис: ${day(last)}, ${hm(last)}</span>`;
}
export function renderSummary(s) {
  const items = JSON.parse(s.summary || "[]");
  return items.length ? `<h2>Головне</h2><ul>${items.map((x) => `<li>${inlineMarkdown(x)}</li>`).join("")}</ul>` : "";
}

const CSS = `.lv{max-width:760px;margin:0 auto;padding:28px 18px 60px;color:var(--text)}
.lv-test{background:var(--accent-tint);border-radius:var(--radius-sm);padding:10px 14px;font-size:14px;margin:0 0 22px}
.lv h1{font-size:clamp(28px,6vw,42px);line-height:1.15;margin:12px 0;color:var(--ink)}.lv-lead{font-size:18px;line-height:1.5;margin:0 0 20px}
.lv-status{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;font-size:14px;color:var(--muted)}
.lv-badge{display:inline-flex;align-items:center;gap:8px;color:#c4161c;font-weight:700;font-size:16px}
.lv-badge i{width:11px;height:11px;border-radius:50%;background:#e02020;animation:lv-blink 1.4s ease-in-out infinite}
.lv-over{font-weight:700;color:var(--ink)}
@keyframes lv-blink{50%{opacity:.2}}@media(prefers-reduced-motion:reduce){.lv-badge i{animation:none}}
.lv-summary:not(:empty){background:var(--card);border:1px solid var(--border);border-radius:var(--radius-md);padding:16px 20px;margin:0 0 12px}
.lv-summary h2{font-size:18px;margin:0 0 8px;color:var(--ink)}.lv-summary ul{margin:0;padding-left:20px;line-height:1.5}.lv-summary li+li{margin-top:6px}
.lv-new{position:sticky;top:12px;z-index:5;display:block;margin:0 auto;border:0;border-radius:var(--radius-pill);background:var(--ink);color:#fff;font:700 15px var(--sans);padding:12px 20px;cursor:pointer}.lv-new[hidden]{display:none}
.lv-entry{display:grid;grid-template-columns:84px minmax(0,1fr);gap:0 14px;padding:24px 0;border-bottom:1px solid var(--border);scroll-margin-top:16px}
.lv-entry:target{background:var(--accent-tint)}
.lv-time{color:var(--ink);text-decoration:none;font-weight:700;font-size:17px}.lv-day{display:block;color:var(--muted);font-weight:400;font-size:13px}
.lv-body{line-height:1.6;overflow-wrap:anywhere}.lv-body h2{font-size:21px;line-height:1.3;margin:0 0 8px;color:var(--ink)}.lv-body>p{margin:0 0 12px}
.lv-body figure{margin:0 0 14px}.lv-body img{display:block;max-width:100%;height:auto;border-radius:var(--radius-sm)}.lv-body figcaption{font-size:13px;color:var(--muted);margin-top:6px}
.lv-context{background:var(--card);border-radius:var(--radius-sm);padding:12px 16px;margin:0 0 12px;font-size:15px}.lv-context p{margin:4px 0 0}
.lv-body .lv-fix{font-size:14px;font-style:italic}.lv-body .lv-author{font-size:13px;color:var(--muted);margin:0}
.lv-empty{color:var(--muted);padding:30px 0}
.lv-card{display:block;max-width:560px;color:inherit;text-decoration:none}.lv-card img{width:100%;aspect-ratio:3/2;object-fit:cover;border-radius:var(--radius-md)}.lv-card h2{font-size:28px;line-height:1.2;margin:14px 0;color:var(--ink)}
@media(max-width:560px){.lv-entry{grid-template-columns:1fr;gap:6px}.lv-day{display:inline;margin-left:8px}}`;

// Нові записи не зсувають текст, який людина читає: якщо вона прогорнула вниз, показуємо кнопку.
const JS = `(function(){var root=document.querySelector("[data-live]");if(!root)return;
var list=document.getElementById("lv-list"),btn=document.getElementById("lv-new"),say=document.getElementById("lv-say"),v=root.dataset.version,held=[];
function word(n){var a=n%10,b=n%100;return a===1&&b!==11?"новий запис":a>1&&a<5&&(b<12||b>14)?"нові записи":"нових записів"}
function flush(){for(var i=held.length-1;i>=0;i--)if(!document.getElementById(held[i].id))list.prepend(held[i]);held=[];btn.hidden=true;var e=document.getElementById("lv-empty");if(e)e.remove()}
btn.onclick=function(){flush();list.scrollIntoView({block:"start"})};
function apply(d){document.getElementById("lv-status").innerHTML=d.status;if(d.version===v)return;v=d.version;
document.getElementById("lv-title").textContent=d.title;document.getElementById("lv-lead").textContent=d.lead;document.getElementById("lv-summary").innerHTML=d.summary;
var box=document.createElement("template");box.innerHTML=d.entries;var fresh=[],ids={};
Array.prototype.forEach.call(box.content.querySelectorAll(".lv-entry"),function(n){ids[n.id]=1;var o=document.getElementById(n.id);if(!o)fresh.push(n);else if(o.dataset.v!==n.dataset.v)o.replaceWith(n)});
Array.prototype.forEach.call(list.querySelectorAll(".lv-entry"),function(o){if(!ids[o.id])o.remove()});
held=fresh;if(!fresh.length){btn.hidden=true;return}var t=fresh.length+" "+word(fresh.length);say.textContent=t;
if(list.getBoundingClientRect().top<0){btn.textContent="↑ "+t;btn.hidden=false}else flush()}
function tick(){if(document.hidden)return;fetch(root.dataset.live+"&v="+v,{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(d){if(d)apply(d)}).catch(function(){})}
setInterval(tick,15000);document.addEventListener("visibilitychange",tick)})();`;

function shell(title, body) {
  return new Response(`<!doctype html><html lang="uk"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width, initial-scale=1" />
<meta name="robots" content="noindex, nofollow" /><meta name="referrer" content="no-referrer" /><title>${escapeHtml(title)}</title>
<link rel="stylesheet" href="/css/style.css" /><link rel="icon" href="/favicon.png" type="image/png" /><style>${CSS}</style></head>
<body><main class="lv"><p class="lv-test"><b>Закритий тест.</b> Сторінку видно лише за цим посиланням.</p>${body}</main></body></html>`,
  { headers: { "Content-Type": "text/html; charset=utf-8", ...CLOSED } });
}

function page(s, entries) {
  return shell(s.title, `<div data-live="/api/live/${s.slug}?k=${s.access_key}" data-version="${s.version}">
<div class="lv-status" id="lv-status">${renderStatus(s)}</div><h1 id="lv-title">${escapeHtml(s.title)}</h1><p class="lv-lead" id="lv-lead">${escapeHtml(s.lead)}</p>
<section class="lv-summary" id="lv-summary">${renderSummary(s)}</section><p id="lv-say" role="status" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)"></p>
<button class="lv-new" id="lv-new" type="button" hidden></button>
<div id="lv-list">${entries.map(renderEntry).join("") || '<p class="lv-empty" id="lv-empty">Записів ще немає.</p>'}</div></div><script>${JS}</script>`);
}
function cover(s, entries) {
  const photo = entries.find((e) => e.photo_url);
  return shell(s.title, `<a class="lv-card" href="/live/${s.slug}?k=${s.access_key}">${photo ? `<img src="${escapeHtml(photo.photo_url)}" alt="${escapeHtml(photo.photo_alt)}" />` : ""}
<h2>${escapeHtml(s.title)}</h2><div class="lv-status">${renderStatus(s)}</div></a>`);
}

function photoType(b) {
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return "image/png";
  const s = String.fromCharCode(...b.slice(0, 12));
  return s.startsWith("RIFF") && s.endsWith("WEBP") ? "image/webp" : "";
}
async function uploadPhoto(request, env) {
  if (request.method !== "POST") return json({ error: "method_not_allowed" }, 405);
  if (Number(request.headers.get("Content-Length") || 0) > MAX_PHOTO) return json({ error: "too_large" }, 413);
  const grant = await takeUpload(env.DB, (request.headers.get("Authorization") || "").replace(/^Bearer\s+/i, ""));
  if (!grant) return json({ error: "unauthorized" }, 401);
  const bytes = new Uint8Array(await request.arrayBuffer());
  if (bytes.length > MAX_PHOTO) return json({ error: "too_large" }, 413);
  if (photoType(bytes) !== grant.content_type) return json({ error: "bad_type" }, 415);
  await env.IMAGES.put(grant.object_key, bytes, { httpMetadata: { contentType: grant.content_type } });
  return json({ ok: true, photo_url: `/img-storage/${grant.object_key}` });
}

export async function handleLiveRoute(request, env, url) {
  if (url.pathname === "/api/live/photo") return uploadPhoto(request, env);
  const m = url.pathname.match(/^\/(api\/)?live\/([a-z0-9-]+)\/?$/);
  if (!m) return url.pathname.startsWith("/live/") || url.pathname.startsWith("/api/live/") ? notFound() : null;
  if (request.method !== "GET") return notFound();
  let s = null;
  try { s = await getStream(env.DB, m[2]); } catch (_) { /* таблиць ще немає */ }
  if (!s || !sameKey(url.searchParams.get("k"), s.access_key)) return notFound();
  if (m[1]) {
    const base = { version: String(s.version), status: renderStatus(s) };
    if (url.searchParams.get("v") === base.version) return json(base);
    return json({ ...base, title: s.title, lead: s.lead, summary: renderSummary(s), entries: (await listEntries(env.DB, s.slug)).map(renderEntry).join("") });
  }
  const entries = await listEntries(env.DB, s.slug);
  return url.searchParams.get("view") === "cover" ? cover(s, entries) : page(s, entries);
}
