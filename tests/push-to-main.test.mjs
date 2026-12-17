// Перевірка: запуск перевірки з гілки preview/<slug> не тягне чернетку гілки в main (17.12.2026).
import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { mkdtempSync, writeFileSync, mkdirSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { commitFilesToMain } from "../scripts/lib/push-to-main.mjs";

const sh = (cwd, ...a) => execFileSync("git", a, { cwd, encoding: "utf8" }).trim();

function setup() {
  const root = mkdtempSync(join(tmpdir(), "pm-push-test-"));
  const origin = join(root, "origin.git");
  const work = join(root, "work");
  sh(root, "init", "-q", "--bare", "-b", "main", origin);
  sh(root, "clone", "-q", origin, work);
  sh(work, "config", "user.name", "Test"); sh(work, "config", "user.email", "t@example.com");
  writeFileSync(join(work, "README.md"), "x\n");
  sh(work, "add", "README.md"); sh(work, "commit", "-q", "-m", "init"); sh(work, "push", "-q", "origin", "HEAD:main");
  return { origin, work };
}

test("з гілки preview у main потрапляють лише файли перевірки", () => {
  const { origin, work } = setup();
  const cwd = process.cwd();
  try {
    process.chdir(work);
    sh(work, "checkout", "-q", "-b", "preview/draft");
    mkdirSync("content/articles", { recursive: true });
    writeFileSync("content/articles/draft.json", "{}\n");
    sh(work, "add", "."); sh(work, "commit", "-q", "-m", "draft");
    mkdirSync("reviews/results", { recursive: true });
    writeFileSync("reviews/results/draft-p1.json", "{}\n");
    const sha = commitFilesToMain("review", ["reviews/results/draft-p1.json"]);
    const files = sh(origin, "ls-tree", "-r", "--name-only", "main").split("\n");
    assert.ok(files.includes("reviews/results/draft-p1.json"));
    assert.ok(!files.includes("content/articles/draft.json"), "чернетка не має потрапити в main");
    assert.equal(sh(origin, "rev-parse", "main"), sha);
    assert.equal(sh(work, "rev-parse", "--abbrev-ref", "HEAD"), "preview/draft");
    assert.equal(sh(work, "status", "--porcelain"), "");
  } finally { process.chdir(cwd); }
});

test("на main поводиться як раніше", () => {
  const { origin, work } = setup();
  const cwd = process.cwd();
  try {
    process.chdir(work);
    mkdirSync("reviews/results", { recursive: true });
    writeFileSync("reviews/results/a-p1.json", "{}\n");
    const sha = commitFilesToMain("review", ["reviews/results/a-p1.json"]);
    assert.equal(sh(origin, "rev-parse", "main"), sha);
    assert.equal(sh(work, "rev-parse", "HEAD"), sha);
  } finally { process.chdir(cwd); }
});
