// Темна тема (01.01.2027). Один рядок у <head>: якщо читач обрав темну (кука pm_theme),
// скрипт теми вантажиться до першого показу сторінки — без білого спалаху.
// Для світлої теми нічого не завантажується. Той самий рядок стоїть у статичних сайтах репозиторію.
export const THEME_BOOT = `<script>/(?:^|;\\s*)pm_theme=dark(?:;|$)/.test(document.cookie)&&document.write('<script src="https://news.promedia.report/js/promedia-theme.js"><\\/script>')</script>`;

export async function withThemeBoot(response) {
  if (!response || !/^text\/html/i.test(response.headers.get("Content-Type") || "") || !response.body) return response;
  const body = await response.text();
  const headers = new Headers(response.headers);
  headers.delete("Content-Length");
  return new Response(body.includes("promedia-theme.js") ? body : body.replace("</head>", () => THEME_BOOT + "\n</head>"),
    { status: response.status, statusText: response.statusText, headers });
}
