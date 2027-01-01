import { escapeHtml, markdownToHtml, markdownToPlainText, inlineMarkdown } from "./markdown.js";
import { normalizeUkrainianQuotes, normalizeUkrainianTitle } from "./typography.js";
import { normalizePolish, normalizeFrench, normalizeJapanese } from "./translateLang.js";
import { PEOPLE, PEOPLE_SITE_URL } from "./people.js";
import { BRANDS, BRANDS_SITE_URL } from "./brands.js";
import { TTS } from "../data/tts-index.js";
import { STORIES } from "../data/stories.js";
import { BLOG_AUTHORS, BLOG_NAV_MIN, BLOG_SUBMISSIONS_OPEN, blogFor } from "../data/blogs.js";
import { deadlineBadgeText, isExpired, splitOpportunities } from "./opportunities.js";

// Версія статичних файлів: міняємо при оновленні CSS/JS, щоб телефони не тримали стару копію з кешу.
const ASSET_V = "20270101m2";

const LANGS = ["uk", "en", "crh", "de", "pl", "fr", "ja"];
// Мови, які перекладає ШІ (німецька з 26.11.2026, польська з 29.11.2026): без власного підпису — англійський.
const AI_LANGS = new Set(["de", "pl", "fr", "ja"]);

function pick(dict, lang) {
  if (dict && dict[lang] != null) return dict[lang];
  // Німецька (з 26.11.2026): якщо німецького підпису ще немає, краще англійський, ніж український.
  if (AI_LANGS.has(lang) && dict && dict.en != null) return dict.en;
  return dict.uk;
}

// Сусідні сайти мережі німецької версії поки не мають — туди ведемо англійською.
function extLang(lang) {
  return AI_LANGS.has(lang) ? "en" : lang;
}

// Мова — перший сегмент шляху, як на інших сайтах мережі: "" для uk,
// "/en" чи "/crh" для інших мов (/en/article/<slug>, /crh/?tag=…).
function langPrefix(lang) {
  return lang === "uk" ? "" : `/${lang}`;
}

const SITE_NAME = { uk: "Новини ПроМедіа", en: "ProMedia News", crh: "ProMedia haberleri", de: "ProMedia Nachrichten", pl: "Wiadomości ProMedia", fr: "Actualités ProMedia", ja: "ProMediaニュース" };
const SITE_TAGLINE = {
  uk: "Заяви від ГО «ПроМедіа», а також новини зі світу медіа, громадських організацій та комунікацій.",
  en: "Public statements, press releases and important updates from ProMedia NGO, along with news about communities, education, research and people working in media, civil society and communications.",
  crh: "ProMedia İCT'niñ beyanatları hem mediya, cemiyet teşkilâtları ve kommunikatsiyalar sahasındaki muhim haberleri.",
  de: "Stellungnahmen und Pressemitteilungen der NGO ProMedia sowie Nachrichten über Communitys, Bildung, Forschung und Menschen in Medien, Zivilgesellschaft und Kommunikation in der Ukraine.", pl: "Oświadczenia i komunikaty prasowe organizacji pozarządowej ProMedia oraz wiadomości o społecznościach, edukacji, badaniach i ludziach mediów, społeczeństwa obywatelskiego i komunikacji w Ukrainie.", fr: "Déclarations et communiqués de presse de l’ONG ProMedia, actualités sur les communautés, la formation, la recherche et les acteurs des médias, de la société civile et de la communication en Ukraine.", ja: "ウクライナのNGO「ProMedia」の声明とプレスリリース、そしてウクライナのメディア、市民社会、コミュニケーション分野のコミュニティ、教育、研究、人物に関するニュース。"
};
const SITE_EYEBROW = {
  uk: "Про журналістику та громадський активізм в Україні",
  en: "About journalism and civic activism in Ukraine",
  crh: "Ukrayinada jurnalistika hem içtimaiy aktivizm aqqında",
  de: "Über Journalismus und zivilgesellschaftliches Engagement in der Ukraine", pl: "O dziennikarstwie i zaangażowaniu obywatelskim w Ukrainie", fr: "Sur le journalisme et l’engagement citoyen en Ukraine", ja: "ウクライナのジャーナリズムと市民参加について"
};
const OG_LOCALE = { uk: "uk_UA", en: "en_US", crh: "crh_UA", de: "de_DE", pl: "pl_PL", fr: "fr_FR", ja: "ja_JP" };
const HTML_LOCALE_LABEL = { uk: "Мова / Language", en: "Мова / Language", crh: "Til / Language", de: "Sprache / Language", pl: "Język / Language", fr: "Langue / Language", ja: "言語 / Language" };
const LANG_BUTTON_LABEL = { uk: "UA", en: "EN", crh: "QT", de: "DE", pl: "PL", fr: "FR", ja: "JA" };
// «Анонс» об'єднано з «Можливостями» (рішення Андрія Яніцького, 12.12.2026): кнопка «Можливості» стоїть окремо, після «Усі».
const CATEGORIES = ["Ексклюзив", "Статті", "Новини", "Пресреліз"];
const DEFAULT_OG_IMAGE = "https://news.promedia.report/img/og-share.png";

const TAG_LABELS_EN = {
  "Перші шпальти": "Front covers",
  "Свідомі": "Svidomi", "Анастасія Бакуліна": "Anastasiia Bakulina",
  "Олексій Набожняк": "Oleksii Nabozhniak",
  "Оксана Бровко": "Oksana Brovko",
  "Олег Деренюга": "Oleh Dereniuha",
  "розпізнавання облич": "facial recognition",
  "Держкіно": "Ukrainian State Film Agency",
  "Андрій Халпахчі": "Andrii Khalpakhchi",
  "Сімона Бауманн": "Simone Baumann",
  "Андрій Осіпов": "Andrii Osipov",
  "Міжнародний фонд «Відродження»": "International Renaissance Foundation",
  "Барбара Стенвік": "Barbara Stanwyck",
  "Кетрін Гепберн": "Katharine Hepburn",
  "Спенсер Трейсі": "Spencer Tracy",
  "Білл Форсайт": "Bill Forsyth",
  "Білл Мюррей": "Bill Murray",
  "Кейт Вінслет": "Kate Winslet",
  "Едді Мерфі": "Eddie Murphy",
  "Ден Екройд": "Dan Aykroyd",
  "Ленні Брюс": "Lenny Bruce",
  "Пол Саймон": "Paul Simon",
  "Арт Ґарфанкел": "Art Garfunkel",
  "Чарлі О'Доннелл": "Charlie O'Donnell",
  "Жак Оффенбах": "Jacques Offenbach",
  "Йоганн Штраус-син": "Johann Strauss II",
  "Лоуренс Бейтлер": "Lawrence Beitler",
  "Абель Міропол": "Abel Meeropol",
  "Біллі Голідей": "Billie Holiday",
  "Джо Мік": "Joe Meek",
  "Джон Леннон": "John Lennon",
  "Девід Кросбі": "David Crosby",
  "Ніл Янг": "Neil Young",
  "Девід Б'янкуллі": "David Bianculli",
  "Боб Ґелдоф": "Bob Geldof",
  "Тревор Горн": "Trevor Horn",
  "Джефф Даунс": "Geoff Downes",
  "Брюс Вуллі": "Bruce Woolley",
  "Дон Генлі": "Don Henley",
  "Джон Белуші": "John Belushi",
  "Наталі Вуд": "Natalie Wood",
  "Сюзанна Вега": "Suzanne Vega",
  "Вільям Голден": "William Holden",
  "Карлгайнц Бранденбург": "Karlheinz Brandenburg",
  "Андрій Хливнюк": "Andriy Khlyvnyuk",
  "Девід Гілмор": "David Gilmour",
  "Нік Мейсон": "Nick Mason",
  "Вірджинія О'Генлон": "Virginia O'Hanlon",
  "Френсіс Фарселлус Черч": "Francis Pharcellus Church",
  "Любов Цибульська": "Liubov Tsybulska",
  "тварини": "animals",
  "Вокс Україна": "Vox Ukraine",
  "Лукас Грейвс": "Lucas Graves", "Набіла Шаббір": "Nabeelah Shabbir", "Джеймс Гамільтон": "James Hamilton", "Тед Мезерлі": "Ted Matherly", "Бред Грінвуд": "Brad Greenwood", "підзвітність": "accountability", "публічні закупівлі": "public procurement",
  "Ольга Тищук-Вольська": "Olha Tyshchuk-Volska",
  "Комісія з журналістської етики": "Commission on Journalistic Ethics", "суди": "courts",
  "новинні пустелі": "news deserts",
  "Пенні Абернаті": "Penny Abernathy",
  "Меган Рубадо": "Meghan Rubado",
  "Джей Дженнінгс": "Jay Jennings",
  "Фонд розвитку медіа": "Media Development Foundation",
  "Тисячовесна": "Tysiachovesna",
  "історія": "history",
  "ОУН": "OUN", "Степан Бандера": "Stepan Bandera", "Роман Шухевич": "Roman Shukhevych", "Богдан Чайківський": "Bohdan Chaikivskyi", "Діло": "Dilo", "Фама": "Fama", 
  "ЦПД": "CCD", "мережа «Правда»": "the Pravda network", "нові медіа": "new media",
  "Ґледіс Тейбер": "Gladys Taber",
  "Оскар Зета Акоста": "Oscar Zeta Acosta",
  "лижі": "skiing", "Артур Конан Дойл": "Arthur Conan Doyle", "Ернест Гемінґвей": "Ernest Hemingway", "Арнольд Лунн": "Arnold Lunn", "Ієн Флемінґ": "Ian Fleming",
  "Гаррі Поттер": "Harry Potter", "Джоан Роулінг": "J. K. Rowling", "таблоїди": "tabloids", "Ірина Данилович": "Iryna Danylovych", "Віктор Морозов": "Viktor Morozov",
  "гонзо-журналістика": "gonzo journalism", "Гантер Томпсон": "Hunter S. Thompson", "Роман Вінтонів": "Roman Vintoniv", "Богдан Кутєпов": "Bohdan Kutiepov", "Тетяна Коробова": "Tetiana Korobova", "Роман Скрипін": "Roman Skrypin",
  "Індія": "India", "Боллівуд": "Bollywood", "сценаристи": "screenwriters", "Пріям Сінха": "Priyam Sinha", "Сміт Мехта": "Smith Mehta",
  "Ліван": "Lebanon", "зниклі безвісти": "missing persons", "безкарність": "impunity",
  "креатори": "creators",
  "захист джерел": "source protection",
  "Ольга Руденко": "Olga Rudenko", "тиск на медіа": "pressure on media", "демократія": "democracy", "Слов'янськ": "Sloviansk", "стримінг": "streaming", "Європейська мовна спілка": "European Broadcasting Union", "колабораціонізм": "collaborationism", "окупація": "occupation", "Луганщина": "Luhansk region", "Білий дім": "White House",
  "Різдвяні історії": "Christmas stories",
  "Різдвяні історії 1/6": "Christmas stories 1/6",
  "Різдвяні історії 2/6": "Christmas stories 2/6",
  "Різдвяні історії 3/6": "Christmas stories 3/6",
  "Різдвяні історії 4/6": "Christmas stories 4/6",
  "Різдвяні історії 5/6": "Christmas stories 5/6",
  "Різдвяні історії 6/6": "Christmas stories 6/6",
  "Різдвяні історії 1/7": "Christmas stories 1/7",
  "Різдвяні історії 2/7": "Christmas stories 2/7",
  "Різдвяні історії 3/7": "Christmas stories 3/7",
  "Різдвяні історії 4/7": "Christmas stories 4/7",
  "Різдвяні історії 5/7": "Christmas stories 5/7",
  "Різдвяні історії 6/7": "Christmas stories 6/7",
  "Різдвяні історії 7/7": "Christmas stories 7/7",
  "Різдвяні історії 1/9": "Christmas stories 1/9",
  "Різдвяні історії 2/9": "Christmas stories 2/9",
  "Різдвяні історії 3/9": "Christmas stories 3/9",
  "Різдвяні історії 4/9": "Christmas stories 4/9",
  "Різдвяні історії 5/9": "Christmas stories 5/9",
  "Різдвяні історії 6/9": "Christmas stories 6/9",
  "Різдвяні історії 7/9": "Christmas stories 7/9",
  "Різдвяні історії 8/9": "Christmas stories 8/9",
  "Різдвяні історії 9/9": "Christmas stories 9/9",
  "Різдвяні історії 1/10": "Christmas stories 1/10",
  "Різдвяні історії 2/10": "Christmas stories 2/10",
  "Різдвяні історії 3/10": "Christmas stories 3/10",
  "Різдвяні історії 4/10": "Christmas stories 4/10",
  "Різдвяні історії 5/10": "Christmas stories 5/10",
  "Різдвяні історії 6/10": "Christmas stories 6/10",
  "Різдвяні історії 7/10": "Christmas stories 7/10",
  "Різдвяні історії 8/10": "Christmas stories 8/10",
  "Різдвяні історії 9/10": "Christmas stories 9/10",
  "Різдвяні історії 10/10": "Christmas stories 10/10",
  "Різдвяні історії 1/11": "Christmas stories 1/11",
  "Різдвяні історії 2/11": "Christmas stories 2/11",
  "Різдвяні історії 3/11": "Christmas stories 3/11",
  "Різдвяні історії 4/11": "Christmas stories 4/11",
  "Різдвяні історії 5/11": "Christmas stories 5/11",
  "Різдвяні історії 6/11": "Christmas stories 6/11",
  "Різдвяні історії 7/11": "Christmas stories 7/11",
  "Різдвяні історії 8/11": "Christmas stories 8/11",
  "Різдвяні історії 9/11": "Christmas stories 9/11",
  "Різдвяні історії 10/11": "Christmas stories 10/11",
  "Різдвяні історії 11/11": "Christmas stories 11/11",
  "Різдвяні історії 1/13": "Christmas stories 1/13",
  "Різдвяні історії 2/13": "Christmas stories 2/13",
  "Різдвяні історії 3/13": "Christmas stories 3/13",
  "Різдвяні історії 4/13": "Christmas stories 4/13",
  "Різдвяні історії 5/13": "Christmas stories 5/13",
  "Різдвяні історії 6/13": "Christmas stories 6/13",
  "Різдвяні історії 7/13": "Christmas stories 7/13",
  "Різдвяні історії 8/13": "Christmas stories 8/13",
  "Різдвяні історії 9/13": "Christmas stories 9/13",
  "Різдвяні історії 10/13": "Christmas stories 10/13",
  "Різдвяні історії 11/13": "Christmas stories 11/13",
  "Різдвяні історії 12/13": "Christmas stories 12/13",
  "Різдвяні історії 13/13": "Christmas stories 13/13",
  "Різдвяні історії 1/14": "Christmas stories 1/14",
  "Різдвяні історії 2/14": "Christmas stories 2/14",
  "Різдвяні історії 3/14": "Christmas stories 3/14",
  "Різдвяні історії 4/14": "Christmas stories 4/14",
  "Різдвяні історії 5/14": "Christmas stories 5/14",
  "Різдвяні історії 6/14": "Christmas stories 6/14",
  "Різдвяні історії 7/14": "Christmas stories 7/14",
  "Різдвяні історії 8/14": "Christmas stories 8/14",
  "Різдвяні історії 9/14": "Christmas stories 9/14",
  "Різдвяні історії 10/14": "Christmas stories 10/14",
  "Різдвяні історії 11/14": "Christmas stories 11/14",
  "Різдвяні історії 12/14": "Christmas stories 12/14",
  "Різдвяні історії 13/14": "Christmas stories 13/14",
  "Різдвяні історії 14/14": "Christmas stories 14/14",
  "Південна Корея": "South Korea", "Північна Корея": "North Korea", "цензура": "censorship", "кримськотатарські медіа": "Crimean Tatar media", "Терджиман": "Terciman",
  "Нова пошта": "Nova Poshta", "торговельні марки": "trademarks", "брендинг": "branding",
  "дипфейки": "deepfakes",
  "кіно": "film",
  "Італія": "Italy", "Греція": "Greece",
  "Австрія": "Austria",
  "відеоподкасти": "video podcasts",
  "Громадське радіо": "Hromadske Radio",
  "Українське Радіо": "Ukrainian Radio",
  "Іван Магуряк": "Ivan Mahuriak",
  "гендерна рівність": "gender equality",
  "розсилки": "newsletters",
  "Євген Чикаленко": "Yevhen Chykalenko", "Симон Петлюра": "Symon Petliura", "Сергій Єфремов": "Serhii Yefremov", "Борис Грінченко": "Borys Hrinchenko", "Михайло Грушевський": "Mykhailo Hrushevskyi", "МУР": "MUR",
  "слово року": "word of the year", "Оксфорд": "Oxford", "Каспер Ґратвол": "Casper Grathwohl", "Марк Альфано": "Mark Alfano", "Міхал Клінцевич": "Michał Klincewicz",
  "культура пам'яті": "culture of memory", "військові поховання": "military burials", "Квіти на Марсовому": "Flowers on the Field of Mars",
  "Центр протидії корупції": "Anti-Corruption Action Centre",
  "професія журналіста": "journalism as a profession", "зарплати": "salaries", "довіра до медіа": "trust in media", "вигорання": "burnout", "кадрова криза": "staff shortages", "Накипіло": "Nakipelo",
  "Європейська федерація журналістів": "European Federation of Journalists", "Комітет захисту журналістів": "Committee to Protect Journalists", "НСЖУ": "NUJU", "журналістські організації": "journalists' organisations",
  "подкасти": "podcasts", "Педро Паскаль": "Pedro Pascal",
  "мистецтво": "art", "Jam Factory": "Jam Factory",
  "бронювання": "mobilisation exemptions", "критичність": "critical enterprise status", "NV": "NV", "Ґвара Медіа": "Gwara Media", "Белсат": "Belsat", "Вікімедіа Україна": "Wikimedia Ukraine",
  "Crimea Chronicle": "Crimea Chronicle",
  "Слідство.Інфо": "Slidstvo.Info",
  "Крим": "Crimea",
  "кримські татари": "Crimean Tatars",
  "Керченський міст": "Kerch Bridge",
  "ігри": "games",
  "громадське мовлення": "public broadcasting",
  "Дональд Трамп": "Donald Trump",
  "Непал": "Nepal",
  "Казахстан": "Kazakhstan",
  "Іран": "Iran",
  "телебачення": "television",
  "супутникове телебачення": "satellite TV",
  "алгоритми": "algorithms",
  "медіатеорія": "media theory",
  "Маршалл Маклюен": "Marshall McLuhan",
  "Кетрін Гейлз": "Katherine Hayles",
  "Ранія Дафалла": "Rania Dafalla",
  "Гада Саліх": "Ghada Salih",
  "Халед Гамаль": "Khaled Gamal",
  "Джонатан Гайдт": "Jonathan Haidt",
  "наука": "science",
  "смартфони": "smartphones",
  "СБУ": "SBU",
  "РНБО": "NSDC",
  "критична інфраструктура": "critical infrastructure",
  "Україна Online": "Ukraina Online",
  "анонімні канали": "anonymous channels",
  "журналістки": "women journalists",
  "Буркіна-Фасо": "Burkina Faso",
  "Африка": "Africa",
  "Туреччина": "Turkey",
  "В'єтнам": "Vietnam",
  "Тайвань": "Taiwan",
  "Китай": "China",
  "погрози журналістам": "threats to journalists",
  "Рівне": "Rivne",
  "законодавство": "legislation",
  "азартні ігри": "gambling",
  "модель членства": "membership model",
  "прозорість медіа": "media transparency",
  "ІМІ": "IMI (Institute of Mass Information)",
  "Франція": "France",
  "Австралія": "Australia",
  "Єгипет": "Egypt",
  "платформи": "platforms",
  "журналістська етика": "journalism ethics",
  "ліцензування контенту": "content licensing",
  "міжнародна журналістика": "international journalism",
  "Наталія Левочко": "Nataliia Levochko",
  "УКУ": "UCU (Ukrainian Catholic University)",
  "медіастатистика": "media statistics",
  "книги": "books",
  "журналісти": "journalists",
  "ШІ": "AI",
  "вступна кампанія 2026": "2026 admissions",
  "автоматизація": "automation",
  "музика": "music",
  "розслідування": "investigations",
  "Донбас Медіа Форум": "Donbas Media Forum",
  "ейджизм": "ageism",
  "права людини": "human rights",
  "медіаринок": "media market",
  "відкриті дані": "open data",
  "медіадослідження": "media research",
  "Харків": "Kharkiv",
  "події": "events",
  "локальний бізнес": "local business",
  "посібник": "guide",
  "статистика": "statistics",
  "інвестиції": "investment",
  "фондовий ринок": "stock market",
  "сатира": "satire",
  "реклама": "advertising",
  "конспірологія": "conspiracy theories",
  "наукова комунікація": "science communication",
  "журналістика даних": "data journalism",
  "Сербія": "Serbia",
  "Александар Вучич": "Aleksandar Vučić",
  "економічна журналістика": "economic journalism",
  "Prozorro": "Prozorro",
  "Центр Мєрошевського": "Mieroszewski Centre",
  "Польща": "Poland",
  "Латвія": "Latvia", "Литва": "Lithuania", "Естонія": "Estonia", "Ерік Роозе": "Erik Roose", "Аніта Брауна": "Anita Brauna", "Моніка Гарбачаускайте-Будрене": "Monika Garbačiauskaitė-Budrienė", "Рута Путнікене": "Rūta Putnikienė",
  "Олена Граждан": "Olena Hrazhdan",
  "Юлія Самаєва": "Yuliia Samaieva",
  "Гліб Вишлінський": "Hlib Vyshlinskyi",
  "Томаш Фіала": "Tomáš Fiala",
  "DELTA": "DELTA",
  "оборонні технології": "defence technology",
  "Міністерство оборони": "Ministry of Defence",
  "Texty.org.ua": "Texty.org.ua",
  "Олексій Ткаченко": "Oleksii Tkachenko",
  "цифровізація": "digitalisation",
  "Збройні сили України": "Armed Forces of Ukraine",
  "Німеччина": "Germany",
  "Норвегія": "Norway",
  "Тар'єй Гілбрант": "Tarjei Gilbrant", "Йоже Мартін Рожанец": "Jože Martin Rožanec",
  "Кропивницький": "Kropyvnytskyi",
  "Доступ. Медіа": "Dostup.Media",
  "документальне кіно": "documentary film",
  "Чорнобиль": "Chornobyl",
  "Ольга Черних": "Olha Chernykh",
  "релігія": "religion",
  "капелани": "chaplains",
  "комунікації": "communications",
  "фіксери": "fixers",
  "Атлас медіа": "Media Atlas",
  "реєстр медіа": "media register",
  "Нацрада": "National Council on Television and Radio",
  "Чехія": "Czech Republic",
  "Киргизстан": "Kyrgyzstan",
  "соцмережі": "social media",
  "месенджери": "messaging apps",
  "суспільні медіа": "public service media",
  "свобода медіа": "media freedom",
  "Вечірничок": "Večerníček",
  "відеоігри": "video games",
  "медіабізнес": "media business",
  "НАБУ": "NABU (National Anti-Corruption Bureau)",
  "НБУ": "National Bank of Ukraine",
  "Мінцифри": "Ministry of Digital Transformation",
  "цифрова доступність": "digital accessibility",
  "інклюзія": "inclusion",
  "люди з інвалідністю": "people with disabilities",
  "САП": "SAPO (Anti-Corruption Prosecutor's Office)",
  "антикорупція": "anti-corruption",
  "підзвітність влади": "government accountability",
  "Мідас": "Operation Midas",
  "Карфаген": "Carthage",
  "ПроМедіа": "ProMedia",
  "Швейцарія": "Switzerland",
  "банківська таємниця": "banking secrecy",
  "Таємний Санта": "Secret Santa",
  "бізнес-моделі медіа": "media business models",
  "Українська правда": "Ukrainska Pravda",
  "пейвол": "paywall",
  "Андрій Боборикін": "Andrii Boborykin",
  "Можливості": "Opportunities",
  "навчання": "training",
  "публічні фінанси": "public finance",
  "відновлення": "recovery",
  "вотчдоги": "watchdogs",
  "Львів": "Lviv",
  "стипендії": "fellowships",
  "гранти": "grants", "коворкінг": "coworking", "релокація": "relocation", "вакансії": "jobs", "фриланс": "freelance",
  "SLAPP": "SLAPP",
  "Грузія": "Georgia",
  "Руставі 2": "Rustavi 2",
  "Імеді": "Imedi",
  "Мтаварі": "Mtavari",
  "премії": "awards",
  "Європейська премія преси": "European Press Prize",
  "Нідерланди": "Netherlands",
  "комунальні медіа": "municipal media",
  "Війна в об'єктиві": "War Through the Lens",
  "історія журналістики": "history of journalism",
  "воєнна журналістика": "war journalism",
  "фотожурналістика": "photojournalism",
  "ЄС": "EU",
  "євроінтеграція": "European integration",
  "реформи": "reforms",
  "податки": "taxes",
  "Центр економічної стратегії": "Centre for Economic Strategy",
  "санкції": "sanctions",
  "дезінформація": "disinformation",
  "Гагаузія": "Gagauzia",
  "Молдова": "Moldova",
  "вибори": "elections",
  "ультраправі": "far right",
  "боти": "bots",
  "пропаганда": "propaganda",
  "мова ворожнечі": "hate speech",
  "Росія": "Russia",
  "Рідний край (Верхній Рогачик)": "Ridnyi Krai (Verkhnii Rohachyk)",
  "ФСБ": "FSB",
  "Яндекс": "Yandex",
  "свобода слова": "freedom of speech",
  "регулювання платформ": "platform regulation",
  "Близький Схід": "Middle East",
  "Одеса": "Odesa",
  "Миколаїв": "Mykolaiv",
  "Суми": "Sumy",
  "Революція Гідності": "Revolution of Dignity",
  "Премія імені Георгія Ґонґадзе": "Georgiy Gongadze Prize",
  "медіа і бізнес": "media and business",
  "регіональні медіа": "regional media", "Тетяна Жук": "Tetiana Zhuk", "Євгенія Ферлій": "Yevheniia Ferlii", "Марія Туряниця": "Mariia Turianytsia", "Росана Тужанська": "Rosana Tuzhanska",
  "Перший міський": "Pershyi Miskyi (Odesa TV)",
  "Репортери без кордонів": "Reporters Without Borders",
  "IFRUM": "IFRUM",
  "Луїза Аллюен Біше": "Louise Alluin Bichet",
  "Мексика": "Mexico",
  "Куба": "Cuba",
  "Коста-Рика": "Costa Rica",
  "державна підтримка медіа": "state support for media",
  "прифронтові медіа": "frontline media",
  "Мінкульт": "Ministry of Culture",
  "телемарафон": "TV marathon",
  "профспілки": "trade unions",
  "Пресреліз": "Press release",
  "Анонс": "Announcement",
  "Київ": "Kyiv",
  "медіа й бізнес": "media and business",
  "Ексклюзив": "Exclusive",
  "Блоги": "Blogs",
  "Заяви": "Statements",
  "Новини": "News",
  "Статті": "Articles",
  "освіта": "education",
  "журналістська освіта": "journalism education",
  "вступ": "admissions",
  "рейтинг журфаків": "journalism schools ranking",
  "українські медіа": "Ukrainian media",
  "війна": "war",
  "безпека журналістів": "journalist safety",
  "тактична медицина": "tactical medicine",
  "ОБСЄ": "OSCE",
  "свобода мирних зібрань": "freedom of peaceful assembly",
  "Мін'юст": "Ministry of Justice",
  "Мапа рекомендованих медіа": "Map of Recommended Media",
  "Детектор медіа": "Detector Media",
  "екологічна журналістика": "environmental journalism",
  "ЮНЕСКО": "UNESCO",
  "Рубрика": "Rubryka",
  "дослідження": "research",
  "медіаграмотність": "media literacy",
  "штучний інтелект": "artificial intelligence",
  "цифровий суверенітет": "digital sovereignty",
  "24 Канал": "24 Kanal",
  "дані": "data",
  "медіаспільноти": "media communities",
  "Львівський медіафорум": "Lviv Media Forum",
  "Вікно Відновлення": "Vikno Vidnovlennia",
  "стійкість медіа": "media resilience",
  "державні комунікації": "public communications",
  "суспільство": "society",
  "військова реформа": "military reform",
  "інтерв’ю": "interview",
  "студенти": "students",
  "Україна": "Ukraine",
  "Японія": "Japan",
  "Данія": "Denmark",
  "медійні спільноти": "media communities",
  "локальні медіа": "local media",
  "карта спільнот": "community map",
  "медіаправо": "media law",
  "Верховна Рада": "Verkhovna Rada",
  "доступ журналістів": "journalist access",
  "парламент": "parliament",
  "фактчекінг": "fact-checking",
  "інфлюенсери": "influencers",
  "медійні стартапи": "news start-ups",
  "альтернативні медіа": "alternative media",
  "корпоративна журналістика": "corporate journalism",
  "журналістські розслідування": "investigative journalism",
  "ІРРП": "RPDI",
  "Суспільне": "Suspilne",
  "Євробачення": "Eurovision",
  "Нацвідбір 2027": "Vidbir 2027",
  "державний бюджет": "state budget",
  "медіаполітика": "media policy",
  "незалежні медіа": "independent media",
  "членство": "membership",
  "Велика Британія": "United Kingdom",
  "Чернігів": "Chernihiv",
  "Індонезія": "Indonesia",
  "авторське право": "copyright",
  "Канада": "Canada",
  "місцеві медіа": "local media",
  "фінансування медіа": "media funding",
  "книжки": "books",
  "дрони": "drones",
  "Білорусь": "Belarus",
  "політв'язні": "political prisoners",
  "цифрова безпека": "digital security",
  "Наука про медіа": "Media Science",
  "фриланс": "freelancing",
  "умови праці": "working conditions",
  "США": "United States",
  "Джулія Ангвін": "Julia Angwin",
  "власність медіа": "media ownership",
  "редакційна незалежність": "editorial independence",
  "Ілон Маск": "Elon Musk",
  "Джефф Безос": "Jeff Bezos",
  "бойкоти": "boycotts",
  "PEN America": "PEN America",
  "Український ПЕН": "PEN Ukraine",
  "Газа": "Gaza",
  "Ізраїль": "Israel",
  "етика журналістики": "journalism ethics",
  "редакційні стандарти": "editorial standards",
  "анонімні джерела": "anonymous sources",
  "фандоми": "fandoms",
  "кібербулінг": "cyberbullying",
  "Дінау Менгесту": "Dinaw Mengestu",
  "Маша Гессен": "Masha Gessen",
  "Юрій Винничук": "Yuriy Vynnychuk",
  "шпигунські програми": "spyware",
  "Міжнародна федерація журналістів": "International Federation of Journalists",
  "Зуліана Лайнес": "Zuliana Lainez",
  "Ентоні Белланже": "Anthony Bellanger",
  "Танасіс Кукакіс": "Thanasis Koukakis",
  "Ельсі Муфаррідж": "Elsy Moufarrej",
  "Амаль Халіль": "Amal Khalil",
  "ретрити": "retreats",
  "психологічна підтримка": "psychological support",
  "Карпати": "Carpathians",
  "Локальна історія": "Local History",
  "бібліотеки": "libraries",
  "Віталій Ляска": "Vitalii Liaska"
};

