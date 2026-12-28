#!/usr/bin/env python3
"""Сторінки ficus.promedia.report: public/index.html (uk) і public/en/index.html (en) з одного шаблону.
Після зміни шаблону чи текстів: python3 ficus-site/build.py"""
from pathlib import Path

ROOT = Path(__file__).parent / "public"
L = {
    "uk": dict(lang="uk", path="/", title="Редакційний фікус", full="Редакційний фікус: таймер для роботи", site="ПроМедіа", og="og-share.jpg",
               desc="Безкоштовний таймер помодоро й облік часу від ПроМедіа: працюйте по 25 хвилин або без ліміту, у перерві поливайте фікус і дивіться, скільки часу пішло на кожен проєкт. Без реєстрації.",
               a1="Маленький живець фікуса в горщику на редакційному столі", a2="Молодий фікус на редакційному столі", a3="Дорослий фікус на редакційному столі", a4="Розкішний фікус на редакційному столі",
               ai="Зображення згенероване ШІ", set="Налаштування", other="/en/", ol="en", ot="EN", oa="English version", load="Завантажую…", proj="Проєкт", modes="Режим", pomo="25 хв", free="Без ліміту", note="Що зробили? (необов’язково)", pip="Віконце поверх екрана", start="Почати", mine="Мій час",
               by="Інструмент ГО «ПроМедіа»", home="https://promedia.report/", close="Закрити", d="День", w="Тиждень", m="Місяць", prev="Назад", next="Вперед", add="Додати час вручну", csv="Завантажити таблицю",
               foot='Маєте хвилину під час перерви? Знайдіть улюблене медіа на <a href="https://communities.promedia.report/">Карті медійних спільнот</a> і підтримайте його.', js="Щоб таймер працював, увімкніть JavaScript."),
    "en": dict(lang="en", path="/en/", title="Newsroom Ficus", full="Newsroom Ficus: focus timer", site="ProMedia", og="og-share-en.jpg",
               desc="A free Pomodoro timer and time tracker by ProMedia: work in 25-minute sessions or with no limit, water the ficus during your break and see how much time each project takes. No sign-up.",
               a1="A small ficus cutting in a pot on a newsroom desk", a2="A young ficus on a newsroom desk", a3="A grown ficus on a newsroom desk", a4="A lush ficus on a newsroom desk",
               ai="AI-generated image", set="Settings", other="/", ol="uk", ot="UA", oa="Українська версія", load="Loading…", proj="Project", modes="Mode", pomo="25 min", free="No limit", note="What did you get done? (optional)", pip="Floating window", start="Start", mine="My time",
               by="A tool by ProMedia", home="https://promedia.report/en/", close="Close", d="Day", w="Week", m="Month", prev="Back", next="Forward", add="Add time manually", csv="Download table",
               foot='Got a minute during your break? Find your favourite outlet on the <a href="https://communities.promedia.report/en/">Media Communities Map</a> and support it.', js="Turn on JavaScript to use the timer."),
}
T = """<!DOCTYPE html>
<html lang="@lang@">
<head>
<!-- Згенеровано ficus-site/build.py, вручну не правити. -->
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>@full@</title>
<script>
// Особистий ключ прибираємо з адреси до завантаження аналітики.
{ const h = location.hash, m = /^#k=([a-z0-9]{24})$/.exec(h); window.FICUS_TEST = h === '#test'; if (m) { window.FICUS_KEY = m[1]; history.replaceState(null, '', location.pathname); }
  const t = /^#t=([a-z0-9]{24})\\.([a-z0-9]{24})$/.exec(h); if (t) { window.FICUS_INVITE = [t[1], t[2]]; history.replaceState(null, '', location.pathname); } }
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
<link rel="stylesheet" href="/style.css?v=8">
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
<div id="main">
<header><div><h1>@title@</h1><p id="grow">&nbsp;</p></div>
<div class="r"><a id="lang" href="@other@" hreflang="@ol@" aria-label="@ot@ — @oa@">@ot@</a>
<button id="gear" aria-label="@set@"><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M4 7h9M19 7h1M4 17h1M11 17h9"/><circle cx="16" cy="7" r="3"/><circle cx="8" cy="17" r="3"/></svg></button></div></header>
<div id="msg" role="status"></div>
<section id="ctl">
<p id="phase">@load@</p>
<div id="clock" role="timer">25:00</div>
<div class="track" id="track" hidden><i id="prog"></i></div>
<div class="seg" id="mode" role="group" aria-label="@modes@"><button data-m="pomo" aria-pressed="true">@pomo@</button><button data-m="free" aria-pressed="false">@free@</button></div>
<div id="chips" role="group" aria-label="@proj@"></div>
<input id="note" maxlength="200" aria-label="@note@" placeholder="@note@" hidden>
<div class="row"><button class="go" id="a" disabled>@start@</button><button id="b" hidden></button></div>
<button id="pip" hidden>@pip@</button>
<button id="sum"><span id="sumT"></span><span>@mine@</span></button>
<a class="by" href="@home@">@by@</a>
<noscript><p>@js@</p></noscript>
</section>
</div>
<section id="sheet" aria-label="@mine@">
<div class="bar"><h2>@mine@</h2><button id="shut">@close@</button></div>
<div class="seg" id="seg"><button data-v="day">@d@</button><button data-v="week">@w@</button><button data-v="month">@m@</button></div>
<div class="bar nav"><button id="prev" aria-label="@prev@">‹</button><span id="per"></span><button id="next" aria-label="@next@">›</button></div>
<p id="tot"></p><p id="cnt"></p><div id="bars"></div>
<div class="acts"><button id="add">@add@</button><button id="csv">@csv@</button></div>
<div id="teams" class="acts"></div>
<div id="list"></div>
<p id="where"></p>
<p id="foot">@foot@</p>
</section>
</div>
<div id="modal"><form id="card" role="dialog" aria-modal="true" aria-labelledby="ct"></form></div>
<script src="/app.js?v=8"></script>
</body>
</html>
"""
for k, v in L.items():
    h = T
    for a, b in v.items():
        h = h.replace(f"@{a}@", b)
    out = ROOT / ("index.html" if k == "uk" else "en/index.html")
    out.write_text(h, encoding="utf-8")
