// Авторські блоги (рішення Андрія Яніцького: 22.12.2026 — «блоги», а не «колонки»; 30.12.2026 — дизайн).
// Допис — звичайна новина в content/articles/ з тегом «Блоги», а тут записано, хто його автор.
// На сайті: картка з портретом у стрічці, шапка з автором у дописі, сторінка автора /blohy/<id>/.
// Доки список порожній або дописи не опубліковані, читачі нічого не бачать.
//
// Зразок:
// {
//   id: "imia-prizvyshche",                      // адреса сторінки автора
//   name: { uk: "Ім'я Прізвище", en: "Name Surname", crh: "Name Surname" },
//   role: { uk: "редакторка, Полтава", en: "editor, Poltava", crh: "muarrir, Poltava" },
//   bio: { uk: "Пише про…", en: "Writes about…", crh: "…" },
//   photo: "/img/blogs/imia-prizvyshche.jpg",     // портрет, квадрат від 320×320, за PHOTO_RULES.md
//   female: true,                                // «думка авторки» чи «думка автора»
//   dossier: "imia-prizvyshche",                 // slug у people/data або null
//   posts: [{ slug: "slug-dopysu", replyTo: "slug-novyny" }] // replyTo — новина, на яку відповідає допис (необов'язково)
// }
export const BLOG_TAG = "Блоги";
// Кнопка «Блоги» у фільтрі з'являється сама, коли дописів назбирається стільки.
export const BLOG_NAV_MIN = 10;
// Запрошення «Запропонувати блог» на сторінці автора: вмикаємо, коли редакція готова приймати теми.
export const BLOG_SUBMISSIONS_OPEN = false;
export const BLOG_AUTHORS = [
  {
    id: "andrii-yanitskyi",
    name: { uk: "Андрій Яніцький", en: "Andrii Ianitskyi", crh: "Andrii Ianitskyi" },
    role: { uk: "голова ГО «ПроМедіа», Київ", en: "head of NGO ProMedia, Kyiv", crh: "ProMedia İCT reisi, Kyiv" },
    bio: { uk: "Журналіст і медіадослідник, очолює ГО «ПроМедіа». Пише про медіа, економіку та технології.", en: "Journalist and media researcher, head of the NGO ProMedia. Writes about media, economics and technology.", crh: "Jurnalist ve mediya tedqiqatçısı, ProMedia İCT reisi. Mediya, iqtisadiyat ve tehnologiyalar aqqında yaza." },
    photo: "/img/news/andrii-yanitskyi-portret.jpg",
    female: false,
    dossier: "andrii-ianitskyi",
    posts: [{ slug: "taiemnyi-santa-tsikavishyi-za-reiestr-media-ta-inshi-pidsumky-2026-ho" }]
  }
];

export function blogFor(slug) {
  for (const author of BLOG_AUTHORS) {
    const post = author.posts.find(p => p.slug === slug);
    if (post) return { author, post };
  }
  return null;
}
// Дописи, що відповідають на цю новину.
export function blogRepliesTo(slug) {
  return BLOG_AUTHORS.flatMap(author => author.posts.filter(p => p.replyTo === slug).map(p => p.slug));
}
