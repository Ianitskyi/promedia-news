// «Редакційний фікус» з акаунтами ПроМедіа (рішення Андрія Яніцького, 02.01.2027).
// Головне — облік робочого часу за проєктами; помодоро лише нагадує перепочити.
//
// Вхід: спільний акаунт ПроМедіа (OAuth 2.1 Supabase, як у новинах, src/lib/readerAuth.js).
//   GET  /auth/login?return=/   → перенаправлення на вхід
//   GET  /auth/callback         → сесія в cookie pm_ficus (HttpOnly, лише ficus.promedia.report)
//   POST /auth/logout
// API (потрібна сесія):
//   GET  /api/me                          → {user, settings, run, projects, invites}
//   PUT  /api/me        {settings?, run?} → {ok}
//   POST /api/projects  {name, rate?, cur?}         → {id}
//   GET  /api/projects/:id?from&to                  → звіт (керівник — усі, учасник — лише своє)
//   POST /api/projects/:id  {op, …}                 → дії з проєктом, див. Project.op()
//   POST /api/projects/:id/entries {ops:[[e…, запис|null]]} → свій час у проєкті
//   GET  /api/join?id&invite  → {name, owner};  POST /api/join {id, invite} → вступити
//   GET  /api/mine?from&to    → мій час у всіх проєктах разом
//   POST /api/import {key}    → перенести записи зі старого особистого посилання
//   POST /api/leave-all       → «Видалити всі мої дані»
//
// Ролі (рішення Андрія Яніцького, 02.01.2027): керівник бачить години, ставки й суми всіх;
// учасник — лише свої години й загальну кількість годин проєкту, без грошей і без чужих записів.
// Що учасник видалив, лишається в керівника з позначкою; правки учасника керівник бачить в історії
// (правила від 28.12.2026, перенесені з версії без акаунтів).
import {
  readerAuthConfig, buildAuthorizeUrl, exchangeCode, verifyIdToken, randomToken, sha256b64url, safeReturnTo,
} from "../src/lib/readerAuth.js";

export const COOKIE = "pm_ficus";
const DAYS = 30, CUR = ["₴", "€", "$", "£", "zł"], ENTRY = /^e\d{10,16}$/, PID = /^[a-z0-9]{24}$/, SUB = /^[0-9a-f-]{36}$/i;
const EMAIL = /^[^\s@]{1,64}@[^\s@]{1,190}\.[^\s@]{2,}$/;
const num = (v, a, b, d) => (typeof v === "number" && Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d);
const str = (v, n) => (typeof v === "string" ? v.trim().slice(0, n) : "");
const json = (o, status = 200, headers = {}) => new Response(JSON.stringify(o), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", "referrer-policy": "no-referrer", ...headers },
});
export function newId(n = 24) {
  const a = "abcdefghijkmnpqrstuvwxyz23456789";
  return Array.from(crypto.getRandomValues(new Uint8Array(n)), (x) => a[x % 32]).join("");
}
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

// ——— Перевірка того, що надсилає браузер ———
export function cleanSettings(v) {
  v = v && typeof v === "object" ? v : {};
  return {
    remind: [0, 25, 50, 90].includes(v.remind) ? v.remind : 50, // 0 — без нагадувань
    brk: num(v.brk, 1, 60, 10), sound: v.sound !== false, cur: CUR.includes(v.cur) ? v.cur : "₴", pid: PID.test(v.pid || "") ? v.pid : "",
  };
}
export function cleanRun(v) {
  if (!v || typeof v !== "object" || !PID.test(v.pid || "")) return null;
  return { pid: v.pid, start: num(v.start, 0, 9e12, 0), seg: num(v.seg, 0, 9e12, 0), brk: num(v.brk, 0, 9e12, 0), note: str(v.note, 200) };
}
export function cleanEntry(v) {
  if (v === null) return null;
  if (!v || typeof v !== "object" || !(v.start > 0) || !(v.ms > 0)) return undefined;
  return { start: num(v.start, 0, 9e12, 0), ms: num(v.ms, 1, 864e5, 1), note: str(v.note, 200), ...(v.manual ? { manual: true } : {}) };
}
// Історія змін запису: попередній вигляд і час правки, до 50 подій (найстаріша лишається).
export function change(old, act) {
  const h = [...(old.h || []), { at: Date.now(), start: old.start, ms: old.ms, note: old.note, ...(act ? { act } : {}) }];
  if (h.length > 50) h.splice(1, 1);
  return h;
}

