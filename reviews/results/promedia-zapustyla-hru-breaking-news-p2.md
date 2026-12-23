# Перевірка: promedia-zapustyla-hru-breaking-news, прохід 2

Рецензент: claude-independent (independent Claude agent) · 2026-12-22T20:26:56.247Z

**Вердикт:** 🟡 дрібні правки

Правки проходу 1 внесено правильно: діяльність ProMedia пояснено, Джона Кеннеді названо повністю й з посадою, посилання про вибачення веде на текст самого AP, посаду в досьє уточнено. Фактичних помилок і плагіату немає. Лишилася одна правка: у ліді досі не сказано, що організація українська або що вона підтримує медіа в Україні. Вердикт не major_fixes, бо саме пояснення, хто такі ProMedia, вже є; бракує лише країни. Сторінки loc.gov у цьому проході не відкривав.

## Фактчекінг

- ✅ ГО «ПроМедіа» (ProMedia) підтримує незалежні медіа — brands.promedia.report: «українська громадська організація, яка видає сайт ProMedia і підтримує незалежні медіа». about.promedia.report: «Розвиваємо незалежні медіа та відповідальні комунікації в Україні з 2025 року». Опис точний, але без країни, яку називають обидві сторінки. (https://brands.promedia.report/promedia/) → **Додати «в Україні» (див. houseRules).**
- ✅ 1945 року Едвард Кеннеді порушив ембарго військових — AP: «Kennedy had defied military censors to get the story out»; далі в тексті обмеження прямо назване embargo. (https://www.bangordailynews.com/2012/05/04/news/ap-apologizes-for-firing-reporter-over-wwii-scoop/)
- ✅ Першим із журналістів союзників повідомив про капітуляцію Німеччини — AP: «He reported, a full day ahead of the competition, that the Germans had surrendered unconditionally». Уточнення «із журналістів союзників» потрібне: о 14:03 про капітуляцію вже оголосило німецьке радіо, а текст Кеннеді вийшов о 15:37. (https://www.bangordailynews.com/2012/05/04/news/ap-apologizes-for-firing-reporter-over-wwii-scoop/)
- ✅ Агентство його звільнило, а 2012 року вибачилося — AP: «publicly rebuked by the AP, and then quietly fired»; «Sixty-seven years later, the AP’s top executive is apologizing» — президент і CEO Том Керлі. Посилання відкривається (HTTP 200). (https://www.bangordailynews.com/2012/05/04/news/ap-apologizes-for-firing-reporter-over-wwii-scoop/)
- ✅ Досьє: 17 журналістів, вислання з Франції, керівний редактор Santa Barbara News-Press, видавець Monterey Peninsula Herald, смерть 1963 року — Усе є в тексті AP: «one of 17 reporters», «The military expelled Kennedy from France», «managing editor», «publisher», «died in a traffic accident in 1963». (https://www.bangordailynews.com/2012/05/04/news/ap-apologizes-for-firing-reporter-over-wwii-scoop/)
- ✅ Шість рівнів по черзі, їхні назви, 12/30/60/120 деталей, три підказки — MODES, LEVELS і HINTS у game.js збігаються з текстом. (https://breaking.promedia.report/game.js)
- ✅ 14 шпальт 1906–1963 років, перелік газет і тем — Живий covers.js збігається зі збереженим файлом: записи від 18.04.1906 до 22.11.1963, три назви газет і The Sunday Star; згадані теми є. (https://breaking.promedia.report/covers.js)
- ✅ The Evening World писала, що пасажирів «Титаніка» зняли, а корабель тоне і його буксирують — Заголовки видно на обкладинці та знімку екрана: «Liners take off passengers; Titanic is reported sinking», «Disabled ship under tow after hitting big iceberg». Звірено за зображенням, не за сторінкою loc.gov. (https://www.loc.gov/item/sn83030193/1912-04-15/ed-1/)
- ✅ «Титанік» затонув ще вночі — Прохід 1 знайшов на сторінці Royal Museums Greenwich час 02:20 15 квітня 1912 року. У цьому проході перевірено лише, що сторінка відкривається. (https://www.rmg.co.uk/stories/maritime-history/rms-titanic-facts)

## Стиль

- «це і «термінові» новини, і «розбиті»»: Необов’язково: «розбиті» англійською — broken, а breaking означає дію. Читач, який знає англійську, може помітити неточність. → **Назва обігрує два значення слова breaking: «термінові» (про новини) і «ті, що розбиваються».**

## Правила редакції

- Контекст обов’язковий: «Громадська організація «ПроМедіа» (ProMedia), яка підтримує незалежні медіа, запустила» → **Прохід 1 просив сказати, що організація українська; додано лише її діяльність. Досить двох слів: «Громадська організація «ПроМедіа» (ProMedia), яка підтримує незалежні медіа в Україні, запустила…».**
- Географічний контекст заголовків у перекладах: «ProMedia запустила гру Breaking News з історичними шпальтами» → **Нагадування для етапу перекладу, не вада українського тексту: «Ukrainian NGO ProMedia launches Breaking News, a game built on historic front pages». Те саме в SEO-заголовку й метаописі.**

## Подача

- За бажанням додати дату запуску, якщо команда її підтвердить. (У ліді є що і де, але немає коли. Випуску це не блокує.)

## Варіанти заголовка

- ProMedia запустила гру Breaking News з історичними шпальтами
- Складіть першу шпальту: ProMedia запустила гру Breaking News
- Від «Титаніка» до супутника: ProMedia запустила гру з розбитими шпальтами

## Ілюстрації

- [photo] Обкладинку й обидва знімки екрана переглянуто за файлами в /tmp/review/img (PNG, не кінцеві JPG з новини): зміст відповідає підписам, на першому знімку лічильник «0 з 12», на другому золоті шви та історія номера. Погодження редактором саме цих файлів у наданих матеріалах не видно; його має підтвердити відповідальний за випуск. — Обкладинка, після абзацу про рівні, після абзацу про «Титанік»; де взяти: Знімки екрана ProMedia; скан газети — Бібліотека Конгресу США.

