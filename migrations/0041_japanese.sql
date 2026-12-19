-- Японська мова (19.12.2026, рішення Андрія Яніцького): колонки *_ja (за зразком 0038_french.sql).
-- Японською перекладаємо лише новини (переклад ШІ без людської вичитки, src/lib/translateLang.js);
-- колонки проєктів додаємо для однаковості схеми — їх поки ніхто не заповнює.
-- У production колонки додає scripts/ensure-language-columns.mjs (повторний запуск безпечний).
ALTER TABLE articles ADD COLUMN title_ja TEXT;
ALTER TABLE articles ADD COLUMN excerpt_ja TEXT;
ALTER TABLE articles ADD COLUMN body_md_ja TEXT;
ALTER TABLE articles ADD COLUMN ja_translated_at TEXT;
ALTER TABLE projects ADD COLUMN title_ja TEXT;
ALTER TABLE projects ADD COLUMN excerpt_ja TEXT;
ALTER TABLE projects ADD COLUMN body_md_ja TEXT;
ALTER TABLE projects ADD COLUMN work_md_ja TEXT;
ALTER TABLE projects ADD COLUMN results_md_ja TEXT;
ALTER TABLE projects ADD COLUMN partner_ja TEXT;
ALTER TABLE projects ADD COLUMN donor_ja TEXT;
ALTER TABLE projects ADD COLUMN period_label_ja TEXT;
ALTER TABLE projects ADD COLUMN ja_translated_at TEXT;
