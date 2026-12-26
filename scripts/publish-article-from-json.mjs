// Publishes editorially approved articles from content/articles/*.json to D1.
// Idempotent: an article whose slug already exists is skipped and never overwritten,
// so later edits made in the admin panel stay authoritative.
//
// Cover photos come from Wikimedia Commons, from a photo in the news source (cover.remoteUrl,
// downloaded here and stored in R2), or from an original illustration already
// served from this site's public/ folder (cover.url, a same-site path like /img/news/x.jpg).
// Commons covers: The script reads the author and
// licence from the Commons API, refuses non-free files, substitutes the credit
// placeholders (⟦АВТОР⟧/⟦AUTHOR⟧/⟦MÜELLİF⟧ and ⟦ЛІЦЕНЗІЯ⟧/⟦LICENCE⟧/⟦LİTSENZİYA⟧)
// and uploads a resized copy to R2. It fails if any placeholder is left unfilled.
import {execFileSync} from 'node:child_process';
import {readFileSync, readdirSync, writeFileSync, mkdtempSync, existsSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {resolvePinUntil} from '../src/lib/pinning.js';
import {resolveDeadline} from '../src/lib/opportunities.js';
import {addPersonTags} from '../src/lib/personTags.js';
import {COVER_MOTIONS, isVideoUrl} from '../src/lib/markdown.js';
import {approvalContent, fingerprints, localCoverPath, sha256Hex} from '../src/lib/approval.js';
import {lintArticle, formatLintReport} from '../src/lib/articleLint.js';
import {editCardStyleSql, scheduledHeroSql} from '../src/lib/leadStory.js';
import {englishGate, englishReport} from './lib/englishGate.mjs';
import {altByLang, coverAltSql} from './lib/coverAlt.mjs';
import {proofErrors} from './lib/proofGates.mjs';
import {reviewsNeeded} from './lib/review-gate.mjs';
import {GAP_MIN, nextSlot, kyivIso} from './schedule-check.mjs';

// Досьє з розділу «Люди»: для тегів-людей (картка «Люди в матеріалі», див. src/lib/personTags.js).
const PEOPLE_DIR = join(process.cwd(), 'people', 'data');
let PEOPLE = [];
try {
  PEOPLE = readdirSync(PEOPLE_DIR).filter(f => f.endsWith('.json')).map(f => JSON.parse(readFileSync(join(PEOPLE_DIR, f), 'utf8')));
} catch (e) { console.log(`::warning::People dossiers not loaded (${e.message}); person tags are not checked.`); }
function withPersonTags(a) {
  const added = addPersonTags(a, PEOPLE);
  if (added.length) console.log(`::notice::${a.slug}: added person tags ${added.join(', ')} (dossier card «Люди в матеріалі»).`);
  return added;
}

const DB = 'promedia-news';
const BUCKET = 'promedia-news-images';
const DIR = process.argv[2] || 'content/articles';
const UA = 'ProMediaNewsPublisher/1.0 (https://news.promedia.report)';
const SCHEDULE_TABLE_SQL = 'CREATE TABLE IF NOT EXISTS scheduled_publications (slug TEXT PRIMARY KEY, publish_at TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, published_at_run TEXT)';

function wrangler(args) {
  return execFileSync('npx', ['wrangler', ...args], {encoding: 'utf8', timeout: 180000});
}
function d1(sqlOrFile, isFile = false) {
  const out = wrangler(['d1', 'execute', DB, '--remote', '--json', isFile ? '--file' : '--command', sqlOrFile]);
  const start = out.search(/\[\s*\{/);
  if (start < 0) throw Error('Cannot parse D1 response');
  const data = JSON.parse(out.slice(start).trim());
  if (!data.length || data.some(item => item.success === false)) throw Error('D1 operation failed');
  return data[0].results || [];
}
const q = value => value == null ? 'NULL' : `'${String(value).replace(/'/g, "''")}'`;

// Завантаження фото в R2. Спершу напряму (wrangler), а якщо ключ Cloudflare не має права
// писати в R2 — через службовий маршрут сайту /api/internal/r2-put з одноразовим токеном,
// який ми кладемо в D1 (див. src/lib/internalUpload.js). Повертає /img-storage/… або null.
const SITE = process.env.NEWS_SITE_URL || 'https://news.promedia.report';
let uploadToken = null;
async function uploadToR2(file, key, contentType) {
  try {
    wrangler(['r2', 'object', 'put', `${BUCKET}/${key}`, '--file', file, '--content-type', contentType, '--remote']);
    return `/img-storage/${key}`;
  } catch {
    console.log('R2 direct upload not permitted; uploading through the site.');
  }
  try {
    if (!uploadToken) {
      const {randomBytes, createHash} = await import('node:crypto');
      uploadToken = randomBytes(32).toString('hex');
      const hash = createHash('sha256').update(uploadToken).digest('hex');
      const expires = new Date(Date.now() + 15 * 60 * 1000).toISOString();
      const sqlFile = join(mkdtempSync(join(tmpdir(), 'tok-')), 'token.sql');
      writeFileSync(sqlFile, `CREATE TABLE IF NOT EXISTS upload_tokens (token_hash TEXT PRIMARY KEY, expires_at TEXT NOT NULL);
INSERT INTO upload_tokens (token_hash, expires_at) VALUES (${q(hash)}, ${q(expires)});`);
      d1(sqlFile, true);
    }
    const res = await fetch(`${SITE}/api/internal/r2-put?key=${encodeURIComponent(key)}`, {
      method: 'POST',
      headers: {Authorization: `Bearer ${uploadToken}`, 'Content-Type': contentType, 'User-Agent': UA},
      body: readFileSync(file)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data.ok) throw Error(`HTTP ${res.status} ${data.error || ''}`);
    console.log(`Uploaded ${key} through the site (${data.bytes} bytes).`);
    return data.url;
  } catch (e) {
    console.log(`::warning::Upload through the site failed: ${e.message}`);
    return null;
  }
}
const stripHtml = html => String(html || '').replace(/<[^>]+>/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, "'").replace(/\s+/g, ' ').trim();

// fallbackAuthor — лише для файлів без автора на Вікісховищі (старі анонімні фото в суспільному надбанні):
// "author" у bodyCommons / cover, рядок або {uk, en, crh}. Ліцензію однаково перевіряємо (15.12.2026).
async function commonsInfo(file, width, fallbackAuthor) {
  const url = 'https://commons.wikimedia.org/w/api.php?' + new URLSearchParams({
    action: 'query', format: 'json', prop: 'imageinfo', titles: 'File:' + file,
    iiprop: 'url|extmetadata|mime', iiurlwidth: String(width || 1600)
  });
  const res = await fetch(url, {headers: {'User-Agent': UA}});
  if (!res.ok) throw Error('Commons API ' + res.status);
  const page = Object.values((await res.json()).query.pages)[0];
  const info = page?.imageinfo?.[0];
  if (!info) throw Error('Commons file not found: ' + file);
  const meta = info.extmetadata || {};
  const licence = stripHtml(meta.LicenseShortName?.value);
  const licenceUrl = stripHtml(meta.LicenseUrl?.value);
  let author = stripHtml(meta.Artist?.value);
  if (!author && fallbackAuthor && /^Public domain/i.test(licence)) author = fallbackAuthor;
  if (!author) throw Error('Commons file has no author: ' + file);
  // KOGL Type 1 (Корея, лише зазначення джерела, як CC BY) — дозволено з 16.12.2026: скрипт відхиляв
  // фото з KTV-новини, і його доводилося завантажувати копією вручну (03.12.2026).
  // Free Art License (FAL, копілефт з обов'язковим зазначенням автора, як CC BY-SA) — дозволено з 20.12.2026
  // явною командою Андрія Яніцького (08:35): через FAL втрачали багато фото (напр., берлінські портрети A.Savin).
  if (!/^(CC BY|CC0|Public domain|KOGL Type 1\b|FAL\b|Free Art Licen[cs]e)/i.test(licence) || /NC|ND/.test(licence)) {
    throw Error(`Licence "${licence}" is not allowed for ${file}`);
  }
  return {author, licence, licenceUrl, thumb: info.thumburl || info.url, mime: info.mime, page: info.descriptionurl};
}

function fillCredit(text, credit) {
  const lic = credit.licenceUrl ? `[${credit.licence}](${credit.licenceUrl})` : credit.licence;
  return text
    .replace(/⟦(АВТОР|AUTHOR|MÜELLİF|AUTOR)⟧/g, credit.author)
    .replace(/⟦(ЛІЦЕНЗІЯ|LICENCE|LİTSENZİYA)⟧/g, lic);
}


// Фото в тексті зі сторінки джерела (погоджене редактором): "bodyRemote": {"ключ": {"url": "https://…"}}.
// У тексті: ![опис](⟦REMOTE:ключ⟧). Середовище Claude не має доступу до сторонніх сайтів,
// тож фото завантажуємо тут, у GitHub Actions, і кладемо в R2 (так само, як cover.remoteUrl).
// Підпис (автор, джерело) редактор пише в тексті сам. Якщо завантажити не вдалося — публікація зупиняється.
async function resolveBodyRemote(a) {
  const map = a.bodyRemote;
  if (!map || typeof map !== 'object') return;
  for (const [key, spec] of Object.entries(map)) {
    if (!/^[a-z0-9-]+$/.test(key) || !spec?.url || !/^https:\/\/[^\s]+$/i.test(spec.url)) throw Error('Bad bodyRemote entry: ' + key);
    let url = null;
    try {
      // Деякі сайти (напр., corp.suspilne.media) віддають фото лише зі сторінки-джерела: "referer" у JSON.
      const headers = {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36', Accept: 'image/avif,image/webp,image/jpeg,image/*,*/*;q=0.8', 'Accept-Language': 'uk,en;q=0.8'};
      if (spec.referer) headers.Referer = spec.referer;
      const img = await fetch(spec.url, {headers});
      if (!img.ok) throw Error(`download ${img.status}`);
      const type = (img.headers.get('content-type') || '').split(';')[0].trim();
      const ext = {'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp'}[type];
      if (!ext) throw Error(`unsupported type ${type}`);
      const tmp = join(mkdtempSync(join(tmpdir(), 'body-')), 'photo.' + ext);
      writeFileSync(tmp, Buffer.from(await img.arrayBuffer()));
      const stored = await uploadToR2(tmp, `articles/${a.slug.slice(0, 50)}-${key}-${Date.now()}.${ext}`, type);
      if (!stored) throw Error('upload failed');
      url = stored.startsWith('/') ? SITE + stored : stored;
      console.log(`Body photo ${key}: ${spec.url} -> ${url}`);
    } catch (e) {
      // Одне фото не повинно зупиняти публікацію всіх новин: прибираємо його разом із підписом.
      console.log(`::warning::Body photo ${key} (${spec.url}) skipped: ${e.message}`);
    }
    for (const k of ['bodyMd', 'bodyMdEn', 'bodyMdCrh', 'bodyMdDe', 'bodyMdPl', 'bodyMdFr', 'bodyMdJa']) {
      if (!a[k]) continue;
      a[k] = url
        ? a[k].split(`⟦REMOTE:${key}⟧`).join(url)
        : a[k].replace(new RegExp(`\\n*!\\[[^\\]]*\\]\\(⟦REMOTE:${key}⟧\\)(\\n\\n\\*[^\\n]*\\*)?`, 'g'), '');
    }
  }
}


// Фото з Вікісховища всередині тексту: "bodyCommons": {"ключ": {"file": "Назва.jpg", "width": 1600}}.
// У тексті: ![опис](⟦COMMONS:ключ⟧), у підписі — ⟦АВТОР:ключ⟧ і ⟦ЛІЦЕНЗІЯ:ключ⟧ (EN: AUTHOR/LICENCE,
// CRH: MÜELLİF/LİTSENZİYA). Автора й ліцензію беремо з API Вікісховища (невільні файли відхиляються),
// копію кладемо в R2; якщо не вдалося — лишаємо мініатюру Вікісховища (воно дозволяє гарячі посилання).
async function resolveBodyCommons(a) {
  const map = a.bodyCommons;
  if (!map || typeof map !== 'object') return;
  for (const [key, spec] of Object.entries(map)) {
    if (!/^[a-z0-9-]+$/.test(key) || !spec?.file) throw Error('Bad bodyCommons entry: ' + key);
    const credit = await commonsInfo(spec.file, spec.width || 1600, spec.author);
    console.log(`Body photo ${key}: ${credit.page} — ${typeof credit.author === "object" ? JSON.stringify(credit.author) : credit.author}, ${credit.licence}`);
    let url = null;
    try {
      const img = await fetch(credit.thumb, {headers: {'User-Agent': UA}});
      if (img.ok) {
        const type = (img.headers.get('content-type') || 'image/jpeg').split(';')[0].trim();
        const ext = {'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp'}[type] || 'jpg';
        const tmp = join(mkdtempSync(join(tmpdir(), 'body-')), 'photo.' + ext);
        writeFileSync(tmp, Buffer.from(await img.arrayBuffer()));
        const stored = await uploadToR2(tmp, `articles/${a.slug.slice(0, 50)}-${key}-${Date.now()}.${ext}`, type);
        if (stored) url = stored.startsWith('/') ? SITE + stored : stored;
      }
    } catch (e) { console.log(`::warning::Body photo ${key} copy failed: ${e.message}`); }
    if (!url) url = credit.thumb;
    // Дужки в адресі ламають Markdown-картинку ![…](…) — кодуємо їх.
    url = String(url).replace(/\(/g, '%28').replace(/\)/g, '%29');
    const lic = credit.licenceUrl ? `[${credit.licence}](${credit.licenceUrl})` : credit.licence;
    for (const k of ['bodyMd', 'bodyMdEn', 'bodyMdCrh', 'bodyMdDe', 'bodyMdPl', 'bodyMdFr', 'bodyMdJa']) {
      if (!a[k]) continue;
      a[k] = a[k].split(`⟦COMMONS:${key}⟧`).join(url);
      const who = typeof credit.author === 'object'
        ? (credit.author[{bodyMd: 'uk', bodyMdEn: 'en', bodyMdCrh: 'crh', bodyMdDe: 'de', bodyMdPl: 'pl', bodyMdFr: 'fr', bodyMdJa: 'ja'}[k]] || credit.author.en || credit.author.uk)
        : credit.author;
      for (const t of ['АВТОР', 'AUTHOR', 'MÜELLİF']) a[k] = a[k].split(`⟦${t}:${key}⟧`).join(who);
      for (const t of ['ЛІЦЕНЗІЯ', 'LICENCE', 'LİTSENZİYA']) a[k] = a[k].split(`⟦${t}:${key}⟧`).join(lic);
    }
  }
}

// Підпис обкладинки (cover.caption) теж може містити ⟦АВТОР⟧ / ⟦ЛІЦЕНЗІЯ⟧ — заповнюємо з Вікісховища
// (ліцензія тут простим текстом: підпис під фото — не Markdown).
function fillCaption(cover, credit) {
  if (!cover?.caption || typeof cover.caption !== 'object') return;
  for (const k of Object.keys(cover.caption)) {
    cover.caption[k] = String(cover.caption[k])
      .replace(/⟦(АВТОР|AUTHOR|MÜELLİF|AUTOR)⟧/g, credit.author)
      .replace(/⟦(ЛІЦЕНЗІЯ|LICENCE|LİTSENZİYA|LIZENZ|LICENCJA)⟧/g, credit.licence);
  }
}

// Метадані обкладинки для cover_crop_data: alt, підпис і, за потреби, точки фокусу кадру
// (cover.focus = {mobile, desktop, feed, social}, кожна {x, y} у відсотках) — ті самі, що виставляє адмінка.
// Англійська обкладинка (22.12.2026, картка BRIEF): cover.urlEn (+ cover.altEn) показується в усіх версіях,
// крім української. Для вже опублікованої новини — з "coverEnRevision" = "revision"; українська не змінюється.
function englishCoverSql(a) {
  if (!a.cover?.urlEn) return '';
  if (!/^\/img\/[a-z0-9/_-]+\.(jpe?g|png|webp)$/i.test(a.cover.urlEn)) throw Error('cover.urlEn must be a same-site /img/ path: ' + a.slug);
  if (!existsSync(join('public', a.cover.urlEn))) throw Error(`cover.urlEn file not found: public${a.cover.urlEn}`);
  const meta = q(JSON.stringify({alt: a.cover.altEn || a.cover.alt || '', ...(a.cover.caption ? {caption: a.cover.caption} : {})}));
  return ['en', 'crh'].map(l => `cover_image_url_${l} = ${q(a.cover.urlEn)}, cover_crop_data_${l} = ${meta}`).join(', ');
}
function coverMeta(a) {
  const c = a.cover || {};
  const meta = {};
  if (c.alt) meta.alt = c.alt;
  // Опис обкладинки іншими мовами: cover.altEn, cover.altCrh (показує articleCoverAlt у src/lib/render.js).
  const alts = altByLang(c);
  if (Object.keys(alts).length) meta.altByLang = alts;
  if (c.caption) meta.caption = c.caption;
  // «Живе» фото й відео-обкладинка (src/lib/liveMedia.js): cover.motion = "zoom+glint", cover.video = "/img/news/x.mp4".
  if (c.motion) {
    const motions = (Array.isArray(c.motion) ? c.motion : String(c.motion).split(/[+,\s]+/)).map(m => String(m).trim().toLowerCase()).filter(Boolean);
    const bad = motions.filter(m => !COVER_MOTIONS.includes(m));
    if (bad.length) throw Error(`cover.motion: unknown effect ${bad.join(', ')} in ${a.slug} (allowed: ${COVER_MOTIONS.join(', ')})`);
    if (motions.length) meta.motion = motions.join('+');
  }
  if (c.video) {
    if (!isVideoUrl(c.video)) throw Error(`cover.video must be an .mp4/.webm under /img/ or /img-storage/ in ${a.slug}`);
    if (/^\/img\//.test(c.video) && !existsSync(join('public', c.video))) throw Error(`cover.video file not found: public${c.video}`);
    meta.video = c.video;
  }
  // Анімований редакцією знімок: обов'язкова позначка «Анімоване фото» і згадка в підписі.
  if (c.animated === true) {
    if (!c.video) throw Error(`cover.animated needs cover.video in ${a.slug}`);
    if (!/анімац|анімова/i.test(c.caption?.uk || '')) throw Error(`cover.animated: say in cover.caption.uk that the photo is animated (${a.slug})`);
    meta.animated = true;
  }
  // Версії обкладинки під екрани й соцмережі (26.12.2026): cover.variants = {mobile, social}, файли в public/img/.
  if (c.variants) {
    const v = {};
    for (const k of ['mobile', 'social', 'story']) {
      const u = c.variants[k];
      if (!u) continue;
      if (!/^\/img\/[\w./-]+\.(jpe?g|png|webp)$/i.test(u) || !existsSync(join('public', u))) throw Error(`cover.variants.${k}: file not found in public/: ${u} (${a.slug})`);
      v[k] = u;
    }
    if (Object.keys(v).length) meta.variants = v;
  }
  for (const k of ['mobile', 'desktop', 'feed', 'social']) {
    const pnt = c.focus?.[k];
    if (pnt && Number.isFinite(Number(pnt.x)) && Number.isFinite(Number(pnt.y))) meta[k] = {x: Number(pnt.x), y: Number(pnt.y)};
  }
  return Object.keys(meta).length ? JSON.stringify(meta) : null;
}

// Long articles in four languages exceed D1's per-statement limit (SQLITE_TOOBIG, 26.11.2026):
// the INSERT carries only the Ukrainian body, and each translation is written by its own UPDATE.
function bodyUpdates(a) {
  return [['body_md_en', a.bodyMdEn], ['body_md_crh', a.bodyMdCrh], ['body_md_de', a.titleDe ? (a.bodyMdDe || '') : null], ['body_md_pl', a.titlePl ? (a.bodyMdPl || '') : null], ['body_md_fr', a.titleFr ? (a.bodyMdFr || '') : null], ['body_md_ja', a.titleJa ? (a.bodyMdJa || '') : null]]
    .filter(([, v]) => v)
    .map(([col, v]) => `UPDATE articles SET ${col} = ${q(v)} WHERE slug = ${q(a.slug)};`).join('\n  ');
}

// The same limit for revisions: each translated body goes in its own UPDATE, guarded by the revision marker.
function hasCompleteTranslation(title, body) {
  return typeof title === 'string' && Boolean(title.trim()) &&
    typeof body === 'string' && Boolean(body.trim());
}

function revisionBodyUpdates(a, marker) {
  return [['body_md_en', hasCompleteTranslation(a.titleEn, a.bodyMdEn) ? a.bodyMdEn : undefined], ['body_md_crh', hasCompleteTranslation(a.titleCrh, a.bodyMdCrh) ? a.bodyMdCrh : undefined], ['body_md_de', a.titleDe ? (a.bodyMdDe || '') : undefined], ['body_md_pl', a.titlePl ? (a.bodyMdPl || '') : undefined], ['body_md_fr', a.titleFr ? (a.bodyMdFr || '') : undefined], ['body_md_ja', a.titleJa ? (a.bodyMdJa || '') : undefined]]
    .filter(([, v]) => v !== undefined)
    .map(([col, v]) => `UPDATE articles SET ${col} = ${q(v)} WHERE slug = ${q(a.slug)} AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = ${q(marker)});`).join('\n    ');
}


// Правило Андрія Яніцького (01.12.2026, змінено 14.12.2026): нова новина виходить лише після незалежної
// перевірки іншою ШІ (reviews/results/<slug>-p<N>.json). З 14.12.2026 — 2 проходи для новин і статей
// (прохід 1 → виправлення → прохід 2 → виправлення → публікація). Вердикт проходу публікацію не блокує:
// це підказка для виправлень, а не заборона. Див. scripts/editorial-review.mjs, reviewsNeeded().
const REVIEW_DIR = join(process.cwd(), 'reviews', 'results');
let LEGACY = new Set();
try { LEGACY = new Set(JSON.parse(readFileSync(join(process.cwd(), 'reviews', 'legacy-exempt.json'), 'utf8')).files); } catch {}
const gateFailures = [];
// Один запит на всі slug, щоб перевірка не подвоювала кількість звернень до D1 (час запуску).
const existingArticles = d1('SELECT slug, status FROM articles');
const draftSlugs = new Set(existingArticles.filter(row => row.status === 'draft').map(row => row.slug));
const EXISTING_SLUGS = new Set(existingArticles.map(row => row.slug));
// Нічні години: якщо момент when припадає на 00:00–06:59 за Києвом, повертає 07:00 того ж київського дня.
function quietHoursEnd(when) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-GB', {timeZone: 'Europe/Kyiv', hourCycle: 'h23',
    hour: '2-digit', minute: '2-digit', second: '2-digit'}).formatToParts(when).map(x => [x.type, Number(x.value)]));
  if (p.hour >= 7) return null;
  return new Date(when.getTime() + ((7 - p.hour) * 3600 - p.minute * 60 - p.second) * 1000 - when.getMilliseconds());
}

// Правило Андрія Яніцького (03.12.2026): текст, підготовлений задовго до виходу (понад 30 днів між
// "preparedAt" — або датою на початку "revision" — і "publishAt"), перед публікацією обов'язково оновлюють:
// свіжі цифри й факти, перевірка посилань і фото. Після оновлення ставимо "refreshedAt" (YYYY-MM-DD),
// не раніше ніж за 14 днів до виходу, і заново погоджуємо. До того скрипт новину не ставить у розклад.
const DAY_MS = 86400000;
function freshnessGate(a) {
  if (!a.publishAt) return '';
  const m = /^(\d{4}-\d{2}-\d{2})/.exec(String(a.preparedAt || a.revision || ''));
  if (!m) return '';
  const pub = new Date(a.publishAt), prep = new Date(m[1] + 'T00:00:00Z');
  if (Number.isNaN(pub.getTime()) || pub - prep <= 30 * DAY_MS) return '';
  const r = a.refreshedAt ? new Date(String(a.refreshedAt).slice(0, 10) + 'T00:00:00Z') : null;
  if (r && !Number.isNaN(r.getTime()) && pub - r <= 14 * DAY_MS && r <= new Date(Date.now() + DAY_MS)) return '';
  return `текст підготовлено ${m[1]}, а вихід ${String(a.publishAt).slice(0, 10)}: перед публікацією оновіть цифри й факти, ` +
    `поставте "refreshedAt" (не раніше ніж за 14 днів до виходу) і заново погодьте`;
}

function reviewGate(a, f) {
  // Правило «статті у вихідні не виходять» (01.12.2026) скасовано: Рішення Андрія Яніцького, 26.12.2026 10:08: «Давай це правило про суботу і неділю приберемо, будемо публікувати щодня нові тексти.»
  // Поле "weekendOk" більше не потрібне.
  if (LEGACY.has(f)) return '';
  let recs = [];
  try {
    recs = readdirSync(REVIEW_DIR).filter(x => x.startsWith(a.slug + '-p') && x.endsWith('.json'))
      .map(x => JSON.parse(readFileSync(join(REVIEW_DIR, x), 'utf8')))
      .filter(r => r.slug === a.slug && r.result && r.result.verdict)
      .sort((x, y) => x.pass - y.pass);
  } catch {}
  const need = reviewsNeeded(recs);
  if (recs.length < need) return `потрібно ${need} незалежн. перевірок, є ${recs.length}`;
  const last = recs[recs.length - 1];
  if (last.result.verdict === 'major_fixes') {
    console.log(`::notice::${a.slug}: останній прохід фактчеку (${last.pass}) — major_fixes; з 14.12.2026 вердикт публікацію не блокує.`);
  }
  return '';
}

// Handoff 61 (рішення Андрія Яніцького 02.12.2026): нова новина чи нова ревізія виходить лише якщо
//   1) лінтер правил не знайшов помилок (src/lib/articleLint.js; винятки — "lintExceptions" з обґрунтуванням);
//   2) Андрій погодив її кнопкою на сторінці перегляду (/admin/preview/<slug>), і відбиток SHA-256
//      заголовка, ліду, тексту й обкладинки з підписом збігається з погодженим (src/lib/approval.js).
//      Дрібниці після погодження (пробіли, лапки, тире, апострофи, регістр) проходять без нового погодження.
// Матеріали, опубліковані до запуску, — у approvals/legacy-exempt.json.
let APPROVAL_EXEMPT = new Set();
try { APPROVAL_EXEMPT = new Set(JSON.parse(readFileSync(join(process.cwd(), 'approvals', 'legacy-exempt.json'), 'utf8')).files); } catch {}
d1('CREATE TABLE IF NOT EXISTS editorial_data_fixes (name TEXT PRIMARY KEY)');
const APPLIED_REVISIONS = new Set(d1("SELECT name FROM editorial_data_fixes WHERE name LIKE 'article_revision:%'").map(r => r.name));
// Правки без нової ревізії (17.12.2026, рішення Андрія Яніцького): стаття, що вже є в D1 (у розкладі чи
// опублікована), бере зміни з файлу лише з новою "revision". Щоб правка не пропадала мовчки, запам'ятовуємо
// відбиток файлу (заголовок, лід, текст, обкладинка з підписом), з яким його востаннє застосували, і кричимо,
// якщо файл змінився, а ревізія та сама (випадок: «Професія без блиску» вийшла 17.12 зі старим текстом і фото).
const SRC_MARKS = new Map();
for (const {name} of d1("SELECT name FROM editorial_data_fixes WHERE name LIKE 'article_src:%'")) {
  const [, slug, hash] = name.split(':');
  if (!SRC_MARKS.has(slug)) SRC_MARKS.set(slug, new Set());
  SRC_MARKS.get(slug).add(hash);
}
const srcBaseline = [];
// Зайняті вікна розкладу (18.12.2026): заплановане (scheduled_publications, done = 0) і опубліковане
// за останні 2 години. Читаємо з D1 один раз за запуск і доповнюємо тим, що поставили в цьому запуску.
let occupied = null;
function occupiedTimes() {
  if (occupied) return occupied;
  d1(SCHEDULE_TABLE_SQL);
  const since = Date.now() - 2 * 3600000;
  occupied = [
    ...d1('SELECT slug, publish_at AS at FROM scheduled_publications WHERE done = 0'),
    ...d1("SELECT slug, published_at AS at FROM articles WHERE status = 'published' AND deleted_at IS NULL ORDER BY published_at DESC LIMIT 40"),
  ].map(r => ({slug: r.slug, t: Date.parse(r.at)})).filter(x => Number.isFinite(x.t) && x.t >= since);
  return occupied;
}
// Перенесення, зроблені скриптом: "schedule_shift|<slug>|<publishAt з JSON>|<фактичний час UTC>".
const SHIFT_PREFIX = 'schedule_shift|';
const SHIFTS = new Map();
for (const {name} of d1(`SELECT name FROM editorial_data_fixes WHERE name LIKE '${SHIFT_PREFIX}%' ORDER BY rowid`)) {
  const [, slug, orig, to] = name.split('|');
  SHIFTS.set(`${slug}|${orig}`, to);
}
const staleEdits = [];
async function srcHash(raw) { try { return (await approvalFingerprints(raw)).exact; } catch { return ''; } }
const markSrc = async (slug, raw) => {
  const h = await srcHash(raw);
  if (h) d1(`INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES (${q(`article_src:${slug}:${h}`)})`);
};
const COMMIT = process.env.GITHUB_SHA || (() => { try { return execFileSync('git', ['rev-parse', 'HEAD'], {encoding: 'utf8'}).trim(); } catch { return ''; } })();
const awaitingApproval = [];
const awaitingRefresh = []; // чекають оновлення фактів (preparedAt > 30 днів до виходу), не погодження
const previewUrl = (a, f) => `${SITE}/admin/preview/${String(f).replace(/\.json$/, '')}/${COMMIT}`;

async function approvalFingerprints(a) {
  const local = localCoverPath(a);
  let coverHash = '';
  if (local) {
    const path = join(process.cwd(), 'public', local);
    if (!existsSync(path)) throw Error(`cover.url file not found: public${local}`);
    coverHash = await sha256Hex(readFileSync(path));
  }
  return fingerprints(approvalContent(a, coverHash));
}

// Повертає {ok, fp} або {ok: false, fatal, reason}.
// 02.12.2026 Андрій Яніцький вирішив повернутися до звичної практики: погодження в чаті, без кнопки
// на сторінці перегляду. Код кнопки лишається; щоб знову вимагати погодження кнопкою — true.
const APPROVAL_BUTTON_REQUIRED = false;

async function approvalGate(raw, f) {
  const lint = lintArticle(raw, {file: f});
  console.log(formatLintReport(lint));
  if (!lint.ok) return {ok: false, fatal: true, reason: 'лінтер правил знайшов помилки (див. звіт вище)'};
  if (!APPROVAL_BUTTON_REQUIRED) return {ok: true, fp: null};
  const fp = await approvalFingerprints(raw);
  let status;
  try {
    const res = await fetch(`${SITE}/api/approvals/status?` + new URLSearchParams({slug: raw.slug, fp: fp.exact, loose: fp.loose}), {headers: {'User-Agent': UA}});
    status = await res.json();
    if (!res.ok) throw Error(`HTTP ${res.status} ${status.error || ''}`);
  } catch (e) {
    return {ok: false, fatal: true, reason: `не вдалося перевірити погодження (${e.message})`};
  }
  if (status.state === 'approved') { console.log(`${raw.slug}: погоджено (${status.approvedBy}, ${status.approvedAt}), відбиток збігається.`); return {ok: true, fp}; }
  if (status.state === 'minor') { console.log(`::notice::${raw.slug}: погоджено (${status.approvedBy}); після погодження — лише дрібні правки (пробіли, лапки, тире, апострофи, регістр).`); return {ok: true, fp}; }
  if (status.state === 'changed') return {ok: false, fatal: true, reason: `зміст або фото змінилися після погодження (${status.approvedBy}, ${status.approvedAt}) — потрібне нове погодження: ${previewUrl(raw, f)}`};
  if (status.state === 'changes_requested') return {ok: false, fatal: false, reason: `Андрій надіслав правки — виправте й покладіть на перегляд знову: ${previewUrl(raw, f)}`};
  return {ok: false, fatal: false, reason: `чекає погодження Андрія: ${previewUrl(raw, f)}`};
}

function markApprovalApplied(a, fp) {
  if (!fp) return;
  d1(`INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES (${q(`approval_applied:${a.slug}:${fp.exact}`)})`);
}

// Нові матеріали й непроведені ревізії — першими (03.12.2026): прохід по всіх старих файлах
// займає понад 15 хвилин, і запуск обривався за часом раніше, ніж доходив до нової новини.
const priority = (f) => {
  try {
    const a = JSON.parse(readFileSync(join(DIR, f), 'utf8'));
    if (a.urgent && a.publishAt && Date.parse(a.publishAt) <= Date.now() && draftSlugs.has(a.slug)) return -1;
    if (!EXISTING_SLUGS.has(a.slug)) return 0;
    if (a.revision && !APPLIED_REVISIONS.has(`article_revision:${a.slug}:${a.revision}`)) return 1;
  } catch (_) { /* помилку покаже основний цикл */ }
  return 2;
};
const files = readdirSync(DIR).filter(f => f.endsWith('.json')).sort()
  .map(f => [priority(f), f]).sort((x, y) => x[0] - y[0] || (x[1] < y[1] ? -1 : 1)).map(x => x[1]);
// Дедлайни можливостей (виконується НА ПОЧАТКУ: повний прохід по файлах обривається за 15 хв, 12.12.2026) (розділ «Можливості», рішення Андрія Яніцького 12.12.2026): поле "deadline" у JSON →
// articles.deadline_at (UTC). Це службове поле (порядок у розділі й плашка «Дедлайн … · лишилося N днів»),
// у відбиток погодження не входить, тож синхронізується на кожному запуску без нової ревізії.
// "deadline": null — прибрати дедлайн. Без поля — не чіпаємо.
function syncDeadlines() {
  const stmts = [];
  for (const f of files) {
    let a; try { a = JSON.parse(readFileSync(join(DIR, f), 'utf8')); } catch { continue; }
    if (!a.slug || !('deadline' in a)) continue;
    let at = null;
    if (a.deadline !== null) {
      const r = resolveDeadline(a.deadline);
      if (r.error) { console.log(`::error::${a.slug}: ${r.error}`); process.exitCode = 1; continue; }
      at = r.at;
    }
    stmts.push(`UPDATE articles SET deadline_at = ${q(at)} WHERE slug = ${q(a.slug)} AND deadline_at IS NOT ${q(at)};`);
  }
  if (stmts.length) {
    const sqlFile = join(mkdtempSync(join(tmpdir(), 'sql-')), 'deadlines.sql');
    writeFileSync(sqlFile, stmts.join('\n'));
    d1(sqlFile, true);
    console.log(`Deadlines synced: ${stmts.length}`);
  }
}

// Велике фото для запланованих матеріалів, коли "hero" дописали у файл без нової "revision" (26.12.2026).
function syncScheduledHero() {
  const stmts = [];
  for (const f of files) {
    let a; try { a = JSON.parse(readFileSync(join(DIR, f), 'utf8')); } catch { continue; }
    if (!a.slug || !a.publishAt || !(Date.parse(a.publishAt) > Date.now())) continue;
    const style = a.cardStyle || ((a.tags || []).includes('Статті') ? 'hero' : 'auto');
    if (style === 'hero') stmts.push(scheduledHeroSql(a.slug));
  }
  if (!stmts.length) return;
  d1(SCHEDULE_TABLE_SQL);
  const sqlFile = join(mkdtempSync(join(tmpdir(), 'sql-')), 'scheduled-hero.sql');
  writeFileSync(sqlFile, stmts.join('\n'));
  d1(sqlFile, true);
  console.log(`Scheduled lead stories synced: ${stmts.length}`);
}

// Apply existing articles' display changes before the archive scan can time out.
syncDeadlines();
syncScheduledHero();
applyArticleFlags(true);
applyRelatedMedia(true);
// Швидкий пропуск уже опублікованих (14.12.2026): раніше на кожну статтю йшло три окремі запити до D1
// (~5 с), і за ~250 статей запуск перевищував 15 хвилин і скасовувався. Тепер — уже зібрані вище EXISTING_SLUGS і APPLIED_REVISIONS;
// для слагів, яких немає в списку, лишається звичайна перевірка.
for (const f of files) {
  // Помилка в одному матеріалі (03.12.2026: Commons-файл без автора в різдвяній статті) не зупиняє
  // публікацію решти: записуємо її й переходимо до наступного файлу; наприкінці запуск усе одно падає.
  let pendingShift = null;
  try {
  const a = JSON.parse(readFileSync(join(DIR, f), 'utf8'));
  if (!a.slug || !a.title || !a.bodyMd) throw Error('Missing slug/title/bodyMd in ' + f);
  // Відбиток рахуємо з файлу як є, до будь-яких підстановок (теги людей, фото з Вікісховища тощо).
  const raw = structuredClone(a);
  const isNew = !EXISTING_SLUGS.has(a.slug);
  const pendingRevision = !isNew && a.revision && !APPLIED_REVISIONS.has(`article_revision:${a.slug}:${a.revision}`);
  let approvedFp = null;
  if (isNew) {
    const stale = freshnessGate(a);
    if (stale) {
      console.log(`::warning::${a.slug}: чекає оновлення — ${stale}.`);
      awaitingRefresh.push(a.slug);
      continue;
    }
  }
  if ((isNew || pendingRevision) && !APPROVAL_EXEMPT.has(f)) {
    if (isNew) {
      const gateError = reviewGate(a, f);
      if (gateError) {
        console.log(`::error::${a.slug}: не опубліковано — ${gateError}.`);
        gateFailures.push(a.slug);
        continue;
      }
      // Англійська версія обов'язкова до першої публікації (21.12.2026), див. scripts/lib/englishGate.mjs.
      const noEn = englishGate(raw);
      if (noEn) {
        console.log(`::error::${a.slug}: не опубліковано — ${noEn}.`);
        gateFailures.push(a.slug);
        continue;
      }
      // Самоперевірка з доказом і реєстр джерел інфографіки (16.12.2026) — лише для нових файлів.
      const proof = proofErrors(raw, f);
      if (proof.length) {
        for (const e of proof) console.log(`::error::${a.slug}: ${e}`);
        console.log(`::error::${a.slug}: не опубліковано — перевірки з доказом (selfCheck / джерела інфографіки).`);
        gateFailures.push(a.slug);
        continue;
      }
    }
    const gate = await approvalGate(raw, f);
    if (!gate.ok) {
      if (gate.fatal) { console.log(`::error::${a.slug}: не опубліковано — ${gate.reason}`); gateFailures.push(a.slug); }
      else { console.log(`::warning::${a.slug}: не опубліковано — ${gate.reason}`); awaitingApproval.push(a.slug); }
      continue;
    }
    approvedFp = gate.fp;
  }
  withPersonTags(a);
  // Правило Андрія Яніцького (29.11.2026): статті (тег «Статті») виходять головною з великим фото,
  // новини — звичайною карткою. Діє, коли в JSON немає "cardStyle"; щоб статтю не робити головною,
  // явно вкажіть "cardStyle": "auto", а новину зробити головною — "cardStyle": "hero".
  if (!a.cardStyle) a.cardStyle = (a.tags || []).includes('Статті') ? 'hero' : 'auto';
  // Scheduled publication: "publishAt" (ISO 8601 with a time zone offset, e.g. 2026-11-18T03:00:00+02:00).
  // A future article goes into D1 right away as a hidden draft and into scheduled_publications;
  // the site's own Cloudflare cron (every 5 minutes, src/lib/scheduler.js) makes it public on time.
  // (Since 23.11.2026: GitHub skipped scheduled runs, so we no longer rely on them.)
  let scheduledFor = null;
  if (a.publishAt) {
    const due = new Date(a.publishAt);
    if (Number.isNaN(due.getTime())) throw Error(`Invalid publishAt in ${f}: ${a.publishAt}`);
    if (due > new Date()) scheduledFor = due.toISOString();
  }
  // Правило Андрія Яніцького (03.12.2026): з 00:00 до 07:00 за Києвом новини не виходять —
  // нова публікація в цей час переноситься на 07:00. Виняток — щось дуже термінове: "urgent": true у JSON.
  if (isNew && !a.urgent) {
    const when = scheduledFor ? new Date(scheduledFor) : new Date();
    const deferTo = quietHoursEnd(when);
    if (deferTo) {
      scheduledFor = deferTo.toISOString();
      console.log(`${a.slug}: нічні години (00:00–07:00 за Києвом) — публікацію перенесено на ${scheduledFor}.`);
    }
  }
  // Пауза між матеріалами (рішення Андрія Яніцького 14.12.2026; замок у скрипті — 18.12.2026).
  // Випадок 18.12: дві сесії паралельно поставили CPJ і AfD на 11:00, обидві вийшли одночасно.
  // Нова публікація, ближча ніж за годину до вже запланованої чи опублікованої, переїжджає в найближче
  // вільне вікно (07:00–23:59). Уже заплановане не зсуваємо: переїжджає той, хто прийшов пізніше.
  // Виняток — "urgent": true, лише з прямими словами Андрія в "approvedBy.urgentQuote".
  if (isNew && a.urgent && !String(a.approvedBy?.urgentQuote || '').trim()) {
    console.log(`::error::${a.slug}: не опубліковано — "urgent": true без "approvedBy.urgentQuote" (прямі слова Андрія Яніцького про негайну публікацію).`);
    gateFailures.push(a.slug);
    continue;
  }
  if (isNew && !a.urgent) {
    const when = scheduledFor ? Date.parse(scheduledFor) : Date.now();
    const busy = occupiedTimes().filter(x => x.slug !== a.slug);
    const near = busy.find(x => Math.abs(x.t - when) < GAP_MIN * 60000);
    if (near) {
      const free = nextSlot(busy, when);
      if (!free) throw Error(`no free slot after ${new Date(when).toISOString()}`);
      scheduledFor = new Date(free).toISOString();
      console.log(`::notice::${a.slug}: ближче ніж за ${GAP_MIN} хв до «${near.slug}» — публікацію перенесено на ${kyivIso(free)}.`);
    }
  }
  if (isNew && scheduledFor && a.publishAt && Date.parse(scheduledFor) !== Date.parse(a.publishAt)) {
    pendingShift = `${SHIFT_PREFIX}${a.slug}|${a.publishAt}|${scheduledFor}`;
  }
  if (!isNew && scheduledFor && a.publishAt) {
    // Перенесене скриптом (ніч або пауза) не повертаємо на час із JSON на наступних запусках.
    const shifted = SHIFTS.get(`${a.slug}|${a.publishAt}`);
    if (shifted) scheduledFor = shifted;
  }
  if (isNew && APPROVAL_EXEMPT.has(f)) {
    const gateError = reviewGate(a, f);
    if (gateError) {
      console.log(`::error::${a.slug}: не опубліковано — ${gateError}.`);
      gateFailures.push(a.slug);
      continue;
    }
  }
  if (EXISTING_SLUGS.has(a.slug) || d1(`SELECT id FROM articles WHERE slug = ${q(a.slug)}`).length) {
    // Still waiting: if the editor moved "publishAt", move the scheduled time too.
    if (scheduledFor) {
      d1(SCHEDULE_TABLE_SQL);
      d1(`UPDATE scheduled_publications SET publish_at = ${q(scheduledFor)} WHERE slug = ${q(a.slug)} AND done = 0 AND publish_at != ${q(scheduledFor)}`);
    } else if (a.urgent && a.publishAt) {
      // Publish an explicitly expedited item only while its scheduled draft is still pending.
      const now = q(new Date().toISOString());
      const slug = q(a.slug);
      d1(SCHEDULE_TABLE_SQL);
      d1(`UPDATE articles SET status = 'published', published_at = ${now}, updated_at = ${now}
        WHERE slug = ${slug} AND status = 'draft' AND deleted_at IS NULL
          AND EXISTS (SELECT 1 FROM scheduled_publications WHERE slug = ${slug} AND done = 0);
      UPDATE scheduled_publications SET done = 1, published_at_run = ${now}
        WHERE slug = ${slug} AND done = 0
          AND EXISTS (SELECT 1 FROM articles WHERE slug = ${slug} AND status = 'published' AND published_at = ${now});`);
      const row = d1(`SELECT status, published_at FROM articles WHERE slug = ${slug} AND deleted_at IS NULL`)[0];
      if (row?.status !== 'published') throw Error('Expedited publication not verified for ' + a.slug);
      console.log(`Published ${a.slug} at ${row.published_at}.`);
    }
    // An approved revision is applied once, then admin edits stay authoritative.
    const marker = a.revision ? `article_revision:${a.slug}:${a.revision}` : null;
    if (!marker || APPLIED_REVISIONS.has(marker) || d1(`SELECT 1 FROM editorial_data_fixes WHERE name = ${q(marker)}`).length) {
      console.log(`Skip ${a.slug}: already exists.`);
      const h = await srcHash(raw);
      const seen = SRC_MARKS.get(a.slug);
      if (h && !seen) srcBaseline.push(`article_src:${a.slug}:${h}`);
      else if (h && !seen.has(h)) {
        console.log(`::error::${a.slug}: файл змінено, але "revision" (${a.revision || '—'}) та сама — правки НЕ потрапили на сайт. ` +
          `Підніміть "revision" (і "coverRevision", якщо змінилася обкладинка; нову обкладинку — файлом у public/img/news/).`);
        staleEdits.push(a.slug);
      }
      continue;
    }
    await resolveBodyCommons(a);
    await resolveBodyRemote(a);
    // A new cover for a published article: set "coverRevision" to the same value as "revision".
    // Якщо після заміни фото текст правили ще раз і ревізія з фото так і не дійшла до сайту,
    // обкладинку однаково ставимо — один раз (04.12.2026: у Кейна вийшло старе фото, бо
    // revision пішла далі v2, а coverRevision лишився v2).
    const coverDue = Boolean(a.coverRevision) && (a.coverRevision === a.revision ||
      !d1(`SELECT 1 FROM editorial_data_fixes WHERE name IN (${q(`article_revision:${a.slug}:${a.coverRevision}`)}, ${q(`article_cover:${a.slug}:${a.coverRevision}`)})`).length);
    let newCover = null;
    if (a.cover?.commonsFile) {
      const credit = await commonsInfo(a.cover.commonsFile, a.cover.width);
      for (const k of ['bodyMd', 'bodyMdEn', 'bodyMdCrh', 'bodyMdDe', 'bodyMdPl', 'bodyMdFr', 'bodyMdJa']) if (a[k]) a[k] = fillCredit(a[k], credit);
      fillCaption(a.cover, credit);
      if (coverDue) {
        newCover = credit.thumb;
        console.log(`New cover for ${a.slug}: ${credit.page} — ${credit.author}, ${credit.licence}`);
      }
    }
    // Власне фото (cover.url) як нова обкладинка вже опублікованої новини.
    if (!newCover && a.cover?.url && coverDue) {
      if (!/^\/img\/[a-z0-9/_-]+\.(jpe?g|png|webp)$/i.test(a.cover.url)) throw Error('cover.url must be a same-site /img/ path: ' + f);
      newCover = a.cover.url;
      console.log(`New cover for ${a.slug}: ${a.cover.url}`);
    }
    for (const k of ['bodyMd', 'bodyMdEn', 'bodyMdCrh', 'bodyMdDe', 'bodyMdPl', 'bodyMdFr', 'bodyMdJa']) {
      if (a[k] && /⟦[^⟧]+⟧/.test(a[k])) throw Error(`Unfilled placeholder in ${k} of ${f}`);
    }
    // Лише новий кадр без заміни фото (04.12.2026, Мона Чалабі: автокадр обрав руку замість обличчя):
    // "coverFocusRevision" = "revision" і cover.focus = {mobile, desktop, feed, social}. Решта даних
    // обкладинки (підпис, alt) лишається; стара картинка для соцмереж (og) прибирається, і
    // scripts/social-covers.mjs робить нову за цим кадром.
    let focusSql = '';
    if (a.coverFocusRevision && a.coverFocusRevision === a.revision && a.cover?.focus) {
      const sets = ['mobile', 'desktop', 'feed', 'social'].flatMap(k => {
        const p = a.cover.focus[k];
        return p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))
          ? [`'$.${k}', json(${q(JSON.stringify({x: Number(p.x), y: Number(p.y)}))})`] : [];
      });
      if (sets.length) focusSql = `json_set(json_remove(CASE WHEN json_valid(cover_crop_data) THEN cover_crop_data ELSE '{}' END, '$.og'), ${sets.join(', ')})`;
    }
    // Підпис обкладинки без заміни фото (16.12.2026; випадок Імаї 12.12: «Фото: надане Нодзомі Імаї»
    // не дійшло до картки, бо підпис оновлювався лише разом із новим фото). Кожна ревізія тепер
    // записує cover.caption у cover_crop_data, якщо в підписі немає незаповнених ⟦…⟧.
    const captionReady = a.cover?.caption && !/⟦[^⟧]+⟧/.test(JSON.stringify(a.cover.caption));
    if (!newCover && captionReady) {
      const base = focusSql || `CASE WHEN json_valid(cover_crop_data) THEN cover_crop_data ELSE '{}' END`;
      focusSql = `json_set(${base}, '$.caption', json(${q(JSON.stringify(a.cover.caption))}))`;
    }
    // Опис обкладинки (alt) без заміни фото — так само, як підпис (22.12.2026).
    if (!newCover) focusSql = coverAltSql(a.cover, focusSql || `CASE WHEN json_valid(cover_crop_data) THEN cover_crop_data ELSE '{}' END`, q) || focusSql;
    // Editing a published article never moves it to the top: the order follows the first
    // publication date. It becomes the lead story again only when the editor asks for it,
    // by setting "raiseToTop" to the same value as this "revision".
    // Запланована (ще прихована) новина стає головною лише в момент виходу: попередню головну
    // знімає keepSingleLead у src/lib/scheduler.js, а не ця правка (29.11.2026).
    // Лише два варіанти: «З фото на першій» (hero) і звичайна картка (auto).
    if (a.cardStyle && !['hero', 'text'].includes(a.cardStyle)) a.cardStyle = 'auto';
    const raise = a.cardStyle === 'hero' && a.raiseToTop === a.revision;
    // Позначку «головна» з адмінки правка з файлу не знімає (19.12.2026), див. editCardStyleSql.
    const cardStyleSql = editCardStyleSql(a);
    // Німецька (titleDe/excerptDe/bodyMdDe) і польська (titlePl/excerptPl/bodyMdPl, з 29.11.2026) версії з JSON
    // записуються разом із правкою; той самий час у *_translated_at і updated_at, щоб автопереклад їх не перезаписав.
    // Порожній relatedMediaIds у правці не стирає картки медіа, додані через content/related-media.json
    // (03.12.2026: так зникла картка «Європейської правди»). Прибрати картки — порожнім списком у related-media.json.
    const updatedAt = new Date().toISOString();
    const sql = `UPDATE articles SET title = ${q(a.title)}, excerpt = ${q(a.excerpt || '')},
      ${hasCompleteTranslation(a.titleEn, a.bodyMdEn) ? `title_en = ${q(a.titleEn)}, excerpt_en = ${q(a.excerptEn)},` : ''}
      ${hasCompleteTranslation(a.titleCrh, a.bodyMdCrh) ? `title_crh = ${q(a.titleCrh)}, excerpt_crh = ${q(a.excerptCrh)},` : ''}
      body_md = ${q(a.bodyMd)},
      ${a.titleDe ? `title_de = ${q(a.titleDe)}, ${a.excerptDe ? `excerpt_de = ${q(a.excerptDe)},` : ''} de_translated_at = ${q(updatedAt)},` : ''}
      ${a.titlePl ? `title_pl = ${q(a.titlePl)}, ${a.excerptPl ? `excerpt_pl = ${q(a.excerptPl)},` : ''} pl_translated_at = ${q(updatedAt)},` : ''}
      ${a.titleFr ? `title_fr = ${q(a.titleFr)}, ${a.excerptFr ? `excerpt_fr = ${q(a.excerptFr)},` : ''} fr_translated_at = ${q(updatedAt)},` : ''}
      ${a.titleJa ? `title_ja = ${q(a.titleJa)}, ${a.excerptJa ? `excerpt_ja = ${q(a.excerptJa)},` : ''} ja_translated_at = ${q(updatedAt)},` : ''}
      tags = ${q(JSON.stringify(a.tags || []))},
      ${Array.isArray(a.relatedMediaIds) && a.relatedMediaIds.length ? `related_media_ids = ${q(JSON.stringify(a.relatedMediaIds))},` : ''}
      is_important = ${a.isImportant === undefined ? 'is_important' : (a.isImportant ? 1 : 0)},
      card_style = ${cardStyleSql},
      ${newCover ? `cover_image_url = ${q(newCover)}, cover_crop_data = ${q(coverMeta(a))},` : ''}
      ${!newCover && focusSql ? `cover_crop_data = ${focusSql},` : ''}
      ${a.coverEnRevision && a.coverEnRevision === a.revision && a.cover?.urlEn ? englishCoverSql(a) + ',' : ''}
      updated_at = ${q(updatedAt)}
    WHERE slug = ${q(a.slug)} AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = ${q(marker)});
    ${revisionBodyUpdates(a, marker)}
    ${pinSql(a, marker)}
    ${raise ? `UPDATE articles SET card_style = 'auto' WHERE card_style = 'hero' AND status = 'published' AND slug <> ${q(a.slug)} AND EXISTS (SELECT 1 FROM articles WHERE slug = ${q(a.slug)} AND status = 'published');` : ''}
    ${newCover ? `INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES (${q(`article_cover:${a.slug}:${a.coverRevision}`)});` : ''}
    INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES (${q(marker)});`;
    const sqlFile = join(mkdtempSync(join(tmpdir(), 'sql-')), 'update.sql');
    writeFileSync(sqlFile, sql);
    d1(sqlFile, true);
    markApprovalApplied(a, approvedFp);
    await markSrc(a.slug, raw);
    console.log(`Updated ${a.slug} to revision ${a.revision}${raise ? ' and raised it to the lead story' : ''}.`);
    continue;
  }
  await resolveBodyCommons(a);
  await resolveBodyRemote(a);
  let coverUrl = null;
  if (a.cover?.url) {
    if (!/^\/img\/[a-z0-9/_-]+\.(jpe?g|png|webp)$/i.test(a.cover.url)) throw Error('cover.url must be a same-site /img/ path: ' + f);
    coverUrl = a.cover.url;
  } else if (a.cover?.remoteUrl) {
    // Фото з медіа-джерела новини (погоджене редактором): середовище Claude не має доступу
    // до сторонніх сайтів, тож завантажуємо його тут, у GitHub Actions, і кладемо в R2.
    if (!/^https:\/\/[^\s]+$/i.test(a.cover.remoteUrl)) throw Error('cover.remoteUrl must be https: ' + f);
    if (!a.cover.caption?.uk) throw Error('cover.remoteUrl needs cover.caption with the photo source: ' + f);
    const img = await fetch(a.cover.remoteUrl, {headers: {'User-Agent': 'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124 Safari/537.36', Accept: 'image/avif,image/webp,image/jpeg,image/*'}});
    if (!img.ok) throw Error('Cover download ' + img.status + ' ' + a.cover.remoteUrl);
    const type = (img.headers.get('content-type') || '').split(';')[0].trim();
    const ext = {'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp'}[type];
    if (!ext) throw Error('Unsupported cover type ' + type + ' for ' + f);
    const tmp = join(mkdtempSync(join(tmpdir(), 'cover-')), 'cover.' + ext);
    writeFileSync(tmp, Buffer.from(await img.arrayBuffer()));
    coverUrl = await uploadToR2(tmp, `articles/${a.slug.slice(0, 60)}-${Date.now()}.${ext}`, type);
    if (!coverUrl) throw Error('Cover upload to R2 failed for ' + f);
  } else if (a.cover?.commonsFile) {
    const credit = await commonsInfo(a.cover.commonsFile, a.cover.width);
    console.log(`Cover: ${credit.page} — ${credit.author}, ${credit.licence}`);
    for (const k of ['bodyMd', 'bodyMdEn', 'bodyMdCrh', 'bodyMdDe', 'bodyMdPl', 'bodyMdFr', 'bodyMdJa']) if (a[k]) a[k] = fillCredit(a[k], credit);
    fillCaption(a.cover, credit);
    const img = await fetch(credit.thumb, {headers: {'User-Agent': UA}});
    if (!img.ok) throw Error('Cover download ' + img.status);
    const tmp = join(mkdtempSync(join(tmpdir(), 'cover-')), 'cover.jpg');
    writeFileSync(tmp, Buffer.from(await img.arrayBuffer()));
    const key = `articles/${a.slug.slice(0, 60)}-${Date.now()}.jpg`;
    coverUrl = await uploadToR2(tmp, key, 'image/jpeg');
    if (!coverUrl) {
      // Wikimedia allows hotlinking its thumbnails.
      console.log('::warning::R2 upload failed both ways; using the Wikimedia Commons thumbnail URL.');
      coverUrl = credit.thumb;
    }
  }
  for (const k of ['bodyMd', 'bodyMdEn', 'bodyMdCrh', 'bodyMdDe', 'bodyMdPl', 'bodyMdFr', 'bodyMdJa']) {
    if (a[k] && /⟦[^⟧]+⟧/.test(a[k])) throw Error(`Unfilled placeholder in ${k} of ${f}`);
  }
  if (a.cover?.caption && /⟦[^⟧]+⟧/.test(JSON.stringify(a.cover.caption))) throw Error(`Unfilled placeholder in cover.caption of ${f}`);
  const author = d1("SELECT id FROM users WHERE role = 'admin' ORDER BY id LIMIT 1")[0];
  if (!author) throw Error('No admin user found');
  const now = new Date().toISOString();
  const published = a.publishedAt || (a.publishAt ? new Date(a.publishAt).toISOString() : now);
  // Німецька (з 26.11.2026) і польська (з 29.11.2026) версії: якщо в JSON є titleDe/bodyMdDe чи titlePl/bodyMdPl —
  // публікуємо їх одразу, без автоперекладу (і без денного ліміту польського архіву). Так само французька й японська (19.12.2026).
  const sql = `INSERT INTO articles (slug, title, title_en, title_crh, excerpt, excerpt_en, excerpt_crh,
    body_md, body_md_en, body_md_crh, title_de, excerpt_de, body_md_de, de_translated_at, title_pl, excerpt_pl, body_md_pl, pl_translated_at, title_fr, excerpt_fr, body_md_fr, fr_translated_at, title_ja, excerpt_ja, body_md_ja, ja_translated_at, cover_image_url, cover_crop_data, tags, related_media_ids, is_important, card_style, status, author_id,
    published_at, created_at, updated_at)
  SELECT ${[a.slug, a.title, a.titleEn, a.titleCrh, a.excerpt || '', a.excerptEn, a.excerptCrh,
    a.bodyMd, a.bodyMdEn ? '' : a.bodyMdEn, a.bodyMdCrh ? '' : a.bodyMdCrh, a.titleDe || null, a.titleDe ? (a.excerptDe || '') : null, a.titleDe ? '' : null, a.titleDe ? now : null, a.titlePl || null, a.titlePl ? (a.excerptPl || '') : null, a.titlePl ? '' : null, a.titlePl ? now : null, a.titleFr || null, a.titleFr ? (a.excerptFr || '') : null, a.titleFr ? '' : null, a.titleFr ? now : null, a.titleJa || null, a.titleJa ? (a.excerptJa || '') : null, a.titleJa ? '' : null, a.titleJa ? now : null, coverUrl, coverMeta(a),
    JSON.stringify(a.tags || []), JSON.stringify(Array.isArray(a.relatedMediaIds) ? a.relatedMediaIds : [])].map(q).join(', ')}, ${a.isImportant ? 1 : 0}, ${q(a.cardStyle || 'auto')},
    ${scheduledFor ? "'draft'" : "'published'"}, ${Number(author.id)}, ${q(published)}, ${q(now)}, ${q(now)}
  WHERE NOT EXISTS (SELECT 1 FROM articles WHERE slug = ${q(a.slug)});
  ${a.cover?.urlEn ? `UPDATE articles SET ${englishCoverSql(a)} WHERE slug = ${q(a.slug)};` : ''}
  ${bodyUpdates(a)}
  ${!scheduledFor && a.cardStyle === 'hero' ? `UPDATE articles SET card_style = 'auto' WHERE card_style = 'hero' AND status = 'published' AND slug <> ${q(a.slug)};` : ''}
  ${scheduledFor ? `${SCHEDULE_TABLE_SQL};
  INSERT OR REPLACE INTO scheduled_publications (slug, publish_at, done) VALUES (${q(a.slug)}, ${q(scheduledFor)}, 0);` : pinSql(a)}`;
  const sqlFile = join(mkdtempSync(join(tmpdir(), 'sql-')), 'insert.sql');
  writeFileSync(sqlFile, sql);
  d1(sqlFile, true);
  const row = d1(`SELECT id, status FROM articles WHERE slug = ${q(a.slug)}`)[0];
  if (!row || row.status !== (scheduledFor ? 'draft' : 'published')) throw Error('Insert not verified for ' + a.slug);
  markApprovalApplied(a, approvedFp);
  await markSrc(a.slug, raw);
  if (pendingShift) d1(`INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES (${q(pendingShift)})`);
  if (scheduledFor) occupied?.push({slug: a.slug, t: Date.parse(scheduledFor)});
  else occupied?.push({slug: a.slug, t: Date.now()});
  console.log(scheduledFor
    ? `Scheduled ${a.slug} (id ${row.id}): hidden draft, the site publishes it at ${scheduledFor}.`
    : `Published ${a.slug} (id ${row.id}).`);

  } catch (err) {
    console.log(`::error::${f}: не опубліковано — ${err && err.message ? err.message : err}`);
    gateFailures.push(f);
  }
}

