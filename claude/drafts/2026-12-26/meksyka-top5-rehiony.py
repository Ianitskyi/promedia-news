"""Топ-5 країн і регіони за RSF 2026 (1.12.2025–1.12.2026). UK/EN. Usage: script OUT_DIR"""
import sys, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties
from matplotlib.patches import FancyBboxPatch, Rectangle
OUT = sys.argv[1]
F = "/home/claude/fonts/Montserrat-"
REG, SEMI, BOLD = (FontProperties(fname=F + n + ".ttf") for n in ("Regular", "SemiBold", "ExtraBold"))
BLUE, ORANGE, GREY, INK, CARD, SOFT = "#257de0", "#f47230", "#8a939c", "#1d2733", "#f2f6fc", "#b9c3cd"
W, H = 10.8, 13.5
def chart(fname, title, sub, big, bigt, rows, note, foot, src, cr):
    fig = plt.figure(figsize=(W, H), dpi=100); fig.patch.set_facecolor("white")
    fig.patches.append(Rectangle((0, 0.985), 1, 0.015, transform=fig.transFigure, color=BLUE))
    fig.text(0.07, 0.955, title, fontproperties=BOLD, fontsize=34, color=INK, va="top", linespacing=1.15)
    fig.text(0.07, 0.835, sub, fontproperties=REG, fontsize=19, color="#4a5560", va="top", linespacing=1.35)
    fig.text(0.07, 0.025, src, fontproperties=REG, fontsize=13, color=GREY, va="bottom", linespacing=1.4)
    fig.text(0.93, 0.025, cr, fontproperties=SEMI, fontsize=13, color=BLUE, ha="right", va="bottom")
    fig.patches.append(FancyBboxPatch((0.07, 0.6), 0.86, 0.14, boxstyle="round,pad=0,rounding_size=0.018", transform=fig.transFigure, facecolor=CARD, edgecolor="none"))
    fig.text(0.11, 0.67, big, fontproperties=BOLD, fontsize=64, color=INK, va="center")
    fig.text(0.3, 0.67, bigt, fontproperties=REG, fontsize=18, color=INK, va="center", linespacing=1.35)
    ax = fig.add_axes([0.37, 0.2, 0.56, 0.36]); r = rows[::-1]; y = list(range(len(r)))
    bars = ax.barh(y, [x[1] for x in r], color=[x[2] for x in r], height=0.62)
    ax.set_yticks(y); ax.set_yticklabels([x[0] for x in r])
    mx = max(x[1] for x in r)
    for b, x in zip(bars, r):
        ax.text(x[1] + mx * 0.022, b.get_y() + b.get_height() / 2, x[3] if len(x) > 3 else str(x[1]), va="center", fontproperties=BOLD, fontsize=24, color=INK)
    ax.set_xlim(0, mx * 1.45); ax.set_xticks([])
    for s in ax.spines.values(): s.set_visible(False)
    ax.tick_params(axis="y", length=0, pad=10)
    for tl in ax.get_yticklabels(): tl.set_fontproperties(SEMI); tl.set_fontsize(17); tl.set_color(INK); tl.set_linespacing(1.15)
    if note: ax.text(mx * 1.17, len(r) - 1, note, fontproperties=SEMI, fontsize=14, color=ORANGE, va="center", linespacing=1.2)
    fig.text(0.07, 0.12, foot, fontproperties=REG, fontsize=13.5, color="#4a5560", va="center", linespacing=1.4)
    fig.savefig(f"{OUT}/{fname}"); plt.close(fig)
P = "1 грудня 2025 – 1 грудня 2026"
chart("latam-zhurnalisty-2026-top5-uk.png", "Де вбивали журналістів:\nп'ять країн", "Журналісти, убиті через роботу,\n" + P,
      "35", "убитих у 15 країнах — найменше\nза 20 років (рік тому — 68)",
      [("Мексика", 9, ORANGE), ("Палестина", 4, BLUE), ("Ліван", 3, BLUE), ("Філіппіни", 3, BLUE), ("Ємен", 3, BLUE)],
      "найбільше\nу світі", "Україна — 1 (Одеса, листопад 2026); від 2022 року — 17.\nRSF рахує лише журналістів, убитих через роботу.\nПалестина й Ліван: частки RSF 11% і 9% із 35 — це 4 і 3",
      "Джерело: «Репортери без кордонів» (RSF),\nрічний звіт 2026", "Інфографіка: ProMedia")
chart("latam-zhurnalisty-2026-top5-en.png", "Where journalists were\nkilled: top five", "Journalists killed for their work,\n1 Dec 2025 – 1 Dec 2026",
      "35", "killed in 15 countries — the lowest\nin 20 years (68 a year earlier)",
      [("Mexico", 9, ORANGE), ("Palestine", 4, BLUE), ("Lebanon", 3, BLUE), ("Philippines", 3, BLUE), ("Yemen", 3, BLUE)],
      "most in\nthe world", "Ukraine — 1 (Odesa, November 2026); 17 since 2022.\nRSF counts only journalists killed because of their work.\nPalestine and Lebanon: RSF shares of 11% and 9% of 35 — 4 and 3",
      "Source: Reporters Without Borders (RSF),\n2026 Round-up", "Infographic: ProMedia")
chart("latam-zhurnalisty-2026-rehiony-uk.png", "Де вбивали журналістів:\nрегіони", "Журналісти, убиті через роботу,\n" + P,
      "51%", "убитих журналістів —\nу Латинській Америці (18 із 35)",
      [("Латинська\nАмерика", 18, ORANGE), ("Близький Схід", 10, BLUE), ("Азія\n(Філіппіни)", 3, BLUE), ("Європа\n(Україна)", 1, BLUE), ("Інші країни", 3, SOFT)],
      "найбільше\nсеред регіонів", "Латинська Америка: Мексика 9; Колумбія, Гватемала, Перу — по 2;\nКоста-Рика, Еквадор, Гаїті — по 1. Близький Схід: Палестина 4,\nЛіван 3, Ємен 3. Інші: зокрема ДР Конго",
      "Джерело: «Репортери без кордонів» (RSF),\nрічний звіт 2026", "Інфографіка: ProMedia")
chart("latam-zhurnalisty-2026-rehiony-en.png", "Where journalists were\nkilled: regions", "Journalists killed for their work,\n1 Dec 2025 – 1 Dec 2026",
      "51%", "of journalists killed died\nin Latin America (18 of 35)",
      [("Latin America", 18, ORANGE), ("Middle East", 10, BLUE), ("Asia\n(Philippines)", 3, BLUE), ("Europe\n(Ukraine)", 1, BLUE), ("Other countries", 3, SOFT)],
      "most of\nany region", "Latin America: Mexico 9; Colombia, Guatemala, Peru — 2 each;\nCosta Rica, Ecuador, Haiti — 1 each. Middle East: Palestine 4,\nLebanon 3, Yemen 3. Other: incl. DR Congo",
      "Source: Reporters Without Borders (RSF),\n2026 Round-up", "Infographic: ProMedia")
print("ok")
