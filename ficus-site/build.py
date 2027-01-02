#!/usr/bin/env python3
"""Сторінки ficus.promedia.report: public/index.html (uk) і public/en/index.html (en) з одного шаблону.
Тексти інтерфейсу — у public/app.js. Після зміни шаблону чи текстів: python3 ficus-site/build.py"""
from pathlib import Path

ROOT = Path(__file__).parent / "public"
L = {
    "uk": dict(lang="uk", path="/", title="Редакційний фікус", full="Редакційний фікус: облік робочого часу", site="ПроМедіа", og="og-share.jpg",
               desc="Безкоштовний облік робочого часу від ПроМедіа для редакцій і команд: проєкти, колеги, звіти за день, тиждень і місяць, таблиця для звіту донору. Фікус нагадає попити води й перепочити.",
               a1="Маленький живець фікуса в горщику на редакційному столі", a2="Молодий фікус на редакційному столі", a3="Дорослий фікус на редакційному столі", a4="Розкішний фікус на редакційному столі",
               ai="Зображення згенероване ШІ", load="Завантажую…", js="Щоб облік часу працював, увімкніть JavaScript.", other="/en/", ol="en", ot="EN", oa="English version"),
    "en": dict(lang="en", path="/en/", title="Newsroom Ficus", full="Newsroom Ficus: work time tracker", site="ProMedia", og="og-share-en.jpg",
               desc="A free work time tracker by ProMedia for newsrooms and teams: projects, colleagues, daily, weekly and monthly reports, a table for donor reports. The ficus reminds you to drink water and take a break.",
               a1="A small ficus cutting in a pot on a newsroom desk", a2="A young ficus on a newsroom desk", a3="A grown ficus on a newsroom desk", a4="A lush ficus on a newsroom desk",
               ai="AI-generated image", load="Loading…", js="Turn on JavaScript to track your time.", other="/", ol="uk", ot="UA", oa="Українська версія"),
}
T = """<!DOCTYPE html>
<html lang="@lang@">
<head>
<!-- Згенеровано ficus-site/build.py, вручну не правити. -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>@full@</title>
<script>
// Запрошення (#join=…) і старий особистий ключ (#k=…) прибираємо з адреси до завантаження аналітики.
{ const h = location.hash, j = /^#join=([a-z0-9]{24})\\.([a-z0-9]{24})$/.exec(h), k = /^#k=([a-z0-9]{24})$/.exec(h);
  window.FICUS_TEST = h === '#test';
  try { if (j) sessionStorage.setItem('ficus-join', j[1] + '.' + j[2]); if (k) localStorage.setItem('ficus-timer-id', k[1]); } catch (e) {}
  if (j || k) history.replaceState(null, '', location.pathname + location.search); }
</script>
<meta name="description" content="@desc@">
<meta property="og:type" content="website">
<meta property="og:site_name" content="@site@">
<meta property="og:url" content="https://ficus.promedia.report@path@">
<meta property="og:title" content="@full@">
<meta property="og:description" content="@desc@">
<meta property="og:image" content="https://ficus.promedia.report/img/@og@">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="https://ficus.promedia.report/img/@og@">
<link rel="canonical" href="https://ficus.promedia.report@path@">
<link rel="alternate" hreflang="uk" href="https://ficus.promedia.report/">
<link rel="alternate" hreflang="en" href="https://ficus.promedia.report/en/">
<link rel="alternate" hreflang="x-default" href="https://ficus.promedia.report/">
<link rel="icon" href="/favicon.svg" type="image/svg+xml">
<script async src="https://news.promedia.report/js/promedia-analytics.js"></script>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Rubik:wght@400;500;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="/style.css?v=20">
</head>
<body>
<div id="app">
<div id="pane"><div id="stage">
<div class="set on"><img src="/img/s1.webp" alt="@a1@"><img class="pl" src="/img/s1p.webp" alt=""></div>
<div class="set"><img data-src="/img/s2.webp" alt="@a2@"><img class="pl" data-src="/img/s2p.webp" alt=""></div>
<div class="set"><img data-src="/img/s3.webp" alt="@a3@"><img class="pl" data-src="/img/s3p.webp" alt=""></div>
<div class="set"><img data-src="/img/s4.webp" alt="@a4@"><img class="pl" data-src="/img/s4p.webp" alt=""></div>
<div class="soil" id="soil"></div><div id="drops"></div>
</div><p id="ai">@ai@</p></div>
<main id="main"><p class="loading">@load@</p><noscript><p>@js@</p></noscript></main>
<a id="lang" href="@other@" hreflang="@ol@" aria-label="@ot@ — @oa@">@ot@</a>
</div>
<div id="modal"><form id="card" role="dialog" aria-modal="true" aria-labelledby="ct"></form></div>
<div id="toast" role="status" aria-live="polite"></div>
<script src="/app.js?v=20"></script>
</body>
</html>
"""
for k, v in L.items():
    h = T
    for a, b in v.items():
        h = h.replace(f"@{a}@", b)
    out = ROOT / ("index.html" if k == "uk" else "en/index.html")
    out.write_text(h, encoding="utf-8")
