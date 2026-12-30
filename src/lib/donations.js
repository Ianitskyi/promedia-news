// Пожертви: облік платежів від WayForPay, нагадування про щомісячне списання
// і лагідні листи тим, хто перестав підтримувати (рішення Андрія Яніцького, 29.12.2026).
//
// Що зберігаємо: пошту, суму, мову, дати. Номер і токен картки НЕ зберігаємо.
// Листи — через Resend (як листи відновлення пароля). Кожен лист має посилання «більше не писати».
//
// Послідовність для тих, у кого перестали проходити щомісячні списання:
//   0 дн.  «Можливо, закінчився строк дії картки» — кнопка поновити підписку.
//   14 дн. «Що нам зробити краще?» — один клік, щоб назвати причину.
//   35 дн. Прощальний лист, залежний від причини, — і більше не пишемо.

import { hmacMd5Hex } from "./donate.js";

const SITE = "https://promedia.report";
const API = "https://news.promedia.report";
const REMIND_DAYS_BEFORE = 3;
const LAPSE_AFTER_DAYS = 5;
const WINBACK_STEP2_DAYS = 14;
const WINBACK_STEP3_DAYS = 35;

export const REASONS = ["money", "impact", "content", "card", "other_org", "other"];

// ---------- дати ----------
const dayStr = (d) => new Date(d).toISOString().slice(0, 10);
export function addMonths(dateStr, n) {
  const [y, m, d] = dateStr.split("-").map(Number);
  const last = new Date(Date.UTC(y, m - 1 + n + 1, 0)).getUTCDate();
  return dayStr(Date.UTC(y, m - 1 + n, Math.min(d, last)));
}
const addDays = (dateStr, n) => dayStr(Date.parse(dateStr + "T00:00:00Z") + n * 86400000);
function fmtDate(dateStr, lang) {
  const [y, m, d] = dateStr.split("-");
  return lang === "uk" ? `${d}.${m}.${y}` : new Date(dateStr + "T12:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}

function randomToken() {
  const b = new Uint8Array(18);
  crypto.getRandomValues(b);
  return [...b].map((x) => x.toString(16).padStart(2, "0")).join("");
}
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const emailOk = (e) => typeof e === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e) && e.length <= 254;

// ---------- callback від WayForPay ----------
export function callbackSignatureOk(body, secret) {
  const parts = [body.merchantAccount, body.orderReference, body.amount, body.currency, body.authCode, body.cardPan, body.transactionStatus, body.reasonCode];
  return typeof body.merchantSignature === "string" && hmacMd5Hex(secret, parts.map((v) => (v == null ? "" : String(v))).join(";")) === body.merchantSignature;
}

function acceptResponse(orderReference, secret) {
  const time = Math.floor(Date.now() / 1000);
  const signature = hmacMd5Hex(secret, [orderReference, "accept", time].join(";"));
  return new Response(JSON.stringify({ orderReference, status: "accept", time, signature }), { headers: { "Content-Type": "application/json" } });
}

export async function recordPayment(db, body, today = dayStr(Date.now())) {
  const ref = String(body.orderReference || "");
  let email = emailOk(body.email) ? body.email.trim().toLowerCase() : null;
  if (!email && ref) {
    // Пошта, яку людина вписала в нашому вікні перед оплатою (src/lib/donate.js).
    const pending = await db.prepare("SELECT email FROM donations WHERE order_ref = ?").bind(ref).first();
    if (pending?.email) email = pending.email;
  }
  const amount = Math.round(Number(body.amount) || 0);
  const status = String(body.transactionStatus || "");
  const isYearlyStart = ref.startsWith("PMDY-");
  const isMonthlyStart = ref.startsWith("PMDM-") || isYearlyStart;
  const lang = ref.split("-")[1] === "en" ? "en" : "uk";

  let subId = null, isNew = false;
  if (status === "Approved") {
    const existing = await db.prepare("SELECT id FROM donation_subs WHERE id = ?").bind(ref).first();
    if (isMonthlyStart && !existing && email) {
      subId = ref;
      isNew = true;
      await db.prepare("INSERT OR IGNORE INTO donation_subs (id, email, amount, lang, status, token, last_paid_at, next_charge) VALUES (?, ?, ?, ?, 'active', ?, ?, ?)")
        .bind(ref, email, amount, lang, randomToken(), today, addMonths(today, isYearlyStart ? 12 : 1)).run();
    } else if (existing) {
      subId = existing.id;
    } else if (email && !ref.startsWith("PMD-")) {
      // Наступні щомісячні списання WayForPay робить сам, з іншим номером замовлення:
      // шукаємо підписку за поштою й сумою.
      const sub = await db.prepare("SELECT id FROM donation_subs WHERE email = ? AND amount = ? AND status != 'ended' ORDER BY created_at DESC LIMIT 1").bind(email, amount).first();
      if (sub) subId = sub.id;
    }
    if (subId) {
      const known = await db.prepare("SELECT 1 FROM donations WHERE order_ref = ? AND status = 'Approved'").bind(ref).first();
      if (!known && subId !== ref) {
        await db.prepare("UPDATE donation_subs SET status = 'active', last_paid_at = ?, next_charge = ?, lapsed_at = NULL, winback_stage = 0, winback_at = NULL WHERE id = ?")
          .bind(today, addMonths(today, subId.startsWith("PMDY-") ? 12 : 1), subId).run();
      }
    }
  }
  await db.prepare("INSERT INTO donations (order_ref, email, amount, monthly, sub_id, status) VALUES (?, ?, ?, ?, ?, ?) ON CONFLICT(order_ref) DO UPDATE SET status = excluded.status, email = COALESCE(excluded.email, donations.email), sub_id = COALESCE(excluded.sub_id, donations.sub_id)")
    .bind(ref, email, amount, isMonthlyStart || subId ? 1 : 0, subId, status).run();
  return { subId, status, isNew };
}

// ---------- листи ----------
const T = {
  uk: {
    sign: "Команда ПроМедіа",
    footer: "ГО «ПроМедіа», ЄДРПОУ 45995408. Ви отримали цей лист, бо оформили щомісячну пожертву на promedia.report.",
    off: "Більше не надсилати мені листів про пожертви",
    welcome: (a, d) => ({
      subject: "Дякуємо, що підтримуєте ПроМедіа щомісяця!",
      title: "Дякуємо, що ви з нами",
      body: [`Ви оформили щомісячну пожертву на ПроМедіа — <b>${esc(a)} грн</b> на місяць. Для невеликої громадської організації це велика підтримка, і ми щиро вдячні.`,
        "Ваші внески допомагають нам робити безкоштовні новини про медіа, навчати журналістів і підтримувати незалежні регіональні редакції.",
        `Наступне списання — ${esc(d)}. За три дні до кожного списання ми надішлемо вам коротке нагадування.`,
        "Скасувати підписку можна будь-коли й без пояснень: за посиланням у листі-квитанції від WayForPay або просто відповівши на цей лист — ми все зробимо самі."]
    }),
    remind: (a, d) => ({
      subject: `Нагадування: ${d} — щомісячна пожертва ${a} грн`,
      title: "Дякуємо, що ви з нами щомісяця",
      body: [`Нагадуємо: ${esc(d)} WayForPay спише вашу щомісячну пожертву на ПроМедіа — <b>${esc(a)} грн</b>.`,
        "Завдяки вам ми робимо безкоштовні новини про медіа, навчаємо журналістів і підтримуємо незалежні регіональні редакції.",
        "Якщо хочете змінити суму чи скасувати підписку — скористайтеся посиланням у листі-квитанції від WayForPay або просто відповідайте на цей лист, ми допоможемо."]
    }),
    card: (a) => ({
      subject: "Здається, ваша пожертва ПроМедіа не пройшла",
      title: "Можливо, закінчився строк дії картки?",
      body: [`Цього місяця ваша щомісячна пожертва <b>${esc(a)} грн</b> до нас не надійшла. Так часто буває, коли картку перевипустили або закінчився її строк дії.`,
        "Якщо хочете й далі нас підтримувати, оформити пожертву знову можна за хвилину:"],
      cta: "Поновити щомісячну пожертву",
      after: "Якщо ви скасували підписку свідомо — нічого не робіть, ми все розуміємо. Дякуємо за кожен місяць, коли ви були з нами."
    }),
    ask: () => ({
      subject: "Лист від голови ПроМедіа",
      title: "Нам шкода, що ви пішли",
      sign: "Андрій Яніцький, голова правління ГО «ПроМедіа»",
      body: ["Вітаю! Це Андрій Яніцький, голова правління ПроМедіа. Я поважаю вашу приватність, тож напишу лише один раз і коротко.",
        "Ваша регулярна пожертва на ПроМедіа більше не надходить. Дякую за кожен місяць, коли ви були з нами, — для невеликої команди це справді багато важило.",
        "Ви напевно мали вагомі причини, і я їх поважаю. Але для нас було б дуже цінно знати, що сталося: можливо, саме ваша відповідь допоможе нам змінити роботу так, щоб ви захотіли повернутися.",
        "Відповісти можна одним кліком нижче або просто написати у відповідь на цей лист — я прочитаю особисто."],
      reasons: {
        money: "Зараз фінансово складно",
        impact: "Не бачу, на що йдуть кошти",
        content: "Мені менше подобається ваш контент",
        card: "Технічна причина — картка, банк",
        other_org: "Підтримую інші організації",
        other: "Інша причина"
      }
    }),
    exit: (reason) => {
      const common = { subject: "Дякуємо, що були з нами", title: "Дякуємо за вашу підтримку" };
      const map = {
        money: ["Ми чудово розуміємо: зараз багатьом непросто. Дякуємо за кожну гривню, яку ви вже нам дали.",
          "Підтримати нас можна й без грошей: поширте наш матеріал, який вам сподобався, або підпишіться на наш Telegram-канал — це теж дуже допомагає.",
          "А якщо колись стане легше — разова пожертва будь-якої суми теж має значення."],
        impact: ["Дякуємо за чесність. Ви маєте право знати, на що йдуть ваші гроші.",
          "Розповідаємо про нашу роботу на сторінці «Про нас», а щороку публікуємо звіт. Якщо хочете, напишіть у відповідь, що саме вам цікаво, — відповімо особисто."],
        content: ["Дякуємо, що сказали. Нам справді важливо, що ви думаєте.",
          "Напишіть у відповідь на цей лист, чого вам бракує або що дратує, — його прочитає керівник організації. Ми не обіцяємо змінити все, але точно врахуємо."],
        card: ["Дякуємо! Якщо справа лише в картці чи банку, поновити щомісячну пожертву можна за хвилину:"],
        other_org: ["Чудово, що ви підтримуєте інших — громадянське суспільство тримається на таких людях, як ви.",
          "Будемо раді бачити вас серед читачів, а якщо колись захочете повернутися — ми тут."],
        other: ["Дякуємо за відповідь. Якщо хочете розповісти більше — просто відповідайте на цей лист, його прочитає людина.",
          "І дякуємо за кожен місяць, коли ви були з нами."]
      };
      return { ...common, body: map[reason] || map.other, cta: reason === "card" ? "Поновити щомісячну пожертву" : (reason === "money" ? "Наш Telegram-канал" : null) };
    }
  },
  en: {
    sign: "The ProMedia team",
    footer: "NGO ProMedia, Ukraine, registration no. 45995408. You received this email because you set up a monthly donation on promedia.report.",
    off: "Stop sending me emails about donations",
    welcome: (a, d) => ({
      subject: "Thank you for supporting ProMedia every month!",
      title: "Thank you for being with us",
      body: [`You have set up a monthly donation to ProMedia — <b>UAH ${esc(a)}</b> a month. For a small NGO this means a lot, and we are truly grateful.`,
        "Your support helps us keep our media news free, train journalists and support independent regional newsrooms in Ukraine.",
        `Your next donation will be charged on ${esc(d)}. We will send you a short reminder three days before each charge.`,
        "You can cancel at any time, no questions asked: use the link in your WayForPay receipt email, or simply reply to this email and we will do it for you."]
    }),
    remind: (a, d) => ({
      subject: `Reminder: your monthly donation of UAH ${a} on ${d}`,
      title: "Thank you for supporting us every month",
      body: [`A quick reminder: on ${esc(d)} WayForPay will charge your monthly donation to ProMedia — <b>UAH ${esc(a)}</b>.`,
        "Thanks to you we keep our media news free, train journalists and support independent regional newsrooms in Ukraine.",
        "To change the amount or cancel, use the link in your WayForPay receipt email, or just reply to this email and we will help."]
    }),
    card: (a) => ({
      subject: "Your ProMedia donation did not go through",
      title: "Has your card expired?",
      body: [`This month your monthly donation of <b>UAH ${esc(a)}</b> did not reach us. This often happens when a card is reissued or expires.`,
        "If you would like to keep supporting us, it takes a minute to set it up again:"],
      cta: "Renew my monthly donation",
      after: "If you cancelled on purpose, there is nothing to do — we understand. Thank you for every month you were with us."
    }),
    ask: () => ({
      subject: "A note from the head of ProMedia",
      title: "We are sorry to see you go",
      sign: "Andrii Ianitskyi, Chair of the Board, NGO ProMedia",
      body: ["Hello! This is Andrii Ianitskyi, Chair of the Board of ProMedia. I respect your privacy, so I will write only once and keep it short.",
        "Your recurring donation to ProMedia has stopped. Thank you for every month you were with us — for a small team it truly mattered.",
        "I am sure you had good reasons, and I respect them. But it would mean a lot to us to know what happened: your answer may help us change our work so that you would want to come back.",
        "You can answer with one click below, or simply reply to this email — I will read it personally."],
      reasons: {
        money: "Money is tight right now",
        impact: "I can't see where the money goes",
        content: "I like your content less",
        card: "Technical reason — card or bank",
        other_org: "I support other organisations",
        other: "Something else"
      }
    }),
    exit: (reason) => {
      const common = { subject: "Thank you for being with us", title: "Thank you for your support" };
      const map = {
        money: ["We completely understand — times are hard for many people. Thank you for everything you have already given.",
          "You can also help without money: share a story you liked or follow our Telegram channel.",
          "And if things get easier, a one-time donation of any size makes a difference too."],
        impact: ["Thank you for being honest. You have every right to know where your money goes.",
          "We describe our work on our About page and publish an annual report. Reply to this email with what you would like to know, and we will answer personally."],
        content: ["Thank you for telling us. What you think really matters to us.",
          "Reply to this email with what you miss or what annoys you — the head of our organisation will read it."],
        card: ["Thank you! If it is just the card or the bank, you can renew your monthly donation in a minute:"],
        other_org: ["It is great that you support others — civil society stands on people like you.",
          "We will be glad to keep you as a reader, and if you ever want to come back, we are here."],
        other: ["Thank you for answering. If you want to tell us more, just reply — a real person will read it.",
          "And thank you for every month you were with us."]
      };
      return { ...common, body: map[reason] || map.other, cta: reason === "card" ? "Renew my monthly donation" : (reason === "money" ? "Our Telegram channel" : null) };
    }
  }
};

function renewUrl(lang) { return `${SITE}${lang === "uk" ? "" : "/en"}/support/#donate-monthly`; }

export function emailHtml({ title, paragraphs, cta, ctaUrl, after, extra, lang, token, sign }) {
  const t = { ...(T[lang] || T.en), ...(sign ? { sign } : {}) };
  const button = cta ? `<p style="margin:24px 0"><a href="${esc(ctaUrl)}" style="display:inline-block;padding:14px 26px;border-radius:999px;background:#FFAC33;color:#0D0C5C;font-weight:800;text-decoration:none">${esc(cta)}</a></p>` : "";
  return `<!doctype html><html lang="${lang}"><body style="margin:0;background:#F7F5EF;font-family:Arial,Helvetica,sans-serif;color:#0D0C5C">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#F7F5EF"><tr><td align="center" style="padding:24px 12px">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:16px;overflow:hidden">
<tr><td style="background:#0D0C5C;padding:20px 28px"><a href="${SITE}" style="color:#ffffff;text-decoration:none;font-size:24px;font-weight:800;letter-spacing:.2px">Pro<span style="color:#FFAC33">Media</span></a></td></tr>
<tr><td style="height:6px;background:#FFAC33;line-height:6px;font-size:0">&nbsp;</td></tr>
<tr><td style="padding:28px;font-size:16px;line-height:1.55">
<h1 style="margin:0 0 16px;font-size:22px;line-height:1.25">${esc(title)}</h1>
${paragraphs.map((p) => `<p style="margin:0 0 14px">${p}</p>`).join("")}
${button}${extra || ""}${after ? `<p style="margin:0 0 14px">${esc(after)}</p>` : ""}
<p style="margin:22px 0 0">${esc(t.sign)}</p>
</td></tr>
<tr><td style="padding:16px 28px 24px;font-size:12px;line-height:1.5;color:#5a5a85;border-top:1px solid #eee">${esc(t.footer)}<br><a href="${API}/donate/emails-off?t=${esc(token)}" style="color:#5a5a85">${esc(t.off)}</a></td></tr>
</table></td></tr></table></body></html>`;
}

const strip = (html) => html.replace(/<br>/g, "\n").replace(/<\/p>/g, "\n\n").replace(/<[^>]+>/g, "").replace(/&amp;/g, "&").replace(/&nbsp;/g, " ").replace(/\n{3,}/g, "\n\n").trim();

// Для річних донорів ті самі листи, але «щороку» замість «щомісяця».
const YEARLY_WORDS = [["щомісячну", "щорічну"], ["щомісячна", "щорічна"], ["Щомісячна", "Щорічна"], ["щомісяця", "щороку"], ["на місяць", "на рік"], ["Цього місяця", "Цього року"], ["кожен місяць", "кожен рік"],
  ["monthly", "yearly"], ["Monthly", "Yearly"], ["a month", "a year"], ["every month", "every year"], ["This month", "This year"], ["every month you were", "every year you were"], ["#donate-monthly", "#donate-yearly"]];
function yearlyize(mail) {
  let { subject, html } = mail;
  for (const [a, b] of YEARLY_WORDS) { subject = subject.split(a).join(b); html = html.split(a).join(b); }
  return { subject, html };
}

export function buildEmail(kind, sub, opts = {}) {
  const mail = buildEmailInner(kind, sub, opts);
  return String(sub.id || "").startsWith("PMDY-") ? yearlyize(mail) : mail;
}

function buildEmailInner(kind, sub, opts = {}) {
  const lang = sub.lang === "uk" ? "uk" : "en";
  const t = T[lang];
  if (kind === "welcome") {
    const m = t.welcome(sub.amount, fmtDate(sub.next_charge, lang));
    return { subject: m.subject, html: emailHtml({ title: m.title, paragraphs: m.body, lang, token: sub.token }) };
  }
  if (kind === "remind") {
    const m = t.remind(sub.amount, fmtDate(sub.next_charge, lang));
    return { subject: m.subject, html: emailHtml({ title: m.title, paragraphs: m.body, lang, token: sub.token }) };
  }
  if (kind === "card") {
    const m = t.card(sub.amount);
    return { subject: m.subject, html: emailHtml({ title: m.title, paragraphs: m.body, cta: m.cta, ctaUrl: renewUrl(lang), after: m.after, lang, token: sub.token }) };
  }
  if (kind === "ask") {
    const m = t.ask();
    const links = REASONS.map((r) => `<p style="margin:0 0 8px"><a href="${API}/donate/feedback?t=${esc(sub.token)}&amp;r=${r}" style="display:block;padding:12px 16px;border:2px solid #FFD79A;border-radius:12px;color:#0D0C5C;text-decoration:none;font-weight:700">${esc(m.reasons[r])}</a></p>`).join("");
    return { subject: m.subject, html: emailHtml({ title: m.title, paragraphs: m.body, extra: links, lang, token: sub.token, sign: m.sign }) };
  }
  if (kind === "exit") {
    const m = t.exit(opts.reason || sub.feedback_reason);
    const ctaUrl = (opts.reason || sub.feedback_reason) === "money" ? "https://t.me/promedia_report" : renewUrl(lang);
    return { subject: m.subject, html: emailHtml({ title: m.title, paragraphs: m.body.map(esc), cta: m.cta, ctaUrl, lang, token: sub.token }) };
  }
  throw new Error("unknown email " + kind);
}

async function sendEmail(env, to, mail) {
  const from = env.DONATION_EMAIL_FROM || env.RESET_EMAIL_FROM;
  if (!env.RESEND_API_KEY || !from) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from, to: [to], reply_to: "info@promedia.report", subject: mail.subject, html: mail.html, text: strip(mail.html) })
  });
  if (!res.ok) console.error("donation email failed", res.status, await res.text());
  return res.ok;
}

