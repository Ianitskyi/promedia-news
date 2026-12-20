// Навчання на помилках (рішення Андрія Яніцького, 16.12.2026): «щоб Claude вчився сам».
//
// Джерела уроків:
//   1) reviews/results/*.json — кожна незалежна перевірка (ChatGPT або окремий агент Claude);
//   2) learning/lessons.jsonl — помилки, які знайшли вечірня/ранкова перевірка, редактор чи сама сесія
//      (додає `node scripts/learn.mjs add …`).
// З них будується learning/LESSONS.md — короткий список «що ми найчастіше робимо не так»,
// який кожна сесія читає ПЕРЕД тим, як писати чи перекладати текст.
//
// Категорії нижче — це групи наших наявних правил (CLAUDE_CODE_NEWS_EDITING.md, стандарти).
// Нова категорія — новий запис у CATEGORIES (сесія може додати сама; правила не послаблюємо).

import { readFileSync, readdirSync, existsSync } from "node:fs";
import { join } from "node:path";

export const CATEGORIES = [
  { id: "context", title: "Бракує контексту", re: /контекст|аудиторія ширша|читач (не )?(має )?зрозум/i,
    advice: "Кожну організацію, подію, посаду й абревіатуру пояснюємо при першій згадці так, ніби читач — не з України і не з медіасфери." },
  { id: "first-source", title: "Не дійшли до першоджерела", re: /перш(е|ого) джерел|першоджерел|копаємо/i,
    advice: "Перш ніж посилатися на переказ, знайди й відкрий першоджерело (заяву, документ, звіт, допис автора) і посилайся на нього." },
  { id: "source-link", title: "Джерело без посилання в реченні", re: /джерело називаємо|посилання на цих словах|те саме джерело/i,
    advice: "Джерело називаємо в тому самому реченні, і посилання стоїть саме на назві джерела; одне джерело — не двічі в абзаці." },
  { id: "names", title: "Імена й посади людей", re: /жирним|найвищою посадою|з роллю|пані\/пан|«пані|ім'ям і прізвищем|ініціал/i,
    advice: "Людина при першій згадці — жирним, ім'я й прізвище повністю, найвища актуальна посада; далі — «пан/пані + ім'я»." },
  { id: "foreign-names", title: "Іноземні назви без пояснення", re: /іноземні назви|назви організацій|назви подій/i,
    advice: "Іноземні організації й події — українською, з оригінальною назвою й коротким поясненням при першій згадці." },
  { id: "highlight", title: "Виділення ==…==", re: /==|маркером/i,
    advice: "Одна ключова думка чи цитата під ==…== (у довгих текстах ≈ одна на 500 слів)." },
  { id: "headline", title: "Заголовок перебільшує або цитата не дослівна", re: /заголов/i,
    advice: "Заголовок не сильніший за зміст; цитата в заголовку — лише дослівна; формула «хто зробив що»." },
  { id: "accusations", title: "Звинувачення без атрибуції чи позиції сторони", re: /звинувач|іншої сторони|презумпці|вирок/i,
    advice: "Звинувачення без вироку — лише з атрибуцією, без епітетів; позицію звинуваченої сторони передаємо повністю." },
  { id: "promedia-name", title: "Назва ProMedia", re: /promedia про себе|ГО «ПроМедіа»|назва promedia/i,
    advice: "Перша згадка — ГО «ПроМедіа» (ProMedia), далі ProMedia; в EN — the Ukrainian NGO ProMedia." },
  { id: "notes", title: "Технічні примітки й підписи фото", re: /примітк|підпис фото|автогенерац/i,
    advice: "Після --- обов'язкові: «За матеріалами…», підпис фото з джерелом, примітка про автогенерацію." },
  { id: "certainty", title: "Обережне формулювання стало категоричним", re: /категорич|заокругл|міра певності|перебільш/i,
    advice: "Не заокруглюй: «близько», «щонайменше», «за попередніми даними», «стверджує» з джерела переносимо дослівно за змістом." },
  { id: "translation", title: "Помилки перекладу й глосарію", re: /переклад|глосар|crh|кримськотатар|#correctua|транслітер/i,
    advice: "Переклад не додає й не прибирає фактів; імена — як в EN; міста — за #CorrectUA; CRH — за глосарієм." },
  { id: "fact-wrong", title: "Хибний факт (за джерелом)", re: null,
    advice: "Кожне число, дату, ім'я й посаду звіряй із відкритим джерелом; пам'ять моделі — не джерело." },
  { id: "fact-doubtful", title: "Твердження сильніше, ніж у джерелі", re: null,
    advice: "Якщо джерело каже обережніше або не каже взагалі — пиши так, як у джерелі, або прибери твердження." },
  { id: "plagiarism", title: "Дослівні збіги й близький переказ", re: null,
    advice: "Пиши своїми словами й власною структурою речення; дослівно — лише в лапках із атрибуцією." },
  { id: "other", title: "Інші зауваження", re: null,
    advice: "Зауваження без окремої категорії: дивись приклади; якщо їх стає багато — додай категорію в scripts/lib/lessons.mjs." },
];

