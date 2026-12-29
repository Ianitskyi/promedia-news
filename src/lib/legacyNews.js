// Новини зі старого сайту жили за адресою /news/post/<slug>. На news.promedia.report вони
// переїхали з тими самими slug у /article/<slug>, а англійські версії отримали slug української.
// Раніше такі адреси вели на неіснуючу /post/<slug> (Search Console, 28.12.2026).
const ENGLISH_SLUGS = {
  "ukrainian-media-show-ingenuity-under-double-pressure": "ukrayinski-media-demonstruyut-vinahidlivist-pid-podvijnim-tiskom",
  "ukrainian-student-returns-home-from-japan-during-the-war": "ukrayinska-studentka-povernulasya-z-yaponiyi-dodomu-pid-chas-vijni",
  "promedia-launches-ukrainian-journalism-schools-ranking": "go-promedia-zapustila-rejting-zhurfakiv-ukrayini",
  "irrp-launches-proof-a-pre-publication-fact-checking-service-for-investigative-journalists": "irrp-zapustiv-servis-dopublikacijnogo-faktchekingu-zhurnalistskih-rozsliduvan-proof",
  "parliament-opens-committee-meetings-to-journalists": "rada-vidkrila-komiteti-dlya-zhurnalistiv"
};

// Шлях без мовного префікса → { path, english } або null, якщо адреса не зі старого сайту.
// english: slug був англійським, тож без мовного префікса відкриваємо англійську версію.
export function legacyNewsPath(path) {
  const post = path.match(/^\/post\/([a-z0-9-]+)\/?$/);
  if (post) return { path: `/article/${ENGLISH_SLUGS[post[1]] || post[1]}`, english: Object.hasOwn(ENGLISH_SLUGS, post[1]) };
  if (/^\/(post|news|statements|press-releases|Articles)\/?$/.test(path)) return { path: "/", english: false };
  return null;
}
