# Builds the Polish homepage static/pl/index.html and static/pl/support/index.html from the English ones (28.11.2026).
# Run after every change to static/en/index.html or static/en/support/index.html:  python3 main-site/build-pl.py
# The script stops if an English string below is no longer found, so a changed text is never left untranslated.
# Polish rules: CLAUDE_CODE_NEWS_EDITING.md, section «Польська версія» (Kijów, Lwów, Charków, Odessa — KSNG; „…” quotes).
# Sections of the network without Polish yet (news, projects, about…) are linked in English.
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent / "static"

def apply(s, pairs, name):
    for old, new in pairs:
        if old not in s:
            sys.exit(f"Not found in {name}: {old[:80]}")
        s = s.replace(old, new)
    return s

def add_pl_hreflang(s, path):
    if 'hreflang="pl"' in s:
        return s
    anchor = f'<link rel="alternate" hreflang="de" href="https://promedia.report/de/{path}">'
    if anchor not in s:
        sys.exit(f"No German hreflang to put Polish after: {path}")
    return s.replace(anchor, anchor + f'<link rel="alternate" hreflang="pl" href="https://promedia.report/pl/{path}">', 1)

# ---------- Homepage ----------
s = (ROOT / "en" / "index.html").read_text(encoding="utf-8")
STRUCT = [
    ('<html lang="en"', '<html lang="pl"'),
    ('<link rel="canonical" href="https://promedia.report/en/">', '<link rel="canonical" href="https://promedia.report/pl/">'),
    ('<meta property="og:url" content="https://promedia.report/en/">', '<meta property="og:url" content="https://promedia.report/pl/">'),
    ('<meta property="og:locale" content="en_US">', '<meta property="og:locale" content="pl_PL">'),
    # News format chips: Polish news (since 29.11.2026; only translated ones are shown).
    ('<nav class="pm-formats-nav" aria-label="ProMedia news formats"><a class="pm-format-chip" href="https://news.promedia.report/en/">All</a><a class="pm-format-chip pm-format-chip--opportunities" href="https://news.promedia.report/en/?tag=%D0%9C%D0%BE%D0%B6%D0%BB%D0%B8%D0%B2%D0%BE%D1%81%D1%82%D1%96">Opportunities</a><a class="pm-format-chip pm-format-chip--top" href="https://news.promedia.report/en/?sort=top">Top</a><a class="pm-format-chip pm-format-chip--exclusive" href="https://news.promedia.report/en/?tag=%D0%95%D0%BA%D1%81%D0%BA%D0%BB%D1%8E%D0%B7%D0%B8%D0%B2">Exclusive</a><a class="pm-format-chip pm-format-chip--exclusive" href="https://news.promedia.report/en/?tag=%D0%91%D0%BB%D0%BE%D0%B3%D0%B8">Blogs</a><a class="pm-format-chip pm-format-chip--press" href="https://news.promedia.report/en/?tag=%D0%9F%D1%80%D0%B5%D1%81%D1%80%D0%B5%D0%BB%D1%96%D0%B7">Press releases</a></nav>',
     '<nav class="pm-formats-nav" aria-label="Formaty wiadomości ProMedia"><a class="pm-format-chip" href="https://news.promedia.report/pl/">Wszystko</a><a class="pm-format-chip pm-format-chip--opportunities" href="https://news.promedia.report/pl/?tag=%D0%9C%D0%BE%D0%B6%D0%BB%D0%B8%D0%B2%D0%BE%D1%81%D1%82%D1%96">Możliwości</a><a class="pm-format-chip pm-format-chip--top" href="https://news.promedia.report/pl/?sort=top">Najważniejsze</a><a class="pm-format-chip pm-format-chip--exclusive" href="https://news.promedia.report/pl/?tag=%D0%95%D0%BA%D1%81%D0%BA%D0%BB%D1%8E%D0%B7%D0%B8%D0%B2">Na wyłączność</a><a class="pm-format-chip pm-format-chip--exclusive" href="https://news.promedia.report/pl/?tag=%D0%91%D0%BB%D0%BE%D0%B3%D0%B8">Blogi</a><a class="pm-format-chip pm-format-chip--press" href="https://news.promedia.report/pl/?tag=%D0%9F%D1%80%D0%B5%D1%81%D1%80%D0%B5%D0%BB%D1%96%D0%B7">Komunikaty prasowe</a></nav>'),
    ('data-lang="en"', 'data-lang="pl"'),
    ('lang="en";', 'lang="pl";'),
    ('function fmt(n){return lang==="en"?n.toLocaleString("en-US")', 'function fmt(n){return lang==="en"?n.toLocaleString("en-US"):lang==="pl"?n.toLocaleString("pl-PL")'),
    ('return lang==="en"?(p[k+"En"]||p[k])', 'return lang==="pl"?(p[k+"Pl"]||p[k+"En"]||p[k]):lang==="en"?(p[k+"En"]||p[k])'),
    # Project pages are not in Polish yet: cards link to the English version.
    ('href="\'+B+(lang==="uk"?"":"/"+lang)+\'/project/\'', 'href="\'+B+(lang==="uk"?"":lang==="pl"?"/en":"/"+lang)+\'/project/\''),
    ('/assets/js/static-site.js?v=20261118b', '/assets/js/static-site.js?v=20261128pl'),
]
# Visible text (English → Polish). Longer strings first.
TEXT = [
    ("ProMedia supports independent media and civil society organizations through research, training, strategic communications and community building.",
     "ProMedia wspiera niezależne media i organizacje społeczeństwa obywatelskiego w Ukrainie poprzez badania, szkolenia, komunikację strategiczną i budowanie społeczności."),
    ("We help independent media better understand themselves and their audiences, develop products, build communities and strengthen organizational resilience.",
     "Pomagamy niezależnym mediom lepiej rozumieć siebie i swoich odbiorców, rozwijać produkty, budować społeczności i wzmacniać odporność organizacyjną."),
    ("We research media markets, audiences, content and communications so your decisions are based on data, not intuition.",
     "Badamy rynki medialne, odbiorców, treści i komunikację, aby Twoje decyzje opierały się na danych, a nie na intuicji."),
    ("We help civil society organizations and public-interest initiatives turn complex work into clear, strong and ethical communications.",
     "Pomagamy organizacjom społeczeństwa obywatelskiego i inicjatywom działającym w interesie publicznym przekładać złożoną pracę na jasną, mocną i etyczną komunikację."),
    ("We create academic and practical training programs: lectures, seminars, simulation exercises and labs for team development.",
     "Tworzymy akademickie i praktyczne programy szkoleniowe: wykłady, seminaria, gry symulacyjne i laboratoria rozwoju zespołów."),
    ("We focus on four areas where ProMedia creates measurable value.", "Skupiamy się na czterech obszarach, w których ProMedia tworzy wymierną wartość."),
    ("unique entries in the Atlas of registered media", "unikalnych wpisów w Atlasie zarejestrowanych mediów"),
    ("media outlets on the Communities Map", "mediów na Mapie społeczności"),
    ("universities in the J-school ranking", "uczelni w rankingu kierunków dziennikarskich"),
    ("profiles of media people", "profili ludzi mediów"),
    ("Ukraine’s Journalism Program Ranking", "Ranking kierunków dziennikarskich w Ukrainie"),
    ("ProMedia | Media Development", "ProMedia | Rozwój mediów"),
    ("Strategic Communications", "Komunikacja strategiczna"),
    ("Four core strengths", "Cztery główne kompetencje"),
    ("Media Development", "Rozwój mediów"),
    ("ProMedia projects", "Projekty ProMedia"),
    ("All projects", "Wszystkie projekty"),
    ("What we do", "Czym się zajmujemy"),
    ("In numbers", "W liczbach"),
    ("Media Atlas", "Atlas mediów"),
    ("Projects:", "Projekty:"),
    (">Projects<", ">Projekty<"),
    (">Research<", ">Badania<"),
    (">Training<", ">Szkolenia<"),
    ('data-live="Ongoing"', 'data-live="W toku"'),
]
s = apply(s, STRUCT + TEXT, "en/index.html")
s = add_pl_hreflang(s, "")
out = ROOT / "pl" / "index.html"
out.parent.mkdir(exist_ok=True)
out.write_text(s, encoding="utf-8")
print("wrote", out)

