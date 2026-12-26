import json, os, sys
OUT = sys.argv[1]
ART = ("ПроМедіа: Чому бути журналістом у Мексиці небезпечно", "https://news.promedia.report/article/chomu-nainebezpechnisha-dlia-zhurnalistiv-kraina-svitu-ne-voiuie")
def P(slug, uk, en, sort_uk, sort_en, country, role_uk, role_en, sum_uk, sum_en, bio, facts, src, ev_url, ev_quote, memorial=True, life="† 2026", aliases=None, kind="journalist"):
    d = {"slug": slug, "group": "intl", "country": country, "kind": kind}
    if memorial: d["memorial"] = True
    if life: d["life"] = life
    d["name"] = {"uk": uk, "en": en}
    if aliases: d["aliases"] = aliases
    d["sort"] = {"uk": sort_uk, "en": sort_en}
    d["role"] = {"uk": role_uk, "en": role_en}
    d["summary"] = {"uk": sum_uk, "en": sum_en}
    d["bio"] = {"uk": bio}
    d["facts"] = facts
    d["photo"] = {"wiki": [], "check": [en]}
    d["sources"] = [{"title": t, "url": u} for t, u in src] + [{"title": ART[0], "url": ART[1]}]
    d["nameEvidence"] = {"url": ev_url, "quote": ev_quote}
    d["updated"] = "2026-12-26"
    json.dump(d, open(os.path.join(OUT, slug + ".json"), "w"), ensure_ascii=False, indent=1); open(os.path.join(OUT, slug + ".json"), "a").write("\n")

P("javier-valdez-cardenas", "Хав'єр Вальдес", "Javier Valdez", "Вальдес Хав'єр", "Valdez Javier", "Мексика",
  "співзасновник тижневика Ríodoce, кореспондент La Jornada (Кульякан)", "Co-founder of Ríodoce weekly, La Jornada correspondent (Culiacán)",
  "Мексиканський журналіст-розслідувач із Кульякана, якого вбили 15 травня 2017 року.", "Mexican investigative journalist from Culiacán, killed on 15 May 2017.",
  "Хав'єр Вальдес Карденас — мексиканський журналіст із міста Кульякан (штат Сіналоа). 2003 року він співзаснував тижневик Ríodoce і роками писав про наркоторгівлю та Сіналоанський картель; був кореспондентом столичної газети La Jornada. Лауреат Міжнародної премії свободи преси Комітету захисту журналістів (CPJ).\n\n15 травня 2017 року його застрелили неподалік від редакції Ríodoce. За два місяці до того, після вбивства колеги Мірослави Бріч, він написав: «Нехай уб'ють нас усіх, якщо це смертний вирок за репортажі з цього пекла. Ні мовчанню». Виконавців убивства засудили в Мексиці; ймовірного замовника, за версією федеральної прокуратури, — Дамасо Лопеса Серрано — в Мексиці так і не судили.",
  [["Загинув", "15 травня 2017, Кульякан"], ["Редакція", "Ríodoce, La Jornada"]],
  [("CPJ: Memory of Mexico's investigative reporter Javier Valdez will live on through his work", "https://cpj.org/?p=28809")],
  "https://cpj.org/?p=28809", "Two months have passed since Javier Valdez Cárdenas, the Mexican investigative reporter and recipient of CPJ’s International Press Freedom Award, was murdered.",
  life="† 2017", aliases=["Хав'єр Вальдес Карденас", "Javier Valdez Cárdenas"])

