#!/usr/bin/env node
// Перевірка розкладу публікацій (16.12.2026) за правилами tasks/COMMON.md:
//   • між будь-якими двома матеріалами — щонайменше 1 година (рішення 14.12.2026);
//   • 00:00–06:59 за Києвом нічого не ставимо, крім "urgent": true (03.12.2026; випадок 13.12: п'ять
//     нічних новин без urgent злиплися о 07:00);
//   • не більше одного великого матеріалу (стаття або cardStyle "hero") на день.
//
//   node scripts/schedule-check.mjs            — конфлікти серед запланованого (exit 1, якщо є)
//   node scripts/schedule-check.mjs --next     — найближче вільне вікно від зараз
//   node scripts/schedule-check.mjs --next --after 2026-12-20T09:00:00+02:00 [--big]
//
// Уже заплановане скрипт не зсуває: це робить сесія за проханням редактора (правило COMMON.md).
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const GAP_MIN = 60;
const TZ = "Europe/Kyiv";

export function kyivParts(t) {
  const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hourCycle: "h23",
    year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit" })
    .formatToParts(new Date(t)).map(x => [x.type, x.value]));
  return { day: `${p.year}-${p.month}-${p.day}`, hour: Number(p.hour), minute: Number(p.minute) };
}

// ISO з київським зміщенням (+02:00 узимку, +03:00 улітку).
export function kyivIso(t) {
  const p = kyivParts(t);
  const asUtc = Date.parse(`${p.day}T${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}:00Z`);
  const off = Math.round((asUtc - Math.floor(t / 60000) * 60000) / 60000);
  const sign = off >= 0 ? "+" : "-", h = String(Math.floor(Math.abs(off) / 60)).padStart(2, "0"), m = String(Math.abs(off) % 60).padStart(2, "0");
  return `${p.day}T${String(p.hour).padStart(2, "0")}:${String(p.minute).padStart(2, "0")}:00${sign}${h}:${m}`;
}

const isBig = a => (a.tags || []).includes("Статті") || a.cardStyle === "hero";

export function loadItems(dir) {
  return readdirSync(dir).filter(f => f.endsWith(".json")).flatMap(f => {
    try {
      const a = JSON.parse(readFileSync(join(dir, f), "utf8"));
      const t = Date.parse(a.publishAt || "");
      return Number.isFinite(t) ? [{ file: f, slug: a.slug, t, urgent: Boolean(a.urgent && String(a.approvedBy?.urgentQuote || "").trim()), big: isBig(a) }] : [];
    } catch { return []; }
  }).sort((x, y) => x.t - y.t);
}

export function conflicts(items, now = Date.now()) {
  const out = [];
  const future = items.filter(i => i.t > now);
  for (const i of future) {
    const k = kyivParts(i.t);
    if (k.hour < 7 && !i.urgent) out.push({ kind: "night", slug: i.slug, at: kyivIso(i.t), message: `вночі без "urgent": true — скрипт перенесе на 07:00` });
    const near = items.find(j => j !== i && Math.abs(j.t - i.t) < GAP_MIN * 60000 && (j.t < i.t || (j.t === i.t && j.slug < i.slug)));
    // "urgent": true з прямими словами Андрія — пауза не діє (рішення 18.12.2026).
    if (near && !i.urgent && !near.urgent) out.push({ kind: "gap", slug: i.slug, at: kyivIso(i.t), message: `ближче ніж за ${GAP_MIN} хв до «${near.slug}» (${kyivIso(near.t)})` });
  }
  const bigByDay = {};
  for (const i of items.filter(i => i.big)) (bigByDay[kyivParts(i.t).day] ||= []).push(i);
  for (const [day, list] of Object.entries(bigByDay)) {
    if (list.length > 1 && list.some(i => i.t > now)) out.push({ kind: "big", slug: list.map(i => i.slug).join(", "), at: day, message: `${list.length} великі матеріали (стаття або hero) в один день` });
  }
  return out;
}

// Найближче вільне вікно: крок 15 хв, 07:00–23:59 за Києвом, ≥GAP_MIN від усіх матеріалів;
// для великого матеріалу — 07:00 дня, де ще немає великого.
export function nextSlot(items, after = Date.now(), { big = false } = {}) {
  let t = Math.ceil(after / (15 * 60000)) * 15 * 60000;
  for (let i = 0; i < 60 * 24 * 4; i++, t += 15 * 60000) {
    const k = kyivParts(t);
    if (k.hour < 7) continue;
    if (big && !(k.hour === 7 && k.minute === 0)) continue;
    if (big && items.some(j => j.big && kyivParts(j.t).day === k.day)) continue;
    if (items.some(j => Math.abs(j.t - t) < GAP_MIN * 60000)) continue;
    return t;
  }
  return null;
}

function main() {
  const args = process.argv.slice(2);
  const opt = n => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : ""; };
  const items = loadItems(join(process.cwd(), "content", "articles"));
  if (args.includes("--next")) {
    const after = opt("after") ? Date.parse(opt("after")) : Date.now();
    const t = nextSlot(items, after, { big: args.includes("--big") });
    console.log(t ? kyivIso(t) : "вільного вікна в найближчі 60 днів немає");
    return;
  }
  // --files a.json b.json — лише конфлікти, де бере участь хоч один із цих файлів (крок у воркфлоу:
  // файли, змінені пушем; старі конфлікти, які скрипт публікації вже розвів, не повторюємо щоразу).
  const fi = args.indexOf("--files");
  const only = fi >= 0 ? new Set(args.slice(fi + 1).map(x => x.split("/").pop())) : null;
  const bySlug = new Map(items.map(i => [i.slug, i.file]));
  let list = conflicts(items);
  if (only) list = list.filter(c => c.slug.split(", ").some(s => only.has(bySlug.get(s))) ||
    (c.kind === "gap" && [...only].some(f => c.message.includes(`«${items.find(i => i.file === f)?.slug}»`))));
  if (!list.length) { console.log("Розклад без конфліктів."); return; }
  const gh = process.env.GITHUB_ACTIONS ? "::warning::" : "⚠️ ";
  for (const c of list) console.log(`${gh}${c.at} ${c.slug}: ${c.message}`);
  process.exitCode = 1;
}

if (import.meta.url === `file://${process.argv[1]}`) main();
