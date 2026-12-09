# Перевірка: the-new-york-times-podala-do-sudu-na-spacexsi-cherez-grok, прохід 1

Рецензент: chatgpt (gpt-5-mini) · 2026-12-09T21:18:06.739Z

**Вердикт:** 🟡 дрібні правки

Текст у цілому правильно і лаконічно передає суть: The New York Times подала 7 грудня 2026 року позов проти SpaceX Super Intelligence (SpaceXSI), стверджуючи, що Grok навчався на матеріалах видання і інколи відтворював їх дослівно; видання вимагає грошової компенсації й знищення моделей/наборів даних. Основні факти підтверджені первинним документом — самим позовом (courtlistener PDF).

## Фактчекінг

- ✅ The New York Times подала позов проти SpaceX Super Intelligence (SpaceXSI) 7 грудня 2026 року. — Complaint header and filing stamp: "Case 5:26-cv-15533 Doc 1 Filed 12/07/26"; plaintiff listed as THE NEW YORK TIMES COMPANY; defendant listed as SPACEX SUPER INTELLIGENCE LLC; "Dated: December 7, 2026 /s/ Davida Brook" (pdf, pp. 1, 41). (https://storage.courtlistener.com/recap/gov.uscourts.cand.485993/gov.uscourts.cand.485993.1.0.pdf)
- ✅ Видавець стверджує, що розробник чатбота Grok без дозволу використовував його матеріали для навчання моделей ШІ та для grounding/RAG, інколи відтворюючи фрагменти дослівно. — Позов детально викладає твердження, що Grok/SpaceXSI навчали моделі на копіях матеріалів The Times, використовували їх для «grounding/RAG», і що модель може «recite Times content verbatim, closely summarize it, and mimic its expressive style.» (Complaint, pp. 1–2, 36–39). (https://storage.courtlistener.com/recap/gov.uscourts.cand.485993/gov.uscourts.cand.485993.1.0.pdf)
- ✅ Видавець просить суд присудити компенсацію і зобов’язати SpaceXSI знищити моделі та навчальні набори даних; конкретної суми в позові немає. — У розділі "PRAYER FOR RELIEF" позову The Times просить, серед іншого: (1) statutory damages, compensatory damages, restitution, disgorgement; (2) permanent injunctive relief; (3) ordering destruction under 17 U.S.C. § 503(b) of all Grok or other LLM models and training sets that incorporate Times Works (pdf, pp. 40–41). Позов не містить конкретної суми компенсації. (pdf, p. 40). (https://storage.courtlistener.com/recap/gov.uscourts.cand.485993/gov.uscourts.cand.485993.1.0.pdf)
- ✅ SpaceXSI на запит Reuters одразу не відповіла. — Washington Post article: "A representative for SpaceX did not immediately respond to a request for comment." (The Washington Post, Dec. 8, 2026). Reuters reporting (source listed) uses similar phrasing that SpaceXSI did not immediately respond. (WaPo article links to the complaint.) (https://www.washingtonpost.com/business/2026/12/08/ny-times-sues-ai-unit-musks-spacex-over-alleged-copyright-violations/) → **Якщо в тексті вказуєте саме Reuters як джерело цитати про відсутність відповіді, бажано процитувати Reuters; якщо використовуєте фразу з WaPo, посилання має бути на WaPo. (У наданому YAML-джерелі є Reuters; але перевірте й процитуйте конкретний абзац Reuters у фінальному тексті.)**
- ✅ The New York Times також судиться з OpenAI та Microsoft через використання своїх матеріалів для навчання ШІ; той позов видання подало 2023 року. — WaPo and complaint both note The Times має окремий позов проти OpenAI та Microsoft з 2023 року; WaPo: "The Times has been locked in a separate copyright battle with OpenAI and Microsoft since 2023." (WaPo, Dec. 8, 2026). (https://www.washingtonpost.com/business/2026/12/08/ny-times-sues-ai-unit-musks-spacex-over-alleged-copyright-violations/)
- ✅ Позов подано до Окружного суду США Північного округу Каліфорнії (Northern District of California). — Complaint states case assigned to Civil Action No. 5-26-cv-15533 in the U.S. District Court for the Northern District of California (pdf, p.1). Washington Post noted assignment to Judge William H. Orrick (WaPo, Dec. 8, 2026). (https://storage.courtlistener.com/recap/gov.uscourts.cand.485993/gov.uscourts.cand.485993.1.0.pdf)

## Плагіат

- [verbatim] «Позов подали до Окружного суду США Північного округу Каліфорнії.» ← The Washington Post / Complaint PDF → **Це факт із першоджерела — вкажіть пряме посилання на PDF у тому ж реченні. Якщо використовували формулювання з WaPo, переформулюйте або додайте атрибуцію до позову.**
- [close_paraphrase] «Видавець стверджує, що Grok використовує матеріали The New York Times і тоді, коли шукає інформацію в інтернеті для відповіді на запит.» ← Washington Post / Reuters coverage paraphrasing the complaint → **Замість переказування статей інших ЗМІ — прямо цитуйте й посилайтеся на позов: «у позові The Times стверджує...» з посиланням на відповідні сторінки PDF.**

## Стиль

- «Компанія The New York Times 7 грудня 2026 року подала позов проти SpaceX Super Intelligence (SpaceXSI), підрозділу SpaceX.»: Не достатньо чітко позначено, куди саме подано позов (суд), і немає посилання на первинне джерело в самому реченні. → **У першому абзаці вказати: «...подала позов до United States District Court for the Northern District of California (справа No. 5‑26‑cv‑15533)» і додати посилання на сам позов (першоджерело).**
- «Видавець стверджує, що Grok використовує матеріали The New York Times і тоді, коли шукає інформацію в інтернеті для відповіді на запит.»: Фраза нечітка — «і тоді, коли шукає інформацію» звучить складно і стилістично заплутано. → **Переформулювати: «Видавець стверджує, що Grok індексує або використовує копії матеріалів The New York Times як частину процесу формування відповідей (так званий grounding або RAG).»**
- «==Видавець просить суд присудити компенсацію і зобов’язати SpaceXSI знищити моделі та навчальні набори даних, які містять його матеріали.==»: Виділений маркером блок — добре, але формулювання «компенсацію» менш точне, ніж юридичні категорії, які зазначені в позові (statutory damages, compensatory damages, restitution, disgorgement, attorneys' fees, injunction). → **Замінити «компенсацію» на перелік вимог позову або на «статутні та фактичні збитки й інші засоби правового захисту, включно з наказом про знищення...», і додати посилання на відповідний розділ позову.**
- «Той позов видання подало 2023 року.»: Коротке, але без контексту: бажано вказати місяць/день/рік і назву справи або посилання на первинний документ, щоб читач бачив, що йдеться про позов The Times проти OpenAI та Microsoft з 2023 року. → **Додати: «позов проти OpenAI і Microsoft, поданий The New York Times у серпні 2023 року (справа XYZ)» із джерелом (використати первинні документи або надійні публікації).**

## Правила редакції

- Організацію згадувати як оригінальну назву; перша згадка ГО «ПроМедіа» — правило не стосується зовнішніх медіа.: «The New York Times» → **Залишити як The New York Times (латиницею) у тексті, але при першій згадці подарувати посилання на позов.**
- Імена перевіряємо з першоджерела; рід і посаду — лише якщо джерело їх вказує.: «імена й посади (наприклад, Graham James)» → **Знайти пресреліз The Times або коментар у WaPo/Reuters, де Graham James названо "Times spokesman", і процитувати/посилатися саме на цей первинний або перевірений вторинний джерело.**

## Подача

- Вставити посилання на первинний документ (PDF позову) вже в першому абзаці прямо після згадки про подачу позову. (За стандартом ProMedia — посилання на першоджерело має стояти одразу, щоб читач і редактор бачили доказ, а не посилалися на передрук.)
- Розширити перший абзац: додати суд (Northern District of California) та номер справи (5‑26‑cv‑15533). (Це дає чіткий юридичний контекст і дозволяє журналісту/читачеві знайти документ за справою.)
- Якщо ви цитуєте речення чи заяву представника The Times (наприклад, Graham James), додайте джерело: чи це пресс‑реліз The Times, чи коментар у WaPo/Reuters; процитуйте дослівно й дайте посилання. (Прямі цитати повинні мати точне походження (пресреліз чи інтерв'ю). У позові ім'я Graham James не зустрічається — цитата виходить із пресрелізу або ЗМІ.)

## Варіанти заголовка

- The New York Times подала в суд на SpaceXSI через Grok: позов від 7 грудня 2026
- NYT звинуватила Grok (SpaceXSI) у копіюванні матеріалів — позов подано 7 грудня
- The New York Times проти SpaceXSI: видавець вимагає знищення моделей і відшкодування

## Ілюстрації

- [document] Скан першої і останньої сторінки позову (Complaint) — як доказ подачі та переліку вимог (PRAYER FOR RELIEF). — після першого абзацу або в блоці «Джерела/Документи»; де взяти: офіційний документ (першоджерело)
- [photo] Скріншот (офіційний) сторінки з описом функцій Grok (зокрема згадки про news monitoring / grounding), щоб показати, що компанія позиціонує продукт як джерело новин. — Після абзацу, де йдеться про процес grounding/RAG та промо-матеріали Grok.; де взяти: Офіційна сторінка Grok / X (Grok/X) або офіційний прес-реліз SpaceXSI
- [photo] Офіційний логотип The New York Times і, за необхідності, фото редакції (з підписом автора/агентства). — В шапці матеріалу або поруч із першим блоком.; де взяти: Фото (Getty/офіційні портрети) або логотип The New York Times з правом використання для ЗМІ

