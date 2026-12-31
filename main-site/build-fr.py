# Builds the French homepage static/fr/index.html and static/fr/support/index.html from the English ones (29.11.2026).
# Run after every change to static/en/index.html or static/en/support/index.html:  python3 main-site/build-fr.py
# The script stops if an English string below is no longer found, so a changed text is never left untranslated.
# French rules: CLAUDE_CODE_NEWS_EDITING.md, section «Французька версія» (Kyiv, Lviv, Kharkiv, Odessa; « … » quotes).
# Stage 1: sections of the network without French yet (news, projects, about…) are linked in English.
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent / "static"

def apply(s, pairs, name):
    for old, new in pairs:
        if old not in s:
            sys.exit(f"Not found in {name}: {old[:80]}")
        s = s.replace(old, new)
    return s

def add_fr_hreflang(s, path):
    if 'hreflang="fr"' in s:
        return s
    anchor = f'<link rel="alternate" hreflang="pl" href="https://promedia.report/pl/{path}">'
    if anchor not in s:
        sys.exit(f"No Polish hreflang to put French after: {path}")
    return s.replace(anchor, anchor + f'<link rel="alternate" hreflang="fr" href="https://promedia.report/fr/{path}">', 1)

# ---------- Homepage ----------
s = (ROOT / "en" / "index.html").read_text(encoding="utf-8")
STRUCT = [
    ('<html lang="en"', '<html lang="fr"'),
    ('<link rel="canonical" href="https://promedia.report/en/">', '<link rel="canonical" href="https://promedia.report/fr/">'),
    ('<meta property="og:url" content="https://promedia.report/en/">', '<meta property="og:url" content="https://promedia.report/fr/">'),
    ('<meta property="og:locale" content="en_US">', '<meta property="og:locale" content="fr_FR">'),
    # News format chips stay English until French news exist (stage 3); only the labels are French.
    ('<nav class="pm-formats-nav" aria-label="ProMedia news formats"><a class="pm-format-chip" href="https://news.promedia.report/en/">All</a><a class="pm-format-chip pm-format-chip--opportunities" href="https://news.promedia.report/en/?tag=%D0%9C%D0%BE%D0%B6%D0%BB%D0%B8%D0%B2%D0%BE%D1%81%D1%82%D1%96">Opportunities</a><a class="pm-format-chip pm-format-chip--top" href="https://news.promedia.report/en/?sort=top">Top</a><a class="pm-format-chip pm-format-chip--exclusive" href="https://news.promedia.report/en/?tag=%D0%95%D0%BA%D1%81%D0%BA%D0%BB%D1%8E%D0%B7%D0%B8%D0%B2">Exclusive</a><a class="pm-format-chip pm-format-chip--exclusive" href="https://news.promedia.report/en/?tag=%D0%91%D0%BB%D0%BE%D0%B3%D0%B8">Blogs</a><a class="pm-format-chip pm-format-chip--press" href="https://news.promedia.report/en/?tag=%D0%9F%D1%80%D0%B5%D1%81%D1%80%D0%B5%D0%BB%D1%96%D0%B7">Press releases</a></nav>',
     '<nav class="pm-formats-nav" aria-label="Formats des actualités ProMedia"><a class="pm-format-chip" href="https://news.promedia.report/fr/">Tout</a><a class="pm-format-chip pm-format-chip--opportunities" href="https://news.promedia.report/fr/?tag=%D0%9C%D0%BE%D0%B6%D0%BB%D0%B8%D0%B2%D0%BE%D1%81%D1%82%D1%96">Opportunités</a><a class="pm-format-chip pm-format-chip--top" href="https://news.promedia.report/fr/?sort=top">À la une</a><a class="pm-format-chip pm-format-chip--exclusive" href="https://news.promedia.report/fr/?tag=%D0%95%D0%BA%D1%81%D0%BA%D0%BB%D1%8E%D0%B7%D0%B8%D0%B2">Exclusivité</a><a class="pm-format-chip pm-format-chip--exclusive" href="https://news.promedia.report/fr/?tag=%D0%91%D0%BB%D0%BE%D0%B3%D0%B8">Blogs</a><a class="pm-format-chip pm-format-chip--press" href="https://news.promedia.report/fr/?tag=%D0%9F%D1%80%D0%B5%D1%81%D1%80%D0%B5%D0%BB%D1%96%D0%B7">Communiqués</a></nav>'),
    ('data-lang="en"', 'data-lang="fr"'),
    ('lang="en";', 'lang="fr";'),
    ('function fmt(n){return lang==="en"?n.toLocaleString("en-US")', 'function fmt(n){return lang==="en"?n.toLocaleString("en-US"):lang==="fr"?n.toLocaleString("fr-FR")'),
    ('return lang==="en"?(p[k+"En"]||p[k])', 'return lang==="fr"?(p[k+"Fr"]||p[k+"En"]||p[k]):lang==="en"?(p[k+"En"]||p[k])'),
    # Project pages are not in French yet: cards link to the English version.
    ('href="\'+B+(lang==="uk"?"":"/"+lang)+\'/project/\'', 'href="\'+B+(lang==="uk"?"":lang==="fr"?"/en":"/"+lang)+\'/project/\''),
    ('/assets/js/static-site.js?v=20261118b', '/assets/js/static-site.js?v=20261129fr'),
]
# Visible text (English → French). Longer strings first.
TEXT = [
    ("ProMedia supports independent media and civil society organizations through research, training, strategic communications and community building.",
     "ProMedia soutient les médias indépendants et les organisations de la société civile en Ukraine grâce à la recherche, à la formation, à la communication stratégique et à l’animation de communautés."),
    ("We help independent media better understand themselves and their audiences, develop products, build communities and strengthen organizational resilience.",
     "Nous aidons les médias indépendants à mieux se connaître et à mieux connaître leurs publics, à développer leurs produits, à fédérer des communautés et à renforcer leur résilience."),
    ("We research media markets, audiences, content and communications so your decisions are based on data, not intuition.",
     "Nous étudions les marchés des médias, les publics, les contenus et la communication pour que vos décisions reposent sur des données, et non sur l’intuition."),
    ("We help civil society organizations and public-interest initiatives turn complex work into clear, strong and ethical communications.",
     "Nous aidons les organisations de la société civile et les initiatives d’intérêt général à traduire un travail complexe en une communication claire, forte et éthique."),
    ("We create academic and practical training programs: lectures, seminars, simulation exercises and labs for team development.",
     "Nous concevons des programmes de formation universitaires et pratiques : cours, séminaires, jeux de simulation et ateliers pour le développement des équipes."),
    ("We focus on four areas where ProMedia creates measurable value.", "Nous nous concentrons sur quatre domaines où ProMedia apporte une valeur mesurable."),
    ("unique entries in the Atlas of registered media", "entrées uniques dans l’Atlas des médias enregistrés"),
    ("media outlets on the Communities Map", "médias sur la Carte des communautés"),
    ("universities in the J-school ranking", "universités dans le classement des écoles de journalisme"),
    ("profiles of media people", "profils de professionnels des médias"),
    ("Ukraine’s Journalism Program Ranking", "Classement des formations en journalisme en Ukraine"),
    ("ProMedia | Media Development", "ProMedia | Développement des médias"),
    ("Strategic Communications", "Communication stratégique"),
    ("Four core strengths", "Quatre compétences clés"),
    ("Media Development", "Développement des médias"),
    ("ProMedia projects", "Projets de ProMedia"),
    ("All projects", "Tous les projets"),
    ("What we do", "Ce que nous faisons"),
    ("In numbers", "En chiffres"),
    ("Media Atlas", "Atlas des médias"),
    ("Projects:", "Projets :"),
    (">Projects<", ">Projets<"),
    (">Research<", ">Recherche<"),
    (">Training<", ">Formation<"),
    ('data-live="Ongoing"', 'data-live="En cours"'),
]
s = apply(s, STRUCT + TEXT, "en/index.html")
s = add_fr_hreflang(s, "")
out = ROOT / "fr" / "index.html"
out.parent.mkdir(exist_ok=True)
out.write_text(s, encoding="utf-8")
print("wrote", out)

