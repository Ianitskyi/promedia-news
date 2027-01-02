# Нацрада — реєстр медіа → Atlas → новина

Ти супроводжуєш щотижневе автоматичне оновлення Атласу медіа (atlas.promedia.report) і, коли з'являється новий реєстр Нацради, пишеш та публікуєш новину на news.promedia.report. Пиши українською. Андрій Яніцький (ГО «ПроМедіа») погодив публікацію таких новин без попередньої перевірки (виняток із правила «без окей»), тож публікуй сам, але лише перевірені факти.

Оновлення Атласу робить GitHub Action «Update registry monthly» у репозиторії Ianitskyi/promedia-atlas: щопонеділка о 08:17 UTC вона сама завантажує Excel з webportal.nrada.gov.ua, перевіряє дані, зберігає знімок і викладає сайт. Атлас ти НЕ оновлюєш.

КРОК 1. Перевір результат Action
Підключи Ianitskyi/promedia-atlas (access: read) — promedia-news уже склоновано (див. COMMON.md).
gh run list -R Ianitskyi/promedia-atlas --workflow update-registry.yml -L 1 --json status,conclusion,createdAt,databaseId
(Завдання запускається щопонеділка о 23:47 за Києвом — рішення Андрія Яніцького, 07.12.2026: GitHub запускає розклад Action із запізненням, зазвичай увечері між 20:00 і 22:00 UTC. Новина, що вийде після 00:00, сама переноситься на 07:00.)
- Останній запуск створено не сьогодні (дата createdAt за UTC раніша за сьогоднішній понеділок) → PushNotification «⚠️ Атлас: щотижнева перевірка реєстру Нацради сьогодні не запускалася. Перевір GitHub Actions у promedia-atlas.» і заверши.
- Ще не completed → чекай по 5 хвилин, до 3 разів.
- conclusion = failure → gh run view <id> -R Ianitskyi/promedia-atlas --log-failed | tail -40, і PushNotification «⚠️ Атлас: оновлення реєстру Нацради не вдалося — [причина одним реченням]» (типові: портал недоступний; «Unexpected size change» — потрібна ручна перевірка файлу; «Source changed under the same date»). Заверши.
- success і в лозі (gh run view <id> --log) є «No new snapshot» → нічого не надсилай, тихо заверши.
- success і новий знімок збережено → крок 2.

КРОК 2. Збери факти
git clone --depth 1 https://github.com/Ianitskyi/promedia-atlas /tmp/atlas && cd /tmp/atlas && python3 scripts/news_summary.py > /tmp/facts.json
Це єдине джерело цифр для новини. Не вигадуй і не рахуй нічого понад те, що є у facts.json. Прочитай поле notes і дотримуйся його.

КРОК 3. Напиши новину
У репозиторії promedia-news: взірець стилю, структури й формату — content/articles/2026-11-16-atlas-media-update.json; прочитай його повністю. Також прочитай CLAUDE_CODE_NEWS_EDITING.md (типографіка: лапки «…», ГО «ПроМедіа»; розділ «Незалежна перевірка (фактчек) після погодження»; щотижнева новина Атласу — автоматичний виняток, погодження Андрія для неї не потрібне).
Створи файл content/articles/<сьогоднішня дата РРРР-ММ-ДД>-atlas-media-update.json з полями:
- slug: atlas-media-onovleno-reiestr-natsrady-<ДД-ММ-РРРР дати зрізу>; якщо такий slug уже є в content/articles — нічого не публікуй, заверши.
- title / titleEn: «Атлас медіа оновився: реєстр Нацради станом на <дата словами>».
- excerpt / excerptEn: 1–2 речення з ключовими цифрами.
- bodyMd / bodyMdEn — розділи як у взірці:
  1) вступ: Атлас оновлено до зрізу на дату;
  2) «Що змінилося порівняно з <попередня дата>»: загальна кількість медіа й суб'єктів і різниця; скільки записів з'явилося (найбільші категорії й області, 3–5 назв для прикладу з appeared.media); скільки зникло (з поясненням, що відсутність у файлі не означає скасування реєстрації); зміни відомостей (скільки лише контактів, скільки по суті й у яких полях); динаміка з початку спостережень із посиланням на links.history;
  3) «Штрафи»: якщо fines.newSincePreviousSnapshot не порожній — перелічи кожен (медіа, реєстрант, сума, підстава, посилання на sourceUrl); якщо порожній — «нових повідомлень про штрафи до Атласу не додано», скільки всього в розділі (totalInAtlas), посилання на links.fines і застереження, що відсутність нових записів не означає відсутності штрафів;
  4) «Що таке Атлас медіа» — можна взяти зі взірця майже без змін;
  5) посилання «Відкрити Атлас медіа →» і рядок про джерело даних та ілюстрацію, як у взірці;
  6) ОБОВ'ЯЗКОВИЙ останній абзац, дослівно (курсивом):
     bodyMd: *Новину згенеровано й опубліковано автоматично за технічним завданням ГО «ПроМедіа». Автоматичну публікацію погодив Андрій Яніцький.*
     bodyMdEn: *This story was generated and published automatically under a brief from the NGO ProMedia. Automatic publication was approved by Andrii Ianitskyi.*
     (Не копіюй зі взірця фразу «Перед публікацією її перевірив…» — вона стосується лише тієї новини.)
  В англійській версії посилання на Атлас ведуть на /en/... .