// Crimean Tatar interface labels use the modern Latin orthography and the shared
// editorial terminology standard. Content translations receive a separate source-based check.
const TAG_LABELS_CRH = {
  "Свідомі": "Svidomi", "Анастасія Бакуліна": "Anastasiia Bakulina",
  "Олексій Набожняк": "Oleksii Nabozhniak",
  "Оксана Бровко": "Oksana Brovko",
  "Олег Деренюга": "Oleh Dereniuha",
  "розпізнавання облич": "yüz tanıma",
  "Держкіно": "Derjkino",
  "Андрій Халпахчі": "Andrii Khalpakhchi",
  "Сімона Бауманн": "Simone Baumann",
  "Андрій Осіпов": "Andrii Osipov",
  "Міжнародний фонд «Відродження»": "«Vidrodjennâ» halqara fondu",
  "Барбара Стенвік": "Barbara Stanwyck",
  "Кетрін Гепберн": "Katharine Hepburn",
  "Спенсер Трейсі": "Spencer Tracy",
  "Білл Форсайт": "Bill Forsyth",
  "Білл Мюррей": "Bill Murray",
  "Кейт Вінслет": "Kate Winslet",
  "Едді Мерфі": "Eddie Murphy",
  "Ден Екройд": "Dan Aykroyd",
  "Ленні Брюс": "Lenny Bruce",
  "Пол Саймон": "Paul Simon",
  "Арт Ґарфанкел": "Art Garfunkel",
  "Чарлі О'Доннелл": "Charlie O'Donnell",
  "Жак Оффенбах": "Jacques Offenbach",
  "Йоганн Штраус-син": "Johann Strauss II",
  "Лоуренс Бейтлер": "Lawrence Beitler",
  "Абель Міропол": "Abel Meeropol",
  "Біллі Голідей": "Billie Holiday",
  "Джо Мік": "Joe Meek",
  "Джон Леннон": "John Lennon",
  "Девід Кросбі": "David Crosby",
  "Ніл Янг": "Neil Young",
  "Девід Б'янкуллі": "David Bianculli",
  "Боб Ґелдоф": "Bob Geldof",
  "Тревор Горн": "Trevor Horn",
  "Джефф Даунс": "Geoff Downes",
  "Брюс Вуллі": "Bruce Woolley",
  "Дон Генлі": "Don Henley",
  "Джон Белуші": "John Belushi",
  "Наталі Вуд": "Natalie Wood",
  "Сюзанна Вега": "Suzanne Vega",
  "Вільям Голден": "William Holden",
  "Карлгайнц Бранденбург": "Karlheinz Brandenburg",
  "Андрій Хливнюк": "Andriy Khlyvnyuk",
  "Девід Гілмор": "David Gilmour",
  "Нік Мейсон": "Nick Mason",
  "Вірджинія О'Генлон": "Virginia O'Hanlon",
  "Френсіс Фарселлус Черч": "Francis Pharcellus Church",
  "Любов Цибульська": "Lübov Tsıbulska",
  "тварини": "hayvanlar",
  "Вокс Україна": "Vox Ukraine",
  "Лукас Грейвс": "Lucas Graves", "Набіла Шаббір": "Nabeelah Shabbir", "Джеймс Гамільтон": "James Hamilton", "Тед Мезерлі": "Ted Matherly", "Бред Грінвуд": "Brad Greenwood", "підзвітність": "hesap berüvçilik", "публічні закупівлі": "umumiy satın aluvlar",
  "Ольга Тищук-Вольська": "Olha Tyshchuk-Volska",
  "Комісія з журналістської етики": "Jurnalist etikası komissiyası", "суди": "mahkemeler",
  "новинні пустелі": "haber çölleri",
  "Пенні Абернаті": "Penny Abernathy",
  "Меган Рубадо": "Meghan Rubado",
  "Джей Дженнінгс": "Jay Jennings",
  "Фонд розвитку медіа": "Mediya İnkişaf Fondu",
  "Тисячовесна": "Tysiachovesna",
  "історія": "tarih",
  "ОУН": "OUN", "Степан Бандера": "Stepan Bandera", "Роман Шухевич": "Roman Şuheviç", "Богдан Чайківський": "Bogdan Çaykivskıy", "Діло": "Dilo", "Фама": "Fama", 
  "ЦПД": "Dezinformatsiyağa qarşı mubareze merkezi", "мережа «Правда»": "«Pravda» şebekesi", "нові медіа": "yañı mediyalar",
  "Ґледіс Тейбер": "Gladys Taber",
  "Оскар Зета Акоста": "Oscar Zeta Acosta",
  "лижі": "çañğı", "Артур Конан Дойл": "Arthur Conan Doyle", "Ернест Гемінґвей": "Ernest Hemingway", "Арнольд Лунн": "Arnold Lunn", "Ієн Флемінґ": "Ian Fleming",
  "Гаррі Поттер": "Harry Potter", "Джоан Роулінг": "J. K. Rowling", "таблоїди": "tabloidler", "Ірина Данилович": "Iryna Danylovych", "Віктор Морозов": "Viktor Morozov",
  "гонзо-журналістика": "gonzo jurnalistikası", "Гантер Томпсон": "Hunter S. Thompson", "Роман Вінтонів": "Roman Vintoniv", "Богдан Кутєпов": "Bohdan Kutiepov", "Тетяна Коробова": "Tetiana Korobova", "Роман Скрипін": "Roman Skrypin",
  "Індія": "Hindistan", "Боллівуд": "Bollivud", "сценаристи": "ssenaristler", "Пріям Сінха": "Priyam Sinha", "Сміт Мехта": "Smith Mehta",
  "Ліван": "Lübnan", "зниклі безвісти": "ğayıp olğanlar", "безкарність": "cezasızlıq",
  "креатори": "kreatorlar",
  "захист джерел": "menbalarnı qorçalav",
  "Ольга Руденко": "Olga Rudenko", "тиск на медіа": "mediyağa basqı", "демократія": "demokratiya", "Слов'янськ": "Slovyansk", "стримінг": "striming", "Європейська мовна спілка": "Avropa Yayın Birligi", "колабораціонізм": "kollaboratsionizm", "окупація": "işğal", "Луганщина": "Luhansk vilâyeti", "Білий дім": "Beyaz Ev",
  "Перші шпальти": "Birinci saifeler",
  "Різдвяні історії": "Milad hikâyeleri",
  "Різдвяні історії 1/6": "Milad hikâyeleri 1/6",
  "Різдвяні історії 2/6": "Milad hikâyeleri 2/6",
  "Різдвяні історії 3/6": "Milad hikâyeleri 3/6",
  "Різдвяні історії 4/6": "Milad hikâyeleri 4/6",
  "Різдвяні історії 5/6": "Milad hikâyeleri 5/6",
  "Різдвяні історії 6/6": "Milad hikâyeleri 6/6",
  "Різдвяні історії 1/7": "Milad hikâyeleri 1/7",
  "Різдвяні історії 2/7": "Milad hikâyeleri 2/7",
  "Різдвяні історії 3/7": "Milad hikâyeleri 3/7",
  "Різдвяні історії 4/7": "Milad hikâyeleri 4/7",
  "Різдвяні історії 5/7": "Milad hikâyeleri 5/7",
  "Різдвяні історії 6/7": "Milad hikâyeleri 6/7",
  "Різдвяні історії 7/7": "Milad hikâyeleri 7/7",
  "Різдвяні історії 1/9": "Milad hikâyeleri 1/9",
  "Різдвяні історії 2/9": "Milad hikâyeleri 2/9",
  "Різдвяні історії 3/9": "Milad hikâyeleri 3/9",
  "Різдвяні історії 4/9": "Milad hikâyeleri 4/9",
  "Різдвяні історії 5/9": "Milad hikâyeleri 5/9",
  "Різдвяні історії 6/9": "Milad hikâyeleri 6/9",
  "Різдвяні історії 7/9": "Milad hikâyeleri 7/9",
  "Різдвяні історії 8/9": "Milad hikâyeleri 8/9",
  "Різдвяні історії 9/9": "Milad hikâyeleri 9/9",
  "Різдвяні історії 1/10": "Milad hikâyeleri 1/10",
  "Різдвяні історії 2/10": "Milad hikâyeleri 2/10",
  "Різдвяні історії 3/10": "Milad hikâyeleri 3/10",
  "Різдвяні історії 4/10": "Milad hikâyeleri 4/10",
  "Різдвяні історії 5/10": "Milad hikâyeleri 5/10",
  "Різдвяні історії 6/10": "Milad hikâyeleri 6/10",
  "Різдвяні історії 7/10": "Milad hikâyeleri 7/10",
  "Різдвяні історії 8/10": "Milad hikâyeleri 8/10",
  "Різдвяні історії 9/10": "Milad hikâyeleri 9/10",
  "Різдвяні історії 10/10": "Milad hikâyeleri 10/10",
  "Різдвяні історії 1/11": "Milad hikâyeleri 1/11",
  "Різдвяні історії 2/11": "Milad hikâyeleri 2/11",
  "Різдвяні історії 3/11": "Milad hikâyeleri 3/11",
  "Різдвяні історії 4/11": "Milad hikâyeleri 4/11",
  "Різдвяні історії 5/11": "Milad hikâyeleri 5/11",
  "Різдвяні історії 6/11": "Milad hikâyeleri 6/11",
  "Різдвяні історії 7/11": "Milad hikâyeleri 7/11",
  "Різдвяні історії 8/11": "Milad hikâyeleri 8/11",
  "Різдвяні історії 9/11": "Milad hikâyeleri 9/11",
  "Різдвяні історії 10/11": "Milad hikâyeleri 10/11",
  "Різдвяні історії 11/11": "Milad hikâyeleri 11/11",
  "Різдвяні історії 1/13": "Milad hikâyeleri 1/13",
  "Різдвяні історії 2/13": "Milad hikâyeleri 2/13",
  "Різдвяні історії 3/13": "Milad hikâyeleri 3/13",
  "Різдвяні історії 4/13": "Milad hikâyeleri 4/13",
  "Різдвяні історії 5/13": "Milad hikâyeleri 5/13",
  "Різдвяні історії 6/13": "Milad hikâyeleri 6/13",
  "Різдвяні історії 7/13": "Milad hikâyeleri 7/13",
  "Різдвяні історії 8/13": "Milad hikâyeleri 8/13",
  "Різдвяні історії 9/13": "Milad hikâyeleri 9/13",
  "Різдвяні історії 10/13": "Milad hikâyeleri 10/13",
  "Різдвяні історії 11/13": "Milad hikâyeleri 11/13",
  "Різдвяні історії 12/13": "Milad hikâyeleri 12/13",
  "Різдвяні історії 13/13": "Milad hikâyeleri 13/13",
  "Різдвяні історії 1/14": "Milad hikâyeleri 1/14",
  "Різдвяні історії 2/14": "Milad hikâyeleri 2/14",
  "Різдвяні історії 3/14": "Milad hikâyeleri 3/14",
  "Різдвяні історії 4/14": "Milad hikâyeleri 4/14",
  "Різдвяні історії 5/14": "Milad hikâyeleri 5/14",
  "Різдвяні історії 6/14": "Milad hikâyeleri 6/14",
  "Різдвяні історії 7/14": "Milad hikâyeleri 7/14",
  "Різдвяні історії 8/14": "Milad hikâyeleri 8/14",
  "Різдвяні історії 9/14": "Milad hikâyeleri 9/14",
  "Різдвяні історії 10/14": "Milad hikâyeleri 10/14",
  "Різдвяні історії 11/14": "Milad hikâyeleri 11/14",
  "Різдвяні історії 12/14": "Milad hikâyeleri 12/14",
  "Різдвяні історії 13/14": "Milad hikâyeleri 13/14",
  "Різдвяні історії 14/14": "Milad hikâyeleri 14/14",
  "Південна Корея": "Cenübiy Koreya", "Північна Корея": "Şimaliy Koreya", "цензура": "tsenzura", "кримськотатарські медіа": "qırımtatar mediyası", "Терджиман": "Terciman",
  "Нова пошта": "Nova Poşta", "торговельні марки": "ticaret markaları", "брендинг": "brending",
  "дипфейки": "dipfeykler",
  "кіно": "kino",
  "Італія": "İtaliya", "Греція": "Yunanistan",
  "Австрія": "Avstriya",
  "відеоподкасти": "videopodkastlar",
  "Громадське радіо": "Hromadske Radio",
  "Українське Радіо": "Ukrayina Radiosı",
  "Іван Магуряк": "Ivan Mahuriak",
  "гендерна рівність": "gender musaviyligi",
  "розсилки": "bülletenler",
  "Євген Чикаленко": "Yevhen Chykalenko", "Симон Петлюра": "Symon Petliura", "Сергій Єфремов": "Serhii Yefremov", "Борис Грінченко": "Borys Hrinchenko", "Михайло Грушевський": "Mykhailo Hrushevskyi", "МУР": "MUR",
  "слово року": "yılnıñ sözü", "Оксфорд": "Oxford", "Каспер Ґратвол": "Casper Grathwohl", "Марк Альфано": "Mark Alfano", "Міхал Клінцевич": "Michał Klincewicz",
  "культура пам'яті": "hatıra medeniyeti", "військові поховання": "askeriy mezarlar", "Квіти на Марсовому": "Marsove meydanındaki çiçekler",
  "Центр протидії корупції": "Korruptsiyağa qarşı areket merkezi",
  "професія журналіста": "jurnalist mesleki", "зарплати": "maaşlar", "довіра до медіа": "mediyağa işanç", "вигорання": "yanıp tükenüv", "кадрова криза": "kadr krizisi", "Накипіло": "Nakipelo",
  "Європейська федерація журналістів": "Avropa jurnalistler federatsiyası", "Комітет захисту журналістів": "Jurnalistlerni qorçalav komiteti", "НСЖУ": "NSJU", "журналістські організації": "jurnalist teşkilâtları",
  "подкасти": "podkastlar", "Педро Паскаль": "Pedro Pascal",
  "мистецтво": "sanat", "Jam Factory": "Jam Factory",
  "бронювання": "mobilizatsiyadan bronlav", "критичність": "kritik mühimlik statusı", "NV": "NV", "Ґвара Медіа": "Gwara Media", "Белсат": "Belsat", "Вікімедіа Україна": "Vikimedia Ukraina",
  "Crimea Chronicle": "Crimea Chronicle",
  "Слідство.Інфо": "Slidstvo.Info",
  "Крим": "Qırım",
  "кримські татари": "qırımtatarlar",
  "книги": "kitaplar",
  "Керченський міст": "Keriç köpüri",
  "ігри": "oyunlar",
  "громадське мовлення": "içtimaiy yayın",
  "Дональд Трамп": "Donald Tramp",
  "Непал": "Nepal",
  "Казахстан": "Qazaqstan",
  "Іран": "İran",
  "телебачення": "televideniye",
  "супутникове телебачення": "sputnik televideniyesi",
  "медіаринок": "mediya bazarı",
  "алгоритми": "algoritmler",
  "медіатеорія": "mediya nazariyesi",
  "Маршалл Маклюен": "Marshall McLuhan",
  "Кетрін Гейлз": "Katherine Hayles",
  "Ранія Дафалла": "Rania Dafalla",
  "Гада Саліх": "Ghada Salih",
  "Халед Гамаль": "Khaled Gamal",
  "Джонатан Гайдт": "Jonathan Haidt",
  "наука": "ilim",
  "смартфони": "smartfonlar",
  "СБУ": "SBU",
  "РНБО": "MTMŞ",
  "критична інфраструктура": "tenqidiy infrastruktura",
  "Україна Online": "Ukraina Online",
  "анонімні канали": "anonim kanallar",
  "журналістки": "qadın jurnalistler",
  "сатира": "satira",
  "реклама": "reklama",
  "конспірологія": "konspirologiya",
  "наукова комунікація": "ilmiy kommunikatsiya",
  "журналістика даних": "malümatlar jurnalistikası",
  "Сербія": "Serbiya",
  "Александар Вучич": "Aleksandar Vučić",
  "економічна журналістика": "iqtisadiy jurnalistika",
  "Prozorro": "Prozorro",
  "Центр Мєрошевського": "Mieroszewski Merkezi",
  "Польща": "Polşa",
  "Латвія": "Latviya", "Литва": "Litva", "Естонія": "Estoniya", "Ерік Роозе": "Erik Roose", "Аніта Брауна": "Anita Brauna", "Моніка Гарбачаускайте-Будрене": "Monika Garbačiauskaitė-Budrienė", "Рута Путнікене": "Rūta Putnikienė",
  "Олена Граждан": "Olena Hrazhdan",
  "Юлія Самаєва": "Yuliia Samaieva",
  "Гліб Вишлінський": "Hlib Vyshlinskyi",
  "Томаш Фіала": "Tomáš Fiala",
  "DELTA": "DELTA",
  "оборонні технології": "mudafaa texnologiyaları",
  "Міністерство оборони": "Mudafaa nazirligi",
  "Texty.org.ua": "Texty.org.ua",
  "Олексій Ткаченко": "Oleksii Tkachenko",
  "цифровізація": "raqamlaştıruv",
  "Збройні сили України": "Ukraina Silâlı Quvetleri",
  "Німеччина": "Almaniya",
  "Франція": "Frantsiya",
  "Австралія": "Avstraliya",
  "Єгипет": "Mısır",
  "платформи": "platformalar",
  "журналістська етика": "jurnalistika etikası",
  "Норвегія": "Norvegiya",
  "Тар'єй Гілбрант": "Tarjei Gilbrant", "Йоже Мартін Рожанец": "Jože Martin Rožanec",
  "Кропивницький": "Kropyvnytskyi",
  "Доступ. Медіа": "Dostup. Media",
  "документальне кіно": "vesiqalı kino",
  "Чорнобиль": "Çornobıl",
  "Ольга Черних": "Olha Chernykh",
  "релігія": "din",
  "капелани": "kapellanlar",
  "комунікації": "kommunikatsiyalar",
  "фіксери": "fikserler",
  "Атлас медіа": "Medya Atlası",
  "реєстр медіа": "medya reyestri",
  "Нацрада": "Milliy Televideniye ve Radio Şurası",
  "Чехія": "Çehiya",
  "Киргизстан": "Qırğızistan",
  "соцмережі": "sotsial şebekeler",
  "месенджери": "messencerler",
  "суспільні медіа": "cemaatçilik medyası",
  "свобода медіа": "medya serbestligi",
  "Вечірничок": "Večerníček",
  "відеоігри": "video oyunlar",
  "медіабізнес": "medya biznesi",
  "НАБУ": "NABU",
  "НБУ": "Ukrayinanıñ Milliy bankı",
  "Мінцифри": "Raqamlı transformatsiya nazirligi",
  "цифрова доступність": "raqamlı erişilebilirlik",
  "інклюзія": "inklüziya",
  "люди з інвалідністю": "engelli insanlar",
  "САП": "SAP",
  "антикорупція": "korruptsiyağa qarşı küreş",
  "підзвітність влади": "akimiyetniñ esap berüvi",
  "Мідас": "«Midas» işi",
  "музика": "muzıka",
  "Карфаген": "Karfagen",
  "ПроМедіа": "ProMedia",
  "Швейцарія": "İsveçriya",
  "банківська таємниця": "bank sırı",
  "Таємний Санта": "Gizli Santa",
  "бізнес-моделі медіа": "medya biznes-modelleri",
  "Українська правда": "Ukrainska Pravda",
  "пейвол": "paywall",
  "Андрій Боборикін": "Andrii Boborykin",
  "Можливості": "İmkânlar",
  "навчання": "tahsil",
  "публічні фінанси": "umumiy maliye",
  "відновлення": "tiklenüv",
  "вотчдоги": "votçdoglar",
  "Львів": "Lviv",
  "стипендії": "stipendiyalar",
  "гранти": "grantlar", "коворкінг": "kovorking", "релокація": "relokatsiya", "вакансії": "vakansiyalar", "фриланс": "frilans",
  "SLAPP": "SLAPP",
  "Грузія": "Gürcistan",
  "Тайвань": "Tayvan",
  "Китай": "Çin",
  "Руставі 2": "Rustavi 2",
  "Імеді": "Imedi",
  "Мтаварі": "Mtavari",
  "премії": "mukâfatlar",
  "Європейська премія преси": "European Press Prize",
  "Нідерланди": "Niderlandlar",
  "комунальні медіа": "munitsipal medya",
  "Війна в об'єктиві": "Obyektivde cenk",
  "історія журналістики": "jurnalistika tarihı",
  "воєнна журналістика": "cenk jurnalistikası",
  "фотожурналістика": "fotojurnalistika",
  "ЄС": "AB",
  "євроінтеграція": "Avropa integratsiyası",
  "реформи": "islahatlar",
  "податки": "vergiler",
  "Центр економічної стратегії": "İqtisadiy strategiya merkezi",
  "санкції": "sanktsiyalar",
  "дезінформація": "dezinformatsiya",
  "Гагаузія": "Gagauziya",
  "Молдова": "Moldova",
  "вибори": "saylavlar",
  "ультраправі": "aşırı sağcılar",
  "боти": "botlar",
  "пропаганда": "propaganda",
  "мова ворожнечі": "nefret tili",
  "Росія": "Rusiye",
  "Рідний край (Верхній Рогачик)": "Ridnyi Krai (Verkhnii Rohachyk)",
  "розслідування": "tahqiqatlar",
  "ФСБ": "FSB",
  "Яндекс": "Yandex",
  "свобода слова": "söz serbestligi",
  "регулювання платформ": "platformalarnı tertipleştirüv",
  "Близький Схід": "Yaqın Şarq",
  "Одеса": "Odessa",
  "Миколаїв": "Mykolaiv",
  "Суми": "Sumı",
  "Революція Гідності": "Revolütsiya Dostlığı",
  "Премія імені Георгія Ґонґадзе": "Georgiy Gongadze mukâfatı",
  "медіа і бізнес": "mediya ve biznes",
  "регіональні медіа": "regional mediya", "Тетяна Жук": "Tetiana Zhuk", "Євгенія Ферлій": "Yevheniia Ferlii", "Марія Туряниця": "Mariia Turianytsia", "Росана Тужанська": "Rosana Tuzhanska",
  "Перший міський": "Perşıy Miskıy",
  "Репортери без кордонів": "Sıñırsız muhbirler",
  "IFRUM": "IFRUM",
  "Луїза Аллюен Біше": "Luiza Allüen Bişe",
  "Мексика": "Meksika",
  "Куба": "Kuba",
  "Коста-Рика": "Kosta-Rika",
  "державна підтримка медіа": "devlet medya destegi",
  "прифронтові медіа": "cebe yanı medya",
  "Мінкульт": "Medeniyet nazirligi",
  "телемарафон": "telemarafon",
  "профспілки": "kasaba birlikleri",
  "Пресреліз": "Basın bildirisi",
  "Анонс": "İlân",
  "Київ": "Kyiv",
  "Харків": "Harkiv",
  "медіа й бізнес": "mediya ve biznes",
  "Ексклюзив": "Eksklüziv",
  "Блоги": "Bloglar",
  "Заяви": "Beyanatlar",
  "Новини": "Haberler",
  "Статті": "Maqaleler",
  "освіта": "maarif",
  "журналістська освіта": "jurnalistika maarifi",
  "вступ": "qabul",
  "рейтинг журфаків": "jurnalistika fakülteleri reytingi",
  "українські медіа": "Ukrayina mediyası",
  "війна": "urış",
  "безпека журналістів": "jurnalistlerniñ emniyeti",
  "погрози журналістам": "jurnalistlerge tehditler",
  "тактична медицина": "taktik tibbiyet",
  "ОБСЄ": "OSCE",
  "свобода мирних зібрань": "tınç toplaşuvlar serbestligi",
  "Мін'юст": "Adliye nazirligi",
  "права людини": "insan aqları",
  "Мапа рекомендованих медіа": "Tevsiye etilgen mediyalar haritası",
  "Детектор медіа": "Detector Media",
  "ІМІ": "IMI",
  "екологічна журналістика": "ekologiya jurnalistikası",
  "ЮНЕСКО": "YUNESKO",
  "Рубрика": "Rubryka",
  "дослідження": "tedqiqat",
  "медіаграмотність": "mediya savatlılığı",
  "штучний інтелект": "suniy zekâ",
  "цифровий суверенітет": "raqamlı suverenlik",
  "24 Канал": "24 Kanal",
  "дані": "malümat",
  "відкриті дані": "açıq malümatlar",
  "медіаспільноти": "mediya cemaatları",
  "Львівський медіафорум": "Lviv mediya forumı",
  "Вікно Відновлення": "Vikno Vidnovlennia",
  "стійкість медіа": "mediyanıñ turaqlılığı",
  "державні комунікації": "devlet kommunikatsiyaları",
  "суспільство": "cemiyet",
  "військова реформа": "asker reformı",
  "інтерв’ю": "intervyu",
  "студенти": "talebeler",
  "Україна": "Ukrayina",
  "Японія": "Yaponiya",
  "Данія": "Daniya",
  "медійні спільноти": "mediya cemaatları",
  "локальні медіа": "yerli mediya",
  "карта спільнот": "cemaatlar haritası",
  "медіаправо": "mediya huqoqı",
  "Верховна Рада": "Verhovna Rada",
  "доступ журналістів": "jurnalistlerniñ irişimi",
  "парламент": "parlament",
  "фактчекінг": "faktçeking",
  "інфлюенсери": "influenserler",
  "медійні стартапи": "mediya startapları",
  "альтернативні медіа": "alternativ mediya",
  "корпоративна журналістика": "korporativ jurnalistika",
  "журналістські розслідування": "jurnalist teftişleri",
  "ІРРП": "RPDI",
  "Суспільне": "Suspilne",
  "Євробачення": "Evrovidenie",
  "Нацвідбір 2027": "Milliy saylav 2027",
  "державний бюджет": "devlet byudjeti",
  "медіаполітика": "mediya siyaseti",
  "незалежні медіа": "müstaqil mediya",
  "членство": "azalıq",
  "Велика Британія": "Buyuk Britaniya",
  "Туреччина": "Türkiye",
  "В'єтнам": "Vyetnam",
  "Чернігів": "Çernihiv",
  "Індонезія": "İndoneziya",
  "авторське право": "müelliflik aqqı",
  "Канада": "Kanada",
  "місцеві медіа": "yerli mediya",
  "фінансування медіа": "mediyanı malieleştirüv",
  "книжки": "kitaplar",
  "дрони": "dronlar",
  "Білорусь": "Belarus",
  "політв'язні": "siyasiy mabüsler",
  "цифрова безпека": "dijital emniyet",
  "Наука про медіа": "Mediya aqqında ilim",
  "фриланс": "frilans",
  "умови праці": "iş şaraitleri",
  "США": "AQŞ",
  "Джулія Ангвін": "Julia Angwin",
  "власність медіа": "mediya mülkiyeti",
  "редакційна незалежність": "redaktsiya mustaqilligi",
  "Ілон Маск": "Elon Musk",
  "Джефф Безос": "Jeff Bezos",
  "бойкоти": "boykotlar",
  "PEN America": "PEN America",
  "Український ПЕН": "Ukrain PEN-i",
  "Газа": "Gaza",
  "Ізраїль": "İsrail",
  "етика журналістики": "jurnalistika etikası",
  "редакційні стандарти": "redaktsiya standartları",
  "анонімні джерела": "adsız menbalar",
  "фандоми": "fandomlar",
  "кібербулінг": "kiberbulling",
  "Дінау Менгесту": "Dinaw Mengestu",
  "Маша Гессен": "Masha Gessen",
  "Юрій Винничук": "Yuriy Vynnychuk",
  "шпигунські програми": "casus programmları",
  "Міжнародна федерація журналістів": "Halqara jurnalistler federatsiyası",
  "Зуліана Лайнес": "Zuliana Lainez",
  "Ентоні Белланже": "Anthony Bellanger",
  "Танасіс Кукакіс": "Thanasis Koukakis",
  "Ельсі Муфаррідж": "Elsy Moufarrej",
  "Амаль Халіль": "Amal Khalil",
  "ретрити": "retritler",
  "психологічна підтримка": "psixologik destek",
  "Карпати": "Karpatlar",
  "Локальна історія": "Lokalna istoriia",
  "бібліотеки": "kitaphaneler",
  "Віталій Ляска": "Vitalii Liaska"
};

