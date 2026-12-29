# Перевірка: u-google-vykraly-kod-dvokh-shi-modelei-gemini, прохід 1

Рецензент: claude-independent (independent Claude agent) · 2026-12-29T21:21:47.353Z

**Вердикт:** 🔴 обов'язкові правки

Подія, дати, назви моделей, цитата й заголовок підтверджені. Формально major_fixes: пояснення про ваги не мало джерела, погодження обкладинки не було в JSON. Решта правок дрібні. Reuters звірено за передруком AOL, бо reuters.com закритий для інструментів; посилання на reuters.com не відкрито.

## Фактчекінг

- ✅ Злам 24–25 грудня, скопійовано код Gemini 4 Hydrogen і Gemini 4 Carbon — Допис Google і форма 8-K Alphabet збігаються (https://blog.google/innovation-and-ai/technology/safety-security/unauthorized-exfiltration-testing-environment/)
- ❔ «Маючи ваги й достатньо обчислювальних потужностей, можна запустити її копію» — У перевірених джерелах цього немає; Reuters пише обережніше (https://www.aol.com/articles/google-says-attacker-stole-code-142131000.html) → **Результат дорогого навчання; зловмисник, імовірно, міг би відтворити частину того, що пропонує Google**
- ⚠️ «швидша Hydrogen» — Google не порівнює її швидкість із Carbon (https://blog.google/innovation-and-ai/technology/ai/google-ai-updates-november-2026/) → **створена для швидкої щоденної роботи**
- ⚠️ Серйозність залежить від скопійованого — слова Герреро-Сааде — Reuters приписує це експертам загалом (https://www.aol.com/articles/google-says-attacker-stole-code-142131000.html) → **кажуть вони**
- ⚠️ «Допоміжний код його не дуже турбує» — Втрачено умову «Assuming…» і посаду (https://www.aol.com/articles/google-says-attacker-stole-code-142131000.html) → **Якщо йдеться про код, який забезпечує роботу моделі, чи суміжні системи…**
- ⚠️ Інший злам у Mistral AI — Reuters не змогло встановити, чи пов'язані події (https://www.aol.com/articles/google-says-attacker-stole-code-142131000.html) → **Додати це застереження**
- ⚠️ «до частини робочих середовищ» — У джерелі обмежена кількість тимчасових середовищ (https://www.bleepingcomputer.com/news/security/mistral-ai-urges-vibe-sandbox-users-to-rotate-creds-after-breach/) → **до обмеженої кількості тимчасових середовищ**

## Стиль

- «коронними коштовностями»: Калька → **найціннішим скарбом**

## Правила редакції

- Погодження зображення: «google-logo-cover.jpg» → **Записати погодження редактора**
- Посилання: «reuters.com» → **Відкрити вручну**

## Подача

- Пояснити, що таке Gemini (Контекст для читача)
- Додати думку Айзека Еванса (Semgrep) (Баланс)

