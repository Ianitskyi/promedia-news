#!/usr/bin/env python3
"""
Збирає сторінки opensuspilne.promedia.report із одного джерела src/page.html.

src/page.html — усі розділи сайту в одному файлі (стилі, секції, скрипт). Цей скрипт розкладає їх
на окремі сторінки в public/: головна з вежею і панеллю, далі «Роки», «Бюджет», «Правління»,
«Закупівлі», «Платежі», «Джерела». Спільні стилі йдуть у public/styles.css, скрипт — у public/app.js.

Правити треба src/page.html (і списки нижче), потім запустити:  python3 build.py
"""
import os, re

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = "https://opensuspilne.promedia.report"
src = open(os.path.join(HERE, "src", "page.html"), encoding="utf-8").read()

head_css = re.search(r"<style>(.*?)</style></head>", src, re.S).group(1)
body = src[src.index("</head><body>") + len("</head><body>"):]
css = head_css + "\n" + "\n".join(re.findall(r"<style>(.*?)</style>", body, re.S))
sections = {m.group(1): m.group(0) for m in re.finditer(r'<section id="(\w+)".*?</section>', body, re.S)}
js = re.search(r"<script>(\{.*\})</script></body></html>\s*$", src, re.S).group(1)

# адреса, назва в меню, заголовок вкладки, опис, розділи
PAGES = [
    ("", "Головна", "Прозоре Суспільне", "Куди йдуть гроші Суспільного: витрати НСТУ, бюджет, винагорода правління, закупівлі Prozorro і платежі через Казначейство. Бета-версія незалежного проєкту ГО «ПроМедіа».", ["hero", "panel", "CARDS"]),
    ("roky", "Порівняння років", "Порівняння років: як змінювалися витрати", "Витрати Суспільного за 2018–2025 роки: порівняння розділів витрат, кількість працівників, підтримка з бюджету, прибуток і збиток.", ["porivniannia", "roky", "r2026"]),
    ("biudzhet", "Гроші з бюджету", "Гроші з бюджету: скільки дає держава", "Скільки держава закладала на Суспільне у 2021–2027 роках, скільки фактично перерахувала і на що пішли бюджетні гроші у 2025 році.", ["biudzhet", "napriamy"]),
    ("pravlinnia", "Правління", "Правління: винагорода і декларації", "Скільки отримують члени правління Суспільного, їхні декларації в реєстрі НАЗК і висновки аудиторів.", ["kerivnytstvo"]),
    ("zakupivli", "Закупівлі", "Закупівлі Суспільного в Prozorro", "Пошук по всіх закупівлях НСТУ в Prozorro з 2017 року: предмет, постачальник, сума договору.", ["zakupivli"]),
    ("platezhi", "Окремі платежі", "Окремі платежі Суспільного через Казначейство", "Кожен платіж центральної дирекції та філій НСТУ за 2025–2026 роки з порталу Є-Data: кому, скільки, за що.", ["platezhi", "sup"]),
    ("dzherela", "Джерела", "Звідки цифри", "Джерела даних «Прозорого Суспільного», методика і розкриття.", ["dzherela"]),
]
CARDS = [
    ("roky", "Порівняння років", "1 312 → 2 465 млн грн", "так зросли витрати з 2018 до 2025 року. Порівняння розділів витрат рік до року."),
    ("biudzhet", "Гроші з бюджету", "3 055 млн грн", "закладено на 2027 рік. Скільки держава обіцяла і скільки перерахувала."),
    ("pravlinnia", "Правління", "17,75 млн грн", "отримали семеро членів правління у 2024 році. Поіменно, з деклараціями."),
    ("zakupivli", "Закупівлі", "6 127 закупівель", "у Prozorro з 2017 року. Пошук за предметом і постачальником."),
    ("platezhi", "Окремі платежі", "23 630 платежів", "через Казначейство за 2025–2026 роки. Кому, скільки, за що."),
]
EXTRA_CSS = """
.bar{background:var(--y);color:var(--k);padding:14px max(5vw,16px)}.bar .in{display:flex;gap:12px 24px;flex-wrap:wrap;align-items:center;justify-content:space-between}
.bar .nm{font:600 20px/1.1 Unbounded,"Golos Text",sans-serif;text-decoration:none}.bar small{display:block;font-size:13px;margin-top:3px}
nav.pn a[aria-current=page]{background:#fff;color:var(--k);box-shadow:inset 0 0 0 2px var(--k);text-decoration:underline;text-underline-offset:4px}
.first{padding-top:clamp(28px,4vw,56px)!important}.first>.in{border-top:0!important;padding-top:0!important}
#cards{background:var(--bg)}.cards{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:16px;margin-top:20px}
.cards a{display:grid;gap:6px;align-content:start;padding:16px;border:2px solid var(--ink);text-decoration:none;min-height:170px}.cards a:hover{background:var(--soft)}
.cards span{font-weight:700}.cards b{font:600 22px/1.15 Unbounded,"Golos Text",sans-serif}.cards small{color:var(--mut);font-size:14px}.cards i{font-style:normal;font-weight:700;margin-top:auto}
.foot{padding:24px max(5vw,16px);border-top:2px solid var(--ink);font-size:14px}.foot p{max-width:90ch}
@media(max-width:1000px){.cards{grid-template-columns:repeat(2,minmax(0,1fr))}}@media(max-width:480px){.cards{grid-template-columns:minmax(0,1fr)}.cards a{min-height:0}}
"""


