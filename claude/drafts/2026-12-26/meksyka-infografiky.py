"""Інфографіки до статті про Мексику — великий шрифт для телефона (1080x1350). UK/EN.
Usage: script OUT_DIR GEOJSON"""
import sys, json, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties
from matplotlib.patches import FancyBboxPatch, Rectangle, Ellipse, Polygon
import matplotlib.patheffects as pe
OUT, GJ = sys.argv[1], sys.argv[2]
F = "/home/claude/fonts/Montserrat-"
REG, SEMI, BOLD = (FontProperties(fname=F + n + ".ttf") for n in ("Regular", "SemiBold", "ExtraBold"))
BLUE, ORANGE, PALE, GREY, INK, CARD, SOFT, DIM = "#257de0", "#f47230", "#f9c6a3", "#7d868f", "#1d2733", "#f2f6fc", "#b9c3cd", "#3f4a55"
W, H = 10.8, 13.5
def frame(title, sub, src, cr):
    fig = plt.figure(figsize=(W, H), dpi=100); fig.patch.set_facecolor("white")
    fig.patches.append(Rectangle((0, 0.985), 1, 0.015, transform=fig.transFigure, color=BLUE))
    fig.text(0.06, 0.96, title, fontproperties=BOLD, fontsize=40, color=INK, va="top", linespacing=1.12)
    if sub: fig.text(0.06, 0.83, sub, fontproperties=REG, fontsize=24, color=DIM, va="top", linespacing=1.3)
    fig.text(0.06, 0.022, src, fontproperties=REG, fontsize=17, color=GREY, va="bottom", linespacing=1.35)
    fig.text(0.94, 0.022, cr, fontproperties=SEMI, fontsize=17, color=BLUE, ha="right", va="bottom")
    return fig
