// Сторінка попереднього перегляду новини й кнопки «Погодити» / «Правки» (handoff 61, 02.12.2026).
//
//   GET  /admin/preview/<файл без .json>/<коміт>  — вигляд майбутньої новини (з 14.12.2026, без «?» і «&»:
//        Андрієві в чаті посилання з «&» обрізалися). Старий вигляд /admin/preview/<slug>?f=<файл.json>&c=<коміт> теж працює.
//                                                       (лише з логіном адмінки; інакше — форма входу).
//   POST /api/admin/approvals                          — «Погодити» або «Правки» (лише роль admin).
//   GET  /api/approvals/status?slug=&fp=&loose=        — для скрипта публікації: чи погоджено цей зміст.
//   GET  /api/approvals/ready                          — скільки погоджених новин ще не випущено
//                                                       (щоб запуск publish-articles за розкладом знав,
//                                                       що є робота). Лише число, без назв.
//
// Зміст береться з репозиторію на конкретному коміті (content/articles/<файл>.json), тож Андрій
// погоджує саме ту версію, яку потім звіряє скрипт публікації. Погодження пишеться в D1 з
// відбитками SHA-256 (src/lib/approval.js) і підписом HMAC з ключем, виведеним з AUTH_SECRET.

import { getCurrentUser } from "../lib/auth.js";
import { renderArticlePage } from "../lib/render.js";
import {
  approvalContent, fingerprints, compareFingerprints, localCoverPath, sha256Hex,
  signApproval, verifyApproval, wordDiff, changedFields, FIELD_LABELS
} from "../lib/approval.js";
import { lintArticle } from "../lib/articleLint.js";
import { auditPublished } from "../lib/approvalAudit.js";

const REPO_RAW = "https://raw.githubusercontent.com/Ianitskyi/promedia-news";
const FILE_RE = /^[a-z0-9][a-z0-9-]{0,200}\.json$/;
const SLUG_RE = /^[a-z0-9][a-z0-9-]{0,200}$/;
const COMMIT_RE = /^[0-9a-f]{40}$/;
const READY_WINDOW_HOURS = 48;

export const APPROVALS_TABLE_SQL = `CREATE TABLE IF NOT EXISTS article_approvals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL,
  file TEXT NOT NULL,
  commit_sha TEXT NOT NULL,
  decision TEXT NOT NULL,
  fp_exact TEXT NOT NULL,
  fp_loose TEXT NOT NULL,
  snapshot TEXT NOT NULL,
  comment TEXT,
  user_id INTEGER NOT NULL,
  user_name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  signature TEXT NOT NULL
)`;
const APPROVALS_INDEX_SQL = "CREATE INDEX IF NOT EXISTS idx_article_approvals_slug ON article_approvals (slug, id)";

let tableReady = false;
async function ensureTable(db) {
  if (tableReady) return;
  await db.batch([db.prepare(APPROVALS_TABLE_SQL), db.prepare(APPROVALS_INDEX_SQL),
    db.prepare("CREATE TABLE IF NOT EXISTS editorial_data_fixes (name TEXT PRIMARY KEY)")]);
  tableReady = true;
}

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

function htmlResponse(body, status = 200) {
  return new Response(body, {
    status,
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex, nofollow",
      "Referrer-Policy": "same-origin"
    }
  });
}

const esc = (s) => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#039;" }[c]));

async function fetchRaw(commit, path, asBytes = false) {
  const res = await fetch(`${REPO_RAW}/${commit}/${path}`, { headers: { "User-Agent": "ProMediaNewsApproval/1.0" } });
  if (!res.ok) return null;
  return asBytes ? new Uint8Array(await res.arrayBuffer()) : res.text();
}

