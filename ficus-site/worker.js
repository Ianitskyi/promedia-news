// «Редакційний фікус» — API таймера й обліку часу. Реєстрації немає: ключ з особистого посилання і є доступом.
// POST   /api/timer        {from?}        → {id}; from — id фікуса зі старої гри, щоб він не втратив розмір
// GET    /api/timer/:id?rev=N             → {rev, docs} або {rev}, якщо нічого не змінилося
// POST   /api/timer/:id    {ops:[[k,v]]}  → {rev}; k: «state» або «e<час>», v: об'єкт або null (видалити)
// DELETE /api/timer/:id                   → стирає всі дані
// Нотатки людей у журнали не пишемо.
import { DurableObject } from "cloudflare:workers";

const ID = /^[a-z0-9]{24}$/, OLD = /^[a-z0-9]{12}$/, ENTRY = /^e\d{10,16}$/, MAX = 20000;
const json = (o, status = 200) => new Response(JSON.stringify(o), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer" },
});
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const str = (v, n) => (typeof v === "string" ? v.slice(0, n) : "");

// Приймаємо лише відомі поля й розміри: сховище не має стати чужим файлообмінником.
export function clean(k, v) {
  if (v === null) return ENTRY.test(k) ? null : undefined;
  if (!v || typeof v !== "object" || Array.isArray(v)) return undefined;
  if (ENTRY.test(k)) {
    if (!(v.ms > 0) || !(v.start > 0)) return undefined;
    const e = { pid: str(v.pid, 40), start: num(v.start, 0, 9e12, 0), ms: num(v.ms, 1, 864e5, 1), full: !!v.full, note: str(v.note, 200) };
    if (typeof v.rate === "number") e.rate = num(v.rate, 0, 1e6, 0); if (v.manual) e.manual = true; if (v.test) e.test = true; if (v.free) e.free = true;
    return e;
  }
  if (k !== "state") return undefined;
  const r = v.run, projects = (Array.isArray(v.projects) ? v.projects : []).slice(0, 100).map((p) => ({ id: str(p?.id, 40), name: str(p?.name, 60), off: !!p?.off, rate: num(p?.rate, 0, 1e6, 0) })).filter((p) => p.id && p.name);
  if (!projects.length) return undefined;
  return {
    work: num(v.work, 1, 180, 25), brk: num(v.brk, 1, 180, 5), long: num(v.long, 1, 180, 15), sound: v.sound !== false, cur: ["₴", "€", "$", "£", "zł"].includes(v.cur) ? v.cur : "₴", awake: !!v.awake, mode: v.mode === "free" ? "free" : "pomo", pid: str(v.pid, 40), projects,
    run: r && ["work", "free", "water", "break"].includes(r.phase) ? { phase: r.phase, pid: str(r.pid, 40), start: num(r.start, 0, 9e12, 0), len: num(r.len, 0, 108e5, 0), paused: num(r.paused, 0, 9e12, 0), pausedMs: num(r.pausedMs, 0, 9e12, 0), speed: num(r.speed, 1, 150, 1), ok: num(r.ok, 0, 9e12, 0), hold: !!r.hold, from: num(r.from, 0, 9e12, 0), seg: num(r.seg, 0, 9e12, 0), eid: ENTRY.test(r.eid || "") ? r.eid : "" } : null,
  };
}
// Розмір зі старої гри (2, 4, 7 поливів) → стільки ж за новими порогами (3, 10, 25 сесій).
export const bonusOf = (waters) => (waters >= 7 ? 25 : waters >= 4 ? 10 : waters >= 2 ? 3 : 0);

export class Ficus extends DurableObject {
  async oldWaters() { return (await this.ctx.storage.get("s"))?.waters || 0; } // стан старої гри, лише читаємо
  async create(bonus) { await this.ctx.storage.put({ made: Date.now(), rev: 1, bonus }); }
  async read(rev) {
    const now = await this.ctx.storage.get("rev");
    if (!now) return null;
    if (rev === now) return { rev: now };
    const docs = {};
    for (const [k, v] of await this.ctx.storage.list({ prefix: "d:" })) docs[k.slice(2)] = v;
    return { rev: now, bonus: (await this.ctx.storage.get("bonus")) || 0, docs };
  }
  async write(ops) {
    let rev = await this.ctx.storage.get("rev");
    if (!rev) return null;
    let n = (await this.ctx.storage.get("n")) || 0;
    for (const [k, v] of ops) {
      const key = "d:" + k, had = (await this.ctx.storage.get(key)) !== undefined;
      if (v === null) { if (had) { await this.ctx.storage.delete(key); n--; } continue; }
      if (!had) { if (n >= MAX) return { error: "full" }; n++; }
      await this.ctx.storage.put(key, v);
    }
    await this.ctx.storage.put({ rev: ++rev, n });
    return { rev };
  }
  async wipe() { await this.ctx.storage.deleteAll(); }
}

function newId() {
  const a = "abcdefghijkmnpqrstuvwxyz23456789"; // 32 знаки: 24 символи = 120 біт
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), (x) => a[x % 32]).join("");
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    const [, name, id, extra] = url.pathname.split("/").filter(Boolean);
    if (name !== "timer" || extra) return json({ error: "not_found" }, 404);
    if (req.method !== "GET") {
      const o = req.headers.get("origin"); // чужі сайти не пишуть від імені читача
      if (o && o !== url.origin) return json({ error: "origin" }, 403);
    }
    let body = {};
    if (req.method === "POST") {
      const t = await req.text();
      if (t.length > 300000) return json({ error: "too_large" }, 413);
      try { body = JSON.parse(t || "{}") || {}; } catch { return json({ error: "bad_json" }, 400); }
    }
    const at = (key) => env.FICUS.get(env.FICUS.idFromName(key));
    if (!id) {
      if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
      const bonus = OLD.test(body.from || "") ? bonusOf(await at(body.from).oldWaters()) : 0, key = newId();
      await at("t:" + key).create(bonus);
      return json({ id: key, bonus }, 201);
    }
    if (!ID.test(id)) return json({ error: "not_found" }, 404);
    const stub = at("t:" + id);
    if (req.method === "GET") { const r = await stub.read(Number(url.searchParams.get("rev")) || 0); return r ? json(r) : json({ error: "not_found" }, 404); }
    if (req.method === "DELETE") { await stub.wipe(); return json({ ok: true }); }
    if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
    if (!Array.isArray(body.ops) || !body.ops.length || body.ops.length > 200) return json({ error: "bad_ops" }, 400);
    const ops = body.ops.map((o) => (Array.isArray(o) ? [String(o[0]), clean(String(o[0]), o[1])] : ["", undefined]));
    if (ops.some((o) => o[1] === undefined)) return json({ error: "bad_ops" }, 400);
    const r = await stub.write(ops);
    return !r ? json({ error: "not_found" }, 404) : r.error ? json(r, 409) : json(r);
  },
};
