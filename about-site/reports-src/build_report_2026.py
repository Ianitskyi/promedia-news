# Будує сторінку річного звіту about.promedia.report/reports/2026/ (ProMedia Review 2026).
# Текст — з Claude Doc «ProMedia Review 2026» (редакція 18.12.2026). Діаграми — статичні SVG з даних нижче
# (Google Analytics 4, 19.07–17.12.2026). Після оновлення цифр запустіть:
#   python3 about-site/reports-src/build_report_2026.py
# PDF: about-site/reports-src/make_pdf.sh (headless Chrome друкує цю ж сторінку).
import html, pathlib

OUT = pathlib.Path(__file__).resolve().parent.parent / "public" / "reports" / "2026" / "index.html"
e = html.escape
fmt = lambda v: f"{v:,}".replace(",", "\u00a0")

# ---------- Дані для діаграм ----------
MONTHS = [("Липень*", 1420), ("Серпень", 2107), ("Вересень", 2356), ("Жовтень", 1478), ("Листопад", 6883), ("Грудень*", 8814)]
SITES = [("Новини (news)", 7910), ("Сайт ПроМедіа", 5298), ("Таємний Санта", 3411), ("Карта спільнот", 1886),
         ("Атлас медіа", 1459), ("Рейтинг журфаків", 944), ("Проєкти", 533), ("Досьє медійників", 350),
         ("Вакансії (jobs)", 304), ("Таро", 258), ("Дослідження", 197), ("BRIEF", 103), ("Медіабренди", 87)]
SANTA = [21, 27, 23, 18, 29, 5, 9, 56, 116, 10, 14, 84, 138, 203, 235, 160, 122, 85, 98, 101, 88, 217, 200, 16, 46,
         178, 139, 173, 143, 111, 51, 74, 134, 134, 47, 106]  # 12.11–17.12.2026, перегляди за день

INK, ACCENT, MUTED, GREY, LINE = "#0d0c5c", "#ffac33", "#6b6b93", "#c9c6d8", "#e4e0d4"


def chart_months():
    early = sum(v for _, v in MONTHS[:4]); peak = max(early, max(v for _, v in MONTHS))
    W, base, h, band = 760, 250, 180, 680 / len(MONTHS)
    w = band * .56; x = lambda i: 40 + i * band + (band - w) / 2; y = lambda v: base - v / peak * h
    out = [f'<svg viewBox="0 0 {W} 320" role="img" aria-label="Перегляди сторінок за місяцями">']
    out.append(f'<line x1="40" x2="720" y1="{y(early):.1f}" y2="{y(early):.1f}" stroke="{MUTED}" stroke-dasharray="4 4"/>'
               f'<text x="40" y="{y(early) - 7:.1f}" fill="{MUTED}" font-size="13">липень — жовтень разом: {fmt(early)}</text>')
    for i, (m, v) in enumerate(MONTHS):
        c = ACCENT if i == len(MONTHS) - 1 else INK
        out.append(f'<rect x="{x(i):.1f}" y="{y(v):.1f}" width="{w:.1f}" height="{base - y(v):.1f}" fill="{c}" rx="2"><title>{m}: {fmt(v)} переглядів</title></rect>'
                   f'<text x="{x(i) + w / 2:.1f}" y="{base + 20}" text-anchor="middle" fill="{MUTED}" font-size="13">{m}</text>'
                   f'<text x="{x(i) + w / 2:.1f}" y="{base + 40}" text-anchor="middle" fill="{INK}" font-size="14" font-weight="700">{fmt(v)}</text>')
    out.append(f'<line x1="40" x2="720" y1="{base}" y2="{base}" stroke="{LINE}"/>'
               f'<text x="40" y="312" fill="{MUTED}" font-size="12">* Неповні місяці: облік із 19 липня, грудень — до 17-го включно.</text></svg>')
    return "".join(out)


def chart_sites():
    total = sum(v for _, v in SITES); peak = SITES[0][1]; y0, step, left = 10, 26, 180
    out = [f'<svg viewBox="0 0 760 {y0 + len(SITES) * step + 6}" role="img" aria-label="Перегляди за сайтами">']
    for i, (n, v) in enumerate(SITES):
        yy = y0 + i * step; ww = v / peak * 470; c = ACCENT if i == 0 else INK
        out.append(f'<text x="{left - 12}" y="{yy + 14}" text-anchor="end" fill="{INK}" font-size="13">{e(n)}</text>'
                   f'<rect x="{left}" y="{yy}" width="{ww:.1f}" height="18" fill="{c}" rx="2"><title>{e(n)}: {fmt(v)} переглядів</title></rect>'
                   f'<text x="{left + ww + 8:.1f}" y="{yy + 14}" fill="{MUTED}" font-size="13">{fmt(v)}</text>')
    out.append("</svg>")
    return "".join(out), total


