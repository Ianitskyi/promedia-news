// Захист входу в адмінку: ліміт спроб і скасування старих сесій після зміни пароля (01.01.2027).
import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { handleAuthRoute } from "../src/routes/auth.js";
import { handleAdminRoute } from "../src/routes/admin.js";
import { hashPassword, hashPasswordResetToken, createSessionToken, getCurrentUser } from "../src/lib/auth.js";

const PASSWORD = "correct-password";
const EMAIL = "ed@example.test";

async function setup() {
  const db = new DatabaseSync(":memory:");
  for (const f of ["0001_init.sql", "0005_add_password_reset_tokens.sql"]) {
    db.exec(readFileSync(new URL(`../migrations/${f}`, import.meta.url), "utf8"));
  }
  db.prepare("INSERT INTO users (email, password_hash, name, role) VALUES (?, ?, 'Ed', 'admin')").run(EMAIL, await hashPassword(PASSWORD));
  const DB = {
    prepare(sql) {
      let args = [];
      const stmt = {
        bind: (...a) => { args = a; return stmt; },
        first: async () => db.prepare(sql).get(...args) ?? null,
        run: async () => ({ meta: { changes: db.prepare(sql).run(...args).changes } })
      };
      return stmt;
    }
  };
  const env = { DB, AUTH_SECRET: "test-secret-test-secret-test-secret" };
  const call = (path, body, { ip = "203.0.113.1", cookie } = {}) => {
    const headers = { "CF-Connecting-IP": ip, "Content-Type": "application/json" };
    if (cookie) headers.Cookie = cookie;
    const url = new URL(`https://news.example${path}`);
    return handleAuthRoute(new Request(url, { method: "POST", headers, body: JSON.stringify(body) }), env, url);
  };
  const login = (password, opts = {}) => call("/api/auth/login", { email: opts.email || EMAIL, password }, opts);
  const whoami = (cookie) => getCurrentUser(new Request("https://news.example/", { headers: { Cookie: cookie } }), env);
  return { db, env, call, login, whoami };
}
const cookieOf = (res) => res.headers.get("Set-Cookie").split(";")[0];

test("після 10 невдалих спроб вхід з цієї адреси закрито навіть із правильним паролем, з іншої — відкрито", async () => {
  const { login, db } = await setup();
  for (let i = 0; i < 10; i++) assert.equal((await login("wrong-password")).status, 401);
  const blocked = await login(PASSWORD);
  assert.equal(blocked.status, 429);
  assert.ok(Number(blocked.headers.get("Retry-After")) > 0);
  assert.equal((await login(PASSWORD, { ip: "203.0.113.2" })).status, 200);
  const stored = JSON.stringify(db.prepare("SELECT key FROM login_attempts").all());
  assert.ok(!stored.includes(EMAIL) && !stored.includes("203.0.113"), "пошту й IP відкрито не зберігаємо");
  db.exec("UPDATE login_attempts SET expires_at = 1");
  assert.equal((await login(PASSWORD)).status, 200, "вікно минуло");
});

test("паралельні спроби не обходять ліміт; вдалий вхід обнуляє лічильник", async () => {
  const { login } = await setup();
  for (let i = 0; i < 9; i++) await login("wrong-password");
  assert.equal((await login(PASSWORD)).status, 200);
  const statuses = (await Promise.all(Array.from({ length: 15 }, () => login("wrong-password")))).map((r) => r.status);
  assert.equal(statuses.filter((s) => s === 401).length, 10);
});

test("перебір різних акаунтів з однієї адреси зупиняється", async () => {
  const { login } = await setup();
  const statuses = [];
  for (let i = 0; i < 41; i++) statuses.push((await login("wrong-password", { email: `u${i}@example.test` })).status);
  assert.equal(statuses[39], 401);
  assert.equal(statuses[40], 429);
});

test("зміна пароля скасовує інші сесії, а поточну оновлює", async () => {
  const { call, login, whoami } = await setup();
  const laptop = cookieOf(await login(PASSWORD));
  const phone = cookieOf(await login(PASSWORD));
  const user = await whoami(phone);
  assert.equal(user.email, EMAIL);
  assert.ok(!("password_hash" in user));
  const res = await call("/api/auth/change-password", { currentPassword: PASSWORD, newPassword: "another-password" }, { cookie: laptop });
  assert.equal(res.status, 200);
  assert.equal(await whoami(phone), null);
  assert.equal((await whoami(cookieOf(res))).email, EMAIL);
});

test("відновлення пароля скасовує старі сесії й працює попри ліміт входу", async () => {
  const { db, call, login, whoami } = await setup();
  const old = cookieOf(await login(PASSWORD));
  for (let i = 0; i < 11; i++) await login("wrong-password");
  db.prepare("INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES (1, ?, datetime('now', '+1 hour'))").run(await hashPasswordResetToken("reset-token"));
  const res = await call("/api/auth/password-reset/confirm", { token: "reset-token", password: "another-password" });
  assert.equal(res.status, 200);
  assert.equal(await whoami(old), null);
  assert.equal((await whoami(cookieOf(res))).email, EMAIL);
});

test("сесії старого зразка, без відбитка пароля, не діють", async () => {
  const { env, whoami } = await setup();
  assert.equal(await whoami(`pm_session=${await createSessionToken({ uid: 1, role: "admin" }, env.AUTH_SECRET)}`), null);
});

test("зміна власного пароля через сторінку користувачів лишає людину в системі", async () => {
  const { env, login, whoami } = await setup();
  const old = cookieOf(await login(PASSWORD));
  const url = new URL("https://news.example/api/admin/users/1");
  const res = await handleAdminRoute(new Request(url, { method: "PUT", headers: { Cookie: old }, body: JSON.stringify({ password: "another-password" }) }), env, url);
  assert.equal(res.status, 200);
  assert.equal(await whoami(old), null);
  assert.equal((await whoami(cookieOf(res))).email, EMAIL);
});
