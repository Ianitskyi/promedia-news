// Прослуховування BRIEF (прохання Андрія Яніцького, 28.12.2026).
// Події GA4 надсилають сайт brief.promedia.report і смужка BRIEF на інших сайтах:
// brief_play — почали слухати, brief_progress — половина, brief_complete — до кінця.
// «Людей» — це пристрої/браузери, а не особи: одна людина з телефона й комп'ютера — двоє.

export const BRIEF_EVENTS = { brief_play: "started", brief_progress: "half", brief_complete: "finished" };

const blank = () => ({ people: 0, started: 0, half: 0, finished: 0 });

// Рядки GA4 (eventName + вимір) → один рядок на значення виміру, від найбільшого
export function groupBrief(rows, dim, name = dim) {
  const by = new Map();
  for (const r of rows) {
    const col = BRIEF_EVENTS[r.eventName];
    if (!col) continue;
    const key = dim ? r[dim] : "";
    if (!by.has(key)) by.set(key, { ...(dim ? { [name]: key } : {}), ...blank() });
    const o = by.get(key);
    o[col] += r.eventCount;
    if (col === "started") o.people = r.totalUsers;
  }
  return [...by.values()].sort((a, b) => b.started - a.started || b.finished - a.finished);
}

// run(body) — запит runReport до GA4, повертає розібрані рядки
export async function briefReport(run, range) {
  const q = (dim) => run({
    dateRanges: [range],
    dimensions: ["eventName", ...(dim ? [dim] : [])].map((name) => ({ name })),
    metrics: [{ name: "eventCount" }, { name: "totalUsers" }],
    dimensionFilter: { filter: { fieldName: "eventName", inListFilter: { values: Object.keys(BRIEF_EVENTS) } } },
    limit: 3000,
  });
  const [total, sites, days, cities, devices] = await Promise.all(["", "hostName", "date", "city", "deviceCategory"].map(q));
  return {
    note: "Прослуховування BRIEF на всіх сайтах ПроМедіа (сайт BRIEF і смужка). people — пристрої/браузери, що натиснули ▶; started/half/finished — скільки разів почали, дійшли до половини, до кінця.",
    ...(groupBrief(total, "")[0] || blank()),
    sites: groupBrief(sites, "hostName", "host"),
    daily: groupBrief(days, "date").map((r) => ({ ...r, date: r.date.replace(/^(\d{4})(\d\d)(\d\d)$/, "$1-$2-$3") })).sort((a, b) => a.date.localeCompare(b.date)),
    cities: groupBrief(cities, "city").slice(0, 15),
    devices: groupBrief(devices, "deviceCategory", "device"),
  };
}