// Німецькі назви тегів (26.11.2026). Імен людей і брендів тут немає: для них беремо латиницю з TAG_LABELS_EN,
// а нові теги без німецького перекладу показуємо англійською (не транслітом).
const TAG_LABELS_DE = {
  "Перші шпальти": "Titelseiten",
  "Любов Цибульська": "Ljubow Zybulska",
  "тварини": "Tiere",
  "Лукас Грейвс": "Lucas Graves", "Набіла Шаббір": "Nabeelah Shabbir", "Джеймс Гамільтон": "James Hamilton", "Тед Мезерлі": "Ted Matherly", "Бред Грінвуд": "Brad Greenwood", "підзвітність": "Rechenschaftspflicht", "публічні закупівлі": "öffentliche Beschaffung",
  "Комісія з журналістської етики": "Kommission für journalistische Ethik", "суди": "Gerichte",
  "історія": "Geschichte",
  "ОУН": "OUN", "Степан Бандера": "Stepan Bandera", "Роман Шухевич": "Roman Schuchewytsch", "Богдан Чайківський": "Bohdan Tschajkiwskyj", "Діло": "Dilo", "Фама": "Fama", 
  "ЦПД": "Zentrum gegen Desinformation", "мережа «Правда»": "Pravda-Netzwerk", "нові медіа": "neue Medien",
  "Ґледіс Тейбер": "Gladys Taber",
  "Оскар Зета Акоста": "Oscar Zeta Acosta",
  "лижі": "Skifahren", "Артур Конан Дойл": "Arthur Conan Doyle", "Ернест Гемінґвей": "Ernest Hemingway", "Арнольд Лунн": "Arnold Lunn", "Ієн Флемінґ": "Ian Fleming",
  "гонзо-журналістика": "Gonzo-Journalismus", "Гантер Томпсон": "Hunter S. Thompson", "Роман Вінтонів": "Roman Vintoniv", "Богдан Кутєпов": "Bohdan Kutiepov", "Тетяна Коробова": "Tetiana Korobova", "Роман Скрипін": "Roman Skrypin",
  "Індія": "Indien", "Боллівуд": "Bollywood", "сценаристи": "Drehbuchautoren", "Пріям Сінха": "Priyam Sinha", "Сміт Мехта": "Smith Mehta",
  "Ліван": "Libanon", "зниклі безвісти": "Vermisste", "безкарність": "Straflosigkeit",
  "захист джерел": "Quellenschutz",
  "Ольга Руденко": "Olga Rudenko", "тиск на медіа": "Druck auf Medien", "демократія": "Demokratie", "Слов'янськ": "Slowjansk", "стримінг": "Streaming", "Європейська мовна спілка": "Europäische Rundfunkunion", "колабораціонізм": "Kollaboration", "окупація": "Besatzung", "Луганщина": "Oblast Luhansk", "Білий дім": "Weißes Haus",
  "Різдвяні історії": "Weihnachtsgeschichten",
  "Різдвяні історії 1/6": "Weihnachtsgeschichten 1/6",
  "Різдвяні історії 2/6": "Weihnachtsgeschichten 2/6",
  "Різдвяні історії 3/6": "Weihnachtsgeschichten 3/6",
  "Різдвяні історії 4/6": "Weihnachtsgeschichten 4/6",
  "Різдвяні історії 5/6": "Weihnachtsgeschichten 5/6",
  "Різдвяні історії 6/6": "Weihnachtsgeschichten 6/6",
  "Різдвяні історії 1/7": "Weihnachtsgeschichten 1/7",
  "Різдвяні історії 2/7": "Weihnachtsgeschichten 2/7",
  "Різдвяні історії 3/7": "Weihnachtsgeschichten 3/7",
  "Різдвяні історії 4/7": "Weihnachtsgeschichten 4/7",
  "Різдвяні історії 5/7": "Weihnachtsgeschichten 5/7",
  "Різдвяні історії 6/7": "Weihnachtsgeschichten 6/7",
  "Різдвяні історії 7/7": "Weihnachtsgeschichten 7/7",
  "Південна Корея": "Südkorea", "Північна Корея": "Nordkorea", "цензура": "Zensur", "кримськотатарські медіа": "krimtatarische Medien", "Терджиман": "Terciman",
  "Нова пошта": "Nova Poshta", "торговельні марки": "Marken", "брендинг": "Branding",
  "дипфейки": "Deepfakes",
  "кіно": "Film",
  "Італія": "Italien", "Греція": "Griechenland",
  "Австрія": "Österreich",
  "відеоподкасти": "Videopodcasts",
  "Громадське радіо": "Hromadske Radio",
  "Українське Радіо": "Ukrainisches Radio",
  "гендерна рівність": "Geschlechtergerechtigkeit",
  "Євген Чикаленко": "Yevhen Chykalenko", "Симон Петлюра": "Symon Petliura", "Сергій Єфремов": "Serhij Jefremow", "Борис Грінченко": "Borys Hrintschenko", "Михайло Грушевський": "Mychajlo Hruschewskyj", "МУР": "MUR",
  "слово року": "Wort des Jahres", "Оксфорд": "Oxford",
  "культура пам'яті": "Erinnerungskultur", "військові поховання": "Soldatengräber", "Квіти на Марсовому": "Blumen auf dem Marsfeld",
  "Центр протидії корупції": "Anti-Corruption Action Centre",
  "професія журналіста": "Journalistenberuf", "зарплати": "Gehälter", "довіра до медіа": "Vertrauen in Medien", "вигорання": "Burnout", "кадрова криза": "Personalmangel", "Накипіло": "Nakipelo",
  "Європейська федерація журналістів": "Europäische Journalisten-Föderation", "Комітет захисту журналістів": "Komitee zum Schutz von Journalisten", "НСЖУ": "NUJU", "журналістські організації": "Journalistenorganisationen",
  "подкасти": "Podcasts",
  "мистецтво": "Kunst", "Jam Factory": "Jam Factory",
  "Слідство.Інфо": "Slidstvo.Info",
  "бронювання": "Freistellung von der Mobilisierung", "критичність": "kritischer Status", "NV": "NV", "Ґвара Медіа": "Gwara Media", "Белсат": "Belsat", "Вікімедіа Україна": "Wikimedia Ukraine",
  "Crimea Chronicle": "Crimea Chronicle", "Крим": "Krim",  "кримські татари": "Krimtataren", "Керченський міст": "Kertsch-Brücke", "ігри": "Spiele",
  "громадське мовлення": "öffentlicher Rundfunk",
  "Непал": "Nepal",
  "Казахстан": "Kasachstan",
  "Іран": "Iran",
  "Євробачення": "Eurovision", "Нацвідбір 2027": "Vidbir 2027",
  "телебачення": "Fernsehen", "супутникове телебачення": "Satellitenfernsehen",
  "алгоритми": "Algorithmen", "медіатеорія": "Medientheorie",
  "наука": "Wissenschaft",
  "смартфони": "Smartphones",
  "СБУ": "SBU",
  "РНБО": "RNBO", "критична інфраструктура": "kritische Infrastruktur",
  "Україна Online": "Ukraina Online",
  "анонімні канали": "anonyme Kanäle",
  "журналістки": "Journalistinnen",
  "Буркіна-Фасо": "Burkina Faso",
  "Африка": "Afrika",
  "Туреччина": "Türkei",
  "В'єтнам": "Vietnam",
  "Тайвань": "Taiwan",
  "Китай": "China",
  "погрози журналістам": "Drohungen gegen Journalisten",
  "Рівне": "Riwne",
  "законодавство": "Gesetzgebung",
  "азартні ігри": "Glücksspiel",
  "модель членства": "Mitgliedschaftsmodell",
  "прозорість медіа": "Medientransparenz",
  "ІМІ": "IMI (Institut für Masseninformation)",
  "Франція": "Frankreich",
  "ліцензування контенту": "Lizenzierung von Inhalten",
  "міжнародна журналістика": "internationaler Journalismus",
  "Наталія Левочко": "Nataliia Levochko",
  "УКУ": "UCU (Ukrainische Katholische Universität)",
  "медіастатистика": "Medienstatistik",
  "книги": "Bücher",
  "журналісти": "Journalisten",
  "ШІ": "KI",
  "вступна кампанія 2026": "Zulassung 2026",
  "автоматизація": "Automatisierung",
  "музика": "Musik",
  "розслідування": "Recherchen",
  "Донбас Медіа Форум": "Donbas Media Forum",
  "ейджизм": "Altersdiskriminierung",
  "права людини": "Menschenrechte",
  "медіаринок": "Medienmarkt",
  "відкриті дані": "offene Daten",
  "медіадослідження": "Medienforschung",
  "Харків": "Charkiw",
  "події": "Veranstaltungen",
  "локальний бізнес": "lokale Wirtschaft",
  "посібник": "Leitfaden",
  "статистика": "Statistik",
  "інвестиції": "Investitionen",
  "фондовий ринок": "Aktienmarkt",
  "сатира": "Satire", "реклама": "Werbung", "конспірологія": "Verschwörungstheorien", "наукова комунікація": "Wissenschaftskommunikation", "журналістика даних": "Datenjournalismus", "Сербія": "Serbien",
  "економічна журналістика": "Wirtschaftsjournalismus", "Prozorro": "Prozorro", "Центр Мєрошевського": "Mieroszewski-Zentrum", "Польща": "Polen", "Латвія": "Lettland", "Литва": "Litauen", "Естонія": "Estland", "Ерік Роозе": "Erik Roose", "Аніта Брауна": "Anita Brauna", "Моніка Гарбачаускайте-Будрене": "Monika Garbačiauskaitė-Budrienė", "Рута Путнікене": "Rūta Putnikienė",
  "оборонні технології": "Verteidigungstechnologie", "Міністерство оборони": "Verteidigungsministerium",
  "цифровізація": "Digitalisierung", "Збройні сили України": "Streitkräfte der Ukraine", "Німеччина": "Deutschland",
  "Норвегія": "Norwegen", "документальне кіно": "Dokumentarfilm", "Чорнобиль": "Tschornobyl", "релігія": "Religion", "капелани": "Militärseelsorger",
  "комунікації": "Kommunikation", "фіксери": "Fixer", "Атлас медіа": "Medienatlas", "реєстр медіа": "Medienregister",
  "Суспільне": "Suspilne", "Нацрада": "Nationaler Rundfunkrat der Ukraine", "Чехія": "Tschechien", "Киргизстан": "Kirgisistan",
  "соцмережі": "soziale Medien", "месенджери": "Messenger", "суспільні медіа": "öffentlich-rechtliche Medien", "свобода медіа": "Medienfreiheit",
  "відеоігри": "Videospiele", "медіабізнес": "Mediengeschäft", "НАБУ": "NABU (Nationales Antikorruptionsbüro)",
  "НБУ": "Nationalbank der Ukraine", "Мінцифри": "Ministerium für digitale Transformation", "цифрова доступність": "digitale Barrierefreiheit", "інклюзія": "Inklusion", "люди з інвалідністю": "Menschen mit Behinderungen",
  "САП": "SAP (Antikorruptions-Staatsanwaltschaft)", "антикорупція": "Korruptionsbekämpfung",
  "підзвітність влади": "Rechenschaftspflicht der Regierung", "Мідас": "Operation Midas", "Карфаген": "Karthago",
  "Швейцарія": "Schweiz", "банківська таємниця": "Bankgeheimnis", "Таємний Санта": "Wichteln",
  "бізнес-моделі медіа": "Geschäftsmodelle für Medien", "розсилки": "Newsletter", "пейвол": "Paywall", "Можливості": "Chancen",
  "навчання": "Weiterbildung", "публічні фінанси": "öffentliche Finanzen", "відновлення": "Wiederaufbau",
  "вотчдоги": "Watchdogs", "Львів": "Lwiw", "стипендії": "Stipendien", "гранти": "Fördermittel", "коворкінг": "Coworking", "релокація": "Umzug", "вакансії": "Stellenangebote", "фриланс": "Freelance", "SLAPP": "SLAPP", "Грузія": "Georgien", "Руставі 2": "Rustawi 2", "Імеді": "Imedi", "Мтаварі": "Mtawari", "Українська правда": "Ukrainska Pravda", "премії": "Preise", "Європейська премія преси": "Europäischer Pressepreis", "Нідерланди": "Niederlande",
  "комунальні медіа": "kommunale Medien", "Війна в об'єктиві": "Krieg im Objektiv",
  "історія журналістики": "Geschichte des Journalismus", "воєнна журналістика": "Kriegsjournalismus",
  "фотожурналістика": "Fotojournalismus", "ЄС": "EU", "євроінтеграція": "EU-Integration", "реформи": "Reformen", "податки": "Steuern", "Центр економічної стратегії": "Zentrum für Wirtschaftsstrategie", "санкції": "Sanktionen", "Гагаузія": "Gagausien", "Молдова": "Moldau", "вибори": "Wahlen", "ультраправі": "extreme Rechte", "дезінформація": "Desinformation", "боти": "Bots", "пропаганда": "Propaganda", "мова ворожнечі": "Hassrede",
  "Росія": "Russland", "свобода слова": "Meinungsfreiheit", "регулювання платформ": "Plattformregulierung",
  "Близький Схід": "Naher Osten", "Одеса": "Odesa", "Миколаїв": "Mykolajiw", "Суми": "Sumy",
  "Революція Гідності": "Revolution der Würde", "Премія імені Георгія Ґонґадзе": "Georgiy-Gongadze-Preis", "медіа і бізнес": "Medien und Wirtschaft",
  "регіональні медіа": "Regionalmedien", "Тетяна Жук": "Tetjana Schuk", "Євгенія Ферлій": "Jewhenija Ferlij", "Марія Туряниця": "Marija Turjanyzja", "Росана Тужанська": "Rosana Tuschanska", "Репортери без кордонів": "Reporter ohne Grenzen", "IFRUM": "IFRUM", "Луїза Аллюен Біше": "Louise Alluin Bichet", "Мексика": "Mexiko",
  "Коста-Рика": "Costa Rica", "державна підтримка медіа": "staatliche Medienförderung",
  "прифронтові медіа": "frontnahe Medien", "Мінкульт": "Kulturministerium", "телемарафон": "TV-Marathon",
  "профспілки": "Gewerkschaften", "Пресреліз": "Pressemitteilung", "Анонс": "Ankündigung", "ЮНЕСКО": "UNESCO", "Київ": "Kyjiw",
  "медіа й бізнес": "Medien und Wirtschaft", "Ексклюзив": "Exklusiv", "Заяви": "Stellungnahmen",
  "Новини": "Nachrichten", "Статті": "Artikel", "освіта": "Bildung", "журналістська освіта": "Journalistenausbildung",
  "вступ": "Zulassung", "рейтинг журфаків": "Journalistik-Ranking", "українські медіа": "ukrainische Medien",
  "війна": "Krieg", "безпека журналістів": "Sicherheit von Journalisten", "тактична медицина": "taktische Medizin", "ОБСЄ": "OSZE", "Мапа рекомендованих медіа": "Karte empfohlener Medien", "Детектор медіа": "Detector Media", "екологічна журналістика": "Umweltjournalismus",
  "дослідження": "Forschung", "медіаграмотність": "Medienkompetenz", "штучний інтелект": "künstliche Intelligenz", "24 Канал": "24 Kanal",
  "дані": "Daten", "медіаспільноти": "Medien-Communitys", "Львівський медіафорум": "Lviv Media Forum", "Вікно Відновлення": "Vikno Vidnovlennia",
  "стійкість медіа": "Resilienz von Medien", "державні комунікації": "Regierungskommunikation",
  "суспільство": "Gesellschaft", "військова реформа": "Militärreform", "інтерв’ю": "Interview", "студенти": "Studierende",
  "Україна": "Ukraine", "Японія": "Japan", "Данія": "Dänemark", "медійні спільноти": "Medien-Communitys", "локальні медіа": "Lokalmedien",
  "карта спільнот": "Community-Karte", "медіаправо": "Medienrecht", "Верховна Рада": "Werchowna Rada",
  "доступ журналістів": "Zugang für Journalisten", "парламент": "Parlament", "фактчекінг": "Faktencheck",
  "інфлюенсери": "Influencer", "медійні стартапи": "Medien-Start-ups", "альтернативні медіа": "alternative Medien", "корпоративна журналістика": "Corporate Journalism",
  "журналістські розслідування": "investigativer Journalismus", "ІРРП": "RPDI", "державний бюджет": "Staatshaushalt",
  "медіаполітика": "Medienpolitik", "незалежні медіа": "unabhängige Medien", "членство": "Mitgliedschaft",
  "Велика Британія": "Großbritannien", "Чернігів": "Tschernihiw", "Індонезія": "Indonesien",
  "авторське право": "Urheberrecht", "Канада": "Kanada", "місцеві медіа": "Lokalmedien",
  "фінансування медіа": "Medienfinanzierung", "книжки": "Bücher", "дрони": "Drohnen", "Білорусь": "Belarus",
  "політв'язні": "politische Gefangene", "цифрова безпека": "digitale Sicherheit", "Наука про медіа": "Medienwissenschaft",
  "фриланс": "Freiberuflichkeit", "умови праці": "Arbeitsbedingungen", "США": "USA", "власність медіа": "Medieneigentum",
  "редакційна незалежність": "redaktionelle Unabhängigkeit", "бойкоти": "Boykotte", "Український ПЕН": "PEN Ukraine",
  "Газа": "Gaza", "Ізраїль": "Israel", "етика журналістики": "journalistische Ethik", "редакційні стандарти": "redaktionelle Standards", "анонімні джерела": "anonyme Quellen",
  "фандоми": "Fandoms", "кібербулінг": "Cybermobbing", "шпигунські програми": "Spähsoftware",
  "Міжнародна федерація журналістів": "Internationale Journalisten-Föderation", "ретрити": "Retreats",
  "психологічна підтримка": "psychologische Unterstützung", "Карпати": "Karpaten", "Локальна історія": "Lokalna istoriia",
  "бібліотеки": "Bibliotheken"
};
// Польські назви тегів (29.11.2026). Міста — офіційні польські назви (KSNG): Kijów, Lwów, Charków, Odessa.
// Нових тегів без перекладу tagLabel() показує англійською (як і німецькою).
const TAG_LABELS_PL = {
  "Перші шпальти": "Pierwsze strony",
  "Любов Цибульська": "Lubow Cybulska",
  "тварини": "zwierzęta",
  "Лукас Грейвс": "Lucas Graves", "Набіла Шаббір": "Nabeelah Shabbir", "Джеймс Гамільтон": "James Hamilton", "Тед Мезерлі": "Ted Matherly", "Бред Грінвуд": "Brad Greenwood", "підзвітність": "rozliczalność", "публічні закупівлі": "zamówienia publiczne",
  "Комісія з журналістської етики": "Komisja Etyki Dziennikarskiej", "суди": "sądy",
  "історія": "historia",
  "ОУН": "OUN", "Степан Бандера": "Stepan Bandera", "Роман Шухевич": "Roman Szuchewycz", "Богдан Чайківський": "Bohdan Czajkiwski", "Діло": "Diło", "Фама": "Fama", 
  "ЦПД": "Centrum Przeciwdziałania Dezinformacji", "мережа «Правда»": "sieć „Prawda”", "нові медіа": "nowe media",
  "Ґледіс Тейбер": "Gladys Taber",
  "Оскар Зета Акоста": "Oscar Zeta Acosta",
  "лижі": "narciarstwo", "Артур Конан Дойл": "Arthur Conan Doyle", "Ернест Гемінґвей": "Ernest Hemingway", "Арнольд Лунн": "Arnold Lunn", "Ієн Флемінґ": "Ian Fleming",
  "гонзо-журналістика": "dziennikarstwo gonzo", "Гантер Томпсон": "Hunter S. Thompson", "Роман Вінтонів": "Roman Vintoniv", "Богдан Кутєпов": "Bohdan Kutiepov", "Тетяна Коробова": "Tetiana Korobova", "Роман Скрипін": "Roman Skrypin",
  "Індія": "Indie", "Боллівуд": "Bollywood", "сценаристи": "scenarzyści", "Пріям Сінха": "Priyam Sinha", "Сміт Мехта": "Smith Mehta",
  "Ліван": "Liban", "зниклі безвісти": "zaginieni", "безкарність": "bezkarność",
  "захист джерел": "ochrona źródeł",
  "Ольга Руденко": "Olga Rudenko", "тиск на медіа": "presja na media", "демократія": "demokracja", "Слов'янськ": "Słowiańsk", "стримінг": "streaming", "Європейська мовна спілка": "Europejska Unia Nadawców", "колабораціонізм": "kolaboracja", "окупація": "okupacja", "Луганщина": "obwód ługański", "Білий дім": "Biały Dom",
  "Різдвяні історії": "Historie świąteczne",
  "Різдвяні історії 1/6": "Historie świąteczne 1/6",
  "Різдвяні історії 2/6": "Historie świąteczne 2/6",
  "Різдвяні історії 3/6": "Historie świąteczne 3/6",
  "Різдвяні історії 4/6": "Historie świąteczne 4/6",
  "Різдвяні історії 5/6": "Historie świąteczne 5/6",
  "Різдвяні історії 6/6": "Historie świąteczne 6/6",
  "Різдвяні історії 1/7": "Historie świąteczne 1/7",
  "Різдвяні історії 2/7": "Historie świąteczne 2/7",
  "Різдвяні історії 3/7": "Historie świąteczne 3/7",
  "Різдвяні історії 4/7": "Historie świąteczne 4/7",
  "Різдвяні історії 5/7": "Historie świąteczne 5/7",
  "Різдвяні історії 6/7": "Historie świąteczne 6/7",
  "Різдвяні історії 7/7": "Historie świąteczne 7/7",
  "Південна Корея": "Korea Południowa", "Північна Корея": "Korea Północna", "цензура": "cenzura", "кримськотатарські медіа": "media krymskotatarskie", "Терджиман": "Terciman",
  "Нова пошта": "Nova Post", "торговельні марки": "znaki towarowe", "брендинг": "branding",
  "дипфейки": "deepfake'i",
  "кіно": "film",
  "Італія": "Włochy", "Греція": "Grecja",
  "Австрія": "Austria",
  "відеоподкасти": "wideopodcasty",
  "Громадське радіо": "Hromadske Radio",
  "Українське Радіо": "Ukraińskie Radio",
  "гендерна рівність": "równość płci",
  "Євген Чикаленко": "Yevhen Chykalenko", "Симон Петлюра": "Symon Petlura", "Сергій Єфремов": "Serhij Jefremow", "Борис Грінченко": "Borys Hrinczenko", "Михайло Грушевський": "Mychajło Hruszewski", "МУР": "MUR",
  "слово року": "słowo roku", "Оксфорд": "Oksford",
  "культура пам'яті": "kultura pamięci", "військові поховання": "pochówki wojskowe", "Квіти на Марсовому": "Kwiaty na Polu Marsowym",
  "Центр протидії корупції": "Anti-Corruption Action Centre",
  "професія журналіста": "zawód dziennikarza", "зарплати": "wynagrodzenia", "довіра до медіа": "zaufanie do mediów", "вигорання": "wypalenie zawodowe", "кадрова криза": "braki kadrowe", "Накипіло": "Nakipelo",
  "Європейська федерація журналістів": "Europejska Federacja Dziennikarzy", "Комітет захисту журналістів": "Komitet Ochrony Dziennikarzy", "НСЖУ": "NUJU", "журналістські організації": "organizacje dziennikarskie",
  "подкасти": "podcasty",
  "мистецтво": "sztuka", "Jam Factory": "Jam Factory",
  "Слідство.Інфо": "Slidstvo.Info",
  "бронювання": "ochrona przed mobilizacją", "критичність": "status krytyczny", "NV": "NV", "Ґвара Медіа": "Gwara Media", "Белсат": "Biełsat", "Вікімедіа Україна": "Wikimedia Ukraina",
  "Crimea Chronicle": "Crimea Chronicle", "Крим": "Krym",  "кримські татари": "Tatarzy krymscy", "Керченський міст": "most Kerczeński", "ігри": "gry",
  "громадське мовлення": "media publiczne", "Непал": "Nepal", "Казахстан": "Kazachstan", "Іран": "Iran",
  "Євробачення": "Eurowizja", "Нацвідбір 2027": "Widbir 2027", "телебачення": "telewizja", "супутникове телебачення": "telewizja satelitarna",
  "алгоритми": "algorytmy", "медіатеорія": "teoria mediów", "наука": "nauka", "смартфони": "smartfony", "СБУ": "SBU",
  "РНБО": "RBNiO", "критична інфраструктура": "infrastruktura krytyczna", "Україна Online": "Ukraina Online",
  "анонімні канали": "anonimowe kanały", "журналістки": "dziennikarki", "Буркіна-Фасо": "Burkina Faso", "Африка": "Afryka",
  "Туреччина": "Turcja", "Тайвань": "Tajwan", "Китай": "Chiny", "погрози журналістам": "groźby wobec dziennikarzy",
  "Рівне": "Równe", "законодавство": "prawodawstwo", "азартні ігри": "hazard", "модель членства": "model członkowski",
  "прозорість медіа": "przejrzystość mediów", "ІМІ": "IMI (Instytut Informacji Masowej)", "Франція": "Francja",
  "ліцензування контенту": "licencjonowanie treści", "міжнародна журналістика": "dziennikarstwo międzynarodowe",
  "Наталія Левочко": "Nataliia Levochko", "УКУ": "UKU (Ukraiński Uniwersytet Katolicki)", "медіастатистика": "statystyki mediów",
  "книги": "książki", "журналісти": "dziennikarze", "ШІ": "AI", "вступна кампанія 2026": "rekrutacja 2026",
  "автоматизація": "automatyzacja", "музика": "muzyka", "розслідування": "śledztwa dziennikarskie", "Донбас Медіа Форум": "Donbas Media Forum",
  "ейджизм": "ageizm", "права людини": "prawa człowieka", "медіаринок": "rynek mediów", "відкриті дані": "otwarte dane",
  "медіадослідження": "badania mediów", "Харків": "Charków", "події": "wydarzenia", "локальний бізнес": "lokalny biznes",
  "посібник": "poradnik", "статистика": "statystyka", "інвестиції": "inwestycje", "фондовий ринок": "rynek akcji",
  "сатира": "satyra", "реклама": "reklama", "конспірологія": "teorie spiskowe", "наукова комунікація": "komunikacja naukowa", "журналістика даних": "dziennikarstwo danych", "Сербія": "Serbia",
  "економічна журналістика": "dziennikarstwo ekonomiczne", "Prozorro": "Prozorro", "Центр Мєрошевського": "Centrum Mieroszewskiego", "Польща": "Polska", "Латвія": "Łotwa", "Литва": "Litwa", "Естонія": "Estonia", "Ерік Роозе": "Erik Roose", "Аніта Брауна": "Anita Brauna", "Моніка Гарбачаускайте-Будрене": "Monika Garbačiauskaitė-Budrienė", "Рута Путнікене": "Rūta Putnikienė",
  "оборонні технології": "technologie obronne", "Міністерство оборони": "Ministerstwo Obrony", "цифровізація": "cyfryzacja",
  "Збройні сили України": "Siły Zbrojne Ukrainy", "Німеччина": "Niemcy", "Норвегія": "Norwegia", "документальне кіно": "film dokumentalny", "Чорнобиль": "Czarnobyl",
  "релігія": "religia", "капелани": "kapelani", "комунікації": "komunikacja", "фіксери": "fikserzy", "Атлас медіа": "Atlas mediów",
  "реєстр медіа": "rejestr mediów", "Суспільне": "Suspilne", "Нацрада": "Krajowa Rada ds. Telewizji i Radiofonii Ukrainy",
  "Чехія": "Czechy", "Киргизстан": "Kirgistan", "соцмережі": "media społecznościowe", "месенджери": "komunikatory",
  "суспільні медіа": "media publiczne", "свобода медіа": "wolność mediów", "відеоігри": "gry wideo", "медіабізнес": "biznes medialny",
  "НАБУ": "NABU (Narodowe Biuro Antykorupcyjne)", "НБУ": "Narodowy Bank Ukrainy", "Мінцифри": "Ministerstwo Transformacji Cyfrowej",
  "цифрова доступність": "dostępność cyfrowa", "інклюзія": "inkluzja", "люди з інвалідністю": "osoby z niepełnosprawnościami", "САП": "SAP (Specjalna Prokuratura Antykorupcyjna)", "антикорупція": "walka z korupcją",
  "підзвітність влади": "rozliczalność władzy", "Мідас": "operacja Midas", "Карфаген": "Kartagina", "Швейцарія": "Szwajcaria",
  "банківська таємниця": "tajemnica bankowa", "Таємний Санта": "Tajemniczy Mikołaj", "бізнес-моделі медіа": "modele biznesowe mediów", "розсилки": "newslettery",
  "пейвол": "paywall", "Можливості": "Możliwości", "навчання": "szkolenia", "публічні фінанси": "finanse publiczne",
  "відновлення": "odbudowa", "вотчдоги": "watchdogi", "Львів": "Lwów", "стипендії": "stypendia", "гранти": "granty", "коворкінг": "coworking", "релокація": "relokacja", "вакансії": "oferty pracy", "фриланс": "freelance", "SLAPP": "SLAPP",
  "Грузія": "Gruzja", "Руставі 2": "Rustawi 2", "Імеді": "Imedi", "Мтаварі": "Mtawari", "Українська правда": "Ukrainska Pravda",
  "премії": "nagrody", "Європейська премія преси": "Europejska Nagroda Prasowa", "Нідерланди": "Holandia",
  "комунальні медіа": "media komunalne", "Війна в об'єктиві": "Wojna w obiektywie", "історія журналістики": "historia dziennikarstwa",
  "воєнна журналістика": "dziennikarstwo wojenne", "фотожурналістика": "fotoreportaż", "ЄС": "UE", "євроінтеграція": "integracja europejska",
  "реформи": "reformy", "податки": "podatki", "Центр економічної стратегії": "Centrum Strategii Gospodarczej", "санкції": "sankcje",
  "Гагаузія": "Gagauzja", "Молдова": "Mołdawia", "вибори": "wybory", "ультраправі": "skrajna prawica", "дезінформація": "dezinformacja", "боти": "boty", "пропаганда": "propaganda", "мова ворожнечі": "mowa nienawiści", "Росія": "Rosja", "свобода слова": "wolność słowa", "регулювання платформ": "regulacja platform",
  "Близький Схід": "Bliski Wschód", "Одеса": "Odessa", "Миколаїв": "Mikołajów", "Суми": "Sumy",
  "Революція Гідності": "Rewolucja Godności", "Премія імені Георгія Ґонґадзе": "Nagroda im. Heorhija Gongadzego", "медіа і бізнес": "media i biznes",
  "регіональні медіа": "media regionalne", "Тетяна Жук": "Tetiana Żuk", "Євгенія Ферлій": "Jewhenija Ferlij", "Марія Туряниця": "Marija Turjanyzja", "Росана Тужанська": "Rosana Tużanska", "Репортери без кордонів": "Reporterzy bez Granic", "IFRUM": "IFRUM", "Луїза Аллюен Біше": "Louise Alluin Bichet", "Мексика": "Meksyk",
  "Коста-Рика": "Kostaryka", "державна підтримка медіа": "państwowe wsparcie mediów", "прифронтові медіа": "media przyfrontowe",
  "Мінкульт": "Ministerstwo Kultury", "телемарафон": "telemaraton", "профспілки": "związki zawodowe", "Пресреліз": "Komunikat prasowy",
  "Анонс": "Zapowiedź", "ЮНЕСКО": "UNESCO", "Київ": "Kijów", "медіа й бізнес": "media i biznes", "Ексклюзив": "Na wyłączność", "Заяви": "Oświadczenia",
  "Новини": "Wiadomości", "Статті": "Artykuły", "освіта": "edukacja", "журналістська освіта": "edukacja dziennikarska",
  "вступ": "rekrutacja", "рейтинг журфаків": "ranking kierunków dziennikarskich", "українські медіа": "ukraińskie media",
  "війна": "wojna", "безпека журналістів": "bezpieczeństwo dziennikarzy", "тактична медицина": "medycyna taktyczna", "ОБСЄ": "OBWE", "Мапа рекомендованих медіа": "Mapa rekomendowanych mediów",
  "Детектор медіа": "Detector Media", "екологічна журналістика": "dziennikarstwo ekologiczne", "дослідження": "badania",
  "медіаграмотність": "edukacja medialna", "штучний інтелект": "sztuczna inteligencja", "24 Канал": "24 Kanal", "дані": "dane",
  "медіаспільноти": "społeczności medialne", "Львівський медіафорум": "Lviv Media Forum", "Вікно Відновлення": "Vikno Vidnowlennia", "стійкість медіа": "odporność mediów",
  "державні комунікації": "komunikacja rządowa", "суспільство": "społeczeństwo", "військова реформа": "reforma wojskowa",
  "інтерв’ю": "wywiad", "студенти": "studenci", "Україна": "Ukraina", "Японія": "Japonia", "Данія": "Dania", "медійні спільноти": "społeczności medialne",
  "локальні медіа": "media lokalne", "карта спільнот": "mapa społeczności", "медіаправо": "prawo mediów", "Верховна Рада": "Rada Najwyższa",
  "доступ журналістів": "dostęp dziennikarzy", "парламент": "parlament", "фактчекінг": "fact-checking",
  "інфлюенсери": "influencerzy", "медійні стартапи": "startupy medialne", "альтернативні медіа": "media alternatywne", "корпоративна журналістика": "dziennikarstwo korporacyjne",
  "журналістські розслідування": "dziennikarstwo śledcze", "ІРРП": "RPDI", "державний бюджет": "budżet państwa",
  "медіаполітика": "polityka medialna", "незалежні медіа": "niezależne media", "членство": "członkostwo",
  "Велика Британія": "Wielka Brytania", "Чернігів": "Czernihów", "Індонезія": "Indonezja", "авторське право": "prawo autorskie",
  "Канада": "Kanada", "місцеві медіа": "media lokalne", "фінансування медіа": "finansowanie mediów", "книжки": "książki",
  "дрони": "drony", "Білорусь": "Białoruś", "політв'язні": "więźniowie polityczni", "цифрова безпека": "bezpieczeństwo cyfrowe",
  "Наука про медіа": "Nauka o mediach", "фриланс": "freelancing", "умови праці": "warunki pracy", "США": "USA",
  "власність медіа": "własność mediów", "редакційна незалежність": "niezależność redakcyjna", "бойкоти": "bojkoty",
  "Український ПЕН": "PEN Ukraina", "Газа": "Strefa Gazy", "Ізраїль": "Izrael", "етика журналістики": "etyka dziennikarska", "редакційні стандарти": "standardy redakcyjne",
  "анонімні джерела": "anonimowe źródła", "фандоми": "fandomy", "кібербулінг": "cyberprzemoc", "шпигунські програми": "oprogramowanie szpiegujące",
  "Міжнародна федерація журналістів": "Międzynarodowa Federacja Dziennikarzy", "ретрити": "retreaty",
  "психологічна підтримка": "wsparcie psychologiczne", "Карпати": "Karpaty", "Локальна історія": "Lokalna istoriia",
  "бібліотеки": "biblioteki"
};
// Французькі назви тегів (30.11.2026). Міста: Kyiv, Lviv, Kharkiv, Odessa (правила — розділ «Французька версія»).
// Нових тегів без перекладу tagLabel() показує англійською.
// Японські назви тегів (19.12.2026). Решту тегів tagLabel() показує англійською.
const TAG_LABELS_JA = {
  "Ексклюзив": "独自", "Новини": "ニュース", "Статті": "記事", "Анонси": "お知らせ", "Можливості": "募集・機会",
  "Україна": "ウクライナ", "Японія": "日本", "Росія": "ロシア", "Китай": "中国", "Крим": "クリミア",
  "медіа": "メディア", "журналістика": "ジャーナリズム", "журналісти": "ジャーナリスト", "свобода слова": "言論の自由",
  "дезінформація": "偽情報", "пропаганда": "プロパガンダ", "штучний інтелект": "人工知能", "Штучний інтелект": "人工知能", "ШІ": "AI",
  "ЮНЕСКО": "ユネスコ", "Суспільне": "Suspilne", "NHK": "NHK", "дослідження": "研究", "освіта": "教育",
  "Пресреліз": "プレスリリース", "ПроМедіа": "ProMedia", "війна": "戦争", "безпека журналістів": "ジャーナリストの安全"
};

const TAG_LABELS_FR = {
  "Любов Цибульська": "Lioubov Tsyboulska",
  "тварини": "animaux",
  "Лукас Грейвс": "Lucas Graves", "Набіла Шаббір": "Nabeelah Shabbir", "Джеймс Гамільтон": "James Hamilton", "Тед Мезерлі": "Ted Matherly", "Бред Грінвуд": "Brad Greenwood", "підзвітність": "redevabilité", "публічні закупівлі": "marchés publics",
  "Комісія з журналістської етики": "Commission d’éthique journalistique", "суди": "tribunaux",
  "історія": "histoire",
  "ОУН": "OUN", "Степан Бандера": "Stepan Bandera", "Роман Шухевич": "Roman Choukhevytch", "Богдан Чайківський": "Bohdan Tchaïkivsky", "Діло": "Dilo", "Фама": "Fama", 
  "ЦПД": "Centre de lutte contre la désinformation", "мережа «Правда»": "réseau Pravda", "нові медіа": "nouveaux médias",
  "Ґледіс Тейбер": "Gladys Taber",
  "Оскар Зета Акоста": "Oscar Zeta Acosta",
  "лижі": "ski", "Артур Конан Дойл": "Arthur Conan Doyle", "Ернест Гемінґвей": "Ernest Hemingway", "Арнольд Лунн": "Arnold Lunn", "Ієн Флемінґ": "Ian Fleming",
  "гонзо-журналістика": "journalisme gonzo", "Гантер Томпсон": "Hunter S. Thompson", "Роман Вінтонів": "Roman Vintoniv", "Богдан Кутєпов": "Bohdan Kutiepov", "Тетяна Коробова": "Tetiana Korobova", "Роман Скрипін": "Roman Skrypin",
  "Індія": "Inde", "Боллівуд": "Bollywood", "сценаристи": "scénaristes", "Пріям Сінха": "Priyam Sinha", "Сміт Мехта": "Smith Mehta",
  "Ліван": "Liban", "зниклі безвісти": "personnes disparues", "безкарність": "impunité",
  "захист джерел": "protection des sources",
  "Ольга Руденко": "Olga Rudenko", "тиск на медіа": "pression sur les médias", "демократія": "démocratie", "Слов'янськ": "Sloviansk", "стримінг": "streaming", "Європейська мовна спілка": "Union européenne de radio-télévision", "колабораціонізм": "collaboration", "окупація": "occupation", "Луганщина": "oblast de Louhansk", "Білий дім": "Maison-Blanche",
  "Різдвяні історії": "Histoires de Noël",
  "Різдвяні історії 1/6": "Histoires de Noël 1/6",
  "Різдвяні історії 2/6": "Histoires de Noël 2/6",
  "Різдвяні історії 3/6": "Histoires de Noël 3/6",
  "Різдвяні історії 4/6": "Histoires de Noël 4/6",
  "Різдвяні історії 5/6": "Histoires de Noël 5/6",
  "Різдвяні історії 6/6": "Histoires de Noël 6/6",
  "Різдвяні історії 1/7": "Histoires de Noël 1/7",
  "Різдвяні історії 2/7": "Histoires de Noël 2/7",
  "Різдвяні історії 3/7": "Histoires de Noël 3/7",
  "Різдвяні історії 4/7": "Histoires de Noël 4/7",
  "Різдвяні історії 5/7": "Histoires de Noël 5/7",
  "Різдвяні історії 6/7": "Histoires de Noël 6/7",
  "Різдвяні історії 7/7": "Histoires de Noël 7/7",
  "Південна Корея": "Corée du Sud", "Північна Корея": "Corée du Nord", "цензура": "censure", "кримськотатарські медіа": "médias tatars de Crimée", "Терджиман": "Terciman",
  "Нова пошта": "Nova Poshta", "торговельні марки": "marques", "брендинг": "image de marque",
  "дипфейки": "deepfakes",
  "кіно": "cinéma",
  "Італія": "Italie", "Греція": "Grèce",
  "Австрія": "Autriche",
  "відеоподкасти": "podcasts vidéo",
  "Громадське радіо": "Hromadske Radio",
  "Українське Радіо": "Radio ukrainienne",
  "гендерна рівність": "égalité des genres",
  "Євген Чикаленко": "Ievhen Tchykalenko", "Симон Петлюра": "Symon Petlioura", "Сергій Єфремов": "Serhiï Iefremov", "Борис Грінченко": "Borys Hrintchenko", "Михайло Грушевський": "Mykhaïlo Hrouchevsky", "МУР": "MUR",
  "слово року": "mot de l’année", "Оксфорд": "Oxford",
  "культура пам'яті": "culture de la mémoire", "військові поховання": "sépultures militaires", "Квіти на Марсовому": "Des fleurs sur le champ de Mars",
  "Центр протидії корупції": "Anti-Corruption Action Centre",
  "професія журналіста": "métier de journaliste", "зарплати": "salaires", "довіра до медіа": "confiance dans les médias", "вигорання": "épuisement professionnel", "кадрова криза": "pénurie de personnel", "Накипіло": "Nakipelo",
  "Європейська федерація журналістів": "Fédération européenne des journalistes", "Комітет захисту журналістів": "Comité pour la protection des journalistes", "НСЖУ": "NUJU", "журналістські організації": "organisations de journalistes",
  "подкасти": "podcasts",
  "мистецтво": "art", "Jam Factory": "Jam Factory",
  "тактична медицина": "médecine tactique", "Ґвара Медіа": "Gwara Media", "NV": "NV", "критичність": "statut d’entreprise critique",
  "медіа і бізнес": "médias et entreprises", "пропаганда": "propagande", "бронювання": "exemption de mobilisation", "Вікімедіа Україна": "Wikimedia Ukraine",
  "мова ворожнечі": "discours de haine", "ЮНЕСКО": "UNESCO", "Слідство.Інфо": "Slidstvo.Info", "Белсат": "Belsat",
  "Crimea Chronicle": "Crimea Chronicle", "Крим": "Crimée",  "кримські татари": "Tatars de Crimée", "Керченський міст": "pont de Kertch", "ігри": "jeux",
  "громадське мовлення": "audiovisuel public", "Непал": "Népal", "Казахстан": "Kazakhstan", "Іран": "Iran",
  "Євробачення": "Eurovision", "Нацвідбір 2027": "Vidbir 2027", "телебачення": "télévision", "супутникове телебачення": "télévision par satellite",
  "алгоритми": "algorithmes", "медіатеорія": "théorie des médias", "наука": "science", "смартфони": "smartphones", "СБУ": "SBU",
  "РНБО": "CNSD", "критична інфраструктура": "infrastructures critiques", "Україна Online": "Ukraine Online",
  "анонімні канали": "chaînes anonymes", "журналістки": "femmes journalistes", "Буркіна-Фасо": "Burkina Faso", "Африка": "Afrique",
  "Туреччина": "Turquie", "Тайвань": "Taïwan", "Китай": "Chine", "погрози журналістам": "menaces contre les journalistes",
  "Рівне": "Rivne", "законодавство": "législation", "азартні ігри": "jeux d’argent", "модель членства": "modèle d’adhésion",
  "прозорість медіа": "transparence des médias", "ІМІ": "IMI (Institut de l’information de masse)", "Франція": "France",
  "ліцензування контенту": "licences de contenus", "міжнародна журналістика": "journalisme international",
  "Наталія Левочко": "Nataliia Levochko", "УКУ": "UCU (Université catholique d’Ukraine)", "медіастатистика": "statistiques des médias",
  "книги": "livres", "журналісти": "journalistes", "ШІ": "IA", "вступна кампанія 2026": "admissions 2026",
  "автоматизація": "automatisation", "музика": "musique", "розслідування": "enquêtes", "Донбас Медіа Форум": "Donbas Media Forum",
  "ейджизм": "âgisme", "права людини": "droits humains", "медіаринок": "marché des médias", "відкриті дані": "données ouvertes",
  "медіадослідження": "recherche sur les médias", "Харків": "Kharkiv", "події": "événements", "локальний бізнес": "entreprises locales",
  "посібник": "guide", "статистика": "statistiques", "інвестиції": "investissements", "фондовий ринок": "marché boursier",
  "сатира": "satire", "реклама": "publicité", "конспірологія": "complotisme", "наукова комунікація": "communication scientifique", "журналістика даних": "journalisme de données", "Сербія": "Serbie",
  "економічна журналістика": "journalisme économique", "Prozorro": "Prozorro", "Центр Мєрошевського": "Centre Mieroszewski", "Польща": "Pologne", "Латвія": "Lettonie", "Литва": "Lituanie", "Естонія": "Estonie", "Ерік Роозе": "Erik Roose", "Аніта Брауна": "Anita Brauna", "Моніка Гарбачаускайте-Будрене": "Monika Garbačiauskaitė-Budrienė", "Рута Путнікене": "Rūta Putnikienė",
  "оборонні технології": "technologies de défense", "Міністерство оборони": "ministère de la Défense", "цифровізація": "numérisation",
  "Збройні сили України": "forces armées ukrainiennes", "Німеччина": "Allemagne", "Норвегія": "Norvège", "документальне кіно": "cinéma documentaire", "Чорнобиль": "Tchornobyl",
  "релігія": "religion", "капелани": "aumôniers", "комунікації": "communication", "фіксери": "fixeurs", "Атлас медіа": "Atlas des médias",
  "реєстр медіа": "registre des médias", "Суспільне": "Suspilne", "Нацрада": "Conseil national de la télévision et de la radio",
  "Чехія": "Tchéquie", "Киргизстан": "Kirghizistan", "соцмережі": "réseaux sociaux", "месенджери": "messageries",
  "суспільні медіа": "médias publics", "свобода медіа": "liberté des médias", "відеоігри": "jeux vidéo", "медіабізнес": "économie des médias",
  "НАБУ": "NABU (Bureau national anticorruption)", "НБУ": "Banque nationale d’Ukraine", "Мінцифри": "ministère de la Transformation numérique",
  "цифрова доступність": "accessibilité numérique", "інклюзія": "inclusion", "люди з інвалідністю": "personnes handicapées", "САП": "SAP (parquet spécialisé anticorruption)", "антикорупція": "lutte contre la corruption",
  "підзвітність влади": "redevabilité du pouvoir", "Мідас": "opération Midas", "Карфаген": "Carthage", "Швейцарія": "Suisse",
  "банківська таємниця": "secret bancaire", "Таємний Санта": "Père Noël secret", "бізнес-моделі медіа": "modèles économiques des médias", "розсилки": "newsletters",
  "пейвол": "paywall", "Можливості": "Opportunités", "навчання": "formation", "публічні фінанси": "finances publiques",
  "відновлення": "reconstruction", "вотчдоги": "médias de vigilance", "Львів": "Lviv", "стипендії": "bourses", "гранти": "subventions", "коворкінг": "coworking", "релокація": "relocalisation", "вакансії": "offres d’emploi", "фриланс": "freelance", "SLAPP": "SLAPP",
  "Грузія": "Géorgie", "Руставі 2": "Rustavi 2", "Імеді": "Imedi", "Мтаварі": "Mtavari", "Українська правда": "Ukrainska Pravda",
  "премії": "prix", "Європейська премія преси": "Prix européen de la presse", "Нідерланди": "Pays-Bas",
  "комунальні медіа": "médias municipaux", "Війна в об'єктиві": "La guerre dans l’objectif", "історія журналістики": "histoire du journalisme",
  "воєнна журналістика": "journalisme de guerre", "фотожурналістика": "photojournalisme", "ЄС": "UE", "євроінтеграція": "intégration européenne",
  "реформи": "réformes", "податки": "fiscalité", "Центр економічної стратегії": "Centre de stratégie économique", "санкції": "sanctions",
  "Гагаузія": "Gagaouzie", "Молдова": "Moldavie", "вибори": "élections", "ультраправі": "extrême droite", "дезінформація": "désinformation", "боти": "bots", "Росія": "Russie", "свобода слова": "liberté d’expression", "регулювання платформ": "régulation des plateformes",
  "Близький Схід": "Moyen-Orient", "Одеса": "Odessa", "Миколаїв": "Mykolaïv", "Суми": "Soumy",
  "Революція Гідності": "Révolution de la Dignité", "Премія імені Георгія Ґонґадзе": "Prix Gueorgui Gongadze",
  "регіональні медіа": "médias régionaux", "Євгенія Ферлій": "Yevheniia Ferlii", "Марія Туряниця": "Mariia Turianytsia", "Росана Тужанська": "Rosana Tuzhanska", "Репортери без кордонів": "Reporters sans frontières", "IFRUM": "IFRUM", "Луїза Аллюен Біше": "Louise Alluin Bichet", "Мексика": "Mexique",
  "Коста-Рика": "Costa Rica", "державна підтримка медіа": "aide publique aux médias", "прифронтові медіа": "médias de la ligne de front",
  "Мінкульт": "ministère de la Culture", "телемарафон": "téléthon", "профспілки": "syndicats", "Пресреліз": "Communiqué de presse",
  "Анонс": "Annonce", "Київ": "Kyiv", "медіа й бізнес": "médias et entreprises", "Ексклюзив": "Exclusivité", "Заяви": "Déclarations",
  "Новини": "Actualités", "Статті": "Articles", "освіта": "éducation", "журналістська освіта": "formation au journalisme",
  "вступ": "admissions", "рейтинг журфаків": "classement des écoles de journalisme", "українські медіа": "médias ukrainiens",
  "війна": "guerre", "безпека журналістів": "sécurité des journalistes", "ОБСЄ": "OSCE", "Мапа рекомендованих медіа": "Carte des médias recommandés",
  "Детектор медіа": "Detector Media", "екологічна журналістика": "journalisme environnemental", "дослідження": "recherche",
  "медіаграмотність": "éducation aux médias", "штучний інтелект": "intelligence artificielle", "24 Канал": "24 Kanal", "дані": "données",
  "медіаспільноти": "communautés médiatiques", "Львівський медіафорум": "Lviv Media Forum", "Вікно Відновлення": "Vikno Vidnovlennia", "стійкість медіа": "résilience des médias",
  "державні комунікації": "communication gouvernementale", "суспільство": "société", "військова реформа": "réforme militaire",
  "інтерв’ю": "interview", "студенти": "étudiants", "Україна": "Ukraine", "Японія": "Japon", "Данія": "Danemark", "медійні спільноти": "communautés médiatiques",
  "локальні медіа": "médias locaux", "карта спільнот": "carte des communautés", "медіаправо": "droit des médias", "Верховна Рада": "Verkhovna Rada",
  "доступ журналістів": "accès des journalistes", "парламент": "parlement", "фактчекінг": "fact-checking",
  "інфлюенсери": "influenceurs", "медійні стартапи": "start-up médiatiques", "альтернативні медіа": "médias alternatifs", "корпоративна журналістика": "journalisme d’entreprise",
  "журналістські розслідування": "journalisme d’investigation", "ІРРП": "RPDI", "державний бюджет": "budget de l’État",
  "медіаполітика": "politique des médias", "незалежні медіа": "médias indépendants", "членство": "adhésion",
  "Велика Британія": "Royaume-Uni", "Чернігів": "Tchernihiv", "Індонезія": "Indonésie", "авторське право": "droit d’auteur",
  "Канада": "Canada", "місцеві медіа": "médias locaux", "фінансування медіа": "financement des médias", "книжки": "livres",
  "дрони": "drones", "Білорусь": "Biélorussie", "політв'язні": "prisonniers politiques", "цифрова безпека": "sécurité numérique",
  "Наука про медіа": "Sciences des médias", "фриланс": "pigistes", "умови праці": "conditions de travail", "США": "États-Unis",
  "власність медіа": "propriété des médias", "редакційна незалежність": "indépendance éditoriale", "бойкоти": "boycotts",
  "Український ПЕН": "PEN Ukraine", "Газа": "Gaza", "Ізраїль": "Israël", "етика журналістики": "déontologie journalistique", "редакційні стандарти": "normes éditoriales",
  "анонімні джерела": "sources anonymes", "фандоми": "fandoms", "кібербулінг": "cyberharcèlement", "шпигунські програми": "logiciels espions",
  "Міжнародна федерація журналістів": "Fédération internationale des journalistes", "ретрити": "retraites",
  "психологічна підтримка": "soutien psychologique", "Карпати": "Carpates", "Локальна історія": "Lokalna istoriia",
  "бібліотеки": "bibliothèques"
};