def chart_santa():
    cum, s = [], 0
    for v in SANTA:
        s += v; cum.append(s)
    n, base = len(SANTA), 230; x = lambda i: 50 + i * (620 / (n - 1)); y = lambda v: base - v / s * 190
    pts = " ".join(f"{x(i):.1f},{y(c):.1f}" for i, c in enumerate(cum))
    out = [f'<svg viewBox="0 0 760 270" role="img" aria-label="Перегляди «Таємного Санти» наростаючим підсумком">',
           f'<line x1="50" x2="670" y1="{base}" y2="{base}" stroke="{LINE}"/>',
           f'<polygon points="50,{base} {pts} 670,{base}" fill="{ACCENT}" fill-opacity=".18"/>',
           f'<polyline points="{pts}" fill="none" stroke="{INK}" stroke-width="2.5"/>',
           f'<circle cx="670" cy="{y(s):.1f}" r="4.5" fill="{INK}"/>',
           f'<text x="680" y="{y(s) + 5:.1f}" fill="{INK}" font-size="15" font-weight="700">{fmt(s)}</text>']
    for i, lab in [(0, "12.11"), (19, "01.12"), (n - 1, "17.12")]:
        out.append(f'<text x="{x(i):.1f}" y="{base + 20}" text-anchor="middle" fill="{MUTED}" font-size="13">{lab}</text>')
    out.append("</svg>")
    return "".join(out), s


sites_svg, sites_total = chart_sites()
santa_svg, santa_total = chart_santa()

NUMS = [("9", "навчальних програм, тренінгів і вебінарних серій"), ("4", "дослідження й інструменти на відкритих даних"),
        ("8", "консультацій, аудитів і модерованих дискусій"), ("2", "посібники та методичні матеріали"),
        ("3", "медіапроєкти"), ("10", "публічних цифрових сервісів"), ("6", "мов публікації"),
        ("23 тис.+", "переглядів сторінок за липень — грудень")]

PORTFOLIO = [("promedia.report", "Сайт організації, 5 мовних версій", "Працює"),
             ("News", "Багатомовна новинна платформа", "Працює"),
             ("Communities", "Карта й каталог медійних спільнот", "Працює"),
             ("Atlas", "Дані Реєстру суб'єктів у сфері медіа", "Працює"),
             ("Jobs (у розробці)", "Вакансії із зарплатами", "Щоденний автоімпорт, бракує бюджетів"),
             ("Ratings", "Рейтинг журфаків", "Працює"),
             ("Research", "Каталог досліджень", "Працює"),
             ("BRIEF", "Щоденний огляд новин", "Працює, але бракує бюджетів на масштабування"),
             ("Events (у розробці)", "Реєстрація, квитки, облік учасників", "Працює, але бракує бюджетів на масштабування"),
             ("Santa", "«Таємний Санта»", "Працює")]

PARTNERS = [("iwpr", "Institute for War & Peace Reporting (IWPR)", "https://iwpr.net/",
             "AI & Automation Lab 2.0, літні лабораторії з ШІ, відео та спільнот, вебінари й посібник із розвитку спільнот"),
            ("rpdi", "Інститут розвитку регіональної преси (ІРРП)", "https://irrp.org.ua/",
             "Тренінг про ШІ в розслідуваннях, курс із фактчекінгу, сервіс Proof"),
            (None, "Медіамережа «Вікно Відновлення»", "https://recovery.win/",
             "Консультації з інноваційного контенту для прифронтових медіа"),
            ("nuju", "Національна спілка журналістів України", "https://nsju.org/",
             "Консультації з розширення аудиторії прифронтових видань"),
            ("lmf", "Lviv Media Forum", "https://lvivmediaforum.com/",
             "Дослідження фінансів понад 2 000 редакцій, супровід редакцій"),
            ("gongadze", "Премія імені Георгія Ґонґадзе", "https://gongadzeprize.com.ua/",
             "Модерація панелі про клікбейт і довіру аудиторії"),
            ("pec", "Press Emblem Campaign", "https://www.pressemblem.ch/",
             "Висвітлення звітів про безпеку журналістів у світі"),
            ("vuzol", "VUZOL", "https://vuzol.org.ua/", "Розробили сайт vuzol.org.ua для медіа про історію української музики")]


def fig(src, cap, alt):
    return f'<figure><img src="img/{src}" alt="{e(alt)}" loading="lazy" width="1600" height="1067"><figcaption>{e(cap)}</figcaption></figure>'


nums_html = "".join(f'<div class="num"><b>{e(a)}</b><span>{e(b)}</span></div>' for a, b in NUMS)
port_rows = "".join(f'<tr><td><b>{e(a)}</b></td><td>{e(b)}</td><td>{e(c)}</td></tr>' for a, b, c in PORTFOLIO)
partners_html = "".join(
    f'<a class="partner" href="{u}" target="_blank" rel="noopener"><span class="logo">'
    + (f'<img src="img/{img}.png" alt="{e(n)}" loading="lazy">' if img else f'<em>Вікно Відновлення</em>')
    + f'</span><b>{e(n)}</b><small>{e(d)}</small></a>' for img, n, u, d in PARTNERS)

