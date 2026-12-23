"""Українські версії інфографік до статті «Новинні пустелі» (1080x1350), той самий стиль, що й англійські
(claude/drafts/2026-12-12/novynni-pusteli-charts.py у проєкті). Мапа 4 — вирізана з англійської версії
(кольори вже адаптовані), змінено лише підписи. Використання: script REPO_DIR"""
import sys
import numpy as np
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties
from matplotlib.patches import FancyBboxPatch, Rectangle
from PIL import Image

REPO = sys.argv[1]
IMG = REPO + "/public/img/news/"
F = "/home/claude/fonts/Montserrat-"
REG, SEMI, BOLD = (FontProperties(fname=F + n + ".ttf") for n in ("Regular", "SemiBold", "ExtraBold"))
BLUE, ORANGE, LIGHT, GREY, INK, CARD = "#257de0", "#f47230", "#f9c6a3", "#8a939c", "#1d2733", "#f2f6fc"
W, H = 10.8, 13.5


def frame(title, subtitle, source):
    fig = plt.figure(figsize=(W, H), dpi=100)
    fig.patch.set_facecolor("white")
    fig.patches.append(Rectangle((0, 0.985), 1, 0.015, transform=fig.transFigure, color=BLUE))
    fig.text(0.07, 0.955, title, fontproperties=BOLD, fontsize=34, color=INK, va="top", linespacing=1.15)
    fig.text(0.07, 0.835, subtitle, fontproperties=REG, fontsize=19, color="#4a5560", va="top", linespacing=1.35)
    fig.text(0.07, 0.025, source, fontproperties=REG, fontsize=13, color=GREY, va="bottom", linespacing=1.4)
    fig.text(0.93, 0.025, "Інфографіка: ProMedia", fontproperties=SEMI, fontsize=13, color=BLUE, ha="right", va="bottom")
    return fig


def card(fig, x, y, w, h):
    fig.patches.append(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0,rounding_size=0.018",
                                      transform=fig.transFigure, facecolor=CARD, edgecolor="none"))


def legend(fig, items, x, y, step=0.035, size=17):
    for i, (lab, c) in enumerate(items):
        yy = y - i * step
        fig.patches.append(Rectangle((x, yy - 0.009), 0.028, 0.022, transform=fig.transFigure, color=c))
        fig.text(x + 0.042, yy + 0.002, lab, fontproperties=REG, fontsize=size, color=INK, va="center")


# Мапу вирізаємо з англійської версії до того, як щось перезаписуємо
en_map = np.asarray(Image.open(IMG + "novynni-pusteli-4-mapa-ukrainy.png").convert("RGB"))
map_crop = en_map[int((1 - 0.78) * 1350) + 40:int((1 - 0.28) * 1350), int(0.02 * 1080):int(0.98 * 1080)]

# 1. США
fig = frame("Новинні пустелі\nв Америці ширшають", "Округи США без власного джерела\nмісцевих новин",
            "Джерело: Школа журналістики Medill,\nзвіти State of Local News")
ax = fig.add_axes([0.07, 0.13, 0.86, 0.6])
years, vals = ["2005", "2023", "2024", "2025", "2026"], [150, 204, 206, 213, 238]
bars = ax.bar(years, vals, color=[GREY, BLUE, BLUE, BLUE, ORANGE], width=0.66)
for b, v, y in zip(bars, vals, years):
    ax.text(b.get_x() + b.get_width() / 2, v + 5, ("≈" if y == "2005" else "") + str(v), ha="center",
            fontproperties=BOLD, fontsize=27, color=INK)
ax.text(4, 238 + 34, "+26 за рік:\nрекордний\nприріст", ha="center", fontproperties=SEMI, fontsize=17, color=ORANGE,
        linespacing=1.2)
ax.set_ylim(0, 320); ax.set_yticks([])
for s in ax.spines.values():
    s.set_visible(False)
ax.tick_params(axis="x", length=0, pad=10)
for t in ax.get_xticklabels():
    t.set_fontproperties(SEMI); t.set_fontsize(20); t.set_color(INK)
fig.savefig(IMG + "novynni-pusteli-1-ssha-uk.png"); plt.close(fig)

# 2. Коли закривається газета
fig = frame("Коли закривається\nмісцева газета", "Що з'ясували американські дослідники\nпісля закриття газет",
            "Джерела: Gao, Lee & Murphy (2020); Heese,\nPérez-Cavazos & Peter (2022); Rubado & Jennings (2019)")
cards = [("+$650 тис.", BLUE, "за кожен випуск облігацій", "Місцева влада позичає дорожче\n(+5–11 базисних пунктів)"),
         ("+15%", ORANGE, "штрафів регуляторів", "Підприємства публічних компаній\nчастіше порушують закон"),
         ("Менше", ORANGE, "кандидатів у мери", "Вибори менш конкурентні там, де\nредакції скоротилися найбільше")]
