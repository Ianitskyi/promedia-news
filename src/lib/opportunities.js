// Розділ «Можливості» (рішення Андрія Яніцького, 12.12.2026).
// Тренінги, конкурси, премії, стипендії, гранти, резиденції — усе це «Можливості».
// Кожна така новина має тег «Можливості» і поле "deadline" у JSON (колонка articles.deadline_at, UTC ISO).
// На сторінці /?tag=Можливості вони стоять за дедлайном: найближчий угорі; ті, де дедлайн минув, —
// окремим блоком «Завершені» внизу. Заголовок завжди закінчується на «…: дедлайн 1 січня».
import { kyivDayEndUtc, kyivDate, addDays } from "./pinning.js";

export const OPPORTUNITY_TAG = "Можливості";
const TZ = "Europe/Kyiv";

export function isOpportunity(tags) {
  return Array.isArray(tags) && tags.some(t => String(t).trim().toLocaleLowerCase("uk") === "можливості");
}

function kyivOffsetMinutes(date) {
  const parts = Object.fromEntries(new Intl.DateTimeFormat("en-US", {
    timeZone: TZ, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit"
  }).formatToParts(date).map(p => [p.type, p.value]));
  const asUtc = Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second);
  return Math.round((asUtc - Math.floor(date.getTime() / 1000) * 1000) / 60000);
}

// "2027-01-01" — до кінця цього дня за Києвом;
// "2027-01-01T18:00" — о 18:00 за Києвом; "2027-01-01T18:00:00+01:00" — точний момент.
// Повертає { at: UTC ISO } або { error }.
// "rolling" — набір без кінцевої дати (заголовок «…: без дедлайну»); в актуальних стоїть після датованих.
export function resolveDeadline(value) {
  const s = String(value || "").trim();
  if (s === "rolling") return { at: "rolling", rolling: true };
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) return { at: kyivDayEndUtc(s) };
  const local = s.match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})(?::(\d{2}))?$/);
  if (local) {
    const naive = Date.UTC(+local[1], +local[2] - 1, +local[3], +local[4], +local[5], +(local[6] || 0));
    let offset = kyivOffsetMinutes(new Date(naive));
    offset = kyivOffsetMinutes(new Date(naive - offset * 60000));
    return { at: new Date(naive - offset * 60000).toISOString() };
  }
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/.test(s)) {
    const d = new Date(s);
    if (!isNaN(d)) return { at: d.toISOString() };
  }
  return { error: `незрозумілий дедлайн «${s}»: треба "2027-01-01" або "2027-01-01T18:00"` };
}

// Останній день подання за Києвом ("YYYY-MM-DD"). Дедлайн «до кінця дня» зберігається як 00:00
// наступного дня, тому віднімаємо секунду.
export function deadlineDay(deadlineAt) {
  const d = new Date(deadlineAt);
  if (isNaN(d)) return "";
  return kyivDate(new Date(d.getTime() - 1000));
}

export function isRolling(deadlineAt) { return deadlineAt === "rolling"; }

export function isExpired(deadlineAt, now = new Date()) {
  const d = new Date(deadlineAt);
  return !isNaN(d) && d.getTime() <= now.getTime();
}

// Скільки календарних днів (за Києвом) лишилося до останнього дня: 0 — сьогодні.
export function daysLeft(deadlineAt, now = new Date()) {
  const day = deadlineDay(deadlineAt);
  if (!day) return null;
  const today = kyivDate(now);
  const [a, b] = [today, day].map(x => Date.UTC(...x.split("-").map((n, i) => i === 1 ? +n - 1 : +n)));
  return Math.round((b - a) / 86400000);
}

const LOCALE = { uk: "uk-UA", en: "en-GB", crh: "uk-UA", de: "de-DE", pl: "pl-PL", fr: "fr-FR", ja: "ja-JP" };
const CRH_MONTHS = ["yanvar", "fevral", "mart", "aprel", "mayıs", "iyun", "iyul", "avgust", "sentâbr", "oktâbr", "noyabr", "dekabr"];

export function formatDeadlineDay(deadlineAt, lang = "uk", now = new Date()) {
  const day = deadlineDay(deadlineAt);
  if (!day) return "";
  const [y, m, d] = day.split("-").map(Number);
  const showYear = y !== +kyivDate(now).slice(0, 4);
  if (lang === "crh") return `${d} ${CRH_MONTHS[m - 1]}${showYear ? ` ${y}` : ""}`;
  const opts = { day: "numeric", month: "long", timeZone: "UTC" };
  if (showYear) opts.year = "numeric";
  return new Intl.DateTimeFormat(LOCALE[lang] || "uk-UA", opts).format(new Date(Date.UTC(y, m - 1, d))).replace(/\s*р\.$/, "");
}