P("miroslava-breach", "Мірослава Бріч", "Miroslava Breach", "Бріч Мірослава", "Breach Miroslava", "Мексика",
  "кореспондентка La Jornada в штаті Чіуауа", "La Jornada correspondent in Chihuahua",
  "Мексиканська журналістка, яку застрелили біля дому в місті Чіуауа 23 березня 2017 року.", "Mexican journalist shot dead outside her home in Chihuahua City on 23 March 2017.",
  "Мірослава Бріч Вельдусеа — мексиканська журналістка, з 1997 року кореспондентка газети La Jornada в штаті Чіуауа, також працювала з газетою Norte de Juárez. Писала про права людини, Сьєрра-Тараумару, наркоторгівлю й зв'язки місцевих політиків із кримінальним угрупованням Салазарів.\n\n23 березня 2017 року її застрелили біля власного дому в місті Чіуауа. 2021 року колишнього мера її рідного містечка Чініпас Уго Амеда Шульца засудили до восьми років як співучасника вбивства. Вбивство Бріч і слова Хав'єра Вальдеса про неї стали символом протестів мексиканських журналістів.",
  [["Загинула", "23 березня 2017, Чіуауа"], ["Редакція", "La Jornada"]],
  [("La Jornada, 24.03.2017", "https://www.jornada.com.mx/2017/03/24/"), ("CPJ: Former Mexican mayor convicted for role in murder of reporter Miroslava Breach", "https://cpj.org/2021/06/former-mexican-mayor-convicted-for-role-in-murder-of-reporter-miroslava-breach/")],
  "https://www.jornada.com.mx/2017/03/24/", "Miroslava Breach Velducea, periodista de larga trayectoria cuyas colaboraciones en La Jornada comenzaron en julio de 1997, testimonió la escalada de violencia que ha caracterizado a Chihuahua con una creciente presencia del crimen organizado.",
  life="† 2017", aliases=["Мірослава Бріч Вельдусеа", "Miroslava Breach Velducea"])

P("regina-martinez-perez", "Регіна Мартінес", "Regina Martínez", "Мартінес Регіна", "Martínez Regina", "Мексика",
  "кореспондентка журналу Proceso у Веракрусі", "Proceso correspondent in Veracruz",
  "Мексиканська журналістка-розслідувачка, яку знайшли вбитою у власному домі в Халапі 28 квітня 2012 року.", "Mexican investigative journalist found murdered in her home in Xalapa on 28 April 2012.",
  "Регіна Мартінес Перес — мексиканська журналістка, понад десять років кореспондентка національного журналу розслідувань Proceso у штаті Веракрус. Писала про наркокартелі та зв'язки організованої злочинності з посадовцями.\n\n28 квітня 2012 року її знайшли мертвою у власному домі в Халапі, столиці Веракруса. За вбивство засудили одну людину, але журналісти-розслідувачі знайшли серйозні вади в офіційному слідстві. 2020 року мережа Forbidden Stories разом із 60 журналістами з 25 медіа продовжила її розслідування в межах The Cartel Project.",
  [["Загинула", "28 квітня 2012, Халапа"], ["Редакція", "Proceso"]],
  [("CPJ: Body of Mexican journalist found beaten, strangled", "https://cpj.org/?p=19619"), ("Forbidden Stories: The buried truth of assassinated journalist Regina Martinez", "https://forbiddenstories.org/the-buried-truth-of-assassinated-journalist-regina-martinez/")],
  "https://cpj.org/?p=19619", "New York, April 30, 2012–Authorities must immediately investigate the murder of Mexican journalist Regina Martínez Pérez, determine the motive, and ensure the perpetrators are brought to justice, the Committee to Protect Journalists said today.",
  life="1963–2012", aliases=["Регіна Мартінес Перес", "Regina Martínez Pérez"])