CUR = ' aria-current="page"'


def nav(cur):
    return '<nav class="pn scroll" aria-label="Розділи сайту">' + "".join(
        f'<a href="/{slug}"{CUR if slug == cur else ""}>{name}</a>' for slug, name, *_ in PAGES if slug != "dzherela") + "</nav>"


def cards():
    return ('<section id="cards" class="band"><div class="in"><h2>Далі — подробиці</h2><div class="cards">' + "".join(
        f'<a href="/{slug}"><span>{name}</span><b>{num}</b><small>{txt}</small><i>Відкрити →</i></a>' for slug, name, num, txt in CARDS) + "</div></div></section>")


FOOT = ('<footer class="foot"><div class="in"><p><b>Бета-версія.</b> Незалежний проєкт ГО «ПроМедіа», не сайт Суспільного. Не робіть остаточних висновків лише за даними цього сайту: якщо готуєте матеріал про витрати Суспільного, звірте кожну цифру з першоджерелом і зверніться по коментар до мовника. '
        'ГО «ПроМедіа» публічно закликала збільшити фінансування Суспільного: <a href="/dzherela">звідки цифри і розкриття</a>. '
        'Помітили помилку? Напишіть на info@promedia.report.</p></div></footer>')

out = os.path.join(HERE, "public")
open(os.path.join(out, "styles.css"), "w", encoding="utf-8").write(css + EXTRA_CSS)
open(os.path.join(out, "app.js"), "w", encoding="utf-8").write(js + "\n")
for slug, name, title, desc, parts in PAGES:
    url = f"{SITE}/{slug}"
    full = title if not slug else f"{title} — Прозоре Суспільне"
    html = []
    first = True
    for part in parts:
        sec = cards() if part == "CARDS" else sections[part]
        if part == "hero":
            sec = sec.replace("<!--NAV-->", nav(slug))
        elif first:
            sec = sec.replace('class="band', 'class="band first', 1)
        first = False
        html.append(sec)
    bar = "" if not slug else (f'<header class="bar"><div class="in"><div><a class="nm" href="/">Прозоре Суспільне</a>'
                               f'<small><b>Бета-версія.</b> Незалежний проєкт ГО «ПроМедіа», не сайт Суспільного</small></div>{nav(slug)}</div></header>')
    page = f'''<!DOCTYPE html>
<html lang="uk"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>{full}</title>
<meta name="description" content="{desc}">
<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="icon" href="/favicon-32.png" sizes="32x32" type="image/png"><link rel="apple-touch-icon" href="/apple-touch-icon.png">
<link rel="canonical" href="{url}">
<meta property="og:type" content="website"><meta property="og:site_name" content="Прозоре Суспільне"><meta property="og:locale" content="uk_UA">
<meta property="og:url" content="{url}">
<meta property="og:title" content="{'Прозоре Суспільне: куди йдуть гроші суспільного мовника' if not slug else full}">
<meta property="og:description" content="{desc}">
<meta property="og:image" content="{SITE}/og.png"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">
<meta property="og:image:alt" content="Прозоре Суспільне. Малюнок телецентру «Олівець», де вікна розфарбовані за статтями витрат.">
<meta name="twitter:card" content="summary_large_image"><meta name="twitter:image" content="{SITE}/og.png">
<link href="https://fonts.googleapis.com/css2?family=Unbounded:wght@600&family=Golos+Text:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/styles.css">
<script async src="https://news.promedia.report/js/promedia-analytics.js"></script>
<script>/(?:^|;\\s*)pm_theme=dark(?:;|$)/.test(document.cookie)&&document.write('<script src="https://news.promedia.report/js/promedia-theme.js"><\\/script>')</script>
</head><body>
<promedia-global-header></promedia-global-header>
{bar}
{"".join(html)}
{FOOT}
<promedia-global-footer></promedia-global-footer>
<script src="/app.js"></script><script defer src="https://news.promedia.report/js/promedia-global-shell.js"></script><script defer src="https://news.promedia.report/js/promedia-memorial-popup.js"></script></body></html>
'''
    open(os.path.join(out, (slug or "index") + ".html"), "w", encoding="utf-8").write(page)
    print((slug or "index") + ".html", len(page))

# Сайт відкрито для пошуковиків (рішення Андрія Яніцького, 02.01.2027: «відкривай для пошуковиків»).
open(os.path.join(out, "robots.txt"), "w", encoding="utf-8").write("User-agent: *\nAllow: /\nSitemap: " + SITE + "/sitemap.xml\n")
open(os.path.join(out, "sitemap.xml"), "w", encoding="utf-8").write(
    '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n'
    + "".join(f"<url><loc>{SITE}/{p[0]}</loc></url>\n" for p in PAGES) + "</urlset>\n")

# Список сторінок для спільного пошуку ProMedia збирається з цього файла: оновлюємо його одразу,
# щоб нова картка чи сторінка потрапляла в пошук без окремої команди.
import subprocess, sys
_gen = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "scripts", "build-network-pages.py")
if os.path.exists(_gen):
    subprocess.run([sys.executable, _gen], check=True)
