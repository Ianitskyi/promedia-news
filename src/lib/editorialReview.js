// Незалежна редакційна перевірка (рецензент — ChatGPT) перед публікацією.
//
// Правило Андрія Яніцького (01.12.2026): кожну новину перед показом йому на погодження
// перевіряє інша ШІ принаймні раз, великі тексти («Статті») — принаймні тричі:
// фактчекінг, стиль, плагіат, подача, ілюстрації (фото, відео, звук).
//
// Як це працює:
//   1. Claude кладе текст у репозиторій: reviews/requests/<slug>-p<N>.md і пушить.
//   2. POST /api/editorial-review {path, commit} — Worker сам бере файл із GitHub
//      саме на цьому коміті (публічний репозиторій), разом із правилами
//      docs/EDITORIAL_REVIEW_RULES.md, і ставить завдання в OpenAI (background mode).
//      Ключ API ніде не передається: він лише в секретах Worker (OPENAI_API_KEY).
//   3. GET /api/editorial-review?id=… — стан і результат (JSON).
// Рішення Андрія Яніцького, 22.12.2026:
//   - ChatGPT перевіряє лише СТАТТІ (kind: article); новини перевіряє окремий агент Claude;
//     виняток з 29.12.2026 — новини про Claude й Anthropic (isClaudeConflictNews);
//   - POST приймаємо лише з нашого GitHub Actions (.github/workflows/editorial-review.yml), підпис
//     звіряє src/lib/githubOidc.js. Без цього будь-хто міг запускати платні перевірки.
// Повторний запит того самого файлу повертає збережений результат, а на добу — не більше
// DAILY_LIMIT нових перевірок.

import { logAiUsage } from "./aiUsage.js";
import { htmlToText } from "./htmlText.js";
import { isTrustedReviewRequest } from "./githubOidc.js";

const REPO_RAW = "https://raw.githubusercontent.com/Ianitskyi/promedia-news";
const RULES_PATH = "docs/EDITORIAL_REVIEW_RULES.md";
const PATH_RE = /^reviews\/requests\/[a-z0-9][a-z0-9-]{0,160}\.md$/;
const COMMIT_RE = /^[0-9a-f]{40}$/;
const MAX_TEXT = 160_000;
const DAILY_LIMIT = 80;

const TABLE_SQL = `CREATE TABLE IF NOT EXISTS editorial_reviews (
  id TEXT PRIMARY KEY,
  path TEXT NOT NULL,
  commit_sha TEXT NOT NULL,
  response_id TEXT,
  model TEXT,
  status TEXT NOT NULL,
  result_json TEXT,
  error TEXT,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
)`;

const ITEM = (props) => ({
  type: "object",
  additionalProperties: false,
  required: Object.keys(props),
  properties: props
});
const S = { type: "string" };
const LIST = (props) => ({ type: "array", items: ITEM(props) });

export const REVIEW_SCHEMA = ITEM({
  verdict: { type: "string", enum: ["ready", "minor_fixes", "major_fixes"] },
  summary: S,
  factCheck: LIST({
    claim: S,
    status: { type: "string", enum: ["confirmed", "doubtful", "wrong", "unverifiable"] },
    evidence: S,
    sourceUrl: S,
    fix: S
  }),
  plagiarism: LIST({
    fragment: S,
    likelySource: S,
    kind: { type: "string", enum: ["verbatim", "close_paraphrase", "unattributed_idea"] },
    fix: S
  }),
  style: LIST({ fragment: S, problem: S, fix: S }),
  houseRules: LIST({ rule: S, fragment: S, fix: S }),
  presentation: LIST({ suggestion: S, why: S }),
  headlineOptions: { type: "array", items: S },
  illustration: LIST({
    type: { type: "string", enum: ["photo", "video", "audio", "infographic", "map", "document", "embed"] },
    what: S,
    whereInText: S,
    sourceHint: S
  })
});

function json(body, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store" }
  });
}

async function sha256Hex(text) {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, "0")).join("");
}

async function fetchRepoFile(commit, path) {
  const res = await fetch(`${REPO_RAW}/${commit}/${path}`, { cf: { cacheTtl: 0 } });
  if (!res.ok) throw new Error(`GitHub ${res.status} for ${path}`);
  const text = await res.text();
  if (text.length > MAX_TEXT) throw new Error("text_too_long");
  return text;
}