P("carlos-castro", "Карлос Кастро", "Carlos Castro", "Кастро Карлос", "Castro Carlos", "Мексика",
  "керівник новинного сайту Código Norte Veracruz", "Head of Código Norte Veracruz news site",
  "25-річного мексиканського журналіста застрелили в ресторані в Поса-Ріці 8 січня 2026 року.", "25-year-old Mexican journalist shot dead in a restaurant in Poza Rica on 8 January 2026.",
  "Карлос Кастро керував новинним сайтом у Facebook Código Norte Veracruz і писав про кримінал у місті Поса-Ріка (штат Веракрус); також був кореспондентом місцевої газети Noreste. 8 січня 2026 року 25-річного журналіста застрелили, коли він обідав у ресторані в Поса-Ріці. За даними CPJ, у 2024 році він мав заходи державного захисту, але вони припинилися після того, як він виїхав із Веракруса.",
  [["Загинув", "8 січня 2026, Поса-Ріка"], ["Редакція", "Código Norte Veracruz"]],
  [("CPJ: Mexican reporter’s death continues pattern of impunity", "https://cpj.org/2026/01/mexican-reporters-death-continues-pattern-of-impunity-after-6-journalists-killed-last-year/")],
  "https://cpj.org/2026/01/mexican-reporters-death-continues-pattern-of-impunity-after-6-journalists-killed-last-year/", "“The brutal killing of Carlos Castro is a shocking reminder of the violence against the press in Veracruz, one of the deadliest states in the country with the most violence against journalists in the western hemisphere,” said Jan-Albert Hootsen,")

P("juan-david-gamez", "Хуан Давид Гамес", "Juan David Gámez", "Гамес Хуан Давид", "Gámez Juan David", "Мексика",
  "власник новинного порталу Táctica SS (Нуево-Леон)", "Owner of Táctica SS news site (Nuevo León)",
  "Мексиканського журналіста застрелили в місті Гарсія (Нуево-Леон) 18 березня 2026 року.", "Mexican journalist shot dead in García, Nuevo León, on 18 March 2026.",
  "Хуан Давид Гамес вів місцевий новинний сайт Táctica SS і писав про безпеку, корупцію, наркоугруповання й поліцейські операції в штаті Нуево-Леон. 18 березня 2026 року його застрелили в районі Валле-де-Лінкольн у місті Гарсія. За даними RSF, слідство розглядало погрози смертю, які журналіст отримував; державного захисту він не мав.",
  [["Загинув", "18 березня 2026, Гарсія (Нуево-Леон)"], ["Редакція", "Táctica SS"]],
  [("RSF: Dos comunicadores baleados en dos días en México", "https://rsf.org/es/dos-comunicadores-baleados-en-dos-días-en-méxico-las-medidas-de-protección-siguen-siendo-precarias")],
  "https://rsf.org/es/dos-comunicadores-baleados-en-dos-días-en-méxico-las-medidas-de-protección-siguen-siendo-precarias", "El 18 de marzo de 2026, Juan David Gámez fue asesinado a tiros en el barrio Valle de Lincoln, en García, en el estado norteño de Nuevo León.")

P("roxana-guzman", "Роксана Гусман", "Roxana Guzmán", "Гусман Роксана", "Guzmán Roxana", "Мексика",
  "засновниця новинної сторінки Pulso Informativo del Sureste (Веракрус)", "Founder of Pulso Informativo del Sureste (Veracruz)",
  "Мексиканську журналістку викрали 2 червня 2026 року у Веракрусі; її рештки знайшли 3 липня.", "Mexican journalist abducted in Veracruz on 2 June 2026; her remains were found on 3 July.",
  "Роксана Гусман заснувала у Facebook новинну сторінку Pulso Informativo del Sureste. 2 червня 2026 року озброєні люди вдерлися до її дому у штаті Веракрус, і журналістка зникла. 3 липня її рештки знайшли в Молоакані, на південь від Нанчиталя, повідомила прокуратура Веракруса. За підозрою в її викраденні й убивстві затримали вісім людей, четверо з них — місцеві поліцейські, пише CPJ. Повне ім'я джерела подають по-різному.",
  [["Загинула", "червень 2026, Веракрус"], ["Редакція", "Pulso Informativo del Sureste"]],
  [("CPJ: Amid spike in journalist killings in Mexico, CPJ urges federalizing cases", "https://cpj.org/2026/08/amid-spike-in-journalist-killings-in-mexico-cpj-urges-federalizing-cases-to-end-impunity/")],
  "https://cpj.org/?p=607138", "Roxana Guzmán’s remains were found in Moloacán, a town south of Nanchital in Veracruz on Friday, July 3, according to a statement published by the Veracruz state prosecutor’s office (FGE).")

