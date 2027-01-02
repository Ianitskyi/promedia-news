// «Редакційний фікус» — сервер. З 02.01.2027 основна версія працює з акаунтами ПроМедіа (account.js).
// Нижче — API версії без реєстрації (ключ з особистого посилання): лишається, щоб люди могли перенести старі записи в акаунт.
// POST   /api/timer        {from?}        → {id}; from — id фікуса зі старої гри, щоб він не втратив розмір
// GET    /api/timer/:id?rev=N             → {rev, docs} або {rev}, якщо нічого не змінилося
// POST   /api/timer/:id    {ops:[[k,v]]}  → {rev}; k: «state» або «e<час>», v: об'єкт або null (видалити)
// DELETE /api/timer/:id                   → стирає всі дані
// POST   /api/team              {who,name,cur,rate}  → спільний проєкт: {id, token, invite}
// POST   /api/team/:id          {op, token|invite…}  → дії в проєкті, див. team()
// Правило Андрія Яніцького (28.12.2026): керівник бачить години, ставки, суми й нотатки всіх; учасник — лише свої.
// Тому відповідь учасникові не містить даних інших людей, крім імені керівника й назви проєкту.
// Нотатки людей у журнали не пишемо.
import { DurableObject } from "cloudflare:workers";
import { AccountMethods, handleAuth, handleApi } from "./account.js";

const ID = /^[a-z0-9]{24}$/, OLD = /^[a-z0-9]{12}$/, ENTRY = /^e\d{10,16}$/, MAX = 20000, CUR = ["₴", "€", "$", "£", "zł"];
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
  const r = v.run, projects = (Array.isArray(v.projects) ? v.projects : []).slice(0, 100).map((p) => ({ id: str(p?.id, 40), name: str(p?.name, 60), off: !!p?.off, rate: num(p?.rate, 0, 1e6, 0), ...(CUR.includes(p?.cur) ? { cur: p.cur } : {}), ...(ID.test(p?.team?.id || "") && ID.test(p?.team?.token || "") ? { team: { id: p.team.id, token: p.team.token, admin: !!p.team.admin, ...(p.team.arch ? { arch: true } : {}) } } : {}) })).filter((p) => p.id && p.name);
  if (!projects.length) return undefined;
  return {
    work: num(v.work, 1, 180, 25), brk: num(v.brk, 1, 180, 5), long: num(v.long, 1, 180, 15), sound: v.sound !== false, cur: CUR.includes(v.cur) ? v.cur : "₴", awake: !!v.awake, mode: v.mode === "free" ? "free" : "pomo", pid: str(v.pid, 40), projects,
    run: r && ["work", "free", "water", "break"].includes(r.phase) ? { phase: r.phase, pid: str(r.pid, 40), start: num(r.start, 0, 9e12, 0), len: num(r.len, 0, 108e5, 0), paused: num(r.paused, 0, 9e12, 0), pausedMs: num(r.pausedMs, 0, 9e12, 0), speed: num(r.speed, 1, 150, 1), ok: num(r.ok, 0, 9e12, 0), hold: !!r.hold, from: num(r.from, 0, 9e12, 0), seg: num(r.seg, 0, 9e12, 0), eid: ENTRY.test(r.eid || "") ? r.eid : "" } : null,
  };
}
export function teamBody(v) {
  const b = { op: str(v.op, 10), token: str(v.token, 24), invite: str(v.invite, 24), who: str(v.who, 60).trim(), name: str(v.name, 60).trim(), m: str(v.m, 12), cur: CUR.includes(v.cur) ? v.cur : "₴", rate: num(v.rate, 0, 1e6, 0), past: !!v.past, k: ENTRY.test(String(v.k)) ? String(v.k) : "", from: num(v.from, 0, 9e12, 0), to: num(v.to, 0, 9e12, 9e12) };
  if (v.ops !== undefined) {
    if (!Array.isArray(v.ops) || !v.ops.length || v.ops.length > 200) return null;
    b.ops = v.ops.map((o) => (Array.isArray(o) && ENTRY.test(String(o[0])) ? [String(o[0]), clean(String(o[0]), o[1])] : ["", undefined]));
    if (b.ops.some((o) => o[1] === undefined)) return null;
  }
  return b;
}
// Розмір зі старої гри (2, 4, 7 поливів) → стільки ж за новими порогами (3, 10, 25 сесій).
export const bonusOf = (waters) => (waters >= 7 ? 25 : waters >= 4 ? 10 : waters >= 2 ? 3 : 0);

