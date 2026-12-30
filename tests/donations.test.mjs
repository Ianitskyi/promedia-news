import test from "node:test";
import assert from "node:assert/strict";
import crypto from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { readFileSync } from "node:fs";
import { recordPayment, runDonationJobs, callbackSignatureOk, buildEmail, addMonths, handleDonationPages } from "../src/lib/donations.js";

// Невелика обгортка node:sqlite під інтерфейс D1.
function d1() {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(new URL("../migrations/0046_donations.sql", import.meta.url), "utf8"));
  const stmt = (sql, args = []) => ({
    bind: (...a) => stmt(sql, a),
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: r.changes } }; }
  });
  return { prepare: (sql) => stmt(sql), raw: db };
}

test("addMonths тримає кінець місяця", () => {
  assert.equal(addMonths("2026-01-31", 1), "2026-02-28");
  assert.equal(addMonths("2026-12-29", 1), "2027-01-29");
});

test("підпис callback", () => {
  const b = { merchantAccount: "m", orderReference: "R", amount: 500, currency: "UAH", authCode: "1", cardPan: "41****11", transactionStatus: "Approved", reasonCode: 1100 };
  b.merchantSignature = crypto.createHmac("md5", "s").update("m;R;500;UAH;1;41****11;Approved;1100").digest("hex");
  assert.ok(callbackSignatureOk(b, "s"));
  assert.ok(!callbackSignatureOk({ ...b, amount: 1 }, "s"));
});

test("життєвий цикл щомісячного донора: старт, нагадування, пропуск, листи-повернення", async () => {
  const db = d1();
  const sent = [];
  const send = async (env, to, mail) => { sent.push({ to, subject: mail.subject, html: mail.html }); return true; };
  const env = { DB: db };

  await recordPayment(db, { orderReference: "PMDM-uk-1-a", email: "Donor@Example.org", amount: 500, transactionStatus: "Approved" }, "2027-01-10");
  let sub = db.raw.prepare("SELECT * FROM donation_subs").get();
  assert.equal(sub.email, "donor@example.org");
  assert.equal(sub.next_charge, "2027-02-10");

  // разовий платіж підписки не створює
  await recordPayment(db, { orderReference: "PMD-uk-2-b", email: "x@example.org", amount: 1000, transactionStatus: "Approved" }, "2027-01-10");
  assert.equal(db.raw.prepare("SELECT count(*) c FROM donation_subs").get().c, 1);

  // за 3 дні — нагадування, лише один раз
  await runDonationJobs(env, Date.parse("2027-02-07T03:17:00Z"), send);
  await runDonationJobs(env, Date.parse("2027-02-07T03:17:00Z"), send);
  assert.equal(sent.length, 1);
  assert.match(sent[0].subject, /10\.02\.2027/);

  // наступне списання з іншим номером замовлення знаходиться за поштою й сумою
  await recordPayment(db, { orderReference: "WFP-REG-777", email: "donor@example.org", amount: 500, transactionStatus: "Approved" }, "2027-02-10");
  sub = db.raw.prepare("SELECT * FROM donation_subs").get();
  assert.equal(sub.next_charge, "2027-03-10");

  // березневе списання не прийшло → «картка?» → «що зробити краще?» → прощальний лист
  sent.length = 0;
  await runDonationJobs(env, Date.parse("2027-03-16T03:17:00Z"), send);
  await runDonationJobs(env, Date.parse("2027-03-17T03:17:00Z"), send);
  assert.equal(sent.length, 1);
  assert.match(sent[0].subject, /не пройшла/);
  assert.match(sent[0].html, /support\/#donate-monthly/);
  await runDonationJobs(env, Date.parse("2027-03-30T03:17:00Z"), send);
  assert.equal(sent[1].subject, "Лист від голови ПроМедіа");
  assert.match(sent[1].html, /Андрій Яніцький, голова правління/);

  // донор натиснув «фінансово складно»
  sub = db.raw.prepare("SELECT * FROM donation_subs").get();
  const res = await handleDonationPages(new Request(`https://news.promedia.report/donate/feedback?t=${sub.token}&r=money`), env, new URL(`https://news.promedia.report/donate/feedback?t=${sub.token}&r=money`));
  assert.equal(res.status, 200);
  await runDonationJobs(env, Date.parse("2027-04-21T03:17:00Z"), send);
  assert.equal(sent.length, 3);
  assert.match(sent[2].html, /t\.me\/promedia_report/);
  await runDonationJobs(env, Date.parse("2027-06-01T03:17:00Z"), send);
  assert.equal(sent.length, 3, "після прощального листа більше не пишемо");
  assert.equal(db.raw.prepare("SELECT status FROM donation_subs").get().status, "ended");
});

test("відписка від листів — лише кнопкою, і листи припиняються", async () => {
  const db = d1();
  const env = { DB: db };
  await recordPayment(db, { orderReference: "PMDM-en-1-a", email: "a@example.org", amount: 1000, transactionStatus: "Approved" }, "2027-01-10");
  const { token, lang } = db.raw.prepare("SELECT token, lang FROM donation_subs").get();
  assert.equal(lang, "en");
  const u = `https://news.promedia.report/donate/emails-off?t=${token}`;
  await handleDonationPages(new Request(u), env, new URL(u));
  assert.equal(db.raw.prepare("SELECT emails_off FROM donation_subs").get().emails_off, 0);
  await handleDonationPages(new Request(u, { method: "POST" }), env, new URL(u));
  assert.equal(db.raw.prepare("SELECT emails_off FROM donation_subs").get().emails_off, 1);
  const sent = [];
  await runDonationJobs(env, Date.parse("2027-02-07T03:17:00Z"), async (e, to, m) => { sent.push(m); return true; });
  assert.equal(sent.length, 0);
});

test("листи англійською мають відписку й не містять неекранованих даних", () => {
  const m = buildEmail("ask", { lang: "en", amount: 500, token: "a".repeat(36) });
  assert.match(m.html, /emails-off\?t=a{36}/);
  assert.match(m.html, /I can&#39;t see where the money goes/);
});

test("лист-подяка новому підписнику: дата, відписка будь-коли", () => {
  const m = buildEmail("welcome", { lang: "uk", amount: 500, token: "b".repeat(36), next_charge: "2027-01-30" });
  assert.match(m.subject, /Дякуємо/);
  assert.match(m.html, /30\.01\.2027/);
  assert.match(m.html, /Скасувати підписку можна будь-коли/);
  assert.match(m.html, /emails-off\?t=b{36}/);
});

test("recordPayment позначає нову підписку", async () => {
  const db = d1();
  const r1 = await recordPayment(db, { orderReference: "PMDM-uk-9-z", email: "n@example.org", amount: 500, transactionStatus: "Approved" }, "2027-01-10");
  assert.equal(r1.isNew, true);
  const r2 = await recordPayment(db, { orderReference: "PMDM-uk-9-z", email: "n@example.org", amount: 500, transactionStatus: "Approved" }, "2027-01-10");
  assert.equal(r2.isNew, false);
});

test("річний донор: наступне списання через рік, листи про «щороку»", async () => {
  const db = d1();
  await recordPayment(db, { orderReference: "PMDY-uk-1-a", email: "y@example.org", amount: 10000, transactionStatus: "Approved" }, "2027-01-10");
  const sub = db.raw.prepare("SELECT * FROM donation_subs").get();
  assert.equal(sub.next_charge, "2028-01-10");
  const m = buildEmail("welcome", sub);
  assert.match(m.subject, /щороку/);
  assert.match(m.html, /на рік/);
  assert.doesNotMatch(m.html, /щомісячн/);
});
