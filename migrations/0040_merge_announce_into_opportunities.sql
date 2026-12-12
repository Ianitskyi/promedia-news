-- «Анонс» об'єднано з «Можливостями» (рішення Андрія Яніцького, 12.12.2026).
-- У тегах кожного матеріалу «Анонс» замінюємо на «Можливості» (без дубля, порядок тегів зберігаємо).
-- Повторний запуск безпечний: змінюються лише рядки, де ще лишився «Анонс».
UPDATE articles SET tags = (
  SELECT json_group_array(v) FROM (
    SELECT CASE WHEN value = 'Анонс' THEN 'Можливості' ELSE value END AS v, MIN(key) AS k
    FROM json_each(articles.tags)
    GROUP BY v
    ORDER BY k
  )
)
WHERE json_valid(tags) AND EXISTS (SELECT 1 FROM json_each(articles.tags) WHERE value = 'Анонс');
