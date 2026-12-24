// Правило відсіву ботів для Пульсу (пояснення — у worker.js, «Чистка від ботів»).
export const BOT_ALWAYS = ["Singapore"];
export const BOT_NEVER = ["Ukraine"];
export const BOT_MIN_SESSIONS = 30;
export const BOT_MAX_ENGAGED = 0.15;

export function pickBotCountries(rows) {
  return rows.filter((r) => !BOT_NEVER.includes(r.country) && (BOT_ALWAYS.includes(r.country)
    || (r.sessions >= BOT_MIN_SESSIONS && r.engagedSessions / r.sessions < BOT_MAX_ENGAGED)));
}
