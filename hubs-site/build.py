#!/usr/bin/env python3
"""Вітрини розділів ПроМедіа: data.promedia.report («Дані»), tools.promedia.report («Інструменти»),
games.promedia.report («Ігри»).

План навігації погодив Андрій Яніцький 07.12 і 13.12.2026 (claude/handoff/games-navigation-plan-2026-12-07.md):
- проєкти лишаються на своїх адресах, вітрини лише ведуть до них карткою;
- картки мовозалежні: кожна мова показує лише те, що нею доступне (Санта — лише українською);
- кожна вітрина має вступ і опис кожного проєкту, а не лише список посилань.

Запуск: python3 hubs-site/build.py  → hubs-site/<hub>/public/{index.html,en/,crh/,sitemap.xml,robots.txt}
Нова картка = запис у HUBS нижче. Сторінки згенеровані й лежать у репозиторії, як і в about-site.
"""
import html
import json
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
LANGS = ["uk", "en", "crh"]
LANG_PATH = {"uk": "/", "en": "/en/", "crh": "/crh/"}
OG_LOCALE = {"uk": "uk_UA", "en": "en_US", "crh": "crh_UA"}
SHELL = "https://news.promedia.report/js"
PROJECTS = "https://projects.promedia.report"


def loc(host, lang):
    """Адреса сайту ПроМедіа потрібною мовою: українська — корінь, інші — /en/, /crh/."""
    return f"https://{host}{LANG_PATH[lang]}"


def project_page(slug, lang):
    return f"{PROJECTS}{'' if lang == 'uk' else '/' + lang}/project/{slug}"


UI = {
    "uk": {"open": "Відкрити", "langsNote": "Мови", "home": "ProMedia", "play": "Грати"},
    "en": {"open": "Open", "langsNote": "Languages", "home": "ProMedia", "play": "Play"},
    "crh": {"open": "Açmaq", "langsNote": "Tiller", "home": "ProMedia", "play": "Oynamaq"},
}