for i, (big, col, unit, txt) in enumerate(cards):
    y = 0.565 - i * 0.215
    card(fig, 0.07, y, 0.86, 0.19)
    fig.text(0.11, y + 0.165, big, fontproperties=BOLD, fontsize=46, color=col, va="top")
    fig.text(0.11, y + 0.095, unit, fontproperties=SEMI, fontsize=20, color=INK, va="top")
    fig.text(0.11, y + 0.06, txt, fontproperties=REG, fontsize=16, color=INK, va="top", linespacing=1.35)
fig.savefig(IMG + "novynni-pusteli-2-naslidky-uk.png"); plt.close(fig)

# 3. Світ
fig = frame("Новинні пустелі\nу світі", "Кожна країна рахує по-своєму:\nце масштаб, а не рейтинг",
            "Джерела: Medill (2026); PINF (2025); CMPF (2024);\nAtlas da Notícia (2025); PIJI; MDF (2025)")
items = [("США", "238", "округів без\nмісцевих новин"), ("Велика Британія", "4,4 млн", "людей живуть\nу новинних пустелях"),
         ("Іспанія", "77,5%", "муніципалітетів без\nмісцевих медіа"), ("Бразилія", "2504", "муніципалітети без\nмісцевих медіа"),
         ("Австралія", "29", "районів без\nмісцевих новин"), ("Україна", "39%", "районів — новинні\nпустелі")]
for i, (c, big, txt) in enumerate(items):
    col, row = i % 2, i // 2
    x, y = 0.07 + col * 0.44, 0.555 - row * 0.215
    card(fig, x, y, 0.42, 0.195)
    fig.text(x + 0.035, y + 0.17, c, fontproperties=SEMI, fontsize=17, color=INK, va="top")
    fig.text(x + 0.035, y + 0.13, big, fontproperties=BOLD, fontsize=40, color=ORANGE if c == "Україна" else BLUE, va="top")
    fig.text(x + 0.035, y + 0.06, txt, fontproperties=REG, fontsize=15.5, color=INK, va="top", linespacing=1.3)
fig.savefig(IMG + "novynni-pusteli-3-svit-uk.png"); plt.close(fig)

# 4. Мапа України
fig = frame("Новинні пустелі\nв Україні", "Інформаційне здоров'я районів\nза кількістю незалежних місцевих медіа",
            "Мапа: Фонд розвитку медіа (дані 2023–2024,\nопубліковано 2025); кольори адаптувала ProMedia")
ax = fig.add_axes([0.04, 0.265, 0.92, 0.46])
ax.imshow(map_crop); ax.axis("off")
legend(fig, [("Здорові: 2+ незалежні медіа", BLUE), ("Частково здорові", LIGHT),
             ("Нездорові: новинна пустеля", ORANGE), ("Лінія фронту станом на 12.12.2024", INK)], 0.07, 0.235, step=0.04, size=18)
fig.savefig(IMG + "novynni-pusteli-4-mapa-ukrainy-uk.png"); plt.close(fig)

# 5. Україна за статусом
fig = frame("Окупація створює\nновинні пустелі", "Частка районів України\nза інформаційним здоров'ям",
            "Джерело: Фонд розвитку медіа,\n«Новинні пустелі в Україні» (2025)")
legend(fig, [("Здорові: 2+ незалежні медіа", BLUE), ("Частково здорові", LIGHT), ("Нездорові: новинна пустеля", ORANGE)],
       0.07, 0.75, step=0.038, size=17)
rows = [("Уся Україна", 23, 38, 39), ("Підконтрольні території", 28, 37, 35), ("Звільнені", 35, 50, 15),
        ("Окуповані", 6, 33, 61)]
for k, (name, h, p, u) in enumerate(rows):
    y = 0.5 - k * 0.12
    fig.text(0.07, y + 0.085, name, fontproperties=BOLD if k == 0 else SEMI, fontsize=20, color=INK, va="center")
    ax = fig.add_axes([0.07, y, 0.86, 0.06]); ax.axis("off"); ax.set_xlim(0, 100); ax.set_ylim(0, 1)
    left = 0
    for v, c, tc in ((h, BLUE, "white"), (p, LIGHT, INK), (u, ORANGE, "white")):
        ax.barh(0.5, v, left=left, height=1, color=c)
        if v >= 6:
            ax.text(left + v / 2, 0.5, f"{v}%", ha="center", va="center", fontproperties=BOLD, fontsize=19, color=tc)
        left += v
fig.savefig(IMG + "novynni-pusteli-5-ukraina-status-uk.png"); plt.close(fig)
print("done")
