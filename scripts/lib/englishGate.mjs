// Англійська версія обов'язкова (рішення Андрія Яніцького, 21.12.2026: «внесіть правила на такі випадки,
// щоб англійська версія збиралася, щоб ми не втрачали англійську версію»).
//
// Випадок: стаття «Які українські медіа з'явилися за кордоном після 2022 року» (21.12.2026) вийшла
// лише українською — переклад відклали «на потім» через термінову публікацію і забули. Сайт за адресою
// /en/article/… показував український текст з англійським меню. Так само без англійської вийшли
// the-new-york-times-zymaie-kontserty-v-redaktsii-rozaliia (15.12) і Ukrainalaiset (20.12).
//
// 1) Ворота перед ПЕРШОЮ публікацією чи постановкою в розклад (scripts/publish-article-from-json.mjs):
//    без titleEn, excerptEn, bodyMdEn і cover.caption.en (якщо в обкладинки є підпис) матеріал не виходить.
//    Виняток — лише прямі слова Андрія в JSON:
//      "enLater": {"quote": "<дослівно, що сказав Андрій>", "until": "2026-12-21T20:00:00+02:00"}
//    until — не пізніше ніж через 24 години після publishAt.
// 2) Нагадування в кожному запуску публікації: усі файли в content/articles/ без англійської версії.
//    Опубліковані, а також заплановані на найближчі 24 години — помилка (запуск червоний);
//    заплановані пізніше — попередження. Із чинним enLater (until ще не минув) — попередження.

export const EN_FIELDS = ["titleEn", "excerptEn", "bodyMdEn"];
const DAY = 24 * 3600 * 1000;
const filled = v => typeof v === "string" && v.trim().length > 0;

export function missingEnglish(a) {
  const miss = EN_FIELDS.filter(k => !filled(a[k]));
  const cap = a.cover && a.cover.caption;
  if (cap && typeof cap === "object" && filled(cap.uk) && !filled(cap.en)) miss.push("cover.caption.en");
  if (cap && typeof cap === "string" && filled(cap)) miss.push("cover.caption.en");
  return miss;
}

// Чинний виняток: є дослівна цитата Андрія і строк, не пізніший за publishAt + 24 год.
export function enLaterProblem(a) {
  const x = a.enLater;
  if (!x) return "немає винятку enLater";
  if (!filled(x.quote)) return "enLater без quote (прямих слів Андрія Яніцького)";
  const until = Date.parse(x.until || "");
  if (!Number.isFinite(until)) return "enLater без until або з неправильною датою";
  const base = Date.parse(a.publishAt || "") || Date.now();
  if (until - base > DAY) return "enLater.until пізніше ніж через 24 години після publishAt";
  return "";
}

// Для воріт першої публікації: '' — можна, інакше причина відмови.
export function englishGate(a) {
  const miss = missingEnglish(a);
  if (!miss.length) return "";
  const problem = enLaterProblem(a);
  if (!problem) return "";
  return `немає англійської версії (${miss.join(", ")}) — EN додаємо в JSON до публікації; ` +
    `відкласти можна лише з "enLater": {"quote": "<слова Андрія>", "until": "<не пізніше 24 год після publishAt>"} (${problem})`;
}

// Звіт для всіх файлів: [{file, slug, level: 'error'|'warning', message}].
export function englishReport(articles, now = Date.now()) {
  const out = [];
  for (const {file, a} of articles) {
    if (!a || !a.slug) continue;
    const miss = missingEnglish(a);
    if (!miss.length) continue;
    const at = Date.parse(a.publishAt || "");
    const live = !Number.isFinite(at) || at <= now;
    const until = Date.parse(a.enLater?.until || "");
    const deferred = filled(a.enLater?.quote) && Number.isFinite(until) && until > now;
    let level = "error";
    let when = live ? "опубліковано" : `вихід ${a.publishAt}`;
    if (deferred) { level = "warning"; when += `, EN відкладено до ${a.enLater.until}`; }
    else if (!live && at - now > DAY) level = "warning";
    out.push({file, slug: a.slug, level, message: `${a.slug}: немає англійської версії (${miss.join(", ")}); ${when}`});
  }
  return out;
}