# Кожна картка: url — словник мова→адреса; мови без адреси картку не показують.
HUBS = {
    "data": {
        "host": "data.promedia.report",
        "title": {"uk": "Дані", "en": "Data", "crh": "Malümatlar"},
        "metaTitle": {
            "uk": "Дані — бази й довідники про медіа | ПроМедіа",
            "en": "Data — media databases and directories | ProMedia",
            "crh": "Malümatlar — mediya aqqında bazalar ve qılavuzlar | ProMedia",
        },
        "description": {
            "uk": "Відкриті бази й довідники ПроМедіа: Атлас медіа, Карта спільнот, Рейтинг журфаків, досьє на людей і бренди.",
            "en": "ProMedia's open databases and directories: Media Atlas, Communities Map, Journalism Schools ranking, profiles of people and brands.",
            "crh": "ProMedianıñ açıq bazaları ve qılavuzları: Mediya Atlası, Cemaatlar haritası, jurnalistika fakülteleri reytingi, insanlar ve brendler aqqında dosyeler.",
        },
        "intro": {
            "uk": "Відкриті бази й довідники ПроМедіа про українські та світові медіа. Ми збираємо їх із державних реєстрів, баз даних і відкритих джерел та регулярно оновлюємо. Їх можна переглядати, шукати й цитувати з посиланням на ПроМедіа.",
            "en": "ProMedia's open databases and directories on Ukrainian and international media. We compile them from state registers, databases and open sources and update them regularly. You can browse, search and cite them with a link to ProMedia.",
            "crh": "ProMedianıñ Ukrayina ve dünya mediyaları aqqında açıq bazaları ve qılavuzları. Biz olarnı devlet reyestrlerinden, malümat bazalarından ve açıq menbalardan toplaymız ve daima yañartamız. Olarnı baqmaq, qıdırmaq ve ProMediağa bağlantı ile citatlamaq mümkün.",
        },
        "blocks": [
            {
                "title": {"uk": "Медіа", "en": "Media", "crh": "Mediyalar"},
                "items": [
                    {
                        "key": "atlas",
                        "name": {"uk": "Атлас медіа", "en": "Media Atlas", "crh": "Mediya Atlası"},
                        "text": {
                            "uk": "Медіа, зареєстровані в Україні, за даними реєстру Національної ради з питань телебачення і радіомовлення: пошук, регіони, особи й компанії, на які оформлено медіа, і правила реєстрації. Щомісяця зберігаємо знімок реєстру в архіві.",
                            "en": "Media registered in Ukraine, based on the register of the National Council of Television and Radio Broadcasting: search, regions, the people and companies that registered each outlet, and registration rules. A snapshot of the register is archived every month.",
                            "crh": "Ukrayinada qayd etilgen mediyalarnıñ haritası ve katalogı: süzgüçler, analitika ve qayd aqqında qılavuz.",
                        },
                        "img": f"{PROJECTS}/img/projects/atlas-media-map.jpg",
                        "url": {l: loc("atlas.promedia.report", l) for l in LANGS},
                    },
                    {
                        "key": "communities",
                        "name": {"uk": "Карта спільнот", "en": "Communities Map", "crh": "Cemaatlar haritası"},
                        "text": {
                            "uk": "Каталог і карта медійних спільнот України: сайти медіа, короткий опис, ключова ідея спільноти й посилання, де на неї підписатися.",
                            "en": "Catalog and map of Ukrainian media communities: outlet websites, short descriptions, the community's key idea, and where to subscribe.",
                            "crh": "Ukrayina mediya cemaatleriniñ katalogı ve haritası: mediya saytları, qısqa tarifler, cemaatniñ esas fikiri ve oña nerede abone olmaq mümkün olğanı.",
                        },
                        "img": f"{PROJECTS}/img/projects/karta-spilnot-cover-v4.jpg",
                        "url": {l: loc("communities.promedia.report", l) for l in LANGS},
                    },
                    {
                        "key": "ratings",
                        "name": {"uk": "Рейтинг журфаків", "en": "Journalism Schools", "crh": "Jurnalistika fakülteleri reytingi"},
                        "text": {
                            "uk": "Рейтинг закладів, які навчають журналістики, за кількістю поданих заяв і середнім конкурсним балом вступників на бакалаврат і магістратуру. Дані ЄДЕБО.",
                            "en": "Ranking of Ukrainian journalism schools by the number of applications and the average competitive score of bachelor's and master's applicants. EDBO data.",
                            "crh": "Ukrayina jurnalistika fakülteleriniñ berilgen arzalar sayısı ve abituriyentlerniñ orta yarış balı boyunca reytingi. EDEBO malümatı.",
                        },
                        "img": f"{PROJECTS}/img/projects/ranking.png",
                        "url": {l: loc("ratings.promedia.report", l) for l in LANGS},
                    },
                    {
                        "key": "budgets",
                        "name": {"uk": "Видатки бюджетів на медіа"},
                        "text": {
                            "uk": "Скільки державний і місцеві бюджети витрачають на медіа і хто отримує ці гроші: програми держбюджету, карта й рейтинг громад, отримувачі коштів, оплата висвітлення діяльності влади. Дані «Відкритого бюджету» і Є-Data, щомісячне оновлення.",
                        },
                        "img": "https://data.promedia.report/img/budgets.png",
                        # Поки лише українською: інші мови картку не показують.
                        "url": {"uk": "https://budgets.promedia.report/"},
                    },
                    {
                        "key": "opensuspilne",
                        "name": {"uk": "Прозоре Суспільне"},
                        "text": {
                            "uk": "Куди йдуть гроші Суспільного: витрати НСТУ за 2025 рік як поверхи телецентру «Олівець», виконання бюджету, найбільші постачальники. Бета-версія. Дані звіту НСТУ, «Відкритого бюджету» і Є-Data.",
                        },
                        "img": "https://data.promedia.report/img/opensuspilne.png",
                        # Поки лише українською: інші мови картку не показують.
                        "url": {"uk": "https://opensuspilne.promedia.report/"},
                    },
                ],
            },
            {
                "title": {"uk": "Каталоги", "en": "Directories", "crh": "Kataloglar"},
                "items": [
                    {
                        "key": "people",
                        "name": {"uk": "Люди", "en": "People", "crh": "İnsanlar"},
                        "text": {
                            "uk": "Досьє на журналісток, журналістів та інших людей, про яких пише ПроМедіа. Інформацію зібрано з відкритих джерел; біля кожного досьє — дата оновлення.",
                            "en": "Profiles of journalists and other people ProMedia writes about, compiled from open sources. Each profile shows when it was last updated.",
                            "crh": "ProMedia yazğan jurnalistler ve diger insanlar aqqında dosyeler. Malümat açıq menbalardan toplandı.",
                        },
                        "img": "https://data.promedia.report/img/people.jpg",
                        "url": {l: loc("people.promedia.report", l) for l in LANGS},
                    },
                    {
                        "key": "brands",
                        "name": {"uk": "Бренди", "en": "Brands", "crh": "Brendler"},
                        "text": {
                            "uk": "Досьє на бренди з усього світу, які згадували Новини ПроМедіа: медіа, розслідувальні редакції та організації, що працюють із медіа або роблять власні медійні проєкти.",
                            "en": "Profiles of brands from around the world mentioned in ProMedia's news: media outlets, investigative newsrooms and organisations that work with media or run their own media projects.",
                            "crh": "ProMedia haberlerinde añılğan dünya brendleri aqqında dosyeler. Malümat açıq menbalardan toplandı.",
                        },
                        "img": "https://data.promedia.report/img/brands.jpg",
                        "url": {l: loc("brands.promedia.report", l) for l in LANGS},
                    },
                ],
            },
        ],
    },
    "tools": {
        "host": "tools.promedia.report",
        "title": {"uk": "Інструменти", "en": "Tools", "crh": "Aletler"},
        "metaTitle": {
            "uk": "Інструменти — сервіси для медіа | ПроМедіа",
            "en": "Tools — services for media | ProMedia",
            "crh": "Aletler — mediyalar içün hızmetler | ProMedia",
        },
        "description": {
            "uk": "Сервіси ПроМедіа для редакцій, громадських організацій і журналістів, зокрема Proof — фактчекінг журналістських розслідувань — і «Таємний Санта» для команд.",
            "en": "ProMedia services for newsrooms, NGOs and journalists, including Proof, a fact-checking service for investigations.",
            "crh": "ProMedianıñ redaktsiyalar, cemiyet teşkilâtları ve jurnalistler içün hızmetleri, şu cümleden Proof — tahqiqatlarnıñ faktçekingi.",
        },
        "intro": {
            "uk": "Сервіси, у яких працюють редакції, громадські організації та журналісти. Ми створюємо їх для власної роботи й відкриваємо для колег.",
            "en": "Services for newsrooms, NGOs and journalists to work in. We build them for our own work and open them to colleagues.",
            "crh": "Redaktsiyalar, cemiyet teşkilâtları ve jurnalistler çalışqan hızmetler. Biz olarnı öz işimiz içün yaratamız ve meslekdaşlarğa açamız.",
        },
        "blocks": [
            {
                "title": None,
                "items": [
                    # Події (events) і Вакансії (jobs) ще в розробці — додати карткою, коли запрацюють (Андрій Яніцький, 14.12.2026).
                    {
                        "key": "proof",
                        "name": {"uk": "Proof", "en": "Proof", "crh": "Proof"},
                        "text": {
                            "uk": "Сервіс фактчекінгу журналістських розслідувань. ПроМедіа створила його на замовлення Інституту розвитку регіональної преси (ІРРП) за підтримки International Media Support (IMS).",
                            "en": "A fact-checking service for investigative journalists, built by ProMedia for the Institute for Regional Press Development (RPDI) with support from International Media Support (IMS).",
                            "crh": "İnvestigativ jurnalistler içün faktçeking servisi — Instytut rozvytku rehionalnoyi presy (IRRP) namına, International Media Support (IMS) destekinde.",
                        },
                        "img": f"{PROJECTS}/img-storage/projects/4347ccfd-bb40-4dec-9e4d-73fa4366d796.png",
                        # Сервіс живе на сайті ІРРП українською; іншими мовами — сторінка проєкту ПроМедіа.
                        "url": {
                            "uk": "https://irrp.org.ua/proof",
                            "en": project_page("servis-z-faktchekinhu-proof-na-zamovlennia-irrp", "en"),
                            "crh": project_page("servis-z-faktchekinhu-proof-na-zamovlennia-irrp", "crh"),
                        },
                    },
                    {
                        "key": "santa",
                        "name": {"uk": "Таємний Санта"},
                        "text": {
                            "uk": "Безкоштовний онлайн-сервіс для анонімного обміну подарунками на зимові свята. Підходить командам, які працюють дистанційно.",
                        },
                        "img": "https://santa.promedia.report/social/santa-share-v1.png",
                        "url": {"uk": "https://santa.promedia.report/"},  # Санта — лише українською
                    },
                ],
            },
        ],
    },
    "games": {
        "host": "games.promedia.report",
        "title": {"uk": "Ігри", "en": "Games", "crh": "Oyunlar"},
        "metaTitle": {
            "uk": "Ігри ПроМедіа і Crimea Chronicle",
            "en": "Games from ProMedia and Crimea Chronicle",
            "crh": "ProMedia ve Crimea Chronicle oyunları",
        },
        "description": {
            "uk": "Ігри ПроМедіа: пазл з історичних шпальт Breaking News, таро для журналістів «Вероніка Феншуй», гра «Скільки від Новин до Правди», «Таємний Санта» для команд, а також «Кримський рейд» і квіз про Кримську війну від Crimea Chronicle.",
            "en": "Games from ProMedia: Media Tarot for journalists, the “How far is it from News to Truth” map game, plus Crimea Raid and a quiz on the Crimean War from Crimea Chronicle.",
            "crh": "ProMedia oyunları: jurnalistler içün Media Tarot, «Haberlerden Doğrulıqqa ne qadar» harita oyunı, ayrıca Crimea Chronicle-dan «Qırım reydi» ve Qırım cenki aqqında kviz.",
        },
        "intro": {
            "uk": "Ігри для журналістів, команд і всіх, хто цікавиться медіа та історією. Деякі — жартома, деякі — про серйозне.",
            "en": "Games for journalists, teams and anyone interested in media and history. Some are just for fun, some are about serious things.",
            "crh": "Jurnalistler, komandalar ve mediya ile tarihqa meraqlı olğan er kes içün oyunlar. Bazıları — şaqa içün, bazıları — ciddiy şeyler aqqında.",
        },
        "blocks": [
            {
                "title": {"uk": "Ігри ПроМедіа", "en": "ProMedia games", "crh": "ProMedia oyunları"},
                "items": [
                    {
                        "key": "breaking",
                        "name": {"uk": "Breaking News"},
                        "text": {
                            "uk": "Пазл з історичних перших шпальт: «Титанік», перший супутник, убивство Кеннеді. Розбийте газету на друзки, складіть її назад і відкрийте наступний рівень.",
                        },
                        "img": "https://breaking.promedia.report/og-share.jpg",
                        "url": {"uk": "https://breaking.promedia.report/"},  # поки лише українською
                    },
                    {
                        "key": "tarot",
                        "name": {"uk": "Вероніка Феншуй", "en": "Media Tarot", "crh": "Media Tarot"},
                        "text": {
                            "uk": "Жартівливе таро для журналістів: витягніть карту й дізнайтеся, що чекає на вас у 2027 році. 22 аркани — медійні архетипи, від Стажера до Штучного інтелекту.",
                            "en": "A tongue-in-cheek tarot for journalists: draw a card and find out what 2027 has in store for you. The 22 arcana are media archetypes, from the Intern to Artificial Intelligence.",
                            "crh": "Jurnalistler içün şaqa taro: bir kart çekiñiz ve 2027 senesi sizni ne bekley — bilip alıñız. Oyun İngliz tilinde.",
                        },
                        "img": "https://tarot.promedia.report/img/og-share.jpg",
                        "url": {
                            "uk": "https://tarot.promedia.report/#uk",
                            "en": "https://tarot.promedia.report/#en",
                            "crh": "https://tarot.promedia.report/#en",
                        },
                    },
                    {
                        "key": "novyny-pravda",
                        "name": {"uk": "Скільки від Новин до Правди", "en": "How far is it from News to Truth", "crh": "Haberlerden Doğrulıqqa ne qadar"},
                        "text": {
                            "uk": "Гра на мапі України: оберіть одне із сіл Новини чи Новина й дізнайтеся, скільки кілометрів звідти до Правди — або до Видумки.",
                            "en": "A game on the map of Ukraine: pick a village called Novyny (News) and see how many kilometres it is to Pravda (Truth) — or to Vydumka (Fiction).",
                            "crh": "Ukrayina haritasında oyun: Novyny (Haberler) köylerinden birini saylañız ve andan Pravdağa (Doğrulıqqa) — yahut Vydumkağa (Uydurmağa) qaç kilometr olğanını bilip alıñız.",
                        },
                        "img": "https://news.promedia.report/img/news/novyna-znak-korosten-info.jpg",
                        "url": {
                            "uk": "https://news.promedia.report/article/vid-novyn-do-pravdy-mediini-sela",
                            "en": "https://news.promedia.report/en/article/vid-novyn-do-pravdy-mediini-sela",
                            "crh": "https://news.promedia.report/crh/article/vid-novyn-do-pravdy-mediini-sela",
                        },
                    },
                    # Санта — інструмент; в «Іграх» лишається до кінця зимових свят, потім прибрати (Андрій Яніцький, 23.12.2026).
                    {
                        "key": "santa",
                        "name": {"uk": "Таємний Санта"},
                        "text": {
                            "uk": "Безкоштовний онлайн-сервіс для анонімного обміну подарунками на зимові свята. Підходить командам, які працюють дистанційно.",
                        },
                        "img": "https://santa.promedia.report/social/santa-share-v1.png",
                        "url": {"uk": "https://santa.promedia.report/"},  # Санта — лише українською
                    },
                ],
            },
            {
                "title": {"uk": "Ігри від Crimea Chronicle", "en": "Games from Crimea Chronicle", "crh": "Crimea Chronicle oyunları"},
                "lead": {
                    "uk": "Crimea Chronicle — проєкт ГО «ПроМедіа» про новини та історію окупованого Криму.",
                    "en": "Crimea Chronicle is a ProMedia project covering the news and history of occupied Crimea.",
                    "crh": "Crimea Chronicle — işğal etilgen Qırımnıñ haberleri ve tarihı aqqında «ProMedia» İCT leyhası. Oyunlar İngliz tilinde.",
                },
                "items": [
                    {
                        "key": "crimea-raid",
                        "name": {"uk": "Кримський рейд", "en": "Crimea Raid", "crh": "Crimea Raid"},
                        "text": {
                            "uk": "Проведіть морський дрон крізь патрулі, міни й загородження до опори Керченського мосту. Далі — удар по складу боєприпасів, полювання на Чорноморський флот і висадка десанту. Чотири рівні, три рівні складності.",
                            "en": "Steer a sea drone through patrols, mines and booms to a pillar of the Kerch Bridge. Then a strike on an ammunition depot, a hunt for the Black Sea Fleet and a landing. Four levels, three difficulty settings.",
                            "crh": "Deñiz dronunı patrullerden, minalardan ve tosqunlardan Keriç köpüsiniñ tayanağına qadar alıp keliñiz. Dört seviye, üç zorluq derecesi.",
                        },
                        "img": "https://crimeachronicle.com/img/game-crimea-raid.svg",
                        "url": {
                            "uk": "https://crimeachronicle.com/games/crimea-raid/?l=uk",
                            "en": "https://crimeachronicle.com/games/crimea-raid/?l=en",
                            "crh": "https://crimeachronicle.com/games/crimea-raid/?l=en",
                        },
                    },
                    {
                        "key": "crimean-war-quiz",
                        "name": {"uk": "Квіз: Кримська війна", "en": "Quiz: the Crimean War", "crh": "Kviz: Qırım cenki"},
                        "text": {
                            "uk": "13 питань про війну 1853–1856 років, у якій Росія програла боротьбу за Крим: тонка червона лінія, атака легкої бригади, Флоренс Найтінгейл. Після кожної відповіді — коротка історія й архівні зображення.",
                            "en": "13 questions about the war of 1853–1856 in which Russia lost the fight for Crimea: the thin red line, the Charge of the Light Brigade, Florence Nightingale. Each answer comes with the story behind it and archive images.",
                            "crh": "1853–1856 senelerindeki cenk aqqında 13 sual: Rusiye bu cenkte Qırım içün küreşni ğayıp etti. Er cevaptan soñ — qısqa tarih ve arhiv resimleri.",
                        },
                        "img": "https://crimeachronicle.com/img/quiz/gibb-thin-red-line.webp",
                        "url": {
                            "uk": "https://crimeachronicle.com/games/crimean-war-quiz/?l=uk",
                            "en": "https://crimeachronicle.com/games/crimean-war-quiz/?l=en",
                            "crh": "https://crimeachronicle.com/games/crimean-war-quiz/?l=en",
                        },
                    },
                ],
            },
        ],
    },
}