// ——— Durable Object: методи для трьох видів сховищ ———
// «auth» — сесії й незавершені входи; «u:<sub>» — людина; «p:<id>» — проєкт.
export const AccountMethods = {
  // — сесії —
  async authPutState(state, v) { await this.ctx.storage.put("ls:" + state, { ...v, exp: Date.now() + 600e3 }); },
  async authTakeState(state) {
    const k = "ls:" + state, v = await this.ctx.storage.get(k);
    if (v) await this.ctx.storage.delete(k);
    return v && v.exp > Date.now() ? v : null;
  },
  async authPutSession(hash, v) { await this.ctx.storage.put("s:" + hash, { ...v, exp: Date.now() + DAYS * 864e5 }); },
  async authGetSession(hash) {
    const v = await this.ctx.storage.get("s:" + hash);
    if (v && v.exp > Date.now()) return v;
    if (v) await this.ctx.storage.delete("s:" + hash);
    return null;
  },
  async authDropSession(hash) { await this.ctx.storage.delete("s:" + hash); },
  // запрошення за поштою: пошта → [{pid, invite, name, owner}]
  async authAddInvite(email, inv) {
    const k = "inv:" + email, list = ((await this.ctx.storage.get(k)) || []).filter((x) => x.pid !== inv.pid);
    list.push(inv); await this.ctx.storage.put(k, list.slice(-50));
  },
  async authDropInvite(email, pid) {
    const k = "inv:" + email, list = ((await this.ctx.storage.get(k)) || []).filter((x) => x.pid !== pid);
    if (list.length) await this.ctx.storage.put(k, list); else await this.ctx.storage.delete(k);
  },
  async authInvites(email) { return (await this.ctx.storage.get("inv:" + email)) || []; },

  // — людина —
  async userGet(profile) {
    const S = this.ctx.storage;
    let p = await S.get("p");
    if (!p) { p = { ...profile, at: Date.now() }; await S.put({ p, s: cleanSettings({}), l: [] }); }
    else if (profile && (profile.name !== p.name || profile.email !== p.email)) { p = { ...p, name: profile.name, email: profile.email }; await S.put("p", p); }
    return { user: p, settings: (await S.get("s")) || cleanSettings({}), run: (await S.get("r")) || null, projects: (await S.get("l")) || [], imported: (await S.get("imp")) || [] };
  },
  async userPut({ settings, run }) {
    if (settings !== undefined) await this.ctx.storage.put("s", settings);
    if (run !== undefined) { if (run) await this.ctx.storage.put("r", run); else await this.ctx.storage.delete("r"); }
    return { ok: true };
  },
  async userLink(item) { // додати або оновити проєкт у списку людини
    const l = ((await this.ctx.storage.get("l")) || []).filter((x) => x.id !== item.id);
    if (!item.gone) l.push({ id: item.id, name: item.name, role: item.role, ...(item.arch ? { arch: true } : {}) });
    await this.ctx.storage.put("l", l.slice(-200));
    return l;
  },
  async userImported(key) { const k = (await this.ctx.storage.get("imp")) || []; if (!k.includes(key)) k.push(key); await this.ctx.storage.put("imp", k.slice(-20)); },
  async userWipe() { await this.ctx.storage.deleteAll(); },

  // — проєкт —
  async projCreate({ name, cur, rate, owner }) {
    const invite = newId();
    await this.ctx.storage.put({ t: { name, cur, def: rate, invite, owner: owner.sub, at: Date.now() }, ["m:" + owner.sub]: { name: owner.name, email: owner.email, role: "admin", rate, at: Date.now() } });
    return { invite };
  },
  async projPeek(invite) {
    const t = await this.ctx.storage.get("t");
    if (!t || t.arch || !invite || invite !== t.invite) return null;
    const boss = await this.ctx.storage.get("m:" + t.owner);
    return { name: t.name, owner: boss?.name || "" };
  },
  async projJoin(invite, who) {
    const S = this.ctx.storage, t = await S.get("t");
    if (!t || t.arch || !invite || invite !== t.invite) return { error: "invite" };
    const k = "m:" + who.sub, had = await S.get(k);
    if (had && !had.off) return { ok: true, name: t.name, role: had.role };
    if ([...(await S.list({ prefix: "m:" }))].filter(([, v]) => !v.off).length >= 100) return { error: "full" };
    await S.put(k, { ...(had || {}), name: who.name, email: who.email, role: "member", rate: had?.rate ?? t.def, at: had?.at || Date.now(), off: false });
    if (who.email) await S.delete("i:" + who.email.toLowerCase());
    return { ok: true, name: t.name, role: "member" };
  },
  async projMe(sub) {
    const S = this.ctx.storage, t = await S.get("t"), me = t && (await S.get("m:" + sub));
    return t && me && !me.off ? { t, me } : null;
  },
  // свій час: запис людини в проєкті, з історією змін для учасника
  async projPush(sub, ops) {
    const S = this.ctx.storage, t = await S.get("t"), me = t && (await S.get("m:" + sub));
    if (!me || me.off) return { error: "denied" };
    const admin = me.role === "admin";
    for (const [k, v] of ops) {
      const key = `x:${sub}:${k}`, old = await S.get(key);
      if (v === null) { if (admin) await S.delete(key); else if (old && !old.del) await S.put(key, { ...old, del: true, h: change(old, "del") }); continue; }
      if (t.arch && !old && v.start >= t.arch) continue; // закритий проєкт приймає лише записане до закриття
      const same = old && old.start === v.start && old.ms === v.ms, fresh = same && !old.note && Date.now() - old.at < 36e5;
      const h = !old || admin ? old?.h : old.del ? change(old, "back") : same && (old.note === v.note || fresh) ? old.h : change(old);
      await S.put(key, { ...v, rate: old ? old.rate : me.rate, at: old ? old.at : Date.now(), ...(h ? { h } : {}) });
    }
    return { ok: true };
  },
  async projOwn(sub, from, to) { // мої записи за період (для «Усі проєкти»)
    const S = this.ctx.storage, t = await S.get("t"), me = t && (await S.get("m:" + sub));
    if (!me) return null;
    const items = [];
    for (const [k, v] of await S.list({ prefix: `x:${sub}:` })) if (!v.del && v.start >= from && v.start < to) items.push({ k: k.split(":")[2], start: v.start, ms: v.ms, note: v.note, manual: !!v.manual, rate: v.rate });
    return { name: t.name, cur: t.cur, role: me.role, off: !!me.off, arch: !!t.arch, items };
  },
  async projReport(sub, from, to) {
    const S = this.ctx.storage, t = await S.get("t"), me = t && (await S.get("m:" + sub));
    if (!me || me.off) return { error: "denied" };
    const people = [...(await S.list({ prefix: "m:" }))].map(([k, v]) => ({ id: k.slice(2), ...v }));
    const all = [...(await S.list({ prefix: "x:" }))].map(([k, v]) => ({ m: k.split(":")[1], k: k.split(":")[2], ...v }));
    const inPer = all.filter((x) => x.start >= from && x.start < to);
    const base = { id: this.ctx.id?.name, name: t.name, cur: t.cur, arch: !!t.arch, role: me.role, owner: people.find((p) => p.id === t.owner)?.name || "" };
    if (me.role !== "admin") {
      // учасник: свої записи (ставку бачить лише керівник) + загальний час проєкту без імен і грошей
      return { ...base, items: inPer.filter((x) => x.m === sub && !x.del).map(({ k, start, ms, note, manual }) => ({ k, start, ms, note, manual: !!manual })), totalMs: inPer.filter((x) => !x.del).reduce((a, x) => a + x.ms, 0), people: people.filter((p) => !p.off).length };
    }
    const pending = [...(await S.list({ prefix: "i:" }))].map(([k, v]) => ({ email: k.slice(2), at: v.at }));
    const log = all.filter((x) => x.h?.some((e) => e.at >= from && e.at < to)).map(({ m, start, ms, note, h }) => ({ m, start, ms, note, h }));
    return { ...base, def: t.def, invite: t.invite, members: people.map(({ id, name, email, role, rate, off, at }) => ({ id, name, email, role, rate, off: !!off, at })), items: inPer.map(({ m, k, start, ms, note, manual, rate, del }) => ({ m, k, start, ms, note, manual: !!manual, rate, ...(del ? { del: true } : {}) })), log, pending };
  },
  async projOp(sub, b) {
    const S = this.ctx.storage, t = await S.get("t"), me = t && (await S.get("m:" + sub));
    if (!me || me.off) return { error: "denied" };
    if (b.op === "leave") {
      if (me.role === "admin") return { error: "owner" }; // керівник може закрити або видалити проєкт
      await S.put("m:" + sub, { ...me, off: true });
      return { ok: true, gone: true };
    }
    if (me.role !== "admin") return { error: "denied" };
    const who = b.m && b.m !== sub ? await S.get("m:" + b.m) : b.m === sub ? me : null;
    if (b.op === "rename" && b.name) t.name = b.name;
    else if (b.op === "def") t.def = b.rate;
    else if (b.op === "cur" && CUR.includes(b.cur)) t.cur = b.cur;
    else if (b.op === "invite") t.invite = newId();
    else if (b.op === "archive") t.arch = t.arch || Date.now();
    else if (b.op === "reopen") delete t.arch;
    else if (b.op === "rate" && who) {
      await S.put("m:" + b.m, { ...who, rate: b.rate });
      if (b.past) for (const [k, v] of await S.list({ prefix: `x:${b.m}:` })) await S.put(k, { ...v, rate: b.rate });
      return { ok: true };
    } else if (b.op === "remove" && who && who.role !== "admin") { await S.put("m:" + b.m, { ...who, off: true }); return { ok: true, removed: b.m }; }
    else if (b.op === "drop" && who && b.k) { const k = `x:${b.m}:${b.k}`; if ((await S.get(k))?.del) await S.delete(k); return { ok: true }; }
    else if (b.op === "mail" && b.email) { await S.put("i:" + b.email, { at: Date.now() }); return { ok: true, invite: t.invite, name: t.name, owner: me.name }; }
    else if (b.op === "unmail" && b.email) { await S.delete("i:" + b.email); return { ok: true }; }
    else if (b.op === "delete") {
      const members = [...(await S.list({ prefix: "m:" }))].map(([k]) => k.slice(2)), emails = [...(await S.list({ prefix: "i:" }))].map(([k]) => k.slice(2));
      await S.deleteAll();
      return { ok: true, deleted: true, members, emails };
    } else return { error: "bad_op" };
    await S.put("t", t);
    return { ok: true, name: t.name, arch: !!t.arch };
  },
};