// «Вчимося з першого разу» (рішення Андрія Яніцького, 16.12.2026, 22:51): для цих категорій і для
// будь-якої правки редактора правило (лінтер або інструкція) пишемо одразу, не чекаючи повтору.
export const FIRST_TIME_CATEGORIES = ["fact-wrong", "fact-doubtful", "translation", "names", "notes"];

const CAT = Object.fromEntries(CATEGORIES.map(c => [c.id, c]));
export const categoryIds = () => CATEGORIES.map(c => c.id);

export function classify(text) {
  const t = String(text || "");
  for (const c of CATEGORIES) if (c.re && c.re.test(t)) return c.id;
  return null;
}

const FACT_WRONG = /^(wrong|неточно|частково)/i;
const FACT_DOUBT = /^(doubtful|unclear|needs_context)/i;
const arr = x => (Array.isArray(x) ? x : []);
const cut = (s, n = 160) => { s = String(s || "").replace(/\s+/g, " ").trim(); return s.length > n ? s.slice(0, n - 1) + "…" : s; };

// Повертає список подій {date, slug, source, category, wrong, right}.
export function harvest(root = process.cwd()) {
  const events = [];
  const dir = join(root, "reviews", "results");
  if (existsSync(dir)) {
    for (const f of readdirSync(dir).filter(f => f.endsWith(".json"))) {
      let rec; try { rec = JSON.parse(readFileSync(join(dir, f), "utf8")); } catch { continue; }
      const r = rec.result || {}, date = String(rec.reviewedAt || "").slice(0, 10), slug = rec.slug || f;
      const ev = (category, wrong, right) => events.push({ date, slug, source: "review", file: f, category, wrong: cut(wrong), right: cut(right) });
      for (const h of arr(r.houseRules)) ev(classify(h.rule) || "other", h.fragment, h.fix);
      for (const s of arr(r.style)) ev(classify(s.problem) || "other", s.fragment, s.fix);
      for (const fc of arr(r.factCheck)) {
        const st = String(fc.status || "");
        if (FACT_WRONG.test(st)) ev("fact-wrong", fc.claim, fc.correction || fc.fix || fc.evidence);
        else if (FACT_DOUBT.test(st)) ev("fact-doubtful", fc.claim, fc.correction || fc.fix || fc.evidence);
      }
      for (const p of arr(r.plagiarism)) if (/verbatim|close_paraphrase/.test(p.kind || "")) ev("plagiarism", p.fragment, p.fix);
    }
  }
  const manual = join(root, "learning", "lessons.jsonl");
  if (existsSync(manual)) {
    for (const line of readFileSync(manual, "utf8").split("\n")) {
      if (!line.trim()) continue;
      try { const l = JSON.parse(line); events.push({ ...l, wrong: cut(l.wrong), right: cut(l.right), source: l.source || "manual" }); } catch { /* пропускаємо биті рядки */ }
    }
  }
  return events;
}

export function reviewCountsByWeek(root = process.cwd()) {
  const dir = join(root, "reviews", "results"), weeks = {};
  if (!existsSync(dir)) return weeks;
  for (const f of readdirSync(dir).filter(f => f.endsWith(".json"))) {
    try { const d = JSON.parse(readFileSync(join(dir, f), "utf8")).reviewedAt; if (d) { const w = weekOf(d); weeks[w] = (weeks[w] || 0) + 1; } } catch {}
  }
  return weeks;
}

// Понеділок тижня, YYYY-MM-DD.
export function weekOf(date) {
  const d = new Date(String(date).slice(0, 10) + "T00:00:00Z");
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
}

