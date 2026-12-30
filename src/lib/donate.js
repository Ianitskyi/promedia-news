// Пожертва ГО «ПроМедіа» через віджет WayForPay просто на сайті (власник, 29.12.2026).
// Браузер надсилає суму й «разово/щомісяця», сервер підписує запит секретним ключем мерчанта
// (Worker secret WFP_SECRET_KEY, у браузер не потрапляє) і повертає параметри для wayforpay.run().
// Документація: wiki.wayforpay.com/view/852102 (Purchase, підпис HMAC-MD5) і /852091 (віджет).

import { handleDonationPages } from "./donations.js";

const MERCHANT_DOMAIN = "promedia.report";
const PRODUCT_NAME = "Добровільна пожертва на статутну діяльність ГО «ПроМедіа»";
const PRODUCT_NAME_REGULAR = "Щомісячна добровільна пожертва на статутну діяльність ГО «ПроМедіа»";
const PRODUCT_NAME_YEARLY = "Щорічна добровільна пожертва на статутну діяльність ГО «ПроМедіа»";
export const DONATE_MIN = 500;
export const DONATE_MIN_YEARLY = 5000;
export const DONATE_MAX = 149999;
const WFP_LANG = { uk: "UA", en: "EN", de: "DE", pl: "PL", fr: "FR" };

function allowedOrigin(origin) {
  if (!origin) return "";
  try {
    const host = new URL(origin).hostname.toLowerCase();
    return host === "promedia.report" || host.endsWith(".promedia.report") ? origin : "";
  } catch {
    return "";
  }
}

function json(body, status, origin) {
  const headers = { "Content-Type": "application/json; charset=utf-8", "Cache-Control": "no-store", Vary: "Origin" };
  if (origin) {
    headers["Access-Control-Allow-Origin"] = origin;
    headers["Access-Control-Allow-Methods"] = "POST, OPTIONS";
    headers["Access-Control-Allow-Headers"] = "Content-Type";
  }
  // 204 не може мати тіла: інакше Workers падає з 500 і браузер не проходить CORS-перевірку.
  return new Response(status === 204 ? null : JSON.stringify(body), { status, headers });
}

// MD5 (RFC 1321) — у Workers і Node WebCrypto немає HMAC-MD5, тому рахуємо самі.
function md5Bytes(bytes) {
  const K = new Uint32Array(64);
  for (let i = 0; i < 64; i++) K[i] = Math.floor(Math.abs(Math.sin(i + 1)) * 2 ** 32) >>> 0;
  const S = [7, 12, 17, 22, 5, 9, 14, 20, 4, 11, 16, 23, 6, 10, 15, 21];
  const len = bytes.length;
  const total = (((len + 8) >> 6) + 1) * 64;
  const buf = new Uint8Array(total);
  buf.set(bytes);
  buf[len] = 0x80;
  const bits = len * 8;
  const view = new DataView(buf.buffer);
  view.setUint32(total - 8, bits >>> 0, true);
  view.setUint32(total - 4, Math.floor(bits / 2 ** 32), true);
  let a0 = 0x67452301, b0 = 0xefcdab89, c0 = 0x98badcfe, d0 = 0x10325476;
  for (let off = 0; off < total; off += 64) {
    let A = a0, B = b0, C = c0, D = d0;
    for (let i = 0; i < 64; i++) {
      let F, g;
      if (i < 16) { F = (B & C) | (~B & D); g = i; }
      else if (i < 32) { F = (D & B) | (~D & C); g = (5 * i + 1) % 16; }
      else if (i < 48) { F = B ^ C ^ D; g = (3 * i + 5) % 16; }
      else { F = C ^ (B | ~D); g = (7 * i) % 16; }
      const s = S[(i >> 4) * 4 + (i % 4)];
      F = (F + A + K[i] + view.getUint32(off + g * 4, true)) >>> 0;
      A = D; D = C; C = B;
      B = (B + ((F << s) | (F >>> (32 - s)))) >>> 0;
    }
    a0 = (a0 + A) >>> 0; b0 = (b0 + B) >>> 0; c0 = (c0 + C) >>> 0; d0 = (d0 + D) >>> 0;
  }
  const out = new Uint8Array(16);
  const ov = new DataView(out.buffer);
  [a0, b0, c0, d0].forEach((w, i) => ov.setUint32(i * 4, w, true));
  return out;
}

