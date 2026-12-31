# Builds the Japanese homepage static/ja/index.html and static/ja/support/index.html from the English ones (19.12.2026).
# Run after every change to static/en/index.html or static/en/support/index.html:  python3 main-site/build-ja.py
# The script stops if an English string below is no longer found, so a changed text is never left untranslated.
# Japanese rules: CLAUDE_CODE_NEWS_EDITING.md, section «Японська версія» (キーウ, ハルキウ, オデーサ; 「…」 quotes).
# Japanese is machine translation without human proofreading (decision of Andrii Ianitskyi, 19.12.2026).
# Projects and «About us» exist in Japanese (19.12.2026); the header links come from the shared shell.
import pathlib, re, sys

ROOT = pathlib.Path(__file__).resolve().parent / "static"

def apply(s, pairs, name):
    for old, new in pairs:
        if old not in s:
            sys.exit(f"Not found in {name}: {old[:80]}")
        s = s.replace(old, new)
    return s

def add_ja_hreflang(s, path):
    if 'hreflang="ja"' in s:
        return s
    anchor = f'<link rel="alternate" hreflang="fr" href="https://promedia.report/fr/{path}">'
    if anchor not in s:
        sys.exit(f"No French hreflang to put Japanese after: {path}")
    return s.replace(anchor, anchor + f'\n<link rel="alternate" hreflang="ja" href="https://promedia.report/ja/{path}">', 1)