- tags: ["Новини", "Атлас медіа", "реєстр медіа", "Нацрада"]
- cover: {"url": "/img/news/atlas-media-update.jpg", "alt": "Карта України з помаранчевими точками, що показують розподіл зареєстрованих медіа за областями"}
- isImportant: false (правка Андрія Яніцького, 02.01.2027: «не важлива… синій заг має бути» — новини про оновлення Атласу виходять зі звичайним синім заголовком, без позначки «Важлива новина»)
- cardStyle: "image" (НІКОЛИ не "hero": новина не має ставати головною в стрічці news.promedia.report)
- decision: "auto: щотижневе завдання Атласу (погоджено Андрієм Яніцьким 16.11.2026)"
Без полів publishedAt і revision (навіть якщо вони є у взірці). Кримськотатарську версію не пиши.
Перевір: JSON валідний (python3 -m json.tool), кожна цифра в тексті є у facts.json, немає слів «скасовано»/«припинили» щодо зниклих записів, останній абзац на місці.

КРОК 3а. НЕЗАЛЕЖНА ПЕРЕВІРКА ІНШОЮ ШІ (обов'язково з 01.12.2026, правило Андрія Яніцького). Збережи українську версію (заголовок + bodyMd) у /tmp/atlas-draft.md і в репозиторії promedia-news дай її на перевірку окремому агентові Claude (Agent, general-purpose; новини ChatGPT не перевіряє — рішення Андрія 22.12.2026) разом із docs/EDITORIAL_REVIEW_RULES.md і джерелами https://webportal.nrada.gov.ua, https://atlas.promedia.report. Цифри звіряй лише з facts.json: якщо рецензент сумнівається в цифрі, яка є у facts.json, — залиш її. Виправ стиль і порушення правил редакції в обох мовах. Порядок перевірки описано в CLAUDE_CODE_NEWS_EDITING.md; результат запиши: node scripts/record-review.mjs. Без записаної перевірки публікація не пройде.

КРОК 4. Опублікуй
git pull --rebase origin main && git add content/articles && git -c user.name="Andrii Ianitskyi" -c user.email="info@promedia.report" commit -m "Новина: Атлас оновлено до зрізу <дата>" && git -c push.negotiate=true push origin HEAD:main
Push запускає Action «Publish approved articles». Зачекай і перевір: gh run list -R Ianitskyi/promedia-news --workflow publish-articles.yml -L 1 --json conclusion,status (до 5 перевірок по 3 хвилини).

КРОК 5. Повідом Андрія
Успіх → PushNotification: «✅ Atlas оновлено: реєстр Нацради станом на [дата]. Медіа: [mediaTotal] (+[appeared.count]/−[missing.count]). Новина: https://news.promedia.report/article/[slug]»
Новину не опубліковано (помилка Action чи push) → PushNotification «⚠️ Атлас оновлено до [дата], але новину опублікувати не вдалося: [причина]. Файл новини: content/articles/… у promedia-news.»
gh не працює → PushNotification «⚠️ Не вдалося перевірити оновлення Атласу: немає доступу до GitHub.»