export function hmacMd5Hex(key, message) {
  const enc = new TextEncoder();
  let k = enc.encode(key);
  if (k.length > 64) k = md5Bytes(k);
  const ipad = new Uint8Array(64), opad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) { ipad[i] = (k[i] || 0) ^ 0x36; opad[i] = (k[i] || 0) ^ 0x5c; }
  const msg = enc.encode(message);
  const inner = new Uint8Array(64 + msg.length); inner.set(ipad); inner.set(msg, 64);
  const ih = md5Bytes(inner);
  const outer = new Uint8Array(80); outer.set(opad); outer.set(ih, 64);
  return [...md5Bytes(outer)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

function nextMonth(now, months = 1) {
  const d = new Date(now);
  d.setUTCMonth(d.getUTCMonth() + months);
  const p = (n) => String(n).padStart(2, "0");
  return `${p(d.getUTCDate())}.${p(d.getUTCMonth() + 1)}.${d.getUTCFullYear()}`;
}

export function buildDonateParams({ merchant, secret, amount, monthly, yearly, lang, email, now = Date.now(), ref }) {
  // Річна підписка (рішення Андрія, 30.12.2026): 12 місяців за ціною 10. Префікс PMDY- (src/lib/donations.js).
  const period = yearly ? "yearly" : monthly ? "monthly" : "once";
  // PMDM- — перший платіж щомісячної підписки, PMD- — разовий (src/lib/donations.js).
  const orderReference = ref || `${period === "yearly" ? "PMDY" : period === "monthly" ? "PMDM" : "PMD"}-${lang === "uk" ? "uk" : "en"}-${now}-${Math.random().toString(36).slice(2, 8)}`;
  const orderDate = String(Math.floor(now / 1000));
  const amt = String(amount);
  const productName = period === "yearly" ? PRODUCT_NAME_YEARLY : period === "monthly" ? PRODUCT_NAME_REGULAR : PRODUCT_NAME;
  const signed = [merchant, MERCHANT_DOMAIN, orderReference, orderDate, amt, "UAH", productName, "1", amt].join(";");
  const params = {
    merchantAccount: merchant,
    merchantDomainName: MERCHANT_DOMAIN,
    authorizationType: "SimpleSignature",
    merchantSignature: hmacMd5Hex(secret, signed),
    orderReference,
    orderDate,
    amount: amt,
    currency: "UAH",
    productName: [productName],
    productPrice: [amt],
    productCount: ["1"],
    language: WFP_LANG[lang] || "AUTO",
    straightWidget: true,
    ...(email ? { clientEmail: email } : {}),
    serviceUrl: "https://news.promedia.report/api/donate/callback"
  };
  if (period !== "once") {
    Object.assign(params, {
      regularMode: period,
      regularAmount: amt,
      regularOn: "1",
      regularBehavior: "preset",
      dateNext: nextMonth(now, period === "yearly" ? 12 : 1),
      // WayForPay створює регулярний платіж, лише якщо передано всі 6 параметрів, зокрема dateEnd
      // (підтримка WayForPay, 30.12.2026). Скасувати донор може будь-коли раніше.
      dateEnd: nextMonth(now, 60)
    });
  }
  return params;
}

export async function handleDonate(request, env, url) {
  if (url.pathname !== "/api/donate") return handleDonationPages(request, env, url);
  const origin = allowedOrigin(request.headers.get("Origin"));
  if (request.method === "OPTIONS") return json({}, 204, origin);
  if (request.method !== "POST") return json({ error: "method" }, 405, origin);
  if (!origin) return json({ error: "origin" }, 403, "");
  const secret = env.WFP_SECRET_KEY;
  const merchant = env.WFP_MERCHANT || "promedia_report";
  if (!secret) return json({ error: "not_configured" }, 503, origin);
  let body;
  try { body = await request.json(); } catch { return json({ error: "bad_json" }, 400, origin); }
  const amount = Math.round(Number(body && body.amount));
  if (!Number.isFinite(amount) || amount < DONATE_MIN || amount > DONATE_MAX) {
    return json({ error: "amount", min: DONATE_MIN, max: DONATE_MAX }, 400, origin);
  }
  const lang = typeof body.lang === "string" ? body.lang.slice(0, 5) : "uk";
  // Пошту просимо в нашому вікні до оплати: Apple Pay / Google Pay її WayForPay не передають.
  const email = typeof body.email === "string" && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim()) && body.email.length <= 254 ? body.email.trim().toLowerCase() : null;
  if (!email) return json({ error: "email" }, 400, origin);
  const yearly = body.period === "yearly";
  const monthly = !yearly && (body.monthly === true || body.period === "monthly");
  if (yearly && amount < DONATE_MIN_YEARLY) return json({ error: "amount", min: DONATE_MIN_YEARLY, max: DONATE_MAX }, 400, origin);
  const params = buildDonateParams({ merchant, secret, amount, monthly, yearly, lang, email });
  if (env.DB) {
    await env.DB.prepare("INSERT OR IGNORE INTO donations (order_ref, email, amount, monthly, status) VALUES (?, ?, ?, ?, 'Created')")
      .bind(params.orderReference, email, amount, monthly || yearly ? 1 : 0).run().catch(e => console.error("donate pending", e));
  }
  return json({ params }, 200, origin);
}