// ---------- щоденна робота (cron 17 3 * * *) ----------
export async function runDonationJobs(env, now = Date.now(), send = sendEmail) {
  const db = env.DB;
  const today = dayStr(now);
  const stats = { reminded: 0, lapsed: 0, winback: 0 };

  // 1. Нагадування за 3 дні до списання.
  const remindFor = addDays(today, REMIND_DAYS_BEFORE);
  const due = await db.prepare("SELECT * FROM donation_subs WHERE status = 'active' AND emails_off = 0 AND next_charge = ? AND (reminded_for IS NULL OR reminded_for != ?)").bind(remindFor, remindFor).all();
  for (const sub of due.results || []) {
    if (await send(env, sub.email, buildEmail("remind", sub))) {
      await db.prepare("UPDATE donation_subs SET reminded_for = ? WHERE id = ?").bind(remindFor, sub.id).run();
      stats.reminded++;
    }
  }

  // 2. Списання не прийшло за 5 днів — вважаємо, що підтримка припинилася.
  const r = await db.prepare("UPDATE donation_subs SET status = 'lapsed', lapsed_at = ?, winback_stage = 0, winback_at = NULL WHERE status = 'active' AND next_charge < ?").bind(today, addDays(today, -LAPSE_AFTER_DAYS)).run();
  stats.lapsed = r?.meta?.changes || 0;

  // 3. Лагідні листи тим, хто припинив: картка → «що зробити краще?» → прощальний лист.
  const lapsed = await db.prepare("SELECT * FROM donation_subs WHERE status = 'lapsed' AND emails_off = 0 AND winback_stage < 3").all();
  for (const sub of lapsed.results || []) {
    const since = sub.lapsed_at || today;
    let kind = null, stage = sub.winback_stage;
    if (stage === 0) { kind = "card"; stage = 1; }
    else if (stage === 1 && since <= addDays(today, -WINBACK_STEP2_DAYS)) { kind = sub.feedback_reason ? "exit" : "ask"; stage = sub.feedback_reason ? 3 : 2; }
    else if (stage === 2 && since <= addDays(today, -WINBACK_STEP3_DAYS)) { kind = "exit"; stage = 3; }
    if (!kind) continue;
    if (await send(env, sub.email, buildEmail(kind, sub))) {
      await db.prepare("UPDATE donation_subs SET winback_stage = ?, winback_at = ?, status = CASE WHEN ? = 3 THEN 'ended' ELSE status END WHERE id = ?").bind(stage, today, stage, sub.id).run();
      stats.winback++;
    }
  }
  return stats;
}

