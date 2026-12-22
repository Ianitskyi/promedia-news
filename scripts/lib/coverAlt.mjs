// Опис обкладинки (alt) трьома мовами (рішення Андрія Яніцького, 22.12.2026): cover.alt, cover.altEn, cover.altCrh.
export function altByLang(cover = {}) {
  return Object.fromEntries([['en', cover.altEn], ['crh', cover.altCrh]].filter(([, v]) => v));
}

// Правка вже опублікованої новини без заміни фото: дописує описи до наявних даних обкладинки (base — SQL-вираз).
// Лише коли у файлі є переклад опису, щоб правки старих новин не затирали alt, змінений в адмінці.
export function coverAltSql(cover, base, q) {
  const langs = altByLang(cover);
  if (!Object.keys(langs).length) return '';
  const alt = cover.alt ? `'$.alt', ${q(cover.alt)}, ` : '';
  return `json_set(${base}, ${alt}'$.altByLang', json(${q(JSON.stringify(langs))}))`;
}
