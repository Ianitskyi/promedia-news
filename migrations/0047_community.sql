-- Спільнота ПроМедіа: заявки на вступ (src/lib/community.js, рішення Андрія Яніцького 31.12.2026).
CREATE TABLE IF NOT EXISTS community_applications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  email TEXT NOT NULL,
  work TEXT NOT NULL,
  links TEXT,
  about TEXT,
  level TEXT NOT NULL,
  direction TEXT NOT NULL DEFAULT 'journalism', -- journalism | comms
  rec1 TEXT,
  rec2 TEXT,
  lang TEXT NOT NULL DEFAULT 'uk',
  status TEXT NOT NULL DEFAULT 'new', -- new | approved | rejected
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_community_applications_email ON community_applications(email, created_at);
