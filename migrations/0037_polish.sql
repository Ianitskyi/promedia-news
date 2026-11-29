-- Польська мова (28.11.2026): колонки *_pl для новин і проєктів (за зразком 0034_german.sql).
-- Переклад робить src/lib/translateLang.js (поки вимкнений — вмикають наступні етапи).
-- pl_translated_at — коли зроблено переклад; якщо updated_at пізніше, текст перекладається наново.
-- У production колонки додає scripts/ensure-language-columns.mjs (повторний запуск безпечний).
ALTER TABLE articles ADD COLUMN title_pl TEXT;
ALTER TABLE articles ADD COLUMN excerpt_pl TEXT;
ALTER TABLE articles ADD COLUMN body_md_pl TEXT;
ALTER TABLE articles ADD COLUMN pl_translated_at TEXT;
ALTER TABLE projects ADD COLUMN title_pl TEXT;
ALTER TABLE projects ADD COLUMN excerpt_pl TEXT;
ALTER TABLE projects ADD COLUMN body_md_pl TEXT;
ALTER TABLE projects ADD COLUMN work_md_pl TEXT;
ALTER TABLE projects ADD COLUMN results_md_pl TEXT;
ALTER TABLE projects ADD COLUMN partner_pl TEXT;
ALTER TABLE projects ADD COLUMN donor_pl TEXT;
ALTER TABLE projects ADD COLUMN period_label_pl TEXT;
ALTER TABLE projects ADD COLUMN pl_translated_at TEXT;
