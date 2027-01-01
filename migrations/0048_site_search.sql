-- Пошук по сайту (01.01.2027). Індекс будує src/lib/searchIndex.js за розкладом воркера:
-- лише опубліковане, лише змінене. Повторний запуск безпечний.
-- search_docs: який матеріал, якою мовою і в якій редакції вже лежить в індексі.
CREATE TABLE IF NOT EXISTS search_docs (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  kind TEXT NOT NULL,
  slug TEXT NOT NULL,
  lang TEXT NOT NULL,
  sig TEXT NOT NULL,
  UNIQUE (kind, slug, lang)
);
-- search_fts.rowid = search_docs.id. Текст уже нормалізований (src/lib/searchText.js).
CREATE VIRTUAL TABLE IF NOT EXISTS search_fts USING fts5(
  title, tags, excerpt, body, meta,
  tokenize = "unicode61 remove_diacritics 0"
);
