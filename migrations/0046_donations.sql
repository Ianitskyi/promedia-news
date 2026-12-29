-- Пожертви через WayForPay (src/lib/donations.js, рішення Андрія Яніцького 29.12.2026).
-- Зберігаємо лише пошту, суму, мову й дати. Номер картки, токен картки й інші платіжні дані не зберігаємо.
CREATE TABLE IF NOT EXISTS donations (
  order_ref TEXT PRIMARY KEY,
  email TEXT,
  amount INTEGER NOT NULL,
  monthly INTEGER NOT NULL DEFAULT 0,
  sub_id TEXT,
  status TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE TABLE IF NOT EXISTS donation_subs (
  id TEXT PRIMARY KEY,             -- orderReference першого платежу
  email TEXT NOT NULL,
  amount INTEGER NOT NULL,
  lang TEXT NOT NULL DEFAULT 'uk',
  status TEXT NOT NULL DEFAULT 'active', -- active | lapsed | ended
  token TEXT NOT NULL,             -- для посилань у листах (відписка, відгук)
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  last_paid_at TEXT,
  next_charge TEXT,                -- YYYY-MM-DD, очікувана дата наступного списання
  reminded_for TEXT,               -- для якої дати вже надіслали нагадування
  lapsed_at TEXT,
  winback_stage INTEGER NOT NULL DEFAULT 0,
  winback_at TEXT,
  feedback_reason TEXT,
  emails_off INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_donation_subs_email ON donation_subs(email);
CREATE INDEX IF NOT EXISTS idx_donation_subs_status ON donation_subs(status, next_charge);
CREATE TABLE IF NOT EXISTS donation_feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  sub_id TEXT NOT NULL,
  reason TEXT,
  comment TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);
