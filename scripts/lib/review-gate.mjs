// Скільки проходів незалежної перевірки потрібно перед публікацією.
// Рішення Андрія Яніцького 14.12.2026: 2 проходи для новин і статей (прохід 1 → виправлення →
// прохід 2 → виправлення → публікація). Вердикт проходу (ready / minor_fixes / major_fixes)
// публікацію не блокує — це підказка для виправлень.
// Новини, перший прохід яких записано до цього рішення, мають старий мінімум — 1 прохід.
export const TWO_PASSES_FROM = Date.parse('2026-12-14T18:30:00Z');

export function reviewsNeeded(recs) {
  const first = recs[0] && Date.parse(recs[0].reviewedAt || '');
  if (first && first < TWO_PASSES_FROM && recs[0].kind !== 'article') return 1;
  return 2;
}