P("luis-angel-lopez", "Луїс Анхель Лопес", "Luis Ángel López", "Лопес Луїс Анхель", "López Luis Ángel", "Мексика",
  "кримінальний репортер газети Vanguardia de Veracruz", "Crime reporter for Vanguardia de Veracruz",
  "29-річного мексиканського репортера застрелили в Поса-Ріці 11 червня 2026 року.", "29-year-old Mexican reporter shot dead in Poza Rica on 11 June 2026.",
  "Луїс Анхель Лопес — кримінальний репортер регіональної газети Vanguardia de Veracruz. 11 червня 2026 року близько першої ночі його застрелили невідомі в Поса-Ріці — на тій самій дорозі, де в січні вбили журналіста Карлоса Кастро. За даними мексиканських ЗМІ, він мав заходи державного захисту.",
  [["Загинув", "11 червня 2026, Поса-Ріка"], ["Редакція", "Vanguardia de Veracruz"]],
  [("CPJ: Amid spike in journalist killings in Mexico, CPJ urges federalizing cases", "https://cpj.org/2026/08/amid-spike-in-journalist-killings-in-mexico-cpj-urges-federalizing-cases-to-end-impunity/")],
  "https://cpj.org/?p=607138", "Luis Ángel López was shot and killed around 1 a.m. on June 11 in Poza Rica, Veracruz, according to news reports and a statement released by the CEAPP on Facebook the same day.")

P("alex-serna", "Алекс Серна", "Alex Serna", "Серна Алекс", "Serna Alex", "Мексика",
  "журналіст-еколог і активіст (Герреро)", "Environmental journalist and activist (Guerrero)",
  "Мексиканський журналіст-еколог зник 20 червня 2026 року; його тіло знайшли в Сіуатанехо.", "Mexican environmental journalist who disappeared on 20 June 2026; his body was found in Zihuatanejo.",
  "Алекс Серна — мексиканський журналіст, активіст і автор контенту, писав про довкілля, воду й можливу корупцію в штаті Герреро. 20 червня 2026 року він зник, а 22 червня його тіло зі слідами катувань знайшли в курортному місті Сіуатанехо. Повне ім'я CPJ і RSF подають по-різному (Мануель Алехандро Мора Серна / Морено Серна).",
  [["Загинув", "червень 2026, Сіуатанехо"]],
  [("CPJ: Mexico", "https://cpj.org/mexico/")],
  "https://cpj.org/mexico/", "Alex Serna’s body was found June 22 in Zihuatanejo, in the southern state of Guerrero.")

P("josue-martinez-contreras", "Хосуе Мартінес", "Josué Martínez", "Мартінес Хосуе", "Martínez Josué", "Мексика",
  "засновник новинного сайту Noticias San Martín Texmelucan (Пуебла)", "Founder of Noticias San Martín Texmelucan (Puebla)",
  "39-річного мексиканського журналіста застрелили біля дому в штаті Пуебла 16 липня 2026 року.", "39-year-old Mexican journalist shot dead near his home in Puebla on 16 July 2026.",
  "Хосуе Мартінес Контрерас заснував і очолював новинний сайт у Facebook Noticias San Martín Texmelucan. 16 липня 2026 року двоє чоловіків на мотоциклі застрелили 39-річного журналіста за кілька метрів від його дому в штаті Пуебла. CPJ назвав його четвертим журналістом, убитим у Мексиці за трохи більше ніж місяць.",
  [["Загинув", "16 липня 2026, Пуебла"], ["Редакція", "Noticias San Martín Texmelucan"]],
  [("La Opinión: Los periodistas asesinados en 2026 en América Latina", "https://laopinion.com/2026/07/24/los-periodistas-asesinados-en-2026-en-america-latina")],
  "https://www.latintimes.com/espanol/mexico-ocupa-el-lugar-160-en-seguridad-para-periodistas-la-sip-explica-por-que-es-alarmante-545516", "Josué Martínez Contreras, director de Noticias San Martín Texmelucan, asesinado a balazos en julio en Puebla",
  aliases=["Хосуе Мартінес Контрерас", "Josué Martínez Contreras"])