// Теги людей із досьє для вже опублікованих новин (зокрема давніх): лише дописуємо відсутні теги
// до поточних тегів у D1, текст і решту полів не чіпаємо. Кожен набір застосовується один раз.
d1('CREATE TABLE IF NOT EXISTS editorial_data_fixes (name TEXT PRIMARY KEY)');
for (const f of files) {
  const a = JSON.parse(readFileSync(join(DIR, f), 'utf8'));
  const added = addPersonTags({...a, tags: [...(a.tags || [])]}, PEOPLE);
  if (!added.length) continue;
  const fix = `person_tags:${a.slug}:${added.join('|')}`;
  if (d1(`SELECT 1 FROM editorial_data_fixes WHERE name = ${q(fix)}`).length) continue;
  const row = d1(`SELECT tags FROM articles WHERE slug = ${q(a.slug)}`)[0];
  if (row) {
    let current = [];
    try { current = JSON.parse(row.tags || '[]'); } catch {}
    const lower = new Set(current.map(t => String(t).toLocaleLowerCase('uk-UA')));
    const merged = [...current, ...added.filter(t => !lower.has(t.toLocaleLowerCase('uk-UA')))];
    d1(`UPDATE articles SET tags = ${q(JSON.stringify(merged))} WHERE slug = ${q(a.slug)}`);
    console.log(`Person tags for ${a.slug}: ${added.join(', ')}`);
  }
  d1(`INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES (${q(fix)})`);
}