function tagLookupKey(tag) {
  return String(tag || "").normalize("NFC").trim().replace(/\s+/g, " ").toLocaleLowerCase("uk-UA");
}

const TAG_LABEL_LOOKUP = Object.fromEntries(
  [["en", TAG_LABELS_EN], ["crh", TAG_LABELS_CRH], ["de", TAG_LABELS_DE], ["pl", TAG_LABELS_PL], ["fr", TAG_LABELS_FR], ["ja", TAG_LABELS_JA]].map(([lang, labels]) => [
    lang, Object.fromEntries(Object.entries(labels).map(([tag, label]) => [tagLookupKey(tag), label]))
  ])
);

// Люди з розділу «Люди» (people.promedia.report): тег новини = ім'я та прізвище людини.
// typeof — щоб модуль працював і в тестах, які підставляють залежності вручну.
const PEOPLE_LIST = typeof PEOPLE !== "undefined" && Array.isArray(PEOPLE) ? PEOPLE : [];
const PEOPLE_BASE_URL = typeof PEOPLE_SITE_URL !== "undefined" ? PEOPLE_SITE_URL : "";
const PEOPLE_BY_TAG = new Map();
for (const person of PEOPLE_LIST) {
  for (const name of [person.tag, ...(person.aliases || [])]) PEOPLE_BY_TAG.set(tagLookupKey(name), person);
}
function personForTag(tag) {
  return PEOPLE_BY_TAG.get(tagLookupKey(tag)) || null;
}

// Бренди з розділу brands.promedia.report: тег новини = назва бренду (як у name.uk) або псевдонім.
const BRANDS_LIST = typeof BRANDS !== "undefined" && Array.isArray(BRANDS) ? BRANDS : [];
const BRANDS_BASE_URL = typeof BRANDS_SITE_URL !== "undefined" ? BRANDS_SITE_URL : "";
const BRANDS_BY_TAG = new Map();
for (const brand of BRANDS_LIST) {
  for (const name of [brand.tag, ...(brand.aliases || [])]) {
    const key = tagLookupKey(name);
    if (!BRANDS_BY_TAG.has(key)) BRANDS_BY_TAG.set(key, brand);
  }
}
function brandForTag(tag) {
  return BRANDS_BY_TAG.get(tagLookupKey(tag)) || null;
}

// Чи має тег справжній переклад мовою lang (словник, латинське ім'я з досьє чи бренду, або тег і так латиницею).
// Потрібно лінтеру правил (src/lib/articleLint.js): нові теги без перекладу EN/CRH новину не випускають.
export function hasTagTranslation(tag, lang) {
  if (!/[а-яіїєґ]/i.test(String(tag || ""))) return true;
  if (TAG_LABEL_LOOKUP[lang]?.[tagLookupKey(tag)]) return true;
  if (personForTag(tag)?.name?.en) return true;
  if (brandForTag(tag)?.name?.en) return true;
  return false;
}

function tagLabel(tag, lang) {
  const seriesMatch = String(tag || "").match(SERIES_RE);
  if (seriesMatch) return `${pick(SERIES_LABEL, lang)}${seriesMatch[1] ? ` ${seriesMatch[1]}/${seriesMatch[2]}` : ""}`;
  const label = TAG_LABEL_LOOKUP[lang]?.[tagLookupKey(tag)];
  if (label) return label;
  // Німецька: імена й бренди — латиницею, як в англійській; нові теги без перекладу — англійською.
  if (AI_LANGS.has(lang)) {
    const en = TAG_LABEL_LOOKUP.en?.[tagLookupKey(tag)];
    if (en) return en;
  }
  // Імена людей в англійській і кримськотатарській версіях пишемо латиницею.
  const person = lang !== "uk" ? personForTag(tag) : null;
  if (person?.name?.en) return person.name.en;
  // Назви медіабрендів — так, як їх пишуть латиницею самі редакції.
  const brand = lang !== "uk" ? brandForTag(tag) : null;
  if (brand?.name?.en) return brand.name.en;
  // Тег без перекладу в словнику: в англійській і кримськотатарській версіях не лишаємо кирилицю —
  // даємо латиницею (офіційна транслітерація). Новим тегам додаємо переклад у TAG_LABELS_EN/CRH.
  return lang !== "uk" && /[а-яіїєґ]/i.test(tag) ? transliterateTag(tag) : tag;
}

const TAG_TRANSLIT = { а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ie", ж: "zh", з: "z", и: "y", і: "i", ї: "i", й: "i", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t", у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "", ю: "iu", я: "ia", "’": "", "'": "" };
function transliterateTag(tag) {
  return [...String(tag)].map((ch) => {
    const low = ch.toLowerCase();
    if (!Object.prototype.hasOwnProperty.call(TAG_TRANSLIT, low)) return ch;
    const out = TAG_TRANSLIT[low];
    return ch !== low && out ? out[0].toUpperCase() + out.slice(1) : out;
  }).join("");
}

const PEOPLE_BOX_TITLE = { uk: "Люди в матеріалі", en: "People in this story", crh: "Bu materialdaki insanlar", de: "Personen in diesem Beitrag", pl: "Ludzie w tym materiale", fr: "Personnes citées", ja: "この記事の人物" };
const PEOPLE_BOX_LINK = { uk: "Досьє", en: "Profile", crh: "Dosye", de: "Profil", pl: "Profil", fr: "Profil", ja: "プロフィール" };

function peopleBox(tags, lang) {
  if (!PEOPLE_BASE_URL) return "";
  const seen = new Set();
  const people = tags.map(personForTag).filter(p => p && !seen.has(p.slug) && seen.add(p.slug));
  if (!people.length) return "";
  const base = PEOPLE_BASE_URL.replace(/\/$/, "");
  const prefix = langPrefix(extLang(lang));
  const items = people.map((p) => {
    const name = lang === "uk" ? p.name.uk : (p.name.en || p.name.uk);
    const role = lang === "en" || AI_LANGS.has(lang) ? (p.role[lang] || p.role.en || p.role.uk) : p.role.uk;
    const summary = lang === "en" || AI_LANGS.has(lang) ? (p.summary[lang] || p.summary.en || p.summary.uk) : p.summary.uk;
    const href = `${base}${prefix}/${p.slug}/`;
    const initials = name.split(/\s+/).map(w => w[0]).slice(0, 2).join("");
    return `<li class="people-box-item">
      <a class="people-box-photo" href="${escapeHtml(href)}" aria-hidden="true" tabindex="-1"><span>${escapeHtml(initials)}</span><img src="${escapeHtml(`${base}/photo/${p.slug}`)}" alt="" loading="lazy" onerror="this.remove()"></a>
      <div><a class="people-box-name" href="${escapeHtml(href)}">${escapeHtml(name)}</a>
      <p class="people-box-role">${escapeHtml(role)}</p>
      <p class="people-box-summary">${escapeHtml(summary)} <a href="${escapeHtml(href)}">${pick(PEOPLE_BOX_LINK, lang)} →</a></p></div>
    </li>`;
  }).join("");
  return `<aside class="people-box" aria-label="${escapeHtml(pick(PEOPLE_BOX_TITLE, lang))}"><h2>${pick(PEOPLE_BOX_TITLE, lang)}</h2><ul>${items}</ul></aside>`;
}

// Ім'я людини з досьє в тексті новини — посилання на її досьє (правило Андрія Яніцького від 25.11.2026).
// Лінкуємо першу напівжирну згадку (за стандартом ім'я та прізвище при першій згадці — напівжирні),
// зокрема у відмінках («Наталії Гуменюк»). Так посилання з'являються й у всіх давніх новинах без
// переписування їхніх текстів. Не чіпаємо цитати, наявні посилання і службові рядки під тонкою лінією.
function normalizePersonName(value) {
  return String(value || "")
    .replace(/&#39;|&apos;|&rsquo;|[’ʼ`]/g, "'")
    .replace(/&nbsp;| /g, " ")
    .toLowerCase()
    .trim();
}
function nameWordMatches(nameWord, textWord) {
  if (nameWord === textWord) return true;
  const stemLen = Math.max(3, nameWord.length - (nameWord.length <= 4 ? 1 : 2));
  if (nameWord.length < 3 || stemLen > nameWord.length) return false;
  return textWord.startsWith(nameWord.slice(0, stemLen)) && Math.abs(textWord.length - nameWord.length) <= 3;
}
function personNameVariants(person, lang) {
  const names = lang === "uk"
    ? [person.name?.uk, person.tag, ...(person.aliases || [])]
    : [person.name?.en, ...(person.aliases || []), person.name?.uk, person.tag];
  // Варіанти з ініціалами (лише в aliases) не підходять для відмінювання — їх пропускаємо.
  return names.filter(n => n && !/(^|\s)\S\.(\s|$)/.test(n)).map(n => normalizePersonName(n).split(/\s+/));
}
function personMatchesText(person, text, lang) {
  const words = normalizePersonName(text).split(/\s+/);
  if (words.length < 2) return false;
  return personNameVariants(person, lang).some(nameWords =>
    nameWords.length === words.length && nameWords.every((w, i) => nameWordMatches(w, words[i])));
}
function personDossierUrl(person, lang) {
  const base = PEOPLE_BASE_URL.replace(/\/$/, "");
  const prefix = lang === "en" || AI_LANGS.has(lang) ? "/en" : lang === "crh" ? "/crh" : "";
  return `${base}${prefix}/${person.slug}/`;
}
function linkPeopleInBody(html, tags, lang) {
  if (!PEOPLE_BASE_URL || !PEOPLE_LIST.length) return html;
  const cut = html.indexOf('<hr class="article-notes-divider"');
  const head = cut < 0 ? html : html.slice(0, cut);
  const tail = cut < 0 ? "" : html.slice(cut);
  const taggedSlugs = new Set(tags.map(personForTag).filter(Boolean).map(p => p.slug));
  // Спершу люди з тегів новини, далі — решта досьє (для давніх новин, де тег забули).
  const candidates = [...PEOPLE_LIST.filter(p => taggedSlugs.has(p.slug)), ...PEOPLE_LIST.filter(p => !taggedSlugs.has(p.slug) && !p.tagOnly)];
  const linked = new Set();
  const linkedHead = head.replace(
    /(<blockquote\b[\s\S]*?<\/blockquote>|<a\b[^>]*>[\s\S]*?<\/a>|<h[1-6]\b[\s\S]*?<\/h[1-6]>)|<strong>([^<]+)<\/strong>/g,
    (match, skipped, text) => {
      if (skipped) return match;
      const person = candidates.find(p => !linked.has(p.slug) && personMatchesText(p, text, lang));
      if (!person) return match;
      linked.add(person.slug);
      return `<strong><a class="person-link" href="${escapeHtml(personDossierUrl(person, lang))}">${text}</a></strong>`;
    }
  );
  return linkedHead + tail;
}

// A press release (someone else's text published with light editing) is marked
// with a distinct, muted tag colour so readers don't take it for our own reporting.
// An announcement (upcoming event) gets a muted green tag the same way.
const PRESS_RELEASE_KEY = tagLookupKey("Пресреліз");
// З 12.12.2026 анонси — це «Можливості»; старий тег «Анонс» розпізнаємо так само (база могла ще не оновитися).
const ANNOUNCEMENT_KEY = tagLookupKey("Можливості");
const LEGACY_ANNOUNCEMENT_KEY = tagLookupKey("Анонс");
// «Статті» (long reads) get a muted violet tag, matching the «Статті» chip on the home page.
const ARTICLES_KEY = tagLookupKey("Статті");
// «Ексклюзив» — власні тексти ПроМедіа (не компіляція з інших видань): помітний тег кольору бренду.
const EXCLUSIVE_KEY = tagLookupKey("Ексклюзив");
function isExclusive(tags) {
  return tags.some(t => tagLookupKey(t) === EXCLUSIVE_KEY);
}
function isPressRelease(tags) {
  return tags.some(t => tagLookupKey(t) === PRESS_RELEASE_KEY);
}
function isAnnouncement(tags) {
  return tags.some(t => tagLookupKey(t) === ANNOUNCEMENT_KEY || tagLookupKey(t) === LEGACY_ANNOUNCEMENT_KEY);
}

// Серія «Різдвяні історії ❄» (погоджено 03.12.2026): плашка у рядку дати — сніжинка (Tabler ti-snowflake) +
// назва серії й номер N/6. Теги «Різдвяні історії» (уся серія) і «Різдвяні історії N/6» (номер) не показуємо
// серед тематичних тегів — вони живуть лише в плашці.
const SERIES_RE = /^Різдвяні історії(?: (\d+)\/(\d+))?$/;
const SERIES_LABEL = { uk: "Різдвяні історії", en: "Christmas stories", crh: "Milad hikâyeleri", de: "Weihnachtsgeschichten", pl: "Historie świąteczne", fr: "Histoires de Noël", ja: "クリスマスの物語" };
const SNOWFLAKE_SVG = '<svg class="series-badge-icon" aria-hidden="true" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M10 4l2 1l2 -1"/><path d="M12 2v6.5l3 1.72"/><path d="M17.928 6.268l.134 2.232l1.866 1.232"/><path d="M20.66 7l-5.629 3.25l.01 3.458"/><path d="M19.928 14.268l-1.866 1.232l-.134 2.232"/><path d="M20.66 17l-5.629 -3.25l-2.99 1.738"/><path d="M14 20l-2 -1l-2 1"/><path d="M12 22v-6.5l-3 -1.72"/><path d="M6.072 17.732l-.134 -2.232l-1.866 -1.232"/><path d="M3.34 17l5.629 -3.25l-.01 -3.458"/><path d="M4.072 9.732l1.866 -1.232l.134 -2.232"/><path d="M3.34 7l5.629 3.25l2.99 -1.738"/></svg>';
// Рубрика «Перші шпальти» (рішення Андрія Яніцького, 01.01.2027): щотижневий огляд обкладинок журналів.
// Плашка в рядку дати, як у «Різдвяних історій», але без номера й без зимової рамки; веде на всі випуски.
const COVERS_TAG = "Перші шпальти";
const COVERS_LABEL = { uk: "Перші шпальти", en: "Front covers", crh: "Birinci saifeler", de: "Titelseiten", pl: "Pierwsze strony", fr: "À la une", ja: "表紙を読む" };
const COVERS_SVG = '<svg class="series-badge-icon" aria-hidden="true" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M16 6h3a1 1 0 0 1 1 1v11a2 2 0 0 1 -4 0v-13a1 1 0 0 0 -1 -1h-10a1 1 0 0 0 -1 1v12a3 3 0 0 0 3 3h11"/><path d="M8 8h4M8 12h4M8 16h4"/></svg>';
function isSeriesTag(tag) { return SERIES_RE.test(String(tag || "")) || tag === COVERS_TAG; }
// Зимова рамка на фото серії «Різдвяні історії» (рішення Андрія Яніцького 04.12.2026): анонс і всі історії.
function seriesFrameClass(tags) { return (tags || []).some(t => SERIES_RE.test(String(t || ""))) ? " pm-xmas-frame" : ""; }
function seriesBadge(tags, lang) {
  const list = (tags || []).filter(isSeriesTag);
  if (!list.length) return "";
  if (list.includes(COVERS_TAG)) return `<a class="series-badge" href="${langPrefix(lang)}/?tag=${encodeURIComponent(COVERS_TAG)}">${COVERS_SVG}<span>${escapeHtml(pick(COVERS_LABEL, lang))}</span></a>`;
  const numbered =list.map(t => String(t).match(SERIES_RE)).find(m => m[1]);
  const label = `${pick(SERIES_LABEL, lang)}${numbered ? ` ${numbered[1]}/${numbered[2]}` : ""}`;
  return `<a class="series-badge" href="${langPrefix(lang)}/?tag=${encodeURIComponent("Різдвяні історії")}">${SNOWFLAKE_SVG}<span>${escapeHtml(label)}</span></a>`;
}

// Сюжети (рішення Андрія Яніцького, 30.12.2026; реєстр — src/data/stories.js): плашка в рядку дати,
// блок хронології під текстом і сторінка /siuzhet/<id>/. typeof — для тестів, які підставляють модуль без імпортів.
const STORY_LIST = typeof STORIES !== "undefined" && Array.isArray(STORIES) ? STORIES : [];
const STORY_BY_SLUG = new Map(STORY_LIST.flatMap(story => story.slugs.map(slug => [slug, story])));
const STORY_SVG = '<svg class="series-badge-icon" aria-hidden="true" viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><circle cx="5" cy="5" r="2"/><circle cx="5" cy="19" r="2"/><path d="M5 7v10M11 5h10M11 19h10M11 12h7"/></svg>';
const STORY_WORD = { uk: "Сюжет", en: "Storyline", crh: "Mevzu", de: "Themenstrang", pl: "Wątek", fr: "Dossier", ja: "続報" };
const STORY_ALL = { uk: "Уся хронологія", en: "Full timeline", crh: "Bütün hronologiya", de: "Gesamte Chronologie", pl: "Cała chronologia", fr: "Toute la chronologie", ja: "時系列をすべて見る" };
const STORY_NOW = { uk: "ви читаєте", en: "you are here", crh: "siz oquysıñız", de: "Sie lesen gerade", pl: "czytasz teraz", fr: "vous lisez", ja: "表示中" };
const STORY_BOX_SIZE = 4;
function storyHref(story, lang) { return `${langPrefix(lang)}/siuzhet/${story.id}/`; }
function storyBadge(article, lang) {
  const story = STORY_BY_SLUG.get(article.slug);
  return story ? `<a class="series-badge story-badge" href="${storyHref(story, lang)}">${STORY_SVG}<span>${escapeHtml(pick(story.name, lang))}</span></a>` : "";
}
// Рядок «Стежимо» під головною новиною загальної стрічки — такий самий, як на promedia.report
// (public/js/promedia-featured-news.js): активні сюжети в порядку реєстру (рішення Андрія Яніцького, 30.12.2026).
const FOLLOWING_LABEL = { uk: "Стежимо", en: "Following", crh: "Taqip etemiz", de: "Wir verfolgen", pl: "Śledzimy", fr: "À suivre", ja: "注目" };
// stories — сюжети, готові цією мовою (followedStories у src/routes/public.js); без них — усі активні.
function followingRow(lang, stories) {
  const active = (stories || STORY_LIST).filter(story => !story.archived);
  if (!active.length) return "";
  const label = escapeHtml(pick(FOLLOWING_LABEL, lang));
  return `<nav class="stories-row" aria-label="${label}"><span class="stories-label">${label}</span>${active.map(story => storyBadge({ slug: story.slugs[0] }, lang)).join("")}</nav>`;
}
// «27 листопада» словами; рік додаємо, лише якщо він не поточний.
function storyDate(dateStr, lang, now = Date.now()) {
  const d = new Date(dateStr);
  if (!dateStr || isNaN(d.getTime())) return "";
  const year = (value) => new Intl.DateTimeFormat("en-GB", { year: "numeric", timeZone: "Europe/Kyiv" }).format(value);
  const withYear = year(d) !== year(new Date(now));
  if (lang === "crh") {
    const [month, day] = new Intl.DateTimeFormat("en-US", { day: "numeric", month: "numeric", timeZone: "Europe/Kyiv" }).format(d).split("/").map(Number);
    return `${day} ${CRH_MONTHS[month - 1]}${withYear ? ` ${year(d)}` : ""}`;
  }
  const locale = { uk: "uk-UA", en: "en-GB", de: "de-DE", pl: "pl-PL", fr: "fr-FR", ja: "ja-JP" }[lang] || "uk-UA";
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "long", ...(withYear ? { year: "numeric" } : {}), timeZone: "Europe/Kyiv" }).format(d);
}
function storyCount(items, lang, now) {
  const n = items.length;
  const since = storyDate(items[n - 1].published_at, lang, now);
  const form = (locale, forms) => forms[new Intl.PluralRules(locale).select(n)] || forms.many || forms.other;
  return pick({
    uk: `${n} ${form("uk", { one: "матеріал", few: "матеріали", many: "матеріалів" })}, перший — ${since}`,
    en: `${n} ${n === 1 ? "story" : "stories"} since ${since}`,
    crh: `${n} haber, birincisi — ${since}`,
    de: `${n} ${n === 1 ? "Beitrag" : "Beiträge"} seit ${since}`,
    pl: `${n} ${form("pl", { one: "materiał", few: "materiały", many: "materiałów" })}, pierwszy — ${since}`,
    fr: `${n} ${n === 1 ? "article" : "articles"}, le premier le ${since}`,
    ja: `${since}から${n}件`
  }, lang);
}
// Під новиною — до чотирьох матеріалів: новіший за поточний (якщо є), поточний і попередні. Менше двох — блоку немає.
function storyBox(article, items, lang, now = Date.now()) {
  const story = STORY_BY_SLUG.get(article.slug);
  if (!story || !items || items.length < 2) return "";
  const at = Math.max(0, items.findIndex(a => a.slug === article.slug));
  const start = Math.max(0, Math.min(at - 1, items.length - STORY_BOX_SIZE));
  const rows = items.slice(start, start + STORY_BOX_SIZE).map((a) => {
    const current = a.slug === article.slug;
    const title = escapeHtml(articleTitle(a, lang));
    return `<li${current ? ' class="story-now" aria-current="page"' : ""}><time class="story-date" datetime="${escapeHtml(a.published_at || "")}">${escapeHtml(storyDate(a.published_at, lang, now))}${current ? ` · ${escapeHtml(pick(STORY_NOW, lang))}` : ""}</time>${current ? `<strong>${title}</strong>` : `<a href="${langPrefix(lang)}/article/${escapeHtml(a.slug)}">${title}</a>`}</li>`;
  }).join("");
  const name = escapeHtml(pick(story.name, lang));
  return `<section class="story-box" aria-label="${escapeHtml(pick(STORY_WORD, lang))}: ${name}">
    <h2>${name}</h2>
    <p class="story-box-count">${escapeHtml(pick(STORY_WORD, lang))} · ${escapeHtml(storyCount(items, lang, now))}</p>
    <ol class="story-timeline">${rows}</ol>
    <a class="story-all" href="${storyHref(story, lang)}">${escapeHtml(pick(STORY_ALL, lang))}</a>
  </section>`;
}
export function renderStoryPage({ story, articles, lang, baseUrl, hasDe, hasPl, hasFr, hasJa, now = Date.now() }) {
  const name = pick(story.name, lang);
  const intro = pick(story.intro, lang);
  const url = `${baseUrl}${storyHref(story, lang)}`;
  const rows = articles.map(a => `<li><time class="story-date" datetime="${escapeHtml(a.published_at || "")}">${escapeHtml(storyDate(a.published_at, lang, now))}</time><a href="${langPrefix(lang)}/article/${escapeHtml(a.slug)}">${escapeHtml(articleTitle(a, lang))}</a><p class="story-excerpt">${escapeHtml(articleExcerpt(a, lang))}</p></li>`).join("");
  const bodyHtml = `
<main class="wrap article-page story-page">
  <p class="article-back"><a href="${langPrefix(lang)}/">${pick(BACK_TO_NEWS_LABEL, lang)}</a></p>
  <h1>${escapeHtml(name)}</h1>
  <p class="story-box-count">${escapeHtml(pick(STORY_WORD, lang))} · ${escapeHtml(storyCount(articles, lang, now))}</p>
  <p>${escapeHtml(intro)}</p>
  <ol class="story-timeline">${rows}</ol>
</main>`;
  return pageShell({ title: `${name} — ${pick(SITE_NAME, lang)}`, description: intro, url, lang, bodyHtml, hasDe, hasPl, hasFr, hasJa,
    jsonLd: { "@context": "https://schema.org", "@type": "CollectionPage", name, description: intro, inLanguage: lang, url,
      mainEntity: { "@type": "ItemList", itemListElement: articles.map((a, i) => ({ "@type": "ListItem", position: i + 1, name: articleTitle(a, lang), url: `${baseUrl}${langPrefix(lang)}/article/${a.slug}` })) } } });
}

// Авторські блоги (дизайн погодив Андрій Яніцький, 30.12.2026; реєстр — src/data/blogs.js): у новини фото події,
// у блогу портрет автора. typeof — для тестів, які підставляють модуль без імпортів.
const BLOG_RUBRIC = "Блоги";
const BLOG_WORD = { uk: "Блог", en: "Blog", crh: "Blog", de: "Blog", pl: "Blog", fr: "Blog", ja: "ブログ" };
const BLOGS_LABEL = { uk: "Блоги", en: "Blogs", crh: "Bloglar", de: "Blogs", pl: "Blogi", fr: "Blogs", ja: "ブログ" };
const BLOG_REPLY_LABEL = { uk: "Допис відповідає на новину", en: "This post responds to a story", crh: "Bu yazı habernen bağlı" };
const BLOG_ABOUT_LABEL = { uk: "Блог про цю новину", en: "Blog about this story", crh: "Bu haber aqqında blog" };
const BLOG_OTHERS_LABEL = { uk: "Інші блоги", en: "Other blogs", crh: "Başqa bloglar", de: "Weitere Blogs", pl: "Inne blogi", fr: "Autres blogs", ja: "ほかのブログ" };
const BLOG_DOSSIER_LABEL = { uk: "Досьє в «Людях»", en: "Profile in People", crh: "«İnsanlar» bölüginde dosye" };
function articleBlog(article) { return typeof blogFor === "function" ? blogFor(article.slug) : null; }
function blogHref(author, lang) { return `${langPrefix(lang)}/blohy/${author.id}/`; }
// Профіль автора — його повне досьє в розділі «Люди» (рішення Андрія Яніцького, 31.12.2026); без досьє — сторінка блогу.
function blogProfileHref(author, lang) {
  const dossier = author.dossier && PEOPLE_LIST.find(p => p.slug === author.dossier);
  return dossier ? personDossierUrl(dossier, lang) : blogHref(author, lang);
}
function blogAvatar(author, lang) {
  const initials = String(pick(author.name, lang)).split(/\s+/).map(w => w[0]).slice(0, 2).join("");
  return `<span class="blog-avatar" aria-hidden="true"><span>${escapeHtml(initials)}</span><img src="${escapeHtml(author.photo)}" alt="" loading="lazy" onerror="this.remove()"></span>`;
}
function blogByline(author, lang) {
  return `<p class="blog-name">${escapeHtml(pick(author.name, lang))}</p><p class="blog-role">${escapeHtml(pick(BLOG_WORD, lang))} · ${escapeHtml(pick(author.role, lang))}</p>`;
}
function blogCard(article, author, lang, baseUrl) {
  return `
<article class="article-card blog-card" data-content-kind="blog">
  ${blogAvatar(author, lang)}
  <div class="blog-card-text">${blogByline(author, lang)}
    <h3><a href="${baseUrl}${langPrefix(lang)}/article/${escapeHtml(article.slug)}">${escapeHtml(articleTitle(article, lang))}</a></h3>
  </div>
</article>`;
}
function blogNote(author, lang) {
  return pick({
    uk: `Це блог. Думка ${author.female ? "авторки" : "автора"} може не збігатися з позицією ProMedia. Факти перевірила редакція.`,
    en: "This is a blog post. The author's views may differ from those of ProMedia. The newsroom has checked the facts.",
    crh: "Bu — blog. Müellifniñ fikri ProMedia fikrinden farqlı ola bile. Faktlarnı redaktsiya teşkerdi."
  }, lang);
}
// У дописі — новина, на яку він відповідає; під новиною — дописи про неї.
function blogLinksBox(links, isBlogPost, lang) {
  if (!links || !links.length) return "";
  const rows = links.map((a) => {
    const blog = articleBlog(a);
    const by = blog ? `${escapeHtml(pick(blog.author.name, lang))}: ` : "";
    return `<a href="${langPrefix(lang)}/article/${escapeHtml(a.slug)}">${by}${escapeHtml(articleTitle(a, lang))}</a>`;
  }).join("");
  return `<aside class="blog-links"><p>${escapeHtml(pick(isBlogPost ? BLOG_REPLY_LABEL : BLOG_ABOUT_LABEL, lang))}</p>${rows}</aside>`;
}
// Як стати блогером — лише через Спільноту ПроМедіа (рішення Андрія Яніцького, 01.01.2027).
// Поки лише українською, як і сама сторінка спільноти.
function blogJoinBox(lang) {
  if (lang !== "uk") return "";
  return `<section class="blog-pitch"><h2>Як стати блогером ProMedia</h2><p>Вступіть до Спільноти ПроМедіа: власний блог на сайті — одна з можливостей для її учасників. Подайте заявку з двома рекомендаціями, а після схвалення сплатіть членський внесок.</p><a href="https://promedia.report/spilnota/">Вступити до спільноти</a></section>`;
}
function blogCommentCount(n, lang) {
  if (!n) return "";
  const form = (locale, forms) => forms[new Intl.PluralRules(locale).select(n)] || forms.many || forms.other;
  return ` · ${n} ${pick({
    uk: form("uk", { one: "коментар", few: "коментарі", many: "коментарів" }), en: n === 1 ? "comment" : "comments", crh: "yorum",
    de: n === 1 ? "Kommentar" : "Kommentare", pl: form("pl", { one: "komentarz", few: "komentarze", many: "komentarzy" }), fr: n === 1 ? "commentaire" : "commentaires", ja: "件のコメント"
  }, lang)}`;
}
export function renderBlogAuthorPage({ author, articles, others = [], counts = {}, lang, baseUrl, hasDe, hasPl, hasFr, hasJa, now = Date.now() }) {
  const name = pick(author.name, lang);
  const bio = pick(author.bio, lang);
  const url = `${baseUrl}${blogHref(author, lang)}`;
  const dossier = author.dossier && PEOPLE_LIST.find(p => p.slug === author.dossier);
  const posts = articles.map(a => `<li><p class="blog-post-meta"><time datetime="${escapeHtml(a.published_at || "")}">${escapeHtml(storyDate(a.published_at, lang, now))}</time>${escapeHtml(blogCommentCount(counts[a.slug], lang))}</p><a href="${langPrefix(lang)}/article/${escapeHtml(a.slug)}">${escapeHtml(articleTitle(a, lang))}</a><p>${escapeHtml(articleExcerpt(a, lang))}</p></li>`).join("");
  const bodyHtml = `
<main class="wrap article-page blog-author-page">
  <header class="blog-head">
    <p class="article-back"><a href="${langPrefix(lang)}/">${pick(BACK_TO_NEWS_LABEL, lang)}</a></p>
    ${blogAvatar(author, lang)}
    <h1>${escapeHtml(name)}</h1>
    <p class="blog-role">${escapeHtml(pick(BLOG_WORD, lang))} · ${escapeHtml(pick(author.role, lang))}</p>
    <p class="blog-bio">${escapeHtml(bio)}</p>
    ${dossier ? `<a class="blog-dossier" href="${escapeHtml(personDossierUrl(dossier, lang))}">${escapeHtml(pick(BLOG_DOSSIER_LABEL, lang))} →</a>` : ""}
  </header>
  <ul class="blog-posts">${posts}</ul>
  ${others.length ? `<section><h2>${escapeHtml(pick(BLOG_OTHERS_LABEL, lang))}</h2><ul class="blog-others">${others.map(o => `<li><a href="${blogHref(o, lang)}">${blogAvatar(o, lang)}<span>${escapeHtml(pick(o.name, lang))}</span></a></li>`).join("")}</ul></section>` : ""}
  ${blogJoinBox(lang)}
</main>`;
  return pageShell({ title: `${name}. ${pick(BLOG_WORD, lang)} — ${pick(SITE_NAME, lang)}`, description: bio, url, lang, bodyHtml, hasDe, hasPl, hasFr, hasJa,
    jsonLd: { "@context": "https://schema.org", "@type": "ProfilePage", name, description: bio, inLanguage: lang, url, mainEntity: blogAuthorLd(author, lang, baseUrl) } });
}
function blogAuthorLd(author, lang, baseUrl) {
  return (author.dossier && personLd(author.dossier, lang)) || { "@type": "Person", name: pick(author.name, lang), url: `${baseUrl}${blogHref(author, lang)}` };
}

