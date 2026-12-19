// «Редакційний фікус» — API збереження фікуса.
// POST /api/ficus                 {date}         → створити фікус, повертає {id, s}
// GET  /api/ficus/:id                            → {s}
// POST /api/ficus/:id/water       {date,friend}  → полити (раз на календарний день гравця)
// POST /api/ficus/:id/replant     {date}         → посадити новий живець, якщо фікус засох
// date — місцева дата гравця YYYY-MM-DD. Сервер приймає її лише в межах ±1 доби від своєї дати UTC.
import { DurableObject } from "cloudflare:workers";

const ID = /^[a-z0-9]{12}$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
const DAY = 864e5;
const toT = (s) => { const [y, m, d] = s.split("-").map(Number); return Date.UTC(y, m - 1, d); };
const diff = (a, b) => Math.round((toT(a) - toT(b)) / DAY);
const shift = (s, n) => new Date(toT(s) + n * DAY).toISOString().slice(0, 10);
const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
});

export const health = (s, date) => {
  const d = diff(date, s.lastWater);
  return Math.max(0, Math.min(100, s.hAt - (d >= 2 ? 25 * (d - 1) : 0)));
};
const fresh = (date) => ({ hAt: 80, lastWater: shift(date, -1), streak: 0, best: 0, waters: 0, friendWaters: 0, created: date });

export class Ficus extends DurableObject {
  async get() { return (await this.ctx.storage.get("s")) || null; }
  async create(date) { const s = fresh(date); await this.ctx.storage.put("s", s); return s; }
  async water(date, friend) {
    const s = await this.get();
    if (!s) return { error: "not_found" };
    const d = diff(date, s.lastWater);
    if (d <= 0) return { s, already: true };
    const h = health(s, date);
    if (h <= 0) return { s, dead: true };
    s.streak = d === 1 ? s.streak + 1 : 1;
    s.best = Math.max(s.best, s.streak);
    s.hAt = Math.min(100, h + 30);
    s.lastWater = date;
    s.waters += 1;
    if (friend) s.friendWaters += 1;
    await this.ctx.storage.put("s", s);
    return { s };
  }
  async replant(date) {
    const s = await this.get();
    if (!s) return { error: "not_found" };
    if (health(s, date) > 0) return { s };
    const n = Object.assign(fresh(date), { best: s.best, hAt: 60 });
    await this.ctx.storage.put("s", n);
    return { s: n };
  }
}

function okDate(date) {
  if (typeof date !== "string" || !DATE.test(date)) return false;
  const today = new Date().toISOString().slice(0, 10);
  return Math.abs(diff(date, today)) <= 1;
}

function newId() {
  const a = "abcdefghijkmnpqrstuvwxyz23456789";
  const b = crypto.getRandomValues(new Uint8Array(12));
  return Array.from(b, (x) => a[x % a.length]).join("");
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    const parts = url.pathname.split("/").filter(Boolean); // api, ficus, id, action
    if (parts[1] !== "ficus") return json({ error: "not_found" }, 404);
    let body = {};
    if (req.method === "POST") { try { body = await req.json(); } catch { body = {}; } }
    if (req.method === "POST" && !okDate(body.date)) return json({ error: "bad_date" }, 400);

    if (parts.length === 2 && req.method === "POST") {
      const id = newId();
      const s = await env.FICUS.get(env.FICUS.idFromName(id)).create(body.date);
      return json({ id, s }, 201);
    }
    const id = parts[2];
    if (!ID.test(id || "")) return json({ error: "not_found" }, 404);
    const stub = env.FICUS.get(env.FICUS.idFromName(id));
    if (parts.length === 3 && req.method === "GET") {
      const s = await stub.get();
      return s ? json({ s }) : json({ error: "not_found" }, 404);
    }
    if (parts.length === 4 && req.method === "POST") {
      const r = parts[3] === "water" ? await stub.water(body.date, !!body.friend)
        : parts[3] === "replant" ? await stub.replant(body.date) : { error: "not_found" };
      return r.error ? json(r, 404) : json(r);
    }
    return json({ error: "method_not_allowed" }, 405);
  },
};