P("alejandro-leyva-aguilar", "Алехандро Лейва Агілар", "Alejandro Leyva Aguilar", "Лейва Агілар Алехандро", "Leyva Aguilar Alejandro", "Мексика",
  "журналіст і колумніст, у 2016–2020 роках директор CORTV (Оахака)", "Journalist and columnist, director of CORTV in 2016–2020 (Oaxaca)",
  "60-річного мексиканського журналіста застрелили в штаті Оахака 22 липня 2026 року.", "60-year-old Mexican journalist shot dead in Oaxaca on 22 July 2026.",
  "Франсиско Алехандро Лейва Агілар майже 30 років працював у журналістиці, писав колонку про політику Оахаки й у 2016–2020 роках очолював державну мережу радіо й телебачення CORTV. За рік до загибелі він офіційно заявив про погрози смертю. 22 липня 2026 року 60-річного журналіста застрелили в муніципалітеті Сан-Пабло-Етла (штат Оахака). RSF назвала його сьомим журналістом, убитим у Мексиці з початку року.",
  [["Загинув", "22 липня 2026, Сан-Пабло-Етла"], ["Редакція", "CORTV (2016–2020)"]],
  [("RSF: Mexico: seventh journalist murdered in 2026", "https://rsf.org/en/mexico-seventh-journalist-murdered-2026-killing-francisco-alejandro-leyva-exposes-glaring-failures")],
  "https://rsf.org/en/mexico-seventh-journalist-murdered-2026-killing-francisco-alejandro-leyva-exposes-glaring-failures", "Francisco Alejandro Leyva Aguilar, aged 60, was shot dead on 22 July in the municipality of San Pablo Etla, in the state of Oaxaca.",
  aliases=["Франсиско Алехандро Лейва Агілар", "Francisco Alejandro Leyva Aguilar"])

P("ricardo-zuniga-rosas", "Рікардо Суньїга", "Ricardo Zúñiga", "Суньїга Рікардо", "Zúñiga Ricardo", "Мексика",
  "фотограф і місцевий журналіст (Пуебла)", "Photographer and local journalist (Puebla)",
  "35-річного мексиканського фотографа й журналіста застрелили в штаті Пуебла 29 серпня 2026 року.", "35-year-old Mexican photographer and journalist shot dead in Puebla on 29 August 2026.",
  "Рікардо Суньїга Росас — фотограф і місцевий журналіст, знімав культурні події й публікував фото, відео й зйомки з дрона у Facebook. У травні 2026 року він публічно повідомив, що невідомий вимагав припинити критику місцевої влади. 29 серпня 2026 року двоє чоловіків на мотоциклі застрелили 35-річного журналіста в його крамниці в селі Санта-Крус-Атопольтитлан (муніципалітет Теуїтсінго, Пуебла). RSF назвала його восьмим журналістом, убитим у Мексиці за рік.",
  [["Загинув", "29 серпня 2026, Теуїтсінго (Пуебла)"]],
  [("RSF: Mexico: Ricardo Zúñiga Rosas, eighth journalist murdered this year", "https://rsf.org/en/mexico-ricardo-z%C3%BA%C3%B1iga-rosas-eighth-journalist-murdered-year-publicly-reported-threats-linked-his"), ("CPJ: Ricardo Zúñiga shot dead in Puebla", "https://cpj.org/2026/09/ricardo-zuniga-shot-dead-in-puebla-sixth-mexican-journalist-killed-in-less-than-three-months/")],
  "https://rsf.org/en/mexico-ricardo-z%C3%BA%C3%B1iga-rosas-eighth-journalist-murdered-year-publicly-reported-threats-linked-his", "Ricardo Zúñiga Rosas, a 35-year-old photographer and local journalist, was killed on 29 August in the municipality of Tehuitzingo, in the state of Puebla, after publicly reporting threats linked to his reporting.",
  aliases=["Рікардо Суньїга Росас", "Ricardo Zúñiga Rosas"])

