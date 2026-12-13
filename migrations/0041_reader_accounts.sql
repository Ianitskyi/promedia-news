-- П3 етап 1: акаунти читачів, коментарі, журнал монет.
-- Читачі відокремлені від редакції (таблиця users): жодна посада читача не дає службових прав.
-- Ідентифікатор читача = sub зі спільного акаунта ПроМедіа (Supabase), не email.
-- Ідемпотентно: CREATE ... IF NOT EXISTS.

CREATE TABLE IF NOT EXISTS readers (
  id TEXT PRIMARY KEY,                       -- sub акаунта ПроМедіа (UUID)
  display_name TEXT NOT NULL,
  email TEXT,                                -- лише для сповіщень, не ключ
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_login_at TEXT,
  blocked_at TEXT,
  blocked_by INTEGER REFERENCES users(id),
  block_reason TEXT,
  deleted_at TEXT
);

CREATE TABLE IF NOT EXISTS reader_sessions (
  token_hash TEXT PRIMARY KEY,               -- SHA-256 від cookie, саму cookie не зберігаємо
  reader_id TEXT NOT NULL REFERENCES readers(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  expires_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS reader_sessions_reader_idx ON reader_sessions(reader_id);

CREATE TABLE IF NOT EXISTS reader_login_states (
  state TEXT PRIMARY KEY,                    -- одноразовий state для OAuth
  code_verifier TEXT NOT NULL,               -- PKCE, живе до 10 хвилин
  return_to TEXT NOT NULL DEFAULT '/',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS comments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  article_id INTEGER NOT NULL REFERENCES articles(id) ON DELETE CASCADE,
  reader_id TEXT REFERENCES readers(id) ON DELETE SET NULL,  -- NULL = видалений акаунт
  body TEXT NOT NULL CHECK (length(body) BETWEEN 2 AND 2000),
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'removed')),
  editors_pick INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  moderated_by INTEGER REFERENCES users(id),
  moderated_at TEXT
);
CREATE INDEX IF NOT EXISTS comments_article_status_idx ON comments(article_id, status, created_at);
CREATE INDEX IF NOT EXISTS comments_status_idx ON comments(status, created_at);
CREATE INDEX IF NOT EXISTS comments_reader_idx ON comments(reader_id, created_at);

CREATE TABLE IF NOT EXISTS comment_helpful (
  comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  reader_id TEXT NOT NULL REFERENCES readers(id) ON DELETE CASCADE,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (comment_id, reader_id)
);

CREATE TABLE IF NOT EXISTS comment_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  comment_id INTEGER NOT NULL REFERENCES comments(id) ON DELETE CASCADE,
  reader_id TEXT REFERENCES readers(id) ON DELETE SET NULL,
  reason TEXT NOT NULL CHECK (reason IN ('spam', 'abuse', 'misinformation', 'privacy', 'other')),
  note TEXT CHECK (note IS NULL OR length(note) <= 500),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  resolved_at TEXT,
  resolved_by INTEGER REFERENCES users(id),
  UNIQUE (comment_id, reader_id)
);

-- Журнал монет: кожне нарахування окремим записом; одна дія — один раз.
CREATE TABLE IF NOT EXISTS reader_coins (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  reader_id TEXT NOT NULL REFERENCES readers(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,                        -- comment_approved, comment_helpful, game, ...
  ref TEXT NOT NULL,                         -- на що нараховано: comment:123, helpful:123:<reader>
  amount INTEGER NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  revoked_at TEXT,
  UNIQUE (reader_id, kind, ref)
);
CREATE INDEX IF NOT EXISTS reader_coins_reader_idx ON reader_coins(reader_id, created_at);
