// Перевірка, що запит прийшов із нашого GitHub Actions (рішення Андрія Яніцького, 22.12.2026: закрити запуск
// фактчеку від сторонніх). Замість пароля, який треба зберігати й міняти, — короткоживучий токен GitHub (OIDC):
// GitHub підписує, з якого репозиторію, гілки й workflow іде запит, а Worker звіряє підпис із відкритими ключами
// GitHub. Токен живе кілька хвилин; запустити workflow можуть лише ті, хто має право запису в репозиторій.

const ISSUER = "https://token.actions.githubusercontent.com";
const JWKS_URL = `${ISSUER}/.well-known/jwks`;
export const REVIEW_AUDIENCE = "promedia-editorial-review";
const REPOSITORY = "Ianitskyi/promedia-news";
const WORKFLOW_REF = `${REPOSITORY}/.github/workflows/editorial-review.yml@refs/heads/main`;
const SKEW = 60; // секунд

const bytes = (s) => Uint8Array.from(atob(s.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
const decode = (s) => JSON.parse(new TextDecoder().decode(bytes(s)));
const same = (a, b) => String(a || "").toLowerCase() === b.toLowerCase();

// true лише для чинного токена нашого workflow з гілки main; будь-яка помилка — false.
export async function isTrustedReviewRequest(request, { fetcher = fetch, now = Date.now() } = {}) {
  try {
    const token = (request.headers.get("Authorization") || "").match(/^Bearer ([\w-]+\.[\w-]+\.[\w-]+)$/)?.[1];
    if (!token) return false;
    const [h, p, s] = token.split(".");
    const header = decode(h);
    const c = decode(p);
    const sec = now / 1000;
    if (header.alg !== "RS256" || !header.kid) return false;
    if (c.iss !== ISSUER || c.aud !== REVIEW_AUDIENCE) return false;
    if (!(Number(c.exp) > sec - SKEW) || !(Number(c.nbf ?? c.iat) < sec + SKEW)) return false;
    if (!same(c.repository, REPOSITORY) || !same(c.workflow_ref, WORKFLOW_REF)) return false;
    if (c.event_name !== "workflow_dispatch") return false;

    const res = await fetcher(JWKS_URL);
    if (!res.ok) return false;
    const jwk = ((await res.json()).keys || []).find(k => k.kid === header.kid && k.kty === "RSA");
    if (!jwk) return false;
    const key = await crypto.subtle.importKey("jwk", { kty: "RSA", n: jwk.n, e: jwk.e, alg: "RS256", ext: true },
      { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]);
    return await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, bytes(s), new TextEncoder().encode(`${h}.${p}`));
  } catch (e) {
    console.warn("review auth failed", e && e.message);
    return false;
  }
}
