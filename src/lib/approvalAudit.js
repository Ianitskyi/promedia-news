// Звірка опублікованого з погодженим (handoff 61, етап 3).
//
// Раз на годину (cron Worker) беремо новини, які Андрій погодив кнопкою і які вже вийшли,
// і порівнюємо те, що зараз у D1 (саме з цього рядка сайт рендерить сторінку), з погодженим
// знімком: заголовок, лід, текст, підпис обкладинки — з допуском на дрібниці (пробіли, лапки,
// тире, апострофи, регістр) і на автоматичні підстановки скрипта публікації (⟦АВТОР⟧, фото з
// Вікісховища тощо); обкладинку — за адресою для власних файлів (/img/…).
//
// Якщо не збігається — лист Андрієві (адреса того, хто погодив; Resend, як і листи відновлення
// пароля). Про той самий стан сповіщаємо один раз: позначка в editorial_data_fixes.
// Стан без текстів: GET /api/approvals/audit.

import { looseText, sha256Hex, verifyApproval, FIELD_LABELS } from "./approval.js";

const WINDOW_DAYS = 30;
const SITE = "https://news.promedia.report";

const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Збіг тексту з погодженим з урахуванням дрібниць і підстановок скрипта публікації.
export function textMatches(approved, published) {
  const a = looseText(approved);
  const p = looseText(published);
  if (a === p) return true;
  // Плейсхолдери (⟦автор⟧, ⟦commons:ключ⟧…) скрипт замінює на автора, ліцензію чи адресу фото.
  if (!/⟦[^⟧]+⟧/.test(a)) return false;
  const re = new RegExp("^" + a.split(/⟦[^⟧]+⟧/).map(escapeRe).join("[\\s\\S]*?") + "$");
  return re.test(p);
}

function captionOf(row) {
  try {
    const meta = JSON.parse(row.cover_crop_data || "{}");
    const c = meta.caption;
    return String((c && typeof c === "object" ? c.uk : c) || "");
  } catch { return ""; }
}

// Які поля опублікованої новини не збігаються з погодженим знімком.
export function publishedMismatches(snapshot, row) {
  const out = [];
  if (!textMatches(snapshot.title, row.title)) out.push("title");
  if (!textMatches(snapshot.excerpt, row.excerpt)) out.push("excerpt");
  if (!textMatches(snapshot.bodyMd, row.body_md)) out.push("bodyMd");
  if (snapshot.coverCaption && !textMatches(snapshot.coverCaption, captionOf(row))) out.push("coverCaption");
  if (snapshot.cover?.startsWith("url:")) {
    if (row.cover_image_url !== snapshot.cover.slice(4)) out.push("cover");
  } else if (snapshot.cover && !row.cover_image_url) out.push("cover");
  return out;
}

async function latestApprovals(env) {
  const since = new Date(Date.now() - WINDOW_DAYS * 86400 * 1000).toISOString();
  const { results } = await env.DB.prepare(
    `SELECT a.* FROM article_approvals a
     WHERE a.created_at >= ? AND a.decision = 'approved'
       AND a.id = (SELECT MAX(b.id) FROM article_approvals b WHERE b.slug = a.slug AND b.decision = 'approved')
       AND EXISTS (SELECT 1 FROM editorial_data_fixes f WHERE f.name = 'approval_applied:' || a.slug || ':' || a.fp_exact)`
  ).bind(since).all();
  const rows = [];
  for (const r of results || []) if (await verifyApproval(r, env.AUTH_SECRET)) rows.push(r);
  return rows;
}

async function sendMail(env, to, subject, text) {
  if (!env.RESEND_API_KEY || !env.RESET_EMAIL_FROM || !to) return false;
  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { Authorization: `Bearer ${env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify({ from: env.RESET_EMAIL_FROM, to: [to], subject, text })
  });
  if (!res.ok) console.error("approval audit mail failed", res.status, await res.text());
  return res.ok;
}

// Повертає [{slug, fields, notified}] — новини, опубліковане в яких не збігається з погодженим.
export async function auditPublished(env, { notify = true } = {}) {
  const found = [];
  for (const ap of await latestApprovals(env)) {
    const row = await env.DB.prepare(
      "SELECT slug, title, excerpt, body_md, cover_image_url, cover_crop_data, status FROM articles WHERE slug = ? AND deleted_at IS NULL"
    ).bind(ap.slug).first();
    if (!row || row.status !== "published") continue;
    let snapshot;
    try { snapshot = JSON.parse(ap.snapshot); } catch { continue; }
    const fields = publishedMismatches(snapshot, row);
    if (!fields.length) continue;
    const stateHash = (await sha256Hex(JSON.stringify([row.title, row.excerpt, row.body_md, row.cover_image_url, row.cover_crop_data]))).slice(0, 16);
    const marker = `published_mismatch_notified:${ap.slug}:${stateHash}`;
    const seen = await env.DB.prepare("SELECT 1 FROM editorial_data_fixes WHERE name = ?").bind(marker).first();
    let notified = Boolean(seen);
    if (notify && !seen) {
      const user = await env.DB.prepare("SELECT email FROM users WHERE id = ?").bind(ap.user_id).first();
      const list = fields.map(k => `- ${FIELD_LABELS[k] || k}`).join("\n");
      const ok = await sendMail(env, user?.email,
        `Опублікована новина не збігається з погодженою: ${row.title}`,
        `Новина «${row.title}» на сайті відрізняється від версії, яку ви погодили ${ap.created_at.slice(0, 16).replace("T", " ")} (UTC).\n\nЩо відрізняється:\n${list}\n\nСторінка: ${SITE}/article/${ap.slug}\nПогоджена версія: ${SITE}/admin/preview/${ap.slug}?f=${encodeURIComponent(ap.file)}&c=${ap.commit_sha}\n\nЯкщо ви самі виправили новину в адмінці, нічого робити не треба.`);
      if (ok) {
        await env.DB.prepare("INSERT OR IGNORE INTO editorial_data_fixes (name) VALUES (?)").bind(marker).run();
        notified = true;
      }
    }
    found.push({ slug: ap.slug, fields, notified });
  }
  return found;
}
