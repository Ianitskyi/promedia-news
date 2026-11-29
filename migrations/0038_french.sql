-- Французька мова (29.11.2026): колонки *_fr для новин і проєктів (за зразком 0037_polish.sql).
-- Переклад робить src/lib/translateLang.js (на етапі 1 вимкнений — вмикають наступні етапи).
-- fr_translated_at — коли зроблено переклад; якщо updated_at пізніше, текст перекладається наново.
-- У production колонки додає scripts/ensure-language-columns.mjs (повторний запуск безпечний).
ALTER TABLE articles ADD COLUMN title_fr TEXT;
ALTER TABLE articles ADD COLUMN excerpt_fr TEXT;
ALTER TABLE articles ADD COLUMN body_md_fr TEXT;
ALTER TABLE articles ADD COLUMN fr_translated_at TEXT;
ALTER TABLE projects ADD COLUMN title_fr TEXT;
ALTER TABLE projects ADD COLUMN excerpt_fr TEXT;
ALTER TABLE projects ADD COLUMN body_md_fr TEXT;
ALTER TABLE projects ADD COLUMN work_md_fr TEXT;
ALTER TABLE projects ADD COLUMN results_md_fr TEXT;
ALTER TABLE projects ADD COLUMN partner_fr TEXT;
ALTER TABLE projects ADD COLUMN donor_fr TEXT;
ALTER TABLE projects ADD COLUMN period_label_fr TEXT;
ALTER TABLE projects ADD COLUMN fr_translated_at TEXT;
