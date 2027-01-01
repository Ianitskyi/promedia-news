import test from "node:test";
import assert from "node:assert/strict";
import { approvalContent, fingerprints, compareFingerprints, looseText, signApproval, verifyApproval, wordDiff, changedFields } from "../src/lib/approval.js";
import { approvalState } from "../src/routes/approval.js";
import { lintArticle } from "../src/lib/articleLint.js";

const base = {
  slug: "test-news",
  title: "Сайт ProMedia оновив редакційні стандарти",
  excerpt: "Коротко про головне.",
  bodyMd: "Перший абзац «новини» — коротко.\n\nДругий абзац з ==однією фразою==.\n\n---\n\n*Картка. Зображення: ProMedia.*\n\n*Цей текст згенеровано автоматично за технічним завданням ГО «ПроМедіа».*",
  tags: ["Новини", "ProMedia"],
  titleEn: "x", cardStyle: "auto", revision: "v1",
  cover: { url: "/img/news/a.png", licence: "власне зображення ProMedia", caption: { uk: "Зображення: ProMedia." } }
};
const fp = (a, h = "h1") => fingerprints(approvalContent(a, h));

test("translations, tags and service fields are outside the fingerprint", async () => {
  const a = await fp(base);
  const b = await fp({ ...base, titleEn: "other", tags: ["Інше"], cardStyle: "hero", revision: "v2", bodyMdEn: "changed" });
  assert.equal(compareFingerprints(b, a), "exact");
});

test("whitespace, quotes, dashes, apostrophes and case are minor", async () => {
  const a = await fp(base);
  const b = await fp({ ...base, title: "сайт ProMedia  оновив редакційні стандарти", bodyMd: base.bodyMd.replace("«новини»", "\"новини\"").replace(" — ", " - ") });
  assert.equal(compareFingerprints(b, a), "minor");
  assert.equal(looseText("п’ять"), looseText("п'ять"));
});

test("changed words, numbers or cover need a new approval", async () => {
  const a = await fp(base);
  assert.equal(compareFingerprints(await fp({ ...base, bodyMd: base.bodyMd.replace("Перший", "Третій") }), a), "none");
  assert.equal(compareFingerprints(await fp({ ...base, excerpt: "Коротко про головне 2." }), a), "none");
  assert.equal(compareFingerprints(await fp(base, "h2"), a), "none");
  assert.equal(compareFingerprints(await fp({ ...base, cover: { ...base.cover, url: "/img/news/b.png" } }), a), "none");
});

test("approval signature cannot be forged without AUTH_SECRET", async () => {
  const row = { slug: "s", decision: "approved", fp_exact: "a".repeat(64), fp_loose: "b".repeat(64), user_id: 1, created_at: "2026-12-02T10:00:00Z" };
  row.signature = await signApproval(row, "secret-1");
  assert.equal(await verifyApproval(row, "secret-1"), true);
  assert.equal(await verifyApproval(row, "secret-2"), false);
  assert.equal(await verifyApproval({ ...row, fp_exact: "c".repeat(64) }, "secret-1"), false);
});

test("approval state: latest «Правки» revokes an earlier approval", () => {
  const cur = { exact: "e", loose: "l" };
  const approved = { decision: "approved", fp_exact: "e", fp_loose: "l" };
  assert.equal(approvalState([], cur).state, "none");
  assert.equal(approvalState([approved], cur).state, "approved");
  assert.equal(approvalState([{ decision: "changes" }, approved], cur).state, "changes_requested");
  assert.equal(approvalState([approved], { exact: "x", loose: "l" }).state, "minor");
  assert.equal(approvalState([approved], { exact: "x", loose: "y" }).state, "changed");
});

test("word diff shows only what changed", () => {
  const d = wordDiff("Один два три чотири", "Один два п'ять чотири");
  assert.deepEqual(d.ops.filter(o => o.op !== "same").map(o => o.op + ":" + o.text), ["del:три", "add:п'ять"]);
  assert.deepEqual(changedFields({ title: "a", bodyMd: "b" }, { title: "a", bodyMd: "c" }), ["bodyMd"]);
});

test("linter: clean news passes", () => {
  const r = lintArticle(base);
  assert.equal(r.ok, true, JSON.stringify(r.issues));
});

