"""Світ: 35 убитих журналістів за RSF (1.12.2025–1.12.2026). UK і EN. Usage: script OUT_DIR"""
import sys, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties
from matplotlib.patches import FancyBboxPatch, Rectangle
OUT = sys.argv[1]
F = "/home/claude/fonts/Montserrat-"
REG, SEMI, BOLD = (FontProperties(fname=F + n + ".ttf") for n in ("Regular", "SemiBold", "ExtraBold"))
BLUE, ORANGE, PALE, GREY, INK, CARD = "#257de0", "#f47230", "#f9c6a3", "#8a939c", "#1d2733", "#f2f6fc"
W, H = 10.8, 13.5
T = {"uk": dict(title="Світ: де вбивали\nжурналістів у 2026 році", sub="Журналісти, убиті через роботу,\n1 грудня 2025 – 1 грудня 2026",
        src="Джерело: «Репортери без кордонів» (RSF),\nрічний звіт 2026", cr="Інфографіка: ProMedia",
        big="35", bigt="убитих у 15 країнах — найменше\nза 20 років (рік тому — 68)",
        rows=[("Мексика", 9, ORANGE), ("Інші країни\nЛатинської Америки", 9, PALE), ("Палестина\nй Ліван", 7, BLUE),
              ("Філіппіни", 3, BLUE), ("Ще 5 країн", 7, "#b9c3cd")],
        note="найбільше\nу світі", la="Латинська Америка — 18 із 35 (51%)",
        foot="Інші країни Латинської Америки: Колумбія, Гватемала, Перу — по 2;\nКоста-Рика, Еквадор, Гаїті — по 1"),
     "en": dict(title="World: where journalists\nwere killed in 2026", sub="Journalists killed for their work,\n1 Dec 2025 – 1 Dec 2026",
        src="Source: Reporters Without Borders (RSF),\n2026 Round-up", cr="Infographic: ProMedia",
        big="35", bigt="killed in 15 countries — the lowest\nin 20 years (68 a year earlier)",
        rows=[("Mexico", 9, ORANGE), ("Rest of\nLatin America", 9, PALE), ("Palestine\nand Lebanon", 7, BLUE),
              ("Philippines", 3, BLUE), ("5 other countries", 7, "#b9c3cd")],
        note="most in\nthe world", la="Latin America — 18 of 35 (51%)",
        foot="Rest of Latin America: Colombia, Guatemala, Peru — 2 each;\nCosta Rica, Ecuador, Haiti — 1 each")}
for lang, t in T.items():
    fig = plt.figure(figsize=(W, H), dpi=100); fig.patch.set_facecolor("white")
    fig.patches.append(Rectangle((0, 0.985), 1, 0.015, transform=fig.transFigure, color=BLUE))
    fig.text(0.07, 0.955, t["title"], fontproperties=BOLD, fontsize=34, color=INK, va="top", linespacing=1.15)
    fig.text(0.07, 0.835, t["sub"], fontproperties=REG, fontsize=19, color="#4a5560", va="top", linespacing=1.35)
    fig.text(0.07, 0.025, t["src"], fontproperties=REG, fontsize=13, color=GREY, va="bottom", linespacing=1.4)
    fig.text(0.93, 0.025, t["cr"], fontproperties=SEMI, fontsize=13, color=BLUE, ha="right", va="bottom")
    fig.patches.append(FancyBboxPatch((0.07, 0.6), 0.86, 0.14, boxstyle="round,pad=0,rounding_size=0.018", transform=fig.transFigure, facecolor=CARD, edgecolor="none"))
    fig.text(0.11, 0.67, t["big"], fontproperties=BOLD, fontsize=64, color=INK, va="center")
    fig.text(0.3, 0.67, t["bigt"], fontproperties=REG, fontsize=18, color=INK, va="center", linespacing=1.35)
    ax = fig.add_axes([0.37, 0.2, 0.56, 0.36])
    rows = t["rows"][::-1]
    y = range(len(rows))
    bars = ax.barh(list(y), [r[1] for r in rows], color=[r[2] for r in rows], height=0.62)
    ax.set_yticks(list(y)); ax.set_yticklabels([r[0] for r in rows])
    for b, r in zip(bars, rows):
        ax.text(r[1] + 0.2, b.get_y() + b.get_height() / 2, str(r[1]), va="center", fontproperties=BOLD, fontsize=24, color=INK)
    ax.set_xlim(0, 13); ax.set_xticks([])
    for s in ax.spines.values(): s.set_visible(False)
    ax.tick_params(axis="y", length=0, pad=10)
    for tl in ax.get_yticklabels(): tl.set_fontproperties(SEMI); tl.set_fontsize(17); tl.set_color(INK); tl.set_linespacing(1.15)
    ax.text(10.2, 4, t["note"], fontproperties=SEMI, fontsize=14, color=ORANGE, va="center", linespacing=1.2)
    # bracket for Latin America (rows index 4 and 3)
    ax.plot([-5.6, -5.6], [2.6, 4.35], color=ORANGE, lw=3, clip_on=False)
    fig.text(0.07, 0.575, t["la"], fontproperties=BOLD, fontsize=16, color=ORANGE, va="center")
    fig.text(0.07, 0.115, t["foot"], fontproperties=REG, fontsize=13.5, color="#4a5560", va="center", linespacing=1.4)
    fig.savefig(f"{OUT}/latam-zhurnalisty-2026-svit-{lang}.png"); plt.close(fig)
print("ok")