// ---------- сторінки за посиланнями з листів ----------
function page(lang, title, html) {
  return new Response(`<!doctype html><html lang="${lang}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${esc(title)} — ProMedia</title>
<style>body{margin:0;background:#F7F5EF;color:#0D0C5C;font-family:Montserrat,Arial,sans-serif}main{max-width:560px;margin:40px auto;padding:28px;background:#fff;border-radius:16px}h1{font-size:24px}a{color:#0D0C5C}textarea{width:100%;min-height:120px;box-sizing:border-box;padding:12px;border:2px solid #FFD79A;border-radius:12px;font:inherit}button{margin-top:12px;border:0;border-radius:999px;padding:13px 24px;background:#FFAC33;color:#0D0C5C;font:inherit;font-weight:800;cursor:pointer}</style></head>
<body><main>${html}<p style="margin-top:28px"><a href="${SITE}${lang === "uk" ? "" : "/en"}/">← ProMedia</a></p></main></body></html>`, { headers: { "Content-Type": "text/html; charset=utf-8", "Cache-Control": "no-store", "X-Robots-Tag": "noindex" } });
}

export async function handleDonationPages(request, env, url) {
  const p = url.pathname;
  if (p === "/api/donate/callback" && request.method === "POST") {
    if (!env.WFP_SECRET_KEY) return new Response("not configured", { status: 503 });
    let body;
    try {
      const raw = await request.text();
      try { body = JSON.parse(raw); } catch {
        // Інколи WayForPay надсилає JSON як ключ форми.
        const key = [...new URLSearchParams(raw).keys()][0];
        body = JSON.parse(key);
      }
    } catch { return new Response("bad request", { status: 400 }); }
    if (!callbackSignatureOk(body, env.WFP_SECRET_KEY)) return new Response("bad signature", { status: 403 });
    const rec = await recordPayment(env.DB, body);
    if (rec.isNew) {
      // Лист-подяка новому щомісячному донору (рішення Андрія, 30.12.2026).
      try {
        const sub = await env.DB.prepare("SELECT * FROM donation_subs WHERE id = ?").bind(rec.subId).first();
        if (sub && !sub.emails_off) await sendEmail(env, sub.email, buildEmail("welcome", sub));
      } catch (e) { console.error("donation welcome", e); }
    }
    return acceptResponse(body.orderReference, env.WFP_SECRET_KEY);
  }
  if (p !== "/donate/feedback" && p !== "/donate/emails-off") return null;
  const token = url.searchParams.get("t") || "";
  const sub = /^[a-f0-9]{36}$/.test(token) ? await env.DB.prepare("SELECT * FROM donation_subs WHERE token = ?").bind(token).first() : null;
  const lang = sub?.lang === "uk" || !sub ? "uk" : "en";
  const uk = lang === "uk";
  if (!sub) return page("uk", "Посилання застаріло", `<h1>Посилання застаріло</h1><p>Напишіть нам на <a href="mailto:info@promedia.report">info@promedia.report</a>, і ми все зробимо вручну.</p>`);

  if (p === "/donate/emails-off") {
    if (request.method === "POST") {
      await env.DB.prepare("UPDATE donation_subs SET emails_off = 1 WHERE token = ?").bind(token).run();
      return page(lang, uk ? "Готово" : "Done", uk ? "<h1>Готово</h1><p>Більше не надсилатимемо вам листів про пожертви. Сама щомісячна пожертва (якщо вона діє) скасовується за посиланням у листі-квитанції від WayForPay.</p>" : "<h1>Done</h1><p>We will not send you any more emails about donations. To cancel an active monthly donation, use the link in your WayForPay receipt email.</p>");
    }
    // Підтвердження кнопкою, щоб поштові сканери посилань не відписували людей самі.
    return page(lang, uk ? "Відписатися" : "Unsubscribe", `<h1>${uk ? "Більше не надсилати листів про пожертви?" : "Stop emails about donations?"}</h1><form method="post"><button type="submit">${uk ? "Так, не надсилати" : "Yes, stop"}</button></form>`);
  }

  // /donate/feedback
  const reason = url.searchParams.get("r");
  if (request.method === "POST") {
    const form = await request.formData();
    const comment = String(form.get("comment") || "").slice(0, 3000).trim();
    const r = REASONS.includes(String(form.get("r"))) ? String(form.get("r")) : null;
    if (comment || r) await env.DB.prepare("INSERT INTO donation_feedback (sub_id, reason, comment) VALUES (?, ?, ?)").bind(sub.id, r, comment || null).run();
    return page(lang, uk ? "Дякуємо" : "Thank you", uk ? "<h1>Дякуємо!</h1><p>Ваш відгук прочитає наша команда.</p>" : "<h1>Thank you!</h1><p>Our team will read your feedback.</p>");
  }
  if (REASONS.includes(reason)) {
    await env.DB.prepare("UPDATE donation_subs SET feedback_reason = ? WHERE id = ?").bind(reason, sub.id).run();
    await env.DB.prepare("INSERT INTO donation_feedback (sub_id, reason) VALUES (?, ?)").bind(sub.id, reason).run();
  }
  const renew = reason === "card" ? `<p><a href="${renewUrl(lang)}" style="display:inline-block;padding:13px 24px;border-radius:999px;background:#FFAC33;color:#0D0C5C;font-weight:800;text-decoration:none">${uk ? "Поновити щомісячну пожертву" : "Renew my monthly donation"}</a></p>` : "";
  return page(lang, uk ? "Дякуємо за відповідь" : "Thank you", `<h1>${uk ? "Дякуємо за відповідь!" : "Thank you for answering!"}</h1>${renew}
<p>${uk ? "Хочете додати кілька слів? Що нам зробити краще, щоб ви знову захотіли нас підтримати?" : "Would you like to add a few words? What could we do better so you would want to support us again?"}</p>
<form method="post"><input type="hidden" name="r" value="${esc(REASONS.includes(reason) ? reason : "")}"><textarea name="comment" maxlength="3000" aria-label="${uk ? "Ваш коментар" : "Your comment"}"></textarea><button type="submit">${uk ? "Надіслати" : "Send"}</button></form>`);
}