// Новина з репозиторію на коміті + відбитки.
export async function loadDraft(slug, file, commit) {
  if (!SLUG_RE.test(slug || "") || !FILE_RE.test(file || "") || !COMMIT_RE.test(commit || "")) {
    return { error: "bad_params" };
  }
  const text = await fetchRaw(commit, `content/articles/${file}`);
  if (text == null) return { error: "not_found" };
  let article;
  try { article = JSON.parse(text); } catch { return { error: "bad_json" }; }
  if (article.slug !== slug) return { error: "slug_mismatch" };
  let coverHash = "";
  const local = localCoverPath(article);
  if (local) {
    const bytes = await fetchRaw(commit, `public${local}`, true);
    if (!bytes) return { error: "cover_not_found", article };
    coverHash = await sha256Hex(bytes);
  }
  const content = approvalContent(article, coverHash);
  const fp = await fingerprints(content);
  return { article, content, fp };
}

async function verifiedRows(db, env, slug, limit = 30) {
  await ensureTable(db);
  const { results } = await db.prepare(
    "SELECT * FROM article_approvals WHERE slug = ? ORDER BY id DESC LIMIT ?"
  ).bind(slug, limit).all();
  const rows = [];
  for (const row of results || []) if (await verifyApproval(row, env.AUTH_SECRET)) rows.push(row);
  return rows;
}

// Стан погодження для поточного змісту.
export function approvalState(rows, fp) {
  const latest = rows[0] || null;
  const approved = rows.find(r => r.decision === "approved") || null;
  if (!latest) return { state: "none", latest, approved };
  if (latest.decision === "changes") return { state: "changes_requested", latest, approved };
  const match = compareFingerprints(fp, { exact: approved.fp_exact, loose: approved.fp_loose });
  if (match === "exact") return { state: "approved", latest, approved };
  if (match === "minor") return { state: "minor", latest, approved };
  return { state: "changed", latest, approved };
}

const kyivTime = (iso) => {
  try {
    return new Intl.DateTimeFormat("uk-UA", { timeZone: "Europe/Kyiv", day: "numeric", month: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));
  } catch { return iso; }
};

// ---------- Сторінка перегляду ----------

function coverPreviewUrl(article, commit) {
  const c = article.cover || {};
  if (c.url) return `${REPO_RAW}/${commit}/public${c.url}`;
  if (c.remoteUrl) return c.remoteUrl;
  if (c.commonsFile) return `https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(c.commonsFile)}?width=1200`;
  return null;
}

// Плейсхолдери фото з Вікісховища / джерела в тексті — для перегляду показуємо оригінал.
function previewBody(article) {
  let body = String(article.bodyMd || "");
  for (const [key, spec] of Object.entries(article.bodyCommons || {})) {
    body = body.split(`⟦COMMONS:${key}⟧`).join(`https://commons.wikimedia.org/wiki/Special:FilePath/${encodeURIComponent(spec?.file || "").replace(/\(/g, "%28").replace(/\)/g, "%29")}?width=1200`);
  }
  for (const [key, spec] of Object.entries(article.bodyRemote || {})) {
    body = body.split(`⟦REMOTE:${key}⟧`).join(String(spec?.url || ""));
  }
  return body;
}