PAGE = f"""<!doctype html>
<html lang="uk">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>ProMedia Review 2026. Розбудова інфраструктури довіри — попередній річний звіт ГО «ПроМедіа»</title>
<meta name="description" content="Річний звіт ГО «ПроМедіа» за 2026 рік: навчання, консультації, дослідження й відкриті дані, спільноти, медіапроєкти, технологічний аудит і партнери.">
<meta property="og:title" content="ProMedia Review 2026. Розбудова інфраструктури довіри">
<meta property="og:description" content="Річний звіт ГО «ПроМедіа» за 2026 рік.">
<meta property="og:image" content="https://about.promedia.report/assets/og-about.png?v=2">
<meta property="og:url" content="https://about.promedia.report/reports/2026/">
<link rel="canonical" href="https://about.promedia.report/reports/2026/">
<meta name="robots" content="index, follow, max-image-preview:large">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400..800&display=swap" rel="stylesheet">
<script type="application/ld+json">{{"@context":"https://schema.org","@type":"Report","name":"ProMedia Review 2026. Розбудова інфраструктури довіри","inLanguage":"uk","datePublished":"2026-12-19","author":{{"@type":"NGO","name":"ГО «ПроМедіа»","url":"https://promedia.report/"}},"url":"https://about.promedia.report/reports/2026/"}}</script>
<style>
:root{{--ink:#0d0c5c;--ink2:#3d3d78;--muted:#6b6b93;--accent:#ffac33;--accent-d:#9a5b00;--paper:#f5f2ea;--line:#e4e0d4;--wrap:1040px}}
*{{box-sizing:border-box}}
html{{scroll-behavior:smooth}}
body{{margin:0;font-family:Montserrat,Arial,sans-serif;color:var(--ink);background:#fff;line-height:1.65;-webkit-font-smoothing:antialiased}}
a{{color:inherit}}
.wrap{{max-width:var(--wrap);margin:0 auto;padding:0 24px}}
.eyebrow{{display:flex;align-items:center;gap:14px;margin:0 0 22px;font-size:13px;font-weight:800;letter-spacing:.16em;text-transform:uppercase}}
.eyebrow::before{{content:"";width:26px;height:3px;background:var(--accent);flex:none}}
.eyebrow::after{{content:"";flex:1;height:1px;background:var(--line)}}
h1,h2,h3{{line-height:1.2;margin:0}}
section{{padding:64px 0}}
p{{margin:0 0 16px;font-size:17px}}
.lead{{font-size:19px}}
.hero{{background:var(--ink);color:#fff;padding:88px 0 76px;position:relative;overflow:hidden}}
.hero::after{{content:"";position:absolute;right:-120px;top:-120px;width:420px;height:420px;border-radius:50%;border:56px solid rgba(255,172,51,.14)}}
.hero .kicker{{font-size:13px;font-weight:800;letter-spacing:.16em;text-transform:uppercase;color:var(--accent)}}
.hero h1{{font-size:clamp(34px,5.4vw,58px);font-weight:800;max-width:860px;margin-top:14px}}
.hero h1 em{{font-style:normal;color:var(--accent)}}
.hero p{{font-size:19px;margin:22px 0 0;color:rgba(255,255,255,.86);max-width:720px}}
.hero .note{{font-size:14px;color:rgba(255,255,255,.6)}}
.draft{{position:relative;z-index:1;margin-top:26px;max-width:760px;background:rgba(255,172,51,.16);border-left:4px solid var(--accent);padding:14px 18px;font-size:15px;line-height:1.5;color:#fff}}
.btn{{display:inline-block;margin-top:28px;background:var(--accent);color:var(--ink);font-weight:800;text-decoration:none;padding:13px 24px;border-radius:6px;position:relative;z-index:1}}
.btn.ghost{{background:none;color:#fff;border:1.5px solid rgba(255,255,255,.4);margin-left:10px}}
.toc{{position:sticky;top:0;z-index:5;background:rgba(255,255,255,.97);border-bottom:1px solid var(--line)}}
.toc .wrap{{display:flex;gap:22px;overflow-x:auto;scrollbar-width:none;height:50px;align-items:center}}
.toc a{{font-size:14px;font-weight:700;text-decoration:none;white-space:nowrap}}
.toc a:hover{{color:var(--accent-d)}}
.list{{margin:0 0 18px;padding-left:20px}}
.list li{{margin-bottom:10px;font-size:16.5px}}
.nums{{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:24px;margin-bottom:40px}}
.num{{border-top:3px solid var(--accent);padding-top:14px}}
.num b{{display:block;font-size:40px;font-weight:800;line-height:1.1}}
.num span{{display:block;margin-top:6px;font-size:14.5px;color:var(--ink2)}}
.chart{{background:var(--paper);border-radius:10px;padding:24px 24px 14px;margin:8px 0 12px}}
.chart h3{{font-size:18px;margin-bottom:4px}}
.chart .sub{{font-size:14px;color:var(--muted);margin:0 0 12px}}
.chart svg{{width:100%;height:auto;display:block;font-family:Montserrat,Arial,sans-serif}}
.chart small,.src{{display:block;font-size:12.5px;color:var(--muted);margin-top:6px}}
.photos{{display:grid;grid-template-columns:1fr 1fr;gap:18px;margin:26px 0 30px}}
figure{{margin:0}}
figure img{{width:100%;height:auto;aspect-ratio:3/2;object-fit:cover;border-radius:8px;display:block;background:var(--paper)}}
figcaption{{font-size:13.5px;color:var(--muted);margin-top:8px;line-height:1.45}}
.para-h{{font-weight:800}}
.alt{{background:var(--paper)}}
.alt .chart{{background:#fff}}
table{{width:100%;border-collapse:collapse;font-size:15px;margin:8px 0 18px}}
th{{text-align:left;font-size:12.5px;letter-spacing:.08em;text-transform:uppercase;color:var(--muted);padding:10px 12px 10px 0;border-bottom:2px solid var(--ink)}}
td{{padding:11px 12px 11px 0;border-bottom:1px solid var(--line);vertical-align:top}}
.audit{{background:var(--ink);color:#fff}}
.audit .eyebrow::after{{background:rgba(255,255,255,.2)}}
.audit h3{{font-size:21px;margin:38px 0 12px;color:var(--accent)}}
.audit p,.audit li{{color:rgba(255,255,255,.88)}}
.audit .intro{{font-style:italic;color:rgba(255,255,255,.7);font-size:15.5px}}
.audit table td{{border-bottom-color:rgba(255,255,255,.16)}}
.audit th{{color:rgba(255,255,255,.6);border-bottom-color:var(--accent)}}
.audit .chart{{background:#fff;color:var(--ink)}}
.audit .chart p{{color:var(--muted)}}
.partners{{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:18px}}
.partner{{display:flex;flex-direction:column;gap:6px;border:1px solid var(--line);border-radius:8px;padding:18px;text-decoration:none;background:#fff}}
.partner:hover{{border-color:var(--ink)}}
.partner .logo{{height:72px;display:flex;align-items:center}}
.partner .logo img{{max-height:64px;max-width:100%;object-fit:contain}}
.partner .logo em{{font-style:normal;font-weight:800;font-size:15px}}
.partner b{{font-size:14.5px;line-height:1.3}}
.partner small{{font-size:13px;color:var(--ink2);line-height:1.45}}
.thanks{{background:var(--ink);color:#fff;text-align:center}}
.thanks p{{max-width:720px;margin:0 auto 16px;color:rgba(255,255,255,.88)}}
.thanks .sign{{font-size:14px;color:rgba(255,255,255,.6);margin-top:26px}}
@media(max-width:860px){{.nums,.partners{{grid-template-columns:1fr 1fr}}.photos{{grid-template-columns:1fr}}}}
@media(max-width:560px){{section{{padding:48px 0}}.hero{{padding:56px 0 48px}}.btn.ghost{{margin-left:0}}table{{font-size:13.5px}}}}
@media print{{
 @page{{size:A4;margin:14mm 13mm}}
 body>*:not(.hero):not(main){{display:none!important}}
 .toc,.btn{{display:none!important}}
 .photos,.nums{{grid-template-columns:1fr 1fr!important}} .nums{{grid-template-columns:repeat(4,1fr)!important}} .partners{{grid-template-columns:repeat(4,1fr)!important}}
 figure img{{aspect-ratio:16/10}}
 body{{font-size:11pt}} p{{font-size:11pt}} .list li{{font-size:11pt}}
 section{{padding:22px 0}} .hero{{padding:40px 0 34px;-webkit-print-color-adjust:exact;print-color-adjust:exact}}
 .audit,.thanks,.alt,.chart,.num{{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
 .chart,figure,.partner,tr,.num{{break-inside:avoid}}
 h2,h3,.eyebrow{{break-after:avoid}}
 .audit,.partners-sec{{break-before:page}}
 .photos{{gap:10px}}
}}
</style>
<script>/(?:^|;\\s*)pm_theme=dark(?:;|$)/.test(document.cookie)&&document.write('<script src="https://news.promedia.report/js/promedia-theme.js"><\\/script>')</script></head>
<body>
<promedia-global-header></promedia-global-header>

<header class="hero"><div class="wrap">
 <div class="kicker">Річний звіт ГО «ПроМедіа» · 2026 · попередня редакція</div>
 <h1>ProMedia Review 2026. <em>Розбудова інфраструктури довіри</em></h1>
 <p>Навчання, дослідження й відкриті дані, спільноти, медіапроєкти та технології — що ми зробили за рік і куди рухаємося далі.</p>
 <div class="draft"><b>Попередній звіт для ознайомлення.</b> Звіт ще не затверджений Правлінням ГО «ПроМедіа»; дані й формулювання буде уточнено в остаточній редакції після 31 грудня 2026 року. Редакція станом на 18 грудня 2026 року.</div>
 <a class="btn" href="promedia-review-2026.pdf" download>Завантажити PDF</a><a class="btn ghost" href="/reports/">Усі звіти</a>
</div></header>

<nav class="toc" aria-label="Розділи звіту"><div class="wrap">
 <a href="#team">Від команди</a><a href="#highlights">Головне</a><a href="#numbers">У цифрах</a><a href="#training">Навчання</a><a href="#research">Дослідження</a><a href="#communities">Спільноти</a><a href="#media">Медіапроєкти</a><a href="#ai">ШІ</a><a href="#org">Організація</a><a href="#audit">Технологічний аудит</a><a href="#next">Що далі</a><a href="#partners">Партнери</a>
</div></nav>

<main>
<section id="team"><div class="wrap">
 <h2 class="eyebrow">Від команди</h2>
 <p class="lead">У 2026 році ми поставили собі запитання: що потрібно українським медіа та громадським організаціям, щоб пережити складні часи? Наша відповідь — нові знання, достовірні дані та надійні друзі та партнери.</p>
 <p>Тож цього року ми рухалися у двох напрямках водночас. Як і раніше, ми навчали команди, досліджували й консультували медіа. А паралельно займалися розбудовою інфраструктури для медіа та ГОшек: створили сайт ProMedia як ресурсний центр, розробили інтерактивні бази даних, запустили нові сервіси й налагодили автоматизовані процеси. Все це доступно та відкрито — для українських медіа та громадських організацій.</p>
</div></section>

<section id="highlights" class="alt"><div class="wrap">
 <h2 class="eyebrow">Головне за рік</h2>
 <ul class="list">
  <li><b>Запустили сайт та екосистему з 10 публічних сервісів</b> на домені promedia.report — від Атласу медіа до сервісу «Таємний Санта».</li>
  <li><b>Відкрили дані про галузь:</b> дослідження та інструменти на відкритих даних про медіа, їхні спільноти, фінанси й журналістську освіту.</li>
  <li><b>Навчали медійників працювати з ШІ, будувати спільноти, робити прості відео, а чиновників — комунікувати інклюзивно.</b> Разом з IWPR, ІРРП, EUAM та іншими партнерами — дев'ять програм, тренінгів і вебінарних серій.</li>
  <li><b>Говоримо шістьма мовами:</b> новини виходять українською, англійською, кримськотатарською, німецькою, польською та французькою.</li>
  <li><b>Понад 23 тис. переглядів за пів року</b>, і понад дві третини з них припали на листопад і грудень.</li>
  <li><b>Запустили медіа про Крим</b> <a href="https://crimeachronicle.com/">crimeachronicle.com</a>.</li>
 </ul>
</div></section>

<section id="numbers"><div class="wrap">
 <h2 class="eyebrow">Рік у цифрах</h2>
 <div class="nums">{nums_html}</div>
 <div class="chart">
  <h3>Грудень приніс більше переглядів, ніж липень — жовтень разом</h3>
  <p class="sub">Перегляди сторінок усіх сайтів ПроМедіа за місяць</p>
  {chart_months()}
  <small>Джерело: Google Analytics 4, усі сайти ПроМедіа · 19 липня — 17 грудня 2026</small>
 </div>
 <p>Справжній стрибок стався в листопаді: за два останні місяці року сайти зібрали більше переглядів, ніж за всі попередні разом.</p>
</div></section>

<section id="training" class="alt"><div class="wrap">
 <h2 class="eyebrow">Навчання, модерування та консультації</h2>
 <p><span class="para-h">Навчаємо так, щоб наступного дня це можна було застосувати в редакції.</span> Найбільший запит року — штучний інтелект.</p>
 <ul class="list">
  <li><b>AI &amp; Automation Lab 2.0</b> і <b>Summer AI Lab</b> з IWPR — практичні програми з ШІ та автоматизації для журналістів, медіа й громадських організацій.</li>
  <li><b>«Від даних до історії: ШІ в журналістських розслідуваннях»</b> — дводенний тренінг у Києві для Інституту розвитку регіональної преси (ІРРП).</li>
  <li><b>«Фактчекінг для розслідувачів»</b> — п'ятиденний курс для ІРРП.</li>
  <li><b>«Інструменти ШІ для вотчдогів»</b> — воркшоп на форумі IWPR: три регіональні медіа показали, як ШІ допомагає стежити за владою.</li>
  <li><b>Summer Basic Video Lab</b> і <b>Summer Community Lab</b> з IWPR — інтенсиви з відеовиробництва та роботи зі спільнотами, а також серія вебінарів, яка триває досі.</li>
  <li><b>Тренінг для EUAM у Дніпрі</b> на запрошення linza agency у грудні — стратегічні та ветераноорієнтовані комунікації, навички речника, сторітелінг.</li>
 </ul>
 <div class="photos">
  {fig("ev-lab2.jpg", "AI & Automation Lab 2.0: практичні ШІ-рішення для медіа та ГО. 30 жовтня — 1 листопада 2026 року.", "Спільне фото учасників AI & Automation Lab 2.0 біля банера IWPR")}
  {fig("ev-watchdogs.jpg", "Воркшоп «Інструменти ШІ для вотчдогів» на форумі IWPR, 14 листопада 2026 року.", "Зала форуму IWPR під час воркшопу")}
  {fig("ev-video.jpg", "Summer Basic Video Lab — інтенсив із відеовиробництва.", "Учасники відеолабораторії працюють у залі")}
  {fig("ev-community.jpg", "Summer Community Lab — навчання для менеджерів спільнот.", "Спільне фото учасників Summer Community Lab")}
 </div>
 <p><span class="para-h">Радимо тим, кому найважче.</span> На прохання медіамережі «Вікно Відновлення» команда провела консультації з інноваційного контенту для прифронтових редакцій. На запрошення Національної спілки журналістів України (НСЖУ) — консультації про те, як прифронтовим та регіональним виданням розширювати аудиторію.</p>
 <p><span class="para-h">Супроводжуємо редакції довгостроково.</span> З «Доступ.Медіа» (Кропивницький) і «Твоїм містом» (Львів) проводили тривалі консультації на тему розвитку спільнот: від ціннісної пропозиції для читачів до моделі членства. Ще для одного приватного клієнта провели комунікаційний аудит і дали рекомендації.</p>
 <p><span class="para-h">Модеруємо розмови.</span> Аудиторії та інновації регіональних медіа — на дискусії DW Akademie у Львові. Клікбейт і довіра — на Премії імені Георгія Ґонґадзе в Луцьку. На Донбас Медіафорумі модерували воркшоп і говорили про те, за що люди платитимуть медіа у 2030 році.</p>
 <div class="photos">
  {fig("ev-gongadze.jpg", "Медіадень Премії імені Георгія Ґонґадзе в Луцьку: панель про клікбейт і довіру аудиторії.", "Панельна дискусія на сцені медіадня Премії імені Георгія Ґонґадзе")}
  {fig("ev-dw.jpg", "Дискусія про аудиторії та інновації в регіональних медіа для DW Akademie у Львові.", "Спільне фото учасників дискусії DW Akademie")}
 </div>
</div></section>

<section id="research"><div class="wrap">
 <h2 class="eyebrow">Дослідження та відкриті дані</h2>
 <p><span class="para-h">Медійній галузі бракує даних про саму себе — і ми почали це виправляти.</span> Усі наші бази відкриті й безкоштовні.</p>
 <ul class="list">
  <li><b>Атлас медіа</b> (<a href="https://atlas.promedia.report/">atlas.promedia.report</a>). 7 377 медіа з офіційного Реєстру суб'єктів у сфері медіа в зручному інтерактивному вигляді. Дані оновлюються автоматично щомісяця.</li>
  <li><b>Рейтинг журфаків України</b> (<a href="https://ratings.promedia.report/">ratings.promedia.report</a>). 59 університетів, порівняних за кількістю заяв і середнім балом вступників. Підказка для абітурієнтів і сигнал для самих факультетів.</li>
  <li><b>Фінансове здоров'я медіа.</b> Для Lviv Media Forum ми проаналізували звітність понад 2 000 редакцій за 2018–2025 роки — одне з найбільших досліджень економіки українських медіа.</li>
  <li><b>ProMedia Research</b> (<a href="https://research.promedia.report/">research.promedia.report</a>). Каталог досліджень і методичних матеріалів в одному місці.</li>
 </ul>
</div></section>

<section id="communities" class="alt"><div class="wrap">
 <h2 class="eyebrow">Об'єднуємо. Спільноти та партнерства</h2>
 <p><span class="para-h">Сильне медіа — це медіа зі своєю спільнотою.</span> Тому ми не лише навчаємо будувати спільноти, а й показуємо, хто це вже робить.</p>
 <ul class="list">
  <li><b>Карта медійних спільнот України</b> (<a href="https://communities.promedia.report/">communities.promedia.report</a>) — 63 медіа, що вибудовують стосунки з читачами.</li>
  <li><b>Посібник із розвитку спільнот</b> для журналістів і активістів, створений у межах проєкту IWPR.</li>
  <li><b>Membership Guide українською.</b> Ми переклали міжнародний посібник Membership Puzzle Project про моделі читацького членства.</li>
  <li><b>«Таємний Санта»</b> (<a href="https://santa.promedia.report/">santa.promedia.report</a>) — безкоштовний сервіс для анонімного обміну подарунками. Лише за один грудневий тиждень ним скористалися 436 людей.</li>
 </ul>
 <div class="chart">
  <h3>«Таємний Санта»: {fmt(santa_total)} переглядів за п'ять тижнів після запуску</h3>
  <p class="sub">Перегляди santa.promedia.report наростаючим підсумком від запуску 12 листопада</p>
  {santa_svg}
  <small>Джерело: Google Analytics 4, santa.promedia.report · 12 листопада — 17 грудня 2026</small>
 </div>
</div></section>

<section id="media"><div class="wrap">
 <h2 class="eyebrow">Розповідаємо. Новини та медіапроєкти</h2>
 <p><b>ProMedia News</b> (<a href="https://news.promedia.report/">news.promedia.report</a>) — новини про медіа, свободу слова, журналістику й технології шістьма мовами. У листопаді ми запустили польську версію сайту. Ми пишемо про переслідування журналістів, зокрема українців у російському полоні, про звіти міжнародних правозахисних організацій і про те, як ШІ змінює медіабізнес.</p>
 <p>До медійного портфеля ПроМедіа також входять:</p>
 <ul class="list">
  <li><b>Crimea Chronicle</b> — незалежний сайт про окупований Крим: щоденні новини, лонгріди, досьє «Люди Криму».</li>
  <li><b>BRIEF</b> — щоденний п'ятихвилинний огляд головних новин із перевірених українських медіа.</li>
 </ul>
</div></section>

<section id="ai" class="alt"><div class="wrap">
 <h2 class="eyebrow">Як ми працюємо зі штучним інтелектом</h2>
 <p><span class="para-h">ШІ пише чернетки, людина ухвалює рішення.</span> На ProMedia News штучний інтелект готує новини, перевіряє факти й перекладає. Але жоден текст не виходить без «так» редактора, а під кожним автоматично згенерованим матеріалом ми вказуємо, хто дозволив публікацію.</p>
 <p>Ми працюємо за письмовими редакційними стандартами. Щодня перевіряємо опубліковане й виправляємо помилки з приміткою. Якщо матеріал стосується наших партнерів, ми прямо про це пишемо.</p>
</div></section>

<section id="org"><div class="wrap">
 <h2 class="eyebrow">Організаційний розвиток</h2>
 <p>У 2026 році ПроМедіа ухвалила перелік обов'язкових внутрішніх політик і політику фінансування. Команда перейшла на регулярні робочі зустрічі, а щотижневий звіт про соцмережі та вебаналітику тепер формується автоматично. GitHub надав нашій організації безкоштовний план для неприбуткових організацій.</p>
 <h2 class="eyebrow" style="margin-top:40px">Фінанси</h2>
 <p>Фінансову частину звіту ми оприлюднимо окремо — після закриття 2026 року та звірки всіх рахунків, зокрема витрат на технічну інфраструктуру.</p>
</div></section>

<section id="audit" class="audit"><div class="wrap">
 <h2 class="eyebrow">Будуємо. Технологічний аудит 2026</h2>
 <p class="intro">Технологічна частина звіту спирається на аудит станом на 17 грудня 2026 року. Ми проаналізували дані Google Analytics 4, GitHub, Vercel і Supabase та перевірили публічні сторінки. Це не тест на проникнення і не повний аудит коду; обмеження наведено в кінці розділу.</p>
 <h3>За пів року — від сайту до екосистеми</h3>
 <p>Ще влітку ПроМедіа мала один інформаційний сайт. До грудня ми зібрали портфель із десяти публічних сервісів зі спільною інфраструктурою, власними даними й автоматизованими процесами. Попит на ці сервіси вже підтверджують реальні користувачі.</p>
 <p>Тому в 2027 році ми не женемося за кількістю нових релізів. Наші пріоритети — надійність, вимірюваний результат кожного сервісу, організаційна власність на всі технічні активи та контроль собівартості.</p>
 <h3>Цифровий портфель</h3>
 <table><thead><tr><th>Сервіс</th><th>Для чого</th><th>Статус на грудень</th></tr></thead><tbody>{port_rows}</tbody></table>
 <p>Працюють навчальні й методичні ресурси (Community Guide, Membership Guide) та внутрішні інструменти: фінансове планування, щотижнева автоматична звітність, службові модулі для SEO й керування піддоменами, є проєкти у розробці.</p>
 <h3>Аудиторія: втричі більше за чотири тижні</h3>
 <p>За 20 тижнів вебаналітики (13 липня — 14 грудня) платформи ПроМедіа зібрали <b>19 557 переглядів</b> і <b>9 444 сесії</b>; 36,6% сесій були залученими. 6 жовтня основний сайт promedia.report перетнув позначку в 10 тисяч переглядів.</p>
 <p>Найбільший ривок припав на кінець року. Останні чотири тижні дали 11 721 перегляд — 60% усього піврічного підсумку. Тижнева аудиторія за цей час зросла з 528 до 1 594 користувачів.</p>
 <div class="chart">
  <h3 style="margin:0 0 4px;color:var(--ink)">Новини — найбільший сайт екосистеми: третина всіх переглядів</h3>
  <p class="sub">Перегляди за 19 липня — 17 грудня 2026: усього {fmt(sites_total)}, з них новини — {round(SITES[0][1] / sites_total * 100)}%</p>
  {sites_svg}
  <small>Джерело: Google Analytics 4, 13 сайтів на домені promedia.report · 19 липня — 17 грудня 2026</small>
 </div>
 <h3>Автоматизація: рутину робить код</h3>
 <p>Код усіх сервісів зберігається на GitHub, а більшість рутинних процесів працює без участі людини. Автоматично імпортуються вакансії, збираються джерела для BRIEF, оновлюється Атлас. Так само створюються обкладинки для соцмереж, оновлюються лічильники переглядів, копіюються бази даних і поширюються матеріали в соцмережах.</p>
 <ul class="list">
  <li><b>Понад 10 тисяч автоматизованих запусків</b> у десяти ключових репозиторіях, із них близько 7 тисяч — у новинній платформі.</li>
  <li><b>96,7% успішних запусків</b> у вибірці з 90 останніх.</li>
  <li><b>1 068 розгортань</b> за річним підсумком Vercel — це рівень 4% найактивніших користувачів платформи.</li>
 </ul>
 <h3>Інфраструктура, дані та безпека</h3>
 <ul class="list">
  <li><b>Хостинг:</b> Vercel, Cloudflare і GitHub Pages, переважно на безкоштовних і неприбуткових тарифах.</li>
  <li><b>Бази даних:</b> два робочі проєкти Supabase — для платформи подій і фінансової системи. Захист на рівні рядків (RLS) увімкнено для всіх таблиць.</li>
  <li><b>Резервні копії:</b> базу платформи подій щодня копіюють у незалежне сховище.</li>
  <li><b>Безпека:</b> автоматична перевірка конфігурації баз даних дала кілька рекомендацій середнього й низького рівня. Жодна не свідчить про вразливість, якою хтось скористався.</li>
 </ul>
 <h3>Над чим працюємо</h3>
 <ol class="list">
  <li><b>Організаційна власність.</b> Частина технічних активів досі адмініструється з особистих облікових записів. Ми переносимо їх на організаційні акаунти й забезпечуємо щонайменше двох адміністраторів.</li>
  <li><b>Перевірене відновлення.</b> Резервна копія ще не гарантує, що з неї можна відновитися. Запроваджуємо регулярні тестові відновлення та резервне копіювання всіх сервісів.</li>
  <li><b>Єдина аналітика.</b> Готуємо один звіт за всіма піддоменами з чіткими показниками результату для кожного сервісу.</li>
  <li><b>Собівартість.</b> Зводимо в одну картину витрати на хостинг, бази даних, домени, пошту та ШІ.</li>
 </ol>
</div></section>

<section id="next"><div class="wrap">
 <h2 class="eyebrow">Що далі</h2>
 <p class="lead"><b>2027 рік для ПроМедіа — рік розбудови стійкості.</b> Ми зосередимося на тому, щоб уже створені сервіси працювали стабільно і давали вимірюваний результат, щоб зробити нашу інфраструктуру стійкою та надійною. Продовжимо навчальні програми з ШІ, комунікацій і розвитку спільнот. Регулярно оновлюватимемо відкриті бази даних про медіа й журналістську освіту.</p>
</div></section>

<section id="partners" class="alt partners-sec"><div class="wrap">
 <h2 class="eyebrow">Партнери</h2>
 <p><b>У 2026 році ПроМедіа працювала з такими партнерами:</b></p>
 <div class="partners">{partners_html}</div>
</div></section>

<section class="thanks"><div class="wrap">
 <h2 class="eyebrow">Дякуємо</h2>
 <p>Цей рік був би неможливим без наших партнерів. Дякуємо кожній організації та кожній людині, з якими ми працювали в 2026 році.</p>
 <p>Дякуємо кожному, хто читає наші матеріали, користується нашими сервісами й підтримує ПроМедіа донатами. Ви — та сама спільнота, заради якої ми все це будуємо.</p>
 <p class="sign">Команда ГО «ПроМедіа» · <a href="mailto:info@promedia.report">info@promedia.report</a> · <a href="https://promedia.report/">promedia.report</a></p>
</div></section>
</main>

<promedia-global-footer></promedia-global-footer>
<script defer src="https://news.promedia.report/js/promedia-global-shell.js"></script>
</body>
</html>
"""

OUT.parent.mkdir(parents=True, exist_ok=True)
OUT.write_text(PAGE, encoding="utf-8")
print("wrote", OUT)
