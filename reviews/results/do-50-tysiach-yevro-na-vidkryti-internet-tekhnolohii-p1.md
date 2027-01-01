# Перевірка: do-50-tysiach-yevro-na-vidkryti-internet-tekhnolohii, прохід 1

Рецензент: claude-independent (independent Claude agent) · 2027-01-01T08:04:23.184Z

**Вердикт:** 🔴 обов'язкові правки

Звірено 27 речень (заголовок, лід, текст, пояснення терміна, підпис) із 10 сторінками nlnet.nl та сторінкою FOSDEM; цитат у тексті немає. Фактичних помилок не знайдено: дедлайн за Києвом, суми, 60%, 65 євро, 10–14 тижнів і 1997 рік підтверджено. Одне речення сильніше за джерело (що «не оплачують»), одна атрибуція й місце в підписі неточні. Обов'язково додати дві умови щодо ШІ: заборона діє і на саму роботу за грантом, а допоміжне використання треба розкрити. Самі правки тексту дрібні (рівень minor_fixes); major_fixes стоїть лише тому, що правила редакції вимагають його без підтвердженого погодження конкретної обкладинки, а такого погодження у наданих файлах немає.

## Фактчекінг

- ✅ Подати їх треба до 13:00 за Києвом 3 січня — «Deadline for submission: January 3rd 2027, 12.00 (noon) CET». CET = UTC+1, Київ узимку UTC+2, отже 13:00. Поле deadline теж правильне. (https://nlnet.nl/news/2026/20261103-call.html)
- ✅ гранти від 5 до 50 тисяч євро — «Between € 5 000 and € 50 000 for a first grant». Це межі першого гранту: «Follow-up projects with proven potential can request larger grants» (FAQ). (https://nlnet.nl/propose/) → **За бажанням: «перші гранти від 5 до 50 тисяч євро».**
- ✅ Гроші дає Європейська комісія. Відкрито два конкурси — Restack: «financial support from the European Commission's DG Communications Networks, Content and Technology». На сайті: «Currently open for proposals: Restack, CodeSupply». Сторінка набору згадує ще менші тематичні фонди та open call. (https://nlnet.nl/restack/)
- ✅ До 2030 року на нього виділено 7 мільйонів євро — «Between now and 2030 we will award 7 million euro in small to medium-size R&D grants». Сума на всю програму, не на цей набір. (https://nlnet.nl/restack/) → **За бажанням точніше: «До 2030 року фонд роздасть за цією програмою 7 мільйонів євро».**
- ✅ На відкриті конкурси тут є 400 тисяч євро — «Part of the budget of CodeSupply (400 000 € to be precise) is reserved for open calls». (https://nlnet.nl/codesupply/)
- ✅ CodeSupply стосується безпеки програм: звідки взялися їхні складники і чи можна їм довіряти — «software metadata, including origin and licensing information, security vulnerabilities, and quality metrics». Спрощення прийнятне. (https://nlnet.nl/codesupply/)
- ✅ Подаватися можуть окремі люди, громадські організації, навчальні заклади й компанії — «Any person or entity can apply… as an individual, association, a research institute, a school, a private business». (https://nlnet.nl/funding/faq/)
- ✅ Зазвичай щонайменше 60% гранту мають отримати учасники з країн, які допущено до «Горизонту Європа» — «people on the team… from Horizon Europe-eligible countries, who receive at least 60% of the funds»; виняток — проєкт «of exceptional quality» й автор з «unique technical expertise». «Зазвичай» доречне. (https://nlnet.nl/restack/eligibility/)
- ✅ Україна є в цьому списку — У переліку країн: «Uganda, Ukraine, United Kingdom». (https://nlnet.nl/OIS/european-dimension/)
- ✅ Наперед грошей не дають; не більш як 65 євро на годину — «The grant is not disbursed up front»; «The absolute maximum rate we can allow for is 65 euro/hour»; «development time and effort is the preferred cost». (https://nlnet.nl/funding/faq/)
- ⚠️ Хостинг, звичайні ноутбуки й рекламу не оплачують — СИЛЬНІШЕ ЗА ДЖЕРЕЛО. «In general, operating, hosting, and compute costs are not eligible, neither is basic general equipment like regular laptops». Restack водночас допускає «out-of-pocket costs for infrastructure essential to achieving the above». Категорична відповідь «No» — лише про платну рекламу. (https://nlnet.nl/funding/faq/) → **«Хостинг і звичайні ноутбуки зазвичай не оплачують, рекламу — ніколи.»**
- ✅ ШІ використовувати не можна ні для ідей, ні для скорочення тексту, ні для перекладу: через це заявку можуть відхилити — «It is not allowed to use generative AI during the writing of proposals, nor when providing answers during the interactive evaluation… This includes LLM generation of ideas, as well as restructuring, shortening and translation»; «Failure to comply may result in rejection of the proposal». Форма propose/ має варіант «Yes, I have used generative AI» і поле для запитів, але це розкриття, а не дозвіл: там же «Proposals and projects should be made by humans, not AI». (https://nlnet.nl/foundation/policies/generativeAI/2.0/)
- ⚠️ (пропуск) Про заборону ШІ сказано лише щодо заявки — Політика діє і на роботу за грантом: «It is not allowed to use generative AI for producing artefacts of any kind, including code, design, and documentation». Дозволено лише «read-only» — наприклад, перевірити код на вразливості. Без цього розробник може хибно вирішити, що код писати зі ШІ можна. (https://nlnet.nl/foundation/policies/generativeAI/2.0/) → **Додати: «Заборона діє й після перемоги: код, дизайн і документацію за гроші гранту теж мають створювати люди. Перевіряти готовий код за допомогою ШІ можна, але про це треба повідомити».**
- ✅ Виняток — люди з порушеннями зору чи рухів, яким він потрібен як допоміжна технологія — Виняток є, але неповний: «it must always be made transparent»; форма: «keep your prompts/interactions and submit your logs below». Порушення зору й рухів названо як приклади («e.g.»). (https://nlnet.nl/foundation/policies/generativeAI/2.0/) → **Додати: «Вони мають указати це в заявці й додати свої запити до ШІ та його відповіді».**
- ✅ Фонд просить писати своїми словами й не зважати на помилки; заявку заповнюють англійською — «Please answer in plain text and in English, in your own words. We don't care about spelling or grammar, only about your ideas». (https://nlnet.nl/propose/)
- ✅ Перші результати зазвичай повідомляють за 10–14 тижнів після завершення прийому — «Results from the first round are generally communicated after ten to fourteen weeks», відлік «from the date of the deadline». Це лише перший етап: «The review process takes between three and six months». (https://nlnet.nl/funding/faq/) → **Бажано: «Результати першого етапу зазвичай повідомляють за 10–14 тижнів після завершення прийому, а весь відбір триває від трьох до шести місяців».**
- ✅ NLnet підтримує відкритий інтернет з 1997 року — «NLnet has been financially supporting the open internet since 1997». (https://nlnet.nl/)
- ⚠️ Organic Maps… за словами розробників, не стежать за користувачем — Факти є: «funded through the NGI0 Entrust Fund», «no tracking, no personal data collection». Але сторінка NLnet не каже, що це слова розробників: помилка атрибуції. (https://nlnet.nl/project/OrganicMaps/) → **«як сказано в описі на сайті фонду, не стежать за користувачем»**
- ❔ Підпис: FOSDEM 2025 року в Брюсселі — «Hex sticker booth at FOSDEM25» — рік підтверджено. Брюссель на сторінці названо лише щодо FOSDEM 2026. (https://nlnet.nl/events/20260131/FOSDEM26/) → **Прибрати «в Брюсселі» або додати джерело про місце FOSDEM 2025.**

## Стиль

- «Штучний інтелект [використовувати не можна] ні для ідей, ні для скорочення тексту, ні для перекладу: через це заявку можуть відхилити.»: «Через це» не має чіткого відповідника. → **«…ні для перекладу: за порушення заявку можуть відхилити.»**

## Правила редакції

- Заборона непогоджених ілюстрацій; візуальна перевірка: «рішення Андрія Яніцького, 25.12.2026» → **Загальне рішення про фото з сайтів організацій не є погодженням саме цього знімка. Показати редакторові hex-sticker-booth_small.jpg з підписом і зафіксувати погодження. Файл відкрито: видно коробки з шестикутними наклейками, руки відвідувачів і картки NLnet; темі, альт-тексту й підпису відповідає. Кадр вертикальний (1000×1333), перевірити обрізання на картці.**
- Самоперевірка: доказ не підтверджує атрибуцію: ««за словами розробників, не стежать за користувачем»» → **Сторінка NLnet не приписує опис розробникам. Виправити текст і доказ у selfCheck.**

## Подача

- Додати до опису Restack: проєкти про генеративний ШІ не підтримують, якщо ними не користується понад мільйон людей і вони не стосуються теми прямо. («AI-related projects are not within scope — unless… (> 1 million active human users) and directly relevant to the stack». Вбереже частину заявників від марної роботи за два дні до дедлайну.)
- Згадати, що перед поданням треба підтвердити електронну пошту. («you will need to validate your email address before you can submit»: важливо в останні години.)

## Варіанти заголовка

- До 50 тисяч євро на відкриті інтернет-технології: дедлайн 3 січня
- NLnet дає до 50 тисяч євро на проєкти для відкритого інтернету: заявки до 3 січня
- Гранти до 50 тисяч євро для розробників відкритого інтернету: дедлайн 3 січня