// Джерела, які скрипт не зміг завантажити з робочого середовища Claude (там мережа відкрита лише
// для кількох сайтів), Worker довантажує сам — з Cloudflare відкривається майже весь інтернет.
// Рішення Андрія Яніцького 14.12.2026: «Так, перенось». Ліміти: 12 000 знаків на джерело,
// увесь запит — не більше MAX_TEXT; сайти, що не пускають ботів, не обходимо.
const SOURCE_UA = "ProMediaNewsBot/1.0 (+https://promedia.report)";
const PER_SOURCE = 12_000;
const MISSING_RE = /### Джерело (\d+): (https?:\/\/\S+)\n\(текст не отримано:[^\n]*\)/g;

async function fetchSourceForReview(url, fetcher) {
  try {
    const r = await fetcher(url, { signal: AbortSignal.timeout(15000), headers: { "User-Agent": SOURCE_UA, "Accept-Language": "uk,en;q=0.8" }, redirect: "follow" });
    if (!r.ok) return null;
    if (!/html|text\/plain/i.test(r.headers.get("content-type") || "")) return null;
    const t = htmlToText(await r.text());
    return t.length < 300 ? null : t;
  } catch { return null; }
}

export async function fillMissingSources(text, fetcher = fetch) {
  const missing = [...text.matchAll(MISSING_RE)].slice(0, 25);
  if (!missing.length) return { text, filled: 0 };
  const got = await Promise.all(missing.map(m => fetchSourceForReview(m[2], fetcher)));
  let out = text, filled = 0;
  missing.forEach((m, i) => {
    const t = got[i];
    if (!t) return;
    const piece = t.slice(0, PER_SOURCE);
    const block = `### Джерело ${m[1]}: ${m[2]}\n\n${piece}${piece.length < t.length ? "\n[…текст скорочено]" : ""}`;
    if (out.length - m[0].length + block.length > MAX_TEXT) return;
    out = out.replace(m[0], () => block);
    filled++;
  });
  return { text: out, filled };
}

export function reviewInstructions(rules) {
  return [
    "Ти — незалежний редактор-рецензент ProMedia (news.promedia.report), «медіа про медіа» з України.",
    "Текст написала інша ШІ. Твоє завдання — перевірити його ДО того, як його побачить головний редактор, і дати конкретні правки. Будь вимогливим, але справедливим: не вигадуй проблем.",
    "Перевір:",
    "1. ФАКТЧЕКІНГ. Кожне ім'я, посаду, назву, дату, число, цитату й твердження звір із першоджерелами (спершу звіряй із розділом «ТЕКСТИ ДЖЕРЕЛ ДЛЯ ЗВІРКИ» в кінці запиту — це тексти першоджерел, завантажені редакцією; вебпошук використовуй лише для того, чого там немає, щоб перевірити, чи немає першішого джерела, і для джерел, текст яких не отримано; не позначай твердження як непідтверджене, якщо воно є в наданих текстах). ТВОЇ ВЛАСНІ ЗНАННЯ МОЖУТЬ БУТИ ЗАСТАРІЛИМИ: посади, призначення, події й результати після дати твого навчання ти можеш не знати. Не позначай твердження як wrong чи doubtful лише тому, що воно суперечить твоїй пам'яті: якщо його підтверджують надані тексти джерел або вебпошук — воно confirmed; якщо джерел немає — unverifiable, а не wrong. Статус wrong — лише коли надане джерело чи знайдений документ прямо суперечить тексту. Вікіпедію не вважай достатнім джерелом. Перевір, чи текст посилається на ПЕРШЕ джерело (сам пост, заяву, документ, оригінальне розслідування), а не на передрук чи ланцюжок «А пише з посиланням на Б»; кожне таке посилання познач як порушення й назви першоджерело, якщо знайдеш. Hvylya (hvylya.net) — у чорному списку редакції. Для кожного суттєвого твердження — статус і доказ із посиланням.",
    "2. ПЛАГІАТ. Порівняй текст із джерелами: дослівні запозичення без лапок, надто близькі перекази, чужі думки без атрибуції. Цитати в лапках з атрибуцією — не плагіат.",
    "3. СТИЛЬ і правила редакції (нижче). Канцелярит, кліше, тавтології, русизми, кальки, незрозумілі речення, невідповідність часу дієслова.",
    "4. ПОДАЧА. Чи зрозуміло з першого абзацу, що сталося; структура; заголовок (чіпкий, але не перекручує суть) — дай 2–4 варіанти заголовка; чого бракує читачеві; що зайве.",
    "5. ІЛЮСТРАЦІЇ. Які реальні фото, відео (YouTube-вставки), звук, інфографіку чи документи варто додати і куди саме; де їх законно взяти (Wikimedia Commons, офіційні сторінки, сторінки джерела з авторством). Ніколи не пропонуй генерувати зображення ШІ.",
    "6. КОНТЕКСТ (обов'язково, рішення 14.12.2026). Уяви читача, який нічого не знає про тему. Чи пояснено, що це за організація, мережа, явище чи людина, звідки вони взялися і чому це важливо для України / для медіа? Якщо ні — це порушення правил редакції: додай пункт у rules (правило «Контекст обов'язковий», fragment — місце першої згадки, fix — чого бракує і де взяти) і постав verdict major_fixes.",
    "7. ГЕОГРАФІЧНИЙ КОНТЕКСТ ЗАГОЛОВКІВ (16.12.2026). Якщо новина потребує уточнення країни або міста для іноземного читача, обов'язково зазнач це в rules із конкретним варіантом заголовка для перекладу. Якщо на перевірці є іншомовний заголовок, прочитай його окремо від тексту; брак необхідного контексту — major_fixes.",
    "Усі коментарі пиши українською. Поле fragment — точна цитата з тексту (коротко). Якщо проблем у розділі немає — порожній масив.",
    "verdict: ready — можна показувати редакторові; minor_fixes — дрібні правки; major_fixes — є фактичні помилки, плагіат, брак контексту або порушення правил, які обов'язково виправити.",
    "",
    "ПРАВИЛА РЕДАКЦІЇ:",
    rules
  ].join("\n");
}

