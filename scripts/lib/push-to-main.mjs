// Комітить у main лише вказані файли й пушить їх, не чіпаючи поточної гілки.
//
// Навіщо (рішення Андрія Яніцького, 17.12.2026): editorial-review.mjs і record-review.mjs
// раніше робили `git push origin HEAD:main`. Якщо перевірку запускали з гілки preview/<slug>,
// у main разом із результатом перевірки потрапляла вся історія гілки — тобто непогоджена
// чернетка новини (main = публікація). Випадок: «Відкрилося передзамовлення на книжку
// Оксани Расулової про травму», 17.12.2026 — чернетка без перекладів опинилася в main.
//
// Тепер: якщо ми на main — як і раніше (коміт і push HEAD:main з rebase при конфлікті).
// Якщо ми на іншій гілці — коміт робиться в тимчасовій копії origin/main (git worktree),
// куди копіюються тільки ці файли; гілка отримує такий самий локальний коміт без пушу в main.
// Повертає SHA коміту, який лежить у main (його потребує Worker перевірки).
import { execFileSync } from "node:child_process";
import { mkdtempSync, mkdirSync, copyFileSync, rmSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";

const AUTHOR = "--author=Andrii Ianitskyi <info@promedia.report>";
const COMMITTER = ["-c", "user.name=Claude", "-c", "user.email=noreply@anthropic.com"];

export function currentBranch(cwd = ".") {
  return execFileSync("git", ["rev-parse", "--abbrev-ref", "HEAD"], { cwd, encoding: "utf8" }).trim();
}

// files — шляхи від кореня репозиторію; regenerate(cwd) — необов'язкова функція, що
// перебудовує похідні файли (напр. learning/LESSONS.md) у вказаній теці й повертає їхні шляхи.
export function commitFilesToMain(msg, files, { regenerate } = {}) {
  const git = (cwd, ...a) => execFileSync("git", a, { cwd, encoding: "utf8" }).trim();
  const commitIn = (cwd, list) => {
    git(cwd, "add", ...list);
    if (!git(cwd, "status", "--porcelain", "--", ...list)) return false;
    git(cwd, ...COMMITTER, "commit", AUTHOR, "-m", msg);
    return true;
  };

  if (currentBranch() === "main") {
    const list = regenerate ? [...files, ...regenerate(".")] : files;
    if (!commitIn(".", list)) return git(".", "rev-parse", "HEAD");
    for (let i = 0; i < 3; i++) {
      try { git(".", "-c", "push.negotiate=true", "push", "origin", "HEAD:main"); return git(".", "rev-parse", "HEAD"); }
      catch (e) { if (i === 2) throw e; git(".", "pull", "--rebase", "origin", "main"); }
    }
  }

  // Інша гілка: у main ідуть лише ці файли.
  commitIn(".", files); // локальна копія на гілці, без пушу
  const tmp = mkdtempSync(join(tmpdir(), "pm-main-"));
  try {
    git(".", "fetch", "--depth=50", "origin", "main");
    git(".", "worktree", "add", "--detach", tmp, "origin/main");
    for (const f of files) {
      mkdirSync(dirname(join(tmp, f)), { recursive: true });
      copyFileSync(f, join(tmp, f));
    }
    const list = regenerate ? [...files, ...regenerate(tmp)] : files;
    if (!commitIn(tmp, list)) return git(tmp, "rev-parse", "HEAD");
    for (let i = 0; i < 3; i++) {
      try { git(tmp, "-c", "push.negotiate=true", "push", "origin", "HEAD:main"); return git(tmp, "rev-parse", "HEAD"); }
      catch (e) {
        if (i === 2) throw e;
        git(tmp, "fetch", "--depth=50", "origin", "main");
        git(tmp, "rebase", "origin/main");
      }
    }
  } finally {
    try { git(".", "worktree", "remove", "--force", tmp); } catch {}
    if (existsSync(tmp)) rmSync(tmp, { recursive: true, force: true });
  }
}