CSS = """
:root{--ink:#0d0c5c;--ink2:#3d3d78;--muted:#6b6b93;--accent:#ffac33;--accent-d:#b36a00;--paper:#f5f2ea;--line:#e4e0d4;--wrap:1120px}
*{box-sizing:border-box}
body{margin:0;font-family:Montserrat,Arial,sans-serif;color:var(--ink);background:#fff;line-height:1.6;-webkit-font-smoothing:antialiased}
a{color:inherit}
.wrap{max-width:var(--wrap);margin:0 auto;padding:0 24px}
.hero{background:var(--ink);color:#fff;padding:72px 0 64px;position:relative;overflow:hidden}
.hero::after{content:"";position:absolute;right:-120px;top:-120px;width:380px;height:380px;border-radius:50%;border:52px solid rgba(255,172,51,.14)}
.hero .crumb{position:relative;z-index:1;margin:0 0 18px;font-size:13px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--accent)}
.hero .crumb a{text-decoration:none;color:rgba(255,255,255,.7)}.hero .crumb a:hover{color:#fff}
.hero h1{position:relative;z-index:1;margin:0;font-size:clamp(36px,5.4vw,60px);font-weight:800;line-height:1.1;letter-spacing:-.01em}
.hero p{position:relative;z-index:1;max-width:760px;margin:22px 0 0;font-size:clamp(17px,2vw,20px);color:rgba(255,255,255,.86)}
.block{padding:56px 0 8px}
.block:last-of-type{padding-bottom:72px}
.eyebrow{display:flex;align-items:center;gap:14px;margin:0 0 10px;font-size:13px;font-weight:800;letter-spacing:.16em;text-transform:uppercase}
.eyebrow::before{content:"";width:26px;height:3px;background:var(--accent);flex:none}
.eyebrow::after{content:"";flex:1;height:1px;background:var(--line)}
.lead{margin:0 0 6px;color:var(--ink2);max-width:760px}
.grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:24px;margin-top:22px}
.card{display:flex;flex-direction:column;background:#fff;border:1px solid var(--line);border-radius:6px;overflow:hidden;text-decoration:none;transition:box-shadow .2s,transform .2s}
.card:hover{box-shadow:0 10px 30px rgba(13,12,92,.12);transform:translateY(-2px)}
.card:focus-visible{outline:3px solid var(--accent);outline-offset:2px}
.cover{aspect-ratio:1200/630;background:var(--paper);overflow:hidden}
.cover img{display:block;width:100%;height:100%;object-fit:cover}
.body{display:flex;flex-direction:column;flex:1;padding:20px 22px 22px}
.card h3{margin:0 0 10px;font-size:21px;line-height:1.2;font-weight:800}
.card p{margin:0 0 18px;color:var(--ink2);font-size:15.5px}
.go{margin-top:auto;align-self:flex-start;display:inline-flex;align-items:center;gap:8px;padding:9px 16px;border-radius:999px;background:var(--accent);color:var(--ink);font-weight:800;font-size:14px}
.card:hover .go{background:var(--ink);color:#fff}
.host{display:block;margin:-4px 0 12px;font-size:12px;font-weight:700;letter-spacing:.04em;color:var(--muted)}
@media(max-width:640px){.hero{padding:48px 0 44px}.block{padding-top:40px}.grid{grid-template-columns:1fr;gap:18px}}
"""


