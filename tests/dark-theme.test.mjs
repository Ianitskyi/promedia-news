import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { THEME_BOOT, withThemeBoot } from "../src/lib/themeBoot.js";

const root = new URL("../", import.meta.url);
const read = p => readFileSync(new URL(p, root), "utf8");

test("every static page with the shared header has the same theme line", () => {
  for (const dir of ["main-site/static", "hubs-site", "about-site/public", "breaking-site/public"]) {
    for (const f of readdirSync(new URL(dir + "/", root), { recursive: true })) {
      if (!f.endsWith(".html")) continue;
      const html = read(`${dir}/${f}`);
      if (html.includes("promedia-global-shell.js")) assert.ok(html.includes(THEME_BOOT + "</head>"), `${dir}/${f}: додайте рядок теми з src/lib/themeBoot.js перед </head>`);
    }
  }
});

test("worker pages get the theme line once; other responses stay untouched", async () => {
  const page = () => new Response("<html><head></head><body></body></html>", { headers: { "Content-Type": "text/html; charset=utf-8" } });
  const once = await withThemeBoot(page());
  const twice = await (await withThemeBoot(once)).text();
  assert.equal(twice.split("promedia-theme.js").length, 2);
  const json = new Response("{}", { headers: { "Content-Type": "application/json" } });
  assert.equal(await withThemeBoot(json), json);
  assert.equal(await withThemeBoot(null), null);
});

test("dark palette keeps text readable and the brand orange unchanged", () => {
  const el = { setAttribute() {}, removeAttribute() {} };
  const document = { documentElement: el, cookie: "", addEventListener() {}, dispatchEvent() {}, styleSheets: [] };
  const window = { location: { hostname: "news.promedia.report", protocol: "https:" }, addEventListener() {} };
  runInNewContext(read("public/js/promedia-theme.js"), { window, document, WeakMap, Promise, CustomEvent: class {} });
  const { convert, isDark } = window.PMTheme;
  assert.equal(isDark(), false, "the site is light by default");
  const lum = s => { const f = v => (v /= 255) <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4; const [r, g, b] = s.match(/\d+/g).map(Number); return .2126 * f(r) + .7152 * f(g) + .0722 * f(b); };
  const card = convert("#ffffff", "bg");
  for (const c of ["#0d0c5c", "#15142f", "#66667d", "#9a5b00", "#14713e", "#000"]) {
    const ratio = (lum(convert(c, "fg")) + .05) / (lum(card) + .05);
    assert.ok(ratio >= 4.5, `${c}: ${ratio.toFixed(2)}`);
  }
  assert.equal(convert("#ffac33", "bg"), null);
});
