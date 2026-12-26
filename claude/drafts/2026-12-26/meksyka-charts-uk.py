"""UK-версії інфографік до статті про Мексику (1080x1350), Montserrat. Usage: script OUT_DIR"""
import sys, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties
from matplotlib.patches import FancyBboxPatch, Rectangle, Ellipse
OUT = sys.argv[1]
F = "/home/claude/fonts/Montserrat-"
REG, SEMI, BOLD = (FontProperties(fname=F + n + ".ttf") for n in ("Regular", "SemiBold", "ExtraBold"))
BLUE, ORANGE, LIGHT, GREY, INK, CARD = "#257de0", "#f47230", "#f9c6a3", "#8a939c", "#1d2733", "#f2f6fc"
W, H = 10.8, 13.5
def frame(title, subtitle, source):
    fig = plt.figure(figsize=(W, H), dpi=100); fig.patch.set_facecolor("white")
    fig.patches.append(Rectangle((0, 0.985), 1, 0.015, transform=fig.transFigure, color=BLUE))
    fig.text(0.07, 0.955, title, fontproperties=BOLD, fontsize=34, color=INK, va="top", linespacing=1.15)
    fig.text(0.07, 0.835, subtitle, fontproperties=REG, fontsize=19, color="#4a5560", va="top", linespacing=1.35)
    fig.text(0.07, 0.025, source, fontproperties=REG, fontsize=13, color=GREY, va="bottom", linespacing=1.4)
    fig.text(0.93, 0.025, "Інфографіка: ProMedia", fontproperties=SEMI, fontsize=13, color=BLUE, ha="right", va="bottom")
    return fig
def card(fig, x, y, w, h):
    fig.patches.append(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0,rounding_size=0.018",
                                      transform=fig.transFigure, facecolor=CARD, edgecolor="none"))
# 1
fig = frame("Латинська Америка:\nнайнебезпечніший регіон", "Журналісти, убиті через роботу,\n1 грудня 2025 – 1 грудня 2026",
            "Джерело: «Репортери без кордонів» (RSF),\nрічний звіт 2026")
card(fig, 0.07, 0.62, 0.86, 0.15)
fig.text(0.11, 0.745, "18 із 35", fontproperties=BOLD, fontsize=46, color=ORANGE, va="top")
fig.text(0.11, 0.69, "убитих у світі журналістів загинули\nв Латинській Америці — 51% усіх", fontproperties=REG,
         fontsize=17, color=INK, va="top", linespacing=1.3)
ax = fig.add_axes([0.29, 0.11, 0.64, 0.47])
countries = ["Мексика", "Колумбія", "Гватемала", "Перу", "Коста-Рика", "Еквадор", "Гаїті"][::-1]
vals = [9, 2, 2, 2, 1, 1, 1][::-1]
bars = ax.barh(countries, vals, color=[ORANGE if c == "Мексика" else BLUE for c in countries], height=0.62)
for b, v in zip(bars, vals):
    ax.text(v + 0.18, b.get_y() + b.get_height() / 2, str(v), va="center", fontproperties=BOLD, fontsize=24, color=INK)
ax.set_xlim(0, 14); ax.set_xticks([])
for s in ax.spines.values(): s.set_visible(False)
ax.tick_params(axis="y", length=0, pad=10)
for t in ax.get_yticklabels(): t.set_fontproperties(SEMI); t.set_fontsize(20); t.set_color(INK)
ax.text(10.2, 6, "найнебезпечніша\nкраїна у світі", fontproperties=SEMI, fontsize=14, color=ORANGE, va="center", ha="left", linespacing=1.2)
fig.savefig(f"{OUT}/latam-zhurnalisty-2026-region-uk.png"); plt.close(fig)
# 2
fig = frame("Мексика: 20 років\nубивств журналістів", "Що RSF з'ясували про 169 убивств\nжурналістів із 2006 року",
            "Джерело: «Репортери без кордонів» (RSF), дослідження\nвід 20 жовтня 2026")
items = [("98%", "були місцевими\nжурналістами (166 із 169)", BLUE), ("59%", "писали про організовану\nзлочинність", BLUE),
         ("168", "справ, де не встановили\nні замовника, ні мотиву", ORANGE),
         ("15%", "убитих із 2012 року були\nпід захистом держави", ORANGE),
         ("34+", "жертв катували\nперед смертю", BLUE), ("24", "зниклих журналістів\nдосі не знайшли", BLUE)]
for i, (big, txt, col) in enumerate(items):
    c, r = i % 2, i // 2
    x, y = 0.07 + c * 0.44, 0.555 - r * 0.215
    card(fig, x, y, 0.42, 0.195)
    fig.text(x + 0.035, y + 0.165, big, fontproperties=BOLD, fontsize=44, color=col, va="top")
    fig.text(x + 0.035, y + 0.085, txt, fontproperties=REG, fontsize=15, color=INK, va="top", linespacing=1.3)
fig.savefig(f"{OUT}/latam-zhurnalisty-2026-meksyka-20-rokiv-uk.png"); plt.close(fig)
# 3
fig = frame("Мексика-2026: убивство\nмайже щомісяця", "Журналісти, убиті в Мексиці\nза останній рік",
            "Джерело: «Репортери без кордонів» (RSF), річний звіт 2026;\nКомітет захисту журналістів (CPJ)")
rows = [("8 січ.", "Карлос Кастро", "Веракрус"), ("18 бер.", "Хуан Давид Гамес", "Нуево-Леон"),
        ("2 черв.", "Роксана Гусман", "Веракрус · викрадена"), ("11 черв.", "Луїс Анхель Лопес", "Веракрус"),
        ("20 черв.", "Алекс Серна", "Герреро · викрадений"), ("16 лип.", "Хосуе Мартінес", "Пуебла"),
        ("22 лип.", "Алехандро Лейва Агілар", "Оахака"), ("кін. серп.", "Рікардо Суньїга", "Пуебла"),
        ("14 лист.", "Едуардо Флорес Саладо", "Герреро")]
top, step, X = 0.735, 0.071, 0.265
fig.add_artist(plt.Line2D([X, X], [top - (len(rows) - 1) * step - 0.01, top + 0.01], transform=fig.transFigure, color=LIGHT, lw=4, zorder=0))
for k, (d, name, st) in enumerate(rows):
    y = top - k * step
    fig.text(0.07, y, d, fontproperties=SEMI, fontsize=16, color=GREY, va="center")
    fig.patches.append(Ellipse((X, y), 0.022, 0.022 * W / H, transform=fig.transFigure, color=ORANGE, zorder=3))
    fig.text(X + 0.04, y + 0.012, name, fontproperties=BOLD, fontsize=20, color=INK, va="center")
    fig.text(X + 0.04, y - 0.017, st, fontproperties=REG, fontsize=15, color="#4a5560", va="center")
fig.savefig(f"{OUT}/latam-zhurnalisty-2026-meksyka-2026-uk.png"); plt.close(fig)
print("done")
