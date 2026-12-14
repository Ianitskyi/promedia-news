import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { deleteReaderAccount, purgeReaderData, DELETED_AUTHOR_LABEL } from "../src/lib/readers.js";

function d1() {
  const db = new DatabaseSync(":memory:");
  db.exec("PRAGMA foreign_keys = ON;");
  db.exec(readFileSync(new URL("../migrations/0001_init.sql", import.meta.url), "utf8"));
  db.exec(readFileSync(new URL("../migrations/0041_reader_accounts.sql", import.meta.url), "utf8"));
  const wrap = (sql) => {
    let args = [];
    const stmt = {
      bind: (...a) => { args = a; return stmt; },
      first: async () => db.prepare(sql).get(...args) ?? null,
      all: async () => ({ results: db.prepare(sql).all(...args) }),
      run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: r.changes } }; },
    };
    return stmt;
  };
  return { raw: db, prepare: wrap };
}

const R = "8f2b6a3c-1d4e-4f5a-9b6c-7d8e9f0a1b2c";

function seed() {
  const DB = d1();
  DB.raw.exec(`INSERT INTO users (email, password_hash, name, role) VALUES ('ed@example.test','x','Ed','admin');
    INSERT INTO articles (slug, title, body_md, status, author_id) VALUES ('a1','T','B','published',1);
    INSERT INTO readers (id, display_name, email) VALUES ('${R}','Оля','o@example.test');
    INSERT INTO comments (article_id, reader_id, body, status, moderated_at) VALUES
      (1,'${R}','лишається','approved',datetime('now','-90 days')),
      (1,'${R}','старий відхилений','rejected',datetime('now','-31 days')),
      (1,'${R}','свіжий відхилений','rejected',datetime('now','-5 days')),
      (1,'${R}','старий видалений','removed',datetime('now','-40 days'));
    INSERT INTO reader_coins (reader_id, kind, ref, amount) VALUES ('${R}','comment_approved','comment:1',10);`);
  return DB;
}

test("purge removes rejected/removed comments older than a month only", async () => {
  const DB = seed();
  DB.raw.exec(`INSERT INTO comment_reports (comment_id, reason, resolved_at) VALUES (1,'spam',datetime('now','-31 days')), (1,'spam',NULL), (1,'abuse',datetime('now','-2 days'));`);
  const n = await purgeReaderData(DB);
  assert.equal(n, 2);
  const left = DB.raw.prepare(`SELECT body FROM comments ORDER BY id`).all().map((r) => r.body);
  assert.deepEqual(left, ["лишається", "свіжий відхилений"]);
  assert.equal(DB.raw.prepare(`SELECT COUNT(*) n FROM comment_reports`).get().n, 2);
});

test("deleting an account keeps comments without a name", async () => {
  const DB = seed();
  assert.equal(await deleteReaderAccount(DB, R), true);
  assert.equal(DB.raw.prepare(`SELECT COUNT(*) n FROM readers`).get().n, 0);
  assert.equal(DB.raw.prepare(`SELECT COUNT(*) n FROM reader_coins`).get().n, 0);
  const rows = DB.raw.prepare(`SELECT reader_id, COALESCE((SELECT display_name FROM readers r WHERE r.id = c.reader_id), '${DELETED_AUTHOR_LABEL}') AS author FROM comments c`).all();
  assert.equal(rows.length, 4);
  assert.ok(rows.every((r) => r.reader_id === null && r.author === "Автор видалив свій акаунт"));
});

test("deleting an account with deleteComments removes the texts too", async () => {
  const DB = seed();
  await deleteReaderAccount(DB, R, { deleteComments: true });
  assert.equal(DB.raw.prepare(`SELECT COUNT(*) n FROM comments`).get().n, 0);
});