function specialTagClass(tag) {
  const key = tagLookupKey(tag);
  if (key === PRESS_RELEASE_KEY) return " article-tag--press";
  if (key === ANNOUNCEMENT_KEY || key === LEGACY_ANNOUNCEMENT_KEY) return " article-tag--announce";
  if (key === ARTICLES_KEY) return " article-tag--articles";
  if (key === EXCLUSIVE_KEY) return " article-tag--exclusive";
  return "";
}
function tagLinks(tags, lang) {
  // Format tags (press release, announcement, articles) always come first so they are the first thing a reader sees.
  tags = tags.filter(t => !isSeriesTag(t));
  if (!tags.length) return "";
  const ordered = [...tags.filter(t => specialTagClass(t)), ...tags.filter(t => !specialTagClass(t))];
  return `<div class="article-tags">${ordered.map((t) => `<a class="article-tag${specialTagClass(t)}" href="${langPrefix(lang)}/?tag=${encodeURIComponent(t)}">${escapeHtml(tagLabel(t, lang))}</a>`).join("")}</div>`;
}

function articleCoverMetadata(article, lang) {
  let data = lang === "crh" && article.cover_image_url_crh ? article.cover_crop_data_crh
    : (lang === "en" || AI_LANGS.has(lang)) && article.cover_image_url_en ? article.cover_crop_data_en : article.cover_crop_data;
  try { return (typeof data === "string" ? JSON.parse(data) : data) || {}; } catch (_) { return {}; }
}

// «Живі» обкладинки й відео-петлі (src/lib/markdown.js, кінець файлу).
const liveClasses = (meta) => markdownToHtml.live.liveClasses(meta);
const coverVideoUrl = (meta) => markdownToHtml.live.coverVideoUrl(meta);
const loopVideoTag = (opts) => markdownToHtml.live.loopVideoTag(opts);
const animatedBadge = (meta, lang) => markdownToHtml.live.animatedBadge(meta, lang);

// Обгортка для «живого» фото: рух і відблиск — поверх кадру, сам знімок не змінюється.
function liveFrame(meta, imgHtml, extraClass = "") {
  const cls = liveClasses(meta);
  return cls ? `<span class="pm-live-frame${extraClass}${cls}">${imgHtml}</span>` : imgHtml;
}

function articleCoverAlt(article, lang, fallback) {
  // Опис обкладинки — мовою сторінки (рішення Андрія Яніцького, 22.12.2026): altByLang — з cover.altEn/altCrh;
  // без перекладу іншомовна версія показує свій заголовок, а не український опис.
  const meta = articleCoverMetadata(article, lang);
  if (!lang || lang === "uk") return meta.alt || fallback;
  const own = meta.altByLang && meta.altByLang[lang];
  if (own) return own;
  return meta.alt && !/[а-яіїєґ]/i.test(meta.alt) ? meta.alt : fallback;
}

function articleFocalStyle(article, lang, format) {
  let data = articleCoverMetadata(article, lang);
  try { if (typeof data === "string") data = JSON.parse(data); } catch (_) { return ""; }
  const fit = data && data.fit === "contain" ? "object-fit:contain;background:#f1f2fa;" : "";
  const point = data && data[format];
  if (!point || !Number.isFinite(Number(point.x)) || !Number.isFinite(Number(point.y))) return "";
  const clamped = (p) => Math.max(0, Math.min(100, Number(p.x))) + "% " + Math.max(0, Math.min(100, Number(p.y))) + "%";
  if (format === "desktop") {
    const mobile = data.mobile && Number.isFinite(Number(data.mobile.x)) && Number.isFinite(Number(data.mobile.y))
      ? clamped(data.mobile) : clamped(point);
    return ' style="' + fit + '--cover-desktop-position:' + clamped(point) + ';--cover-mobile-position:' + mobile + '"';
  }
  return ' style="' + fit + 'object-position:' + clamped(point) + '"';
}

// Точка фокусу обкладинки «x y» у відсотках (мобільна, інакше десктопна) — для сторіз і соцмереж.
function coverFocusPoint(article, lang) {
  const data = articleCoverMetadata(article, lang);
  const p = manualFocus(data.mobile) || manualFocus(data.desktop);
  return p ? p.x + " " + p.y : "";
}

// Окрема картинка 1200×630 для соцмереж (scripts/social-covers.mjs) — лише якщо вона
// зроблена з поточної обкладинки й поточної точки фокусу.
export function socialCover(article, lang) {
  const src = articleCover(article, lang);
  const data = articleCoverMetadata(article, lang);
  const og = data.og;
  if (!src || !og || !og.url) return "";
  const p = manualFocus(data.social) || manualFocus(data.desktop) || manualFocus(data.feed) || { x: 50, y: 50 };
  // v3 — кадр із адмінки чи старий автоматичний, v4 — автоматичний кадр за обличчям.
  const tail = `|${src}|${p.x}|${p.y}`;
  return og.signature === "v3" + tail || og.signature === "v4" + tail ? og.url : "";
}

// Точка фокусу з адмінки; 50/50 — значення за замовчуванням, тобто кадр ніхто не виставляв.
function manualFocus(p) {
  if (!p || !Number.isFinite(Number(p.x)) || !Number.isFinite(Number(p.y))) return null;
  const v = { x: Math.max(0, Math.min(100, Number(p.x))), y: Math.max(0, Math.min(100, Number(p.y))) };
  return v.x === 50 && v.y === 50 ? null : v;
}

// Підпис під обкладинкою: поле caption у даних обкладинки (адмінка), інакше — рядок
// «Фото на обкладинці: …» / «Фото: …» з приміток під тонкою лінією (тоді він переїжджає під фото).
const COVER_CAPTION_LINE = /^\*(Фото на обкладинці|Фото|Cover photo|Photo|Qapaqtaki resim|Resim|Fotoresim):\s*(.+)\*$/;
function coverCaption(article, lang, bodyMd) {
  const meta = articleCoverMetadata(article, "uk");
  // Німецька: якщо німецького підпису фото ще немає, беремо англійський (а не український).
  const own = meta.caption && typeof meta.caption === "object" ? String(meta.caption[lang] || (AI_LANGS.has(lang) ? meta.caption.en : "") || "").trim() : "";
  const lines = String(bodyMd || "").split("\n");
  const divider = lines.findIndex((l) => /^(-{3,}|\*{3,})$/.test(l.trim()));
  if (own) return { caption: String(own).replace(/^\*|\*$/g, ""), bodyMd };
  if (divider < 0) return { caption: "", bodyMd };
  for (let i = divider + 1; i < lines.length; i++) {
    const m = lines[i].trim().match(COVER_CAPTION_LINE);
    if (m) {
      const rest = lines.slice(0, i).concat(lines.slice(i + 1));
      return { caption: m[2], bodyMd: rest.join("\n") };
    }
  }
  return { caption: "", bodyMd };
}

// Окремі версії обкладинки під екрани й соцмережі (рішення Андрія Яніцького, 26.12.2026):
// cover.variants у JSON → cover_crop_data.variants = {mobile: "/img/…" (4:3, телефон), social: "/img/…" (1200×630)}.
function coverVariant(article, lang, key) {
  const v = articleCoverMetadata(article, lang).variants;
  const u = v && v[key];
  return typeof u === "string" && /^\/img\/[\w./-]+\.(jpe?g|png|webp)$/i.test(u) ? u : "";
}

// На вузьких екранах (до 620 px) браузер бере мобільну версію; display:contents не ламає розмітку картки.
function withMobileCover(article, lang, imgHtml) {
  const m = coverVariant(article, lang, "mobile");
  return m ? `<picture style="display:contents"><source media="(max-width: 620px)" srcset="${escapeHtml(m)}" />${imgHtml}</picture>` : imgHtml;
}

function articleCover(article, lang) {
  if (lang === "crh" && article.cover_image_url_crh) return article.cover_image_url_crh;
  return (lang === "en" || AI_LANGS.has(lang)) && article.cover_image_url_en
    ? article.cover_image_url_en
    : article.cover_image_url;
}

// Ту саму сторінку іншими мовами: прибираємо мовний префікс і додаємо потрібний.
function localizedUrls(url) {
  const u = new URL(url);
  u.searchParams.delete("lang");
  const path = u.pathname.replace(/^\/(en|crh|de|pl|fr|ja)(?=\/|$)/, "") || "/";
  // Параметри кодуємо так само, як у посиланнях (?tag=…%20…), а не через «+»: інакше canonical
  // не збігається з адресою і Google бачить два варіанти кожного тегу (Search Console, 24.12.2026).
  const query = [...u.searchParams]
    .map(([k, v]) => `${encodeURIComponent(k)}=${encodeURIComponent(v).replace(/'/g, "%27")}`).join("&");
  const withLang = (lang) => `${u.origin}${langPrefix(lang)}${path}${query ? `?${query}` : ""}`;
  return { ukUrl: withLang("uk"), enUrl: withLang("en"), crhUrl: withLang("crh"), deUrl: withLang("de"), plUrl: withLang("pl"), frUrl: withLang("fr"), jaUrl: withLang("ja") };
}

function baseHead({ title, description, url, ogImage, lang, ogType, publishedAt, modifiedAt, imageAlt, jsonLd, hasDe = true, hasPl = true, hasFr = true, hasJa = true }) {
  const { ukUrl, enUrl, crhUrl, deUrl, plUrl, frUrl, jaUrl } = localizedUrls(url);
  const canonicalUrl = lang === "en" ? enUrl : lang === "crh" ? crhUrl : lang === "de" ? deUrl : lang === "pl" ? plUrl : lang === "fr" ? frUrl : lang === "ja" ? jaUrl : ukUrl;
  const defaultImage = lang === "crh" || lang === "en" || AI_LANGS.has(lang)
    ? `/img/og-share-${extLang(lang)}.png`
    : DEFAULT_OG_IMAGE;
  const socialImage = new URL(ogImage || defaultImage, canonicalUrl).toString();
  const locale = OG_LOCALE[lang] || OG_LOCALE.uk;
  const alternateLocales = LANGS.filter((l) => l !== lang && (l !== "de" || hasDe) && (l !== "pl" || hasPl) && (l !== "fr" || hasFr) && (l !== "ja" || hasJa)).map((l) => OG_LOCALE[l]);
  return `
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<link rel="stylesheet" href="/css/style.css?v=${ASSET_V}" />
<title>${escapeHtml(title)}</title>
<meta name="description" content="${escapeHtml(description)}" />
<meta name="robots" content="index, follow, max-image-preview:large, max-snippet:-1" />
<link rel="canonical" href="${escapeHtml(canonicalUrl)}" />
<meta property="og:type" content="${escapeHtml(ogType || "website")}" />
<meta property="og:site_name" content="${escapeHtml(pick(SITE_NAME, lang))}" />
<meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
<meta property="og:title" content="${escapeHtml(title)}" />
<meta property="og:description" content="${escapeHtml(description)}" />
<meta property="og:image" content="${escapeHtml(socialImage)}" />
<meta property="og:image:secure_url" content="${escapeHtml(socialImage)}" />
${/\/img\/social\//.test(socialImage) ? `<meta property="og:image:width" content="1200" />\n<meta property="og:image:height" content="630" />\n<meta property="og:image:type" content="image/jpeg" />` : ""}
${imageAlt ? `<meta property="og:image:alt" content="${escapeHtml(imageAlt)}" />` : ""}
<meta property="og:locale" content="${locale}" />
${alternateLocales.map((l) => `<meta property="og:locale:alternate" content="${l}" />`).join("\n")}
${publishedAt ? `<meta property="article:published_time" content="${escapeHtml(publishedAt)}" />` : ""}
${modifiedAt ? `<meta property="article:modified_time" content="${escapeHtml(modifiedAt)}" />` : ""}
${jsonLd ? `<script type="application/ld+json">${JSON.stringify(jsonLd).replace(/</g, "\\u003c")}</script>` : ""}
<meta name="twitter:card" content="summary_large_image" />
<meta name="twitter:title" content="${escapeHtml(title)}" />
<meta name="twitter:description" content="${escapeHtml(description)}" />
<meta name="twitter:image" content="${escapeHtml(socialImage)}" />
<link rel="alternate" hreflang="uk" href="${escapeHtml(ukUrl)}" />
<link rel="alternate" hreflang="en" href="${escapeHtml(enUrl)}" />
<link rel="alternate" hreflang="crh" href="${escapeHtml(crhUrl)}" />
${hasDe ? `<link rel="alternate" hreflang="de" href="${escapeHtml(deUrl)}" />` : ""}
${hasPl ? `<link rel="alternate" hreflang="pl" href="${escapeHtml(plUrl)}" />` : ""}
${hasFr ? `<link rel="alternate" hreflang="fr" href="${escapeHtml(frUrl)}" />` : ""}
${hasJa ? `<link rel="alternate" hreflang="ja" href="${escapeHtml(jaUrl)}" />` : ""}
<link rel="alternate" hreflang="x-default" href="${escapeHtml(ukUrl)}" />
<link rel="icon" href="/favicon.png" type="image/png" />
`;
}

const NAV_ARIA = { uk: "Проєкти ПроМедіа", en: "ProMedia projects", crh: "ProMedia leyhaları", de: "ProMedia-Projekte", pl: "Projekty ProMedia", fr: "Projets de ProMedia", ja: "ProMediaのプロジェクト" };
const NAV_LABELS = {
  uk: { communities: "Карта спільнот", ratings: "Рейтинг журфаків", research: "Дослідження", atlas: "Атлас Медіа", news: "Новини" },
  en: { communities: "Media communities", ratings: "Journalism schools", research: "Research", atlas: "Media Atlas", news: "News" },
  crh: { communities: "Cemaatlar haritası", ratings: "Jurnalistika fakülteleri reytingi", research: "Tedqiqatlar", atlas: "Mediya Atlası", news: "Haberler" },
  de: { communities: "Medien-Communitys", ratings: "Journalistik-Ranking", research: "Forschung", atlas: "Medienatlas", news: "Nachrichten" }, pl: { communities: "Społeczności medialne", ratings: "Ranking kierunków dziennikarskich", research: "Badania", atlas: "Atlas mediów", news: "Wiadomości" }, fr: { communities: "Communautés médiatiques", ratings: "Classement des écoles de journalisme", research: "Recherche", atlas: "Atlas des médias", news: "Actualités" }, ja: { communities: "メディア・コミュニティ", ratings: "ジャーナリズム学部ランキング", research: "研究", atlas: "メディア・アトラス", news: "ニュース" }
};

// Адреси сусідніх сайтів мережі для кожної мови. Communities, research і
// atlas і рейтинг журфаків мають crh-версію; promedia.report — ні, тож
// кримськотатарський читач потрапляє на його українську версію.
// Посібник зі створення спільнот (власник, 08.12.2026): тільки на домені ПроМедіа, не GitHub. Є uk + en.
const COMMUNITY_GUIDE_URL = "https://research.promedia.report/community-guide/";

const NETWORK_URLS = {
  communities: { uk: "https://communities.promedia.report/", en: "https://communities.promedia.report/en/", crh: "https://communities.promedia.report/crh/" },
  ratings: { uk: "https://ratings.promedia.report/", en: "https://ratings.promedia.report/en/", crh: "https://ratings.promedia.report/crh/" },
  research: { uk: "https://research.promedia.report/", en: "https://research.promedia.report/en/", crh: "https://research.promedia.report/crh/" },
  atlas: { uk: "https://atlas.promedia.report/", en: "https://atlas.promedia.report/en/", crh: "https://atlas.promedia.report/crh/" }
};

function header() {
  return `<promedia-global-header></promedia-global-header>`;
}

const FOOTER_TEXT = {
  en: {
    details: "Organization details", name: "Official name", nameValue: "ProMedia NGO",
    registration: "Registration number", address: "Registered address",
    addressValue: "19/44 Volodymyra Samiilenka St., Kyiv, Ukraine, 03118",
    chair: "Chair of the Board", chairValue: "Andrii Ianitskyi", phone: "Phone", email: "Email",
    social: "Social media", project: "A ProMedia project", correction: "Found an error?"
  },
  uk: {
    details: "Дані про організацію", name: "Офіційна назва", nameValue: "ГО «ПроМедіа»",
    registration: "Реєстраційний номер", address: "Юридична адреса",
    addressValue: "вул. Володимира Самійленка, 19/44, Київ, Україна, 03118",
    chair: "Голова правління", chairValue: "Андрій Яніцький", phone: "Телефон", email: "Електронна пошта",
    social: "Соціальні мережі", project: "Проєкт ПроМедіа", correction: "Побачили помилку?"
  },
  crh: {
    details: "Teşkilât aqqında malümat", name: "Resmiy adı", nameValue: "«ProMedia» İCT",
    registration: "Qayd nomeri", address: "Yuridik adres",
    addressValue: "Volodymyr Samiylenko soqağı, 19/44, Kyiv, Ukrayina, 03118",
    chair: "İdare Keñeşi Reisi", chairValue: "Andrii Ianitskyi", phone: "Telefon", email: "Elektron poçta",
    social: "İçtimaiy şebekeler", project: "ProMedia leyhası", correction: "Hata taptıñızmı?"
  },
  de: {
    details: "Angaben zur Organisation", name: "Offizieller Name", nameValue: "NGO ProMedia",
    registration: "Registernummer", address: "Rechtliche Anschrift",
    addressValue: "Volodymyr-Samiilenko-Str. 19/44, 03118 Kyjiw, Ukraine",
    chair: "Vorstandsvorsitzender", chairValue: "Andrii Ianitskyi", phone: "Telefon", email: "E-Mail",
    social: "Soziale Medien", project: "Ein Projekt von ProMedia", correction: "Fehler gefunden?"
  },
  pl: {
    details: "Dane organizacji", name: "Nazwa oficjalna", nameValue: "Organizacja pozarządowa ProMedia",
    registration: "Numer rejestracyjny", address: "Adres siedziby",
    addressValue: "ul. Wołodymyra Samijłenki 19/44, 03118 Kijów, Ukraina",
    chair: "Prezes zarządu", chairValue: "Andrii Ianitskyi", phone: "Telefon", email: "E-mail",
    social: "Media społecznościowe", project: "Projekt ProMedia", correction: "Widzisz błąd?"
  },
  fr: {
    details: "Informations sur l’organisation", name: "Nom officiel", nameValue: "ONG ProMedia",
    registration: "Numéro d’enregistrement", address: "Adresse légale",
    addressValue: "19/44, rue Volodymyr-Samiilenko, 03118 Kyiv, Ukraine",
    chair: "Président du conseil d’administration", chairValue: "Andrii Ianitskyi", phone: "Téléphone", email: "E-mail",
    social: "Réseaux sociaux", project: "Un projet de ProMedia", correction: "Vous avez repéré une erreur ?"
  }, ja: {
    details: "団体情報", name: "正式名称", nameValue: "NGO「ProMedia」",
    registration: "登録番号", address: "所在地",
    addressValue: "ウクライナ、キーウ、ヴォロディーミル・サミイレンコ通り19/44、03118",
    chair: "理事長", chairValue: "Andrii Ianitskyi", phone: "電話", email: "メール",
    social: "SNS", project: "ProMediaのプロジェクト", correction: "誤りを見つけましたか？"
  }
};

function footer() {
  return `<promedia-global-footer></promedia-global-footer>`;
}

function pageShell({ title, description, url, ogImage, lang, ogType, publishedAt, modifiedAt, imageAlt, jsonLd, bodyHtml, hasDe, hasPl, hasFr, hasJa }) {
  return `<!doctype html>
<html lang="${lang}">
<head>
${baseHead({ title, description, url, ogImage, lang, ogType, publishedAt, modifiedAt, imageAlt, jsonLd, hasDe, hasPl, hasFr, hasJa })}
<script async src="https://news.promedia.report/js/promedia-analytics.js"></script>
</head>
<body>
${header(lang, url)}
${bodyHtml}
${footer(lang)}
<script defer src="/js/promedia-language-suggest.js"></script>
<script defer src="/js/promedia-memorial-popup.js"></script>
<script defer src="/js/promedia-story-share.js?v=${ASSET_V}"></script>
<script defer src="/js/promedia-gallery.js?v=${ASSET_V}"></script>
<script defer src="/js/promedia-live-media.js?v=${ASSET_V}"></script>
<script defer src="/js/promedia-time.js?v=${ASSET_V}"></script>
<script defer src="/js/promedia-global-shell.js"></script>
</body>
</html>`;
}

const CRH_MONTHS = ["yanvar", "fevral", "mart", "aprel", "mayıs", "iyün", "iyül", "avgust", "sentâbr", "oktâbr", "noyabr", "dekabr"];

function formatDate(dateStr, lang) {
  // Коротка дата цифрами (17.11.2026) — як на promedia.report (рішення редактора 19.11.2026).
  if (!dateStr) return "";
  const d = new Date(dateStr);
  if (isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat(lang === "en" ? "en-GB" : lang === "de" ? "de-DE" : lang === "pl" ? "pl-PL" : lang === "fr" ? "fr-FR" : lang === "ja" ? "ja-JP" : "uk-UA", { day: "2-digit", month: "2-digit", year: "numeric", timeZone: "Europe/Kyiv" }).format(d);
}

// Час публікації (рішення Андрія Яніцького, 03.12.2026): сервер пише київський час як
// запасний варіант, а /js/promedia-time.js перераховує його в пояс читача.
// mode: "feed" (картки, головна), "list" (список заголовків із підписами днів), "article".
function formatDateTimeKyiv(dateStr, lang) {
  const date = formatDate(dateStr, lang);
  if (!date) return "";
  const d = new Date(dateStr);
  const time = new Intl.DateTimeFormat("uk-UA", { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone: "Europe/Kyiv" }).format(d);
  return `${date}, ${time}`;
}

export function timeTag(dateStr, lang, mode = "feed") {
  const text = formatDateTimeKyiv(dateStr, lang);
  if (!text) return "";
  return `<time datetime="${escapeHtml(new Date(dateStr).toISOString())}" data-pm-time="${mode}">${escapeHtml(text)}</time>`;
}

// Owner decision (2026-11-17): hide the view counter for the first 24 hours after
// publication, so fresh news never shows "0 views" before GA4 has collected anything.
const VIEWS_VISIBLE_AFTER_MS = 24 * 60 * 60 * 1000;

export function viewsVisible(publishedAt, now = Date.now()) {
  const published = Date.parse(publishedAt);
  return Number.isFinite(published) && now - published >= VIEWS_VISIBLE_AFTER_MS;
}

// Значки «у тексті є фото / відео / аудіо» біля дати.
const MEDIA_LABELS = {
  photo: { uk: (n) => `У тексті ${n} фото`, en: (n) => `${n} photos in the story`, crh: (n) => `Metinde ${n} fotoresim`, de: (n) => `${n} Fotos im Beitrag`, pl: (n) => `Zdjęcia w tekście: ${n}`, fr: (n) => `${n} photos dans l’article`, ja: (n) => `記事内の写真${n}枚` },
  video: { uk: (n) => n > 1 ? `У тексті ${n} відео` : "У тексті є відео", en: (n) => n > 1 ? `${n} videos in the story` : "Video in the story", crh: (n) => n > 1 ? `Metinde ${n} video` : "Metinde video bar", de: (n) => n > 1 ? `${n} Videos im Beitrag` : "Video im Beitrag", pl: (n) => n > 1 ? `Filmy w tekście: ${n}` : "W tekście jest wideo", fr: (n) => n > 1 ? `${n} vidéos dans l’article` : "Vidéo dans l’article", ja: (n) => n > 1 ? `記事内の動画${n}本` : "記事内に動画あり" },
  audio: { uk: () => "У тексті є аудіозапис", en: () => "Audio recording in the story", crh: () => "Metinde audio yazı bar", de: () => "Audioaufnahme im Beitrag", pl: () => "W tekście jest nagranie audio", fr: () => "Enregistrement audio dans l’article", ja: () => "記事内に音声あり" }
};
const MEDIA_ICONS = {
  photo: '<path d="M4 8h3l2-2.5h6L17 8h3a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1Z"/><circle cx="12" cy="13" r="3.5"/>',
  video: '<rect x="2.5" y="7" width="13" height="10" rx="2"/><path d="m15.5 10.5 6-3.5v10l-6-3.5z"/>',
  audio: '<circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5z" fill="currentColor"/>'
};
function articleMediaBadges(article, lang) {
  let photos = Number(article.media_photos), video = Number(article.media_video) || 0, audio = Boolean(Number(article.media_audio));
  if (!Number.isFinite(photos) && typeof article.body_md === "string") {
    const md = article.body_md;
    photos = (md.match(/!\[/g) || []).length;
    video = (md.match(/\[youtube\]\(/gi) || []).length;
    audio = /\[audio\]\(/i.test(md);
  }
  const items = [];
  if (photos >= 2) items.push(["photo", photos]);
  if (video > 0) items.push(["video", video]);
  if (audio) items.push(["audio"]);
  if (!items.length) return "";
  return `<span class="article-media-badges">${items.map(([kind, n]) => {
    const label = pick(MEDIA_LABELS[kind], lang)(n);
    return `<span class="article-media-badge" role="img" title="${escapeHtml(label)}" aria-label="${escapeHtml(label)}"><svg aria-hidden="true" viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round">${MEDIA_ICONS[kind]}</svg>${kind === "photo" || (kind === "video" && n > 1) ? `<span>${n}</span>` : ""}</span>`;
  }).join("")}</span>`;
}

// Плеєр «Слухати статтю»: озвучка синтезатором мовлення (лише українська й англійська).
const LISTEN_LABEL = { uk: "Слухати статтю", en: "Listen to this story" };
const LISTEN_NOTE = { uk: "Озвучено синтезатором мовлення Google", en: "Read by a Google text-to-speech voice" };
const MINUTES = { uk: "хв", en: "min" };
function listenPlayer(article, lang) {
  const tts = typeof TTS !== "undefined" ? TTS : {};
  const entry = tts[article.slug] && tts[article.slug][lang];
  if (!entry || !LISTEN_LABEL[lang]) return "";
  return `<div class="article-listen"><p class="article-listen-title"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.7"><circle cx="12" cy="12" r="9"/><path d="m10 8.5 5.5 3.5-5.5 3.5z" fill="currentColor"/></svg>${LISTEN_LABEL[lang]} · ${entry.minutes} ${MINUTES[lang]}</p><audio controls preload="none" src="${escapeHtml(entry.file)}"></audio><p class="article-listen-note">${LISTEN_NOTE[lang]}</p></div>`;
}

function articleMeta(article, lang, now = Date.now(), timeMode = "feed") {
  let tags = []; try { tags = JSON.parse(article.tags || "[]"); } catch (_) {}
  const series = [seriesBadge(tags, lang), storyBadge(article, lang)].filter(Boolean).join(" ");
  return `${deadlineBadge(article, lang, now)}<div class="article-meta"><p class="article-date">${timeTag(article.published_at, lang, timeMode)}${series ? ` ${series}` : ""}</p>${articleViews(article, lang, now)}${articleMediaBadges(article, lang)}</div>`;
}

// Плашка дедлайну можливості (розділ «Можливості», 12.12.2026): «Дедлайн 1 січня · лишилося 20 днів».
function deadlineBadge(article, lang, now = Date.now()) {
  if (!article.deadline_at) return "";
  const text = deadlineBadgeText(article.deadline_at, lang, new Date(now));
  if (!text) return "";
  const rolling = article.deadline_at === "rolling";
  return `<p class="deadline-badge${!rolling && isExpired(article.deadline_at, new Date(now)) ? " deadline-badge--closed" : ""}">${rolling ? `<span class="deadline-badge-text">${escapeHtml(text)}</span>` : `<time datetime="${escapeHtml(article.deadline_at)}">${escapeHtml(text)}</time>`}</p>`;
}

function articleViews(article, lang, now = Date.now()) {
  const count = article.view_count;
  const labels = { uk: "Перегляди", en: "Views", crh: "Baqıluvlar", de: "Aufrufe", pl: "Wyświetlenia", fr: "Vues", ja: "閲覧数" };
  const hints = { uk: "Перегляди за даними Google Analytics", en: "Page views from Google Analytics", crh: "Google Analytics malümatlarına köre baqıluvlar", de: "Seitenaufrufe laut Google Analytics", pl: "Wyświetlenia według Google Analytics", fr: "Pages vues selon Google Analytics", ja: "Google Analyticsによる閲覧数" };
  const views = Number.isSafeInteger(count) && count >= 0 && viewsVisible(article.published_at, now)
    ? `<span class="article-views" role="img" title="${pick(hints, lang)}" aria-label="${pick(labels, lang)}: ${count}"><svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/></svg><span>${new Intl.NumberFormat(lang === "en" ? "en-GB" : lang === "de" ? "de-DE" : lang === "pl" ? "pl-PL" : lang === "fr" ? "fr-FR" : lang === "ja" ? "ja-JP" : "uk-UA").format(count)}</span></span>`
    : "";
  return views;
}

function localizedField(article, field, lang) {
  const normalize = field === "title" ? normalizeUkrainianTitle : normalizeUkrainianQuotes;
  if (lang === "uk") return normalize(article[field]);
  const localized = article[`${field}_${lang}`];
  // Польська: назви міст — офіційні польські (KSNG), навіть якщо переклад зроблено зі старими формами.
  if (lang === "pl" && localized) return normalizePolish(localized);
  if (lang === "fr" && localized) return normalizeFrench(localized);
  if (lang === "ja" && localized) return normalizeJapanese(localized);
  return localized || normalize(article[field]);
}

function articleTitle(article, lang) {
  return localizedField(article, "title", lang);
}
function articleExcerpt(article, lang) {
  // The excerpt is shown as plain text (cards, lead, share text, meta description),
  // so markdown links in it become just their label instead of raw [text](url).
  const raw = String(localizedField(article, "excerpt", lang) || "")
    .replace(/\[([^\]]+)\]\((?:https?:\/\/|\/)[^\s)]+\)/g, "$1");
  return raw || markdownToPlainText(localizedField(article, "body_md", lang), 200);
}

const ALL_LABEL = { uk: "Усі", en: "All", crh: "Episi", de: "Alle", pl: "Wszystkie", fr: "Tout", ja: "すべて" };
const CATEGORY_NAV_ARIA = { uk: "Рубрики новин", en: "News categories", crh: "Haber kategoriyaları", de: "Nachrichtenrubriken", pl: "Działy wiadomości", fr: "Rubriques", ja: "カテゴリー" };
const CATEGORY_NAV_KIND = { "Ексклюзив": "exclusive", "Новини": "news", "Статті": "articles", "Пресреліз": "press", "Анонс": "announce" };
// Підписи фільтра форматів на головній (множина: «Пресрелізи», «Анонси»).
const CATEGORY_NAV_LABELS = {
  "Ексклюзив": { uk: "Ексклюзив", en: "Exclusive", crh: "Eksklüziv", de: "Exklusiv", pl: "Na wyłączność", fr: "Exclusivité", ja: "独自" },
  "Новини": { uk: "Новини", en: "News", crh: "Haberler", de: "Nachrichten", pl: "Wiadomości", fr: "Actualités", ja: "ニュース" },
  "Статті": { uk: "Статті", en: "Articles", crh: "Maqaleler", de: "Artikel", pl: "Artykuły", fr: "Articles", ja: "記事" },
  "Пресреліз": { uk: "Пресрелізи", en: "Press releases", crh: "Basın bildirileri", de: "Pressemitteilungen", pl: "Komunikaty prasowe", fr: "Communiqués de presse", ja: "プレスリリース" },
  "Анонс": { uk: "Анонси", en: "Announcements", crh: "İlânlar", de: "Ankündigungen", pl: "Zapowiedzi", fr: "Annonces", ja: "お知らせ" }
};

// Той самий тег, що й OPPORTUNITY_TAG у ./opportunities.js (тут окремо, бо тести підставляють render.js без імпортів).
const OPPORTUNITY_TAG = "Можливості";
const OPPORTUNITIES_LABEL = { uk: "Можливості", en: "Opportunities", crh: "İmkânlar", de: "Chancen", pl: "Możliwości", fr: "Opportunités", ja: "募集・機会" };
const OPPORTUNITIES_INTRO = {
  uk: "Гранти, стипендії, тренінги, конкурси й премії для журналістів і медіа. Угорі — ті, де дедлайн найближчий.",
  en: "Grants, fellowships, trainings, contests and awards for journalists and media. The nearest deadlines come first.",
  crh: "Jurnalistler ve mediya içün grantlar, stipendiyalar, treningler, yarışlar ve mukâfatlar. Eñ yaqın soñ müddetler — yuqarıda.",
  de: "Förderungen, Stipendien, Trainings, Wettbewerbe und Preise für Journalistinnen, Journalisten und Medien. Die nächsten Fristen stehen oben.",
  pl: "Granty, stypendia, szkolenia, konkursy i nagrody dla dziennikarzy i mediów. Na górze — najbliższe terminy.",
  fr: "Subventions, bourses, formations, concours et prix pour journalistes et médias. Les dates limites les plus proches en premier.", ja: "ジャーナリストとメディアのための助成金、奨学金、研修、コンテスト、賞。締め切りが近い順に掲載。"
};
const OPPORTUNITIES_OPEN = { uk: "Актуальні", en: "Open now", crh: "Aktual", de: "Offen", pl: "Aktualne", fr: "En cours", ja: "募集中" };
const OPPORTUNITIES_ARCHIVE = { uk: "Архів", en: "Archive", crh: "Arhiv", de: "Archiv", pl: "Archiwum", fr: "Archives", ja: "アーカイブ" };
const OPPORTUNITIES_CLOSED = { uk: "Завершені", en: "Closed", crh: "Tamamlanğanlar", de: "Abgelaufen", pl: "Zakończone", fr: "Clôturées", ja: "終了" };
const OPPORTUNITIES_NONE_OPEN = { uk: "Зараз відкритих можливостей немає — нові з'являються щотижня.", en: "No open opportunities right now — new ones appear every week.", crh: "Şimdi açıq imkânlar yoq — yañıları er afta peyda ola.", de: "Gerade keine offenen Ausschreibungen — jede Woche kommen neue hinzu.", pl: "Teraz nie ma otwartych możliwości — nowe pojawiają się co tydzień.", fr: "Aucune opportunité ouverte pour l’instant — de nouvelles arrivent chaque semaine.", ja: "現在募集中の案件はありません。毎週新しい情報を掲載しています。" };

