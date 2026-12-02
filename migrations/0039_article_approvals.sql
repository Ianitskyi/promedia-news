-- Погодження новин кнопкою на сторінці перегляду (handoff 61, 02.12.2026).
-- Таблицю також створює сам Worker (src/routes/approval.js, CREATE TABLE IF NOT EXISTS).
CREATE TABLE IF NOT EXISTS article_approvals (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  slug TEXT NOT NULL,
  file TEXT NOT NULL,
  commit_sha TEXT NOT NULL,
  decision TEXT NOT NULL,
  fp_exact TEXT NOT NULL,
  fp_loose TEXT NOT NULL,
  snapshot TEXT NOT NULL,
  comment TEXT,
  user_id INTEGER NOT NULL,
  user_name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  signature TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_article_approvals_slug ON article_approvals (slug, id);