# ---------- Support page ----------
s = (ROOT / "en" / "support" / "index.html").read_text(encoding="utf-8")
SUPPORT = [
    # Online donation button via WayForPay (owner, 29.12.2026).
    ('<h2>Donate online</h2><p>By card, Apple Pay or Google Pay in a few clicks. Payments are processed by WayForPay.</p><p><a class="pm-donate-btn" href="https://secure.wayforpay.com/donate/promedia" data-pm-donate="support-page" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#FFAC33;color:#0D0C5C;font-weight:800;text-decoration:none">Donate online</a></p>',
     '<h2>Faire un don en ligne</h2><p>Par carte, Apple Pay ou Google Pay en quelques clics. Le paiement est traité par WayForPay.</p><p><a class="pm-donate-btn" href="https://secure.wayforpay.com/donate/promedia" data-pm-donate="support-page" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#FFAC33;color:#0D0C5C;font-weight:800;text-decoration:none">Donner en ligne</a></p>'),
    ('<html lang="en"', '<html lang="fr"'),
    ('<link rel="canonical" href="https://promedia.report/en/support/">', '<link rel="canonical" href="https://promedia.report/fr/support/">'),
    ('<title>Support ProMedia</title>', '<title>Soutenir ProMedia</title>'),
    ('<a class="pm-back" href="/en/">← Home</a>', '<a class="pm-back" href="/fr/">← Accueil</a>'),
    ('<div class="pm-eyebrow">ProMedia / Support</div>', '<div class="pm-eyebrow">ProMedia / Soutien</div>'),
    ('<h1>Support ProMedia</h1>', '<h1>Soutenir ProMedia</h1>'),
    ('<p>You can support the work of the non-profit organization ProMedia by making a voluntary donation towards its statutory activities.</p>',
     '<p>Vous pouvez soutenir le travail de l’organisation à but non lucratif ProMedia par un don volontaire destiné à ses activités statutaires.</p>'),
    ('<h2>Bank details</h2>', '<h2>Coordonnées bancaires</h2>'),
    # The donation offer is a legal document available in English (no French version).
    ('<p>Donations are made under the terms of the <a href="/en/donation-offer/">public donation offer</a>.</p>',
     '<p>Les dons sont effectués aux conditions de l’<a href="/en/donation-offer/" hreflang="en">offre publique de don</a> (en anglais).</p>'),
    ('<dt>Recipient</dt><dd>NGO “ProMedia”</dd>', '<dt>Bénéficiaire</dt><dd>ONG « ProMedia »</dd>'),
    ('<dt>Ukrainian registration code (EDRPOU)</dt>', '<dt>Numéro d’enregistrement ukrainien (EDRPOU)</dt>'),
    ('<dt>Bank</dt><dd>JSC “PUMB”</dd>', '<dt>Banque</dt><dd>SA « PUMB »</dd>'),
    ('<strong>Payment reference (use the exact Ukrainian wording):</strong>', '<strong>Libellé du virement (merci de reprendre exactement le texte ukrainien) :</strong>'),
    ('<p>Donations are voluntary and do not provide advertising, information, or other services in return.</p>',
     '<p>Les dons sont volontaires et ne donnent lieu à aucune prestation publicitaire, d’information ou autre en contrepartie.</p>'),
    ('<p>Before making a transfer, please read the <a href="/en/donation-offer/">public donation offer</a>.</p>',
     '<p>Avant d’effectuer un virement, merci de lire l’<a href="/en/donation-offer/" hreflang="en">offre publique de don</a>.</p>'),
    ('<p>Questions: <a href="mailto:info@promedia.report">', '<p>Questions : <a href="mailto:info@promedia.report">'),
]
s = apply(s, SUPPORT, "en/support/index.html")
m = re.search(r'<meta name="description" content="[^"]*">', s)
if not m:
    sys.exit("No description in en/support/index.html")
s = s.replace(m.group(0), '<meta name="description" content="Coordonnées bancaires pour les dons volontaires destinés aux activités statutaires de l’ONG ukrainienne ProMedia.">', 1)
s = add_fr_hreflang(s, "support/")
out = ROOT / "fr" / "support" / "index.html"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(s, encoding="utf-8")
print("wrote", out)