test("linter: forbidden patterns and structure", () => {
  const bad = {
    ...base,
    title: "Новина: заголовок",
    excerpt: "",
    bodyMd: "Джерело https://uk.wikipedia.org/wiki/X. А. Петренко сказав про кримсько-татарську мову. Російські правоохоронці затримали.\n\nБез маркера.",
    tags: ["Новини", "зовсім новий тег без перекладу"],
    cardStyle: "hero",
    cover: { url: "/img/news/a.png" }
  };
  const rules = new Set(lintArticle(bad).issues.map(i => i.rule));
  for (const rule of ["title-colon", "excerpt", "wikipedia", "initials", "crimean-tatar-hyphen", "law-enforcement-russia", "highlight", "tech-notes", "tag-translation", "hero", "cover-licence"]) {
    assert.ok(rules.has(rule), rule);
  }
  assert.equal(lintArticle({ ...bad, tags: ["Статті"] }).issues.some(i => i.rule === "title-colon"), false);
});

test("linter: exceptions need a reason and are reported", () => {
  const a = { ...base, bodyMd: base.bodyMd.replace("Другий", "Див. https://en.wikipedia.org/wiki/Wikipedia. Другий") };
  assert.equal(lintArticle(a).ok, false);
  const withWhy = lintArticle({ ...a, lintExceptions: [{ rule: "wikipedia", why: "Вікіпедія — тема новини" }] });
  assert.equal(withWhy.ok, true);
  assert.deepEqual(withWhy.excepted, [{ rule: "wikipedia", why: "Вікіпедія — тема новини" }]);
  assert.equal(lintArticle({ ...a, lintExceptions: [{ rule: "wikipedia" }] }).ok, false);
});

test("audit: published page matches the approved snapshot, with minor fixes and filled placeholders", async () => {
  const { publishedMismatches, textMatches } = await import("../src/lib/approvalAudit.js");
  const snap = approvalContent({ ...base, cover: { url: "/img/news/a.png", caption: { uk: "Фото: ⟦АВТОР⟧, ⟦ЛІЦЕНЗІЯ⟧." } } }, "h");
  const row = { title: base.title, excerpt: base.excerpt, body_md: base.bodyMd.replace("«новини»", "\"новини\""), cover_image_url: "/img/news/a.png",
    cover_crop_data: JSON.stringify({ caption: { uk: "Фото: Іван Петренко, CC BY 4.0." } }) };
  assert.deepEqual(publishedMismatches(snap, row), []);
  assert.deepEqual(publishedMismatches(snap, { ...row, body_md: row.body_md.replace("Перший", "Інший"), cover_image_url: "/img/news/b.png" }), ["bodyMd", "cover"]);
  assert.equal(textMatches("Фото: ⟦АВТОР⟧.", "Фото: Хтось інший."), true);
  assert.equal(textMatches("Фото: ⟦АВТОР⟧.", "Ілюстрація: Хтось."), false);
});

test("лінтер: латинські назви в лапках", () => {
  const ok = lintArticle({ ...base, bodyMd: base.bodyMd.replace(/^/, "Книжка Immediacy, or The Style of Too Late Capitalism і газета «Рада». ") });
  assert.ok(!ok.issues.some(i => i.rule === "latin-in-quotes"));
  const bad = lintArticle({ ...base, bodyMd: base.bodyMd.replace(/^/, "Книжка «Immediacy» вийшла. ") });
  assert.ok(bad.issues.some(i => i.rule === "latin-in-quotes"));
});

test("preview shows a chart that exists only on the draft branch, sandboxed", async () => {
  const { inlineDraftEmbeds } = await import("../src/routes/approval.js");
  const page = '<body><iframe class="article-embed-frame" src="/embeds/a-b.html" title="x"></iframe></body>';
  const out = await inlineDraftEmbeds(page, async () => '<html><head></head><p title="q">$& ok</p></html>');
  assert.match(out, /sandbox="allow-scripts" srcdoc="/);
  assert.doesNotMatch(out, /allow-same-origin|src="\/embeds/);
  assert.match(out, /&lt;p title=&quot;q&quot;&gt;\$&amp; ok/);
  assert.equal(await inlineDraftEmbeds(page, async () => null), page);
});
