import test from "node:test";
import assert from "node:assert/strict";
import { DatabaseSync } from "node:sqlite";
import { handleLiveRoute, renderStatus } from "../src/routes/live.js";
import { callLiveTool, LIVE_TOOLS } from "../pulse/live.js";
import { autoLanguageTarget } from "../src/lib/autoLanguage.js";
import { getStream } from "../src/lib/liveStore.js";

function d1() {
  const sql = new DatabaseSync(":memory:");
  const prepare = (q, args = []) => ({
    bind: (...a) => prepare(q, a),
    first: async () => sql.prepare(q).get(...args) ?? null,
    all: async () => ({ results: sql.prepare(q).all(...args) }),
    run: async () => ({ meta: { changes: Number(sql.prepare(q).run(...args).changes) } })
  });
  return { prepare, batch: async (list) => { for (const s of list) await s.run(); } };
}
async function setup() {
  const files = new Map();
  const env = { DB: d1(), IMAGES: { put: async (k, v) => files.set(k, v) } };
  const call = (name, args = {}) => callLiveTool(env.DB, name, args);
  const get = (path, init) => { const u = new URL(path, "https://news.promedia.report"); return handleLiveRoute(new Request(u, init), env, u); };
  const s = await call("live_start", { slug: "forum", title: "Форум", summary: ["Перше"] });
  return { env, files, call, get, url: s.url };
}

test("трансляція закрита: без ключа або з чужим ключем — 404", async () => {
  const { get, url } = await setup();
  assert.equal((await get("/live/forum")).status, 404);
  assert.equal((await get("/api/live/forum?k=" + "0".repeat(32))).status, 404);
  assert.equal((await get("/live/nema?k=1")).status, 404);
  const ok = await get(url);
  assert.equal(ok.status, 200);
  assert.match(ok.headers.get("X-Robots-Tag"), /noindex/);
  assert.match(ok.headers.get("Cache-Control"), /no-store/);
  assert.doesNotMatch(await ok.text(), /analytics/);
});

test("поки таблиць немає — 404, а не помилка сайту", async () => {
  const u = new URL("https://news.promedia.report/live/x?k=1");
  assert.equal((await handleLiveRoute(new Request(u), { DB: d1() }, u)).status, 404);
});

test("запис: повтор не дублює, HTML екранується, нове зверху", async () => {
  const { call, get, url } = await setup();
  const a = await call("live_post", { stream: "forum", request_id: "1", author: "А", text: "<script>x</script>" });
  const again = await call("live_post", { stream: "forum", request_id: "1", author: "А", text: "інше" });
  assert.equal(again.entry_id, a.entry_id);
  assert.equal(again.duplicate, true);
  const b = await call("live_post", { stream: "forum", request_id: "2", author: "А", text: "друге" });
  const html = await (await get(url)).text();
  assert.ok(html.includes("&lt;script&gt;x"));
  assert.ok(html.indexOf(`id="e${b.entry_id}"`) < html.indexOf(`id="e${a.entry_id}"`));
});

test("контекст, виправлення й видалення", async () => {
  const { call, get, url } = await setup();
  const { entry_id } = await call("live_post", { stream: "forum", request_id: "1", author: "А", text: "текст" });
  await call("live_edit", { stream: "forum", entry_id, context: "Довідка", correction: "Виправлено о 15:40" });
  const html = await (await get(url)).text();
  for (const part of ["текст", "Довідка", "Виправлено о 15:40"]) assert.ok(html.includes(part));
  await call("live_edit", { stream: "forum", entry_id, remove: true });
  assert.ok(!(await (await get(url)).text()).includes("Довідка"));
});

test("після завершення записи не приймаються, позначка зникає; за 2 години тиші — теж", async () => {
  const { env, call } = await setup();
  const s = await getStream(env.DB, "forum");
  assert.match(renderStatus(s), /Наживо/);
  assert.doesNotMatch(renderStatus(s, Date.now() + 2.1 * 3600_000), /Наживо/);
  await call("live_finish", { stream: "forum" });
  assert.match(renderStatus(await getStream(env.DB, "forum")), /завершено/);
  await assert.rejects(call("live_post", { stream: "forum", request_id: "9", author: "А", text: "т" }), /завершено/);
});

test("фото: одноразовий токен, лише справжнє зображення, лише своя адреса", async () => {
  const { files, call, get } = await setup();
  const grant = () => call("live_photo_upload", { stream: "forum", content_type: "image/jpeg" });
  const send = (g, body) => get("/api/live/photo", { method: "POST", headers: g.headers, body });
  const jpg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const g = await grant();
  assert.equal((await send(g, jpg)).status, 200);
  assert.equal((await send(g, jpg)).status, 401);
  assert.equal((await send(await grant(), "<html>")).status, 415);
  assert.equal(files.size, 1);
  const post = (photo_url, extra) => call("live_post", { stream: "forum", request_id: photo_url, author: "А", photo_url, ...extra });
  await assert.rejects(post(g.photo_url), /photo_alt/);
  await assert.rejects(post("https://evil.example/a.jpg", { photo_alt: "а", photo_caption: "б" }), /photo_url/);
  await post(g.photo_url, { photo_alt: "Зала", photo_caption: "Фото: ПроМедіа" });
});

test("оновлення: без змін — коротка відповідь, після запису — нова версія", async () => {
  const { call, get, url } = await setup();
  const api = url.replace("/live/", "/api/live/");
  const { version } = await (await get(api)).json();
  assert.equal((await (await get(`${api}&v=${version}`)).json()).entries, undefined);
  await call("live_post", { stream: "forum", request_id: "1", author: "А", text: "нове" });
  assert.match((await (await get(`${api}&v=${version}`)).json()).entries, /нове/);
});

test("трансляцію не перекидає на іншу мову; лише live_status — інструмент читання", () => {
  const u = new URL("https://news.promedia.report/live/forum?k=1");
  assert.equal(autoLanguageTarget(new Request(u, { headers: { "Accept-Language": "en", "User-Agent": "Mozilla/5.0" } }), u, ["uk", "en"]), null);
  assert.deepEqual(LIVE_TOOLS.filter((t) => t.annotations.readOnlyHint).map((t) => t.name), ["live_status"]);
});
