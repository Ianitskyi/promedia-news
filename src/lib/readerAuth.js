// Вхід читача через спільний акаунт ПроМедіа (OAuth 2.1 сервер Supabase, варіант А, W04).
// Контракти W04: news — серверний клієнт; PKCE + state; довіряємо лише ID-токену (ES256, JWKS);
// токени доступу й оновлення відкидаються; власна cookie-сесія лише для news.promedia.report.

const enc = new TextEncoder();
export const SESSION_COOKIE = "pm_reader";
export const SESSION_DAYS = 30;
export const LOGIN_STATE_MINUTES = 10;

export function b64url(bytes) {
  let s = "";
  for (const b of new Uint8Array(bytes)) s += String.fromCharCode(b);
  return btoa(s).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}
function b64urlDecode(str) {
  const s = str.replace(/-/g, "+").replace(/_/g, "/") + "===".slice((str.length + 3) % 4);
  return Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
}
export function randomToken(bytes = 32) {
  return b64url(crypto.getRandomValues(new Uint8Array(bytes)));
}
export async function sha256b64url(text) {
  return b64url(await crypto.subtle.digest("SHA-256", enc.encode(text)));
}

/** Налаштування з env. Без усіх значень вхід вимкнений. */
export function readerAuthConfig(env) {
  const issuer = (env.READER_AUTH_ISSUER || "").replace(/\/$/, "");
  const cfg = {
    enabled: env.READER_ACCOUNTS_ENABLED === "true",
    issuer,
    clientId: env.READER_OAUTH_CLIENT_ID || "",
    clientSecret: env.READER_OAUTH_CLIENT_SECRET || "",
    redirectUri: env.READER_OAUTH_REDIRECT_URI || "",
  };
  cfg.ready = cfg.enabled && !!(cfg.issuer && cfg.clientId && cfg.clientSecret && cfg.redirectUri);
  return cfg;
}

/** Лише відносні шляхи цього сайту — захист від відкритого перенаправлення. */
export function safeReturnTo(value) {
  const v = String(value || "/");
  return v.startsWith("/") && !v.startsWith("//") && !v.startsWith("/\\") ? v.slice(0, 500) : "/";
}

export async function buildAuthorizeUrl(cfg, { state, codeVerifier }) {
  const challenge = await sha256b64url(codeVerifier);
  const u = new URL(`${cfg.issuer}/oauth/authorize`);
  u.search = new URLSearchParams({
    response_type: "code", client_id: cfg.clientId, redirect_uri: cfg.redirectUri,
    scope: "openid email profile", state, code_challenge: challenge, code_challenge_method: "S256",
  }).toString();
  return u.toString();
}

export async function exchangeCode(cfg, { code, codeVerifier }, fetchImpl = fetch) {
  const res = await fetchImpl(`${cfg.issuer}/oauth/token`, {
    method: "POST",
    headers: {
      "content-type": "application/x-www-form-urlencoded",
      authorization: "Basic " + btoa(`${cfg.clientId}:${cfg.clientSecret}`),
    },
    body: new URLSearchParams({ grant_type: "authorization_code", code, redirect_uri: cfg.redirectUri, code_verifier: codeVerifier }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.id_token) throw new Error(`token_exchange_failed:${res.status}:${json.error || ""}`);
  return json.id_token; // access_token і refresh_token свідомо відкидаємо (контракт W04)
}

/**
 * Перевіряє ID-токен: підпис ES256 за JWKS, iss, aud, exp, iat.
 * Повертає {sub, email, name}. getJwks() — функція, що повертає {keys:[...]} (можна кешувати).
 */
export async function verifyIdToken(idToken, cfg, getJwks, now = Date.now()) {
  const parts = String(idToken).split(".");
  if (parts.length !== 3) throw new Error("malformed");
  const header = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[0])));
  const payload = JSON.parse(new TextDecoder().decode(b64urlDecode(parts[1])));
  if (header.alg !== "ES256") throw new Error("alg");
  const jwks = await getJwks();
  const jwk = (jwks.keys || []).find((k) => k.kid === header.kid && k.kty === "EC");
  if (!jwk) throw new Error("kid");
  const key = await crypto.subtle.importKey("jwk", { kty: "EC", crv: "P-256", x: jwk.x, y: jwk.y, ext: true }, { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"]);
  const ok = await crypto.subtle.verify({ name: "ECDSA", hash: "SHA-256" }, key, b64urlDecode(parts[2]), enc.encode(`${parts[0]}.${parts[1]}`));
  if (!ok) throw new Error("signature");
  const sec = Math.floor(now / 1000);
  if (payload.iss !== cfg.issuer) throw new Error("iss");
  const aud = Array.isArray(payload.aud) ? payload.aud : [payload.aud];
  if (!aud.includes(cfg.clientId)) throw new Error("aud");
  if (typeof payload.exp !== "number" || payload.exp < sec - 60) throw new Error("exp");
  if (typeof payload.iat === "number" && payload.iat > sec + 300) throw new Error("iat");
  if (!/^[0-9a-f-]{36}$/i.test(payload.sub || "")) throw new Error("sub");
  return { sub: payload.sub, email: payload.email || null, name: payload.name || payload.user_metadata?.full_name || null };
}

export function sessionCookie(token, { secure = true } = {}) {
  return `${SESSION_COOKIE}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${SESSION_DAYS * 86400}${secure ? "; Secure" : ""}`;
}
export function clearSessionCookie({ secure = true } = {}) {
  return `${SESSION_COOKIE}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0${secure ? "; Secure" : ""}`;
}
export function readSessionToken(request) {
  const m = (request.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${SESSION_COOKIE}=([A-Za-z0-9_-]{20,100})`));
  return m ? m[1] : null;
}
/** Запит читача з сесією не можна кешувати на edge (контракт W04). */
export function hasReaderSession(request) {
  return readSessionToken(request) !== null;
}