def esc(s):
    return html.escape(s, quote=True)


def visible(item, lang):
    return lang in item["url"]


def pick(d, lang):
    return d.get(lang) or d.get("en") or d["uk"]


def host_label(url):
    from urllib.parse import urlparse
    return urlparse(url).hostname.replace("www.", "")


def render(hub_key, lang):
    hub = HUBS[hub_key]
    host = hub["host"]
    url = loc(host, lang)
    ui = UI[lang]
    main_home = "https://promedia.report" + ("/" if lang == "uk" else f"/{lang}/")
    alternates = "\n".join(
        f'<link rel="alternate" hreflang="{l}" href="{loc(host, l)}">' for l in LANGS
    ) + f'\n<link rel="alternate" hreflang="x-default" href="{loc(host, "uk")}">'
    blocks_html = []
    ld_items = []
    pos = 0
    for block in hub["blocks"]:
        items = [i for i in block["items"] if visible(i, lang)]
        if not items:
            continue
        cards = []
        for it in items:
            pos += 1
            href = it["url"][lang]
            name = pick(it["name"], lang)
            ld_items.append({"@type": "ListItem", "position": pos, "name": name, "url": href})
            cards.append(
                f'<a class="card" href="{esc(href)}" data-hub-item="{it["key"]}">'
                f'<div class="cover"><img src="{esc(it["img"])}" alt="" loading="lazy" decoding="async" width="1200" height="630"></div>'
                f'<div class="body"><h3>{esc(name)}</h3><span class="host">{esc(host_label(href))}</span>'
                f'<p>{esc(pick(it["text"], lang))}</p>'
                f'<span class="go">{esc(ui["play"] if hub_key == "games" else ui["open"])} →</span></div></a>'
            )
        head = f'<h2 class="eyebrow">{esc(pick(block["title"], lang))}</h2>' if block.get("title") else ""
        lead = f'<p class="lead">{esc(pick(block["lead"], lang))}</p>' if block.get("lead") else ""
        blocks_html.append(f'<section class="block"><div class="wrap">{head}{lead}<div class="grid">{"".join(cards)}</div></div></section>')
    title = hub["title"][lang]
    ld = {
        "@context": "https://schema.org",
        "@type": "CollectionPage",
        "name": title,
        "description": hub["description"][lang],
        "url": url,
        "inLanguage": lang,
        "isPartOf": {"@type": "WebSite", "name": "ProMedia", "url": "https://promedia.report/"},
        "publisher": {"@type": "Organization", "name": "ProMedia", "url": "https://promedia.report/"},
        "mainEntity": {"@type": "ItemList", "itemListElement": ld_items},
    }
    og_img = next(i["img"] for b in hub["blocks"] for i in b["items"] if visible(i, lang) and not i["img"].endswith(".svg"))
    return f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{esc(hub["metaTitle"][lang])}</title>
