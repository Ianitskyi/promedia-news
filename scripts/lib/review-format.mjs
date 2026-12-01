// Людський звіт перевірки (reviews/results/*.md) і перевірка формату результату.
const VERDICT = { ready: "✅ готово", minor_fixes: "🟡 дрібні правки", major_fixes: "🔴 обов'язкові правки" };
const FACT = { confirmed: "✅", doubtful: "⚠️", wrong: "❌", unverifiable: "❔" };

export const REQUIRED_KEYS = ["verdict", "summary", "factCheck", "plagiarism", "style", "houseRules",
  "presentation", "headlineOptions", "illustration"];

export function validateResult(r) {
  if (!r || typeof r !== "object") return "result is not an object";
  for (const k of REQUIRED_KEYS) if (!(k in r)) return `missing ${k}`;
  if (!["ready", "minor_fixes", "major_fixes"].includes(r.verdict)) return "bad verdict";
  return "";
}

export function renderReviewMd(rec) {
  const r = rec.result;
  const lines = [`# Перевірка: ${rec.slug}, прохід ${rec.pass}`, "",
    `Рецензент: ${rec.reviewer}${rec.model ? ` (${rec.model})` : ""} · ${rec.reviewedAt || ""}`, "",
    `**Вердикт:** ${VERDICT[r.verdict] || r.verdict}`, "", r.summary, ""];
  const sect = (title, items, fn) => { if (items?.length) lines.push(`## ${title}`, "", ...items.map(fn), ""); };
  sect("Фактчекінг", r.factCheck, f => `- ${FACT[f.status] || ""} ${f.claim} — ${f.evidence}${f.sourceUrl ? ` (${f.sourceUrl})` : ""}${f.fix ? ` → **${f.fix}**` : ""}`);
  sect("Плагіат", r.plagiarism, p => `- [${p.kind}] «${p.fragment}» ← ${p.likelySource} → **${p.fix}**`);
  sect("Стиль", r.style, s => `- «${s.fragment}»: ${s.problem} → **${s.fix}**`);
  sect("Правила редакції", r.houseRules, h => `- ${h.rule}: «${h.fragment}» → **${h.fix}**`);
  sect("Подача", r.presentation, p => `- ${p.suggestion} (${p.why})`);
  sect("Варіанти заголовка", r.headlineOptions, h => `- ${h}`);
  sect("Ілюстрації", r.illustration, i => `- [${i.type}] ${i.what} — ${i.whereInText}${i.sourceHint ? `; де взяти: ${i.sourceHint}` : ""}`);
  return lines.join("\n") + "\n";
}