// Новини, які вийшли за розкладом раніше, ніж спершу планували: дата на сайті = фактичний час виходу
// (scheduled_publications.published_at_run), а не перший запланований час.
d1(SCHEDULE_TABLE_SQL);
d1(`UPDATE articles SET published_at = (SELECT s.published_at_run FROM scheduled_publications s WHERE s.slug = articles.slug)
  WHERE status = 'published' AND EXISTS (SELECT 1 FROM scheduled_publications s WHERE s.slug = articles.slug
    AND s.done = 1 AND s.published_at_run IS NOT NULL AND s.published_at_run < articles.published_at)`);

// Картки «Медіа в матеріалі» / «Університети в матеріалі» для вже опублікованих новин
// (зокрема з адмінки): content/related-media.json — { "slug": ["atlas-…", "univ:…"] }.
// Змінює лише related_media_ids, текст не чіпає. Кожен список застосовується один раз,
// тож пізніші правки в адмінці не перезаписуються.
function applyRelatedMedia(existingOnly) {
  const RELATED_FILE = join(DIR, '..', 'related-media.json');
  let related = {};
  try { related = JSON.parse(readFileSync(RELATED_FILE, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  for (const [slug, ids] of Object.entries(related)) {
    if (slug.startsWith('_') || !Array.isArray(ids)) continue;
    if (EXISTING_SLUGS.has(slug) !== existingOnly) continue;
    const value = JSON.stringify(ids);
    const marker = `related_media:${slug}:${value}`;
    d1(`UPDATE articles SET related_media_ids = ${q(value)} WHERE slug = ${q(slug)} AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = ${q(marker)}); INSERT OR IGNORE INTO editorial_data_fixes (name) SELECT ${q(marker)} WHERE EXISTS (SELECT 1 FROM articles WHERE slug = ${q(slug)});`);
    console.log(`Related media for ${slug}: ${value}`);
  }
}
applyRelatedMedia(false);
syncDeadlines();


// Позначки для вже опублікованих новин (зокрема з адмінки), без зміни тексту:
// content/article-flags.json — { "slug": { "isImportant": true } }. «Важлива новина» = помаранчевий
// заголовок (is_important). Кожен набір застосовується один раз, тож пізніші правки в адмінці не перезаписуються.
function applyArticleFlags(existingOnly) {
  const FLAGS_FILE = join(DIR, '..', 'article-flags.json');
  let flags = {};
  try { flags = JSON.parse(readFileSync(FLAGS_FILE, 'utf8')); } catch (e) { if (e.code !== 'ENOENT') throw e; }
  // Усі позначки — одним пакетом SQL (12.12.2026): поштучні запити (~3 с кожен) на ~250 новинах не вкладалися
  // в 15 хвилин запуску, і до кінця списку черга не доходила.
  const stmts = [];
  for (const [slug, f] of Object.entries(flags)) {
    if (slug.startsWith('_') || !f || typeof f !== 'object') continue;
    if (EXISTING_SLUGS.has(slug) !== existingOnly) continue;
    const sets = [];
    if (f.isImportant !== undefined) sets.push(['is_important', f.isImportant ? 1 : 0]);
    // "cardStyle": "hero" тут — «з фото на смартфоні»: попередню головну НЕ знімає. На комп'ютері головною
    // лишається найсвіжіша з hero, а ця стоїть у списку заголовків без фото; на телефоні — з фото.
    if (f.cardStyle !== undefined) {
      if (!['hero', 'image', 'text', 'auto'].includes(f.cardStyle)) throw Error(`article-flags: bad cardStyle for ${slug}`);
      sets.push(['card_style', f.cardStyle]);
    }
    // "addTags": ["Ексклюзив"] — дописати тег(и) до вже опублікованої новини (наприкінці списку), якщо їх там ще немає.
    // Кожен тег додається один раз; якщо потім тег приберуть в адмінці, повторно він не з'явиться.
    for (const tag of Array.isArray(f.addTags) ? f.addTags : []) {
      const marker = `article_flags:${slug}:addTag=${tag}`;
      stmts.push(`UPDATE articles SET tags = json_insert(CASE WHEN json_valid(tags) THEN tags ELSE '[]' END, '$[#]', ${q(tag)}) WHERE slug = ${q(slug)} AND NOT EXISTS (SELECT 1 FROM json_each(CASE WHEN json_valid(articles.tags) THEN articles.tags ELSE '[]' END) WHERE value = ${q(tag)}) AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = ${q(marker)}); INSERT OR IGNORE INTO editorial_data_fixes (name) SELECT ${q(marker)} WHERE EXISTS (SELECT 1 FROM articles WHERE slug = ${q(slug)});`);
    }
    // "removeTags": ["Ексклюзив"] — зняти тег(и) з уже опублікованої новини (рішення Андрія Яніцького, 12.12.2026:
    // «Ексклюзив» лише на статтях і власних матеріалах, не на новинах із посиланням на інші джерела). Один раз на тег.
    for (const tag of Array.isArray(f.removeTags) ? f.removeTags : []) {
      const marker = `article_flags:${slug}:removeTag=${tag}`;
      stmts.push(`UPDATE articles SET tags = (SELECT json_group_array(value) FROM json_each(articles.tags) WHERE value <> ${q(tag)}) WHERE slug = ${q(slug)} AND json_valid(tags) AND EXISTS (SELECT 1 FROM json_each(articles.tags) WHERE value = ${q(tag)}) AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = ${q(marker)}); INSERT OR IGNORE INTO editorial_data_fixes (name) SELECT ${q(marker)} WHERE EXISTS (SELECT 1 FROM articles WHERE slug = ${q(slug)});`);
    }
    for (const [col, value] of sets) {
      const marker = `article_flags:${slug}:${col}=${value}`;
      stmts.push(`UPDATE articles SET ${col} = ${q(value)} WHERE slug = ${q(slug)} AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = ${q(marker)}); INSERT OR IGNORE INTO editorial_data_fixes (name) SELECT ${q(marker)} WHERE EXISTS (SELECT 1 FROM articles WHERE slug = ${q(slug)});`);
    }
  }
  if (stmts.length) {
    const sqlFile = join(mkdtempSync(join(tmpdir(), 'sql-')), 'flags.sql');
    writeFileSync(sqlFile, stmts.join('\n'));
    d1(sqlFile, true);
    console.log(`Article flags applied in one batch: ${stmts.length} statements (existingOnly=${existingOnly})`);
  }
}
applyArticleFlags(false);

// "pinned": true — закріпити новину вгорі стрічки (знімає закріплення з попередньої);
// "pinnedUntil": "2026-12-04" — до кінця якого дня (за Києвом) висить закріплення;
//   без цього поля — 5 днів від сьогодні. Безстрокового закріплення немає.
// "pinned": false — відкріпити. Без поля закріплення не змінюється.
function pinSql(a, marker) {
  if (a.pinned === undefined) return '';
  const guard = marker ? ` AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = ${q(marker)})` : '';
  if (!a.pinned) return `UPDATE articles SET pinned_at = NULL, pinned_until = NULL WHERE slug = ${q(a.slug)}${guard};`;
  // Скрипт проганяє всі JSON на кожному деплої, тож минула дата — не помилка: таке закріплення
  // просто вже не діє. Помилка лише на неправильний формат.
  const resolved = a.pinnedUntil ? resolvePinUntil(a.pinnedUntil, new Date(0)) : resolvePinUntil(null);
  if (resolved.error) throw Error(`${a.slug}: pinnedUntil — ${resolved.error}`);
  return `UPDATE articles SET pinned_at = NULL, pinned_until = NULL WHERE pinned_at IS NOT NULL AND slug != ${q(a.slug)}${guard};
    UPDATE articles SET pinned_at = ${q(new Date().toISOString())}, pinned_until = ${q(resolved.until)} WHERE slug = ${q(a.slug)}${guard};`;
}

// Нагадування про матеріали без англійської версії (21.12.2026, scripts/lib/englishGate.mjs).
{
  const all = [];
  for (const f of readdirSync(DIR).filter(f => f.endsWith('.json'))) {
    try { all.push({file: f, a: JSON.parse(readFileSync(join(DIR, f), 'utf8'))}); } catch {}
  }
  const report = englishReport(all);
  for (const r of report) console.log(`::${r.level}::${r.message}`);
  const errs = report.filter(r => r.level === 'error');
  if (errs.length) {
    const msg = `Без англійської версії: ${errs.map(r => r.slug).join(', ')}`;
    console.log(`::error::${msg}`);
    if (process.env.GITHUB_STEP_SUMMARY) {
      try { writeFileSync(process.env.GITHUB_STEP_SUMMARY, `### ⚠️ ${msg}\n\nДодайте titleEn, excerptEn, bodyMdEn і cover.caption.en та підніміть "revision" (правило 21.12.2026).\n`, {flag: 'a'}); } catch {}
    }
    process.exitCode = 1;
  }
}
// Наступний крок workflow (scripts/check-article-pages.mjs) не має вимагати сторінок, які ще не вийшли.
writeFileSync(join(process.cwd(), '.not-published.json'), JSON.stringify([...awaitingApproval, ...awaitingRefresh, ...gateFailures]));
if (awaitingRefresh.length) {
  console.log(`::notice::Чекають оновлення фактів і refreshedAt (текст підготовлено понад 30 днів до виходу): ${awaitingRefresh.join(', ')}`);
}
if (awaitingApproval.length) {
  console.log(`::notice::Не опубліковано, чекають дії редакції (див. попередження вище): ${awaitingApproval.join(', ')}`);
}
if (srcBaseline.length) {
  const sqlFile = join(mkdtempSync(join(tmpdir(), 'sql-')), 'src-baseline.sql');
  writeFileSync(sqlFile, srcBaseline.map(n => `INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES (${q(n)});`).join('\n'));
  d1(sqlFile, true);
  console.log(`Відбитки файлів записано для ${srcBaseline.length} матеріалів (перший запуск перевірки правок без ревізії).`);
}
if (staleEdits.length) {
  const msg = `Правки без нової ревізії — НЕ на сайті: ${staleEdits.join(', ')}`;
  console.log(`::error::${msg}`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    try { writeFileSync(process.env.GITHUB_STEP_SUMMARY, `### ⚠️ ${msg}\n\nПідніміть "revision" у цих файлах (рішення Андрія Яніцького, 17.12.2026).\n`, {flag: 'a'}); } catch {}
  }
}
if (gateFailures.length) {
  console.log(`::error::Не пройшли перевірки (незалежна перевірка, лінтер правил або погодження): ${gateFailures.join(', ')}`);
  process.exitCode = 1;
}
