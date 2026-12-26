"""Пропорційна хронологія вбивств журналістів у Мексиці, 2026 (1080x1350), UK/EN. Usage: script OUT_DIR"""
import sys, datetime as dt, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties
from matplotlib.patches import Rectangle, Ellipse
OUT = sys.argv[1]
F = "/home/claude/fonts/Montserrat-"
REG, SEMI, BOLD = (FontProperties(fname=F + n + ".ttf") for n in ("Regular", "SemiBold", "ExtraBold"))
BLUE, ORANGE, PALE, GREY, INK, DIM, LINE = "#257de0", "#f47230", "#f9c6a3", "#7d868f", "#1d2733", "#3f4a55", "#dfe5ec"
W, H = 10.8, 13.5
EV = [((1, 8), "Карлос Кастро", "Веракрус", "Carlos Castro", "Veracruz"),
      ((3, 18), "Хуан Давид Гамес", "Нуево-Леон", "Juan David Gámez", "Nuevo León"),
      ((6, 2), "Роксана Гусман", "Веракрус", "Roxana Guzmán", "Veracruz"),
      ((6, 11), "Луїс Анхель Лопес", "Веракрус", "Luis Ángel López", "Veracruz"),
      ((6, 20), "Алекс Серна", "Герреро", "Alex Serna", "Guerrero"),
      ((7, 16), "Хосуе Мартінес", "Пуебла", "Josué Martínez", "Puebla"),
      ((7, 22), "Алехандро Лейва Агілар", "Оахака", "Alejandro Leyva Aguilar", "Oaxaca"),
      ((8, 29), "Рікардо Суньїга", "Пуебла · кінець серпня", "Ricardo Zúñiga", "Puebla · late August"),
      ((11, 14), "Едуардо Флорес Саладо", "Герреро", "Eduardo Flores Salado", "Guerrero")]
T = {"uk": dict(title="Мексика-2026: дев'ять\nубивств журналістів", sub="Кожна точка — день, коли загинув журналіст",
                src="Джерела: «Репортери без кордонів» (RSF),\nКомітет захисту журналістів (CPJ)", cr="Інфографіка:\nProMedia",
                m=["січ.", "лют.", "бер.", "квіт.", "трав.", "черв.", "лип.", "серп.", "вер.", "жовт.", "лист.", "груд."],
                jun="3 убивства\nза 18 днів"),
     "en": dict(title="Mexico 2026: nine\njournalists killed", sub="Each dot is the day a journalist was killed",
                src="Sources: Reporters Without Borders (RSF),\nCommittee to Protect Journalists (CPJ)", cr="Infographic:\nProMedia",
                m=["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"],
                jun="3 killings\nin 18 days")}
Y0, Y1 = 0.775, 0.10          # 1 Jan → top, 31 Dec → bottom
X = 0.25
start, end = dt.date(2026, 1, 1), dt.date(2027, 1, 1)
def ypos(d): return Y0 - (Y0 - Y1) * (d - start).days / (end - start).days
for lg, t in T.items():
    fig = plt.figure(figsize=(W, H), dpi=100); fig.patch.set_facecolor("white")
    fig.patches.append(Rectangle((0, 0.985), 1, 0.015, transform=fig.transFigure, color=BLUE))
    fig.text(0.06, 0.96, t["title"], fontproperties=BOLD, fontsize=40, color=INK, va="top", linespacing=1.12)
    fig.text(0.06, 0.835, t["sub"], fontproperties=REG, fontsize=22, color=DIM, va="top")
    fig.text(0.06, 0.022, t["src"], fontproperties=REG, fontsize=17, color=GREY, va="bottom", linespacing=1.35)
    fig.text(0.94, 0.022, t["cr"], fontproperties=SEMI, fontsize=17, color=BLUE, ha="right", va="bottom")
    # month bands and labels
    for k in range(12):
        a, b = ypos(dt.date(2026, k + 1, 1)), ypos(dt.date(2026 + (k == 11), (k + 1) % 12 + 1, 1))
        if k % 2 == 0:
            fig.patches.append(Rectangle((0.06, b), 0.88, a - b, transform=fig.transFigure, color="#f5f8fc", zorder=0))
        fig.text(0.075, (a + b) / 2, t["m"][k], fontproperties=SEMI, fontsize=19, color=GREY, va="center")
    fig.add_artist(plt.Line2D([X, X], [Y1, Y0], transform=fig.transFigure, color=PALE, lw=5, zorder=1))
    # labels with minimum spacing
    ys = [ypos(dt.date(2026, m, d)) for (m, d), *_ in EV]
    MIN = 0.059; lab = ys[:]
    for _ in range(200):
        moved = False
        for i in range(1, len(lab)):
            if lab[i - 1] - lab[i] < MIN:
                shift = (MIN - (lab[i - 1] - lab[i])) / 2
                lab[i - 1] += shift; lab[i] -= shift; moved = True
        lab = [min(l, Y0) for l in lab]
        if not moved: break
    for (md, nu, su, ne, se), y, ly in zip(EV, ys, lab):
        nm, st = (nu, su) if lg == "uk" else (ne, se)
        fig.patches.append(Ellipse((X, y), 0.026, 0.026 * W / H, transform=fig.transFigure, color=ORANGE, zorder=3))
        fig.add_artist(plt.Line2D([X + 0.015, 0.315, 0.335], [y, ly, ly], transform=fig.transFigure, color="#c3ccd5", lw=1.3, zorder=2))
        fig.text(0.345, ly + 0.012, nm, fontproperties=BOLD, fontsize=22, color=INK, va="center")
        fig.text(0.345, ly - 0.016, st, fontproperties=REG, fontsize=17, color=DIM, va="center")
    # annotation: June cluster
    jy = (ypos(dt.date(2026, 6, 2)) + ypos(dt.date(2026, 6, 20))) / 2
    fig.text(0.94, jy, t["jun"], fontproperties=BOLD, fontsize=19, color=ORANGE, ha="right", va="center", linespacing=1.15)
    fig.savefig(f"{OUT}/latam-zhurnalisty-2026-meksyka-2026-{lg}-v2.png"); plt.close(fig)
print("ok")