function previewArticleRow(article, commit) {
  const c = article.cover || {};
  const meta = {};
  if (c.alt) meta.alt = c.alt;
  if (c.caption) meta.caption = c.caption;
  for (const k of ["mobile", "desktop", "feed", "social"]) if (c.focus?.[k]) meta[k] = c.focus[k];
  const when = article.publishAt ? new Date(article.publishAt) : new Date();
  return {
    id: 0,
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt || "",
    body_md: previewBody(article).replace(/\]\(\/img\//g, `](${REPO_RAW}/${commit}/public/img/`),
    cover_image_url: coverPreviewUrl(article, commit),
    cover_crop_data: JSON.stringify(meta),
    tags: JSON.stringify(article.tags || []),
    related_media_ids: "[]",
    is_important: article.isImportant ? 1 : 0,
    card_style: article.cardStyle || "auto",
    status: "draft",
    published_at: Number.isNaN(when.getTime()) ? new Date().toISOString() : when.toISOString(),
    updated_at: null
  };
}

function diffHtml(before, after) {
  const d = wordDiff(before, after);
  const clip = (s, side) => {
    if (s.length <= 160) return esc(s);
    return side === "start" ? "… " + esc(s.slice(-140)) : esc(s.slice(0, 140)) + " …";
  };
  const parts = d.ops.map(o => {
    if (o.op === "same") return o.text.length > 320 ? esc(o.text.slice(0, 140)) + " <span class=\"pm-ap-gap\">[…]</span> " + esc(o.text.slice(-140)) : esc(o.text);
    if (o.op === "del") return `<del>${esc(o.text)}</del>`;
    return `<ins>${esc(o.text)}</ins>`;
  });
  return `<div class="pm-ap-diff">${clip(d.prefix, "start")}${parts.join("")}${clip(d.suffix, "end")}</div>`;
}

function diffBlock(approvedSnapshot, content) {
  const fields = changedFields(approvedSnapshot, content);
  if (!fields.length) return "";
  return fields.map(k => {
    if (k === "coverHash" || k === "cover") {
      return `<div class="pm-ap-field"><strong>${esc(FIELD_LABELS[k])}</strong>: змінено${k === "cover" ? ` — було <code>${esc(approvedSnapshot.cover || "—")}</code>, стало <code>${esc(content.cover || "—")}</code>` : " (інший файл з тією самою назвою)"}</div>`;
    }
    return `<div class="pm-ap-field"><strong>${esc(FIELD_LABELS[k])}</strong>${diffHtml(approvedSnapshot[k], content[k])}</div>`;
  }).join("");
}

async function reviewSummary(slug, commit) {
  const recs = [];
  for (let pass = 1; pass <= 4; pass++) {
    const text = await fetchRaw(commit, `reviews/results/${slug}-p${pass}.json`);
    if (text == null) break;
    try { recs.push(JSON.parse(text)); } catch { break; }
  }
  if (!recs.length) return `<p class="pm-ap-warn">Незалежної перевірки для цієї новини ще немає — скрипт публікації її не випустить.</p>`;
  const last = recs[recs.length - 1];
  const who = last.reviewer === "chatgpt" ? `ChatGPT (${esc(last.model || "")})` : `окремий агент Claude, який не бачив, як писався текст${last.fallbackReason ? ` (${esc(last.fallbackReason)})` : ""}`;
  const verdict = { ready: "готово", minor_fixes: "дрібні правки", major_fixes: "обов'язкові правки" }[last.result?.verdict] || last.result?.verdict;
  return `<p><strong>Незалежна перевірка</strong>: проходів — ${recs.length}, останній — «${esc(verdict)}»; перевіряв ${who}.
    <a href="https://github.com/Ianitskyi/promedia-news/blob/${commit}/reviews/results/${esc(slug)}-p${recs.length}.md" target="_blank" rel="noopener">Звіт</a></p>
    ${last.result?.summary ? `<p class="pm-ap-muted">${esc(last.result.summary)}</p>` : ""}`;
}

function lintSummary(article, file) {
  const report = lintArticle(article, { file });
  const errors = report.issues.filter(i => i.level === "error");
  const warnings = report.issues.filter(i => i.level === "warning");
  const excepted = report.excepted;
  if (!errors.length && !warnings.length && !excepted.length) return `<p><strong>Правила редакції (лінтер)</strong>: усе гаразд.</p>`;
  const li = (i) => `<li>${esc(i.message)}${i.fragment ? ` — <q>${esc(i.fragment)}</q>` : ""}</li>`;
  return `<p><strong>Правила редакції (лінтер)</strong>: ${errors.length ? `<span class="pm-ap-warn">помилок — ${errors.length}, скрипт публікації новину не випустить</span>` : "помилок немає"}.</p>
    ${errors.length ? `<ul>${errors.map(li).join("")}</ul>` : ""}
    ${warnings.length ? `<p class="pm-ap-muted">Зауваження:</p><ul class="pm-ap-muted">${warnings.map(li).join("")}</ul>` : ""}
    ${excepted.length ? `<p class="pm-ap-muted">Винятки з обґрунтуванням:</p><ul class="pm-ap-muted">${excepted.map(e => `<li>${esc(e.rule)}: ${esc(e.why)}</li>`).join("")}</ul>` : ""}`;
}

const PANEL_CSS = `
.pm-ap{max-width:960px;margin:16px auto 8px;padding:18px 20px;border:2px solid #c9a227;border-radius:12px;background:#fffbea;color:#1d1d1b;font:16px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif}
.pm-ap h2{margin:0 0 8px;font-size:20px}
.pm-ap p{margin:6px 0}
.pm-ap ul{margin:4px 0 8px 20px;padding:0}
.pm-ap .pm-ap-muted{color:#5b5b55;font-size:14px}
.pm-ap .pm-ap-warn{color:#a3261b;font-weight:600}
.pm-ap .pm-ap-ok{color:#1b6e2d;font-weight:600}
.pm-ap .pm-ap-row{display:flex;flex-wrap:wrap;gap:10px;margin-top:12px;align-items:flex-start}
.pm-ap button{font:inherit;font-weight:600;border:0;border-radius:8px;padding:10px 18px;cursor:pointer}
.pm-ap .pm-ap-approve{background:#1b6e2d;color:#fff}
.pm-ap .pm-ap-changes{background:#fff;color:#a3261b;border:2px solid #a3261b}
.pm-ap textarea{width:100%;min-height:90px;font:inherit;padding:8px;border:1px solid #bbb;border-radius:8px;box-sizing:border-box}
.pm-ap .pm-ap-diff{white-space:pre-wrap;background:#fff;border:1px solid #e3d9a6;border-radius:8px;padding:8px 10px;margin:4px 0 10px;font-size:15px}
.pm-ap del{background:#fbd5d0;color:#7a1b12}
.pm-ap ins{background:#cdeccf;color:#11461e;text-decoration:none}
.pm-ap .pm-ap-gap{color:#999}
.pm-ap details{margin-top:8px}
.pm-ap input[type=email],.pm-ap input[type=password]{font:inherit;padding:8px;border:1px solid #bbb;border-radius:8px;min-width:240px}
@media (prefers-color-scheme: dark){.pm-ap{background:#2a2614;color:#f3efe0;border-color:#c9a227}.pm-ap .pm-ap-muted{color:#cfc9b5}.pm-ap .pm-ap-diff{background:#1c1a10;border-color:#5a5130}.pm-ap .pm-ap-changes{background:transparent;color:#ff9c8f;border-color:#ff9c8f}.pm-ap .pm-ap-warn{color:#ff9c8f}.pm-ap .pm-ap-ok{color:#8fe0a0}.pm-ap textarea,.pm-ap input{background:#1c1a10;color:#f3efe0}}
`;

function panelScript(params) {
  return `<script>
(function(){
  var P=${JSON.stringify(params).replace(/</g, "\\u003c")};
  var box=document.getElementById("pm-ap-actions"); if(!box) return;
  var msg=document.getElementById("pm-ap-msg");
  function send(decision){
    var comment=(document.getElementById("pm-ap-comment")||{}).value||"";
    if(decision==="changes"&&!comment.trim()){msg.textContent="Напишіть, що виправити.";return;}
    box.querySelectorAll("button").forEach(function(b){b.disabled=true;});
    msg.textContent="Зберігаю…";
    fetch("/api/admin/approvals",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},
      body:JSON.stringify({slug:P.slug,file:P.file,commit:P.commit,fp:P.fp,decision:decision,comment:comment})})
    .then(function(r){return r.json().then(function(d){return {ok:r.ok,d:d};});})
    .then(function(x){ if(x.ok){location.reload();} else {msg.textContent="Не збережено: "+(x.d.message||x.d.error||"помилка"); box.querySelectorAll("button").forEach(function(b){b.disabled=false;});}})
    .catch(function(){msg.textContent="Немає зв'язку із сайтом. Спробуйте ще раз."; box.querySelectorAll("button").forEach(function(b){b.disabled=false;});});
  }
  var a=document.getElementById("pm-ap-approve"); if(a) a.addEventListener("click",function(){send("approved");});
  var c=document.getElementById("pm-ap-changes"); if(c) c.addEventListener("click",function(){
    var f=document.getElementById("pm-ap-changes-form"); if(f.hidden){f.hidden=false;document.getElementById("pm-ap-comment").focus();return;} send("changes");});
})();
</script>`;
}

function loginPage(returnUrl) {
  return `<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Перегляд новини — вхід</title><style>${PANEL_CSS} body{margin:0;padding:16px;background:#f6f4ee}@media (prefers-color-scheme: dark){body{background:#151410}}</style></head>
<body><div class="pm-ap"><h2>Перегляд новини перед публікацією</h2>
<p>Сторінка доступна лише з логіном адмінки news.promedia.report.</p>
<form id="f" class="pm-ap-row"><input type="email" id="e" placeholder="Email" autocomplete="username" required><input type="password" id="p" placeholder="Пароль" autocomplete="current-password" required><button class="pm-ap-approve" type="submit">Увійти</button></form>
<p id="m" class="pm-ap-warn"></p></div>
<script>document.getElementById("f").addEventListener("submit",function(ev){ev.preventDefault();
fetch("/api/auth/login",{method:"POST",credentials:"same-origin",headers:{"Content-Type":"application/json"},body:JSON.stringify({email:document.getElementById("e").value,password:document.getElementById("p").value})})
.then(function(r){if(r.ok){location.href=${JSON.stringify(returnUrl).replace(/</g, "\\u003c")};}else{return r.json().then(function(d){document.getElementById("m").textContent=d.error||"Не вдалося увійти";});}});});</script>
</body></html>`;
}

function errorPage(text, status = 400) {
  return htmlResponse(`<!doctype html><html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow"><title>Перегляд новини</title><style>${PANEL_CSS}</style></head><body><div class="pm-ap"><h2>Перегляд новини</h2><p>${esc(text)}</p></div></body></html>`, status);
}

const LOAD_ERRORS = {
  bad_params: "Неповне посилання на перегляд (потрібні slug, файл і коміт).",
  not_found: "Файл новини на цьому коміті не знайдено.",
  bad_json: "Файл новини пошкоджений (не JSON).",
  slug_mismatch: "Slug у файлі не збігається з посиланням.",
  cover_not_found: "Файл обкладинки на цьому коміті не знайдено."
};

// 02.12.2026 Андрій Яніцький: погодження знову в чаті, тож панель із кнопками на перегляді не показуємо;
// сама зверстана сторінка-перегляд лишається. Щоб повернути панель — true (і APPROVAL_BUTTON_REQUIRED у publish-скрипті).
const SHOW_APPROVAL_PANEL = false;

async function previewPage(request, env, url, slugArg, pathFile = "", pathCommit = "") {
  const user = await getCurrentUser(request, env);
  if (!user) return htmlResponse(loginPage(url.pathname + url.search), 401);
  const file = pathFile || url.searchParams.get("f") || "";
  const commit = pathCommit || url.searchParams.get("c") || "";
  let slug = slugArg;
  if (pathFile) {
    // Короткий вигляд: slug беремо з самого файлу, а файл має закінчуватися на slug.
    if (!FILE_RE.test(file) || !COMMIT_RE.test(commit)) return errorPage(LOAD_ERRORS.bad_params, 404);
    const text = await fetchRaw(commit, `content/articles/${file}`);
    if (text == null) return errorPage(LOAD_ERRORS.not_found || "not_found", 404);
    try { slug = String(JSON.parse(text).slug || ""); } catch { return errorPage(LOAD_ERRORS.bad_json || "bad_json", 404); }
    if (!file.endsWith(`${slug}.json`)) return errorPage(LOAD_ERRORS.slug_mismatch || "slug_mismatch", 404);
  }
  const draft = await loadDraft(slug, file, commit);
  if (draft.error) return errorPage(LOAD_ERRORS[draft.error] || draft.error, 404);
  const { article, content, fp } = draft;
  const rows = await verifiedRows(env.DB, env, slug);
  const st = approvalState(rows, fp);
  const canApprove = user.role === "admin";
  const published = await env.DB.prepare("SELECT status FROM articles WHERE slug = ? AND deleted_at IS NULL").bind(slug).first();
  const publishAt = article.publishAt ? new Date(article.publishAt) : null;
  const whenText = publishAt && publishAt > new Date()
    ? `вийде за розкладом: ${esc(kyivTime(publishAt.toISOString()))}`
    : "вийде автоматично протягом приблизно 15 хвилин";

  let status = "";
  let showButtons = canApprove;
  let diff = "";
  if (st.state === "approved") {
    status = `<p class="pm-ap-ok">✓ Погоджено: ${esc(st.approved.user_name)}, ${esc(kyivTime(st.approved.created_at))}. Новина ${published ? "вже на сайті або в розкладі" : whenText}.</p>`;
    showButtons = false;
  } else if (st.state === "minor") {
    status = `<p class="pm-ap-ok">✓ Погоджено: ${esc(st.approved.user_name)}, ${esc(kyivTime(st.approved.created_at))}. Після погодження змінилися лише дрібниці (пробіли, лапки, тире, апострофи чи регістр) — нове погодження не потрібне.</p>`;
    diff = `<details><summary>Що саме змінилося</summary>${diffBlock(JSON.parse(st.approved.snapshot), content)}</details>`;
    showButtons = false;
  } else if (st.state === "changed") {
    status = `<p class="pm-ap-warn">Після вашого погодження (${esc(kyivTime(st.approved.created_at))}) змінився зміст або фото. Без нового погодження новина не вийде. Нижче — лише різниця (було → стало).</p>`;
    diff = diffBlock(JSON.parse(st.approved.snapshot), content);
  } else if (st.state === "changes_requested") {
    status = `<p class="pm-ap-warn">Ви надіслали правки ${esc(kyivTime(st.latest.created_at))}: «${esc(st.latest.comment || "")}».</p>`;
    if (st.approved) diff = `<details open><summary>Різниця з погодженою раніше версією</summary>${diffBlock(JSON.parse(st.approved.snapshot), content) || "<p>Зміст той самий.</p>"}</details>`;
    else {
      const prev = rows.find(r => r.decision === "changes" && r !== st.latest) || st.latest;
      const prevSnap = prev ? JSON.parse(prev.snapshot) : null;
      if (prevSnap && changedFields(prevSnap, content).length) diff = `<details open><summary>Що змінилося після ваших правок</summary>${diffBlock(prevSnap, content)}</details>`;
    }
  } else {
    status = `<p>Новину ще не погоджено. Після «Погодити» вона ${whenText}.</p>`;
  }
  if (st.state === "approved" || st.state === "minor") {
    // Відкликати можна й після погодження: «Правки» скасовує дозвіл, поки новину не випущено.
    showButtons = canApprove && !published;
  }

  const buttons = showButtons ? `
    <div id="pm-ap-actions">
      <div class="pm-ap-row">
        ${st.state === "approved" || st.state === "minor" ? "" : `<button id="pm-ap-approve" class="pm-ap-approve" type="button">Погодити</button>`}
        <button id="pm-ap-changes" class="pm-ap-changes" type="button">${st.state === "approved" || st.state === "minor" ? "Відкликати й надіслати правки" : "Правки"}</button>
      </div>
      <div id="pm-ap-changes-form" hidden><p>Що виправити:</p><textarea id="pm-ap-comment" maxlength="4000"></textarea><div class="pm-ap-row"><button id="pm-ap-send" class="pm-ap-changes" type="button" onclick="document.getElementById('pm-ap-changes').click()">Надіслати правки</button></div></div>
      <p id="pm-ap-msg" class="pm-ap-muted" aria-live="polite"></p>
    </div>` : (canApprove ? "" : `<p class="pm-ap-muted">Погоджувати може лише адміністратор.</p>`);

  const panel = `<style>${PANEL_CSS}</style>
<section class="pm-ap" aria-label="Погодження новини">
  <h2>Перегляд перед публікацією</h2>
  <p><strong>Лід для картки на головній (excerpt):</strong> ${esc(article.excerpt || "— немає —")}</p>
  ${status}
  ${diff}
  ${buttons}
  <details${st.state === "none" ? " open" : ""}><summary>Перевірки</summary>
    ${await reviewSummary(slug, commit)}
    ${lintSummary(article, file)}
    <p class="pm-ap-muted">Відбиток (SHA-256): <code>${esc(fp.exact.slice(0, 16))}…</code> · коміт <code>${esc(commit.slice(0, 7))}</code> · файл <code>${esc(file)}</code></p>
    <p class="pm-ap-muted">Погоджуєте заголовок, лід, текст і обкладинку з підписом (українська версія). Переклади й теги — поза відбитком.</p>
  </details>
</section>`;

  let page = renderArticlePage({ article: previewArticleRow(article, commit), lang: "uk", baseUrl: url.origin });
  page = await inlineDraftEmbeds(page, src => fetchRaw(commit, `public${src}`));
  page = page.replace(/<head>/i, "<head>\n<meta name=\"robots\" content=\"noindex, nofollow\">");
  if (SHOW_APPROVAL_PANEL) {
    page = page.replace(/<main class="wrap article-page/, panel + "\n<main class=\"wrap article-page");
    page = page.replace(/<\/body>/i, panelScript({ slug, file, commit, fp: fp.exact }) + "</body>");
  }
  return htmlResponse(page);
}

/** Інтерактивна графіка з /embeds/, якої ще немає на сайті (01.01.2027): у перегляді беремо файл із того ж коміту.
 *  sandbox без allow-same-origin: сторінка з гілки не має доступу до сесії адмінки. */
export async function inlineDraftEmbeds(page, load) {
  const srcs = new Set([...page.matchAll(/<iframe class="article-embed-frame" src="(\/embeds\/[a-z0-9-]+\.html)[^"]*"/gi)].map(m => m[1]));
  let changed = false;
  for (const src of srcs) {
    const doc = await load(src);
    if (doc == null) continue;
    const srcdoc = esc(doc.replace(/<head>/i, '<head><base href="https://news.promedia.report/">').replace(/,\s*location\.origin\s*\)/g, ",'*')"));
    page = page.replace(new RegExp(`(<iframe class="article-embed-frame") src="${src.replace(/[.]/g, "\\.")}[^"]*"`, "gi"), (_, tag) => `${tag} sandbox="allow-scripts" srcdoc="${srcdoc}"`);
    changed = true;
  }
  return changed ? page.replace(/<\/body>/i, () => '<script>window.addEventListener("message",function(e){if(!e.data||!e.data.pmEmbedHeight)return;' +
    'document.querySelectorAll("iframe.article-embed-frame[srcdoc]").forEach(function(x){if(x.contentWindow===e.source)x.style.height=Math.min(4000,Math.ceil(Number(e.data.pmEmbedHeight)||0))+"px"})})</script></body>') : page;
}

// ---------- API ----------

async function saveDecision(request, env) {
  const user = await getCurrentUser(request, env);
  if (!user) return json({ error: "unauthorized", message: "Увійдіть в адмінку" }, 401);
  if (user.role !== "admin") return json({ error: "forbidden", message: "Погоджувати може лише адміністратор" }, 403);
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "bad_origin" }, 403);
  const body = await request.json().catch(() => null);
  if (!body) return json({ error: "bad_request" }, 400);
  const decision = body.decision === "approved" ? "approved" : body.decision === "changes" ? "changes" : null;
  if (!decision) return json({ error: "bad_decision" }, 400);
  const comment = String(body.comment || "").trim().slice(0, 4000);
  if (decision === "changes" && !comment) return json({ error: "comment_required", message: "Напишіть, що виправити" }, 400);
  const draft = await loadDraft(String(body.slug || ""), String(body.file || ""), String(body.commit || ""));
  if (draft.error) return json({ error: draft.error, message: LOAD_ERRORS[draft.error] }, 400);
  // Погоджується саме та версія, яку показано: якщо відбиток інший — оновіть сторінку.
  if (body.fp !== draft.fp.exact) return json({ error: "stale", message: "Зміст змінився — оновіть сторінку" }, 409);
  await ensureTable(env.DB);
  const row = {
    slug: draft.article.slug,
    file: String(body.file),
    commit_sha: String(body.commit),
    decision,
    fp_exact: draft.fp.exact,
    fp_loose: draft.fp.loose,
    snapshot: JSON.stringify(draft.content),
    comment: comment || null,
    user_id: Number(user.id),
    user_name: String(user.name || user.email || "admin"),
    created_at: new Date().toISOString()
  };
  row.signature = await signApproval(row, env.AUTH_SECRET);
  await env.DB.prepare(`INSERT INTO article_approvals (slug, file, commit_sha, decision, fp_exact, fp_loose, snapshot, comment, user_id, user_name, created_at, signature)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`).bind(row.slug, row.file, row.commit_sha, row.decision, row.fp_exact, row.fp_loose,
    row.snapshot, row.comment, row.user_id, row.user_name, row.created_at, row.signature).run();
  return json({ ok: true, decision, approvedBy: row.user_name, at: row.created_at });
}