# ---------- Homepage ----------
s = (ROOT / "en" / "index.html").read_text(encoding="utf-8")
STRUCT = [
    ('<html lang="en"', '<html lang="ja"'),
    ('<link rel="canonical" href="https://promedia.report/en/">', '<link rel="canonical" href="https://promedia.report/ja/">'),
    ('<meta property="og:url" content="https://promedia.report/en/">', '<meta property="og:url" content="https://promedia.report/ja/">'),
    ('<meta property="og:locale" content="en_US">', '<meta property="og:locale" content="ja_JP">'),
    ('<nav class="pm-formats-nav" aria-label="ProMedia news formats"><a class="pm-format-chip" href="https://news.promedia.report/en/">All</a><a class="pm-format-chip pm-format-chip--opportunities" href="https://news.promedia.report/en/?tag=%D0%9C%D0%BE%D0%B6%D0%BB%D0%B8%D0%B2%D0%BE%D1%81%D1%82%D1%96">Opportunities</a><a class="pm-format-chip pm-format-chip--top" href="https://news.promedia.report/en/?sort=top">Top</a><a class="pm-format-chip pm-format-chip--exclusive" href="https://news.promedia.report/en/?tag=%D0%95%D0%BA%D1%81%D0%BA%D0%BB%D1%8E%D0%B7%D0%B8%D0%B2">Exclusive</a><a class="pm-format-chip pm-format-chip--exclusive" href="https://news.promedia.report/en/?tag=%D0%91%D0%BB%D0%BE%D0%B3%D0%B8">Blogs</a><a class="pm-format-chip pm-format-chip--press" href="https://news.promedia.report/en/?tag=%D0%9F%D1%80%D0%B5%D1%81%D1%80%D0%B5%D0%BB%D1%96%D0%B7">Press releases</a></nav>',
     '<nav class="pm-formats-nav" aria-label="ProMediaニュースのカテゴリー"><a class="pm-format-chip" href="https://news.promedia.report/ja/">すべて</a><a class="pm-format-chip pm-format-chip--opportunities" href="https://news.promedia.report/ja/?tag=%D0%9C%D0%BE%D0%B6%D0%BB%D0%B8%D0%B2%D0%BE%D1%81%D1%82%D1%96">募集・機会</a><a class="pm-format-chip pm-format-chip--top" href="https://news.promedia.report/ja/?sort=top">トップ</a><a class="pm-format-chip pm-format-chip--exclusive" href="https://news.promedia.report/ja/?tag=%D0%95%D0%BA%D1%81%D0%BA%D0%BB%D1%8E%D0%B7%D0%B8%D0%B2">独自</a><a class="pm-format-chip pm-format-chip--exclusive" href="https://news.promedia.report/ja/?tag=%D0%91%D0%BB%D0%BE%D0%B3%D0%B8">ブログ</a><a class="pm-format-chip pm-format-chip--press" href="https://news.promedia.report/ja/?tag=%D0%9F%D1%80%D0%B5%D1%81%D1%80%D0%B5%D0%BB%D1%96%D0%B7">プレスリリース</a></nav>'),
    ('data-lang="en"', 'data-lang="ja"'),
    ('lang="en";', 'lang="ja";'),
    ('function fmt(n){return lang==="en"?n.toLocaleString("en-US")', 'function fmt(n){return lang==="en"?n.toLocaleString("en-US"):lang==="ja"?n.toLocaleString("ja-JP")'),
    ('return lang==="en"?(p[k+"En"]||p[k])', 'return lang==="ja"?(p[k+"Ja"]||p[k+"En"]||p[k]):lang==="en"?(p[k+"En"]||p[k])'),
    # Project pages exist in Japanese (19.12.2026); untranslated ones redirect to English themselves.
    ('data-base="https://projects.promedia.report/en/project/"', 'data-base="https://projects.promedia.report/ja/project/"'),
    ('data-home="https://projects.promedia.report/en/"', 'data-home="https://projects.promedia.report/ja/"'),
    ('/assets/js/static-site.js?v=20261118b', '/assets/js/static-site.js?v=20261219ja2'),
]
STRUCT_AFTER = [
    # Remaining static links to the projects catalogue (server-rendered pills, «All projects»).
    ('href="https://projects.promedia.report/en/"', 'href="https://projects.promedia.report/ja/"'),
]
# Visible text (English → Japanese). Longer strings first.
TEXT = [
    ("ProMedia supports independent media and civil society organizations through research, training, strategic communications and community building.",
     "ProMediaは、調査研究、研修、戦略的コミュニケーション、コミュニティづくりを通じて、ウクライナの独立系メディアと市民社会組織を支援しています。"),
    ("We help independent media better understand themselves and their audiences, develop products, build communities and strengthen organizational resilience.",
     "独立系メディアが自らと読者をより深く理解し、プロダクトを育て、コミュニティを築き、組織のレジリエンスを高めるお手伝いをします。"),
    ("We research media markets, audiences, content and communications so your decisions are based on data, not intuition.",
     "メディア市場、読者、コンテンツ、コミュニケーションを調査し、勘ではなくデータに基づいた意思決定を支えます。"),
    ("We help civil society organizations and public-interest initiatives turn complex work into clear, strong and ethical communications.",
     "市民社会組織や公益的な取り組みが、複雑な活動を分かりやすく力強い、倫理的なコミュニケーションに変えるお手伝いをします。"),
    ("We create academic and practical training programs: lectures, seminars, simulation exercises and labs for team development.",
     "講義、セミナー、シミュレーション演習、チーム育成のためのラボなど、学術的かつ実践的な研修プログラムをつくっています。"),
    ("We focus on four areas where ProMedia creates measurable value.", "ProMediaが目に見える価値を生み出す4つの分野に力を注いでいます。"),
    ("unique entries in the Atlas of registered media", "件の登録メディア（メディア・アトラス）"),
    ("media outlets on the Communities Map", "件の地域メディア（コミュニティ・マップ）"),
    ("universities in the J-school ranking", "校の大学（ジャーナリズム学部ランキング）"),
    ("profiles of media people", "人のメディア関係者のプロフィール"),
    ("Ukraine’s Journalism Program Ranking", "ウクライナのジャーナリズム学部ランキング"),
    ("ProMedia | Media Development", "ProMedia | メディア開発"),
    ("Strategic Communications", "戦略的コミュニケーション"),
    ("Four core strengths", "4つの強み"),
    ("Media Development", "メディア開発"),
    ("ProMedia projects", "ProMediaのプロジェクト"),
    ("All projects", "すべてのプロジェクト"),
    ("What we do", "私たちの活動"),
    ("In numbers", "数字で見るProMedia"),
    ("Media Atlas", "メディア・アトラス"),
    ("Projects:", "プロジェクト："),
    (">Projects<", ">プロジェクト<"),
    (">Research<", ">調査研究<"),
    (">Training<", ">研修<"),
    ('data-live="Ongoing"', 'data-live="進行中"'),
]
s = apply(s, STRUCT + TEXT + STRUCT_AFTER, "en/index.html")
s = add_ja_hreflang(s, "")
out = ROOT / "ja" / "index.html"
out.parent.mkdir(exist_ok=True)
out.write_text(s, encoding="utf-8")
print("wrote", out)