# ---------- Support page ----------
s = (ROOT / "en" / "support" / "index.html").read_text(encoding="utf-8")
SUPPORT = [
    # Online donation button via WayForPay (owner, 29.12.2026).
    ('<h2>Donate online</h2><p>By card, Apple Pay or Google Pay in a few clicks. Payments are processed by WayForPay.</p><p><a class="pm-donate-btn" href="https://secure.wayforpay.com/donate/promedia" data-pm-donate="support-page" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#FFAC33;color:#0D0C5C;font-weight:800;text-decoration:none">Donate online</a></p>',
     '<h2>Wpłać online</h2><p>Kartą, Apple Pay lub Google Pay w kilka kliknięć. Płatność obsługuje WayForPay.</p><p><a class="pm-donate-btn" href="https://secure.wayforpay.com/donate/promedia" data-pm-donate="support-page" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#FFAC33;color:#0D0C5C;font-weight:800;text-decoration:none">Wpłać online</a></p>'),
    ('<html lang="en"', '<html lang="pl"'),
    ('<link rel="canonical" href="https://promedia.report/en/support/">', '<link rel="canonical" href="https://promedia.report/pl/support/">'),
    ('<title>Support ProMedia</title>', '<title>Wesprzyj ProMedia</title>'),
    ('<a class="pm-back" href="/en/">← Home</a>', '<a class="pm-back" href="/pl/">← Strona główna</a>'),
    ('<div class="pm-eyebrow">ProMedia / Support</div>', '<div class="pm-eyebrow">ProMedia / Wsparcie</div>'),
    ('<h1>Support ProMedia</h1>', '<h1>Wesprzyj ProMedia</h1>'),
    ('<p>You can support the work of the non-profit organization ProMedia by making a voluntary donation towards its statutory activities.</p>',
     '<p>Możesz wesprzeć pracę organizacji non-profit ProMedia dobrowolną darowizną na jej działalność statutową.</p>'),
    ('<h2>Bank details</h2>', '<h2>Dane do przelewu</h2>'),
    # The donation offer is a legal document available in English (no Polish version).
    ('<p>Donations are made under the terms of the <a href="/en/donation-offer/">public donation offer</a>.</p>',
     '<p>Darowizny są przekazywane na warunkach <a href="/en/donation-offer/" hreflang="en">publicznej oferty darowizny</a> (w języku angielskim).</p>'),
    ('<dt>Recipient</dt><dd>NGO “ProMedia”</dd>', '<dt>Odbiorca</dt><dd>Organizacja pozarządowa „ProMedia”</dd>'),
    ('<dt>Ukrainian registration code (EDRPOU)</dt>', '<dt>Ukraiński numer rejestracyjny (EDRPOU)</dt>'),
    ('<dt>Bank</dt><dd>JSC “PUMB”</dd>', '<dt>Bank</dt><dd>SA „PUMB”</dd>'),
    ('<strong>Payment reference (use the exact Ukrainian wording):</strong>', '<strong>Tytuł przelewu (prosimy wpisać dokładnie ten ukraiński tekst):</strong>'),
    ('<p>Donations are voluntary and do not provide advertising, information, or other services in return.</p>',
     '<p>Darowizny są dobrowolne; w zamian nie świadczymy usług reklamowych, informacyjnych ani innych.</p>'),
    ('<p>Before making a transfer, please read the <a href="/en/donation-offer/">public donation offer</a>.</p>',
     '<p>Przed wykonaniem przelewu prosimy zapoznać się z <a href="/en/donation-offer/" hreflang="en">publiczną ofertą darowizny</a>.</p>'),
    ('<p>Questions: <a href="mailto:info@promedia.report">', '<p>Pytania: <a href="mailto:info@promedia.report">'),
]
s = apply(s, SUPPORT, "en/support/index.html")
m = re.search(r'<meta name="description" content="[^"]*">', s)
if not m:
    sys.exit("No description in en/support/index.html")
s = s.replace(m.group(0), '<meta name="description" content="Dane do przelewu dla dobrowolnych darowizn na działalność statutową organizacji pozarządowej ProMedia.">', 1)
s = add_pl_hreflang(s, "support/")
out = ROOT / "pl" / "support" / "index.html"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(s, encoding="utf-8")
print("wrote", out)