// «Куди звернутися» в розділі «Можливості» (рішення Андрія Яніцького, 13.12.2026): фільтр за потребами
// і довідник організацій (public/data/support-orgs.json, public/js/promedia-support-finder.js).
// Поки лише українською. Потреби новини беремо з її тегів (поле tags у support-orgs.json дублює цей словник).
const SUPPORT_NEED_TAGS = {
  "безпека журналістів": "zakhyst", "тактична медицина": "zakhyst", "цифрова безпека": "tsyfra", "кібербезпека": "tsyfra",
  "психологічна підтримка": "psykholoh", "ретрити": "retryt", "гранти": "hrant", "стипендії": "stypendiia",
  "навчання": "navchannia", "премії": "premiia", "штучний інтелект": "shi", "розвиток спільнот": "spilnoty",
  "бізнес-моделі медіа": "biznes", "медіа й бізнес": "biznes",
  "коворкінг": "kovorkinh", "релокація": "relokatsiia",
  "вакансії": "vakansiia", "фриланс": "frilans"
};
function supportNeedsFor(article) {
  let tags = []; try { tags = JSON.parse(article.tags || "[]"); } catch (_) {}
  const needs = new Set();
  for (const t of tags) { const n = SUPPORT_NEED_TAGS[String(t).trim().toLocaleLowerCase("uk")]; if (n) needs.add(n); }
  if (Array.isArray(article.support_needs)) article.support_needs.forEach(n => needs.add(n));
  return [...needs];
}
function supportFinder(lang, part) {
  if (lang !== "uk") return "";
  if (part === "chips") return `<section class="support-finder" id="pm-support-finder" hidden>
      <h2>Що вам потрібно?</h2>
      <p class="sf-lead">Оберіть вид допомоги — покажемо відкриті можливості й організації, до яких варто звернутися.</p>
      <div class="sf-groups"></div>
      <div class="sf-panel" id="sf-panel" hidden></div>
      <div class="sf-picked"></div>
    </section>`;
  return `<section class="support-orgs" id="pm-support-orgs" hidden>
      <h2 class="sf-orgs-title">Організації, які допомагають постійно</h2>
      <div class="sf-orgs"></div>
      <p class="sf-updated"></p>
    </section>
    <script defer src="/js/promedia-support-finder.js?v=${ASSET_V}"></script>`;
}

// «Куди ще звернутися» під новиною-можливістю (рішення Андрія Яніцького, 13.12.2026): 2–3 організації
// з довідника (public/data/support-orgs.json) з тими самими потребами, що й можливість (за її тегами).
// Заповнює public/js/promedia-support-related.js. Поки лише українською.
function supportRelated(article, tags, lang) {
  if (lang !== "uk" || !tags.some(t => ["можливості", "анонс"].includes(String(t).trim().toLocaleLowerCase("uk")))) return "";
  return `<section class="support-related" id="pm-support-related" data-needs="${escapeHtml(supportNeedsFor(article).join(" "))}" hidden>
    <h2>Куди ще звернутися</h2>
    <div class="sf-orgs"></div>
    <p class="support-related-more"><a href="/?tag=${encodeURIComponent("Можливості")}">Усі можливості й організації за вашими потребами →</a></p>
  </section>
  <script defer src="/js/promedia-support-related.js?v=${ASSET_V}"></script>`;
}

// Рубрики у фільтрі на головній. «Новини» й «Статті» окремими вкладками не показуємо —
// досить «Усі» та «Ексклюзив» (рішення Андрія Яніцького, 12.12.2026). Самі теги лишаються.
const NAV_CATEGORIES = ["Ексклюзив", "Пресреліз"];

const TOP_NAV_LABEL = { uk: "Топ", en: "Top", crh: "Top", de: "Top", pl: "Top", fr: "Top", ja: "トップ" };

function categoryNav(lang, activeTag, activeSort) {
  const labels = { all: pick(ALL_LABEL, lang), ...Object.fromEntries(NAV_CATEGORIES.map(category => [category, pick(CATEGORY_NAV_LABELS[category], lang)])) };
  const allHref = `${langPrefix(lang)}/`;
  const items = [
    `<a class="category-link${!activeTag && !activeSort ? " active" : ""}" href="${allHref}">${labels.all}</a>`,
    // «Можливості» — одразу після «Усі», виділена (рішення Андрія Яніцького, 12.12.2026).
    `<a class="category-link category-link--opportunities${activeTag === OPPORTUNITY_TAG ? " active" : ""}" href="${langPrefix(lang)}/?tag=${encodeURIComponent(OPPORTUNITY_TAG)}">${pick(OPPORTUNITIES_LABEL, lang)}</a>`,
    `<a class="category-link category-link--top${activeSort === "top" ? " active" : ""}" href="${langPrefix(lang)}/?sort=top">${pick(TOP_NAV_LABEL, lang)}</a>`,
    ...NAV_CATEGORIES.map((category) => {
      const query = `?tag=${encodeURIComponent(category)}`;
      return `<a class="category-link category-link--${CATEGORY_NAV_KIND[category]}${activeTag === category ? " active" : ""}" href="${langPrefix(lang)}/${query}">${labels[category]}</a>`;
    })
  ];
  // «Блоги» — між «Ексклюзивом» і «Пресрелізами», щойно є хоч один допис (рішення Андрія Яніцького, 31.12.2026).
  const blogPosts = typeof BLOG_AUTHORS !== "undefined" ? BLOG_AUTHORS.reduce((n, b) => n + b.posts.length, 0) : 0;
  if (blogPosts) items.splice(4, 0, `<a class="category-link category-link--exclusive${activeTag === BLOG_RUBRIC ? " active" : ""}" href="${langPrefix(lang)}/?tag=${encodeURIComponent(BLOG_RUBRIC)}">${pick(BLOGS_LABEL, lang)}</a>`);
  return `<nav class="category-nav" aria-label="${pick(CATEGORY_NAV_ARIA, lang)}">${items.join("")}</nav>`;
}

const TOP_STORY_LABEL = { uk: "У центрі уваги", en: "Top story", crh: "Baş haber", de: "Im Fokus", pl: "W centrum uwagi", fr: "À la une", ja: "注目" };

function articleCard(article, lang, baseUrl, variant, frontPage = true) {
  const blog = articleBlog(article);
  if (blog) return blogCard(article, blog.author, lang, baseUrl);
  const title = articleTitle(article, lang);
  const excerpt = articleExcerpt(article, lang);
  const tags = JSON.parse(article.tags || "[]");
  const isArticle = tags.some(t => tagLookupKey(t) === "статті");
  const contentKind = isArticle ? "article" : isPressRelease(tags) ? "press-release" : isAnnouncement(tags) ? "announcement" : tags.some(t => tagLookupKey(t) === "заяви") ? "statement" : tags.some(t => tagLookupKey(t) === "новини") ? "news" : "other";
  const cardVariant = variant || "visual";
  const coverUrl = articleCover(article, lang);
  const showCover = coverUrl && (cardVariant !== "text" || isArticle);
  const articleHref = `${baseUrl}${langPrefix(lang)}/article/${escapeHtml(article.slug)}`;
  const cover = showCover
    ? `<a class="article-card-media${cardVariant === "text" ? " article-card-media--mobile-only" : ""}${seriesFrameClass(tags)}" href="${articleHref}">
        ${liveFrame(articleCoverMetadata(article, lang), `<img class="article-card-img" src="${escapeHtml(coverUrl)}" alt="${escapeHtml(articleCoverAlt(article, lang, title))}"${articleFocalStyle(article, lang, cardVariant === "hero" ? "desktop" : "feed")} loading="${cardVariant === "hero" ? "eager" : "lazy"}" />`)}
      </a>`
    : "";
  return `
<article class="article-card article-card--${cardVariant}${frontPage && article.card_style === "hero" ? " article-card--photo" : ""}${article.is_important ? " article-card--important" : ""}" data-content-kind="${contentKind}">
  ${cover}
  <div class="article-card-body">
    ${tags.length ? tagLinks(tags, lang) : ""}
    ${leadMeta(article, lang, "feed", " article-card-kicker")}
    <${cardVariant === "hero" ? "h1" : "h3"}><a href="${articleHref}">${escapeHtml(title)}</a></${cardVariant === "hero" ? "h1" : "h3"}>
    <p class="article-excerpt">${escapeHtml(excerpt)}</p>
    ${articleMeta(article, lang)}
  </div>
</article>`;
}

// Картка у стрічці завжди з фото: варіантів «без фото» більше немає.
function articleCardVariant() {
  return "visual";
}

const SHARE_LABELS = {
  en: { title: "Share", instagram: "Instagram: share to your story", copy: "Copy this link and paste it into Instagram", copied: "Link copied. Paste it into an Instagram message or a story link sticker." },
  uk: { title: "Поширити", instagram: "Instagram: поширити в сторіз", copy: "Скопіюйте посилання та вставте в Instagram", copied: "Посилання скопійовано. Вставте його в повідомлення Instagram або стікер посилання в історії." },
  crh: { title: "Paylaş", instagram: "Instagram: hikâyede paylaşmaq", copy: "Bağlantını kopiyalañız ve Instagram'ğa yapıştırıñız", copied: "Bağlantı kopiyalandı. Onı Instagram mesajına ya da hikâyedeki bağlantı etiketine yapıştırıñız." },
  de: { title: "Teilen", instagram: "Instagram: in der Story teilen", copy: "Link kopieren und in Instagram einfügen", copied: "Link kopiert. Fügen Sie ihn in eine Instagram-Nachricht oder einen Link-Sticker in Ihrer Story ein." }, pl: { title: "Udostępnij", instagram: "Instagram: udostępnij w relacji", copy: "Skopiuj link i wklej go na Instagramie", copied: "Link skopiowany. Wklej go w wiadomości na Instagramie albo w naklejce z linkiem w relacji." }, fr: { title: "Partager", instagram: "Instagram : partager en story", copy: "Copier le lien et le coller dans Instagram", copied: "Lien copié. Collez-le dans un message Instagram ou dans un sticker lien de votre story." }, ja: { title: "共有", instagram: "Instagram：ストーリーズで共有", copy: "リンクをコピーしてInstagramに貼り付け", copied: "リンクをコピーしました。Instagramのメッセージかストーリーズのリンクスタンプに貼り付けてください。" }
};

// Inline brand icons keep the share controls independent of external icon services.
const SHARE_ICON_PATHS = {
  Facebook: "M13.7 21v-8h2.8l.4-3.2h-3.2V7.7c0-.9.3-1.6 1.7-1.6h1.8V3.2c-.3 0-1.4-.2-2.6-.2-2.6 0-4.4 1.6-4.4 4.5v2.3H7.3V13h2.9v8h3.5Z",
  X: "M18.901 1.153h3.68l-8.04 9.19L24 22.846h-7.406l-5.8-7.584-6.64 7.584H.47l8.6-9.835L0 1.154h7.594l5.243 6.932ZM17.61 20.644h2.039L6.486 3.24H4.298Z",
  Threads: "M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z",
  LinkedIn: "M4.98 3.5A2.5 2.5 0 1 1 5 8.5a2.5 2.5 0 0 1-.02-5ZM3 10h4v11H3V10Zm6 0h3.8v1.5h.05c.53-1 1.83-2.05 3.77-2.05C20.65 9.45 21 12.1 21 15.55V21h-4v-4.83c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55V21H9V10Z",
  YouTube: "M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4L15.8 12l-6.2 3.6Z",
  Telegram: "M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z",
  Bluesky: "M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z",
  Instagram: "M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm10.5 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"
};

function shareIcon(network) {
  return `<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="${SHARE_ICON_PATHS[network]}" /></svg>`;
}

// «Бажані джерела» Google: читач додає news.promedia.report, і Google частіше
// показує наші новини в Top Stories / Discover. Звичайне посилання (deeplink),
// без стороннього скрипту Google; кліки рахує promedia-story-share.js.
const GOOGLE_SOURCE_URL = "https://www.google.com/preferences/source?q=news.promedia.report";
const GOOGLE_SOURCE_COPY = {
  uk: { aria: "Додати «ПроМедіа» до бажаних джерел Google", button: "Додати", text: "Додайте «ПроМедіа» до бажаних джерел Google — і наші новини траплятимуться вам частіше." },
  en: { aria: "Add ProMedia as a preferred source on Google", button: "Add", text: "Add ProMedia as a preferred source on Google to see our news more often." },
  crh: { aria: "«ProMedia»-nı Google-da tercih etilgen menbalarğa qoşmaq", button: "Qoşmaq", text: "«ProMedia»-nı Google-da tercih etilgen menbalarğa qoşuñız — haberlerimiz sizge daa sıq rastkelir." },
  de: { aria: "ProMedia als bevorzugte Quelle bei Google hinzufügen", button: "Hinzufügen", text: "Fügen Sie ProMedia bei Google als bevorzugte Quelle hinzu, dann sehen Sie unsere Nachrichten häufiger." }, pl: { aria: "Dodaj ProMedia jako preferowane źródło w Google", button: "Dodaj", text: "Dodaj ProMedia jako preferowane źródło w Google, a częściej zobaczysz nasze wiadomości." }, fr: { aria: "Ajouter ProMedia comme source préférée sur Google", button: "Ajouter", text: "Ajoutez ProMedia comme source préférée sur Google pour voir plus souvent nos actualités." }, ja: { aria: "GoogleでProMediaを優先ソースに追加", button: "追加", text: "GoogleでProMediaを優先ソースに追加すると、私たちのニュースがより多く表示されます。" }
};
const GOOGLE_G_MONO = '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M23.5 12.27c0-.85-.08-1.67-.22-2.45H12v4.64h6.45a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.57-5.17 3.57-8.81Z"/><path d="M12 24c3.24 0 5.96-1.07 7.94-2.91l-3.88-3.01c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.11A12 12 0 0 0 12 24Z"/><path d="M5.29 14.28a7.2 7.2 0 0 1 0-4.56V6.61H1.28a12 12 0 0 0 0 10.78l4.01-3.11Z"/><path d="M12 4.77c1.76 0 3.34.61 4.59 1.8l3.44-3.44A11.5 11.5 0 0 0 12 0 12 12 0 0 0 1.28 6.61l4.01 3.11C6.23 6.88 8.88 4.77 12 4.77Z"/></svg>';

// Компактна плашка стоїть на місці тонкої лінії між текстом новини й службовими
// примітками (фото, джерела); лінія лишається в HTML прихованою, бо від неї
// залежить курсив приміток. Якщо приміток немає — плашка йде після тексту.
const NOTES_DIVIDER = '<hr class="article-notes-divider" />';
function withGoogleSourceStrip(html, lang) {
  const strip = googleSourceCta(lang, "in-text");
  // Вставка всередині тексту — після третього абзацу, але не серед приміток.
  const notesAt = html.indexOf(NOTES_DIVIDER);
  const body = notesAt === -1 ? html : html.slice(0, notesAt);
  let pos = -1;
  for (let i = 0, from = 0; i < 3; i += 1) {
    const at = body.indexOf("</p>", from);
    if (at === -1) { pos = -1; break; }
    pos = at + 4; from = pos;
  }
  if (pos !== -1 && body.indexOf("</p>", pos) !== -1) return html.slice(0, pos) + strip + html.slice(pos);
  return notesAt === -1 ? html + strip : html.slice(0, notesAt) + strip + html.slice(notesAt);
}

function googleSourceCta(lang, placement) {
  const copy = pick(GOOGLE_SOURCE_COPY, lang);
  const text = copy.text;
  return `<aside class="google-source-cta google-source-cta--${escapeHtml(placement)}" aria-label="${escapeHtml(copy.aria)}">
  <p>${escapeHtml(text)}</p>
  <a class="google-source-button" href="${GOOGLE_SOURCE_URL}" target="_blank" rel="noopener" data-google-source="${escapeHtml(placement)}" aria-label="${escapeHtml(copy.aria)}">${GOOGLE_G_MONO}<span>${escapeHtml(copy.button)}</span></a>
</aside>`;
}

// «Стежте за ПроМедіа» (owner, 2026-11-23): кінець новини й права колонка. Telegram і Bluesky — з 07.12.2026.
const PROMEDIA_SOCIALS = [
  ["Facebook", "https://www.facebook.com/promediaukraine"],
  ["Instagram", "https://www.instagram.com/promediaua/"],
  ["Threads", "https://www.threads.com/@promediaua"],
  ["Telegram", "https://t.me/promedia_report"],
  ["Bluesky", "https://bsky.app/profile/promedia.report"],
  ["LinkedIn", "https://www.linkedin.com/company/promediaukraine"],
  ["YouTube", "https://www.youtube.com/@prostirmedia"]
];
const FOLLOW_LABEL = { uk: "Стежте за ПроМедіа", en: "Follow ProMedia", crh: "ProMedia-nı taqip etiñiz", de: "Folgen Sie ProMedia", pl: "Obserwuj ProMedia", fr: "Suivez ProMedia", ja: "ProMediaをフォロー" };
function followBlock(lang, placement) {
  const label = pick(FOLLOW_LABEL, lang);
  return `<section class="pm-follow pm-follow--${placement}"${placement === "sidebar" ? ' role="group"' : ""} aria-label="${escapeHtml(label)}">
  <span class="pm-follow-title">${escapeHtml(label)}</span>
  <div class="pm-follow-links">${PROMEDIA_SOCIALS.map(([name, href]) => `<a href="${href}" target="_blank" rel="noopener" data-follow="${placement}" aria-label="${escapeHtml(`${label}: ${name}`)}" title="${name}">${shareIcon(name)}</a>`).join("")}</div>
</section>`;
}