<meta name="description" content="{esc(hub["description"][lang])}">
<link rel="canonical" href="{url}">
{alternates}
<meta property="og:type" content="website">
<meta property="og:site_name" content="ProMedia">
<meta property="og:locale" content="{OG_LOCALE[lang]}">
<meta property="og:title" content="{esc(hub["metaTitle"][lang])}">
<meta property="og:description" content="{esc(hub["description"][lang])}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{esc(og_img)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="icon" href="https://news.promedia.report/favicon.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400..800&display=swap" rel="stylesheet">
<script async src="{SHELL}/promedia-analytics.js"></script>
<script type="application/ld+json">{json.dumps(ld, ensure_ascii=False)}</script>
<style>{CSS}</style>
<script>/(?:^|;\\s*)pm_theme=dark(?:;|$)/.test(document.cookie)&&document.write('<script src="https://news.promedia.report/js/promedia-theme.js"><\\/script>')</script></head>
<body>
<promedia-global-header></promedia-global-header>
<main>
<section class="hero"><div class="wrap">
<p class="crumb"><a href="{main_home}">ProMedia</a></p>
<h1>{esc(title)}</h1>
<p>{esc(hub["intro"][lang])}</p>
</div></section>
{"".join(blocks_html)}
</main>
<promedia-global-footer></promedia-global-footer>
<script defer src="{SHELL}/promedia-language-suggest.js"></script><script defer src="{SHELL}/promedia-global-shell.js"></script>
</body>
</html>
"""


def sitemap(hub_key):
    host = HUBS[hub_key]["host"]
    alts = "".join(
        f'\n    <xhtml:link rel="alternate" hreflang="{l}" href="{loc(host, l)}"/>' for l in LANGS
    ) + f'\n    <xhtml:link rel="alternate" hreflang="x-default" href="{loc(host, "uk")}"/>'
    urls = "".join(f"\n  <url>\n    <loc>{loc(host, l)}</loc>{alts}\n  </url>" for l in LANGS)
    return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">{urls}\n</urlset>\n'


def main():
    for key, hub in HUBS.items():
        out = os.path.join(ROOT, key, "public")
        for lang in LANGS:
            d = out if lang == "uk" else os.path.join(out, lang)
            os.makedirs(d, exist_ok=True)
            with open(os.path.join(d, "index.html"), "w", encoding="utf-8") as f:
                f.write(render(key, lang))
        with open(os.path.join(out, "sitemap.xml"), "w", encoding="utf-8") as f:
            f.write(sitemap(key))
        with open(os.path.join(out, "robots.txt"), "w", encoding="utf-8") as f:
            f.write(f"User-agent: *\nAllow: /\nSitemap: https://{hub['host']}/sitemap.xml\n")
        print("built", key)


if __name__ == "__main__":
    main()

# Список сторінок для спільного пошуку ProMedia збирається з цього файла: оновлюємо його одразу,
# щоб нова картка чи сторінка потрапляла в пошук без окремої команди.
import subprocess, sys
_gen = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "build-network-pages.py")
if os.path.exists(_gen):
    subprocess.run([sys.executable, _gen], check=True)
