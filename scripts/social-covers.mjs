// Обкладинки для соцмереж (Facebook, X, Telegram, LinkedIn): вони показують фото 1,91:1
// і ріжуть його по центру, тож на портретах лишається тулуб без голови.
// Для кожної опублікованої статті з вертикальною чи квадратною обкладинкою скрипт робить
// окрему картинку 1200×630 з урахуванням точки фокусу з адмінки (інакше — верхня третина,
// де на портретах обличчя) у public/img/social/. Робочий процес комітить і викладає ці файли,
// а потім `--apply` записує їх у дані обкладинки як og (токен Cloudflare не має запису в R2).
// Картинку перероблено, коли змінилася обкладинка або точка фокусу.
import {execFileSync} from 'node:child_process';
import {writeFileSync, readFileSync, mkdirSync, existsSync, mkdtempSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';

const DB = 'promedia-news';
const OUT_DIR = 'public/img/social';
const PENDING = 'social-covers-pending.json';
const ORIGIN = 'https://news.promedia.report';
const OUT_W = 1200, OUT_H = 630;

function wrangler(args) {
  return execFileSync('npx', ['wrangler', ...args], {encoding: 'utf8', timeout: 180000});
}
function d1(sql) {
  const out = wrangler(['d1', 'execute', DB, '--remote', '--json', '--command', sql]);
  const start = out.search(/\[\s*\{/);
  if (start < 0) throw Error('Cannot parse D1 response');
  const data = JSON.parse(out.slice(start).trim());
  if (!data.length || data.some(item => item.success === false)) throw Error('D1 operation failed');
  return data[0].results || [];
}
const q = value => value == null ? 'NULL' : `'${String(value).replace(/'/g, "''")}'`;
const parse = v => { try { return (typeof v === 'string' ? JSON.parse(v) : v) || {}; } catch { return {}; } };
// 50/50 — значення адмінки за замовчуванням, тобто кадр ніхто не виставляв.
const chosen = p => { const v = point(p); return v && !(v.x === 50 && v.y === 50) ? v : null; };
const FORMATS = ['desktop', 'mobile', 'social', 'feed'];
const point = p => p && Number.isFinite(Number(p.x)) && Number.isFinite(Number(p.y))
  ? {x: Math.max(0, Math.min(100, Number(p.x))), y: Math.max(0, Math.min(100, Number(p.y)))} : null;

// Обличчя через OpenCV (scripts/face-focus.py). Якщо Python чи модель недоступні — null,
// і далі працює запасний варіант («увага» sharp).
const TMP = mkdtempSync(join(tmpdir(), 'pm-faces-'));
function detectFaces(buffer) {
  try {
    const file = join(TMP, 'img.jpg');
    writeFileSync(file, buffer);
    const faces = JSON.parse(execFileSync('python3', ['scripts/face-focus.py', file], {encoding: 'utf8', timeout: 60000, stdio: ['ignore', 'pipe', 'ignore']}));
    return Array.isArray(faces) ? faces : null;
  } catch (err) {
    console.log(`::warning::Пошук облич не спрацював: ${err.message.split('\n')[0]}`);
    return null;
  }
}
// Кадр 1,91:1 ставимо так, щоб обличчя (або група облич) було трохи вище середини —
// над головою лишається повітря, а підборіддя й комір не забирають кадр.
function focusFromFaces(faces, width, height) {
  const big = Math.max(...faces.map(f => f.w * f.h));
  const main = faces.filter(f => f.w * f.h >= big * 0.25);
  const x1 = Math.min(...main.map(f => f.x)), x2 = Math.max(...main.map(f => f.x + f.w));
  const y1 = Math.min(...main.map(f => f.y)), y2 = Math.max(...main.map(f => f.y + f.h));
  const cropW = Math.min(width, Math.round(height * OUT_W / OUT_H));
  const cropH = Math.round(cropW * OUT_H / OUT_W);
  const pos = (start, full, crop) => full > crop ? Math.round(Math.max(0, Math.min(100, start / (full - crop) * 100))) : 50;
  return {x: pos((x1 + x2) / 2 - cropW / 2, width, cropW), y: pos((y1 + y2) / 2 - cropH * 0.45, height, cropH)};
}

const COLUMNS = [['cover_image_url', 'cover_crop_data'], ['cover_image_url_en', 'cover_crop_data_en'], ['cover_image_url_crh', 'cover_crop_data_crh']];

// Оновлюємо лише поле social, щоб не зачепити правки з адмінки, зроблені тим часом.
const save = ({id, urlCol, dataCol, src, og, autoPoint}) => {
  const base = `CASE WHEN json_valid(${dataCol}) THEN ${dataCol} ELSE '{}' END`;
  const points = autoPoint ? FORMATS.map(f => `, '$.${f}', json(${q(JSON.stringify(autoPoint))})`).join('') : '';
  d1(`UPDATE articles SET ${dataCol} = json_set(${base}, '$.og', json(${q(JSON.stringify(og))})${points}) WHERE id = ${Number(id)} AND ${urlCol} = ${q(src)}`);
};

if (process.argv.includes('--apply')) {
  const pending = existsSync(PENDING) ? JSON.parse(readFileSync(PENDING, 'utf8')) : [];
  // Записуємо в D1 лише ті картинки, які сайт уже справді віддає: інакше Facebook отримає
  // посилання на неіснуючий файл і опублікує пост без фото (як 02.12.2026). Пропущені
  // картинки наступний запуск зробить і запише наново.
  let applied = 0;
  for (const item of pending) {
    const url = item.og?.url ? new URL(item.og.url, ORIGIN) : null;
    if (url) {
      let ok = false;
      for (let attempt = 0; attempt < 6 && !ok; attempt++) {
        if (attempt) await new Promise(r => setTimeout(r, 10000));
        try { ok = (await fetch(url, {method: 'HEAD', headers: {'User-Agent': 'ProMediaSocialCovers/1.0 (https://news.promedia.report)'}})).ok; } catch {}
      }
      if (!ok) { console.log(`::warning::${item.slug || item.id}: ${url} ще не доступна на сайті — не записую в D1.`); continue; }
    }
    save(item);
    applied++;
  }
  console.log(`Applied ${applied} of ${pending.length} social cover(s).`);
  process.exit(0);
}

const pending = [];
const rows = d1(`SELECT id, slug, ${COLUMNS.flat().join(', ')} FROM articles WHERE status = 'published' AND deleted_at IS NULL`);
let made = 0;
for (const row of rows) {
  for (const [urlCol, dataCol] of COLUMNS) try {
    const src = row[urlCol];
    if (!src) continue;
    const meta = parse(row[dataCol]);
    const sig = (meta.og && meta.og.signature) || '';
    // Кадр, який поставив робот, — це однакова точка в усіх форматах, записана в підпис.
    // Старі (v3) перераховуємо один раз уже з пошуком облич; нові (v4) лишаємо як є.
    // Щойно людина змінила кадр в адмінці, точки розходяться з підписом — тоді діє її кадр.
    const prev = sig.match(/^(v3|v4)\|(.*)\|(\d+)\|(\d+)$/);
    const wasAuto = Boolean(prev && prev[2] === src && (prev[1] === 'v3' || meta.og.auto === true)
      && FORMATS.every(f => { const v = point(meta[f]); return v && v.x === Number(prev[3]) && v.y === Number(prev[4]); }));
    if (wasAuto && prev[1] === 'v4') continue;
    const manual = wasAuto ? null : (chosen(meta.social) || chosen(meta.desktop) || chosen(meta.feed));
    if (manual && sig === `v3|${src}|${manual.x}|${manual.y}`) continue;
    let buffer;
    try {
      const res = await fetch(new URL(src, ORIGIN), {headers: {'User-Agent': 'ProMediaSocialCovers/1.0 (https://news.promedia.report)'}});
      if (!res.ok) throw Error('HTTP ' + res.status);
      buffer = Buffer.from(await res.arrayBuffer());
    } catch (err) {
      console.log(`Skip ${row.slug} (${urlCol}): ${err.message}`);
      continue;
    }
    // Повертаємо за EXIF одразу, щоб розміри й кадр рахувалися для фото як його бачать люди.
    const upright = await sharp(buffer).rotate().toBuffer({resolveWithObject: true});
    buffer = upright.data;
    const image = sharp(buffer);
    const {width, height} = upright.info;
    if (!width || !height) continue;
    // Кадр ніхто не виставляв — знаходимо найцікавіше місце (обличчя, шкіра, контраст)
    // і записуємо його для всіх форматів: сайт, головна, сторіз, соцмережі.
    let autoPoint = null, focus = manual;
    const faces = focus ? null : detectFaces(buffer);
    if (!focus && faces && faces.length) {
      autoPoint = focus = focusFromFaces(faces, width, height);
      console.log(`Face focus for ${row.slug} (${urlCol}): ${focus.x}% ${focus.y}% (${faces.length} face(s))`);
    }
    if (!focus) {
      // Спершу зменшуємо: так координати уваги sharp рахуються в розмірах цього зменшеного фото.
      const small = await sharp(buffer).resize(600, 600, {fit: 'inside'}).png().toBuffer({resolveWithObject: true});
      const w = small.info.width, h = small.info.height;
      // На вертикальних фото шукаємо лише у верхніх 60%: «увага» sharp реагує на шкіру й контраст
      // і на портреті з мікрофоном обрала руку з каблучкою замість обличчя (Мона Чалабі, 04.12.2026).
      const regionH = h > w ? Math.round(h * 0.6) : h;
      const region = await sharp(small.data).extract({left: 0, top: 0, width: w, height: regionH}).toBuffer();
      const side = Math.min(w, regionH);
      const {info} = await sharp(region).resize(side, side, {fit: 'cover', position: sharp.strategy.attention}).toBuffer({resolveWithObject: true});
      // Точка уваги — це центр цікавого місця, а кадр задається як object-position (0% — край,
      // 100% — протилежний край). Переводимо так, щоб точка опинилася посередині кадру 1200×630.
      const cropW = Math.min(w, Math.round(h * OUT_W / OUT_H)), cropH = Math.min(h, Math.round(w * OUT_H / OUT_W));
      const toPos = (c, full, crop) => full > crop ? Math.round(Math.max(0, Math.min(100, (c - crop / 2) / (full - crop) * 100))) : 50;
      autoPoint = focus = Number.isFinite(info.attentionX) && Number.isFinite(info.attentionY) && w !== h
        ? {x: toPos(info.attentionX, w, cropW), y: toPos(info.attentionY, h, cropH)}
        : {x: 50, y: h > w ? 30 : 49};
      if (autoPoint.x === 50 && autoPoint.y === 50) autoPoint = focus = {x: 50, y: 49};
      console.log(`Auto focus for ${row.slug} (${urlCol}): ${focus.x}% ${focus.y}%`);
    }
    const signature = `${autoPoint ? 'v4' : 'v3'}|${src}|${focus.x}|${focus.y}`;
    if (!autoPoint && meta.og && meta.og.signature === signature) continue;
    let og = {signature, ...(autoPoint ? {auto: true} : {})};
    // Робимо картинку для всіх обкладинок, і широких теж: Facebook не завжди тягне фото
    // з Wikimedia Commons і без розмірів 1200×630 часто публікує пост без фото.
    {
      const cropW = Math.min(width, Math.round(height * OUT_W / OUT_H));
      const cropH = Math.round(cropW * OUT_H / OUT_W);
      // Як CSS object-position: 0% — край зліва/згори, 100% — справа/знизу (так само кадрує адмінка).
      const left = Math.round(focus.x / 100 * (width - cropW));
      const top = Math.round(focus.y / 100 * (height - cropH));
      const jpeg = await image.extract({left, top, width: cropW, height: cropH}).resize(OUT_W, OUT_H).jpeg({quality: 85}).toBuffer();
      const name = `${row.id}-${urlCol.replace(/_/g, '-')}-${createHash('sha1').update(signature).digest('hex').slice(0, 10)}.jpg`;
      mkdirSync(OUT_DIR, {recursive: true});
      writeFileSync(`${OUT_DIR}/${name}`, jpeg);
      og = {...og, url: `/img/social/${name}`};
      made++;
      console.log(`Social cover for ${row.slug} (${urlCol}): ${og.url}`);
    }
    pending.push({id: row.id, urlCol, dataCol, src, og, autoPoint});
  } catch (err) {
    console.log(`Skip ${row.slug} (${urlCol}): ${err.message}`);
  }
}
writeFileSync(PENDING, JSON.stringify(pending));
console.log(`Done: ${made} new social cover(s).`);
