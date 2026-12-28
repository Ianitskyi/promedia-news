#!/usr/bin/env python3
"""Збирає сторінку «Редакційні стандарти» на promedia.report з Markdown.

Джерело правди — main-site/standards/<lang>.md (шапка title/description/updated/updatedLabel).
Щоб оновити стандарти: правимо .md (і українську, і англійську), міняємо дату в `updated`,
запускаємо `python3 main-site/build-standards.py` і комітимо результат.

Результат:
  main-site/static/editorial-standards/index.html     (UA)
  main-site/static/en/editorial-standards/index.html  (EN; на неї ведуть і CRH/DE/PL/FR)
Картинка для соцмереж — main-site/static/assets/og/editorial-standards-<lang>.png
(перемалювати: python3 main-site/build-standards.py --og, потрібен Google Chrome).
"""
import html
import pathlib
import re
import subprocess
import sys
import tempfile

import markdown

ROOT = pathlib.Path(__file__).resolve().parent
SRC = ROOT / "standards"
STATIC = ROOT / "static"
SITE = "https://promedia.report"
PAGES = {"uk": "/editorial-standards/", "en": "/en/editorial-standards/"}


def parse(lang):
    text = (SRC / f"{lang}.md").read_text(encoding="utf-8")
    m = re.match(r"---\n(.*?)\n---\n", text, re.S)
    meta = dict(line.split(": ", 1) for line in m.group(1).splitlines())
    body = markdown.markdown(text[m.end():], extensions=["sane_lists"])
    # Зовнішні посилання відкриваємо в новій вкладці.
    body = re.sub(r'<a href="(https?://(?!promedia\.report)[^"]+)"',
                  r'<a href="\1" target="_blank" rel="noopener"', body)
    return meta, body


STYLE = """
.pm-standards{padding:48px 0 70px;background:#fcfbf7;color:#0d0c5c}
.pm-standards .container{max-width:860px;margin:0 auto;padding:0 20px}
.pm-standards h1{font-size:clamp(2.2rem,5vw,3.4rem);font-weight:800;line-height:1.05;margin:0 0 12px;color:#0d0c5c}
@media(max-width:400px){.pm-standards h1,.pm-standards h2,.pm-standards h3{font-size:1.5rem;hyphens:auto}.pm-standards *{min-width:0;overflow-wrap:anywhere}}
.pm-standards .pm-updated{margin:28px 0 0;color:#6b6c86;font-size:.95rem}
.pm-standards h2{font-size:1.45rem;line-height:1.2;margin:38px 0 12px;color:#0d0c5c}
.pm-standards p,.pm-standards li{line-height:1.65;color:#31324d;font-size:1.05rem}
.pm-standards p{margin:0 0 14px}
.pm-standards ul,.pm-standards ol{margin:8px 0 18px;padding-left:1.4rem}
.pm-standards li{margin:0 0 8px}
.pm-standards a{color:#0d0c5c;text-decoration:underline;text-underline-offset:3px}
.pm-standards strong{color:#0d0c5c}
"""


def page(lang, meta, body):
    url = SITE + PAGES[lang]
    og = f"{SITE}/assets/og/editorial-standards-{lang}.png"
    title = html.escape(meta["title"])
    desc = html.escape(meta["description"])
    alts = "\n".join(
        f'<link rel="alternate" hreflang="{l}" href="{SITE}{p}">' for l, p in PAGES.items()
    ) + f'\n<link rel="alternate" hreflang="x-default" href="{SITE}{PAGES["uk"]}">'
    return f"""<!doctype html>
<html lang="{lang}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>{title} | ProMedia</title>
<meta name="description" content="{desc}">
<link rel="canonical" href="{url}">
{alts}
<link rel="stylesheet" href="/assets/css/theme.css">
<link rel="stylesheet" href="/assets/css/design-system.css">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@100..900&display=swap" rel="stylesheet">
<style>{STYLE}</style>
<meta property="og:type" content="website">
<meta property="og:site_name" content="ProMedia">
<meta property="og:title" content="{title} — ProMedia">
<meta property="og:description" content="{desc}">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{og}">
<!-- Google Analytics 4 -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-D8TM22QR9R"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){{dataLayer.push(arguments);}}
  gtag('js', new Date());
  gtag('config', 'G-D8TM22QR9R');
</script>
</head>
<body>
<promedia-global-header></promedia-global-header>
<main class="pm-standards">
<div class="container">
<h1>{title}</h1>
{body}
<p class="pm-updated">{html.escape(meta["updatedLabel"])}: {html.escape(meta["updated"])}</p>
</div>
</main>
<promedia-global-footer></promedia-global-footer>
<script defer src="https://news.promedia.report/js/promedia-global-shell.js"></script>
</body>
</html>
"""


OG = {
    "uk": ("Редакційні стандарти", "Як ми перевіряємо факти, працюємо зі ШІ<br>і виправляємо помилки"),
    "en": ("Editorial standards", "How we check facts, work with AI<br>and correct mistakes"),
}


def og_cards():
    logo = (STATIC / "assets" / "logo-footer.svg").resolve().as_uri()
    out = STATIC / "assets" / "og"
    for lang, (title, sub) in OG.items():
        doc = f"""<!doctype html><html><head><meta charset="utf-8"><style>
html,body{{margin:0;width:1200px;height:630px;overflow:hidden}}
body{{background:#08083a;color:#fff;font-family:Montserrat,Arial,sans-serif;position:relative}}
.k{{position:absolute;left:80px;top:70px;font-size:26px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#ffac33}}
h1{{position:absolute;left:80px;top:150px;right:80px;margin:0;font-size:96px;line-height:1.02;font-weight:800}}
p{{position:absolute;left:80px;top:400px;margin:0;font-size:36px;line-height:1.3;font-weight:500;color:#d9dcf0}}
.bar{{position:absolute;left:0;right:0;bottom:0;height:14px;background:#ffac33}}
img{{position:absolute;right:80px;top:56px;width:190px}}
</style></head><body><div class="k">promedia.report</div><img src="{logo}" alt="">
<h1>{title}</h1><p>{sub}</p><div class="bar"></div></body></html>"""
        with tempfile.NamedTemporaryFile("w", suffix=".html", delete=False, encoding="utf-8") as f:
            f.write(doc)
        target = out / f"editorial-standards-{lang}.png"
        subprocess.run(["google-chrome", "--headless=new", "--no-sandbox", "--hide-scrollbars",
                        "--window-size=1200,630", f"--screenshot={target}", f"file://{f.name}"],
                       check=True, capture_output=True)
        print("og:", target.relative_to(ROOT.parent))


def main():
    for lang, path in PAGES.items():
        meta, body = parse(lang)
        target = STATIC / path.strip("/") / "index.html"
        target.parent.mkdir(parents=True, exist_ok=True)
        target.write_text(page(lang, meta, body), encoding="utf-8")
        print("page:", target.relative_to(ROOT.parent))
    if "--og" in sys.argv:
        og_cards()


if __name__ == "__main__":
    main()
