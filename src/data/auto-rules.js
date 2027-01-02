// Правила лінтера, яких система навчилася сама (рішення Андрія Яніцького, 16.12.2026: «щоб ти вчився
// на помилках щоразу… сам себе вчив»).
//
// Додає їх сесія Claude без окремого погодження, коли та сама помилка, яку можна впізнати за текстом,
// повторилася щонайменше двічі (learning/LESSONS.md, learning/lessons.jsonl). Додавати лише через
//   node scripts/learn.mjs add-rule <rule.json>
// — команда перевіряє приклади (bad мають спрацювати, good — ні) і рахує збіги в архіві.
//
// Межі (не змінювати без Андрія):
//   • правила лише ДОДАЮТЬСЯ або посилюються; видалити, послабити чи перевести error → warning
//     може тільки людина з правом погодження (tasks/COMMON.md, «Хто може погоджувати»);
//   • правило перевіряє лише форму тексту (написання, глосарій, посилання, примітки), а не зміст
//     і не редакційні рішення;
//   • лінтер, як і для інших правил, перевіряє тільки нові матеріали й нові ревізії — архів не блокує;
//   • хибне спрацювання знімається звичайним "lintExceptions" з обґрунтуванням.
//
// Поля: id (auto-…), category (з scripts/lib/lessons.mjs), level, fields (поля JSON новини),
// pattern + flags (RegExp), skipQuoted (пропускати текст у «…» і "…"), message, why, addedAt,
// addedBy, examples {bad: [...], good: [...]}.