// Економний режим (рішення Андрія Яніцького, 01.12.2026: «давай будемо економніше»).
// Найдорожче — вебпошук (10 $ за 1000 запитів + знайдений текст), тож:
// Рішення Андрія Яніцького 13.12.2026 («зменшити до 5–10 $ на місяць»): у кінці запиту — тексти першоджерел
// (scripts/lib/source-texts.mjs), тож вебпошук вмикаємо лише тоді, коли якесь джерело не завантажилось
// (рядок «(текст не отримано…» або розділу текстів немає взагалі) — і тоді не більше 2 пошуків.
//   - новина: дешева gpt-6-luna, низьке зусилля;
//   - стаття, прохід 1: gpt-5.4-mini (головний фактчек);
//   - стаття, проходи 2+: найдешевша gpt-5.4-nano — стиль, подача, правила; факти звірено в першому проході.
export function sourcesMissing(text) {
  return !/<!-- SOURCE-TEXTS -->/.test(text) || /\(текст не отримано:/.test(text);
}

export function reviewPlan(env, text) {
  const head = text.slice(0, 2000);
  const isArticle = /^kind:\s*article\b/m.test(head);
  const pass = Number((head.match(/^pass:\s*(\d+)/m) || [])[1] || 1);
  const searches = sourcesMissing(text) ? 2 : 0;
  if (!isArticle) {
    return { models: [env.OPENAI_REVIEW_MODEL_NEWS || "gpt-6-luna", "gpt-5.4-mini"], effort: "low", searches };
  }
  if (pass <= 1) {
    return { models: [env.OPENAI_REVIEW_MODEL_ARTICLE || "gpt-5.4-mini", "gpt-6-luna"], effort: "medium", searches };
  }
  return { models: [env.OPENAI_REVIEW_MODEL_STYLE || "gpt-5.4-nano", "gpt-6-luna"], effort: "low", searches: 0, styleOnly: true };
}

// Проходи 2+ статті — лише стиль і правила (13.12.2026: nano повторював фактчек і ставив 🔴 за «немає в уривку»).
export const STYLE_PASS_NOTE = "\n\nЦЕ ПРОХІД СТИЛЮ (2-й або 3-й). Факти вже звірено в першому проході з першоджерелами. " +
  "Не повторюй фактчек: у facts/claims познач лише явні внутрішні суперечності або помилки, які видно без джерел; " +
  "не став ❔ і не вимагай джерел для тверджень, яких немає в наданих уривках. " +
  "Вердикт «обов'язкові правки» — лише за порушення правил редакції або явну фактичну помилку; інакше — «дрібні правки» або «готово».";

// 22.12.2026: через ChatGPT ідуть лише статті.
export function isArticleRequest(text) {
  return /^---\r?\n(?:(?!---)[^\n]*\n)*?kind:\s*article\s*\r?\n/.test(text);
}

// Виняток (рішення Андрія Яніцького, 29.12.2026): новину про Claude чи Anthropic теж перевіряє ChatGPT,
// бо Claude тут має конфлікт інтересів. Потрібні і позначка «conflict: claude» в шапці, і згадка в заголовку.
export function isClaudeConflictNews(text) {
  const m = String(text).match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n([\s\S]*)$/);
  if (!m || !/^kind:\s*news\s*$/m.test(m[1]) || !/^conflict:\s*claude\s*$/m.test(m[1])) return false;
  const title = (m[2].match(/^#\s+(.+)$/m) || [])[1] || "";
  return /\b(?:Claude|Anthropic)\b/.test(title);
}

export function reviewModels(env, text) {
  return reviewPlan(env, text).models;
}

async function startOpenAI(env, instructions, text, withSearch) {
  const plan = reviewPlan(env, text);
  let lastErr;
  for (const model of plan.models) {
    try {
      return await startOpenAIModel(env, model, instructions, text, withSearch && plan.searches > 0, plan);
    } catch (e) {
      lastErr = e;
      if (!(e.status === 404 || (e.status === 400 && /model/i.test(e.message)))) throw e;
    }
  }
  throw lastErr;
}

async function startOpenAIModel(env, model, instructions, text, withSearch, plan) {
  const body = {
    model,
    background: true,
    store: true,
    reasoning: { effort: plan.effort },
    input: [
      { role: "system", content: [{ type: "input_text", text: instructions + (plan.styleOnly ? STYLE_PASS_NOTE : "") }] },
      { role: "user", content: [{ type: "input_text", text }] }
    ],
    text: { format: { type: "json_schema", name: "promedia_editorial_review", strict: true, schema: REVIEW_SCHEMA } }
  };
  if (withSearch) {
    body.tools = [{ type: "web_search" }];
    body.max_tool_calls = plan.searches;
  }
  const res = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    headers: { "Authorization": `Bearer ${String(env.OPENAI_API_KEY || "").trim()}`, "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });
  const data = await res.json().catch(() => null);
  if (!res.ok) {
    const err = new Error(data?.error?.message || `OpenAI API ${res.status}`);
    err.status = res.status;
    throw err;
  }
  return { id: data.id, status: data.status, model };
}

function outputText(data) {
  if (typeof data?.output_text === "string" && data.output_text) return data.output_text;
  for (const item of data?.output || []) {
    for (const c of item.content || []) if (c.type === "output_text" && c.text) return c.text;
  }
  return "";
}

async function row(env, id) {
  return env.DB.prepare("SELECT * FROM editorial_reviews WHERE id = ?").bind(id).first();
}

function publicRow(r) {
  return {
    id: r.id,
    path: r.path,
    commit: r.commit_sha,
    reviewer: "chatgpt",
    model: r.model,
    status: r.status,
    error: r.error || null,
    result: r.result_json ? JSON.parse(r.result_json) : null,
    createdAt: r.created_at,
    updatedAt: r.updated_at
  };
}

async function startReview(request, env) {
  if (!String(env.OPENAI_API_KEY || "").trim()) return json({ error: "openai_not_configured" }, 503);
  const body = await request.json().catch(() => ({}));
  const path = String(body.path || "");
  const commit = String(body.commit || "").toLowerCase();
  if (!PATH_RE.test(path)) return json({ error: "bad_path" }, 400);
  if (!COMMIT_RE.test(commit)) return json({ error: "bad_commit" }, 400);

  const id = (await sha256Hex(`${commit}:${path}`)).slice(0, 32);
  const existing = await row(env, id);
  if (existing && existing.status !== "failed") return json(publicRow(existing));

  const today = new Date().toISOString().slice(0, 10);
  const used = await env.DB.prepare("SELECT COUNT(*) AS n FROM editorial_reviews WHERE created_at >= ?").bind(today).first();
  if ((used?.n || 0) >= DAILY_LIMIT) return json({ error: "daily_limit" }, 429);

  let text, rules;
  try {
    [text, rules] = await Promise.all([fetchRepoFile(commit, path), fetchRepoFile(commit, RULES_PATH)]);
  } catch (e) {
    return json({ error: "repo_fetch_failed", detail: e.message }, 400);
  }
  if (!isArticleRequest(text) && !isClaudeConflictNews(text)) return json({ error: "news_reviewed_by_claude" }, 422);
  text = (await fillMissingSources(text)).text;

  const now = new Date().toISOString();
  let started;
  try {
    started = await startOpenAI(env, reviewInstructions(rules), text, true);
  } catch (e) {
    // Якщо модель не підтримує вебпошук — повторюємо без нього (фактчек тоді лише за знаннями моделі).
    if (e.status === 400 && /tool|web_search/i.test(e.message)) {
      try { started = await startOpenAI(env, reviewInstructions(rules), text, false); } catch (e2) { e = e2; }
    }
    if (!started) {
      await env.DB.prepare(`INSERT OR REPLACE INTO editorial_reviews (id, path, commit_sha, status, error, created_at, updated_at)
        VALUES (?, ?, ?, 'failed', ?, ?, ?)`).bind(id, path, commit, e.message.slice(0, 500), now, now).run();
      const credits = /credit|quota|billing|spend limit/i.test(e.message);
      return json({ id, status: "failed", error: credits ? "openai_no_credits" : "openai_error", detail: e.message }, credits ? 402 : 502);
    }
  }
  await env.DB.prepare(`INSERT OR REPLACE INTO editorial_reviews (id, path, commit_sha, response_id, model, status, created_at, updated_at)
    VALUES (?, ?, ?, ?, ?, 'pending', ?, ?)`).bind(id, path, commit, started.id, started.model, now, now).run();
  return json(publicRow(await row(env, id)), 202);
}

async function pollReview(env, id) {
  if (!/^[0-9a-f]{32}$/.test(id)) return json({ error: "bad_id" }, 400);
  const r = await row(env, id);
  if (!r) return json({ error: "not_found" }, 404);
  if (r.status !== "pending") return json(publicRow(r));

  const res = await fetch(`https://api.openai.com/v1/responses/${encodeURIComponent(r.response_id)}`, {
    headers: { "Authorization": `Bearer ${String(env.OPENAI_API_KEY || "").trim()}` }
  });
  const data = await res.json().catch(() => null);
  const now = new Date().toISOString();
  if (!res.ok) return json({ ...publicRow(r), pollError: data?.error?.message || `OpenAI ${res.status}` }, 200);

  if (data.status === "completed") {
    await logAiUsage(env, "review", data);
    let parsed;
    try { parsed = JSON.parse(outputText(data)); } catch { parsed = null; }
    if (!parsed) {
      await env.DB.prepare("UPDATE editorial_reviews SET status='failed', error='unparseable_output', updated_at=? WHERE id=?").bind(now, id).run();
    } else {
      await env.DB.prepare("UPDATE editorial_reviews SET status='done', result_json=?, updated_at=? WHERE id=?")
        .bind(JSON.stringify(parsed), now, id).run();
    }
  } else if (["failed", "cancelled", "incomplete"].includes(data.status)) {
    const msg = data?.error?.message || data?.incomplete_details?.reason || data.status;
    await env.DB.prepare("UPDATE editorial_reviews SET status='failed', error=?, updated_at=? WHERE id=?").bind(String(msg).slice(0, 500), now, id).run();
  }
  return json(publicRow(await row(env, id)));
}

export async function handleEditorialReview(request, env, url) {
  if (url.pathname !== "/api/editorial-review") return null;
  if (request.method === "POST" && !(await isTrustedReviewRequest(request))) return json({ error: "unauthorized" }, 401);
  await env.DB.prepare(TABLE_SQL).run();
  if (request.method === "POST") return startReview(request, env);
  if (request.method === "GET") return pollReview(env, url.searchParams.get("id") || "");
  return json({ error: "method_not_allowed" }, 405);
}
