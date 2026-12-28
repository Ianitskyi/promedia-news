// «Хто читає»: міста, пристрої, мови, нові й ті, хто повернувся, вік і стать
// (прохання Андрія Яніцького, 28.12.2026). Лише узагальнені дані GA4.
// Вік і стать з'являються тільки від читачів, які дали окрему згоду (Google Signals),
// і лише коли людей досить, щоб Google не приховав рядки. Тому ці два запити окремі:
// їхній збій або порожня відповідь не ламають решту звіту.

const LANGS = ["en", "crh", "de", "pl", "fr", "ja"];
const UNKNOWN = new Set(["", "unknown", "(not set)"]);

export function versionOf(path) {
  const first = String(path || "/").split("/").filter(Boolean)[0];
  return LANGS.includes(first) ? first : "uk";
}

export function groupVersions(rows) {
  const by = new Map();
  for (const r of rows) by.set(versionOf(r.pagePath), (by.get(versionOf(r.pagePath)) || 0) + r.screenPageViews);
  return [...by].map(([version, views]) => ({ version, views })).sort((a, b) => b.views - a.views);
}

// Вік або стать: відомі значення + скільки людей лишилися без даних
export function demographic(rows, dim, key) {
  const known = rows.filter((r) => !UNKNOWN.has(r[dim]));
  return {
    available: known.length > 0,
    rows: known.map((r) => ({ [key]: r[dim], users: r.activeUsers })),
    unknown_users: rows.filter((r) => UNKNOWN.has(r[dim])).reduce((s, r) => s + r.activeUsers, 0),
  };
}

// run(body) — запит runReport до GA4, повертає розібрані рядки; filter — той самий відсів ботів, що й у pulse_today
// demoFilter — фільтр для віку й статі: GA4 не приймає їх разом із джерелом сеансу (sessionSource), на якому
// тримається відсів ботів. Ці дані є лише від читачів, які дали згоду, тож боти сюди майже не потрапляють.
export async function audienceReport(run, range, filter = {}, demoFilter = {}) {
  const q = (dims, metric = "activeUsers", limit = 15, by = filter) => run({
    dateRanges: [range], dimensions: dims.map((name) => ({ name })), metrics: [{ name: metric }],
    orderBys: [{ metric: { metricName: metric }, desc: true }], limit, ...by,
  });
  const soft = (dim, key) => q([dim], "activeUsers", 15, demoFilter).then((r) => demographic(r, dim, key))
    .catch((e) => ({ available: false, rows: [], unknown_users: 0, error: e.message }));
  const [cities, devices, languages, returning, paths, age, gender] = await Promise.all([
    q(["city", "country"], "activeUsers", 20), q(["deviceCategory"]), q(["language"]), q(["newVsReturning"]),
    q(["pagePath"], "screenPageViews", 10000), soft("userAgeBracket", "age"), soft("userGender", "gender"),
  ]);
  return {
    note: "Узагальнені дані GA4. «Людина» — це браузер або пристрій. Вік і стать — лише читачі, які дали окрему згоду; за малих чисел Google приховує рядки, тож це не портрет усієї аудиторії.",
    cities: cities.map((r) => ({ city: r.city, country: r.country, users: r.activeUsers })),
    devices: devices.map((r) => ({ device: r.deviceCategory, users: r.activeUsers })),
    browser_languages: languages.map((r) => ({ language: r.language, users: r.activeUsers })),
    new_vs_returning: returning.map((r) => ({ type: r.newVsReturning, users: r.activeUsers })),
    site_versions: groupVersions(paths),
    age,
    gender,
  };
}