export function opBody(v) {
  v = v && typeof v === "object" ? v : {};
  const email = str(v.email, 254).toLowerCase();
  return { op: str(v.op, 10), name: str(v.name, 60), m: SUB.test(v.m || "") ? v.m : "", k: ENTRY.test(String(v.k)) ? String(v.k) : "", rate: num(v.rate, 0, 1e6, 0), past: !!v.past, cur: str(v.cur, 3), email: EMAIL.test(email) ? email : "" };
}

// ——— Вхід і сесії ———
function readCookie(req) {
  const m = (req.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([A-Za-z0-9_-]{20,100})`));
  return m ? m[1] : null;
}
const cookie = (v, age) => `${COOKIE}=${v}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${age}; Secure`;
let jwks = { at: 0, v: null };
async function getJwks(issuer, force) {
  if (!force && jwks.v && Date.now() - jwks.at < 3600e3) return jwks.v;
  const r = await fetch(`${issuer}/.well-known/jwks.json`);
  if (!r.ok) throw new Error("jwks_" + r.status);
  jwks = { at: Date.now(), v: await r.json() };
  return jwks.v;
}
export function authConfig(env) {
  return readerAuthConfig({
    READER_ACCOUNTS_ENABLED: env.FICUS_ACCOUNTS_ENABLED, READER_AUTH_ISSUER: env.READER_AUTH_ISSUER,
    READER_OAUTH_CLIENT_ID: env.FICUS_OAUTH_CLIENT_ID, READER_OAUTH_CLIENT_SECRET: env.FICUS_OAUTH_CLIENT_SECRET, READER_OAUTH_REDIRECT_URI: env.FICUS_OAUTH_REDIRECT_URI,
  });
}
// Локальна перевірка без сервера входу: лише з FICUS_DEV_LOGIN=true (у wrangler.toml його немає, задається лише
// прапорцем --var під час wrangler dev) і лише поки справжній вхід вимкнено — на робочому сайті не спрацює.
// wrangler dev підставляє в адресу домен з routes, тому перевірка за hostname тут не допомагає.
const devLogin = (env) => env.FICUS_DEV_LOGIN === "true" && env.FICUS_ACCOUNTS_ENABLED !== "true";

export async function session(req, env) {
  const tok = readCookie(req);
  if (!tok) return null;
  return env.FICUS.get(env.FICUS.idFromName("auth")).authGetSession(await sha256b64url(tok));
}
async function startSession(env, who, ret) {
  const tok = randomToken();
  await env.FICUS.get(env.FICUS.idFromName("auth")).authPutSession(await sha256b64url(tok), who);
  return new Response(null, { status: 302, headers: { location: ret, "set-cookie": cookie(tok, DAYS * 86400), "cache-control": "no-store" } });
}

export async function handleAuth(req, env, url) {
  const auth = env.FICUS.get(env.FICUS.idFromName("auth"));
  if (url.pathname === "/auth/dev" && devLogin(env)) {
    const n = str(url.searchParams.get("u"), 20) || "tester";
    const hx = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(n))), (b) => b.toString(16).padStart(2, "0")).join("");
    const sub = `${hx.slice(0, 8)}-${hx.slice(8, 12)}-4${hx.slice(13, 16)}-8${hx.slice(17, 20)}-${hx.slice(20, 32)}`;
    return startSession(env, { sub, email: n + "@example.com", name: n[0].toUpperCase() + n.slice(1) }, safeReturnTo(url.searchParams.get("return")));
  }
  const cfg = authConfig(env);
  if (url.pathname === "/auth/login" && req.method === "GET") {
    if (!cfg.ready) return json({ error: "login_off" }, 503);
    const state = randomToken(), verifier = randomToken(48);
    await auth.authPutState(state, { verifier, ret: safeReturnTo(url.searchParams.get("return")) });
    return Response.redirect(await buildAuthorizeUrl(cfg, { state, codeVerifier: verifier }), 302);
  }
  if (url.pathname === "/auth/callback" && req.method === "GET") {
    const st = await auth.authTakeState(url.searchParams.get("state") || "");
    const code = url.searchParams.get("code");
    if (!cfg.ready || !st || !code) return Response.redirect(url.origin + "/?login=failed", 302);
    try {
      const idt = await exchangeCode(cfg, { code, codeVerifier: st.verifier });
      let who;
      try { who = await verifyIdToken(idt, cfg, () => getJwks(cfg.issuer)); } catch { who = await verifyIdToken(idt, cfg, () => getJwks(cfg.issuer, true)); }
      return startSession(env, { sub: who.sub, email: (who.email || "").toLowerCase(), name: who.name || (who.email || "").split("@")[0] || "Колега" }, st.ret);
    } catch (e) {
      console.error("ficus login", e.message);
      return Response.redirect(url.origin + "/?login=failed", 302);
    }
  }
  if (url.pathname === "/auth/logout" && req.method === "POST") {
    const tok = readCookie(req);
    if (tok) await auth.authDropSession(await sha256b64url(tok));
    return json({ ok: true }, 200, { "set-cookie": cookie("", 0) });
  }
  return null;
}

async function sendInvite(env, to, { name, owner, link }) {
  const from = env.FICUS_EMAIL_FROM || env.RESET_EMAIL_FROM;
  if (!env.RESEND_API_KEY || !from) return false;
  const html = `<p>${esc(owner)} запрошує вас до проєкту «${esc(name)}» у Редакційному фікусі — інструменті ПроМедіа для обліку робочого часу.</p>
<p><a href="${esc(link)}">Приєднатися до проєкту</a></p><p>Щоб приєднатися, увійдіть з акаунтом ПроМедіа. Якщо ви не чекали цього листа, просто проігноруйте його.</p>`;
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST", headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], subject: `Запрошення до проєкту «${name}»`, html }),
  }).catch(() => null);
  return !!(r && r.ok);
}

// ——— API з акаунтом ———
export async function handleApi(req, env, url, legacyRead) {
  const parts = url.pathname.split("/").filter(Boolean); // api, name, id, extra
  const name = parts[1];
  const accountRoutes = ["me", "projects", "join", "mine", "import", "leave-all"];
  if (!accountRoutes.includes(name)) return null;
  const me = await session(req, env);
  if (!me) return json({ error: "login", login: "/auth/login" }, 401);
  if (req.method !== "GET") {
    const o = req.headers.get("origin");
    if (o && o !== url.origin) return json({ error: "origin" }, 403);
  }
  let body = {};
  if (req.method === "POST" || req.method === "PUT") {
    const t = await req.text();
    if (t.length > 300000) return json({ error: "too_large" }, 413);
    try { body = JSON.parse(t || "{}") || {}; } catch { return json({ error: "bad_json" }, 400); }
  }
  const at = (k) => env.FICUS.get(env.FICUS.idFromName(k));
  const user = at("u:" + me.sub), auth = at("auth");
  const who = { sub: me.sub, email: me.email, name: me.name };
  const link = (pid, inv) => `${url.origin}/#join=${pid}.${inv}`;

  if (name === "me") {
    if (req.method === "GET") {
      const u = await user.userGet(who);
      return json({ ...u, invites: me.email ? await auth.authInvites(me.email) : [] });
    }
    if (req.method === "PUT") return json(await user.userPut({ ...(body.settings !== undefined ? { settings: cleanSettings(body.settings) } : {}), ...(body.run !== undefined ? { run: cleanRun(body.run) } : {}) }));
  }
  if (name === "projects" && !parts[2] && req.method === "POST") {
    const n = str(body.name, 60);
    if (!n) return json({ error: "bad_request" }, 400);
    const u = await user.userGet(who);
    if (u.projects.length >= 200) return json({ error: "full" }, 409);
    const pid = newId(), cur = CUR.includes(body.cur) ? body.cur : u.settings.cur, rate = num(body.rate, 0, 1e6, 0);
    const r = await at("p:" + pid).projCreate({ name: n, cur, rate, owner: who });
    await user.userLink({ id: pid, name: n, role: "admin" });
    return json({ id: pid, invite: r.invite, link: link(pid, r.invite) }, 201);
  }
  if (name === "projects" && PID.test(parts[2] || "")) {
    const pid = parts[2], proj = at("p:" + pid);
    const from = Number(url.searchParams.get("from")) || 0, to = Number(url.searchParams.get("to")) || 9e12;
    if (req.method === "GET" && !parts[3]) {
      const r = await proj.projReport(me.sub, from, to);
      if (r.error) { await user.userLink({ id: pid, gone: true }); return json(r, 403); }
      await user.userLink({ id: pid, name: r.name, role: r.role, arch: r.arch });
      return json({ ...r, id: pid, ...(r.invite ? { link: link(pid, r.invite) } : {}) });
    }
    if (req.method === "POST" && parts[3] === "entries") {
      if (!Array.isArray(body.ops) || !body.ops.length || body.ops.length > 200) return json({ error: "bad_ops" }, 400);
      const ops = body.ops.map((o) => (Array.isArray(o) && ENTRY.test(String(o[0])) ? [String(o[0]), cleanEntry(o[1])] : ["", undefined]));
      if (ops.some((o) => o[1] === undefined)) return json({ error: "bad_ops" }, 400);
      const r = await proj.projPush(me.sub, ops);
      return json(r, r.error ? 403 : 200);
    }
    if (req.method === "POST" && !parts[3]) {
      const b = opBody(body);
      if (!b.op) return json({ error: "bad_request" }, 400);
      if (b.op === "mail" && !b.email) return json({ error: "bad_email" }, 400);
      const r = await proj.projOp(me.sub, b);
      if (r.error) return json(r, r.error === "bad_op" ? 400 : 403);
      if (r.gone) await user.userLink({ id: pid, gone: true });
      if (r.name) await user.userLink({ id: pid, name: r.name, role: "admin", arch: r.arch });
      if (r.removed) await at("u:" + r.removed).userLink({ id: pid, gone: true });
      if (b.op === "mail") {
        const l = link(pid, r.invite);
        await auth.authAddInvite(b.email, { pid, invite: r.invite, name: r.name, owner: r.owner });
        const mailed = await sendInvite(env, b.email, { name: r.name, owner: r.owner, link: l });
        return json({ ok: true, mailed, link: l });
      }
      if (b.op === "unmail") await auth.authDropInvite(b.email, pid);
      if (r.deleted) {
        for (const m of r.members) await at("u:" + m).userLink({ id: pid, gone: true });
        for (const e of r.emails) await auth.authDropInvite(e, pid);
      }
      return json(r);
    }
  }
  if (name === "join") {
    const [pid, invite] = req.method === "GET" ? [url.searchParams.get("id"), url.searchParams.get("invite")] : [body.id, body.invite];
    if (!PID.test(pid || "") || !PID.test(invite || "")) return json({ error: "invite" }, 403);
    const proj = at("p:" + pid);
    if (req.method === "GET") { const r = await proj.projPeek(invite); return r ? json(r) : json({ error: "invite" }, 403); }
    const r = await proj.projJoin(invite, who);
    if (r.error) return json(r, r.error === "full" ? 409 : 403);
    await user.userLink({ id: pid, name: r.name, role: r.role });
    if (me.email) await auth.authDropInvite(me.email, pid);
    return json({ ok: true, id: pid, name: r.name });
  }
  if (name === "mine" && req.method === "GET") {
    const from = Number(url.searchParams.get("from")) || 0, to = Number(url.searchParams.get("to")) || 9e12;
    const u = await user.userGet(who), out = [];
    for (const p of u.projects) {
      const r = await at("p:" + p.id).projOwn(me.sub, from, to);
      if (r) out.push({ id: p.id, ...r });
    }
    return json({ projects: out });
  }
  if (name === "import" && req.method === "POST") {
    const key = str(body.key, 24);
    if (!/^[a-z0-9]{24}$/.test(key)) return json({ error: "bad_key" }, 400);
    const u = await user.userGet(who);
    if (u.imported.includes(key)) return json({ ok: true, already: true });
    const old = await legacyRead(key);
    if (!old || !old.docs) return json({ error: "not_found" }, 404);
    const st = old.docs.state || {}, olds = (st.projects || []).filter((p) => !p.team); // спільні проєкти лишаються за старим посиланням
    const entries = Object.entries(old.docs).filter(([k, v]) => ENTRY.test(k) && v && !v.test);
    const made = {};
    for (const p of olds) {
      if (!entries.some(([, v]) => v.pid === p.id)) continue;
      const pid = newId();
      await at("p:" + pid).projCreate({ name: p.name, cur: p.cur || st.cur || "₴", rate: p.rate || 0, owner: who });
      await user.userLink({ id: pid, name: p.name, role: "admin" });
      made[p.id] = pid;
    }
    let n = 0;
    for (const [oldPid, pid] of Object.entries(made)) {
      const ops = entries.filter(([, v]) => v.pid === oldPid).map(([k, v]) => [k, cleanEntry({ start: v.start, ms: v.ms, note: v.note, manual: v.manual })]);
      for (let i = 0; i < ops.length; i += 200) await at("p:" + pid).projPush(me.sub, ops.slice(i, i + 200));
      n += ops.length;
    }
    await user.userImported(key);
    return json({ ok: true, projects: Object.keys(made).length, entries: n, teams: (st.projects || []).filter((p) => p.team).length });
  }
  if (name === "leave-all" && req.method === "POST") {
    // «Видалити всі мої дані»: проєкти, де людина керівник, видаляються; її години як учасника лишаються в керівників.
    const u = await user.userGet(who);
    for (const p of u.projects) {
      const proj = at("p:" + p.id);
      if (p.role === "admin") {
        const r = await proj.projOp(me.sub, { op: "delete" });
        if (r.deleted) { for (const m of r.members) if (m !== me.sub) await at("u:" + m).userLink({ id: p.id, gone: true }); for (const e of r.emails) await auth.authDropInvite(e, p.id); }
      } else await proj.projOp(me.sub, { op: "leave" });
    }
    await user.userWipe();
    const tok = readCookie(req);
    if (tok) await auth.authDropSession(await sha256b64url(tok));
    return json({ ok: true }, 200, { "set-cookie": cookie("", 0) });
  }
  return json({ error: "not_found" }, 404);
}
