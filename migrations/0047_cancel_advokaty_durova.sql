-- Андрій Яніцький, 30.12.2026, 09:32: «Давай не давати, лише одне джерело». Новина ще не виходила (була в розкладі на 30.12.2026, 12:00).
-- Те саме, що «видалити» в адмінці: прихована чернетка йде в кошик, час виходу скасовано. Лише цей slug і лише чернетка. Виконується один раз.
CREATE TABLE IF NOT EXISTS editorial_data_fixes (name TEXT PRIMARY KEY);
CREATE TABLE IF NOT EXISTS scheduled_publications (slug TEXT PRIMARY KEY, publish_at TEXT NOT NULL, done INTEGER NOT NULL DEFAULT 0, published_at_run TEXT);
UPDATE articles SET deleted_at = strftime('%Y-%m-%dT%H:%M:%fZ','now'), updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')
WHERE slug = 'frantsuzki-advokaty-pavla-durova-postrazhdaly-vid-kiberataky' AND status = 'draft' AND deleted_at IS NULL
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = 'cancel_advokaty_durova_2026_12_30');
UPDATE scheduled_publications SET done = 1
WHERE slug = 'frantsuzki-advokaty-pavla-durova-postrazhdaly-vid-kiberataky' AND done = 0
  AND NOT EXISTS (SELECT 1 FROM editorial_data_fixes WHERE name = 'cancel_advokaty_durova_2026_12_30');
INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES ('cancel_advokaty_durova_2026_12_30');
SELECT a.slug, a.status, a.deleted_at, s.publish_at, s.done FROM articles a LEFT JOIN scheduled_publications s ON s.slug = a.slug WHERE a.slug = 'frantsuzki-advokaty-pavla-durova-postrazhdaly-vid-kiberataky';