P("mateo-perez-rueda", "Матео Перес Руеда", "Mateo Pérez Rueda", "Перес Руеда Матео", "Pérez Rueda Mateo", "Колумбія",
  "засновник і директор видання El Confidente (Ярумаль, Антіокія)", "Founder and director of El Confidente (Yarumal, Antioquia)",
  "Молодого колумбійського журналіста вбили в травні 2026 року, коли він висвітлював бої в Антіокії.", "Young Colombian journalist killed in May 2026 while covering clashes in Antioquia.",
  "Матео Перес Руеда 2021 року заснував і очолював місцеве видання El Confidente в Ярумалі (департамент Антіокія). У травні 2026 року він поїхав до Брісеньйо висвітлювати бої колумбійської армії з угрупованням колишніх партизанів FARC, зник, а 8 травня його тіло знайшли. За даними CPJ, його вбили повстанці. Вік джерела подають по-різному: 24 (RSF) або 25 років (CPJ).",
  [["Загинув", "травень 2026, Брісеньйо (Антіокія)"], ["Редакція", "El Confidente"]],
  [("RSF: Colombia: RSF condemns the murder of Mateo Pérez Rueda", "https://www.ecoi.net/en/document/2140948.html"), ("CPJ: Mateo Pérez Rueda", "https://cpj.org/data/people/mateo-perez-rueda/")],
  "https://www.ecoi.net/en/document/2140948.html", "Mateo Pérez Rueda, 24, headed El Confidente, a local media outlet in Yarumal that he launched in 2021 and which counts 4,400 Facebook followers.")

P("cristian-herrera-narino", "Крістіан Еррера", "Cristian Herrera", "Еррера Крістіан", "Herrera Cristian", "Колумбія",
  "журналіст із Кукути, член правління FLIP", "Journalist from Cúcuta, board member of FLIP",
  "Колумбійського журналіста, який мав державний захист, застрелили в Кукуті 6 червня 2026 року.", "Colombian journalist under state protection, shot dead in Cúcuta on 6 June 2026.",
  "Крістіан Ернандо Еррера Наріньо — колишній судовий репортер газет La Opinión і Q'hubo Cúcuta, керував онлайн-медіа Cúcuta Real і Cúcuta al Rojo Vivo, співпрацював із Noticias Cúcuta 75. Був кореспондентом і членом правління Фонду за свободу преси (FLIP). 6 червня 2026 року його застрелили в Кукуті на кордоні з Венесуелою, при родині. За даними RSF, він перебував під захистом держави; FLIP рахує його 171-м журналістом, убитим у Колумбії з 1977 року.",
  [["Загинув", "6 червня 2026, Кукута"], ["Організація", "FLIP (член правління)"]],
  [("RSF: Colombia: murder of state-protected journalist Cristian Hernando Herrera Nariño", "https://rsf.org/en/colombia-murder-state-protected-journalist-cristian-hernando-herrera-nariño-brings-calls-stronger"), ("El Espectador: Cúcuta es la ciudad más peligrosa para hacer periodismo", "https://www.elespectador.com/judicial/cucuta-es-la-ciudad-mas-peligrosa-para-hacer-periodismo-en-colombia-segun-la-flip/")],
  "https://rsf.org/en/colombia-murder-state-protected-journalist-cristian-hernando-herrera-nariño-brings-calls-stronger", "Reporters Without Borders (RSF) condemns the murder of Colombian journalist Cristian Hernando Herrera Nariño, who was shot dead on Saturday, 6 June in Cúcuta, a city on the border with Venezuela.",
  aliases=["Крістіан Ернандо Еррера Наріньо", "Cristian Hernando Herrera Nariño"])