function articleShareBlock({ title, excerpt, articleUrl, lang, coverUrl, coverFocus }) {
  const encodedUrl = encodeURIComponent(articleUrl);
  const encodedTitle = encodeURIComponent(title);
  const encodedText = encodeURIComponent(`${title}\n\n${articleUrl}`);
  const labels = pick(SHARE_LABELS, lang);
  const links = [
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${encodedUrl}`],
    ["X", `https://twitter.com/intent/tweet?url=${encodedUrl}&text=${encodedTitle}`],
    ["Threads", `https://www.threads.net/intent/post?text=${encodedText}`],
    // На Android — прямо в застосунок LinkedIn (promedia-story-share.js); на iPhone і комп'ютері — share-offsite.
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${encodedUrl}`]
  ];
  return `
<section class="article-share" aria-label="${escapeHtml(labels.title)}">
  <span>${escapeHtml(labels.title)}</span>
  <div class="article-share-links">
    ${links.map(([label, href]) => `<a href="${escapeHtml(href)}"${label === "LinkedIn" ? ` data-share-native data-share-title="${escapeHtml(title)}" data-share-url="${escapeHtml(articleUrl)}"` : ""} target="_blank" rel="noopener" aria-label="${escapeHtml(`${labels.title}: ${label}`)}" title="${escapeHtml(label)}">${shareIcon(label)}</a>`).join("")}
    <button type="button" data-share-instagram data-share-cover="${escapeHtml(coverUrl || "")}" data-share-focus="${escapeHtml(coverFocus || "")}" data-share-title="${escapeHtml(title)}" data-share-text="${escapeHtml(excerpt)}" data-share-url="${escapeHtml(articleUrl)}" data-copy="${escapeHtml(labels.copy)}" data-copied="${escapeHtml(labels.copied)}" aria-label="${escapeHtml(`${labels.title}: Instagram`)}" title="${escapeHtml(labels.instagram)}">${shareIcon("Instagram")}</button>
    <a href="${GOOGLE_SOURCE_URL}" target="_blank" rel="noopener" data-google-source="share-row" aria-label="${escapeHtml(pick(GOOGLE_SOURCE_COPY, lang).aria)}" title="${escapeHtml(pick(GOOGLE_SOURCE_COPY, lang).aria)}">${GOOGLE_G_MONO}</a>
  </div>
  <p class="article-share-status" data-share-status role="status"></p>
</section>`;
}

const NO_ARTICLES_LABEL = { uk: "Статей поки немає.", en: "No articles yet.", crh: "Şimdilik maqale yoq.", de: "Noch keine Beiträge auf Deutsch.", pl: "Brak jeszcze materiałów po polsku.", fr: "Aucun article en français pour le moment.", ja: "日本語の記事はまだありません。" };
const TOP_STORIES_ARIA = { uk: "Головні новини", en: "Top stories", crh: "Baş haberler", de: "Top-Nachrichten", pl: "Najważniejsze wiadomości", fr: "Les plus importantes", ja: "主要ニュース" };
const LATEST_NEWS_LABEL = { uk: "Останні новини", en: "Latest news", crh: "Soñki haberler", de: "Neueste Nachrichten", pl: "Najnowsze wiadomości", fr: "Dernières actualités", ja: "最新ニュース" };

export const PRACTICE_TOPICS = [
  { id: "audience", labels: { uk: "Залучати аудиторію", en: "Engage audiences", crh: "Auditoriyanı celp etmek", de: "Publikum gewinnen", pl: "Angażować odbiorców", fr: "Fidéliser le public", ja: "読者をつなぎとめる" }, tags: ["медійні спільноти", "медіаспільноти", "Медіаспільноти", "членство", "карта спільнот"] },
  { id: "money", labels: { uk: "Знаходити гроші", en: "Find funding", crh: "Malî imkânlar tapmaq", de: "Finanzierung finden", pl: "Znajdować finansowanie", fr: "Trouver des financements", ja: "資金を見つける" }, tags: ["локальний бізнес", "фінансування", "фандрейзинг", "медіапідприємництво", "членство"] },
  { id: "technology", labels: { uk: "Автоматизувати роботу", en: "Automate work", crh: "İşni avtomatlaştırmaq", de: "Arbeit automatisieren", pl: "Automatyzować pracę", fr: "Automatiser le travail", ja: "業務を自動化する" }, tags: ["штучний інтелект", "Штучний інтелект", "ШІ", "автоматизація", "відкриті дані", "фактчекінг"] },
  { id: "team", labels: { uk: "Розвивати команду", en: "Develop your team", crh: "Komandanı inkişaf ettirmek", de: "Team entwickeln", pl: "Rozwijać zespół", fr: "Développer l’équipe", ja: "チームを育てる" }, tags: ["журналістська освіта", "освіта", "навчання", "безпека журналістів", "ейджизм"] }
];

const TOPIC_DESCRIPTIONS = {
  audience: {
    uk: "Як редакції створюють спільноти, залучають читачів до роботи над матеріалами та розвивають програми членства.",
    en: "How newsrooms build communities, involve readers in reporting and develop membership programmes.",
    crh: "Redaktsiyalar toplulıqlarnı nasıl qura, oquyıcılarnı haber azırlamağa nasıl celp ete ve azalıq programlarını nasıl inkişaf ettire.",
    de: "Wie Redaktionen Communitys aufbauen, Leserinnen und Leser an Recherchen beteiligen und Mitgliedschaftsprogramme entwickeln.",
    pl: "Jak redakcje budują społeczności, angażują czytelników w pracę nad materiałami i rozwijają programy członkowskie.",
    fr: "Comment les rédactions créent des communautés, associent les lecteurs aux enquêtes et développent des programmes d’adhésion.", ja: "編集部がどのようにコミュニティを築き、読者を取材に巻き込み、会員制度を育てているか。"
  },
  money: {
    uk: "Звідки медіа отримують гроші та як редакції поєднують підтримку читачів, гранти й партнерства з місцевим бізнесом.",
    en: "How media outlets combine reader revenue, grants and partnerships with local businesses.",
    crh: "Media oquyıcılarnıñ destegini, grantlarnı ve yerli biznesnen işbirligini nasıl birleştire.",
    de: "Wie Medien Einnahmen aus der Leserschaft, Fördermittel und Partnerschaften mit lokalen Unternehmen kombinieren.",
    pl: "Jak media łączą wsparcie czytelników, granty i współpracę z lokalnymi firmami.",
    fr: "Comment les médias associent soutien des lecteurs, subventions et partenariats avec les entreprises locales.", ja: "メディアが読者の支援、助成金、地元企業との提携をどう組み合わせているか。"
  },
  technology: {
    uk: "Як журналісти використовують штучний інтелект, аналізують відкриті дані й перевіряють факти. Приклади та інструменти для редакцій.",
    en: "How journalists use AI, analyse open data and check facts. Tools and examples from newsrooms.",
    crh: "Jurnalistler suniy zekânı nasıl qullana, açıq malümatnı nasıl talil ete ve faktlarnı nasıl teşkere. Redaktsiyalar içün aletler ve misaller.",
    de: "Wie Journalisten KI einsetzen, offene Daten analysieren und Fakten prüfen. Werkzeuge und Beispiele aus Redaktionen.",
    pl: "Jak dziennikarze wykorzystują sztuczną inteligencję, analizują otwarte dane i weryfikują fakty. Narzędzia i przykłady z redakcji.",
    fr: "Comment les journalistes utilisent l’IA, analysent les données ouvertes et vérifient les faits. Outils et exemples en rédaction.", ja: "ジャーナリストがAIを使い、オープンデータを分析し、ファクトチェックをする方法。編集部で使えるツールと事例。"
  },
  team: {
    uk: "Де навчатися журналістики, як розвивати професійні навички й дбати про безпеку колег у редакції та під час відряджень.",
    en: "Journalism education, professional development and ways to keep reporters safe in the newsroom and on assignment.",
    crh: "Jurnalistika tahsili, meslekî inkişaf ve jurnalistlerniñ redaktsiyada ve iş seferinde telükesizligi.",
    de: "Journalistische Ausbildung, Weiterbildung und Sicherheit für Reporter in der Redaktion und unterwegs.",
    pl: "Edukacja dziennikarska, rozwój zawodowy i bezpieczeństwo reporterów w redakcji i w terenie.",
    fr: "Formation au journalisme, développement professionnel et sécurité des journalistes en rédaction et sur le terrain.", ja: "ジャーナリズム教育、職業能力の向上、そして編集部と現場でのジャーナリストの安全。"
  }
};

function articleTags(article) {
  try { const tags = JSON.parse(article.tags || "[]"); return Array.isArray(tags) ? tags : []; } catch { return []; }
}

const PRACTICE_COPY = {
  uk: { title: "Новини медіа та комунікацій", intro: "Новини медіа, журналістики та комунікацій для українських редакцій: ринок, дослідження, можливості, законодавство.", needs: "Що потрібно вашій редакції?", practice: "Взяти в роботу", latest: "Останні публікації", all: "Усі матеріали", research: "Дослідження", organisation: "ПроМедіа: події та проєкти", services: "Інструменти ПроМедіа", guide: "Посібник із розвитку спільнот", atlas: "Атлас Медіа", jobs: "Робота в медіа", filtered: "Матеріали за темою" },
  en: { title: "Media and communications news", intro: "Media, journalism and communications news for Ukrainian newsrooms: market, research, opportunities, regulation.", needs: "What does your newsroom need?", practice: "Put into practice", latest: "Latest publications", all: "All publications", research: "Research", organisation: "ProMedia: events and projects", services: "ProMedia tools", guide: "Community development guide", atlas: "Media Atlas", jobs: "Media jobs", filtered: "Explore this topic" },
  crh: { title: "Mediya ve kommunikatsiya haberleri", intro: "Ukrayina redaktsiyaları içün mediya, jurnalistika ve kommunikatsiya haberleri.", needs: "Redaktsiyañızğa ne kerek?", practice: "Amelde qullanıñız", latest: "Soñki neşirler", all: "Bütün neşirler", research: "Tedqiqatlar", organisation: "ProMedia: tedbirler ve leyhalar", services: "ProMedia aletleri", guide: "Cemaatlarnı inkişaf ettirüv qılavuzı", atlas: "Mediya Atlası", jobs: "Mediyada iş", filtered: "Mevzuğa ait neşirler" },
  de: { title: "Nachrichten aus Medien und Kommunikation", intro: "Nachrichten über Medien, Journalismus und Kommunikation aus der Ukraine: Markt, Forschung, Chancen, Regulierung.", needs: "Was braucht Ihre Redaktion?", practice: "In die Praxis umsetzen", latest: "Neueste Beiträge", all: "Alle Beiträge", research: "Forschung", organisation: "ProMedia: Veranstaltungen und Projekte", services: "ProMedia-Tools", guide: "Leitfaden zur Community-Entwicklung", atlas: "Medienatlas", jobs: "Medienjobs", filtered: "Mehr zu diesem Thema" }, pl: { title: "Wiadomości o mediach i komunikacji", intro: "Wiadomości o mediach, dziennikarstwie i komunikacji z Ukrainy: rynek, badania, możliwości, regulacje.", needs: "Czego potrzebuje Twoja redakcja?", practice: "Zastosuj w praktyce", latest: "Najnowsze materiały", all: "Wszystkie materiały", research: "Badania", organisation: "ProMedia: wydarzenia i projekty", services: "Narzędzia ProMedia", guide: "Poradnik rozwoju społeczności", atlas: "Atlas mediów", jobs: "Praca w mediach", filtered: "Więcej na ten temat" }, fr: { title: "Actualités des médias et de la communication", intro: "Actualités des médias, du journalisme et de la communication en Ukraine : marché, recherche, opportunités, régulation.", needs: "De quoi votre rédaction a-t-elle besoin ?", practice: "Passer à la pratique", latest: "Derniers articles", all: "Tous les articles", research: "Recherche", organisation: "ProMedia : événements et projets", services: "Outils de ProMedia", guide: "Guide pour développer une communauté", atlas: "Atlas des médias", jobs: "Emplois dans les médias", filtered: "Sur le même sujet" }, ja: { title: "メディアとコミュニケーションのニュース", intro: "ウクライナのメディア、ジャーナリズム、コミュニケーションに関するニュース：市場、研究、機会、規制。", needs: "あなたの編集部に必要なものは？", practice: "実践に生かす", latest: "最新記事", all: "すべての記事", research: "研究", organisation: "ProMedia：イベントとプロジェクト", services: "ProMediaのツール", guide: "コミュニティづくりのガイド", atlas: "メディア・アトラス", jobs: "メディアの求人", filtered: "同じテーマの記事" }
};


const PROJECT_PROMOS = {
  uk: { label: "Проєкт ПроМедіа", atlas: ["Хто стоїть за українськими медіа?", "Шукайте медіа та їхніх власників в Атласі Медіа.", "Відкрити Атлас"], jobs: ["Знайдіть свою роботу в медіа", "Вакансії та можливості для медійників.", "До вакансій"] },
  en: { label: "A ProMedia project", atlas: ["Who owns Ukrainian media?", "Explore media outlets and their owners in the Media Atlas.", "Open the Atlas"], jobs: ["Find your next media job", "Jobs and opportunities for media professionals.", "Explore jobs"] },
  crh: { label: "ProMedia leyhası", atlas: ["Ukrayina mediyasınıñ saipleri kim?", "Mediya Atlasında mediya ve saiplerini tapıñız.", "Atlasnı aç"], jobs: ["Mediyada iş tapıñız", "Mediya mütehassısları içün vakansiyalar.", "Vakansiyalar"] },
  de: { label: "Ein Projekt von ProMedia", atlas: ["Wem gehören die ukrainischen Medien?", "Medien und ihre Eigentümer im Medienatlas finden.", "Atlas öffnen"], jobs: ["Finden Sie Ihren nächsten Medienjob", "Jobs und Chancen für Medienschaffende.", "Zu den Jobs"] }, pl: { label: "Projekt ProMedia", atlas: ["Do kogo należą ukraińskie media?", "Znajdź media i ich właścicieli w Atlasie mediów.", "Otwórz Atlas"], jobs: ["Znajdź kolejną pracę w mediach", "Oferty pracy i możliwości dla ludzi mediów.", "Zobacz oferty"] }, fr: { label: "Un projet de ProMedia", atlas: ["À qui appartiennent les médias ukrainiens ?", "Trouvez les médias et leurs propriétaires dans l’Atlas des médias.", "Ouvrir l’Atlas"], jobs: ["Trouvez votre prochain emploi dans les médias", "Offres d’emploi et opportunités pour les professionnels des médias.", "Voir les offres"] }, ja: { label: "ProMediaのプロジェクト", atlas: ["ウクライナのメディアは誰のものか", "メディア・アトラスでメディアと所有者を調べる。", "アトラスを開く"], jobs: ["メディアの仕事を探す", "メディア関係者のための求人と機会。", "求人を見る"] }
};

function projectPromo(lang, project, placement) {
  const copy = pick(PROJECT_PROMOS, lang);
  const [title, description, action] = copy[project];
  const href = project === "atlas" ? NETWORK_URLS.atlas[extLang(lang)] : "https://jobs.promedia.report/";
  if (project === "atlas" && placement === "home-mosaic") {
    const labels = pick({
      uk: { label: "Наші проєкти", brand: "АТЛАС МЕДІА", title: "Хто володіє українськими медіа?" },
      en: { label: "Our projects", brand: "MEDIA ATLAS", title: "Who owns Ukrainian media?" },
      crh: { label: "Leyhalarımız", brand: "MEDİYA ATLASI", title },
      de: { label: "Unsere Projekte", brand: "MEDIENATLAS", title: "Wem gehören die ukrainischen Medien?" }, pl: { label: "Nasze projekty", brand: "ATLAS MEDIÓW", title: "Do kogo należą ukraińskie media?" }, fr: { label: "Nos projets", brand: "ATLAS DES MÉDIAS", title: "À qui appartiennent les médias ukrainiens ?" }, ja: { label: "私たちのプロジェクト", brand: "メディア・アトラス", title: "ウクライナのメディアは誰のものか" }
    }, lang);
    return `<aside class="project-promo-slot" role="group" data-ad-slot="home-mosaic" aria-label="${escapeHtml(labels.label)}">
      <a class="project-promo atlas-display-ad" href="${escapeHtml(href)}">
        <span class="atlas-ad-eyebrow">${escapeHtml(labels.label)} <span>↗</span></span>
        <span class="atlas-ad-brand">${escapeHtml(labels.brand)}</span>
        <svg class="atlas-ad-network" viewBox="0 0 140 150" fill="none" aria-hidden="true" focusable="false">
          <g stroke="#ffac33" stroke-width="1.5" opacity=".65"><path d="M76 72 18 24M76 72 126 18M76 72 122 124M76 72 20 132M76 72 16 76"/></g>
          <g fill="#17166c" stroke="#ffac33" stroke-width="2"><circle cx="18" cy="24" r="12"/><circle cx="126" cy="18" r="9"/><circle cx="122" cy="124" r="13"/><circle cx="20" cy="132" r="8"/><circle cx="16" cy="76" r="7"/></g>
          <circle cx="76" cy="72" r="23" fill="#ffac33"/>
          <g stroke="#0d0c5c" stroke-width="2"><rect x="64" y="61" width="24" height="19" rx="2"/><path d="M68 66h16M68 71h10M68 76h14"/></g>
        </svg>
        <h2>${escapeHtml(labels.title)}</h2>
        <span class="atlas-ad-action">${escapeHtml(action)} <span>↗</span></span>
      </a>
    </aside>`;
  }
  return `<aside class="project-promo-slot" role="group" data-ad-slot="${escapeHtml(placement)}" aria-label="${escapeHtml(copy.label)}">
    <a class="project-promo project-promo--${project}" href="${escapeHtml(href)}">
      <div class="project-promo-copy"><span class="project-promo-label">${escapeHtml(copy.label)}</span><h2>${escapeHtml(title)}</h2><p>${escapeHtml(description)}</p></div>
      <span class="project-promo-action">${escapeHtml(action)} ↗</span>
    </a>
  </aside>`;
}


function mosaicPromoTemplates(lang) {
  const copy = pick({
    uk: { label: "Наші проєкти", guide: ["РОЗВИТОК СПІЛЬНОТ", "Як об’єднати аудиторію навколо медіа?", "Відкрити посібник"], ratings: ["РЕЙТИНГ ЖУРФАКІВ", "Де навчатися журналістики?", "Переглянути рейтинг"] },
    en: { label: "Our projects", guide: ["COMMUNITY GUIDE", "Build a community around your media", "Explore the guide"], ratings: ["JOURNALISM SCHOOLS", "Where to study journalism?", "Explore the ranking"] },
    crh: { label: "Leyhalarımız", guide: ["CEMAAT REHBERİ", "Mediya etrafında cemaat quruñız", "Rehberni aç"], ratings: ["FAKÜLTELER REYTİNGİ", "Jurnalistikanı qayda ögrenmeli?", "Reytingni aç"] },
    de: { label: "Unsere Projekte", guide: ["COMMUNITY-LEITFADEN", "Eine Community rund um Ihr Medium aufbauen", "Leitfaden öffnen"], ratings: ["JOURNALISTIK-RANKING", "Wo studiert man Journalismus?", "Ranking ansehen"] }, pl: { label: "Nasze projekty", guide: ["PORADNIK SPOŁECZNOŚCI", "Zbuduj społeczność wokół swojego medium", "Otwórz poradnik"], ratings: ["RANKING DZIENNIKARSTWA", "Gdzie studiować dziennikarstwo?", "Zobacz ranking"] }, fr: { label: "Nos projets", guide: ["GUIDE DES COMMUNAUTÉS", "Construire une communauté autour de votre média", "Ouvrir le guide"], ratings: ["CLASSEMENT DU JOURNALISME", "Où étudier le journalisme ?", "Voir le classement"] }, ja: { label: "私たちのプロジェクト", guide: ["コミュニティ・ガイド", "メディアの周りにコミュニティを築く", "ガイドを開く"], ratings: ["ジャーナリズム学部ランキング", "ジャーナリズムをどこで学ぶか", "ランキングを見る"] }
  }, lang);
  return ["guide", "ratings"].map(project => {
    const [brand, title, action] = copy[project];
    const href = project === "guide" ? COMMUNITY_GUIDE_URL + (lang === "uk" ? "" : "en/") : NETWORK_URLS.ratings[extLang(lang)];
    const graphic = project === "guide"
      ? '<path d="M22 32Q48 19 70 34Q94 19 120 32V121Q94 108 70 123Q48 108 22 121Z"/><path d="M70 34V123M33 47L56 45M33 59L56 57M84 45L108 47M84 57L108 59"/>'
      : '<path d="M22 128H126M30 128V88H51V128M65 128V60H86V128M100 128V29H121V128"/><path d="M24 62L62 35L82 43L119 10"/>';
    return `<template data-mosaic-promo-template><div class="mosaic-cell mosaic-cell--promo">
      <aside class="project-promo-slot" role="group" data-ad-slot="home-mosaic-${project}" aria-label="${escapeHtml(copy.label)}">
        <a class="project-promo atlas-display-ad display-ad--${project}" href="${escapeHtml(href)}">
          <span class="atlas-ad-eyebrow">${escapeHtml(copy.label)} <span>↗</span></span>
          <span class="atlas-ad-brand">${escapeHtml(brand)}</span>
          <svg class="atlas-ad-network" viewBox="0 0 140 150" fill="none" stroke="currentColor" stroke-width="3" aria-hidden="true" focusable="false">${graphic}</svg>
          <h2>${escapeHtml(title)}</h2>
          <span class="atlas-ad-action">${escapeHtml(action)} <span>↗</span></span>
        </a>
      </aside>
    </div></template>`;
  }).join("");
}

export function renderHomepage({ articles, lang, activeTag, activeTopic, activeSort, baseUrl, leadArticle, pinnedArticle, stories }) {
  const copy = pick(PRACTICE_COPY, lang);
  const prefix = langPrefix(lang);
  const topic = PRACTICE_TOPICS.find(item => item.id === activeTopic);
  const dossier = activeTag && !topic && (brandForTag(activeTag) || personForTag(activeTag));
  const summary = dossier?.summary;
  const tagIntro = summary && (summary[lang] || summary[extLang(lang)] || summary.en || summary.uk);
  const topicIntro = topic ? pick(TOPIC_DESCRIPTIONS[topic.id], lang) : "";
  const filtered = Boolean(activeTag || topic || activeSort);
  const heading = (title, href, label) => `<div class="practice-heading"><h2>${escapeHtml(title)}</h2>${href ? `<a href="${escapeHtml(href)}">${escapeHtml(label || copy.all)} ↗</a>` : ""}</div>`;
  let list = `<p class="empty-state">${pick(NO_ARTICLES_LABEL, lang)}</p>`;
  const mosaic = (items, withPromo, mobileListed) => {
    const cells = items.map((a, i) => `<div class="mosaic-cell${mobileListed?.has(a.slug) ? " mosaic-cell--mobile-listed" : ""}" data-published="${escapeHtml(a.published_at || "")}"${activeTag === OPPORTUNITY_TAG ? ` data-needs="${escapeHtml(supportNeedsFor(a).join(" "))}"` : ""}>${articleCard(a, lang, baseUrl, articleCardVariant(a, i % 4 === 2 ? "text" : "visual"), !filtered)}</div>`);
    // Atlas promo a few cards lower, so it does not sit right under the newsletter strip (owner, 2026-11-20).
    if (withPromo) cells.splice(Math.min(6, cells.length), 0, `<div class="mosaic-cell mosaic-cell--promo">${projectPromo(lang, "atlas", "home-mosaic")}</div>`);
    return cells.length ? `<div class="article-grid restored-feed">${cells.join("")}</div>` : "";
  };
  if (activeTag === OPPORTUNITY_TAG) {
    // Розділ «Можливості» (рішення Андрія Яніцького, 12.12.2026): та сама стрічка, що й на головній, без підзаголовків;
    // актуальні — за дедлайном (найближчий перший), завершені — згорнутим «Архівом» унизу (на сторінці, тож їх бачать пошуковики).
    const { open, closed } = splitOpportunities(articles);
    list = `<h1 class="visually-hidden">${escapeHtml(pick(OPPORTUNITIES_LABEL, lang))}</h1>
      ${supportFinder(lang, "chips")}
      ${open.length ? mosaic(open, false, null) : `<p class="empty-state">${escapeHtml(pick(OPPORTUNITIES_NONE_OPEN, lang))}</p>`}
      ${open.length && lang === "uk" ? `<p class="empty-state" id="sf-opps-empty" hidden>Зараз відкритих можливостей під ці потреби немає. Нижче — організації, до яких можна звернутися.</p>` : ""}
      ${supportFinder(lang, "orgs")}
      ${closed.length ? `<details class="opportunities-archive" ontoggle="window.dispatchEvent(new Event('resize'))"><summary>${escapeHtml(pick(OPPORTUNITIES_ARCHIVE, lang))} <span class="opportunities-count">${closed.length}</span></summary>${mosaic(closed, false, null)}</details>` : ""}`;
  } else if (activeTag === BLOG_RUBRIC && !topic && articles.length) {
    // Розділ «Блоги»: самі картки з портретами, без головної з великим фото.
    list = `<h1 class="visually-hidden">${escapeHtml(pick(BLOGS_LABEL, lang))}</h1>${mosaic(articles, false, null)}${blogJoinBox(lang)}`;
  } else if (articles.length && topic) {
    list = `<div class="practice-heading"><h1 style="font-size:clamp(1.4rem,4vw,2rem);margin:0">${escapeHtml(pick(topic.labels, lang))}</h1><a href="${prefix}/">${escapeHtml(copy.all)} ↗</a></div>
      <p class="archive-intro">${escapeHtml(topicIntro)}</p><div class="practice-stream">${articles.map(a => articleCard(a, lang, baseUrl, "visual")).join("")}</div>`;
  } else if (articles.length) {
    // Усі вкладки — як на promedia.report: головна новина з великим фото, поруч 5 наступних
    // заголовків, далі мозаїка з рештою.
    let hero;
    if (!filtered) {
      // The editor's lead story may be older than the newest 60; it still leads.
      const featured = articles.filter(a => a.card_style === "hero");
      if (!featured.length && leadArticle) { featured.push(leadArticle); articles = [leadArticle, ...articles]; }
      // A locale may not have a translated hero. Never promote a text-only card over a photo-eligible story.
      hero = featured.length ? featured.reduce((latest, article) => (article.published_at || "") > (latest.published_at || "") ? article : latest) : (articles.find(a => a.card_style !== "text" && !articleBlog(a)) || articles[0]);
    } else {
      // Правило «великої картинки» (card_style = hero) діє лише в загальній стрічці
      // й на promedia.report. У розділах («Новини», «Статті», «Топ», теги) головною
      // стає найсвіжіший матеріал розділу, а в «Топі» — найчитаніший (власник, 28.11.2026).
      hero = activeSort === "top" ? articles[0] : articles.reduce((latest, article) => (article.published_at || "") > (latest.published_at || "") ? article : latest);
    }
    // Закріплена новина (лише в загальній стрічці): завжди перша в списку заголовків,
    // з булавкою й заливкою; у мозаїці не дублюється.
    const pinned = !filtered && pinnedArticle && pinnedArticle.slug !== hero.slug ? pinnedArticle : null;
    const remaining = articles.filter(a => a.slug !== hero.slug && (!pinned || a.slug !== pinned.slug));
    // На комп'ютері поруч із головною 5 заголовків, на мобільному — 9 (разом із головною 10).
    const side = pinned ? [pinned, ...remaining.slice(0, 8)] : remaining.slice(0, 9);
    const rest = remaining.slice(pinned ? 4 : 5);
    const mobileListed = new Set(side.slice(5).map(a => a.slug));
    const tagHeading = filtered && !activeSort && !NAV_CATEGORIES.includes(activeTag) ? heading(tagLabel(activeTag, lang), null) : "";
    list = tagHeading + (dossier ? peopleBox([activeTag], lang) + mediaBrandsBox([activeTag], lang) : "") + newsLead(hero, side, lang, baseUrl, activeSort === "top", pinned?.slug, !filtered, stories) + (filtered ? "" : newsletterSlot(lang, "strip")) + mosaic(rest, !filtered, mobileListed);
  }
  const bodyHtml = `<main class="wrap practice-home magazine-home">
    ${topic ? "" : categoryNav(lang, activeTag, activeSort)}
    ${list}
    ${!filtered && articles.length ? `<p class="archive-link"><a href="${prefix}/archive/">${pick(ARCHIVE_LABEL, lang)} →</a></p>` : ""}
  </main>${!filtered && articles.length ? mosaicPromoTemplates(lang) : ""}<script defer src="/js/promedia-mosaic.js?v=${ASSET_V}"></script><script defer src="/js/promedia-feed-more.js?v=${ASSET_V}"></script>`;
  return pageShell({ title: filtered ? `${topic ? pick(topic.labels, lang) : activeSort === "top" ? pick(TOP_NAV_LABEL, lang) : tagLabel(activeTag, lang)} — ПроМедіа` : `${pick({ uk: "ПроМедіа", en: "ProMedia", crh: "ProMedia" }, lang)}. ${copy.title}`, description: tagIntro || topicIntro || (activeTag === OPPORTUNITY_TAG ? pick(OPPORTUNITIES_INTRO, lang) : copy.intro),
    jsonLd: topic && !activeTag && articles.length ? {
      "@context": "https://schema.org", "@type": "CollectionPage",
      name: pick(topic.labels, lang), description: topicIntro, inLanguage: lang,
      url: `${baseUrl}${prefix}/?topic=${topic.id}`,
      mainEntity: { "@type": "ItemList", itemListElement: articles.map((a, i) => ({
        "@type": "ListItem", position: i + 1, name: articleTitle(a, lang),
        url: `${baseUrl}${prefix}/article/${a.slug}`
      })) }
    } : undefined,
    url: `${baseUrl}${prefix}/${activeTag ? `?tag=${encodeURIComponent(activeTag)}` : topic ? `?topic=${topic.id}` : activeSort === "top" ? "?sort=top" : ""}`, lang, bodyHtml });
}

const LEAD_SIDE_LABEL = { uk: "Останні", en: "Latest", crh: "Soñki", de: "Neueste", pl: "Najnowsze", fr: "Les plus récents", ja: "最新" };
const PINNED_LABEL = { uk: "Закріплено", en: "Pinned", crh: "Bekitilgen", de: "Angeheftet", pl: "Przypięte", fr: "Épinglé", ja: "固定" };
const LEAD_SIDE_TOP_LABEL = { uk: "Найчитаніші", en: "Most read", crh: "Eñ çoq oqulğanlar", de: "Meistgelesen", pl: "Najczęściej czytane", fr: "Les plus lus", ja: "よく読まれている記事" };
const LEAD_RUBRICS = {
  "Пресреліз": { uk: "Пресреліз", en: "Press release", crh: "Basın bildirisi", de: "Pressemitteilung", pl: "Komunikat prasowy", fr: "Communiqué de presse", ja: "プレスリリース" },
  "Можливості": { uk: "Можливості", en: "Opportunities", crh: "İmkânlar", de: "Chancen", pl: "Możliwości", fr: "Opportunités", ja: "募集・機会" },
  "Анонс": { uk: "Можливості", en: "Opportunities", crh: "İmkânlar", de: "Chancen", pl: "Możliwości", fr: "Opportunités", ja: "募集・機会" },
  "Новини": { uk: "Новини", en: "News", crh: "Haberler", de: "Nachrichten", pl: "Wiadomości", fr: "Actualités", ja: "ニュース" },
  "Статті": { uk: "Статті", en: "Articles", crh: "Maqaleler", de: "Artikel", pl: "Artykuły", fr: "Articles", ja: "記事" },
  "Заяви": { uk: "Заяви", en: "Statements", crh: "Beyanatlar", de: "Stellungnahmen", pl: "Oświadczenia", fr: "Déclarations", ja: "声明" },
  "Блоги": BLOG_WORD
};

// extraClass: у мобільній стрічці картки новин мають ту саму «шапку» (рубрика · час), що й список угорі.
function leadMeta(article, lang, timeMode = "feed", extraClass = "") {
  const tags = JSON.parse(article.tags || "[]");
  const key = tags.includes("Пресреліз") ? "Пресреліз" : tags.includes("Можливості") ? "Можливості" : tags.includes("Анонс") ? "Анонс" : tags.find(t => LEAD_RUBRICS[t]);
  const kind = key === "Пресреліз" ? " feed-lead-rubric--press" : key === "Можливості" || key === "Анонс" ? " feed-lead-rubric--announce" : key && key !== "Новини" ? " feed-lead-rubric--alt" : "";
  const rubric = key ? `<span class="feed-lead-rubric${kind}">${escapeHtml(pick(LEAD_RUBRICS[key], lang))}</span> · ` : "";
  const exclusive = isExclusive(tags) ? `<span class="feed-lead-exclusive">${escapeHtml(tagLabel("Ексклюзив", lang))}</span> · ` : "";
  const series = [seriesBadge(tags, lang), storyBadge(article, lang)].filter(Boolean).join(" ");
  return `<p class="feed-lead-meta${extraClass}">${exclusive}${rubric}${timeTag(article.published_at, lang, timeMode)}${series ? ` ${series}` : ""}</p>`;
}

// Блок угорі стрічки — такий самий, як на promedia.report.
function newsLead(hero, side, lang, baseUrl, isTop, pinnedSlug, frontPage = true, stories = null) {
  const isPinned = (a) => Boolean(pinnedSlug) && a.slug === pinnedSlug;
  const href = (a) => `${baseUrl}${langPrefix(lang)}/article/${escapeHtml(a.slug)}`;
  const title = articleTitle(hero, lang);
  const cover = hero.card_style === "text" ? "" : articleCover(hero, lang);
  const heroMeta = articleCoverMetadata(hero, lang);
  const heroVideo = coverVideoUrl(heroMeta);
  const media = cover ? `<a class="feed-lead-media${liveClasses(heroMeta)}${heroVideo ? " pm-video-frame" : ""}${seriesFrameClass(articleTags(hero))}" href="${href(hero)}">
      <img class="feed-lead-blur" src="${escapeHtml(cover)}" alt="" aria-hidden="true" />
      ${heroVideo
        ? loopVideoTag({ src: heroVideo, poster: cover, className: "feed-lead-photo", style: articleFocalStyle(hero, lang, "desktop"), label: articleCoverAlt(hero, lang, title), lang })
        : withMobileCover(hero, lang, `<img class="feed-lead-photo" fetchpriority="high" src="${escapeHtml(cover)}" alt="${escapeHtml(articleCoverAlt(hero, lang, title))}"${articleFocalStyle(hero, lang, "desktop")} loading="eager" onload="if(this.naturalHeight/this.naturalWidth>=0.9)(this.closest('.feed-lead-media')||this.parentNode).classList.add('feed-lead-media--portrait')" />`)}
      ${heroVideo ? animatedBadge(heroMeta, lang) : ""}
    </a>` : "";
  const excerpt = articleExcerpt(hero, lang);
  const following = frontPage ? followingRow(lang, stories) : "";
  // Мобільний: новини, що вийшли після головної, стоять над нею (найсвіжіша зверху).
  // Закріплена на телефоні теж угорі — над головною.
  const isNewer = (a) => !isTop && (isPinned(a) || (a.published_at || "") > (hero.published_at || ""));
  const pinMark = (a) => isPinned(a) ? `<span class="feed-lead-pin" role="img" title="${escapeHtml(pick(PINNED_LABEL, lang))}" aria-label="${escapeHtml(pick(PINNED_LABEL, lang))}"><svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M16 9V4h1c.55 0 1-.45 1-1s-.45-1-1-1H7c-.55 0-1 .45-1 1s.45 1 1 1h1v5c0 1.66-1.34 3-3 3v2h5.97v7l1 1 1-1v-7H19v-2c-1.66 0-3-1.34-3-3z"/></svg></span>` : "";
  // «З фото на першій»: на комп'ютері головна одна, а на смартфоні кожна така новина
  // стоїть у стрічці з фото (фото в списку сховане на комп'ютері).
  const itemPhoto = (a) => {
    const c = frontPage && a.card_style === "hero" && !articleCoverMetadata(a, lang).hideMobile ? articleCover(a, lang) : "";
    return c ? `<a class="feed-lead-item-photo" href="${href(a)}" tabindex="-1" aria-hidden="true"><img src="${escapeHtml(coverVariant(a, lang, "mobile") || c)}" alt=""${articleFocalStyle(a, lang, "feed")} loading="lazy" onload="if(this.naturalHeight/this.naturalWidth>=0.9)this.parentNode.classList.add('feed-lead-item-photo--portrait')" /></a>` : "";
  };
  const item = (a, extra) => { const blog = !isPinned(a) && articleBlog(a);
    if (blog) return `<li class="feed-lead-item feed-lead-item--blog${extra}">${blogAvatar(blog.author, lang)}<div class="blog-card-text">${blogByline(blog.author, lang)}<a href="${href(a)}">${escapeHtml(articleTitle(a, lang))}</a></div></li>`;
    const photo = itemPhoto(a); return `<li class="feed-lead-item${a.is_important ? " feed-lead-item--important" : ""}${isPinned(a) ? " feed-lead-item--pinned" : ""}${photo ? " feed-lead-item--photo" : ""}${extra}">${pinMark(a)}${photo}${leadMeta(a, lang, isPinned(a) || isTop ? "feed" : "list")}<a href="${href(a)}">${escapeHtml(articleTitle(a, lang))}</a></li>`; };
  const newer = side.filter(isNewer);
  const newerBlock = newer.length ? `<aside class="feed-lead-newer" aria-label="${escapeHtml(pick(LEAD_SIDE_LABEL, lang))}">
      <ol class="feed-lead-list">${newer.map(a => item(a, "")).join("")}</ol>
    </aside>` : "";
  const aside = side.length ? `<aside class="feed-lead-side" aria-label="${escapeHtml(pick(isTop ? LEAD_SIDE_TOP_LABEL : LEAD_SIDE_LABEL, lang))}">
      <ol class="feed-lead-list">${side.map((a, i) => item(a, `${isNewer(a) ? " feed-lead-item--newer" : ""}${i >= 5 ? " feed-lead-item--extra" : ""}`)).join("")}</ol>
    </aside>` : "";
  return `<section class="feed-lead" aria-label="${escapeHtml(pick(TOP_STORIES_ARIA, lang))}">
    ${newerBlock}
    ${following ? '<div class="feed-lead-col">' : ""}<article class="feed-lead-main${media ? " feed-lead-main--media" : ""}${media && articleCoverMetadata(hero, lang).hideMobile ? " feed-lead-main--no-mobile-photo" : ""}">
      ${media}
      <div class="feed-lead-hero-meta">${leadMeta(hero, lang)}${articleViews(hero, lang)}${articleMediaBadges(hero, lang)}</div>
      <h1 class="feed-lead-title${hero.is_important ? " feed-lead-title--important" : ""}"><a href="${href(hero)}">${escapeHtml(title)}</a></h1>
      ${excerpt ? `<p class="feed-lead-excerpt">${escapeHtml(excerpt)}</p>` : ""}
    </article>${following ? `${following}</div>` : ""}
    ${aside}
  </section>`;
}

const BACK_TO_NEWS_LABEL = { uk: "← Усі новини", en: "← All news", crh: "← Episi haberler", de: "← Alle Nachrichten", pl: "← Wszystkie wiadomości", fr: "← Toutes les actualités", ja: "← すべてのニュース" };
const ABOUT_LABEL = { uk: "Про кого:", en: "About:", crh: "Kimler aqqında:", de: "Über:", pl: "O kim:", fr: "À propos de :", ja: "関連：" };

// Картка «Медіа в матеріалі» під новиною — поруч із карткою «Люди в матеріалі».
// Показуємо лише медіа, які є в Атласі медіа або на карті спільнот, з посиланнями на обидва.
const MEDIA_BOX_ATLAS = { uk: "В Атласі медіа", en: "In the Media Atlas", crh: "Mediya Atlasında", de: "Im Medienatlas", pl: "W Atlasie mediów", fr: "Dans l’Atlas des médias", ja: "メディア・アトラスで見る" };
const MEDIA_BOX_MAP = { uk: "На карті спільнот", en: "On the community map", crh: "Cemaatlar haritasında", de: "Auf der Community-Karte", pl: "Na mapie społeczności", fr: "Sur la carte des communautés", ja: "コミュニティ・マップで見る" };
const MEDIA_BOX_SITE = { uk: "Сайт", en: "Website", crh: "Sayt", de: "Website", pl: "Strona", fr: "Site web", ja: "ウェブサイト" };

function localizedAtlasUrl(url, lang) {
  if (!url || lang === "uk") return url;
  // Атлас має лише uk / en / crh: з німецької, польської, французької та японської ведемо на англійську.
  return url.replace(/^(https:\/\/atlas\.promedia\.report)\//, `$1/${extLang(lang)}/`);
}

// Картка «Університети в матеріалі»: посилання на сторінку закладу в рейтингу журфаків.
const UNI_BOX_TITLE = { uk: "Університети в матеріалі", en: "Universities in this story", crh: "Bu materialdaki universitetler", de: "Universitäten in diesem Beitrag", pl: "Uczelnie w tym materiale", fr: "Universités citées", ja: "この記事の大学" };
const UNI_BOX_LINK = { uk: "У рейтингу журфаків", en: "In the journalism schools ranking", crh: "Jurnalistika fakülteleri reytinginde", de: "Im Journalistik-Ranking", pl: "W rankingu kierunków dziennikarskich", fr: "Dans le classement des écoles de journalisme", ja: "ジャーナリズム学部ランキングで見る" };

// Картка «Бренди в матеріалі»: досьє з brands.promedia.report для брендів із тегів новини.
// Бренди, які вже є в картці «Українські медіа в матеріалі» (Атлас / карта спільнот), не дублюємо.
const BRANDS_BOX_TITLE = { uk: "Бренди в матеріалі", en: "Brands in this story", crh: "Bu materialdaki brendler", de: "Marken in diesem Beitrag", pl: "Marki w tym materiale", fr: "Marques citées", ja: "この記事のブランド" };
const BRANDS_BOX_LINK = { uk: "Досьє", en: "Profile", crh: "Dosye", de: "Profil", pl: "Profil", fr: "Profil", ja: "プロフィール" };

function brandRows(tags, lang, media = []) {
  if (!BRANDS_BASE_URL) return "";
  const shown = new Set((media || []).map(m => tagLookupKey(m && m.name)));
  const seen = new Set();
  // Бренд, уже показаний карткою Атласу чи карти спільнот під будь-якою своєю назвою (name.uk, name.en, aliases), не дублюємо:
  // «Кордон.Медіа» з Атласу й досьє Kordon.Media — одна картка (правка Андрія Яніцького, 19.12.2026).
  const brands = tags.map(brandForTag).filter(b => b && !seen.has(b.slug) && seen.add(b.slug)
    && ![b.tag, b.name.uk, b.name.en, ...(b.aliases || [])].some(n => shown.has(tagLookupKey(n))));
  if (!brands.length) return "";
  const base = BRANDS_BASE_URL.replace(/\/$/, "");
  const rows = brands.map((b) => {
    const href = `${base}${langPrefix(extLang(lang))}/${b.slug}/`;
    const name = lang === "uk" ? b.name.uk : (b.name.en || b.name.uk);
    const type = b.type[lang] || b.type.en || b.type.uk;
    const summary = b.summary[lang] || b.summary.en || b.summary.uk;
    const initials = String(b.name.en || b.name.uk).replace(/^(The|Le|La|Les)\s+/i, "").replace(/[«»"'.]/g, " ").split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase();
    return `<li class="people-box-item media-box-item">
      <a class="people-box-photo media-box-logo" href="${escapeHtml(href)}" aria-hidden="true" tabindex="-1"><span>${escapeHtml(initials)}</span><img src="${escapeHtml(`${base}/logo/${b.slug}`)}" alt="" loading="lazy" onerror="this.remove()"></a>
      <div><a class="people-box-name" href="${escapeHtml(href)}">${escapeHtml(name)}</a>
      <p class="people-box-role">${escapeHtml(type)}</p>
      <p class="people-box-summary">${escapeHtml(summary)} <a href="${escapeHtml(href)}">${pick(BRANDS_BOX_LINK, lang)} →</a></p></div>
    </li>`;
  }).join("");
  return rows;
}

function universitiesBox(universities, lang) {
  if (!universities || !universities.length) return "";
  const base = `https://ratings.promedia.report${langPrefix(extLang(lang))}/university/`;
  const rows = universities.map((u) => {
    const href = `${base}${encodeURIComponent(u.id)}/`;
    const name = lang === "uk" ? u.name : (u.nameEn || u.name);
    const initials = u.short || String(name).split(/\s+/).map(w => w[0]).slice(0, 2).join("");
    return `<li class="people-box-item media-box-item">
      <a class="people-box-photo media-box-logo" href="${escapeHtml(href)}" aria-hidden="true" tabindex="-1"><span>${escapeHtml(initials)}</span>${u.logo ? `<img src="${escapeHtml(u.logo)}" alt="" loading="lazy" onerror="this.remove()">` : ""}</a>
      <div><a class="people-box-name" href="${escapeHtml(href)}">${escapeHtml(name)}</a>
      <p class="media-box-links"><a href="${escapeHtml(href)}">${pick(UNI_BOX_LINK, lang)} →</a></p></div>
    </li>`;
  }).join("");
  return `<aside class="people-box media-box" aria-label="${escapeHtml(pick(UNI_BOX_TITLE, lang))}"><h2>${pick(UNI_BOX_TITLE, lang)}</h2><ul>${rows}</ul></aside>`;
}

function brandDossierLink(name, lang) {
  const b = BRANDS_BASE_URL && brandForTag(name);
  if (!b) return "";
  const href = `${BRANDS_BASE_URL.replace(/\/$/, "")}${langPrefix(extLang(lang))}/${b.slug}/`;
  return `<a href="${escapeHtml(href)}">${pick(BRANDS_BOX_LINK, lang)} →</a>`;
}

function mediaRows(media, lang) {
  const items = (media || []).filter(m => m && (m.atlasUrl || m.community || (m.manual && m.website)));
  if (!items.length) return "";
  const rows = items.map((m) => {
    const c = m.community || {};
    const description = lang === "en" || AI_LANGS.has(lang) ? (c.descriptionEn || c.description) : lang === "crh" ? (c.descriptionCrh || c.description) : c.description;
    const city = lang === "uk" ? (c.city || m.city) : (c.cityEn || c.city || m.city);
    const mapUrl = m.community ? `https://communities.promedia.report${langPrefix(extLang(lang))}/media/?id=${encodeURIComponent(c.id)}` : "";
    const atlasUrl = localizedAtlasUrl(m.atlasUrl, lang);
    const main = mapUrl || atlasUrl || m.website;
    const initials = String(m.name || "").replace(/[«»"'.]/g, "").split(/\s+/).filter(Boolean).map(w => w[0]).slice(0, 2).join("").toUpperCase();
    const website = m.website || c.website;
    // Власний логотип із досьє бренду має перевагу над іконкою сайту.
    const brand = brandForTag(m.name);
    const logo = (brand && brand.logo) || m.logo || c.logo;
    const links = [
      atlasUrl ? `<a href="${escapeHtml(atlasUrl)}">${pick(MEDIA_BOX_ATLAS, lang)} →</a>` : "",
      mapUrl ? `<a href="${escapeHtml(mapUrl)}">${pick(MEDIA_BOX_MAP, lang)} →</a>` : "",
      website ? `<a href="${escapeHtml(website)}" rel="noopener">${pick(MEDIA_BOX_SITE, lang)} ↗</a>` : "",
      brandDossierLink(m.name, lang)
    ].filter(Boolean).join("");
    return `<li class="people-box-item media-box-item">
      <a class="people-box-photo media-box-logo" href="${escapeHtml(main)}" aria-hidden="true" tabindex="-1"><span>${escapeHtml(initials)}</span>${logo ? `<img src="${escapeHtml(logo)}" alt="" loading="lazy" onerror="this.remove()">` : ""}</a>
      <div><a class="people-box-name" href="${escapeHtml(main)}">${escapeHtml(m.name)}</a>
      ${city ? `<p class="people-box-role">${escapeHtml(city)}</p>` : ""}
      ${description ? `<p class="people-box-summary">${escapeHtml(description)}</p>` : ""}
      <p class="media-box-links">${links}</p></div>
    </li>`;
  }).join("");
  return rows;
}

// Один блок «Бренди в матеріалі» (рішення Андрія Яніцького, 27.11.2026): спершу медіа з Атласу
// й карти спільнот, далі решта брендів із досьє brands.promedia.report, без дублів.
function mediaBrandsBox(tags, lang, media = []) {
  const rows = mediaRows(media, lang) + brandRows(tags, lang, media);
  if (!rows) return "";
  return `<aside class="people-box media-box brands-box" aria-label="${escapeHtml(pick(BRANDS_BOX_TITLE, lang))}"><h2>${pick(BRANDS_BOX_TITLE, lang)}</h2><ul>${rows}</ul></aside>`;
}


// Авторство в розмітці для пошукових систем (рішення власника 2026-11-25):
// - ексклюзиви, у тегах яких є авторка/автор із команди (зараз Софія Дубік), — ця людина як author;
// - решта текстів згенеровані за ТЗ ГО «ПроМедіа»: author — організація, а Андрій Яніцький —
//   editor, тобто людина, яка відповідає за публікацію й погодила її (не автор).
const TEAM_AUTHOR_SLUGS = ["sofiia-dubik"];
const EDITOR_IN_CHARGE = "andrii-ianitskyi";
const PROMEDIA_ORG_LD = { "@type": "Organization", name: "ГО «ПроМедіа»", url: "https://promedia.report" };

function personLd(slug, lang) {
  const p = (typeof PEOPLE !== "undefined" && Array.isArray(PEOPLE) ? PEOPLE : []).find(x => x.slug === slug);
  if (!p) return undefined;
  const base = (PEOPLE_BASE_URL || "https://people.promedia.report").replace(/\/$/, "");
  return { "@type": "Person", name: lang === "uk" ? p.name.uk : (p.name.en || p.name.uk), "@id": `${base}/${p.slug}/#person`, url: `${base}${langPrefix(extLang(lang))}/${p.slug}/` };
}

// Only explicitly tagged profiles. Aliases of one entity share a stable identifier.
function mentionedProfiles(tags, lang) {
  const entities = new Map();
  for (const tag of tags) {
    const person = PEOPLE_BASE_URL && personForTag(tag);
    if (person) {
      const entry = personLd(person.slug, lang);
      if (entry) entities.set(entry["@id"], entry);
    }
    const brand = BRANDS_BASE_URL && brandForTag(tag);
    if (brand) {
      const base = BRANDS_BASE_URL.replace(/\/$/, "");
      const id = `${base}/${brand.slug}/#brand`;
      entities.set(id, { "@type": "Brand", "@id": id,
        name: lang === "uk" ? brand.name.uk : (brand.name.en || brand.name.uk),
        url: `${base}${langPrefix(extLang(lang))}/${brand.slug}/` });
    }
  }
  return entities.size ? [...entities.values()] : undefined;
}

function articleAuthorLd(tags, lang) {
  if (tags.includes("Ексклюзив")) {
    const author = tags.map(personForTag).find(p => p && TEAM_AUTHOR_SLUGS.includes(p.slug));
    if (author) return personLd(author.slug, lang);
  }
  return PROMEDIA_ORG_LD;
}

function articleEditions(article, lang) {
  const names = { uk: "Українська", en: "English", crh: "Qırımtatarca", de: "Deutsch", pl: "Polski", fr: "Français", ja: "日本語" };
  const links = LANGS.filter(code => code !== lang && (code === "uk" || article["title_" + code] && article["body_md_" + code]))
    .map(code => `<a lang="${code}" hreflang="${code}" href="${langPrefix(code)}/article/${escapeHtml(article.slug)}">${names[code]}</a>`);
  links.push(`<a href="${langPrefix(lang)}/archive/">${pick(ARCHIVE_LABEL, lang)} →</a>`);
  return `<p class="article-back article-editions">${links.join(" · ")}</p>`;
}

// Коментарі читачів (П3). Сторінка лишається однаковою для всіх і кешується;
// стан входу й коментарі підвантажує /js/promedia-comments.js із некешованих /api/reader, /api/comments.
const COMMENTS_TITLE = { uk: "Коментарі", en: "Comments", crh: "Yorumlar", de: "Kommentare", pl: "Komentarze", fr: "Commentaires", ja: "コメント" };
function commentsSection(article, lang) {
  return `<section class="article-comments" id="comments" data-article="${escapeHtml(article.slug)}" data-lang="${escapeHtml(lang)}" aria-labelledby="comments-title">
    <h2 id="comments-title">${escapeHtml(pick(COMMENTS_TITLE, lang))}</h2>
    <div class="article-comments-app"></div>
  </section>
  <script defer src="/js/promedia-comments.js?v=${ASSET_V}"></script>`;
}

// Гортання новин свайпом на телефоні (рішення Андрія Яніцького, 30.12.2026): картка «Наступна новина»
// після тексту й адреси сусідів для /js/promedia-article-swipe.js. На комп'ютері блок приховано.
const NEXT_STORY_LABEL = { uk: "Наступна новина", en: "Next story", crh: "Soñraki haber", de: "Nächste Nachricht", pl: "Następna wiadomość", fr: "Article suivant", ja: "次のニュース" };
const PREV_STORY_LABEL = { uk: "Попередня новина", en: "Previous story", crh: "Evelki haber", de: "Vorherige Nachricht", pl: "Poprzednia wiadomość", fr: "Article précédent", ja: "前のニュース" };
function articleSwipeNav(neighbours, lang) {
  const { next, prev } = neighbours || {};
  if (!next && !prev) return "";
  const href = a => `${langPrefix(lang)}/article/${escapeHtml(a.slug)}`;
  const data = (dir, a, label) => a ? ` data-${dir}-url="${href(a)}" data-${dir}-title="${escapeHtml(articleTitle(a, lang))}" data-${dir}-label="${escapeHtml(pick(label, lang))}"` : "";
  const card = next ? `<a href="${href(next)}">
      <span class="article-swipe-label">${escapeHtml(pick(NEXT_STORY_LABEL, lang))}</span>
      <span class="article-swipe-title">${escapeHtml(articleTitle(next, lang))}</span>
      <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M5 12h14M13 6l6 6-6 6"/></svg>
    </a>` : "";
  return `<nav class="article-swipe-nav"${next ? "" : " hidden"} aria-label="${escapeHtml(pick(NEXT_STORY_LABEL, lang))}"${data("next", next, NEXT_STORY_LABEL)}${data("prev", prev, PREV_STORY_LABEL)}>${card}</nav>
  <script defer src="/js/promedia-article-swipe.js?v=${ASSET_V}"></script>`;
}

// Лід новини напівжирним (рішення Андрія Яніцького, 01.01.2027): перший абзац тексту, в усіх мовних
// версіях. Примітку «Оновлено…» (абзац курсивом на початку) пропускаємо. Статті й блоги не виділяємо.
export function markNewsLead(html, tags = [], isBlog = false) {
  if (isBlog || tags.includes("Статті")) return html;
  return String(html).replace(/^(\s*(?:<p><em>(?:(?!<\/p>)[\s\S])*<\/em><\/p>\s*)*)<p>/, '$1<p class="article-lead">');
}

export function renderArticlePage({ article, lang, baseUrl, relatedMediaNames = [], relatedUniversities = [], popularArticles = null, neighbours = null, storyItems = null, blogLinks = null, comments = false }) {
  const blog = articleBlog(article);
  const title = articleTitle(article, lang);
  const excerpt = articleExcerpt(article, lang);
  const articleUrl = `${baseUrl}${langPrefix(lang)}/article/${article.slug}`;
  const preview = socialCover(article, lang);
  const { caption: coverCaptionText, bodyMd } = coverCaption(article, lang, localizedField(article, "body_md", lang));
  const tags = JSON.parse(article.tags || "[]");
  const bodyHtmlContent = linkPeopleInBody(markdownToHtml(bodyMd), tags, lang);
  // Рубрика (Новини, Статті, Пресреліз, Анонс…) — у рядку з датою; тематичні теги — під текстом.
  const rubricTags = tags.filter(t => LEAD_RUBRICS[t] || specialTagClass(t));
  const topicTags = tags.filter(t => !rubricTags.includes(t) && !isSeriesTag(t));
  const coverUrl = articleCover(article, lang);
  const coverAlt = articleCoverAlt(article, lang, title);
  const coverMeta = articleCoverMetadata(article, lang);
  const coverVideo = coverVideoUrl(coverMeta);
  const coverImg = coverUrl
    ? (coverVideo
      ? `<span class="pm-live-frame pm-live-frame--article pm-video-frame${liveClasses(coverMeta)}">${loopVideoTag({ src: coverVideo, poster: coverUrl, className: "article-cover", style: articleFocalStyle(article, lang, "desktop"), label: coverAlt, lang })}${animatedBadge(coverMeta, lang)}</span>`
      : liveFrame(coverMeta, withMobileCover(article, lang, `<img class="article-cover" src="${escapeHtml(coverUrl)}" fetchpriority="high" loading="eager" alt="${escapeHtml(coverAlt)}"${articleFocalStyle(article, lang, "desktop")} />`), " pm-live-frame--article"))
    : "";
  const coverFramed = coverImg && seriesFrameClass(tags) ? `<span class="pm-xmas-frame pm-xmas-frame--article">${coverImg}</span>` : coverImg;
  const cover = coverImg && coverCaptionText
    ? `<figure class="article-cover-figure">${coverFramed}<figcaption class="article-caption">${inlineMarkdown(coverCaptionText)}</figcaption></figure>`
    : coverFramed;
  const bodyHtml = `
<main class="wrap article-page article-page--with-aside">
  <div class="article-main">
  ${blog ? '<header class="blog-head">' : ""}<p class="article-back"><a href="${langPrefix(lang)}/">${pick(BACK_TO_NEWS_LABEL, lang)}</a></p>
  ${blog ? `<a class="blog-byline" href="${escapeHtml(blogProfileHref(blog.author, lang))}">${blogAvatar(blog.author, lang)}<span><span class="blog-name" style="display:block">${escapeHtml(pick(blog.author.name, lang))}</span><span class="blog-role" style="display:block">${escapeHtml(pick(blog.author.role, lang))}</span></span></a>` : ""}
  <h1>${escapeHtml(title)}</h1>
  ${articleMeta(article, lang, Date.now(), "article").replace('<p class="article-date">', `<p class="article-date">${rubricTags.length ? rubricTags.map(t => `<a class="article-rubric${specialTagClass(t)}" href="${langPrefix(lang)}/?tag=${encodeURIComponent(t)}">${escapeHtml(tagLabel(t, lang))}</a>`).join(" · ") + " · " : ""}`)}${blog ? "</header>" : ""}
  ${articleShareBlock({ title, excerpt, articleUrl, lang, coverUrl: coverVariant(article, lang, "story") || coverUrl, coverFocus: coverFocusPoint(article, lang) })}
  ${blog ? "" : cover}
  ${listenPlayer(article, lang)}
  <div class="article-body">${markNewsLead(withGoogleSourceStrip(bodyHtmlContent, lang), tags, Boolean(blog))}</div>
  ${lang === "de" ? `<p class="article-ai-translation"><em>Dieser Beitrag wurde mit KI aus dem Ukrainischen übersetzt. <a href="${escapeHtml(`${baseUrl}/article/${article.slug}`)}" hreflang="uk" lang="uk">Original auf Ukrainisch</a></em></p>` : ""}
  ${lang === "pl" ? `<p class="article-ai-translation"><em>Tekst przetłumaczono z ukraińskiego z pomocą AI. <a href="${escapeHtml(`${baseUrl}/article/${article.slug}`)}" hreflang="uk" lang="uk">Oryginał po ukraińsku</a></em></p>` : ""}
  ${lang === "fr" ? `<p class="article-ai-translation"><em>Texte traduit de l’ukrainien avec l’aide de l’IA. <a href="${escapeHtml(`${baseUrl}/article/${article.slug}`)}" hreflang="uk" lang="uk">Original en ukrainien</a></em></p>` : ""}
  ${lang === "ja" ? `<p class="article-ai-translation"><em>この記事はAIの支援によりウクライナ語から翻訳されました。<a href="${escapeHtml(`${baseUrl}/article/${article.slug}`)}" hreflang="uk" lang="uk">ウクライナ語の原文</a></em></p>` : ""}
  ${blog ? `<p class="blog-note">${escapeHtml(blogNote(blog.author, lang))}</p>` : ""}
  ${blogLinksBox(blogLinks, Boolean(blog), lang)}
  ${storyBox(article, storyItems, lang)}
  ${topicTags.length ? `<div class="article-tags-bottom">${tagLinks(topicTags, lang)}</div>` : ""}
  ${PRACTICE_TOPICS.filter(topic => topic.tags.some(tag => tags.includes(tag)))
    .map(topic => `<a class="article-tag" href="${langPrefix(lang)}/?topic=${topic.id}">${escapeHtml(pick(topic.labels, lang))} →</a>`).join(" ")}
  ${articleEditions(article, lang)}
  ${articleSwipeNav(neighbours, lang)}
  ${comments ? commentsSection(article, lang) : ""}
  ${supportRelated(article, tags, lang)}
  ${donateCard(lang, "article-end")}
  ${followBlock(lang, "article-end")}
  ${newsletterSlot(lang, "article-end")}
  ${peopleBox(tags, lang)}
  ${mediaBrandsBox(tags, lang, relatedMediaNames)}
  ${universitiesBox(relatedUniversities, lang)}
  ${projectPromo(lang, "atlas", "article-bottom")}
  </div>
  ${articleAside(popularArticles, lang)}
</main>`;
  return pageShell({
    title: `${title} — ${pick(SITE_NAME, lang)}`,
    description: excerpt,
    url: articleUrl,
    ogImage: coverVariant(article, lang, "social") || preview || coverUrl || undefined,
    ogType: "article",
    publishedAt: article.published_at,
    modifiedAt: article.updated_at || undefined,
    imageAlt: coverUrl ? coverAlt : undefined,
    jsonLd: {
      "@context": "https://schema.org",
      "@type": blog ? "BlogPosting" : "NewsArticle",
      headline: title.slice(0, 110),
      description: excerpt,
      inLanguage: lang === "crh" ? "crh" : lang,
      mainEntityOfPage: articleUrl,
      url: articleUrl,
      datePublished: article.published_at || undefined,
      dateModified: article.updated_at || article.published_at || undefined,
      image: coverUrl ? [...new Set([preview, coverUrl].filter(Boolean).map(src => new URL(src, articleUrl).href))] : undefined,
      keywords: tags.join(", ") || undefined,
      mentions: mentionedProfiles(tags, lang),
      author: blog ? blogAuthorLd(blog.author, lang, baseUrl) : articleAuthorLd(tags, lang),
      editor: personLd(EDITOR_IN_CHARGE, lang),
      publisher: { "@type": "Organization", name: "ГО «ПроМедіа»", url: "https://promedia.report",
        logo: { "@type": "ImageObject", url: new URL("/favicon.png", articleUrl).toString() } }
    },
    lang,
    bodyHtml,
    hasDe: Boolean(article.title_de),
    hasPl: Boolean(article.title_pl),
    hasFr: Boolean(article.title_fr),
    hasJa: Boolean(article.title_ja)
  });
}

// Права колонка статті на десктопі (owner, 2026-11-22): «Найчитаніше», підписка на розсилку
// і липкий блок плоских банерів сервісів ПроМедіа; з 2026-12-02 у липкому блоці ще «Медіабренди» і соцмережі. На мобільних колонку приховано.
// З 07.12.2026 — картка в стилі трендів Bluesky; період у підписі той, за який справді рахували.
const ASIDE_POPULAR_LABEL = {
  week: { uk: "Найчитаніше за тиждень", en: "Most read this week", crh: "Afta içinde en çoq oqulğanlar", de: "Meistgelesen dieser Woche", pl: "Najczęściej czytane w tym tygodniu", fr: "Les plus lus de la semaine", ja: "今週よく読まれている記事" },
  month: { uk: "Найчитаніше за місяць", en: "Most read this month", crh: "Ay içinde en çoq oqulğanlar", de: "Meistgelesen in diesem Monat", pl: "Najczęściej czytane w tym miesiącu", fr: "Les plus lus ce mois-ci", ja: "今月よく読まれている記事" }
};
const TREND_ICON = `<svg class="article-aside-popular-icon" viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" focusable="false"><path d="M3 17l6-6 4 4 7-7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/><path d="M14 8h6v6" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
// «Проєкти», а не «Сервіси» (owner, 2026-12-03).
const ASIDE_SERVICES_LABEL = { uk: "Проєкти ПроМедіа", en: "ProMedia projects", crh: "ProMedia leyhaları", de: "ProMedia-Projekte", pl: "Projekty ProMedia", fr: "Projets de ProMedia", ja: "ProMediaのプロジェクト" };
const BRANDS_ASIDE_URL = BRANDS_BASE_URL || "https://brands.promedia.report";
const ASIDE_SERVICES = [
  { key: "atlas", url: NETWORK_URLS.atlas,
    title: { uk: "Атлас медіа", en: "Media Atlas", crh: "Mediya atlası", de: "Medienatlas", pl: "Atlas mediów", fr: "Atlas des médias", ja: "メディア・アトラス" },
    text: { uk: "Хто володіє українськими медіа — реєстр Нацради щомісяця", en: "Who owns Ukrainian media — the regulator's registry, monthly", crh: "Ukrain mediyalarına kim saip", de: "Wem gehören die ukrainischen Medien? Das Register der Medienaufsicht, monatlich", pl: "Do kogo należą ukraińskie media? Rejestr regulatora mediów co miesiąc", fr: "À qui appartiennent les médias ukrainiens ? Le registre du régulateur, chaque mois", ja: "ウクライナのメディアは誰のものか。規制当局の登録データを毎月更新" } },
  { key: "communities", url: NETWORK_URLS.communities,
    title: { uk: "Карта медійних спільнот", en: "Media communities map", crh: "Mediya cemaatları haritası", de: "Karte der Medien-Communitys", pl: "Mapa społeczności medialnych", fr: "Carte des communautés médiatiques", ja: "メディア・コミュニティ・マップ" },
    text: { uk: "Місцеві медіа та спільноти навколо них по всій Україні", en: "Local media and their communities across Ukraine", crh: "Bütün Ukrainadaki yerli mediyalar", de: "Lokale Medien und ihre Communitys in der ganzen Ukraine", pl: "Lokalne media i ich społeczności w całej Ukrainie", fr: "Les médias locaux et leurs communautés dans toute l’Ukraine", ja: "ウクライナ全土の地域メディアとそのコミュニティ" } },
  { key: "ratings", url: NETWORK_URLS.ratings,
    title: { uk: "Рейтинг журфаків", en: "Journalism schools ranking", crh: "Jurnalistika fakultetleri reytingi", de: "Journalistik-Ranking", pl: "Ranking kierunków dziennikarskich", fr: "Classement des écoles de journalisme", ja: "ジャーナリズム学部ランキング" },
    text: { uk: "Де вчитися журналістики: рейтинг за даними вступу", en: "Where to study journalism: a ranking based on admissions data", crh: "Jurnalistikanı qayda ögrenmeli", de: "Wo man Journalismus studiert: ein Ranking nach Zulassungsdaten", pl: "Gdzie studiować dziennikarstwo: ranking na podstawie danych rekrutacyjnych", fr: "Où étudier le journalisme : un classement fondé sur les admissions", ja: "ジャーナリズムをどこで学ぶか。入試データに基づくランキング" } },
  { key: "people", url: { uk: "https://people.promedia.report/", en: "https://people.promedia.report/", crh: "https://people.promedia.report/" },
    title: { uk: "Люди", en: "People", crh: "İnsanlar", de: "Personen", pl: "Ludzie", fr: "Personnes", ja: "人物" },
    text: { uk: "Досьє журналістів, медійників і комунікаційників", en: "Profiles of journalists and media people", crh: "Jurnalistlerniñ dosyeleri", de: "Profile von Journalistinnen, Journalisten und Medienschaffenden", pl: "Profile dziennikarek, dziennikarzy i ludzi mediów", fr: "Portraits de journalistes et d’acteurs des médias", ja: "ジャーナリストとメディア関係者のプロフィール" } },
  // Банер «Бренди» (owner, 2026-12-02). Сайт досьє має uk/en/crh; решта мов іде на англійську.
  { key: "brands", url: { uk: `${BRANDS_ASIDE_URL}/`, en: `${BRANDS_ASIDE_URL}/en/`, crh: `${BRANDS_ASIDE_URL}/crh/` },
    title: { uk: "Бренди", en: "Brands", crh: "Brendler", de: "Marken", pl: "Marki", fr: "Marques", ja: "ブランド" },
    text: { uk: "Досьє медіа й організацій: історія, власники, команда", en: "Profiles of media and organisations: history, owners, team", crh: "Mediya ve teşkilâtlarnıñ dosyeleri", de: "Profile von Medien und Organisationen: Geschichte, Eigentümer, Team", pl: "Profile mediów i organizacji: historia, właściciele, zespół", fr: "Fiches des médias et organisations : histoire, propriétaires, équipe", ja: "メディアと団体のプロフィール：歴史、所有者、チーム" } },
  // BRIEF і Crimea Chronicle (owner, 2026-12-03). BRIEF — лише українською, тому, як і в меню мережі, не показуємо його
  // німецькою, польською й французькою. Crimea Chronicle має uk/en/de; решта мов іде на англійську.
  { key: "brief", langs: ["uk", "en", "crh"], url: { uk: "https://brief.promedia.report/" },
    title: { uk: "BRIEF", en: "BRIEF", crh: "BRIEF" },
    text: { uk: "Головні новини дня за 5 хвилин — голосом, з перевірених медіа", en: "The day's top news in 5 minutes, in audio (in Ukrainian)", crh: "Künniñ esas haberleri 5 daqiqada, sesnen (ukrain tilinde)" } },
  { key: "crimea", url: { uk: "https://crimeachronicle.com/uk/", en: "https://crimeachronicle.com/en/", crh: "https://crimeachronicle.com/en/", de: "https://crimeachronicle.com/de/", pl: "https://crimeachronicle.com/en/", fr: "https://crimeachronicle.com/en/", ja: "https://crimeachronicle.com/en/" },
    title: { uk: "Crimea Chronicle", en: "Crimea Chronicle", crh: "Crimea Chronicle", de: "Crimea Chronicle", pl: "Crimea Chronicle", fr: "Crimea Chronicle", ja: "Crimea Chronicle" },
    text: { uk: "Новини та історія окупованого Криму. Крим — це Україна", en: "News and history of occupied Crimea. Crimea is Ukraine", crh: "İşğal etilgen Qırımnıñ haberleri ve tarihı. Qırım — Ukrayina", de: "Nachrichten und Geschichte der besetzten Krim. Die Krim ist Ukraine", pl: "Wiadomości i historia okupowanego Krymu. Krym to Ukraina", fr: "Actualités et histoire de la Crimée occupée. La Crimée, c’est l’Ukraine", ja: "占領下のクリミアのニュースと歴史。クリミアはウクライナだ" } }
];

// Пожертва ГО «ПроМедіа» через WayForPay (власник, 29.12.2026): блок під статтею й у бічній панелі.
const DONATE_COPY = {
  // Спільнота ПроМедіа замість «Підтримати» (рішення Андрія Яніцького, 31.12.2026).
  title: { uk: "Спільнота ПроМедіа", en: "ProMedia Community", crh: "ProMedia cemaatı", de: "ProMedia-Community", pl: "Społeczność ProMedia", fr: "Communauté ProMedia", ja: "ProMediaコミュニティ" },
  text: {
    uk: "Професійна спільнота медійників (журналістів, комунікаційників та дослідників). Учасники коментують новини, ведуть блоги, отримують розсилку можливостей і посвідчення. Вступ за заявкою.",
    en: "A professional community of media people (journalists, communicators and researchers). Members comment on news, keep blogs, get an opportunities newsletter and a member card. Membership by application.",
    crh: "Mediya aqqında yazğan jurnalistler ve mediyacılarnıñ professional cemaatı. Ğayret arizası boyunca.",
    de: "Eine professionelle Community von Journalistinnen und Medienleuten, die über Medien schreiben und nachdenken. Mitglieder kommentieren, bloggen, erhalten einen Chancen-Newsletter und einen Ausweis. Aufnahme auf Antrag.",
    pl: "Profesjonalna społeczność dziennikarzy i ludzi mediów, którzy piszą i myślą o mediach. Członkowie komentują, prowadzą blogi, dostają newsletter z możliwościami i legitymację. Przyjęcie na wniosek.",
    fr: "Une communauté professionnelle de journalistes et de gens des médias qui écrivent et réfléchissent sur les médias. Les membres commentent, tiennent un blog, reçoivent une lettre d’opportunités et une carte. Adhésion sur candidature.",
    ja: "メディアについて書き、考えるジャーナリストとメディア関係者の専門コミュニティ。入会は申請制です。"
  },
  short: { uk: "Коментарі, блоги, розсилка можливостей і посвідчення для професіоналів медіа.", en: "Comments, blogs, an opportunities newsletter and a member card for media professionals.", crh: "Mediya professionalları içün cemaat.", de: "Kommentare, Blogs, Chancen-Newsletter und Ausweis für Medienprofis.", pl: "Komentarze, blogi, newsletter z możliwościami i legitymacja dla ludzi mediów.", fr: "Commentaires, blogs, lettre d’opportunités et carte de membre pour les pros des médias.", ja: "メディアのプロのためのコミュニティ。" },
  btn: { uk: "Приєднатися", en: "Join", crh: "Qoşulmaq", de: "Mitmachen", pl: "Dołącz", fr: "Rejoindre", ja: "参加する" }
};
function communityUrl(lang) { return lang === "uk" ? "https://promedia.report/spilnota/" : "https://promedia.report/en/community/"; }
function donateCard(lang, placement) {
  const text = placement === "sidebar" ? pick(DONATE_COPY.short, lang) : pick(DONATE_COPY.text, lang);
  return `<aside class="pm-donate pm-donate--${placement}" aria-label="${escapeHtml(pick(DONATE_COPY.title, lang))}">
    <h2>${escapeHtml(pick(DONATE_COPY.title, lang))}</h2>
    <p>${escapeHtml(text)}</p>
    <a class="pm-donate-btn" href="${communityUrl(lang)}" data-community="${placement}">${escapeHtml(pick(DONATE_COPY.btn, lang))}</a>
  </aside>`;
}

function articleAside(popular, lang) {
  const items = (popular?.items || []).slice(0, 7);
  const label = ASIDE_POPULAR_LABEL[popular?.period === "week" ? "week" : "month"];
  const popularHtml = items.length ? `<section class="article-aside-block article-aside-popular">
      <h2 class="article-aside-popular-title">${TREND_ICON}<span>${escapeHtml(pick(label, lang))}</span></h2>
      <ol>${items.map(a => `<li><a href="${langPrefix(lang)}/article/${escapeHtml(a.slug)}">${escapeHtml(articleTitle(a, lang))}</a></li>`).join("")}</ol>
    </section>` : "";
  const services = ASIDE_SERVICES.filter(sv => !sv.langs || sv.langs.includes(lang)).map(sv => `<a class="article-aside-service article-aside-service--${sv.key}" href="${escapeHtml(pick(sv.url, lang))}">
        <strong>${escapeHtml(pick(sv.title, lang))} <span aria-hidden="true">↗</span></strong>
        <span>${escapeHtml(pick(sv.text, lang))}</span>
      </a>`).join("");
  return `<aside class="article-aside" aria-label="${escapeHtml(pick(ASIDE_SERVICES_LABEL, lang))}">
    ${popularHtml}
    ${newsletterSlot(lang, "sidebar")}
    <div class="article-aside-sticky">
      ${donateCard(lang, "sidebar")}
      <h2 class="article-aside-title">${escapeHtml(pick(ASIDE_SERVICES_LABEL, lang))}</h2>
      ${services}
      ${followBlock(lang, "sidebar")}
    </div>
  </aside>`;
}

// Newsletter (owner, 2026-11-20): empty, hidden slots filled by /js/promedia-newsletter.js
// only after the Events list goes live (or in ?pm_newsletter=preview). Ukrainian only.
function newsletterSlot(lang, placement) {
  return lang === "uk" ? `<div class="pm-nl-slot" data-pm-newsletter="${placement}" hidden></div>` : "";
}

export function renderNewsletterPage({ baseUrl }) {
  const bodyHtml = `
<main class="wrap article-page newsletter-page">
  <p class="article-back"><a href="/">${pick(BACK_TO_NEWS_LABEL, "uk")}</a></p>
  <h1>Розсилка ProMedia Report</h1>
  <div class="article-body">
    <p>Раз на тиждень надсилаємо головне про медіа та комунікації: найважливіші новини, дослідження й можливості для журналістів і комунікаційників. На початку кожного листа — коротке слово від редакції.</p>
    <p>Лист приходить лише тим, хто підтвердив підписку. Відписатися можна в один клік у будь-якому листі.</p>
  </div>
  <div data-pm-newsletter="page"><p class="newsletter-page-soon">Підписка відкриється найближчим часом.</p></div>
</main>`;
  return pageShell({ title: "Розсилка ProMedia Report — ПроМедіа", description: "Головне про медіа та комунікації — раз на тиждень у вашій пошті.", url: `${baseUrl}/rozsylka/`, lang: "uk", bodyHtml });
}

// Правила спільноти (/rules/), затверджені 15.12.2026. Лише українською.
export const RULES_UPDATED = "1 січня 2027 року";
export function renderRulesPage({ baseUrl }) {
  const bodyHtml = `
<main class="wrap article-page rules-page">
  <p class="article-back"><a href="/">${pick(BACK_TO_NEWS_LABEL, "uk")}</a></p>
  <h1>Правила обговорень на ПроМедіа</h1>
  <div class="article-body">
    <p>Коментарі на сайті новин ПроМедіа — місце, де читачі доповнюють новини власним досвідом, виправляють неточності й ставлять запитання. Ми хочемо, щоб тут було корисно і безпечно для всіх, тому домовляємося про кілька правил.</p>
    <p><strong>Коментарі щойно запрацювали, тож ці правила ще можуть змінюватися.</strong> Актуальна версія завжди на цій сторінці, дата останньої зміни — внизу.</p>
    <h2>Хто може коментувати</h2>
    <ul>
      <li>Коментувати можуть лише учасники <a href="https://promedia.report/spilnota/">Спільноти ПроМедіа</a>. Читати коментарі можуть усі.</li>
      <li>Учасник входить у свій акаунт ПроМедіа з тією самою поштою, яку вказав у заявці до спільноти.</li>
      <li>Коментар підписується іменем і прізвищем із заявки. Електронну пошту ми не показуємо.</li>
    </ul>
    <h2>Що вітаємо</h2>
    <ul>
      <li>Доповнення до новини: факти, досвід, контекст — бажано з посиланням на джерело.</li>
      <li>Повідомлення про помилку в тексті. Ми перевіримо. Виправлення, з якими погоджуємося, робимо відкрито, з приміткою під матеріалом.</li>
      <li>Запитання до редакції й до інших читачів.</li>
      <li>Незгоду і критику, зокрема на адресу ПроМедіа, якщо вони стосуються суті й висловлені без образ.</li>
    </ul>
    <h2>Що ми не публікуємо або видаляємо</h2>
    <ol>
      <li>Образи, погрози, цькування, мову ворожнечі щодо людей і груп.</li>
      <li>Заклики до насильства, виправдання збройної агресії Росії проти України, воєнних злочинів чи окупації, російську пропаганду.</li>
      <li>Інформацію, яка може зашкодити обороні чи безпеці людей: позиції військових, наслідки обстрілів до офіційних повідомлень, дані про людей на окупованих територіях.</li>
      <li>Чужі персональні дані: адреси, телефони, документи, відомості про здоров'я і родину, фото без згоди.</li>
      <li>Звинувачення людей у злочинах без джерел. Подавайте посилання на суд, офіційні дані чи журналістське розслідування.</li>
      <li>Свідомо неправдиву інформацію і чутки, видані за факт.</li>
      <li>Рекламу, спам, однакові повідомлення, посилання на шахрайські сайти.</li>
      <li>Відверті сексуальні матеріали і будь-що, що стосується сексуальної експлуатації.</li>
      <li>Порушення авторських прав: повні тексти чужих статей, чужі фото.</li>
    </ol>
    <h2>Як працює публікація</h2>
    <ul>
      <li>Коментарі учасників спільноти з'являються одразу, без попередньої перевірки: кожного учасника команда ПроМедіа схвалює під час вступу.</li>
      <li>Коментар, що порушує ці правила, редакція може прибрати після публікації — за скаргою або з власної ініціативи.</li>
      <li>Редакція може позначити коментар як «Вибір редакції».</li>
      <li>Коментарі, залишені до 1 січня 2027 року, лишаються на сайті.</li>
    </ul>
    <h2>Скарги на коментарі</h2>
    <ul>
      <li>Біля кожного коментаря є кнопка «Поскаржитися». Оберіть причину: спам, образа, неправдива інформація, чужі персональні дані або інше.</li>
      <li>Скарги переглядає редакція. Ми не повідомляємо автору коментаря, хто на нього поскаржився.</li>
    </ul>
    <h2>Що буває за порушення</h2>
    <ul>
      <li>Коментар, що порушує правила, ми видаляємо.</li>
      <li>За повторні чи грубі порушення можемо заблокувати можливість коментувати. Погрози, заклики до насильства й сексуальна експлуатація — блокування одразу.</li>
      <li>Якщо ви вважаєте, що коментар видалили чи вас заблокували помилково, напишіть нам на <a href="mailto:info@promedia.report">info@promedia.report</a>. Ми відповімо протягом 10 робочих днів.</li>
    </ul>
    <h2>Хто вирішує</h2>
    <p>Коментарі модерують автори новин ПроМедіа і адміністратори сайту. Ми керуємося цими правилами і редакційними стандартами ПроМедіа. Ми не модеруємо за поглядами: прибираємо коментар лише тоді, коли він порушує одне з правил вище.</p>
    <h2>Куди писати</h2>
    <p>Оскарження рішень модератора, повідомлення про помилки в новинах, право на відповідь і питання щодо персональних даних — <a href="mailto:info@promedia.report">info@promedia.report</a>. Як ми обробляємо дані акаунта й коментарів, пояснює <a href="https://promedia.report/privacy-policy/">Політика конфіденційності</a>.</p>
    <p><em>Остання зміна правил: ${RULES_UPDATED}.</em></p>
  </div>
</main>`;
  return pageShell({ title: "Правила обговорень — ПроМедіа", description: "Як працюють коментарі на сайті новин ПроМедіа: що вітаємо, що видаляємо, хто може коментувати і як працюють скарги.", url: `${baseUrl}/rules/`, lang: "uk", bodyHtml });
}


// Архів (2026-11-25): прості сторінки з датами й заголовками, по 50 на сторінку.
// Без фото й важких скриптів — щоб старші новини мали звичайні посилання для пошукових систем.
export const ARCHIVE_PAGE_SIZE = 50;
const ARCHIVE_LABEL = { uk: "Архів новин", en: "News archive", crh: "Haberler arşivi", de: "Nachrichtenarchiv", pl: "Archiwum wiadomości", fr: "Archives", ja: "アーカイブ" };
const ARCHIVE_INTRO = {
  uk: "Усі матеріали «Новин ПроМедіа» від найновіших до найстаріших.",
  en: "All ProMedia News stories, from newest to oldest.",
  crh: "ProMedia haberleriniñ episi, eñ yañısından eñ eskisine qadar.",
  de: "Alle Beiträge von ProMedia Nachrichten auf Deutsch, vom neuesten zum ältesten.", pl: "Wszystkie materiały Wiadomości ProMedia po polsku, od najnowszych do najstarszych.", fr: "Tous les articles d’Actualités ProMedia en français, du plus récent au plus ancien.", ja: "ProMediaニュースの日本語記事の一覧（新しい順）。"
};
const ARCHIVE_PAGE_WORD = { uk: "Сторінка", en: "Page", crh: "Saife", de: "Seite", pl: "Strona", fr: "Page", ja: "ページ" };
const ARCHIVE_NEWER = { uk: "← Новіші", en: "← Newer", crh: "← Yañıları", de: "← Neuere", pl: "← Nowsze", fr: "← Plus récents", ja: "← 新しい記事" };
const ARCHIVE_OLDER = { uk: "Старіші →", en: "Older →", crh: "Eskileri →", de: "Ältere →", pl: "Starsze →", fr: "Plus anciens →", ja: "古い記事 →" };

function archiveHref(lang, page) {
  return `${langPrefix(lang)}/archive/${page > 1 ? `${page}/` : ""}`;
}

export function renderArchivePage({ articles, lang, baseUrl, page, pages, total }) {
  const items = articles.map((a) => `<li><time datetime="${escapeHtml(a.published_at || "")}">${escapeHtml(formatDate(a.published_at, lang))}</time> <a href="${langPrefix(lang)}/article/${escapeHtml(a.slug)}">${escapeHtml(articleTitle(a, lang))}</a></li>`).join("");
  const pager = [];
  if (page > 1) pager.push(`<a rel="prev" href="${archiveHref(lang, page - 1)}">${pick(ARCHIVE_NEWER, lang)}</a>`);
  const nums = Array.from({ length: pages }, (_, i) => i + 1)
    .map((n) => n === page ? `<span aria-current="page">${n}</span>` : `<a href="${archiveHref(lang, n)}">${n}</a>`).join(" ");
  if (pages > 1) pager.push(`<span class="archive-pages">${nums}</span>`);
  if (page < pages) pager.push(`<a rel="next" href="${archiveHref(lang, page + 1)}">${pick(ARCHIVE_OLDER, lang)}</a>`);
  const heading = pick(ARCHIVE_LABEL, lang) + (page > 1 ? ` — ${pick(ARCHIVE_PAGE_WORD, lang).toLowerCase()} ${page}` : "");
  const bodyHtml = `
<main class="wrap article-page archive-page">
  <p class="article-back"><a href="${langPrefix(lang)}/">${pick(BACK_TO_NEWS_LABEL, lang)}</a></p>
  <h1>${escapeHtml(heading)}</h1>
  <p class="archive-intro">${escapeHtml(pick(ARCHIVE_INTRO, lang))}</p>
  <ol class="archive-list">${items}</ol>
  ${pager.length ? `<nav class="archive-pager" aria-label="${escapeHtml(pick(ARCHIVE_LABEL, lang))}">${pager.join(" ")}</nav>` : ""}
</main>`;
  return pageShell({
    title: `${heading} — ${pick(SITE_NAME, lang)}`,
    description: pick(ARCHIVE_INTRO, lang),
    url: `${baseUrl}${archiveHref(lang, page)}`,
    lang,
    bodyHtml
  });
}

const NOT_FOUND_LABEL = { uk: "Сторінку не знайдено.", en: "Page not found.", crh: "Saife tapılmadı.", de: "Seite nicht gefunden.", pl: "Nie znaleziono strony.", fr: "Page introuvable.", ja: "ページが見つかりません。" };

export function renderNotFound(lang, baseUrl) {
  const bodyHtml = `
<main class="wrap">
  <p class="empty-state">${pick(NOT_FOUND_LABEL, lang)}</p>
  <p><a href="${langPrefix(lang)}/">${pick(BACK_TO_NEWS_LABEL, lang)}</a></p>
</main>`;
  return pageShell({
    title: pick(SITE_NAME, lang),
    description: pick(SITE_TAGLINE, lang),
    url: `${baseUrl}${langPrefix(lang)}/`,
    lang,
    bodyHtml
  });
}