# ---------- Support page ----------
s = (ROOT / "en" / "support" / "index.html").read_text(encoding="utf-8")
SUPPORT = [
    # Online donation button via WayForPay (owner, 29.12.2026).
    ('<h2>Donate online</h2><p>By card, Apple Pay or Google Pay in a few clicks. Payments are processed by WayForPay.</p><p><a class="pm-donate-btn" href="https://secure.wayforpay.com/donate/promedia" data-pm-donate="support-page" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#FFAC33;color:#0D0C5C;font-weight:800;text-decoration:none">Donate online</a></p>',
     '<h2>オンラインで寄付</h2><p>カード、Apple Pay、Google Payで数クリックで寄付できます。決済はWayForPayが処理します。</p><p><a class="pm-donate-btn" href="https://secure.wayforpay.com/donate/promedia" data-pm-donate="support-page" style="display:inline-block;padding:14px 28px;border-radius:999px;background:#FFAC33;color:#0D0C5C;font-weight:800;text-decoration:none">オンラインで寄付する</a></p>'),
    ('<html lang="en"', '<html lang="ja"'),
    ('<link rel="canonical" href="https://promedia.report/en/support/">', '<link rel="canonical" href="https://promedia.report/ja/support/">'),
    ('<title>Support ProMedia</title>', '<title>ProMediaを支援する</title>'),
    ('<a class="pm-back" href="/en/">← Home</a>', '<a class="pm-back" href="/ja/">← ホーム</a>'),
    ('<div class="pm-eyebrow">ProMedia / Support</div>', '<div class="pm-eyebrow">ProMedia / 支援</div>'),
    ('<h1>Support ProMedia</h1>', '<h1>ProMediaを支援する</h1>'),
    ('<p>You can support the work of the non-profit organization ProMedia by making a voluntary donation towards its statutory activities.</p>',
     '<p>非営利団体ProMediaの定款に定める活動への任意の寄付によって、私たちの活動を支援していただけます。</p>'),
    ('<h2>Bank details</h2>', '<h2>振込先</h2>'),
    # The donation offer is a legal document available in English (no Japanese version).
    ('<p>Donations are made under the terms of the <a href="/en/donation-offer/">public donation offer</a>.</p>',
     '<p>寄付は<a href="/en/donation-offer/" hreflang="en">寄付に関する公開申込条件</a>（英語）に基づいて行われます。</p>'),
    ('<dt>Recipient</dt><dd>NGO “ProMedia”</dd>', '<dt>受取人</dt><dd>NGO「ProMedia」</dd>'),
    ('<dt>Ukrainian registration code (EDRPOU)</dt>', '<dt>ウクライナの法人登録番号（EDRPOU）</dt>'),
    ('<dt>Bank</dt><dd>JSC “PUMB”</dd>', '<dt>銀行</dt><dd>JSC「PUMB」</dd>'),
    ('<strong>Payment reference (use the exact Ukrainian wording):</strong>', '<strong>振込の摘要（下記のウクライナ語をそのままお使いください）：</strong>'),
    ('<p>Donations are voluntary and do not provide advertising, information, or other services in return.</p>',
     '<p>寄付は任意であり、その見返りとして広告、情報、その他のサービスを提供することはありません。</p>'),
    ('<p>Before making a transfer, please read the <a href="/en/donation-offer/">public donation offer</a>.</p>',
     '<p>お振込みの前に、<a href="/en/donation-offer/" hreflang="en">寄付に関する公開申込条件</a>をお読みください。</p>'),
    ('<p>Questions: <a href="mailto:info@promedia.report">', '<p>お問い合わせ：<a href="mailto:info@promedia.report">'),
]
s = apply(s, SUPPORT, "en/support/index.html")
m = re.search(r'<meta name="description" content="[^"]*">', s)
if not m:
    sys.exit("No description in en/support/index.html")
s = s.replace(m.group(0), '<meta name="description" content="ウクライナのNGO「ProMedia」の定款に定める活動への任意の寄付のための振込先。">', 1)
s = add_ja_hreflang(s, "support/")
out = ROOT / "ja" / "support" / "index.html"
out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(s, encoding="utf-8")
print("wrote", out)