// Історія змін: попередній вигляд запису й час правки (рішення Андрія Яніцького, 28.12.2026). Перші 50 подій; найстарішу зберігаємо завжди.
export function change(old, act) {
  const h = [...(old.h || []), { at: Date.now(), start: old.start, ms: old.ms, note: old.note, ...(act ? { act } : {}) }];
  if (h.length > 50) h.splice(1, 1);
  return h;
}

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

  // ——— Спільний проєкт: «t» — проєкт, «m:<id>» — людина, «x:<id>:<запис>» — її час ———
  async found(b) {
    const token = newId(), invite = newId(), m = newId().slice(0, 12);
    await this.ctx.storage.put({ t: { name: b.name, cur: b.cur, def: b.rate, invite, rev: 1 }, ["m:" + m]: { who: b.who, rate: b.rate, token, admin: true, at: Date.now() } });
    return { token, invite };
  }
  async team(b) {
    const S = this.ctx.storage, t = await S.get("t");
    if (!t) return { error: "not_found" };
    const people = [...(await S.list({ prefix: "m:" }))].map(([k, v]) => ({ id: k.slice(2), ...v })), boss = people.find((x) => x.admin);
    if (b.op === "peek" || b.op === "join") {
      if (!b.invite || b.invite !== t.invite || t.arch) return { error: "invite" };
      if (b.op === "peek") return { name: t.name, owner: boss.who };
      if (people.length >= 100) return { error: "full" };
      const token = newId();
      await S.put("m:" + newId().slice(0, 12), { who: b.who, rate: t.def, token, at: Date.now() });
      return { token, name: t.name, rate: t.def, cur: t.cur };
    }
    const me = b.token && people.find((x) => !x.off && x.token === b.token);
    if (!me) return { error: "denied" };
    const save = ({ id, ...v }) => S.put("m:" + id, v), own = (id) => S.list({ prefix: `x:${id}:` });
    if (b.op === "push") {
      for (const [k, v] of b.ops) {
        const key = `x:${me.id}:${k}`, old = await S.get(key);
        // Учасник прибирає запис лише в себе: у звіті керівника він лишається з позначкою (рішення Андрія Яніцького, 28.12.2026).
        if (v === null) { if (me.admin) await S.delete(key); else if (old && !old.del) await S.put(key, { ...old, del: true, h: change(old, "del") }); continue; }
        if (t.arch && !old && v.start >= t.arch) continue; // архів: приймаємо лише записане до закриття
        // перша нотатка протягом години після запису — ще не правка
        const same = old && old.start === v.start && old.ms === v.ms, fresh = same && !old.note && Date.now() - old.at < 36e5;
        const h = !old || me.admin ? old?.h : old.del ? change(old, "back") : same && (old.note === v.note || fresh) ? old.h : change(old);
        // ставку призначає керівник, тож із браузера учасника її не беремо
        await S.put(key, { start: v.start, ms: v.ms, full: v.full, free: !!v.free, manual: !!v.manual, note: v.note, rate: old ? old.rate : me.rate, at: old ? old.at : Date.now(), ...(h ? { h } : {}) });
      }
    } else if (b.op === "leave") {
      if (me.admin) { await S.deleteAll(); return { ok: true }; }
      await save({ ...me, off: true, token: "" }); // записані години лишаються керівникові
      return { ok: true };
    } else if (b.op !== "view") {
      if (!me.admin) return { error: "denied" };
      const who = b.m === "me" ? me : people.find((x) => x.id === b.m);
      if (b.op === "rename") t.name = b.name;
      else if (b.op === "invite") t.invite = newId();
      else if (b.op === "def") t.def = b.rate;
      else if (b.op === "archive") t.arch = t.arch || Date.now(); // закрити: звіт лишається, нових записів і людей немає
      else if (b.op === "reopen") delete t.arch;
      else if (b.op === "rate" && who) {
        who.rate = b.rate; await save(who);
        if (b.past) for (const [k, v] of await own(who.id)) await S.put(k, { ...v, rate: b.rate });
      } else if (b.op === "remove" && who && !who.admin) { who.off = true; who.token = ""; await save(who); }
      else if (b.op === "drop" && who && b.k) { const key = `x:${who.id}:${b.k}`; if ((await S.get(key))?.del) await S.delete(key); } // лише те, що учасник уже видалив у себе
      else if (b.op === "report") {
        const items = [], log = []; // log — правки, зроблені за цей період, навіть у давніших записах
        for (const [k, v] of await S.list({ prefix: "x:" })) if (v.start >= b.from && v.start < b.to) items.push({ m: k.split(":")[1], k: k.split(":")[2], ...v });
        for (const [k, v] of await S.list({ prefix: "x:" })) if (v.h?.some((x) => x.at >= b.from && x.at < b.to)) log.push({ m: k.split(":")[1], start: v.start, ms: v.ms, note: v.note, h: v.h });
        return { name: t.name, cur: t.cur, def: t.def, invite: t.invite, arch: !!t.arch, members: people.map(({ token, ...x }) => x), items, log };
      } else return { error: "bad_op" };
      await S.put("t", t);
    }
    const rates = {}; for (const [k, v] of await own(me.id)) if (!v.del) rates[k.split(":")[2]] = v.rate;
    return { name: t.name, owner: boss.who, cur: t.cur, rate: me.rate, rates, ...(t.arch ? { arch: true } : {}) };
  }
}

