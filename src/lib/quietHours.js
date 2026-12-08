// Тиха пора для соцмереж (рішення Андрія Яніцького, 08.12.2026): з 20:00 до 08:00 за Києвом
// автопостинг у Threads, Telegram і Bluesky не публікує нічого. Новини, що вийшли ввечері,
// ідуть уранці по черзі, від старших до новіших.
export const QUIET_FROM_HOUR = 20;
export const QUIET_UNTIL_HOUR = 8;

const kyivHour = new Intl.DateTimeFormat("en-GB", { timeZone: "Europe/Kyiv", hour: "numeric", hourCycle: "h23" });

export function isSocialQuietTime(now = new Date()) {
  const hour = Number(kyivHour.format(now));
  return hour >= QUIET_FROM_HOUR || hour < QUIET_UNTIL_HOUR;
}