export const AUTO_RULES = [
  {
    "id": "auto-crh-kyiv",
    "category": "translation",
    "level": "error",
    "fields": [
      "titleCrh",
      "excerptCrh",
      "bodyMdCrh"
    ],
    "pattern": "(?<![\\p{L}])Kiyev\\p{L}*",
    "flags": "u",
    "skipQuoted": true,
    "message": "CRH: «Kiyev…» — за глосарієм Kyiv, Kyivde, Kyivden (docs/CRIMEAN_TATAR_TRANSLATION_RULES.md)",
    "why": "Повторювалося у вечірніх перевірках 03.12 і 05.12.2026; на 16.12 — 12 випадків у 8+ текстах.",
    "addedAt": "2026-12-16",
    "addedBy": "Claude (навчання на помилках)",
    "examples": {
      "bad": [
        "Kiyevde qış aqqında",
        "Kiyev şeeri"
      ],
      "good": [
        "Kyivde qış aqqında",
        "Kyiv şeeri"
      ]
    }
  },
  {
    "id": "auto-crh-teknik",
    "category": "translation",
    "level": "error",
    "fields": [
      "bodyMdCrh"
    ],
    "pattern": "(?<![\\p{L}])texnik vazife",
    "flags": "u",
    "skipQuoted": false,
    "message": "CRH: «texnik» — у кримськотатарській латиниці немає літери x, правильно «teknik vazifesine»",
    "why": "Шаблонна примітка з помилкою була в ~170 текстах (вечірня перевірка 05.12.2026).",
    "addedAt": "2026-12-16",
    "addedBy": "Claude (навчання на помилках)",
    "examples": {
      "bad": [
        "ProMedia İCT-niñ texnik vazifesine köre"
      ],
      "good": [
        "ProMedia İCT-niñ teknik vazifesine köre"
      ]
    }
  },
  {
    "id": "auto-en-kyiv",
    "category": "translation",
    "level": "warning",
    "fields": [
      "titleEn",
      "excerptEn",
      "bodyMdEn"
    ],
    "pattern": "\\bKiev\\b",
    "flags": "",
    "skipQuoted": true,
    "message": "EN: «Kiev» — пишемо Kyiv (#CorrectUA); історичні назви на кшталт Kievskie Vedomosti лишаємо",
    "why": "Правило #CorrectUA; лише зауваження, бо можливі історичні назви й цитати.",
    "addedAt": "2026-12-16",
    "addedBy": "Claude (навчання на помилках)",
    "examples": {
      "bad": [
        "a court in Kiev ruled"
      ],
      "good": [
        "a court in Kyiv ruled",
        "the newspaper Kievskie Vedomosti"
      ]
    }
  },
  {
    "id": "auto-uk-double-negation",
    "category": "other",
    "level": "warning",
    "fields": [
      "title",
      "excerpt",
      "bodyMd"
    ],
    "pattern": "(?<![\\p{L}])не\\s+\\p{L}+\\s+без(?![\\p{L}])",
    "flags": "iu",
    "skipQuoted": true,
    "message": "Подвійне заперечення «не … без …» — перепишіть ствердно («вийшло лише зі змінами», а не «не вийшло без змін»)",
    "why": "Правка редактора 17.12.2026 у новині про позов Міноборони Нідерландів до Volkskrant: «щоб розслідування не вийшло без змін» заплутувало читача.",
    "addedAt": "2026-12-17",
    "addedBy": "Claude (навчання на помилках)",
    "examples": {
      "bad": [
        "щоб розслідування не вийшло без змін, яких вимагало відомство"
      ],
      "good": [
        "щоб розслідування вийшло лише зі змінами, яких вимагало відомство"
      ]
    }
  },
  {
    "id": "auto-title-too-long",
    "category": "headline",
    "level": "warning",
    "fields": [
      "title"
    ],
    "pattern": "^[\\s\\S]{101,}$",
    "flags": "u",
    "skipQuoted": false,
    "message": "Заголовок довший за 100 знаків — спростіть: лише головне, деталі в текст (бажано до 70)",
    "why": "Стандарт «Заголовок»: бажано до 70 знаків, максимум 100. Правка редактора 17.12.2026: «Простий заголовок» — замість переліку «худі, брелоків і постерів» узагальнення «мерч».",
    "examples": {
      "bad": [
        "«Східний Варіант» випустив колекцію худі, брелоків і постерів про окуповані Донецьк, Луганськ і Маріуполь"
      ],
      "good": [
        "«Східний Варіант» випустив мерч про окуповані Донецьк, Луганськ і Маріуполь"
      ]
    },
    "addedAt": "2026-12-17",
    "addedBy": "Claude (навчання на помилках)"
  },
  {
    "id": "auto-wide-table",
    "category": "other",
    "level": "warning",
    "fields": [
      "bodyMd"
    ],
    "pattern": "^\\|(?:\\s*:?-{3,}:?\\s*\\|){3,}\\s*$",
    "flags": "mu",
    "skipQuoted": false,
    "message": "Таблиця на три й більше стовпців може не влізти в екран смартфона — замініть діаграмою або списком",
    "why": "Правка редактора 23.12.2026: «Таблиця в смартфоні не влазить». Таблиці, ширші за екран смартфона, не використовуємо, якщо їх можна замінити.",
    "examples": {
      "bad": [
        "| Стандарт | Другий квартал | Четвертий квартал |\n|---|---|---|\n| Баланс | 97,4% | 95,4% |"
      ],
      "good": [
        "| Стандарт | Частка |\n|---|---|\n| Баланс | 95,4% |"
      ]
    },
    "addedAt": "2026-12-23",
    "addedBy": "Claude (навчання на помилках)"
  },
  {
    "id": "auto-russian-media-not-independent",
    "category": "other",
    "level": "error",
    "fields": [
      "title",
      "excerpt",
      "bodyMd",
      "titleEn",
      "excerptEn",
      "bodyMdEn"
    ],
    "pattern": "незалежн\\p{L}* російськ\\p{L}* (?:видан|медіа|сайт|телеканал|радіо|редакц|онлайн)|російськ\\p{L}* незалежн\\p{L}* (?:видан|медіа|сайт|телеканал|радіо|редакц|онлайн)|independent Russian(?:-language)? (?:outlet|media|news|website|publication|TV|channel|newsroom)|Russian independent (?:outlet|media|news|website|publication|TV|channel|newsroom)",
    "flags": "iu",
    "skipQuoted": true,
    "message": "Жодне російське видання не називаємо незалежним — пишемо «російське видання» (рішення Андрія Яніцького, 25.12.2026)",
    "why": "25.12.2026: слово було в новині про Spotify і в п'яти опублікованих новинах грудня.",
    "examples": {
      "bad": [
        "пише російське незалежне видання «Вёрстка»",
        "the independent Russian outlet Meduza"
      ],
      "good": [
        "пише російське видання «Вёрстка»",
        "the Russian outlet Meduza",
        "незалежне білоруське видання «Зеркало»"
      ]
    },
    "addedAt": "2026-12-26",
    "addedBy": "Claude (навчання на помилках)"
  },
  {
    "id": "auto-percent-no-space",
    "category": "other",
    "level": "error",
    "fields": [
      "title",
      "excerpt",
      "bodyMd",
      "titleEn",
      "excerptEn",
      "bodyMdEn",
      "titleCrh",
      "excerptCrh",
      "bodyMdCrh"
    ],
    "pattern": "\\d[ \\u00a0\\u202f]%",
    "flags": "u",
    "skipQuoted": false,
    "message": "Знак відсотка пишемо разом із числом: 50%, а не 50 %",
    "why": "Зауваження Андрія Яніцького, 28.12.2026: на телефоні «50» і «%» розірвалися на два рядки. Німецької та французької версій правило не стосується: там пробіл перед % — норма.",
    "examples": {
      "bad": [
        "діяв на 50 % як автор пісень"
      ],
      "good": [
        "діяв на 50% як автор пісень"
      ]
    },
    "addedAt": "2026-12-28",
    "addedBy": "Claude (навчання на помилках)"
  },
  {
    "id": "auto-truexa",
    "category": "names",
    "level": "error",
    "fields": [
      "titleEn",
      "excerptEn",
      "bodyMdEn",
      "titleCrh",
      "excerptCrh",
      "bodyMdCrh"
    ],
    "pattern": "Tru(?:kh|h|ch)a",
    "flags": "u",
    "skipQuoted": false,
    "message": "«Труха» латиницею — Truexa, як вона пише себе сама (truexa.com), а не Trukha чи Truha",
    "why": "Правка редактора 29.12.2026: у перекладах назву транслітерували, а не взяли з сайту медіа.",
    "examples": {
      "bad": [
        "Owner of Citrus accuses Trukha of blackmail",
        "«Truha»nı şantajda qabaatladı"
      ],
      "good": [
        "Owner of Citrus accuses Truexa of blackmail",
        "https://news.promedia.report/en/article/trukha-zapustyla-novynnyi-sait"
      ]
    },
    "addedAt": "2026-12-29",
    "addedBy": "Claude (навчання на помилках)"
  },
  {
    "id": "auto-uk-we-did-not-find",
    "category": "other",
    "level": "warning",
    "fields": [
      "bodyMd",
      "excerpt"
    ],
    "pattern": "ProMedia[^.!?\\n]{0,80}\\sне\\s(?:знайшл|бачил|вдалося)",
    "flags": "i",
    "skipQuoted": true,
    "message": "Не пишемо, чого ми не знайшли чи не бачили, якщо це не потрібно для розуміння новини; скажіть про це редакторові в чаті",
    "why": "Рішення Андрія Яніцького, 30.12.2026, новина про медіа Вінниці",
    "examples": {
      "bad": [
        "Закупівель на 2027 рік ProMedia станом на 30 грудня у Prozorro не знайшло.",
        "Рішення з додатками ProMedia не бачило."
      ],
      "good": [
        "Такі суми стоять у проєкті бюджету міської громади."
      ]
    },
    "addedAt": "2026-12-30",
    "addedBy": "Claude (навчання на помилках)"
  },
  {
    "id": "auto-en-possessive-the",
    "category": "translation",
    "level": "warning",
    "fields": [
      "titleEn",
      "excerptEn",
      "bodyMdEn"
    ],
    "pattern": "[’']s The [A-Z]",
    "flags": "",
    "skipQuoted": true,
    "message": "Присвійна форма перед назвою з The звучить незграбно: замість Ukraine's The Bachelor пишемо Ukraine's version of The Bachelor",
    "why": "Правка Андрія Яніцького, 02.01.2027, новина про Анну Калину",
    "examples": {
      "bad": [
        "Head of production for Ukraine's The Bachelor leaves Starlight Media"
      ],
      "good": [
        "Head of studio behind Ukraine's version of The Bachelor leaves Starlight Media"
      ]
    },
    "addedAt": "2027-01-02",
    "addedBy": "Claude (навчання на помилках)"
  }
];