Object.assign(Ficus.prototype, AccountMethods); // акаунти ПроМедіа: account.js

function newId() {
  const a = "abcdefghijkmnpqrstuvwxyz23456789"; // 32 знаки: 24 символи = 120 біт
  return Array.from(crypto.getRandomValues(new Uint8Array(24)), (x) => a[x % 32]).join("");
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/auth/")) return (await handleAuth(req, env, url)) || new Response("Not found", { status: 404 });
    if (!url.pathname.startsWith("/api/")) return env.ASSETS.fetch(req);
    const acc = await handleApi(req, env, url, (key) => env.FICUS.get(env.FICUS.idFromName("t:" + key)).read(0));
    if (acc) return acc;
    const [, name, id, extra] = url.pathname.split("/").filter(Boolean);
    if ((name !== "timer" && name !== "team") || extra) return json({ error: "not_found" }, 404);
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
    if (name === "team") {
      if (req.method !== "POST") return json({ error: "method_not_allowed" }, 405);
      const b = teamBody(body);
      if (!b) return json({ error: "bad_request" }, 400);
      if (!id) {
        if (!b.name || !b.who) return json({ error: "bad_request" }, 400);
        const key = newId(); return json({ id: key, ...(await at("g:" + key).found(b)) }, 201);
      }
      if (!ID.test(id) || !b.op || (b.op === "join" && !b.who) || (b.op === "rename" && !b.name) || (b.op === "push" && !b.ops)) return json({ error: "bad_request" }, 400);
      const r = await at("g:" + id).team(b);
      return json(r, !r.error ? 200 : r.error === "not_found" ? 404 : r.error === "full" ? 409 : r.error === "bad_op" ? 400 : 403);
    }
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
