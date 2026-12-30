// Сюжети — повторювані теми, за якими стежить редакція (рішення Андрія Яніцького, 30.12.2026).
// Новина з цього списку отримує плашку сюжету біля дати й блок хронології під текстом;
// усі новини сюжету — на сторінці /siuzhet/<id>/. Одна новина — лише в одному сюжеті.
// Правила й порядок — CLAUDE_CODE_NEWS_EDITING.md, розділ «Сюжети». Порядок slugs не важливий:
// сайт сортує за датою публікації й показує лише опубліковане.
// У рядку «Стежимо» сюжет видно мовою, якою вже є щонайменше три його матеріали (31.12.2026).
// archived: true — сюжет більше не поповнюється; плашки й сторінка лишаються.
export const STORIES = [
  {
    id: "ukrainska-pravda-i-vlada",
    name: {
      uk: "«Українська правда» і влада", en: "Ukrainska Pravda and the authorities", crh: "«Ukrainska Pravda» ve akimiyet",
      de: "Ukrainska Pravda und die Behörden", pl: "Ukrainska Pravda i władze", fr: "Ukrainska Pravda et les autorités", ja: "Ukrainska Pravdaと当局"
    },
    intro: {
      uk: "Редакція «Української правди» заявляє про тиск через свої розслідування. Тут зібрано новини про ці заяви, реакцію на них і кримінальні провадження.",
      en: "The Ukrainian outlet Ukrainska Pravda says it is under pressure over its investigations. This page gathers our news on these statements, the reaction to them and the criminal proceedings.",
      crh: "«Ukrainska Pravda» redaktsiyası öz araştırmaları sebebinden basqı aqqında bildire. Bu saifede bu aqta haberler toplanğan.",
      de: "Das ukrainische Medium Ukrainska Pravda berichtet, wegen seiner Recherchen unter Druck zu stehen. Hier sammeln wir unsere Nachrichten über diese Aussagen, die Reaktionen darauf und die Strafverfahren.",
      pl: "Ukraiński portal Ukrainska Pravda informuje o naciskach w związku ze swoimi śledztwami. Tu zbieramy nasze wiadomości o tych oświadczeniach, reakcjach na nie i postępowaniach karnych.",
      fr: "Le média ukrainien Ukrainska Pravda affirme subir des pressions en raison de ses enquêtes. Cette page rassemble nos articles sur ces déclarations, les réactions et les procédures pénales.",
      ja: "ウクライナのメディアUkrainska Pravdaは、調査報道を理由に圧力を受けていると訴えている。このページでは、同メディアの主張、それに対する反応、刑事手続きに関する記事をまとめている。"
    },
    slugs: [
      "up-zaiavliaie-pro-tysk-cherez-rozsliduvannia-pro-arakhamiiu",
      "go-promedia-zaklykaie-vladu-rozsliduvaty-tysk-na-ukrainsku-pravdu",
      "promedia-prosyt-komitet-svobody-slova-zaslukhaty-sbu-dbr-i-ogp-cherez-tysk-na-up",
      "prokuratura-vidkryla-spravu-pislia-zaiav-up-pro-tysk",
      "musaieva-zaklykaie-inozemnykh-zhurnalistiv-rozsliduvaty-hrupu-monako",
      "sud-zoboviazav-beb-vidkryty-spravu-shchodo-vydavtsia-ukrainskoi-pravdy",
      "ukrainska-pravda-pochala-podkast-iz-rozmovy-pro-tysk-vlady"
    ]
  },
  {
    id: "broniuvannia-media",
    name: {
      uk: "Бронювання медіа", en: "Mobilisation exemptions for Ukrainian media", crh: "Mediya hadimlerini bronlav",
      de: "Freistellung ukrainischer Medien vom Wehrdienst", pl: "Zwolnienia z mobilizacji w ukraińskich mediach", fr: "Médias ukrainiens : exemptions de mobilisation", ja: "ウクライナメディアの動員免除"
    },
    intro: {
      uk: "Без статусу критично важливого підприємства редакція не може бронювати працівників від мобілізації. Тут зібрано новини про те, хто цей статус втрачає і за якими правилами.",
      en: "Without critical enterprise status, a Ukrainian newsroom cannot exempt its staff from mobilisation. This page gathers our news on who is losing the status and under what rules.",
      crh: "Kritik mühim müessese statusı olmağan redaktsiya öz hadimlerini mobilizatsiyadan bronlay almay. Bu saifede bu aqta haberler toplanğan.",
      de: "Ohne den Status eines kritisch wichtigen Unternehmens kann eine ukrainische Redaktion ihre Beschäftigten nicht von der Mobilmachung freistellen lassen. Hier sammeln wir unsere Nachrichten darüber, wer diesen Status verliert und nach welchen Regeln.",
      pl: "Bez statusu przedsiębiorstwa o krytycznym znaczeniu ukraińska redakcja nie może uzyskać dla pracowników zwolnienia z mobilizacji. Tu zbieramy nasze wiadomości o tym, kto traci ten status i według jakich zasad.",
      fr: "Sans le statut d’entreprise d’importance critique, une rédaction ukrainienne ne peut pas faire exempter ses salariés de la mobilisation. Cette page rassemble nos articles sur les médias qui perdent ce statut et sur les règles appliquées.",
      ja: "「重要企業」の認定がなければ、ウクライナの編集部は従業員の動員免除を受けられない。このページでは、どのメディアが認定を失い、どのような規則が適用されているかを伝える記事をまとめている。"
    },
    slugs: [
      "minkult-pozbavyv-statusu-krytychnosti-ukrainsku-pravdu-nv-i-gvaru-media",
      "daria-kaleniuk-nazvala-pozbavlennia-media-statusu-krytychnosti-tyskom",
      "chy-ie-tse-krytychnym-ni-premier-koretskyi-poiasnyv-chomu-media-vtrachaiut-broniuvannia",
      "nataliia-lygachova-nazvala-slova-premiera-pro-media-katastrofichnymy",
      "posolka-yes-pravyla-broniuvannia-mediia-odnakovi-dlia-vsikh",
      "efirni-media-bilshe-ne-otrymuiut-status-krytychnosti-avtomatychno",
      "minkult-pozbavyv-statusu-krytychnosti-telekanaly-bihudi-i-comedy-central"
    ]
  },
  {
    id: "ukraina-i-telegram",
    name: {
      uk: "Україна і Telegram", en: "Ukraine and Telegram", crh: "Ukrayina ve Telegram",
      de: "Die Ukraine und Telegram", pl: "Ukraina i Telegram", fr: "L’Ukraine et Telegram", ja: "ウクライナとTelegram"
    },
    intro: {
      uk: "Українські медіа й державні установи закривають свої канали в Telegram. Тут зібрано новини про ці рішення та аргументи за і проти заборони месенджера.",
      en: "Ukrainian media outlets and state institutions are closing their Telegram channels. This page gathers our news on these decisions and the arguments for and against banning the messenger.",
      crh: "Ukrayina mediyası ve devlet müessiseleri öz Telegram kanallarını qapata. Bu saifede bu qararlar aqqında haberler toplanğan.",
      de: "Ukrainische Medien und staatliche Einrichtungen schließen ihre Telegram-Kanäle. Hier sammeln wir unsere Nachrichten über diese Entscheidungen sowie die Argumente für und gegen ein Verbot des Messengers.",
      pl: "Ukraińskie media i instytucje państwowe zamykają swoje kanały na Telegramie. Tu zbieramy nasze wiadomości o tych decyzjach oraz argumenty za zakazem komunikatora i przeciw niemu.",
      fr: "Des médias et des institutions publiques d’Ukraine ferment leurs chaînes Telegram. Cette page rassemble nos articles sur ces décisions et les arguments pour et contre l’interdiction de la messagerie.",
      ja: "ウクライナのメディアや政府機関がTelegramチャンネルを閉鎖している。このページでは、こうした決定と、このメッセージアプリの禁止をめぐる賛否の論点に関する記事をまとめている。"
    },
    slugs: [
      "zaboronyty-telegram-arhumenty-za-i-proty",
      "5-kanal-zakryvaie-svii-telegram-kanal",
      "ministerstvo-sotsialnoi-polityky-ide-z-telegram",
      "tsentr-stratehichnykh-komunikatsii-ide-z-telegram"
    ]
  }
];