async function statusApi(env, url) {
  const slug = url.searchParams.get("slug") || "";
  const exact = url.searchParams.get("fp") || "";
  const loose = url.searchParams.get("loose") || "";
  if (!SLUG_RE.test(slug) || !/^[0-9a-f]{64}$/.test(exact) || !/^[0-9a-f]{64}$/.test(loose)) return json({ error: "bad_params" }, 400);
  const rows = await verifiedRows(env.DB, env, slug);
  const st = approvalState(rows, { exact, loose });
  const out = { slug, state: st.state };
  if (st.approved) {
    out.approvedBy = st.approved.user_name;
    out.approvedAt = st.approved.created_at;
    out.approvedFp = st.approved.fp_exact;
  }
  return json(out);
}

// Скільки погоджених (за останні 48 годин) новин скрипт публікації ще не застосував.
async function readyApi(env) {
  await ensureTable(env.DB);
  const since = new Date(Date.now() - READY_WINDOW_HOURS * 3600 * 1000).toISOString();
  const { results } = await env.DB.prepare(
    `SELECT a.* FROM article_approvals a
     WHERE a.created_at >= ? AND a.id = (SELECT MAX(b.id) FROM article_approvals b WHERE b.slug = a.slug)
       AND a.decision = 'approved'
       AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes f WHERE f.name = 'approval_applied:' || a.slug || ':' || a.fp_exact)`
  ).bind(since).all();
  let count = 0;
  for (const row of results || []) if (await verifyApproval(row, env.AUTH_SECRET)) count++;
  return json({ count });
}

export async function handleApprovalRoute(request, env, url) {
  const short = url.pathname.match(/^\/admin\/preview\/([a-z0-9][a-z0-9-]{0,200})\/([0-9a-f]{40})\/?$/);
  if (short && request.method === "GET") return previewPage(request, env, url, "", `${short[1]}.json`, short[2]);
  const m = url.pathname.match(/^\/admin\/preview\/([a-z0-9-]+)\/?$/);
  if (m && request.method === "GET") return previewPage(request, env, url, m[1]);
  if (url.pathname === "/api/admin/approvals" && request.method === "POST") return saveDecision(request, env);
  if (url.pathname === "/api/approvals/status" && request.method === "GET") return statusApi(env, url);
  if (url.pathname === "/api/approvals/ready" && request.method === "GET") return readyApi(env);
  // Звірка опублікованого з погодженим: лише slug і назви полів, без текстів і без листів.
  if (url.pathname === "/api/approvals/audit" && request.method === "GET") {
    await ensureTable(env.DB);
    return json({ mismatches: (await auditPublished(env, { notify: false })).map(({ slug, fields }) => ({ slug, fields })) });
  }
  return null;
}
