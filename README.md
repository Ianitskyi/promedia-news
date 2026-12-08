# Новини ПроМедіа (news.promedia.report)

Окремий піддомен-медіа екосистеми ProMedia: новини з тегами, зображеннями та
адмінпанеллю для кількох авторів. Побудований як один Cloudflare Worker
(SSR публічних сторінок + JSON API + адмінка) поверх D1 (база даних) та R2
(зберігання зображень) — без сторонніх бекенд-залежностей.

Статті також можна підтягувати на сторінки медіа в каталозі
[communities.promedia.report](https://communities.promedia.report) через
публічний ендпоінт `GET /api/articles?mediaId=<id>` (CORS відкритий).
На головному `promedia.report` у блоці «Новини» автоматично відображаються
три найсвіжіші матеріали, позначені редакцією як важливі.
Підписка на браузерні сповіщення працює через Web Push: читач натискає
дзвіночок, дозволяє повідомлення у браузері, а редактор надсилає коротке
UA/EN-сповіщення з адмінки новин.
Адмінка також може редагувати GitHub-субдомени, наприклад
`research.promedia.report`, через один серверний GitHub-токен. Редактори
входять лише в адмінку новин і не вводять власні GitHub-логіни чи токени.
Якщо підключений серверний `OPENAI_API_KEY`, під час створення або збереження
новини адмінка автоматично заповнює порожні англомовні поля та теги, не
перезаписуючи ручні правки автора.

Опублікований контент доступний як машинозчитуваний архів за адресою
`/api/export/published-news.json`. GitHub Actions щодня зберігає його копію
в `archive/published-news.json`; чернетки, користувачі, паролі та секрети до
цього архіву не потрапляють.

## Редакційна типографіка

В українських текстах використовуємо зовнішні лапки «…», а всередині
цитати — “…”: ГО «ПроМедіа», «Він сказав: “Починаємо”».
У заголовках назву організації пишемо повністю: ГО «ПроМедіа».
У тексті повторні згадки можуть бути короткими — «ПроМедіа».
Назви продуктів ProMedia Report, ProMedia News, ProMedia Events і ProMedia CRM
зберігаємо як окремі назви.
Спільний модуль `src/lib/typography.js` нормалізує парні лапки старих і нових
матеріалів у новинах, проєктах, API для головної сторінки, метаданих
поширення й адмінці. Під час збереження українські поля також нормалізуються.
Переклади, апострофи, програмний код і адреси посилань зберігаються.

## Стек

- Cloudflare Workers (`src/worker.js` — єдина точка входу)
- D1 (SQLite) — таблиці `users`, `articles` (`migrations/0001_init.sql`)
- R2 — зберігання завантажених зображень (бакет `promedia-news-images`)
- Workers Assets — статичні файли (`public/`: css, favicon, адмін-SPA)
- Web Push — таблиці `push_subscriptions`, `push_messages`, service worker
  `public/promedia-push-sw.js` і клієнтський дзвіночок
  `public/js/promedia-push-bell.js`
- Без зовнішніх npm-залежностей у рантаймі: пароль хешується через
  `crypto.subtle` (PBKDF2), сесії — власні HMAC-підписані токени, markdown —
  власний XSS-safe конвертер

## Розгортання (production)

Виконується один раз власником Cloudflare-акаунта.

### 1. Встановити залежності та увійти в Cloudflare

```bash
npm install
npx wrangler login
```

### 2. Створити базу даних D1

```bash
npx wrangler d1 create promedia-news
```

Команда виведе `database_id` — вставте його у `wrangler.toml` замість
плейсхолдера в блоці `[[d1_databases]]`:

```toml
[[d1_databases]]
binding = "DB"
database_name = "promedia-news"
database_id = "ВАШ_РЕАЛЬНИЙ_ID"
```

Застосуйте міграцію до бойової бази:

```bash
npm run db:migrate:remote
```

(це виконає `wrangler d1 execute promedia-news --remote --file=migrations/0001_init.sql`)

### 3. Створити R2-бакет для зображень

```bash
npx wrangler r2 bucket create promedia-news-images
```

За замовчуванням зображення віддаються самим Worker'ом через
`/img-storage/<key>` — додаткових налаштувань не потрібно.

Якщо бажаєте віддавати їх напряму з R2 (кастомний домен для бакета або
`r2.dev`-домен), увімкніть публічний доступ у Cloudflare Dashboard → R2 →
`promedia-news-images` → Settings, і додайте базовий URL як змінну
середовища `IMAGES_PUBLIC_BASE_URL` (Dashboard → Workers → promedia-news →
Settings → Variables), напр. `https://images.promedia.report`.

### 4. Задати секрет підпису сесій

```bash
npx wrangler secret put AUTH_SECRET
```

Введіть довільний випадковий рядок 32+ символів, наприклад згенерований
через:

```bash
openssl rand -base64 32
```

Для Web Push також потрібен приватний VAPID-ключ:

```bash
npx wrangler secret put VAPID_PRIVATE_JWK
```

Публічний VAPID-ключ зберігається в `src/lib/push.js`, приватний ключ
зберігається тільки як секрет Cloudflare Worker.

Щоб увімкнути збереження змін у GitHub-субдомени з цієї самої адмінки,
додайте секрет:

```bash
npx wrangler secret put SUBDOMAINS_GITHUB_TOKEN
```

Це має бути fine-grained GitHub token, обмежений лише потрібними репозиторіями
субдоменів, з правом `Contents: Read and write`. Якщо секрет не заданий,
адмінка зможе показувати файли, але не зможе зберігати зміни.

Щоб увімкнути автопереклад новин англійською та автотеги, додайте серверний
ключ OpenAI:

```bash
npx wrangler secret put OPENAI_API_KEY
```

Ключ зберігається тільки як секрет Cloudflare Worker і не передається в
браузер. За замовчуванням використовується модель `gpt-5-mini`; за потреби
можна задати іншу модель через змінну середовища `OPENAI_MODEL`.

### 5. Підключити кастомний домен

Переконайтесь, що зона `promedia.report` є у вашому Cloudflare-акаунті
(там же, де вже налаштований `submit-community` Worker), потім
розкоментуйте блок у `wrangler.toml`:

```toml
[[routes]]
pattern = "news.promedia.report/*"
zone_name = "promedia.report"
```

Якщо DNS-запис для `news` ще не існує, Cloudflare зазвичай створює його
автоматично при деплої маршруту; якщо ні — додайте вручну проксійований
CNAME/A-запис `news` → будь-яке значення (Cloudflare Workers Route його
перехопить) у Dashboard → DNS.

### 6. Деплой

```bash
npm run deploy
```

### 7. Створити перший акаунт адміністратора (одноразовий бутстрап)

Ендпоінт `/api/setup` активний лише поки таблиця `users` порожня — після
першого успішного виклику він назавжди самоблокується.

```bash
curl -X POST https://news.promedia.report/api/setup \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"ВАШ_НАДІЙНИЙ_ПАРОЛЬ_10+","name":"Ваше ім'\''я"}'
```

Пароль — мінімум 10 символів. Після цього увійдіть на
`https://news.promedia.report/admin`.

Створювати авторів після цього можна вже з самої адмінки
(розділ «Користувачі», доступний лише ролі admin).

## Локальна розробка

```bash
npm install
npm run db:migrate:local
npm run dev
```

`wrangler dev` піднімає локальні емуляції D1/R2 без звернення до бойового
Cloudflare-акаунта. Створіть `.dev.vars` (не комітиться) з рядком:

```
AUTH_SECRET=будь-який-локальний-рядок
```

Бутстрап-адміна локально — той самий запит `POST /api/setup`, але на
`http://localhost:8787`.

## Структура

```
src/
  worker.js        — точка входу, маршрутизація
  routes/
    public.js       — публічні сторінки (SSR) + публічний JSON API
    auth.js         — /api/setup, /api/auth/*, /api/me
    admin.js        — CRUD статей/користувачів, завантаження зображень
  lib/
    auth.js          — хешування паролів, сесійні токени, cookies
    articleAssist.js — автопереклад новин, SEO-опис EN і автотеги
    markdown.js       — markdown → HTML (XSS-safe) та markdown → plain text
    subdomains.js      — серверне редагування GitHub-субдоменів з адмінки
    slug.js          — транслітерація/slug з унікальністю
    render.js         — HTML-шаблони публічних сторінок (SSR, OG-теги)
public/
  admin/            — ванільний JS SPA адмінпанелі
  css/style.css     — стилі (бренд ProMedia)
  promedia-push-sw.js — service worker для Web Push
migrations/             — послідовні SQL-міграції D1
```

## Інтеграція з каталогом спільнот

На сторінці медіа (`communities.promedia.report/media/?id=<id>`) виконується
запит `GET https://news.promedia.report/api/articles?mediaId=<id>` для
показу заголовків пов'язаних новин. Прив'язка медіа до статті робиться в
адмінці при створенні/редагуванні статті (поле пошуку медіа за назвою).

## Інтеграція з головною сторінкою ProMedia

Прапорець «Важлива новина» в редакторі статті записує `is_important` у D1.
Головний сайт завантажує до трьох таких опублікованих матеріалів через
`GET https://news.promedia.report/api/articles?important=1&limit=3`.
Позначені матеріали мають пріоритет, а решта трьох місць заповнюється
чинними картками старого добору. Клієнтська інтеграція знаходиться у
`public/js/promedia-featured-news.js`.

Поле «Оформлення картки» окремо керує виглядом матеріалу на головній
`news.promedia.report`: автоматично за позицією, велика головна новина,
картка з фото або картка без фото. Ручний вибір має пріоритет; вибрана велика
новина піднімається у головну позицію, і одночасно такою може бути лише одна
опублікована стаття.

## Спільна аналітика мережі (GA4)

`public/js/promedia-analytics.js` — єдиний модуль Google Analytics для всіх
сайтів `*.promedia.report`. Сайти підключають його одним рядком замість
власного коду gtag:

```html
<script async src="https://news.promedia.report/js/promedia-analytics.js"></script>
```

Модуль:

- завантажує GA4 (`G-D8TM22QR9R`) лише на `promedia.report` і його піддоменах:
  не на localhost, `*.workers.dev`, превʼю чи `www`. Параметр `?ga_debug=1`
  вмикає DebugView будь-де, `?ga_debug=0` вимикає;
- додає до всіх подій `site_section`, `content_type`, `content_language`, а для
  статей ще `publish_date` і `author` (з мета-тегу `article:author`, якщо він є).
  Тип сторінки можна задати явно: `<meta name="promedia:content-type" content="tool">`;
- один раз показує повідомлення про аналітику з кнопкою «Вимкнути». Вибір
  зберігається в cookie `pm_analytics` на `.promedia.report` і діє на всіх
  піддоменах. Кнопка в спільному футері (`promedia-global-shell.js`)
  дозволяє змінити вибір будь-коли;
- надає `window.ProMediaAnalytics.track(name, params)` для власних подій.
  Персональних даних (email, телефон, імʼя) у параметри не передавайте.

Тести: `tests/promedia-analytics.test.mjs`. Кроки в Cloudflare і в адмінці GA4
описано в `promedia-seo-gateway/docs/analytics-stage1-ops.md`.

## Web Push

Публічні endpoints:

- `GET /api/push/public-key` — публічний VAPID-ключ для браузера
- `POST /api/push/subscribe` — збереження браузерної підписки
- `POST /api/push/unsubscribe` — деактивація підписки
- `GET /api/push/latest?lang=uk|en` — останній текст сповіщення для service worker

Адмінські endpoints:

- `GET /api/admin/push/summary` — кількість підписників і останні відправки
- `POST /api/admin/push/send` — збереження нового повідомлення і відправка
  push-сигналу активним підписникам

Клієнтський скрипт `public/js/promedia-push-bell.js` показує дзвіночок не
одразу: після другої сторінки у поточній сесії або приблизно після 75 секунд
перебування на сайті. Для тесту можна додати `?promedia_push_preview=1` або
`?subscribe=1`. На доменах, де немає root service worker
`/promedia-push-sw.js`, скрипт пропонує перейти на `news.promedia.report` і
оформити підписку там.

## Імпорт новин із promedia.report

Одноразовий імпортер читає публічні UA/EN сторінки старого сайту, об'єднує
окремі мовні записи в одну двомовну статтю та не створює дублікати при
повторному запуску. Спочатку завжди запускайте перевірку без запису:

```bash
npm run import:promedia:dry-run
```

Production-режим `npm run import:promedia` потребує Cloudflare та admin
облікових даних лише через змінні середовища; секрети у файлах не зберігаються.

## Автопостинг у Threads

`src/lib/threads.js`, запускається Cloudflare cron кожні 5 хвилин.

- Постить лише опубліковані новини з обкладинкою, через 2 години після останньої
  правки (тексти ще допрацьовують після виходу). Українською: заголовок, лід,
  обкладинка й посилання на новину.
- Кожна новина — один раз, за запуск — не більше однієї. Архів не постується:
  відлік іде з першого запуску після підключення.
- Якщо обкладинка не JPEG/PNG з нашого сайту, пост виходить із карткою посилання.
- Після трьох невдалих спроб новина пропускається; причину видно на
  `/api/threads-status`.
- Підключення: секрет `THREADS_ACCESS_TOKEN` (довгий токен, дозволи
  `threads_basic`, `threads_content_publish`); ID акаунта береться автоматично. Токен продовжується
  автоматично раз на тиждень. Без секретів модуль нічого не робить.

### Автопостинг у Telegram-канал і Bluesky

`src/lib/socialPost.js`, ті самі правила, що й для Threads: новина з обкладинкою,
через 2 години після останньої правки, кожна один раз, архів не постується.

- **Telegram** (`@promedia_report`): фото-обкладинка, жирний заголовок, лід і посилання.
  Секрет `TELEGRAM_BOT_TOKEN` (бот від @BotFather, доданий адміном каналу з правом
  публікації); `TELEGRAM_CHAT_ID` необов'язковий.
- **Bluesky**: заголовок і лід (до 300 символів) плюс картка посилання з обкладинкою.
  Секрети `BLUESKY_HANDLE` і `BLUESKY_APP_PASSWORD` (пароль застосунку, не основний).
- Стан: `/api/social-status`; `?check=1` ще й перевіряє вхід у мережі.

### Тиха пора для соцмереж

З 20:00 до 08:00 за Києвом автопостинг у Threads, Telegram і Bluesky нічого не публікує
(`src/lib/quietHours.js`). Новини, що вийшли ввечері, ідуть уранці по черзі.