P("tomas-beltran-conforme", "Томас Бельтран Конформе", "Tomás Beltrán Conforme", "Бельтран Конформе Томас", "Beltrán Conforme Tomás", "Еквадор",
  "засновник і редактор новинної сторінки Calcetines (Кальсета)", "Founder and editor of Calcetines news page (Calceta)",
  "Еквадорського журналіста застрелили біля дому в Кальсеті 8 листопада 2026 року.", "Ecuadorian journalist shot dead outside his home in Calceta on 8 November 2026.",
  "Томас Бельтран Конформе 2023 року заснував у Facebook місцеву новинну сторінку Calcetines у місті Кальсета (провінція Манабі). У квітні 2026 року він звинуватив місцеву посадовицю в незаконному збагаченні, почав отримувати погрози й за допомогою RSF тимчасово виїхав; з 2025 року був у програмі захисту прокуратури. 8 листопада 2026 року озброєні люди застрелили його, коли він паркувався біля свого дому в Кальсеті.",
  [["Загинув", "8 листопада 2026, Кальсета"], ["Редакція", "Calcetines"]],
  [("RSF: Ecuador: Journalist Tomas Beltran murdered despite warnings and protective measures", "https://rsf.org/en/ecuador-journalist-tomas-beltran-murdered-despite-warnings-and-protective-measures"), ("CPJ: Tomás Beltrán Conforme", "https://cpj.org/data/people/tomas-beltran-conforme/")],
  "https://cpj.org/data/people/tomas-beltran-conforme/", "Tomás Beltrán Conforme, the founder and editor of the online news site Calcetines, was shot and killed in the town of Calceta in western Ecuador on November 8, 2026, according to news reports and the Quito-based free press group Fundamedios.")

P("osnel-esperance", "Оснель Есперанс", "Osnel Espérance", "Есперанс Оснель", "Espérance Osnel", "Гаїті",
  "репортер Radio Uni FM (Порт-о-Пренс)", "Reporter for Radio Uni FM (Port-au-Prince)",
  "Гаїтянського репортера викрали в Порт-о-Пренсі 13 березня 2026 року; за даними RSF, імовірно страчений.", "Haitian reporter abducted in Port-au-Prince on 13 March 2026; presumed executed, according to RSF.",
  "Оснель Есперанс — репортер Radio Uni FM, висвітлював новини, зокрема безпеку населення й рух банд у Порт-о-Пренсі. 13 березня 2026 року озброєні люди викрали його разом із колегою Жуніором Селестеном, коли вони працювали в центрі столиці Гаїті. За даними RSF, є вагомі підстави вважати, що обох стратили; тіл офіційно не знайдено.",
  [["Викрадений", "13 березня 2026, Порт-о-Пренс"], ["Редакція", "Radio Uni FM"]],
  [("RSF: Haiti: Portraits of Junior Célestin and Osnel Espérance", "https://rsf.org/en/haiti-portraits-junior-célestin-and-osnel-espérance-journalists-abducted-port-au-prince-and")],
  "https://cpj.org/?p=576524", "Haitian journalist Osnel Espérance was abducted on March 13, 2026 while reporting in the capital city Port-au-Prince, along with fellow journalist Junior Célestin, according to Haitian media outlets Le Nouvelliste and VantBef Info")

P("junior-celestin", "Жуніор Селестен", "Junior Célestin", "Селестен Жуніор", "Célestin Junior", "Гаїті",
  "репортер Radio Télévision Megastar (Порт-о-Пренс)", "Reporter for Radio Télévision Megastar (Port-au-Prince)",
  "Гаїтянського репортера викрали в Порт-о-Пренсі 13 березня 2026 року; за даними RSF, імовірно страчений.", "Haitian reporter abducted in Port-au-Prince on 13 March 2026; presumed executed, according to RSF.",
  "Жуніор Селестен — репортер Radio Télévision Megastar, висвітлював політичні й культурні новини. Колеги описували його RSF як спокійного й відданого роботі журналіста. 13 березня 2026 року озброєні люди викрали його разом із колегою Оснелем Есперансом, коли вони працювали в центрі Порт-о-Пренса. За даними RSF, є вагомі підстави вважати, що обох стратили; тіл офіційно не знайдено.",
  [["Викрадений", "13 березня 2026, Порт-о-Пренс"], ["Редакція", "Radio Télévision Megastar"]],
  [("RSF: Haiti: Portraits of Junior Célestin and Osnel Espérance", "https://rsf.org/en/haiti-portraits-junior-célestin-and-osnel-espérance-journalists-abducted-port-au-prince-and")],
  "https://wtop.com/world/2026/03/families-of-2-journalists-kidnapped-in-gang-controlled-area-of-haiti-plead-for-details/", "Junior Célestin of Radio Television Megastar and Osnel Espérance of Radio Uni FM were reporting in downtown Port-au-Prince on Friday when they were taken, according to Radio Uni FM.")