def card(fig, x, y, w, h):
    fig.patches.append(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0,rounding_size=0.018", transform=fig.transFigure, facecolor=CARD, edgecolor="none"))
def bars(fig, rows, note, rect=(0.40, 0.25, 0.54, 0.36)):
    ax = fig.add_axes(list(rect)); r = rows[::-1]; y = list(range(len(r)))
    b = ax.barh(y, [x[1] for x in r], color=[x[2] for x in r], height=0.64)
    ax.set_yticks(y); ax.set_yticklabels([x[0] for x in r]); mx = max(x[1] for x in r)
    for bb, x in zip(b, r):
        ax.text(x[1] + mx * 0.03, bb.get_y() + bb.get_height() / 2, str(x[1]), va="center", fontproperties=BOLD, fontsize=32, color=INK)
    ax.set_xlim(0, mx * 1.32); ax.set_xticks([])
    for s in ax.spines.values(): s.set_visible(False)
    ax.tick_params(axis="y", length=0, pad=12)
    for tl in ax.get_yticklabels(): tl.set_fontproperties(SEMI); tl.set_fontsize(24); tl.set_color(INK); tl.set_linespacing(1.1)
    if note: fig.text(0.94, rect[1] + rect[3] + 0.004, note, fontproperties=SEMI, fontsize=20, color=ORANGE, ha="right", va="bottom")
def save(fig, name): fig.savefig(f"{OUT}/{name}"); plt.close(fig)

L = {
"uk": dict(src="Джерело: «Репортери без кордонів» (RSF),\nрічний звіт 2026", cr="Інфографіка:\nProMedia", per="1 грудня 2025 – 1 грудня 2026",
  t1="П'ять країн, де вбили\nнайбільше журналістів", b1="убитих у 15 країнах —\nнайменше за 20 років\n(рік тому — 68)",
  r1=[("Мексика", 9, ORANGE), ("Палестина", 4, BLUE), ("Ліван", 3, BLUE), ("Філіппіни", 3, BLUE), ("Ємен", 3, BLUE)],
  n1="Мексика — найбільше у світі",
  f1="Україна — 1 (Одеса, листопад 2026); з 2022 року — 17.\nRSF рахує лише вбитих через роботу.\nПалестина й Ліван: 11% і 9% із 35 — це 4 і 3.",
  t2="Убиті журналісти\nза регіонами", b2="убитих — у Латинській\nАмериці (18 із 35)",
  r2=[("Латинська\nАмерика", 18, ORANGE), ("Близький\nСхід", 10, BLUE), ("Азія", 3, BLUE), ("Європа", 1, BLUE), ("Інші", 3, SOFT)],
  n2="найнебезпечніший регіон",
  f2="Латинська Америка: Мексика 9, ще 6 країн — 9.\nБлизький Схід: Палестина 4, Ліван 3, Ємен 3.\nАзія — Філіппіни, Європа — Україна.",
  t3="Мексика: 20 років\nубивств журналістів", s3="Що RSF з'ясували про 169 убивств\nжурналістів із 2006 року",
  src3="Джерело: «Репортери без кордонів» (RSF),\nдослідження від 20 жовтня 2026",
  c3=[("98%", "місцеві\nжурналісти", BLUE), ("59%", "писали про\nзлочинність", BLUE), ("168", "справ без\nзамовника і мотиву", ORANGE),
      ("15%", "мали захист\nдержави", ORANGE), ("34+", "катували\nперед смертю", BLUE), ("24", "зниклих досі\nне знайшли", BLUE)],
  t4="Мексика-2026: убивство\nмайже щомісяця", s4="Журналісти, убиті за рік",
  src4="Джерела: «Репортери без кордонів» (RSF),\nКомітет захисту журналістів (CPJ)",
  r4=[("8.01", "Карлос Кастро", "Веракрус"), ("18.03", "Хуан Давид Гамес", "Нуево-Леон"), ("2.06", "Роксана Гусман", "Веракрус"),
      ("11.06", "Луїс Анхель Лопес", "Веракрус"), ("20.06", "Алекс Серна", "Герреро"), ("16.07", "Хосуе Мартінес", "Пуебла"),
      ("22.07", "Алехандро Лейва Агілар", "Оахака"), ("кін. 08", "Рікардо Суньїга", "Пуебла"), ("14.11", "Едуардо Флорес Саладо", "Герреро")],
  t5="Де вбивають\nжурналістів у Мексиці", src5="Джерела: «Репортери без кордонів» (RSF),\nCPJ, CPJ",
  l1="штати, де сталася половина\nвбивств із 2006 року", l2="інші штати зі статті",
  st={"Veracruz":"Веракрус","Oaxaca":"Оахака","Guerrero":"Герреро","Chihuahua":"Чіуауа","Tamaulipas":"Тамауліпас","Sinaloa":"Сіналоа","Nuevo León":"Нуево-\nЛеон","Puebla":"Пуебла","Michoacán":"Мічоакан"},
  cities=[("Кульякан","Вальдес, 2017",24.80,-107.39,-108.2,22.4,"right"),("Чіуауа","Бріч, 2017",28.63,-106.07,-111.0,30.6,"left"),
          ("Мехіко","",19.43,-99.13,-100.3,21.0,"right"),("Халапа","Мартінес, 2012",19.54,-96.91,-94.9,18.2,"left"),
          ("Поса-Ріка","Кастро, 2026",20.53,-97.46,-96.1,22.5,"left"),("Сіуатанехо","Серна, 2026",17.64,-101.55,-102.4,15.4,"right")]),
"en": dict(src="Source: Reporters Without Borders (RSF),\n2026 Round-up", cr="Infographic:\nProMedia", per="1 Dec 2025 – 1 Dec 2026",
  t1="Five countries where most\njournalists were killed", b1="killed in 15 countries —\nthe lowest in 20 years\n(68 a year earlier)",
  r1=[("Mexico", 9, ORANGE), ("Palestine", 4, BLUE), ("Lebanon", 3, BLUE), ("Philippines", 3, BLUE), ("Yemen", 3, BLUE)],
  n1="Mexico — most in the world",
  f1="Ukraine — 1 (Odesa, November 2026); 17 since 2022.\nRSF counts only those killed for their work.\nPalestine and Lebanon: 11% and 9% of 35 — 4 and 3.",
  t2="Journalists killed\nby region", b2="of those killed died in\nLatin America (18 of 35)",
  r2=[("Latin\nAmerica", 18, ORANGE), ("Middle\nEast", 10, BLUE), ("Asia", 3, BLUE), ("Europe", 1, BLUE), ("Other", 3, SOFT)],
  n2="the deadliest region",
  f2="Latin America: Mexico 9, six other countries 9.\nMiddle East: Palestine 4, Lebanon 3, Yemen 3.\nAsia — the Philippines, Europe — Ukraine.",
  t3="Mexico: 20 years of\nkilling journalists", s3="What RSF found in 169 killings\nof journalists since 2006",
  src3="Source: Reporters Without Borders (RSF),\nstudy of 20 Oct 2026",
  c3=[("98%", "were local\njournalists", BLUE), ("59%", "covered\norganised crime", BLUE), ("168", "cases with no\nmastermind/motive", ORANGE),
      ("15%", "had state\nprotection", ORANGE), ("34+", "were tortured\nbefore death", BLUE), ("24", "missing still\nnot found", BLUE)],
  t4="Mexico 2026: a killing\nalmost every month", s4="Journalists killed in the past year",
  src4="Sources: Reporters Without Borders (RSF),\nCommittee to Protect Journalists (CPJ)",
  r4=[("8 Jan", "Carlos Castro", "Veracruz"), ("18 Mar", "Juan David Gámez", "Nuevo León"), ("2 Jun", "Roxana Guzmán", "Veracruz"),
      ("11 Jun", "Luis Ángel López", "Veracruz"), ("20 Jun", "Alex Serna", "Guerrero"), ("16 Jul", "Josué Martínez", "Puebla"),
      ("22 Jul", "Alejandro Leyva Aguilar", "Oaxaca"), ("Late Aug", "Ricardo Zúñiga", "Puebla"), ("14 Nov", "Eduardo Flores Salado", "Guerrero")],
  t5="Where journalists are\nkilled in Mexico", src5="Sources: Reporters Without Borders (RSF),\nCPJ",
  l1="states with half of all killings\nsince 2006", l2="other states in the article",
  st={"Veracruz":"Veracruz","Oaxaca":"Oaxaca","Guerrero":"Guerrero","Chihuahua":"Chihuahua","Tamaulipas":"Tamaulipas","Sinaloa":"Sinaloa","Nuevo León":"Nuevo\nLeón","Puebla":"Puebla","Michoacán":"Michoacán"},
  cities=[("Culiacán","Valdez, 2017",24.80,-107.39,-108.2,22.4,"right"),("Chihuahua","Breach, 2017",28.63,-106.07,-111.0,30.6,"left"),
          ("Mexico City","",19.43,-99.13,-100.3,21.0,"right"),("Xalapa","Martínez, 2012",19.54,-96.91,-94.9,18.2,"left"),
          ("Poza Rica","Castro, 2026",20.53,-97.46,-96.1,22.5,"left"),("Zihuatanejo","Serna, 2026",17.64,-101.55,-102.4,15.4,"right")]),
}
L["uk"]["src5"] = "Джерела: «Репортери без кордонів» (RSF),\nКомітет захисту журналістів (CPJ)"
geo = json.load(open(GJ))
TOP5 = {"Veracruz", "Oaxaca", "Guerrero", "Chihuahua", "Tamaulipas"}; OTHER = {"Sinaloa", "Nuevo León", "Puebla", "Michoacán"}
LP = {"Chihuahua":(-104.9,27.4),"Sinaloa":(-107.6,26.0),"Nuevo León":(-100.0,26.4),"Tamaulipas":(-98.3,24.4),"Veracruz":(-93.6,20.3),
      "Oaxaca":(-96.4,16.5),"Guerrero":(-100.0,17.3),"Puebla":(-97.7,18.3),"Michoacán":(-102.8,18.9)}
halo = [pe.withStroke(linewidth=4, foreground="white")]
for lg, t in L.items():
    # 1 top5
    fig = frame(t["t1"], t["per"], t["src"], t["cr"]); card(fig, 0.06, 0.635, 0.88, 0.15)
    fig.text(0.1, 0.71, "35", fontproperties=BOLD, fontsize=70, color=INK, va="center")
    fig.text(0.33, 0.71, t["b1"], fontproperties=REG, fontsize=22, color=INK, va="center", linespacing=1.3)
    bars(fig, t["r1"], t["n1"], (0.36, 0.265, 0.58, 0.31))
    fig.text(0.06, 0.18, t["f1"], fontproperties=REG, fontsize=19, color=DIM, va="center", linespacing=1.4)
    save(fig, f"latam-zhurnalisty-2026-top5-{lg}.png")
    # 2 regions
    fig = frame(t["t2"], t["per"], t["src"], t["cr"]); card(fig, 0.06, 0.635, 0.88, 0.15)
    fig.text(0.1, 0.71, "51%", fontproperties=BOLD, fontsize=64, color=ORANGE, va="center")
    fig.text(0.4, 0.71, t["b2"], fontproperties=REG, fontsize=22, color=INK, va="center", linespacing=1.3)
    bars(fig, t["r2"], t["n2"], (0.36, 0.265, 0.58, 0.32))
    fig.text(0.06, 0.17, t["f2"], fontproperties=REG, fontsize=19, color=DIM, va="center", linespacing=1.4)
    save(fig, f"latam-zhurnalisty-2026-rehiony-{lg}.png")
    # 3 twenty years
    fig = frame(t["t3"], t["s3"], t["src3"], t["cr"])
    for i, (big, txt, col) in enumerate(t["c3"]):
        c, r = i % 2, i // 2; x, y = 0.06 + c * 0.45, 0.53 - r * 0.2
        card(fig, x, y, 0.43, 0.185)
        fig.text(x + 0.035, y + 0.165, big, fontproperties=BOLD, fontsize=50, color=col, va="top")
        fig.text(x + 0.035, y + 0.095, txt, fontproperties=REG, fontsize=22, color=INK, va="top", linespacing=1.2)
    save(fig, f"latam-zhurnalisty-2026-meksyka-20-rokiv-{lg}.png")
    # 4 timeline
    fig = frame(t["t4"], t["s4"], t["src4"], t["cr"])
    top, step, X = 0.745, 0.069, 0.235
    fig.add_artist(plt.Line2D([X, X], [top - 8 * step - 0.01, top + 0.01], transform=fig.transFigure, color=PALE, lw=5, zorder=0))
    for k, (d, nm, stt) in enumerate(t["r4"]):
        y = top - k * step
        fig.text(0.06, y, d, fontproperties=SEMI, fontsize=20, color=GREY, va="center")
        fig.patches.append(Ellipse((X, y), 0.026, 0.026 * W / H, transform=fig.transFigure, color=ORANGE, zorder=3))
        fig.text(X + 0.04, y + 0.012, nm, fontproperties=BOLD, fontsize=25, color=INK, va="center")
        fig.text(X + 0.04, y - 0.019, stt, fontproperties=REG, fontsize=19, color=DIM, va="center")
    save(fig, f"latam-zhurnalisty-2026-meksyka-2026-{lg}.png")
    # 5 map
    fig = frame(t["t5"], None, t["src5"], t["cr"])
    ax = fig.add_axes([0.0, 0.25, 1.0, 0.6]); ax.set_aspect(1.06); ax.axis("off")
    for f in geo["features"]:
        n = f["properties"]["name"]; col = "#fbd3b9" if n in TOP5 else ("#cfe2f8" if n in OTHER else "#edf0f3")
        g = f["geometry"]; polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
        for p in polys: ax.add_patch(Polygon(p[0], closed=True, facecolor=col, edgecolor="white", lw=1.2))
    ax.set_xlim(-117.3, -86.5); ax.set_ylim(14.2, 32.9)
    for n, lab in t["st"].items():
        x, y = LP[n]
        ax.text(x, y, lab.upper(), fontproperties=BOLD, fontsize=15, color="#b8501c" if n in TOP5 else "#1a5fae", ha="center", va="center", path_effects=halo, linespacing=1.0)
    for nm, note, la, lo, tx, ty, ha in t["cities"]:
        star = not note
        ax.plot(lo, la, marker="*" if star else "o", ms=18 if star else 12, color=INK, mec="white", mew=1.8, zorder=5)
        ax.plot([lo, tx], [la, ty], color=INK, lw=1, zorder=4)
        ax.text(tx, ty, nm, fontproperties=BOLD, fontsize=20, color=INK, ha=ha, va="bottom", path_effects=halo, zorder=6)
        if note: ax.text(tx, ty - 0.05, note, fontproperties=REG, fontsize=17, color=DIM, ha=ha, va="top", path_effects=halo, zorder=6)
    for i, (c, txt) in enumerate([("#fbd3b9", t["l1"]), ("#cfe2f8", t["l2"])]):
        y = 0.19 - i * 0.065
        fig.patches.append(Rectangle((0.06, y - 0.02), 0.055, 0.04, transform=fig.transFigure, color=c))
        fig.text(0.135, y, txt, fontproperties=REG, fontsize=20, color=INK, va="center", linespacing=1.25)
    save(fig, f"latam-zhurnalisty-2026-mapa-meksyky-{lg}.png")
print("ok")
