# Картка «Видатки місцевих бюджетів на медіа» у вітрині «Дані» — 18.12.2026

Агент: Claude (claude.ai, Claude in Chrome).

- Новий проєкт: https://budgets.promedia.report/ — карта, рейтинг, пошук громади й динаміка видатків місцевих бюджетів на медіа (ФКВ 0830) за даними API порталу «Відкритий бюджет». Код і щомісячне оновлення — окремий репозиторій ProMedia-Ukraine/media-budgets (Cloudflare Worker, як atlas/ratings).
- У `hubs-site/build.py` додано картку `budgets` у блок «Медіа» розділу «Дані». Поки лише українською (en/crh картку не показують).
- Обкладинка картки: `hubs-site/data/public/img/budgets.png` — власна графіка (карта за даними 2025 року), 1200×630.
- Сторінки перегенеровано `python3 hubs-site/build.py`.

Статус: pull request, не злито. Злиття в `main` публікує картку на data.promedia.report — лише після погодження представника ПроМедіа й після того, як запрацює budgets.promedia.report.
