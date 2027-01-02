(function(){
  const HOSTS={
    projects:"projects.promedia.report",
    news:"news.promedia.report",
    communities:"communities.promedia.report",
    ratings:"ratings.promedia.report",
    research:"research.promedia.report",
    atlas:"atlas.promedia.report",
    santa:"santa.promedia.report",
    brief:"brief.promedia.report",
    people:"people.promedia.report",
    brands:"brands.promedia.report",
    tarot:"tarot.promedia.report",
    breaking:"breaking.promedia.report",
    data:"data.promedia.report",
    tools:"tools.promedia.report",
    games:"games.promedia.report"
  };
  const L={
    uk:{data:"Дані",tools:"Інструменти",games:"Ігри",events:"Події",jobs:"Вакансії",sitemap:"Карта сайту",ccGames:"Ігри Crimea Chronicle",tarot:"Таро 2027",standards:"Редакційні стандарти",jurisdiction:"ProMedia — український сайт. Ми працюємо відповідно до законодавства України.",language:"Мова",partners:"Партнери та донори",projects:"Проєкти",about:"Про нас",contacts:"Контакти",news:"Новини",communities:"Карта спільнот",ratings:"Рейтинг журфаків",research:"Дослідження",atlas:"Атлас медіа",santa:"Санта",proof:"Proof",brief:"Brief",people:"Люди",brands:"Бренди",details:"Дані про організацію",official:"Офіційна назва",officialValue:"ГО «ПроМедіа»",reg:"Реєстраційний номер",address:"Юридична адреса",addressValue:"вул. Володимира Самійленка 19/44, Київ, Україна, 03118",chair:"Голова правління",chairValue:"Андрій Яніцький",privacy:"Приватність і cookie",analyticsOn:"Вимкнути аналітику",analyticsOff:"Увімкнути аналітику",supportShort:"Спільнота",support:"Спільнота ПроМедіа",donationOffer:"Умови пожертви",rights:"Усі права захищені"},
    en:{data:"Data",tools:"Tools",games:"Games",events:"Events",jobs:"Jobs",sitemap:"Site map",ccGames:"Crimea Chronicle games",tarot:"Media Tarot",standards:"Editorial standards",jurisdiction:"ProMedia is a Ukrainian website and operates under the laws of Ukraine.",language:"Language",partners:"Partners and donors",projects:"Projects",about:"About us",contacts:"Contacts",news:"News",communities:"Communities Map",ratings:"Journalism Schools",research:"Research",atlas:"Media Atlas",santa:"Santa",proof:"Proof",people:"People",brands:"Brands",details:"Organization details",official:"Official name",officialValue:"NGO “ProMedia”",reg:"Registration number",address:"Legal address",addressValue:"19/44 Volodymyr Samiilenko St, Kyiv, Ukraine, 03118",chair:"Chair of the Board",chairValue:"Andrii Ianitskyi",privacy:"Privacy and cookies",analyticsOn:"Turn off analytics",analyticsOff:"Turn on analytics",supportShort:"Community",support:"ProMedia Community",donationOffer:"Donation terms",rights:"All rights reserved"},
    crh:{data:"Malümatlar",tools:"Aletler",games:"Oyunlar",events:"Tedbirler",jobs:"Vakansiyalar",sitemap:"Sayt haritası",ccGames:"Crimea Chronicle oyunları",tarot:"Taro 2027",standards:"Redaktsiya standartları",jurisdiction:"ProMedia — ukrain saytı. Biz Ukrayina qanunçılığına muvafıq çalışamız.",language:"Til",partners:"Ortaqlar ve donorlar",projects:"Leyhalar",about:"Biz aqqımızda",contacts:"Kontaktlar",news:"Haberler",communities:"Cemaatlar haritası",ratings:"Jurnalistika fakülteleri reytingi",research:"Tedqiqatlar",atlas:"Mediya Atlası",santa:"Santa",proof:"Proof",people:"İnsanlar",brands:"Brendler",details:"Teşkilât aqqında malümat",official:"Resmiy adı",officialValue:"«ProMedia» İCT",reg:"Qayd nomeri",address:"Yuridik adres",addressValue:"Volodymyr Samiilenko soqağı, 19/44, Kyiv, Ukrayina, 03118",chair:"İdare Keñeşi reisi",chairValue:"Andrii Ianitskyi",privacy:"Mahremiyet ve cookie",analyticsOn:"Analitikanı söndürmek",analyticsOff:"Analitikanı qabuzmaq",supportShort:"Cemaat",support:"ProMedia cemaatı",donationOffer:"Bağış şartları",rights:"Er aqqı saqlıdır"},
    de:{data:"Daten",tools:"Werkzeuge",games:"Spiele",events:"Veranstaltungen",jobs:"Jobs",sitemap:"Sitemap",ccGames:"Spiele von Crimea Chronicle",tarot:"Media Tarot",standards:"Redaktionelle Standards",jurisdiction:"ProMedia ist eine ukrainische Website und unterliegt ukrainischem Recht.",language:"Sprache",partners:"Partner und Förderer",projects:"Projekte",about:"Über uns",contacts:"Kontakt",news:"Nachrichten",communities:"Community-Karte",ratings:"Journalistik-Ranking",research:"Forschung",atlas:"Medienatlas",santa:"Santa",proof:"Proof",people:"Personen",brands:"Marken",details:"Angaben zur Organisation",official:"Offizieller Name",officialValue:"NGO „ProMedia“",reg:"Registernummer",address:"Rechtliche Anschrift",addressValue:"Volodymyr-Samiilenko-Str. 19/44, 03118 Kyjiw, Ukraine",chair:"Vorstandsvorsitzender",chairValue:"Andrii Ianitskyi",privacy:"Datenschutz und Cookies",analyticsOn:"Analyse deaktivieren",analyticsOff:"Analyse aktivieren",supportShort:"Community",support:"ProMedia-Community",donationOffer:"Spendenbedingungen",rights:"Alle Rechte vorbehalten"},
    pl:{data:"Dane",tools:"Narzędzia",games:"Gry",events:"Wydarzenia",jobs:"Oferty pracy",sitemap:"Mapa strony",ccGames:"Gry Crimea Chronicle",tarot:"Media Tarot",standards:"Standardy redakcyjne",jurisdiction:"ProMedia to ukraińska strona internetowa działająca zgodnie z prawem Ukrainy.",language:"Język",partners:"Partnerzy i darczyńcy",projects:"Projekty",about:"O nas",contacts:"Kontakt",news:"Wiadomości",communities:"Mapa społeczności",ratings:"Ranking kierunków dziennikarskich",research:"Badania",atlas:"Atlas mediów",santa:"Santa",proof:"Proof",people:"Ludzie",brands:"Marki",details:"Dane organizacji",official:"Nazwa oficjalna",officialValue:"Organizacja pozarządowa „ProMedia”",reg:"Numer rejestracyjny",address:"Adres siedziby",addressValue:"ul. Wołodymyra Samijłenki 19/44, 03118 Kijów, Ukraina",chair:"Prezes zarządu",chairValue:"Andrii Ianitskyi",privacy:"Prywatność i pliki cookie",analyticsOn:"Wyłącz analitykę",analyticsOff:"Włącz analitykę",supportShort:"Społeczność",support:"Społeczność ProMedia",donationOffer:"Warunki darowizny",rights:"Wszelkie prawa zastrzeżone"},
    fr:{data:"Données",tools:"Outils",games:"Jeux",events:"Événements",jobs:"Emplois",sitemap:"Plan du site",ccGames:"Jeux de Crimea Chronicle",tarot:"Media Tarot",standards:"Normes éditoriales",jurisdiction:"ProMedia est un site ukrainien qui relève du droit ukrainien.",language:"Langue",partners:"Partenaires et donateurs",projects:"Projets",about:"À propos",contacts:"Contact",news:"Actualités",communities:"Carte des communautés",ratings:"Classement des écoles de journalisme",research:"Recherche",atlas:"Atlas des médias",santa:"Santa",proof:"Proof",people:"Personnes",brands:"Marques",details:"Informations sur l’organisation",official:"Nom officiel",officialValue:"ONG « ProMedia »",reg:"Numéro d’enregistrement",address:"Adresse légale",addressValue:"19/44, rue Volodymyr-Samiilenko, 03118 Kyiv, Ukraine",chair:"Président du conseil d’administration",chairValue:"Andrii Ianitskyi",privacy:"Confidentialité et cookies",analyticsOn:"Désactiver les statistiques",analyticsOff:"Activer les statistiques",supportShort:"Communauté",support:"Communauté ProMedia",donationOffer:"Conditions du don",rights:"Tous droits réservés"},
    ja:{data:"データ",tools:"ツール",games:"ゲーム",events:"イベント",jobs:"求人",sitemap:"サイトマップ",ccGames:"Crimea Chronicleのゲーム",tarot:"Media Tarot",standards:"編集基準",jurisdiction:"ProMediaはウクライナの法律に基づいて運営されるウクライナのサイトです。",language:"言語",partners:"パートナーと支援者",projects:"プロジェクト",about:"私たちについて",contacts:"連絡先",news:"ニュース",communities:"コミュニティ・マップ",ratings:"ジャーナリズム学部ランキング",research:"研究",atlas:"メディア・アトラス",santa:"Santa",proof:"Proof",people:"人物",brands:"ブランド",details:"団体情報",official:"正式名称",officialValue:"NGO「ProMedia」",reg:"登録番号",address:"所在地",addressValue:"ウクライナ、キーウ、ヴォロディーミル・サミイレンコ通り19/44、03118",chair:"理事長",chairValue:"Andrii Ianitskyi",privacy:"プライバシーとCookie",analyticsOn:"アクセス解析をオフにする",analyticsOff:"アクセス解析をオンにする",supportShort:"コミュニティ",support:"ProMediaコミュニティ",donationOffer:"寄付の条件",rights:"All rights reserved"}
  };
  const lang=(()=>{
    const p=location.pathname.split("/").filter(Boolean)[0];
    if(p==="en"||p==="crh"||p==="de"||p==="pl"||p==="fr"||p==="ja") return p;
    const h=(document.documentElement.lang||"").toLowerCase();
    return h.startsWith("en")?"en":h.startsWith("crh")?"crh":h.startsWith("de")?"de":h.startsWith("pl")?"pl":h.startsWith("fr")?"fr":h.startsWith("ja")?"ja":"uk";
  })();
  // Мови інтерфейсу мережі (власник, 26.11.2026): перемикач — один компактний список, щоб мов могло бути більше.
  // Німецька поки є лише в Новинах, Проєктах і «Про нас»; інші сайти німецькому читачеві відкриваються англійською.
  // Польська (з 28.11.2026) — головна promedia.report, Новини, Проєкти й «Про нас» (з 29.11.2026); розділи без польської відкриваються англійською.
  // Нова мова = рядок у LANG_NAMES, тексти в L і список сайтів у LANG_HOSTS.
  const LANG_NAMES=[["uk","UA","Українська"],["en","EN","English"],["crh","QT","Qırımtatarca"],["de","DE","Deutsch"],["pl","PL","Polski"],["fr","FR","Français"],["ja","JA","日本語"]];
  const DE_HOSTS=["promedia.report","www.promedia.report","news.promedia.report","projects.promedia.report","about.promedia.report"];
  const PL_HOSTS=["promedia.report","www.promedia.report","news.promedia.report","projects.promedia.report","about.promedia.report"]; // + news, projects, about з 29.11.2026
  // Французька (з 29.11.2026, етап 1) — поки лише головна promedia.report; решта сайтів відкривається англійською.
  const FR_HOSTS=["promedia.report","www.promedia.report","news.promedia.report","projects.promedia.report","about.promedia.report"]; // + news, projects, about з 30.11.2026
  // Японська (з 19.12.2026): Новини, головна, Проєкти, «Про нас»; решта сайтів — англійською, доки немає японської версії.
  const JA_HOSTS=["news.promedia.report","promedia.report","projects.promedia.report","about.promedia.report"];
  const LANG_HOSTS={de:DE_HOSTS,pl:PL_HOSTS,fr:FR_HOSTS,ja:JA_HOSTS};
  const langFor=(host)=>LANG_HOSTS[lang]&&!LANG_HOSTS[lang].includes(host)?"en":lang;
  const t=L[lang];
  // Доступність (28.12.2026): підписи для скрінрідерів і посилання «Перейти до змісту».
  const A11Y={uk:{skip:"Перейти до змісту",main:"Головне меню",sections:"Розділи",menu:"Меню",footer:"Меню внизу сторінки"},en:{skip:"Skip to content",main:"Main menu",sections:"Sections",menu:"Menu",footer:"Footer menu"},crh:{skip:"Mündericege keç",main:"Baş menü",sections:"Bölükler",menu:"Menü",footer:"Alt menü"},de:{skip:"Zum Inhalt springen",main:"Hauptmenü",sections:"Bereiche",menu:"Menü",footer:"Fußzeilenmenü"},pl:{skip:"Przejdź do treści",main:"Menu główne",sections:"Działy",menu:"Menu",footer:"Menu w stopce"},fr:{skip:"Aller au contenu",main:"Menu principal",sections:"Rubriques",menu:"Menu",footer:"Menu de pied de page"},ja:{skip:"本文へ移動",main:"メインメニュー",sections:"セクション",menu:"メニュー",footer:"フッターメニュー"}}[lang];
  // Пошук і темна тема (01.01.2027): лупа та сонце/півмісяць у шапці.
  const TOOLS={uk:{search:"Пошук по сайту",ph:"Що шукаємо?",go:"Знайти",dark:"Темна тема"},en:{search:"Search the site",ph:"What are you looking for?",go:"Search",dark:"Dark theme"},crh:{search:"Saytta qıdıruv",ph:"Ne qıdıramız?",go:"Tapmaq",dark:"Qaranlıq tema"},de:{search:"Website durchsuchen",ph:"Wonach suchen Sie?",go:"Suchen",dark:"Dunkles Design"},pl:{search:"Szukaj w serwisie",ph:"Czego szukasz?",go:"Szukaj",dark:"Ciemny motyw"},fr:{search:"Rechercher sur le site",ph:"Que cherchez-vous ?",go:"Rechercher",dark:"Thème sombre"},ja:{search:"サイト内検索",ph:"キーワードを入力",go:"検索",dark:"ダークテーマ"}}[lang];
  const analyticsOn=!/(?:^|;\s*)pm_analytics=denied(?:;|$)/.test(document.cookie);
  const prefixFor=(host)=>{const l=langFor(host);return l==="uk"?"":"/"+l};
  const prefix=prefixFor("promedia.report"); // головна promedia.report
  // Сторінки головного сайту (підтримка, умови пожертви, приватність) є всіма мовами, зокрема німецькою (з 26.11.2026).
  // Польською є лише головна й «Підтримати» (/pl/support/); умови пожертви й приватність — англійською.
  const pagesPrefix=prefix;
  const legalPrefix=lang==="pl"||lang==="fr"||lang==="ja"?"/en":pagesPrefix; // умови пожертви й приватність польською та французькою немає
  const localize=(base)=>base+prefixFor(new URL(base).hostname)+"/";
  const mainBase="https://promedia.report";
  const mainHome=mainBase+(prefix||"")+"/";
  const aboutUrl=localize("https://about.promedia.report"); // «Про нас» — окремий сайт трьома мовами; команди на головній більше немає
  const projectUrl=localize("https://projects.promedia.report");
  const links={
    news:localize("https://news.promedia.report"),
    communities:localize("https://communities.promedia.report"),
    ratings:localize("https://ratings.promedia.report"),
    research:localize("https://research.promedia.report"),
    atlas:localize("https://atlas.promedia.report"),
    santa:"https://santa.promedia.report/",
    brief:"https://brief.promedia.report/",
    people:localize("https://people.promedia.report"),
    brands:localize("https://brands.promedia.report"),
    // Гра «Вероніка Феншуй» / Media Tarot (власник, 07.12.2026): українською — #uk, решта мов — англійська версія #en.
    tarot:"https://tarot.promedia.report/"+(lang==="uk"?"#uk":"#en"),
    // Гра-пазл Breaking News (власник, 22.12.2026) — поки лише українською.
    breaking:"https://breaking.promedia.report/",
    // Crimea Chronicle (власник, 03.12.2026) — сайт ПроМедіа про Крим; поки є українська, англійська й німецька, решта мов іде на англійську.
    crimea:"https://crimeachronicle.com/"+({uk:"uk",de:"de"}[lang]||"en")+"/",
    // Вітрини розділів (план навігації, власник, 07 і 13.12.2026): українська, англійська, кримськотатарська; решта мов — англійська.
    data:localize("https://data.promedia.report"),
    tools:localize("https://tools.promedia.report"),
    games:localize("https://games.promedia.report"),
    events:"https://events.promedia.report/",
    jobs:"https://jobs.promedia.report/",
    // Proof живе на сайті ІРРП українською; іншими мовами — сторінка проєкту ПроМедіа.
    proof:lang==="uk"?"https://irrp.org.ua/proof":projectUrl+"project/servis-z-faktchekinhu-proof-na-zamovlennia-irrp",
    // Ігри Crimea Chronicle є українською й англійською.
    ccGames:"https://crimeachronicle.com/"+(lang==="uk"?"uk":"en")+"/games/"
  };
  // Проєкт підсвічує свій розділ у другому меню: Атлас — «Дані», Санта — «Ігри» тощо.
  const HUB_OF={atlas:"data",communities:"data",ratings:"data",people:"data",brands:"data",santa:"tools",tarot:"games",breaking:"games","events.promedia.report":"tools","jobs.promedia.report":"tools","opensuspilne.promedia.report":"data"};
  const hostKey=Object.keys(HOSTS).find(k=>location.hostname===HOSTS[k])||"";
  const current=HUB_OF[hostKey]||HUB_OF[location.hostname]||hostKey;
  const samePath=(targetLang)=>{
    const alt=document.querySelector('link[rel="alternate"][hreflang="'+targetLang+'"]');
    if(alt&&alt.href)return alt.href;
    if(location.hostname==="research.promedia.report"&&location.pathname.includes("/community-guide/")){
      return "https://research.promedia.report/community-guide/"+(targetLang==="uk"?"":"en/");
    }
    if(location.hostname==="research.promedia.report"&&location.pathname.includes("/membership-guide/")){
      return targetLang==="uk"?"https://research.promedia.report/membership-guide/":"https://research.promedia.report/"+targetLang+"/";
    }
    const u=new URL(location.href);
    let path=u.pathname.replace(/^\/(en|crh|de|pl|fr|ja)(?=\/|$)/,"")||"/";
    const p=targetLang==="uk"?"":"/"+targetLang;
    return u.origin+p+(path==="/" ? "/" : path)+u.search+u.hash;
  };
  const socialIcon=(name)=>({
    youtube:'<svg viewBox="0 0 24 24"><path d="M23.5 6.2a3 3 0 0 0-2.1-2.1C19.5 3.6 12 3.6 12 3.6s-7.5 0-9.4.5A3 3 0 0 0 .5 6.2 31 31 0 0 0 0 12a31 31 0 0 0 .5 5.8 3 3 0 0 0 2.1 2.1c1.9.5 9.4.5 9.4.5s7.5 0 9.4-.5a3 3 0 0 0 2.1-2.1A31 31 0 0 0 24 12a31 31 0 0 0-.5-5.8ZM9.6 15.6V8.4L15.8 12l-6.2 3.6Z"/></svg>',
    instagram:'<svg viewBox="0 0 24 24"><path d="M7 2h10a5 5 0 0 1 5 5v10a5 5 0 0 1-5 5H7a5 5 0 0 1-5-5V7a5 5 0 0 1 5-5Zm0 2a3 3 0 0 0-3 3v10a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3V7a3 3 0 0 0-3-3H7Zm10.5 1.5a1.25 1.25 0 1 1 0 2.5 1.25 1.25 0 0 1 0-2.5ZM12 7a5 5 0 1 1 0 10 5 5 0 0 1 0-10Zm0 2a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z"/></svg>',
    linkedin:'<svg viewBox="0 0 24 24"><path d="M4.98 3.5A2.5 2.5 0 1 1 5 8.5a2.5 2.5 0 0 1-.02-5ZM3 10h4v11H3V10Zm6 0h3.8v1.5h.05c.53-1 1.83-2.05 3.77-2.05C20.65 9.45 21 12.1 21 15.55V21h-4v-4.83c0-1.15-.02-2.63-1.6-2.63-1.6 0-1.85 1.25-1.85 2.55V21H9V10Z"/></svg>',
    threads:'<svg viewBox="0 0 24 24"><path d="M18.263 11.097c-.03-3.486-1.92-5.586-5.111-5.586-2.13 0-3.922.963-4.863 2.499l2.062 1.438c.535-.843 1.272-1.543 2.628-1.543 1.528 0 2.318.85 2.544 2.431a15 15 0 0 0-2.236-.173c-4.125 0-6.068 1.867-6.068 4.336s1.943 3.99 4.804 3.99c3.139 0 5.013-2.115 5.781-4.735.798.361 1.348 1.204 1.348 2.47 0 3.387-3.907 5.232-7.22 5.232-4.885 0-8.077-3.207-8.077-8.424 0-6.392 4.223-10.487 9.9-10.487 3.808 0 5.69 1.671 6.97 3.914l2.108-1.475C21.44 2.078 18.331 0 13.663 0 6.227 0 1.168 5.277 1.168 12.934c0 7 4.953 11.066 10.856 11.066 4.878 0 9.809-2.846 9.809-7.716 0-2.545-1.46-4.231-3.569-5.187m-6.33 4.855c-1.077 0-2.026-.512-2.026-1.453 0-1.483 1.822-1.934 3.606-1.934.678 0 1.34.045 1.927.173-.422 1.927-1.671 3.215-3.508 3.214Z"/></svg>',
    telegram:'<svg viewBox="0 0 24 24"><path d="M11.944 0A12 12 0 0 0 0 12a12 12 0 0 0 12 12 12 12 0 0 0 12-12A12 12 0 0 0 12 0a12 12 0 0 0-.056 0zm4.962 7.224c.1-.002.321.023.465.14a.506.506 0 0 1 .171.325c.016.093.036.306.02.472-.18 1.898-.962 6.502-1.36 8.627-.168.9-.499 1.201-.82 1.23-.696.065-1.225-.46-1.9-.902-1.056-.693-1.653-1.124-2.678-1.8-1.185-.78-.417-1.21.258-1.91.177-.184 3.247-2.977 3.307-3.23.007-.032.014-.15-.056-.212s-.174-.041-.249-.024c-.106.024-1.793 1.14-5.061 3.345-.48.33-.913.49-1.302.48-.428-.008-1.252-.241-1.865-.44-.752-.245-1.349-.374-1.297-.789.027-.216.325-.437.893-.663 3.498-1.524 5.83-2.529 6.998-3.014 3.332-1.386 4.025-1.627 4.476-1.635z"/></svg>',
    bluesky:'<svg viewBox="0 0 24 24"><path d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z"/></svg>',
    facebook:'<svg viewBox="0 0 24 24"><path d="M13.7 21v-8h2.8l.4-3.2h-3.2V7.7c0-.9.3-1.6 1.7-1.6h1.8V3.2c-.3 0-1.4-.2-2.6-.2-2.6 0-4.4 1.6-4.4 4.5v2.3H7.3V13h2.9v8h3.5Z"/></svg>'
  }[name]);
  // Соцмережі ПроМедіа (Telegram-канал і Bluesky — з 07.12.2026). Шапка на комп'ютері й низ меню-бургера (owner, 2026-11-23).
  const SOCIALS=[["facebook","Facebook","https://www.facebook.com/promediaukraine"],["instagram","Instagram","https://www.instagram.com/promediaua/"],["threads","Threads","https://www.threads.com/@promediaua"],["telegram","Telegram","https://t.me/promedia_report"],["bluesky","Bluesky","https://bsky.app/profile/promedia.report"],["linkedin","LinkedIn","https://www.linkedin.com/company/promediaukraine"],["youtube","YouTube","https://www.youtube.com/@prostirmedia"]];
  const socialLinks=(cls)=>`<div class="${cls}">${SOCIALS.map(([k,n,h])=>`<a href="${h}" target="_blank" rel="noopener" aria-label="${n}" title="${n}">${socialIcon(k)}</a>`).join("")}</div>`;
  const css=`
:root{--pm-shell-ink:#0d0c5c;--pm-shell-paper:#f7f5ef;--pm-shell-accent:#ffac33}
promedia-global-header,promedia-global-footer{display:block;font-family:Montserrat,Arial,sans-serif}
.pm-global-header{position:sticky;top:0;z-index:999;width:100%;background:rgba(255,255,255,.98);border-bottom:1px solid rgba(13,12,92,.1);box-shadow:0 4px 16px rgba(13,12,92,.06)}
.pm-global-main{display:flex;align-items:center;gap:28px;min-height:70px;padding:8px clamp(18px,4vw,64px)}
.pm-global-logo{display:block;width:112px;height:50px;flex:0 0 auto}
.pm-global-logo img{display:block;width:100%;height:100%;object-fit:contain}
.pm-global-primary{display:flex;align-items:center;gap:clamp(18px,2.4vw,36px);margin-left:auto}
.pm-global-primary a,.pm-global-secondary a{color:var(--pm-shell-ink);font-weight:700;text-decoration:none;white-space:nowrap}
.pm-global-primary a{font-size:15px}.pm-global-secondary a{font-size:12px;color:rgba(13,12,92,.72)}
.pm-global-primary a:hover,.pm-global-secondary a:hover{color:#e8901a}
.pm-global-primary a.pm-global-support{padding:7px 14px;border-radius:999px;background:var(--pm-shell-accent);color:var(--pm-shell-ink)}
.pm-global-primary a.pm-global-support:hover{background:#e8901a;color:#fff}
.pm-global-footer-nav a.pm-global-footer-support{padding:4px 12px;border-radius:999px;background:var(--pm-shell-accent);color:var(--pm-shell-ink)!important;font-weight:800}
.pm-global-lang{position:relative;flex:0 0 auto}
.pm-global-jurisdiction{margin-top:6px;font-size:.85rem;opacity:.75}
.pm-global-lang>summary{list-style:none;cursor:pointer;display:flex;align-items:center;gap:4px;padding:5px 9px;border:1px solid rgba(13,12,92,.18);border-radius:999px;color:var(--pm-shell-ink);font-size:12px;font-weight:700;line-height:1;user-select:none}
.pm-global-lang>summary::-webkit-details-marker{display:none}
.pm-global-lang>summary:hover,.pm-global-lang[open]>summary{border-color:var(--pm-shell-ink)}
.pm-global-lang>summary svg{width:15px;height:15px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.pm-global-lang>summary .pm-global-lang-chev{width:11px;height:11px;transition:transform .15s}
.pm-global-lang[open]>summary .pm-global-lang-chev{transform:rotate(180deg)}
.pm-global-lang-list{position:absolute;right:0;top:calc(100% + 8px);z-index:1000;min-width:196px;padding:4px 0;border:1px solid rgba(13,12,92,.12);border-radius:12px;background:#fff;box-shadow:0 14px 30px rgba(13,12,92,.16)}
.pm-global-lang-list a{display:flex;align-items:center;gap:10px;padding:9px 14px;color:var(--pm-shell-ink);font-size:14px;font-weight:600;text-decoration:none;white-space:nowrap}
.pm-global-lang-list a:hover{background:#fff8ec}
.pm-global-lang-list a span{width:24px;font-size:11px;font-weight:700;color:rgba(13,12,92,.7)}
.pm-global-lang-list a[aria-current="true"]{font-weight:800}
.pm-global-lang-list a[aria-current="true"]::after{content:"✓";margin-left:auto;color:#e8901a;font-weight:800}
.pm-global-tools{display:flex;align-items:center;gap:2px;flex:0 0 auto;margin-right:-16px}
.pm-global-tool{display:grid;place-items:center;width:38px;height:38px;padding:0;border:0;border-radius:50%;background:none;color:var(--pm-shell-ink);cursor:pointer}
.pm-global-tool:hover,.pm-global-tool[aria-expanded="true"]{background:#fff1da}
.pm-global-tool svg{width:20px;height:20px;fill:none;stroke:currentColor;stroke-width:1.9;stroke-linecap:round;stroke-linejoin:round}
.pm-global-theme .pm-icon-sun,html[data-theme="dark"] .pm-global-theme .pm-icon-moon{display:none}
html[data-theme="dark"] .pm-global-theme .pm-icon-sun{display:block}
.pm-global-search{display:flex;gap:10px;padding:12px clamp(18px,4vw,64px);border-top:1px solid rgba(13,12,92,.08);background:#fff}
.pm-global-search[hidden]{display:none}
.pm-global-search input{flex:1;min-width:0;height:44px;padding:0 18px;border:1.5px solid #8a8aa3;border-radius:999px;background:#fff;color:#15142f;font:500 16px/1.2 Montserrat,Arial,sans-serif;box-sizing:border-box}
.pm-global-search button{height:44px;padding:0 22px;border:0;border-radius:999px;background:var(--pm-shell-ink);color:#fff;font:700 14px/1 Montserrat,Arial,sans-serif;cursor:pointer}
.pm-global-head-socials{display:flex;gap:2px;align-items:center;padding-left:14px;border-left:1px solid rgba(13,12,92,.12)}
.pm-global-head-socials a{display:grid;place-items:center;width:28px;height:28px;color:rgba(13,12,92,.6)}
.pm-global-head-socials a:hover{color:#e8901a}.pm-global-head-socials svg{width:16px;height:16px;fill:currentColor}
.pm-global-mobile-socials{display:flex;gap:6px;padding:10px 14px;border-top:1px solid rgba(13,12,92,.08);background:#fff}
.pm-global-mobile-panel .pm-global-mobile-socials a{display:grid;place-items:center;width:36px;height:36px;padding:0;color:var(--pm-shell-ink)}
.pm-global-mobile-socials svg{width:19px;height:19px;fill:currentColor}
.pm-brief-bar{display:flex;align-items:center;gap:12px;min-height:38px;padding:5px clamp(18px,4vw,64px);background:var(--pm-shell-ink);color:#fff;font:500 13px/1.3 Montserrat,Arial,sans-serif;box-sizing:border-box}
/* Icon sits right next to «BRIEF», like part of the logo (owner, 15.12.2026). */
.pm-brief-bar__play{flex:0 0 auto;display:grid;place-items:center;width:20px;height:28px;margin-right:-7px;padding:0;border:0;border-radius:3px;background:none;color:var(--pm-shell-accent);cursor:pointer}
.pm-brief-bar__play svg{width:15px;height:15px;fill:currentColor;display:block}
.pm-brief-bar__play[hidden]{display:none}.pm-brief-bar__play:focus-visible{outline:2px solid #fff;outline-offset:2px}
.pm-brief-bar__name{font-weight:800;letter-spacing:.06em}
.pm-brief-bar__text{color:#d9d8f2}
.pm-brief-bar__meta{color:#b9b8dd;font-variant-numeric:tabular-nums;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}
.pm-brief-bar a{margin-left:auto;color:var(--pm-shell-accent);text-decoration:none;font-weight:700;white-space:nowrap}
.pm-brief-bar a:hover{text-decoration:underline}
.pm-brief-bar__short{display:none}
@media(max-width:640px){.pm-brief-bar{gap:10px;padding:5px 18px}.pm-brief-bar__text,.pm-brief-bar__long{display:none}.pm-brief-bar__short{display:inline}}
.pm-global-secondary{display:flex;justify-content:flex-end;gap:clamp(18px,2.2vw,34px);padding:8px clamp(18px,4vw,64px) 10px;background:var(--pm-shell-paper);border-top:1px solid rgba(13,12,92,.08);overflow-x:auto;scrollbar-width:none}
.pm-global-secondary::-webkit-scrollbar{display:none}.pm-global-secondary a.active{color:#9a5b00;text-decoration:underline;text-decoration-thickness:2px;text-underline-offset:4px}
.pm-global-burger{display:none;margin-left:auto;position:relative}.pm-global-burger summary{list-style:none;cursor:pointer;width:42px;height:42px;display:grid;place-items:center;gap:5px}.pm-global-burger summary::-webkit-details-marker{display:none}
.pm-global-burger summary span,.pm-global-burger summary:before,.pm-global-burger summary:after{content:"";display:block;width:23px;height:2px;background:var(--pm-shell-ink)}
.pm-global-mobile-panel{position:absolute;right:0;top:48px;min-width:280px;overflow:hidden;border:1px solid rgba(13,12,92,.12);border-radius:14px;background:#fff;box-shadow:0 14px 30px rgba(13,12,92,.16)}
.pm-global-mobile-main,.pm-global-mobile-sub{display:flex;flex-direction:column}.pm-global-mobile-main{background:#fff}.pm-global-mobile-sub{background:var(--pm-shell-paper);border-top:1px solid rgba(13,12,92,.08)}
.pm-global-mobile-panel a{display:block;padding:12px 14px;color:var(--pm-shell-ink);font-size:13px;font-weight:700;text-decoration:none}
.pm-global-mobile-panel a:hover{background:#fff8ec}.pm-global-mobile-sub a:hover{background:#efeade}
.pm-global-footer{background:#08083a;color:#e9edf2;padding:64px 0 42px}
.pm-global-footer-inner{width:min(1120px,calc(100% - 40px));margin:0 auto}
.pm-global-footer-top{display:grid;grid-template-columns:1fr 1fr 1fr;gap:34px;align-items:start}
.pm-global-footer-logo img{width:150px;height:auto;filter:none}
.pm-global-footer-contact{margin:0;padding:0;list-style:none}.pm-global-footer-contact li{margin:0 0 10px}
.pm-global-footer a{color:#fff;text-decoration:none}.pm-global-footer a:hover{color:var(--pm-shell-accent)}
.pm-global-footer-nav{display:flex;flex-direction:column;gap:9px}
.pm-global-sitemap{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:22px 28px;margin-top:34px;padding-top:28px;border-top:1px solid rgba(255,255,255,.18)}.pm-global-sitemap ul{list-style:none;margin:8px 0 0;padding:0}.pm-global-sitemap li{margin:6px 0}.pm-global-sitemap a{color:inherit;text-decoration:none;font-size:.9rem;opacity:.85}.pm-global-sitemap a:hover{opacity:1;text-decoration:underline}.pm-global-sitemap a.pm-global-sitemap-head{font-weight:800;font-size:.95rem;opacity:1;letter-spacing:.02em}@media(max-width:980px){.pm-global-sitemap{grid-template-columns:1fr 1fr}}
.pm-global-partners{margin-top:34px;padding-top:26px;border-top:1px solid rgba(255,255,255,.18)}
.pm-global-partners h3{margin:0 0 14px;color:#9da6c7;font-size:12px;font-weight:800;letter-spacing:.14em;text-transform:uppercase}
.pm-global-partners-grid{display:flex;flex-wrap:wrap;gap:10px}
.pm-global-partner{display:flex;align-items:center;justify-content:center;width:132px;height:64px;padding:8px 12px;box-sizing:border-box;border-radius:6px;background:#fff;overflow:hidden}
.pm-global-partner img{display:block;max-width:100%;max-height:46px;object-fit:contain}
.pm-global-footer a.pm-global-partner-text{color:#2e3038!important;font-size:13px;font-weight:700;line-height:1.15;text-align:center}
.pm-global-footer a.pm-global-partner:hover{opacity:.88;color:#2e3038!important}
.pm-global-socials{display:flex;flex-wrap:wrap;gap:12px;margin-top:14px}.pm-global-socials a{display:flex;align-items:center;justify-content:center;width:38px;height:38px;border:1px solid rgba(255,255,255,.3);border-radius:50%}
.pm-global-socials svg{width:20px;height:20px;fill:currentColor}
.pm-global-org{margin:34px auto 0;max-width:900px}.pm-global-org h3{text-align:center;font-size:1rem;margin:0 0 14px}
.pm-global-org>summary{list-style:none;cursor:pointer}.pm-global-org>summary::-webkit-details-marker{display:none}
@media(min-width:641px){.pm-global-org>summary{pointer-events:none}}
@media(max-width:640px){.pm-global-org{margin-top:22px;border-top:1px solid rgba(255,255,255,.18);border-bottom:1px solid rgba(255,255,255,.18)}.pm-global-org>summary h3{display:flex;justify-content:space-between;align-items:center;text-align:left;margin:0;padding:14px 0}.pm-global-org>summary h3::after{content:"+";font-size:20px;font-weight:400;line-height:1}.pm-global-org[open]>summary h3::after{content:"−"}.pm-global-org[open] table{margin-bottom:10px}}
.pm-global-org table{width:100%;border-collapse:collapse}.pm-global-org td{padding:9px 10px;border-bottom:1px solid rgba(255,255,255,.18);vertical-align:top}.pm-global-org td:first-child{font-weight:700;color:#fff;width:36%}
.pm-global-bottom{display:flex;justify-content:space-between;gap:22px;margin-top:34px;padding-top:28px;border-top:1px solid rgba(255,255,255,.18);font-size:.9rem}.pm-global-powered{display:flex;align-items:center;gap:10px;margin-top:8px}.pm-global-powered img{width:88px;filter:brightness(0) invert(1);opacity:.9}.pm-global-analytics-toggle{font:inherit;color:inherit;background:none;border:0;padding:0;text-decoration:underline;cursor:pointer}
@media(max-width:980px){.pm-global-primary,.pm-global-secondary,.pm-global-head-socials{display:none}.pm-global-burger{display:block;margin-left:2px}.pm-global-tools{margin-left:auto;margin-right:0}.pm-global-main{gap:8px}.pm-global-main{min-height:62px;padding:6px 18px}.pm-global-logo{width:100px;height:44px}.pm-global-footer-top{grid-template-columns:1fr 1fr}.pm-global-footer-nav{grid-column:1/-1;flex-direction:row;flex-wrap:wrap}}
@media(max-width:640px){.pm-global-partner{width:calc(33.333% - 7px);height:52px;padding:6px 8px}.pm-global-partner img{max-height:38px}.pm-global-footer a.pm-global-partner-text{font-size:11px}.pm-global-partners{margin-top:26px;padding-top:20px}.pm-global-org h3{font-size:15px}.pm-global-org td{font-size:13px}.pm-global-org td:first-child{padding-bottom:0!important;opacity:.7}.pm-global-org tr{padding:6px 0!important}.pm-global-footer{padding:42px 0 36px}.pm-global-footer-top{grid-template-columns:1fr}.pm-global-footer-nav{grid-column:auto}.pm-global-bottom{flex-direction:column}.pm-global-org td{display:block;width:100%!important;padding:6px 0;border:0}.pm-global-org tr{display:block;padding:8px 0;border-bottom:1px solid rgba(255,255,255,.18)}}
/* Доступність (28.12.2026): видимий фокус клавіатури на всіх сайтах мережі; мишею рамка не з'являється. */
a:focus-visible,button:focus-visible,summary:focus-visible,[tabindex]:focus-visible{outline:3px solid #0d0c5c;outline-offset:2px;border-radius:3px}
.pm-global-footer a:focus-visible,.pm-global-footer button:focus-visible,.pm-global-footer summary:focus-visible,.pm-brief-bar a:focus-visible{outline-color:#ffac33}
main:focus{outline:none}
.pm-global-secondary a:focus-visible{outline-offset:1px}
.pm-skip-link{position:absolute;left:12px;top:-80px;z-index:1001;padding:12px 18px;border-radius:0 0 10px 10px;background:var(--pm-shell-ink);color:#fff;font-size:15px;font-weight:700;text-decoration:none}
.pm-skip-link:focus{top:0;color:#fff}
.pm-skip-link:focus-visible{outline-color:#ffac33;outline-offset:-5px}
@media(max-width:360px){.pm-global-main{gap:2px;padding-left:12px;padding-right:12px}}
@media(max-width:340px){.pm-global-main{gap:0;padding-left:10px;padding-right:10px}.pm-global-logo{width:88px}.pm-global-tool{width:34px}}
`;
  if(!document.getElementById("pm-global-shell-style")){
    const s=document.createElement("style");s.id="pm-global-shell-style";s.textContent=css;document.head.appendChild(s);
  }
  class PMHeader extends HTMLElement{
    connectedCallback(){
      // Друге меню (план навігації, власник, 07 і 13.12.2026): окремі проєкти зібрано у вітрини «Дані», «Інструменти», «Ігри».
      // BRIEF — лише в українській версії (назва не перекладається). Crimea Chronicle лишається окремим пунктом (рішення 03.12.2026).
      const sec=[
        ["news",t.news,links.news],["data",t.data,links.data],["tools",t.tools,links.tools],["games",t.games,links.games],["research",t.research,links.research],["brief","BRIEF",links.brief],["crimea","Crimea Chronicle",links.crimea]
      ].filter(([key]) => key !== "brief" || lang === "uk");
      const mobileMain=[[t.projects,projectUrl],[t.about,aboutUrl],[t.contacts,mainHome+"#contacts"],[t.supportShort,mainBase+(lang==="uk"?"/spilnota/":"/en/community/")]];
      // Німецька: розділи без німецької версії лишаються в меню й відкриваються англійською.
      // Видимої позначки «EN» немає — власникові вона не сподобалась (26.11.2026); лише hreflang і підказка.
      const isExt=(url)=>{try{const h=new URL(url).hostname;if(h==="crimeachronicle.com")return lang!=="de"&&lang!=="uk"&&lang!=="en";return !!LANG_HOSTS[lang]&&!LANG_HOSTS[lang].includes(h)}catch(e){return false}};
      const extAttrs=(url)=>isExt(url)?' hreflang="en" title="English"':"";
      const mobileSub=sec.map(x=>[x[1],x[2]]);
      // Польська — лише там, де сторінка справді перекладена: якщо сторінка має hreflang, потрібен hreflang="pl".
      const hasAlternates=!!document.querySelector('link[rel="alternate"][hreflang]');
      const plHere=PL_HOSTS.includes(location.hostname)&&(!hasAlternates||!!document.querySelector('link[rel="alternate"][hreflang="pl"]'));
      const frHere=FR_HOSTS.includes(location.hostname)&&(!hasAlternates||!!document.querySelector('link[rel="alternate"][hreflang="fr"]'));
      const jaHere=JA_HOSTS.includes(location.hostname)&&(!hasAlternates||!!document.querySelector('link[rel="alternate"][hreflang="ja"]'));
      const available=(this.getAttribute("data-langs")||"uk,en,crh"+(DE_HOSTS.includes(location.hostname)?",de":"")+(plHere?",pl":"")+(frHere?",fr":"")+(jaHere?",ja":"")).split(",").map(x=>x.trim()).filter(Boolean);
      const langs=LANG_NAMES.filter(([code])=>available.includes(code));
      const curLang=LANG_NAMES.find(([code])=>code===lang)||LANG_NAMES[0];
      const langMenu=langs.length>1?`<details class="pm-global-lang"><summary aria-label="${curLang[1]} — ${t.language}: ${curLang[2]}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.5 2.7 3.8 5.7 3.8 9s-1.3 6.3-3.8 9c-2.5-2.7-3.8-5.7-3.8-9S9.5 5.7 12 3Z"/></svg>${curLang[1]}<svg class="pm-global-lang-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></summary><div class="pm-global-lang-list">${langs.map(([code,short,name])=>`<a href="${samePath(code)}" hreflang="${code}" lang="${code}"${code===lang?' aria-current="true"':""}><span>${short}</span>${name}</a>`).join("")}</div></details>`:"";
      this.innerHTML=`<header class="pm-global-header"><a class="pm-skip-link" href="#main">${A11Y.skip}</a><div class="pm-global-main">
        <a class="pm-global-logo" href="${mainHome}" aria-label="ProMedia"><img src="https://news.promedia.report/img/promedia-wordmark.svg" alt="ProMedia"></a>
        <nav class="pm-global-primary" aria-label="${A11Y.main}"><a href="${projectUrl}">${t.projects}</a><a href="${aboutUrl}">${t.about}</a><a href="${mainHome}#contacts">${t.contacts}</a><a class="pm-global-support" href="${mainBase}${lang==="uk"?"/spilnota/":"/en/community/"}">${t.supportShort}</a></nav>
        <div class="pm-global-tools"><button type="button" class="pm-global-tool pm-global-search-open" aria-expanded="false" aria-controls="pm-global-search" aria-label="${TOOLS.search}" title="${TOOLS.search}"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg></button><button type="button" class="pm-global-tool pm-global-theme" aria-pressed="${document.documentElement.getAttribute?.("data-theme")==="dark"}" aria-label="${TOOLS.dark}" title="${TOOLS.dark}"><svg class="pm-icon-moon" viewBox="0 0 24 24" aria-hidden="true"><path d="M20 14.2A8.3 8.3 0 0 1 9.8 4a8.3 8.3 0 1 0 10.2 10.2Z"/></svg><svg class="pm-icon-sun" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2.2M12 19.3v2.2M2.5 12h2.2M19.3 12h2.2M5.3 5.3l1.5 1.5M17.2 17.2l1.5 1.5M5.3 18.7l1.5-1.5M17.2 6.8l1.5-1.5"/></svg></button></div>
        ${langMenu}
        ${socialLinks("pm-global-head-socials")}
        <details class="pm-global-burger"><summary aria-label="${A11Y.menu}"><span></span></summary><div class="pm-global-mobile-panel"><div class="pm-global-mobile-main">${mobileMain.map(x=>`<a href="${x[1]}">${x[0]}</a>`).join("")}</div><div class="pm-global-mobile-sub">${mobileSub.map(x=>`<a href="${x[1]}">${x[0]}</a>`).join("")}</div>${socialLinks("pm-global-mobile-socials")}</div></details>
      </div><nav class="pm-global-secondary" aria-label="${A11Y.sections}">${sec.map(x=>`<a class="${current===x[0]?"active":""}" href="${x[2]}"${current===x[0]?' aria-current="true"':""}${extAttrs(x[2])}>${x[1]}</a>`).join("")}</nav><form class="pm-global-search" id="pm-global-search" role="search" method="get" action="https://news.promedia.report${prefixFor("news.promedia.report")}/search/" hidden><input type="search" name="q" required maxlength="120" autocomplete="off" placeholder="${TOOLS.ph}" aria-label="${TOOLS.search}"><button type="submit">${TOOLS.go}</button></form></header>`;
      headerTools(this);
      // Фокус переходить на зміст сторінки: наступний Tab — уже в тексті, а не знову в меню.
      const skip=typeof this.querySelector==="function"&&this.querySelector(".pm-skip-link");
      const findMain=()=>document.querySelector("main,[role=main]");
      const linkMain=()=>{const m=findMain();if(!m)return;if(!m.id&&!document.getElementById("main"))m.id="main";if(m.id)skip.setAttribute("href","#"+m.id)};
      if(skip){if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",linkMain);else linkMain()}
      if(skip) skip.addEventListener("click",(e)=>{
        const main=findMain();
        if(!main) return;
        e.preventDefault();
        if(!main.hasAttribute("tabindex")) main.setAttribute("tabindex","-1");
        main.focus({preventScroll:true});
        const head=this.querySelector(".pm-global-header");
        window.scrollTo(0,Math.max(0,main.getBoundingClientRect().top+window.scrollY-head.offsetHeight-8));
      });
      // Narrow BRIEF bar under the header on every ProMedia site (owner, 2026-11-17).
      // Ukrainian only (BRIEF is Ukrainian); not on BRIEF itself, which has its own player.
      if(lang==="uk"&&location.hostname!=="brief.promedia.report"&&typeof this.after==="function"&&!document.querySelector(".pm-brief-bar")){
        const bar=document.createElement("aside");
        bar.className="pm-brief-bar";bar.setAttribute("aria-label","BRIEF — аудіовипуск новин");
        bar.innerHTML=`<button type="button" class="pm-brief-bar__play" aria-label="Слухати BRIEF" hidden>${BRIEF_ICON.play}</button><span class="pm-brief-bar__name">BRIEF</span><span class="pm-brief-bar__text">Головні новини — послухати за 5 хвилин</span><span class="pm-brief-bar__meta"></span><a href="https://brief.promedia.report/"><span class="pm-brief-bar__long">Текст і джерела</span><span class="pm-brief-bar__short">Джерела</span> →</a>`;
        this.after(bar);
        briefBar(bar);
      }
    }
  }
  // Темну тему обслуговує окремий файл; читачеві зі світлою темою він не вантажиться.
  let themeLoad=null;
  const loadTheme=()=>window.PMTheme?Promise.resolve():themeLoad||(themeLoad=new Promise((res,rej)=>{const s=document.createElement("script");s.src="https://news.promedia.report/js/promedia-theme.js";s.onload=()=>res();s.onerror=()=>{themeLoad=null;rej()};document.head.appendChild(s)}));
  function headerTools(header){
    if(typeof header.querySelector!=="function")return;
    const open=header.querySelector(".pm-global-search-open"),form=header.querySelector(".pm-global-search"),theme=header.querySelector(".pm-global-theme");
    if(!open||!form||!theme)return;
    const show=(on)=>{form.hidden=!on;open.setAttribute("aria-expanded",String(on));if(on)form.querySelector("input").focus()};
    open.addEventListener("click",()=>show(form.hidden));
    form.addEventListener("keydown",e=>{if(e.key==="Escape"){show(false);open.focus()}});
    theme.addEventListener("click",()=>{loadTheme().then(()=>window.PMTheme.set(!window.PMTheme.isDark())).catch(()=>{})});
    document.addEventListener("pm-theme",e=>theme.setAttribute("aria-pressed",String(e.detail==="dark")));
    // Розділ без рядка теми в <head> (окремі репозиторії): вмикаємо темну тут.
    if(/(?:^|;\s*)pm_theme=dark(?:;|$)/.test(document.cookie||""))loadTheme().catch(()=>{});
  }
  // Plain orange triangle / pause bars, no circle (owner, 15.12.2026: «акуратніше»).
  const BRIEF_ICON={
    play:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5v13l11-6.5z"/></svg>',
    pause:'<svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 1.5h3.5v13H3zM9.5 1.5H13v13H9.5z"/></svg>'
  };
  // The latest BRIEF edition plays right on the page; without it the bar stays a plain link.
  function briefBar(bar){
    const BRIEF="https://brief.promedia.report/";
    const btn=bar.querySelector(".pm-brief-bar__play"),meta=bar.querySelector(".pm-brief-bar__meta");
    const fmt=s=>{s=Math.max(0,Math.round(s||0));return Math.floor(s/60)+":"+String(s%60).padStart(2,"0")};
    // A fresh address every minute: no CDN, proxy or archive copy can hand back an old edition
    // (owner, 2026-11-25: the bar showed the 22.10 demo instead of the 25.11 edition).
    const bust="?t="+Math.floor(Date.now()/60000);
    fetch(BRIEF+"demo/index.json"+bust,{cache:"no-store"}).then(r=>r.json())
      .then(idx=>fetch(BRIEF+idx.demos[0].file+bust,{cache:"no-store"})).then(r=>r.json())
      .then(d=>{
        if(!d||!d.audio) return;
        // An edition older than two days is not "today's news": the bar stays a plain link.
        const age=(Date.now()-Date.parse(String(d.date||"")+"T00:00:00Z"))/864e5;
        if(!(age<3)) return;
        const p=String(d.date||"").split("-"),day=p.length===3?p[2]+"."+p[1]:"";
        const label=document.createElement("span");label.className="pm-brief-bar__long";label.textContent="Випуск за ";
        const rest=document.createTextNode("");meta.append(label,rest);
        const audio=new Audio(BRIEF+d.audio);audio.preload="none";
        const show=()=>{rest.nodeValue=day+" · "+(audio.currentTime>0?fmt(audio.currentTime)+" / ":"")+fmt(audio.duration||d.duration_sec)};
        const state=()=>{const on=!audio.paused;btn.innerHTML=on?BRIEF_ICON.pause:BRIEF_ICON.play;btn.setAttribute("aria-label",on?"Пауза":"Слухати BRIEF");bar.classList.toggle("is-playing",on);show()};
        // Listening statistics (owner, 2026-11-17): started, half, to the end — once per page view,
        // in the network's Google Analytics; nothing is sent after "Вимкнути аналітику".
        const sent={};
        const track=(name,percent)=>{
          if(sent[name])return;sent[name]=1;
          if(/(?:^|;\s*)pm_analytics=denied/.test(document.cookie||""))return;
          const params={brief_edition:String(d.date||""),brief_place:"network_bar",brief_site:location.hostname,percent};
          if(window.ProMediaAnalytics&&typeof window.ProMediaAnalytics.track==="function")window.ProMediaAnalytics.track(name,params);
          else if(typeof window.gtag==="function")window.gtag("event",name,params);
        };
        const listen=()=>{const t=audio.duration||d.duration_sec;if(!sent.brief_play||!t)return;const f=audio.currentTime/t;if(f>=.5)track("brief_progress",50);if(f>=.95)track("brief_complete",100)};
        // Keeps playing across pages (owner, 2026-11-18): the bar remembers the edition, the second and
        // whether it was playing in a cookie for all *.promedia.report sites and picks up on the next page.
        // If the browser blocks sound without a tap (iPhone), the bar waits at the same second.
        const resumed=resumeState(d.date);
        if(resumed){audio.preload="auto";audio.currentTime=resumed.t;sent.brief_play=1} // the start was already counted
        let saved=0,leaving=false; // the browser pauses the sound while leaving — that pause is not the listener's
        const save=force=>{const now=Date.now();if(leaving||(!force&&now-saved<2000))return;saved=now;
          if(audio.ended||!audio.currentTime){saveState("");return}
          saveState([d.date,Math.floor(audio.currentTime),audio.paused?0:1,now].join("|"))};
        audio.addEventListener("play",()=>track("brief_play",0));
        audio.addEventListener("timeupdate",listen);
        ["play","pause","timeupdate"].forEach(e=>audio.addEventListener(e,state));
        audio.addEventListener("timeupdate",()=>save(false));
        audio.addEventListener("pause",()=>save(true));
        addEventListener("pagehide",()=>{save(true);leaving=true});
        addEventListener("pageshow",e=>{if(e.persisted)leaving=false});
        audio.addEventListener("ended",()=>{if(sent.brief_play)track("brief_complete",100);audio.currentTime=0;saveState("");state()});
        btn.addEventListener("click",()=>audio.paused?audio.play():audio.pause());
        show();btn.hidden=false;
        if(resumed){
          audio.addEventListener("loadedmetadata",()=>{if(audio.currentTime<resumed.t-1)audio.currentTime=resumed.t},{once:true});
          if(resumed.playing){const p=audio.play();if(p&&p.catch)p.catch(()=>state())}
        }
      }).catch(()=>{});
  }
  // Where the BRIEF bar stopped: "date|second|playing|time" in a cookie shared by *.promedia.report.
  const BRIEF_STATE="pm_brief_bar";
  function saveState(value){
    const domain=/(^|\.)promedia\.report$/.test(location.hostname)?";domain=.promedia.report":"";
    document.cookie=BRIEF_STATE+"="+encodeURIComponent(value)+";path=/;SameSite=Lax"+(location.protocol==="https:"?";Secure":"")+domain+";max-age="+(value?6*3600:0);
  }
  function resumeState(date){
    const m=(document.cookie||"").match(/(?:^|;\s*)pm_brief_bar=([^;]*)/);
    if(!m)return null;
    const [d,t,playing,at]=decodeURIComponent(m[1]).split("|");
    if(d!==String(date)||!(+t>0))return null; // a new edition starts from the beginning
    // Keep playing only right after a page change; after a long break just wait at the same second.
    return {t:+t,playing:playing==="1"&&Date.now()-(+at)<2*60*1000};
  }
  // Партнери й донори — показуються в спільному підвалі всіх сайтів мережі.
  const PARTNERS=[
    {name:"Institute for War & Peace Reporting",href:"https://iwpr.net/",img:"iwpr.png"},
    {name:"Regional Press Development Institute",href:"https://irrp.org.ua/about-rpdi-eng/",img:"rpdi.png"},
    {name:"Recovery Window",href:"https://recovery.win/"},
    {name:"National Union of Journalists of Ukraine",href:"https://nsju.org/",img:"nuju.png"},
    {name:"Lviv Media Forum",href:"https://lvivmediaforum.com/",img:"lmf.png"},
    {name:"Georgiy Gongadze Prize",href:"https://gongadzeprize.com.ua/",img:"gongadze.png"},
    {name:"Press Emblem Campaign",href:"https://www.pressemblem.ch/",img:"pec.png?v=2"},
    {name:"VUZOL",href:"https://vuzol.org.ua/",img:"vuzol.png"},
    // ElevenLabs Impact Program (21.12.2026): логотип і посилання — умова програми
    {name:"ElevenLabs Impact Program",href:"https://elevenlabs.io/impact-program",img:"elevenlabs.svg"}
  ];
  // Футер — повна карта сайту з усіма проєктами (план навігації, власник, 07.12.2026).
  // Мовні правила ті самі, що й у меню: Санта й BRIEF — лише українською.
  function siteMap(){
    const col=(title,href,items)=>`<div class="pm-global-sitemap-col"><a class="pm-global-sitemap-head" href="${href}">${title}</a><ul>${items.filter(Boolean).map(([n,u])=>`<li><a href="${u}">${n}</a></li>`).join("")}</ul></div>`;
    const uk=lang==="uk";
    return `<nav class="pm-global-sitemap" aria-label="${t.sitemap}">`+
      col(t.news,links.news,[[t.research,links.research],uk&&["BRIEF",links.brief],["Crimea Chronicle",links.crimea],[t.projects,projectUrl]])+
      col(t.data,links.data,[[t.atlas,links.atlas],[t.communities,links.communities],[t.ratings,links.ratings],[t.people,links.people],[t.brands,links.brands],uk&&["Прозоре Суспільне","https://opensuspilne.promedia.report/"]])+
      col(t.tools,links.tools,[["Proof",links.proof],uk&&["Таємний Санта",links.santa]])+ // Події й Вакансії — після запуску (власник, 14.12.2026)
      col(t.games,links.games,[[uk?"Вероніка Феншуй":t.tarot,links.tarot],uk&&["Breaking News",links.breaking],[t.ccGames,links.ccGames]])+
      `</nav>`;
  }
  class PMFooter extends HTMLElement{
    connectedCallback(){
      // На телефоні дані про організацію згорнуті, на більших екранах — відкриті.
      const orgOpen=!(window.matchMedia&&window.matchMedia("(max-width:640px)").matches);
      this.innerHTML=`<footer class="pm-global-footer"><div class="pm-global-footer-inner">
      <div class="pm-global-footer-top">
        <div class="pm-global-footer-logo"><a href="${mainHome}"><img src="https://news.promedia.report/img/promedia-logo-footer.svg" alt="ProMedia"></a></div>
        <div id="contacts"><ul class="pm-global-footer-contact"><li><a href="tel:+380506959537">+38 (050) 695 95 37</a></li><li><a href="mailto:info@promedia.report">info@promedia.report</a></li></ul><div class="pm-global-socials">
          <a href="https://www.youtube.com/@prostirmedia" target="_blank" rel="noopener" aria-label="YouTube">${socialIcon("youtube")}</a>
          <a href="https://www.instagram.com/promediaua/" target="_blank" rel="noopener" aria-label="Instagram">${socialIcon("instagram")}</a>
          <a href="https://www.threads.com/@promediaua" target="_blank" rel="noopener" aria-label="Threads">${socialIcon("threads")}</a>
          <a href="https://t.me/promedia_report" target="_blank" rel="noopener" aria-label="Telegram">${socialIcon("telegram")}</a>
          <a href="https://bsky.app/profile/promedia.report" target="_blank" rel="noopener" aria-label="Bluesky">${socialIcon("bluesky")}</a>
          <a href="https://www.linkedin.com/company/promediaukraine" target="_blank" rel="noopener" aria-label="LinkedIn">${socialIcon("linkedin")}</a>
          <a href="https://www.facebook.com/promediaukraine" target="_blank" rel="noopener" aria-label="Facebook">${socialIcon("facebook")}</a>
        </div></div>
        <nav class="pm-global-footer-nav" aria-label="${A11Y.footer}"><a href="${projectUrl}">${t.projects}</a><a href="${aboutUrl}">${t.about}</a><a href="${mainBase+(lang==="uk"?"/editorial-standards/":"/en/editorial-standards/")}">${t.standards}</a><a href="${mainHome}#contacts">${t.contacts}</a><a class="pm-global-footer-support" href="${mainBase}${lang==="uk"?"/spilnota/":"/en/community/"}">${t.support}</a><a href="${mainBase}${legalPrefix}/donation-offer/">${t.donationOffer}</a></nav>
      </div>
      ${siteMap()}
      <div class="pm-global-partners"><h3>${t.partners}</h3><div class="pm-global-partners-grid">${PARTNERS.map(p=>`<a class="pm-global-partner${p.img?"":" pm-global-partner-text"}" href="${p.href}" target="_blank" rel="noopener">${p.img?`<img loading="lazy" decoding="async" src="https://promedia.report/assets/partners/${p.img}" alt="${p.name}">`:p.name}</a>`).join("")}</div></div>
      <details class="pm-global-org"${orgOpen?" open":""}><summary><h3>${t.details}</h3></summary><table>
        <tr><td>${t.official}</td><td>${t.officialValue}</td></tr>
        <tr><td>${t.reg}</td><td>45995408</td></tr>
        <tr><td>${t.address}</td><td>${t.addressValue}</td></tr>
        <tr><td>${t.chair}</td><td>${t.chairValue}</td></tr>
        <tr><td>E-mail</td><td><a href="mailto:info@promedia.report">info@promedia.report</a></td></tr>
      </table></details>
      <div class="pm-global-bottom"><div>© 2025–2026 ProMedia. ${t.rights}<div class="pm-global-jurisdiction">${t.jurisdiction}</div><div class="pm-global-powered">Created by <a href="https://fabrikastyle.com" target="_blank" rel="noopener"><img src="https://fabrikastyle.com/logo-fa.svg" alt="Fabrika Style"></a></div></div><div><a href="${mainBase+(lang==="uk"?"/privacy-policy/":legalPrefix+"/privacy-policy/")}">${t.privacy}</a> · <button type="button" class="pm-global-analytics-toggle" data-pm-analytics-toggle data-label-on="${t.analyticsOn}" data-label-off="${t.analyticsOff}" aria-pressed="${analyticsOn}">${analyticsOn?t.analyticsOn:t.analyticsOff}</button></div></div>
      </div></footer>`;
    }
  }
  // Списки мов і меню закриваються кліком поза ними або клавішею Esc.
  if(typeof document.addEventListener==="function"){
    document.addEventListener("click",e=>{document.querySelectorAll(".pm-global-lang[open],.pm-global-burger[open]").forEach(d=>{if(!d.contains(e.target))d.removeAttribute("open")})});
    document.addEventListener("keydown",e=>{if(e.key==="Escape")document.querySelectorAll(".pm-global-lang[open]").forEach(d=>d.removeAttribute("open"))});
    // Кнопки «Підтримати» відкривають вікно пожертви просто на сторінці (public/js/promedia-donate.js).
    // Якщо скрипт не завантажився — посилання працює як звичайне.
    // «Спільнота» в шапці й футері веде на сторінку спільноти (31.12.2026); вікно пожертви — лише з кнопок пожертви.
    const DONATE_SEL='a.pm-donate-btn:not([data-community]),[data-pm-donate],a[href^="https://secure.wayforpay.com/donate/promedia"]';
    let donateLoad=null;
    const loadDonate=()=>donateLoad||(donateLoad=new Promise((res,rej)=>{if(window.PMDonate)return res();const s=document.createElement("script");s.src="https://news.promedia.report/js/promedia-donate.js?v=20261230y2";s.onload=()=>window.PMDonate?res():rej();s.onerror=()=>{donateLoad=null;rej()};document.head.appendChild(s)}));
    document.addEventListener("click",e=>{
      if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      const a=e.target.closest&&e.target.closest(DONATE_SEL);if(!a)return;
      e.preventDefault();
      const placement=a.getAttribute("data-donate")||a.getAttribute("data-pm-donate")||(a.classList.contains("pm-global-support")?"header":a.classList.contains("pm-global-footer-support")?"footer":"site");
      const href=a.getAttribute("href");
      loadDonate().then(()=>window.PMDonate.open({placement})).catch(()=>{if(href)location.href=href});
    });
    // Посилання з листів: …/support/#donate-monthly відкриває вікно одразу на «Щомісяця».
    const openFromHash=()=>{const h=location.hash;const per={"#donate":"once","#donate-monthly":"monthly","#donate-yearly":"yearly"}[h];if(per)loadDonate().then(()=>window.PMDonate.open({placement:"email",period:per})).catch(()=>{})};
    if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",openFromHash);else openFromHash();
    window.addEventListener("hashchange",openFromHash);
  }
  if(!customElements.get("promedia-global-header")) customElements.define("promedia-global-header",PMHeader);
  if(!customElements.get("promedia-global-footer")) customElements.define("promedia-global-footer",PMFooter);
  // These applications keep their own product navigation below the common header.
  const standaloneHosts=["events.promedia.report","money.promedia.report","jobs.promedia.report","brief.promedia.report"];
  if(standaloneHosts.includes(location.hostname)&&!document.querySelector("promedia-global-header")){
    const font=document.createElement("link");font.rel="stylesheet";
    font.href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400..800&display=swap";
    document.head.appendChild(font);
    const header=document.createElement("promedia-global-header");
    // Events switches its interface language through its own cookie-based control.
    header.setAttribute("data-langs",location.hostname==="events.promedia.report"?"none":"uk");
    document.body.prepend(header);
  }

  // The static homepage shares this deployed shell. Show its existing localized
  // biographies inline while preserving the archived homepage source.
  function showHomepageTeam() {
    if (!["promedia.report", "www.promedia.report"].includes(location.hostname)) return;
    const section = document.querySelector(".section-team#team");
    if (!section || section.dataset.inlineBios === "true") return;
    const cards = Array.from(section.querySelectorAll(".pm-team-card"));
    if (cards.length !== 4) return;
    const people = cards.map(card => {
      const link = card.querySelector(".pm-team-open");
      const modal = link && document.getElementById(link.getAttribute("href").slice(1));
      const description = modal && modal.querySelector(".pm-team-modal-description");
      const position = card.querySelector(".pm-team-position");
      const photo = card.querySelector(".pm-team-photo");
      return { card, modal, description, position, photo };
    });
    if (people.some(person => !person.modal || !person.description || !person.position || !person.photo)) return;

    people.forEach(({ card, modal, description, position, photo }) => {
      const bio = description.cloneNode(true);
      bio.className = "pm-team-bio";
      position.after(bio);
      // Phones: first sentence only, the rest opens with «Далі» (owner, 2026-11-17).
      const parts = bio.children.length ? null : bio.textContent.trim().match(/^(.+?[.!?»])\s+(\S[\s\S]*)$/);
      if (parts) {
        bio.textContent = parts[1] + " ";
        const rest = document.createElement("span");
        rest.className = "pm-team-bio-more";
        rest.id = modal.id + "-more";
        rest.textContent = parts[2];
        const more = document.createElement("button");
        more.type = "button";
        more.className = "pm-team-bio-toggle";
        more.setAttribute("aria-expanded", "false");
        more.setAttribute("aria-controls", rest.id);
        more.textContent = lang === "en" ? "More" : lang === "crh" ? "Devamı" : lang === "de" ? "Mehr" : lang === "pl" ? "Więcej" : lang === "fr" ? "Plus" : lang === "ja" ? "もっと見る" : "Далі";
        more.addEventListener("click", () => {
          card.classList.add("pm-team-card-open");
          more.setAttribute("aria-expanded", "true");
        });
        bio.append(rest, more);
      }
      const portrait = document.createElement("div");
      portrait.className = "pm-team-photo";
      while (photo.firstChild) portrait.appendChild(photo.firstChild);
      photo.replaceWith(portrait);
      card.querySelectorAll(".pm-team-name.pm-team-open").forEach(link => {
        link.replaceWith(document.createTextNode(link.textContent));
      });
      card.classList.remove("pm-team-card-right");
      card.id = modal.id;
    });
    section.querySelectorAll(":scope > .container > p").forEach(paragraph => {
      if (paragraph.textContent.includes("2019") && paragraph.textContent.includes("ProMedia Report")) paragraph.remove();
    });
    people.forEach(({ modal }) => modal.remove());
    document.body.classList.remove("pm-modal-open");
    const style = document.getElementById("pm-team-exact");
    if (style) style.textContent = "\n.pm-team-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:24px;margin-top:32px}\n.pm-team-card{display:grid;grid-template-columns:38% minmax(0,1fr);align-items:start;background:#fff;scroll-margin-top:120px}\n.pm-team-photo{display:block;overflow:hidden}\n.pm-team-photo img{display:block;width:100%;height:auto;object-fit:contain;object-position:center top;aspect-ratio:1/1}\n.pm-team-copy{padding:24px 18px}\n.pm-team-copy h4{margin:0 0 8px;color:#2d2d2d;font-size:1.25rem;font-weight:700}\n.pm-team-position{margin:0 0 14px;color:#555;font-size:1rem}\n.pm-team-bio{margin:0 0 20px;font-size:.92rem;line-height:1.65;overflow-wrap:anywhere}\n.pm-team-social{display:flex;gap:14px;margin:0;padding:0;list-style:none}\n.pm-team-social li{margin:0!important}\n.pm-team-social a{display:flex;align-items:center;justify-content:center;width:28px;height:28px;color:#0d0c5c;text-decoration:none}\n.pm-team-social a:hover{color:#ffac33}\n.pm-team-social svg{width:26px;height:26px;fill:currentColor}\n@media(max-width:991px){.pm-team-grid{grid-template-columns:1fr}}\n.pm-team-bio-toggle{display:none}\n@media(max-width:767px){\n .pm-team-card:not(.pm-team-card-open) .pm-team-bio-more{display:none}\n .pm-team-card:not(.pm-team-card-open) .pm-team-bio-toggle{display:inline;padding:0;border:0;background:none;color:#0d0c5c;font:inherit;font-weight:700;text-decoration:underline;text-underline-offset:3px;cursor:pointer}\n}\n@media(max-width:575px){\n .pm-team-card{grid-template-columns:1fr}\n .pm-team-photo{width:min(100%,320px);justify-self:center}\n .pm-team-copy{padding:20px 18px 28px}\n}\n";
    section.dataset.inlineBios = "true";
  }
  showHomepageTeam();

  function refineHomepage() {
    if (!["promedia.report", "www.promedia.report"].includes(location.hostname) || !document.body.classList.contains("homepage") || document.body.dataset.pmHomeRefined) return;
    document.body.dataset.pmHomeRefined = "true";
    const style = document.createElement("style");
    style.id = "pm-home-refinements";
    style.textContent = `
body.homepage .section-lastprojects .eyebrow,
body.homepage .section-featured-news .eyebrow,
body.homepage #services .eyebrow{display:none!important}
@media(max-width:767px){
 body.homepage #projects-grid .card-text,
 body.homepage #projects-grid .badge,
 body.homepage #projects-grid .card-body>.d-flex{display:none!important}
 body.homepage #projects-grid .card-body{padding:12px}
 body.homepage #projects-grid .card-title{margin-bottom:0!important}
}
`;
    document.head.appendChild(style);
    const newsHeading = document.querySelector(".section-featured-news h2");
    if (newsHeading) newsHeading.textContent = t.news;
    const contactHeading = document.querySelector("#contacts .cf-title");
    if (contactHeading) {
      const highlight = contactHeading.querySelector("span");
      if (lang === "crh") {
        const word = document.createElement("span");
        word.textContent = "Fikirleriñizni";
        contactHeading.replaceChildren(word, document.createTextNode(" muzakere eteyik"));
      } else if (highlight) highlight.textContent = lang === "en" ? "ideas" : lang === "de" ? "Ideen" : lang === "pl" ? "pomysły" : lang === "fr" ? "idées" : lang === "ja" ? "アイデア" : "ідеї";
    }
    const services = document.getElementById("services");
    if (services) {
      services.querySelectorAll(".accordion-collapse").forEach(panel => panel.classList.remove("show"));
      const syncAccordion = () => services.querySelectorAll("button[data-acc]").forEach(button => {
        const panel = document.getElementById(button.dataset.acc);
        const expanded = !!panel && panel.classList.contains("show");
        button.classList.toggle("collapsed", !expanded);
        button.setAttribute("aria-expanded", String(expanded));
        if (panel) button.setAttribute("aria-controls", panel.id);
      });
      syncAccordion();
      services.addEventListener("click", () => requestAnimationFrame(syncAccordion));
    }

    // Async project/news cards and team portraits can move an anchor after a click.
    // Keep the chosen section aligned until the upper-page layout settles, or the
    // visitor starts scrolling. This also handles arriving directly at #team.
    let stopAlignment = () => {};
    function alignAnchor(hash) {
      const target = document.getElementById(hash.slice(1));
      if (!target) return;
      stopAlignment();
      const abort = new AbortController();
      let active = true, frame = 0;
      const align = () => {
        frame = 0;
        if (!active || !target.isConnected) return;
        const header = document.querySelector(".pm-global-header");
        const offset = (header ? header.getBoundingClientRect().height : 0) + 16;
        const top = Math.max(0, window.scrollY + target.getBoundingClientRect().top - offset);
        const previous = document.documentElement.style.scrollBehavior;
        document.documentElement.style.scrollBehavior = "auto";
        window.scrollTo({ top, behavior: "instant" });
        document.documentElement.style.scrollBehavior = previous;
      };
      const schedule = () => { if (active && !frame) frame = requestAnimationFrame(align); };
      const observer = typeof ResizeObserver === "function" ? new ResizeObserver(schedule) : null;
      document.querySelectorAll(".hero-rotator,.section-lastprojects,.section-featured-news,.section-team").forEach(section => observer && observer.observe(section));
      const timer = setTimeout(() => stopAlignment(), 5000);
      stopAlignment = () => {
        active = false;
        if (frame) cancelAnimationFrame(frame);
        if (observer) observer.disconnect();
        abort.abort();
        clearTimeout(timer);
      };
      window.addEventListener("wheel", stopAlignment, { once: true, passive: true, signal: abort.signal });
      window.addEventListener("touchstart", stopAlignment, { once: true, passive: true, signal: abort.signal });
      window.addEventListener("keydown", stopAlignment, { once: true, signal: abort.signal });
      document.addEventListener("load", schedule, { capture: true, signal: abort.signal });
      if (document.fonts) document.fonts.ready.then(schedule);
      schedule();
    }
    document.addEventListener("click", event => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      const link = event.target.closest && event.target.closest("a[href]");
      if (!link || link.target && link.target !== "_self") return;
      const url = new URL(link.href, location.href);
      if (!["promedia.report", "www.promedia.report"].includes(url.hostname) || url.pathname.replace(/\/$/, "") !== location.pathname.replace(/\/$/, "") || !["#team", "#contacts"].includes(url.hash)) return;
      event.preventDefault();
      event.stopPropagation();
      const menu = link.closest("details.pm-global-burger");
      if (menu) menu.removeAttribute("open");
      if (location.hash !== url.hash) history.pushState(null, "", location.pathname + location.search + url.hash);
      alignAnchor(url.hash);
    }, true);
    window.addEventListener("hashchange", () => {
      if (["#team", "#contacts"].includes(location.hash)) alignAnchor(location.hash);
      else stopAlignment();
    });
    if (["#team", "#contacts"].includes(location.hash)) alignAnchor(location.hash);
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", refineHomepage, { once: true });
  else refineHomepage();


  // One low-page cross-promotion slot on public services; news has its own slots.
  const promoHosts = ["promedia.report", "www.promedia.report", "projects.promedia.report", "communities.promedia.report", "ratings.promedia.report", "research.promedia.report", "guide.promedia.report", "atlas.promedia.report", "jobs.promedia.report", "events.promedia.report", "brief.promedia.report", "santa.promedia.report", "people.promedia.report", "brands.promedia.report"];
  // Newsletter signup (owner, 2026-11-20): header link (desktop), footer link, story-end block
  // and homepage strip. The script itself stays silent until the Events list goes live.
  if (/(^|\.)promedia\.report$/.test(location.hostname) && !document.getElementById("pm-newsletter-loader")) {
    const nl = document.createElement("script");
    nl.id = "pm-newsletter-loader";
    nl.src = "https://news.promedia.report/js/promedia-newsletter.js?v=20261120a";
    nl.defer = true;
    document.head.appendChild(nl);
  }

  // December snow (owner, 2026-12-03): light seasonal snowfall across the site; the
  // script itself checks the month (Kyiv time) and stays silent outside December.
  if (/(^|\.)promedia\.report$/.test(location.hostname) && !document.getElementById("pm-snow-loader")) {
    const snow = document.createElement("script");
    snow.id = "pm-snow-loader";
    snow.src = "https://news.promedia.report/js/promedia-snow.js?v=20261205a";
    snow.defer = true;
    document.head.appendChild(snow);
  }

  // Медіарік 2026 (Андрій Яніцький, 28.12.2026): банер підсумків року, 29–31 грудня; після 31.12 блок можна прибрати.
  if (["promedia.report", "www.promedia.report", "news.promedia.report"].includes(location.hostname) && !document.getElementById("pm-mediarik-loader")) {
    const mediarik = document.createElement("script");
    mediarik.id = "pm-mediarik-loader";
    mediarik.src = "https://news.promedia.report/js/promedia-mediarik.js?v=20261230a";
    mediarik.defer = true;
    document.head.appendChild(mediarik);
  }
  if (promoHosts.includes(location.hostname) && !document.getElementById("pm-network-promo-loader")) {
    const promo = document.createElement("script");
    promo.id = "pm-network-promo-loader";
    promo.src = "https://news.promedia.report/js/promedia-network-promo.js";
    promo.defer = true;
    document.head.appendChild(promo);
  }

})();