P("jan-albert-hootsen", "Ян-Альберт Хоотсен", "Jan-Albert Hootsen", "Хоотсен Ян-Альберт", "Hootsen Jan-Albert", "Нідерланди",
  "представник Комітету захисту журналістів (CPJ) у Мексиці", "Mexico representative of the Committee to Protect Journalists (CPJ)",
  "Нідерландський журналіст у Мехіко, представник CPJ у Мексиці з 2016 року.", "Dutch journalist based in Mexico City, CPJ's Mexico representative since 2016.",
  "Ян-Альберт Хоотсен — нідерландський журналіст, який живе в Мехіко. З 2016 року представляє Комітет захисту журналістів (CPJ) у Мексиці; також кореспондент нідерландської газети Trouw, публікувався в Newsweek і RTL Nieuws. Співавтор доповідей CPJ про безкарність за вбивства журналістів у Мексиці.",
  [["Організація", "Комітет захисту журналістів (CPJ)"], ["Місто", "Мехіко"]],
  [("CPJ: Jan-Albert Hootsen, CPJ Mexico Representative", "https://cpj.org/author/jan-albert-hootsen-cpj-mexico-correspondent/"), ("Just Security: Jan-Albert Hootsen", "https://justsecurity.org/author/hootsenjanalbert")],
  "https://cpj.org/author/jan-albert-hootsen-cpj-mexico-correspondent/amp/", "Jan-Albert Hootsen, CPJ’s Mexico representative for the Americas program, works as a correspondent for Dutch newspaper Trouw, and regularly contributes to publications including Newsweek and RTL Nieuws.",
  memorial=False, life=None)

P("andres-solis", "Андрес Соліс", "Andrés Solís", "Соліс Андрес", "Solís Andrés", "Мексика",
  "журналіст, член дорадчої ради мексиканського механізму захисту журналістів", "Journalist, member of the advisory council of Mexico's journalist protection mechanism",
  "Мексиканський журналіст і експерт із захисту журналістів.", "Mexican journalist and expert on journalist protection.",
  "Андрес Соліс — мексиканський журналіст, член дорадчої ради федерального механізму захисту правозахисників і журналістів, автор «Посібника із самозахисту для журналістів». У 2026 році він розповів CPJ, що механізм останнім часом відхиляє близько 80% заявок на захист.",
  [["Організація", "Дорадча рада механізму захисту (Мексика)"]],
  [("La Nación (Парагвай): No hay una nota que valga la vida", "https://www.lanacion.com.py/gran-diario-domingo/2025/11/02/no-hay-una-nota-que-valga-la-vida/"), ("CPJ: Amid spike in journalist killings in Mexico", "https://cpj.org/2026/08/amid-spike-in-journalist-killings-in-mexico-cpj-urges-federalizing-cases-to-end-impunity/")],
  "https://www.lanacion.com.py/gran-diario-domingo/2025/11/02/no-hay-una-nota-que-valga-la-vida/", "El experto mexicano Andrés Solís habla del proceso que se vivió en su país, uno de los más riesgosos para el ejercicio del trabajo de prensa en el mundo, a fin de salvaguardar el derecho a la información y a su vez velar por la integridad de los periodistas.",
  memorial=False, life=None)
print("ok")
