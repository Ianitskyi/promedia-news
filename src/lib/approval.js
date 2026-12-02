// Погодження новини людиною (handoff 61, рішення Андрія Яніцького 02.12.2026).
//
// Відбиток (SHA-256) — лише те, що бачить читач української версії: заголовок, лід (excerpt),
// текст (bodyMd), обкладинка (адреса/файл і, для власних файлів, хеш байтів) та підпис до неї.
// Теги, переклади, службові поля, revision, cardStyle — поза відбитком.
//
// Два відбитки:
//   exact — точний зміст;
//   loose — зміст після «дрібних» нормалізацій (пробіли, лапки, тире, апострофи, регістр).
// Якщо після погодження збігається лише loose, правка дрібна й проходить без нового погодження.
// Обкладинка в loose не нормалізується: інше фото — завжди нове погодження.
//
// Модуль спільний для Worker (Web Crypto) і scripts/publish-article-from-json.mjs (Node 22 має
// той самий globalThis.crypto.subtle), тож відбиток обчислюється однаково з обох боків.

const enc = new TextEncoder();

export function toHex(buffer) {
  return Array.from(new Uint8Array(buffer)).map(b => b.toString(16).padStart(2, "0")).join("");
}

export async function sha256Hex(data) {
  const bytes = typeof data === "string" ? enc.encode(data) : data;
  return toHex(await crypto.subtle.digest("SHA-256", bytes));
}

// Власна обкладинка сайту (public/img/…): її байти теж ідуть у відбиток.
export function localCoverPath(article) {
  const url = article?.cover?.url;
  return typeof url === "string" && /^\/img\/[a-z0-9/_-]+\.(jpe?g|png|webp)$/i.test(url) ? url : null;
}

function coverRef(article) {
  const c = article?.cover || {};
  if (c.url) return "url:" + c.url;
  if (c.remoteUrl) return "remote:" + c.remoteUrl;
  if (c.commonsFile) return "commons:" + c.commonsFile;
  return "";
}

// Те, що погоджує людина. coverHash — SHA-256 байтів власної обкладинки (або "").
export function approvalContent(article, coverHash = "") {
  const caption = article?.cover?.caption;
  return {
    title: String(article?.title || ""),
    excerpt: String(article?.excerpt || ""),
    bodyMd: String(article?.bodyMd || ""),
    cover: coverRef(article),
    coverHash: String(coverHash || ""),
    coverCaption: String((caption && typeof caption === "object" ? caption.uk : caption) || "")
  };
}

// «Дрібниці»: пробіли (зокрема нерозривні), лапки, тире/дефіси, апострофи, регістр.
const QUOTES = /[«»„“”‟"‹›‚]/g;
const APOSTROPHES = /[’‘ʼ'`´ʹ]/g;
const DASHES = /[‐‑‒–—―−-]/g;
export function looseText(text) {
  return String(text || "")
    .normalize("NFC")
    .replace(QUOTES, "\"")
    .replace(APOSTROPHES, "'")
    .replace(DASHES, "-")
    .replace(/\s+/gu, "")
    .toLocaleLowerCase("uk-UA");
}

const TEXT_FIELDS = ["title", "excerpt", "bodyMd", "coverCaption"];

export async function fingerprints(content) {
  const exact = await sha256Hex(JSON.stringify(["v1", content.title, content.excerpt, content.bodyMd, content.cover, content.coverHash, content.coverCaption]));
  const loose = await sha256Hex(JSON.stringify(["v1-loose", ...TEXT_FIELDS.map(k => looseText(content[k])), content.cover, content.coverHash]));
  return { exact, loose };
}

// Порівняння з погодженим: "exact" | "minor" | "none".
export function compareFingerprints(current, approved) {
  if (!approved) return "none";
  if (current.exact === approved.exact) return "exact";
  if (current.loose === approved.loose) return "minor";
  return "none";
}

// Підпис запису погодження. Ключ виводиться з AUTH_SECRET (секрет Worker): записати чинне
// погодження в D1 напряму, оминаючи кнопку в адмінці, не вийде — підпис не збіжиться.
async function approvalKey(secret) {
  return crypto.subtle.importKey("raw", enc.encode("promedia-approval-v1:" + String(secret || "")),
    { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
}

export function approvalPayload(row) {
  return [row.slug, row.decision, row.fp_exact, row.fp_loose, row.user_id, row.created_at].join("|");
}

export async function signApproval(row, secret) {
  if (!secret) throw new Error("AUTH_SECRET is not set");
  return toHex(await crypto.subtle.sign("HMAC", await approvalKey(secret), enc.encode(approvalPayload(row))));
}

export async function verifyApproval(row, secret) {
  if (!row?.signature || !secret) return false;
  const expected = await signApproval(row, secret);
  if (expected.length !== row.signature.length) return false;
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ row.signature.charCodeAt(i);
  return diff === 0;
}

// Різниця «було → стало» за словами (для повторного погодження показуємо лише її).
function tokens(text) {
  return String(text || "").match(/\s+|[^\s]+/gu) || [];
}

export function wordDiff(before, after) {
  const a = tokens(before), b = tokens(after);
  // Спільні початок і кінець відкидаємо, щоб LCS рахувати лише для зміненої середини.
  let start = 0;
  while (start < a.length && start < b.length && a[start] === b[start]) start++;
  let endA = a.length, endB = b.length;
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) { endA--; endB--; }
  const midA = a.slice(start, endA), midB = b.slice(start, endB);
  const ops = [];
  if (midA.length * midB.length > 4_000_000) {
    ops.push({ op: "del", text: midA.join("") }, { op: "add", text: midB.join("") });
  } else {
    const n = midA.length, m = midB.length;
    const dp = Array.from({ length: n + 1 }, () => new Uint32Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) {
      dp[i][j] = midA[i] === midB[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
    let i = 0, j = 0;
    const push = (op, text) => {
      const last = ops[ops.length - 1];
      if (last && last.op === op) last.text += text; else ops.push({ op, text });
    };
    while (i < n && j < m) {
      if (midA[i] === midB[j]) { push("same", midA[i]); i++; j++; }
      else if (dp[i + 1][j] >= dp[i][j + 1]) { push("del", midA[i]); i++; }
      else { push("add", midB[j]); j++; }
    }
    while (i < n) push("del", midA[i++]);
    while (j < m) push("add", midB[j++]);
  }
  return { prefix: a.slice(0, start).join(""), ops, suffix: a.slice(endA).join("") };
}

// Поля, які змінилися між погодженим і поточним змістом.
export function changedFields(approved, current) {
  const fields = [];
  for (const k of [...TEXT_FIELDS, "cover", "coverHash"]) {
    if (String(approved?.[k] || "") !== String(current?.[k] || "")) fields.push(k);
  }
  return fields;
}

export const FIELD_LABELS = {
  title: "Заголовок",
  excerpt: "Лід (excerpt)",
  bodyMd: "Текст",
  coverCaption: "Підпис до обкладинки",
  cover: "Обкладинка (файл чи адреса)",
  coverHash: "Обкладинка (саме зображення)"
};