const DEADLINE_WORD = { uk: "Дедлайн", en: "Deadline", crh: "Soñki müddet", de: "Frist", pl: "Termin", fr: "Date limite", ja: "締め切り" };
const ROLLING_WORD = { uk: "Без дедлайну", en: "No deadline", crh: "Soñki müddetsiz", de: "Ohne Frist", pl: "Bez terminu", fr: "Sans date limite", ja: "締め切りなし" };
const CLOSED_WORD = { uk: "Завершено", en: "Closed", crh: "Tamamlandı", de: "Abgelaufen", pl: "Zakończono", fr: "Clôturé", ja: "終了" };

function ukDays(n) {
  const m10 = n % 10, m100 = n % 100;
  if (m10 === 1 && m100 !== 11) return `лишився ${n} день`;
  if (m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14)) return `лишилося ${n} дні`;
  return `лишилося ${n} днів`;
}
function plDays(n) {
  if (n === 1) return "został 1 dzień";
  const m10 = n % 10, m100 = n % 100;
  return m10 >= 2 && m10 <= 4 && (m100 < 12 || m100 > 14) ? `zostały ${n} dni` : `zostało ${n} dni`;
}
function leftLabel(n, lang) {
  if (n === 0) return { uk: "сьогодні останній день", en: "last day today", crh: "bugün soñ kün", de: "heute letzter Tag", pl: "dziś ostatni dzień", fr: "dernier jour aujourd’hui", ja: "本日締め切り" }[lang] || "сьогодні останній день";
  if (lang === "en") return n === 1 ? "1 day left" : `${n} days left`;
  if (lang === "crh") return `${n} kün qaldı`;
  if (lang === "de") return n === 1 ? "noch 1 Tag" : `noch ${n} Tage`;
  if (lang === "pl") return plDays(n);
  if (lang === "fr") return n === 1 ? "1 jour restant" : `${n} jours restants`;
  if (lang === "ja") return `残り${n}日`;
  return ukDays(n);
}

// Плашка на картці й на сторінці новини (рішення Андрія Яніцького, 12.12.2026): дата вже є в заголовку
// («…: дедлайн 1 січня»), тож у плашці лише скільки лишилося: «Лишилося 20 днів», «Сьогодні останній день»,
// «Завершено». Для rolling плашки немає (у заголовку «…: без дедлайну»).
export function deadlineBadgeText(deadlineAt, lang = "uk", now = new Date()) {
  if (!deadlineAt || isRolling(deadlineAt)) return "";
  if (!deadlineDay(deadlineAt)) return "";
  if (isExpired(deadlineAt, now)) return CLOSED_WORD[lang] || CLOSED_WORD.uk;
  const n = daysLeft(deadlineAt, now);
  if (n === null || n < 0) return "";
  const t = leftLabel(n, lang);
  return t.charAt(0).toLocaleUpperCase(LOCALE[lang] || "uk-UA") + t.slice(1);
}

// Актуальні — за дедлайном (найближчий перший); без дедлайну — у кінці актуальних, за датою публікації.
// Завершені — від найсвіжішого дедлайну.
export function splitOpportunities(articles, now = new Date()) {
  const open = [], closed = [], undated = [];
  for (const a of articles) {
    if (!a.deadline_at || isNaN(new Date(a.deadline_at))) undated.push(a);
    else if (isExpired(a.deadline_at, now)) closed.push(a);
    else open.push(a);
  }
  open.sort((x, y) => x.deadline_at.localeCompare(y.deadline_at));
  closed.sort((x, y) => y.deadline_at.localeCompare(x.deadline_at));
  undated.sort((x, y) => String(y.published_at || "").localeCompare(String(x.published_at || "")));
  return { open: [...open, ...undated], closed };
}

// Перевірка заголовка можливості: закінчується на «: дедлайн <день> <місяць>[ <рік>]» з тією ж датою, що в полі.
const UK_MONTHS_GEN = ["січня", "лютого", "березня", "квітня", "травня", "червня", "липня", "серпня", "вересня", "жовтня", "листопада", "грудня"];
export function expectedTitleSuffix(deadlineAt) {
  if (isRolling(deadlineAt)) return "без дедлайну";
  const day = deadlineDay(deadlineAt);
  if (!day) return null;
  const [, m, d] = day.split("-").map(Number);
  return `дедлайн ${d} ${UK_MONTHS_GEN[m - 1]}`;
}
export function titleHasDeadline(title, deadlineAt) {
  if (isRolling(deadlineAt)) return /: без дедлайну$/u.test(String(title || "").trim());
  const suffix = expectedTitleSuffix(deadlineAt);
  if (!suffix) return false;
  const re = new RegExp(`: ${suffix}( \\d{4}( року)?)?$`, "u");
  return re.test(String(title || "").trim());
}

export { addDays };