export function renderLessons(events, { today = new Date().toISOString().slice(0, 10), reviewsPerWeek = {}, autoRules = [], days = 30 } = {}) {
  const since = new Date(Date.parse(today + "T00:00:00Z") - days * 864e5).toISOString().slice(0, 10);
  const recent = events.filter(e => e.date && e.date >= since);
  const byCat = {};
  for (const e of recent) if (e.category !== "other") (byCat[e.category] ||= []).push(e);
  const ranked = Object.entries(byCat).sort((a, b) => b[1].length - a[1].length);
  const ruleByCat = {};
  for (const r of autoRules) (ruleByCat[r.category] ||= []).push(r.id);

  const weeks = Object.keys(reviewsPerWeek).sort().slice(-6);
  const out = [];
  out.push("# Уроки з наших помилок — читати перед кожним текстом і перекладом");
  out.push("");
  out.push(`Згенеровано автоматично ${today} командою \`node scripts/learn.mjs report\` з ${Object.values(reviewsPerWeek).reduce((s, n) => s + n, 0)} незалежних перевірок (reviews/results) і журналу learning/lessons.jsonl. Не редагуйте вручну — змініть джерела й перезапустіть.`);
  out.push("");
  out.push(`## Що ми найчастіше робимо не так (останні ${days} днів, з ${since})`);
  out.push("");
  if (!ranked.length) out.push("За цей період помилок не записано.");
  ranked.slice(0, 10).forEach(([id, list], i) => {
    const c = CAT[id] || { title: id, advice: "" };
    const sorted = [...list].sort((a, b) => (a.date < b.date ? 1 : -1));
    out.push(`### ${i + 1}. ${c.title} — ${list.length}×`);
    if (c.advice) out.push(`**Правило:** ${c.advice}`);
    if (ruleByCat[id]) out.push(`Лінтер уже ловить частину випадків: ${ruleByCat[id].map(r => "`" + r + "`").join(", ")}.`);
    const ex = sorted.filter(e => e.wrong).slice(0, 2);
    for (const e of ex) out.push(`- ${e.date}, ${e.slug}: «${e.wrong}»${e.right ? ` → ${e.right}` : ""}`);
    out.push("");
  });

  if (weeks.length) {
    out.push("## Чи вчимося: зауважень на одну перевірку по тижнях");
    out.push("");
    out.push("| Тиждень з | Перевірок | Зауважень | На перевірку |");
    out.push("|---|---|---|---|");
    for (const w of weeks) {
      const n = events.filter(e => e.source === "review" && e.date && weekOf(e.date) === w).length;
      const r = reviewsPerWeek[w] || 0;
      out.push(`| ${w} | ${r} | ${n} | ${r ? (n / r).toFixed(1) : "—"} |`);
    }
    out.push("");
    out.push("Мета — щоб остання колонка зменшувалася. Якщо категорія не зникає два тижні поспіль, її треба перетворити на правило лінтера (`node scripts/learn.mjs add-rule`) або уточнити інструкцію.");
    out.push("");
  }

  const manual = events.filter(e => e.source !== "review").sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 15);
  if (manual.length) {
    out.push("## Останні помилки, знайдені після публікації чи редактором");
    out.push("");
    for (const e of manual) out.push(`- ${e.date} [${e.category}] ${e.slug ? e.slug + ": " : ""}«${e.wrong}»${e.right ? ` → ${e.right}` : ""}${e.why ? ` (${cut(e.why, 120)})` : ""}`);
    out.push("");
  }

  if (autoRules.length) {
    out.push("## Правила, яких система навчилася сама (src/data/auto-rules.js)");
    out.push("");
    for (const r of autoRules) out.push(`- \`${r.id}\` (${r.level}, з ${r.addedAt}): ${r.message}`);
    out.push("");
  }
  return out.join("\n");
}

// Зворотний зв'язок одразу після перевірки: що з цього вже траплялося раніше (за 30 днів).
// events — усі події; file — ім'я файла цієї перевірки в reviews/results.
export function reviewFeedback(events, file, { today = new Date().toISOString().slice(0, 10), days = 30 } = {}) {
  const since = new Date(Date.parse(today + "T00:00:00Z") - days * 864e5).toISOString().slice(0, 10);
  const mine = events.filter(e => e.file === file);
  if (!mine.length) return "Уроки: рецензент зауважень не мав.";
  const slug = mine[0].slug;
  const before = events.filter(e => e.file !== file && e.slug !== slug && e.date && e.date >= since);
  const cats = {};
  for (const e of mine) (cats[e.category] ||= []).push(e);
  const out = ["", "## Уроки з цієї перевірки (scripts/learn.mjs)", ""];
  for (const [id, list] of Object.entries(cats).sort((a, b) => b[1].length - a[1].length)) {
    const c = CAT[id] || { title: id, advice: "" };
    const prev = before.filter(e => e.category === id).length;
    const first = FIRST_TIME_CATEGORIES.includes(id);
    if (id === "other") {
      out.push(`- **Інші зауваження** — ${list.length}×. Переглянь їх: якщо це нова закономірність (не одиничний випадок тексту), запиши правило з першого разу.`);
      for (const e of list.slice(0, 3)) out.push(`  - «${e.wrong}»${e.right ? ` → ${e.right}` : ""}`);
      continue;
    }
    const mark = prev ? `порушено наявне правило, повтор (${prev}× за ${days} днів в інших текстах)` : first ? "⚠️ вперше — категорія «з першого разу»" : "вперше";
    out.push(`- **${c.title}** — ${list.length}× тут; ${mark}. ${c.advice}`);
  }
  out.push("");
  out.push("Що робити: виправ текст. Повтор = правило вже є, його не дотримано: перечитай правило вище й перевір увесь текст на цю помилку, а не лише вказане місце. ⚠️ і нові закономірності з «Інших» — правило з першого разу (лінтер через `node scripts/learn.mjs add-rule`, якщо помилку видно з тексту; інакше — коротке правило з прикладом в інструкцію) і згадай його в чернетці. Зауваження вже записані в уроки автоматично.");
  return out.join("\n");
}

