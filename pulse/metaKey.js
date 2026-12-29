// Ключ Facebook-сторінки лише для читання статистики (рішення Андрія Яніцького, 29.12.2026).
// Окремий від автопостингу: Пульс приймає тільки токен без прав публікувати.
// На /setup вводять короткий користувацький токен із Graph API Explorer і секрет застосунку.
// Обидва потрібні лише для обміну й не зберігаються; у pulse_kv лягає тільки токен сторінки.

const API = "https://graph.facebook.com/v23.0";
const APP_ID = "1666463251597048"; // застосунок «ProMedia News»
const PAGE_USERNAME = "promediaukraine";
export const META_TOKEN_KEY = "meta_stat_page_token";
export const READ_SCOPES = ["pages_show_list", "pages_read_engagement", "read_insights", "instagram_basic", "instagram_manage_insights"];
const ALLOWED = new Set([...READ_SCOPES, "public_profile", "email", "business_management"]);

async function get(fetchImpl, path, params) {
  const url = new URL(`${API}/${path}`);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  const res = await fetchImpl(url.toString());
  const data = await res.json().catch(() => ({}));
  if (!res.ok || data.error) throw new Error(String(data.error?.message || res.status).slice(0, 200));
  return data;
}

// Повертає { token, page, instagram }; кидає зрозумілу помилку, якщо токен не підходить.
export async function exchangeMetaKey(userToken, appSecret, fetchImpl = fetch) {
  const { data: info } = await get(fetchImpl, "debug_token", { input_token: userToken, access_token: `${APP_ID}|${appSecret}` });
  if (!info?.is_valid || String(info.app_id) !== APP_ID) throw new Error("токен недійсний або створений не в застосунку «ProMedia News».");
  const scopes = info.scopes || [];
  const extra = scopes.filter((s) => !ALLOWED.has(s));
  if (extra.length) throw new Error(`токен має зайві права: ${extra.join(", ")}. Приберіть їх у Graph API Explorer і створіть токен ще раз.`);
  const missing = READ_SCOPES.filter((s) => !scopes.includes(s));
  if (missing.length) throw new Error(`токену бракує дозволів: ${missing.join(", ")}.`);
  const long = await get(fetchImpl, "oauth/access_token", { grant_type: "fb_exchange_token", client_id: APP_ID, client_secret: appSecret, fb_exchange_token: userToken });
  const pages = await get(fetchImpl, "me/accounts", { fields: "name,username,access_token,instagram_business_account{username}", limit: "100", access_token: long.access_token });
  const page = (pages.data || []).find((p) => String(p.username).toLowerCase() === PAGE_USERNAME);
  if (!page?.access_token) throw new Error(`серед дозволених сторінок немає ${PAGE_USERNAME}.`);
  return { token: page.access_token, page: page.name, instagram: page.instagram_business_account?.username || null };
}