// Підсумок дня для вечірнього звіту: «Чого навчився сьогодні».
export function todaySummary(events, { today, ruleCommits = [], autoRules = [], days = 30 } = {}) {
  const since = new Date(Date.parse(today + "T00:00:00Z") - days * 864e5).toISOString().slice(0, 10);
  const todays = events.filter(e => e.date === today);
  const earlier = events.filter(e => e.date && e.date >= since && e.date < today);
  const journal = todays.filter(e => e.source !== "review");
  const reviews = todays.filter(e => e.source === "review");
  const newRules = autoRules.filter(r => r.addedAt === today);
  const out = [`## Чого навчився сьогодні (${today})`, ""];
  out.push(`**Коротко:** ${journal.length} уроків у журналі, ${ruleCommits.length + newRules.length} змін правил, ${reviews.length} зауважень рецензента в ${new Set(reviews.map(e => e.file)).size} перевірках.`);
  out.push("");
  if (journal.length) {
    out.push("**Уроки (помилки після перевірки, правки редактора):**");
    for (const e of journal) out.push(`- [${(CAT[e.category] || {}).title || e.category}] «${e.wrong}»${e.right ? ` → ${e.right}` : ""}`);
    out.push("");
  }
  if (ruleCommits.length || newRules.length) {
    out.push("**Нові або посилені правила:**");
    for (const r of newRules) out.push(`- лінтер \`${r.id}\`: ${r.message}`);
    for (const c of ruleCommits) out.push(`- ${c}`);
    out.push("");
  }
  if (reviews.length) {
    const cats = {};
    for (const e of reviews) cats[e.category] = (cats[e.category] || 0) + 1;
    out.push("**Що рецензент знаходив сьогодні (повтор = траплялося й раніше за 30 днів):**");
    for (const [id, n] of Object.entries(cats).filter(([id]) => id !== "other").sort((a, b) => b[1] - a[1]).slice(0, 6)) {
      const prev = earlier.filter(e => e.category === id).length;
      out.push(`- ${(CAT[id] || {}).title || id} — ${n}×${prev ? ` · повтор (раніше ${prev}×)` : " · нове"}`);
    }
    out.push("");
  }
  const counts = {};
  for (const e of reviews) if (e.category !== "other") counts[e.category] = (counts[e.category] || 0) + 1;
  for (const e of journal) counts[e.category] = (counts[e.category] || 0) + 1;
  const repeated = Object.entries(counts).filter(([id, n]) => n >= 3 || journal.filter(e => e.category === id).length >= 2)
    .sort((a, b) => b[1] - a[1]).slice(0, 5);
  out.push(repeated.length
    ? `**Що повторилося сьогодні (3+ рази або двічі після перевірки):** ${repeated.map(([id, n]) => `${(CAT[id] || {}).title || id} (${n}×)`).join("; ")}.`
    : "**Що повторилося сьогодні:** нічого суттєвого.");
  return out.join("\n");
}

// Категорії, які selfCheck має покрити: п'ять найчастіших за 30 днів (без «Інших»; факти — окремим
// обов'язковим пунктом fact-sources).
export function topCategories(events, today, days = 30, n = 5) {
  const since = new Date(Date.parse(today + "T00:00:00Z") - days * 864e5).toISOString().slice(0, 10);
  const c = {};
  for (const e of events) if (e.date && e.date >= since && !["other", "fact-wrong"].includes(e.category)) c[e.category] = (c[e.category] || 0) + 1;
  return Object.entries(c).sort((a, b) => b[1] - a[1]).slice(0, n).map(([id]) => id);
}
