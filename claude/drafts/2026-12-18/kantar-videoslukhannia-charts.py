"""Діаграми для статті «Балакучі голови» за даними Kantar Ukraine (квітень 2026), 1080x1350."""
import sys, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
for _f in ("/home/claude/charts/MontserratS-Regular.ttf","/home/claude/charts/MontserratS-Bold.ttf"): fm.fontManager.addfont(_f)
plt.rcParams["font.family"] = "MontserratS"
BLUE, ORANGE, GREY, INK, MUTED = "#2b7de9", "#f07534", "#c9d3df", "#1b1b1b", "#6b6b6b"
OUT = sys.argv[1]
T = {
 "uk": dict(
  t1="Що українці слухають,\nувімкнувши відео", s1="Частка тих, хто слухає відео\nфоном, %, квітень 2026",
  l1=["Новини й аналітика", "Серіали й фільми", "Інтерв'ю й розмовні шоу"],
  t2="Коли відео слухають,\nа не дивляться", s2="Частка тих, хто слухає відео\nфоном, квітень 2026",
  l2=["Під час прибирання, готування\nй інших хатніх справ", "Перед сном", "Під час роботи чи навчання"],
  v2=["58%", "25%", "кожен п'ятий"],
  src="Дані: Kantar Ukraine, онлайн-опитування, 1000 респондентів\nвіком 18–55 років. Інфографіка: ProMedia"),
 "en": dict(
  t1="What Ukrainians listen to\nwhen they play a video", s1="Share of those who listen to video\nin the background, %, April 2026",
  l1=["News and analysis", "Series and films", "Interviews and talk shows"],
  t2="When video is listened to,\nnot watched", s2="Share of those who listen to video\nin the background, April 2026",
  l2=["While cleaning, cooking\nand doing other chores", "Before going to sleep", "While working or studying"],
  v2=["58%", "25%", "one in five"],
  src="Data: Kantar Ukraine, online survey, 1,000 respondents\naged 18–55. Graphic: ProMedia"),
}
def frame(t, title, sub):
    fig = plt.figure(figsize=(10.8, 13.5), dpi=100); fig.patch.set_facecolor("white")
    fig.text(0.07, 0.95, title, fontsize=46, fontweight="bold", color=INK, va="top", linespacing=1.15)
    fig.text(0.07, 0.80, sub, fontsize=26, color=MUTED, va="top", linespacing=1.3)
    fig.text(0.07, 0.035, t["src"], fontsize=19, color=MUTED, va="bottom", linespacing=1.4)
    return fig
def bars(lang, key, vals, labels, texts, colors, name):
    t = T[lang]; fig = frame(t, t["t"+key], t["s"+key])
    ax = fig.add_axes([0.07, 0.17, 0.86, 0.50]); n = len(vals)
    for i, (v, lab, tx, c) in enumerate(zip(vals, labels, texts, colors)):
        y = n - 1 - i
        ax.barh(y, v, height=0.30, color=c)
        ax.text(0, y + 0.21, lab, fontsize=28, color=INK, va="bottom", linespacing=1.2)
        ax.text(v + 1.5, y, tx, fontsize=38, fontweight="bold", color=c if c != GREY else INK, va="center")
    ax.set_xlim(0, 100); ax.set_ylim(-0.5, n - 0.05); ax.axis("off")
    fig.savefig(f"{OUT}/{name}-{lang}.png", facecolor="white"); plt.close(fig)
for lang, t in T.items():
    bars(lang, "1", [36, 32, 30], t["l1"], ["36%", "32%", "30%"], [BLUE, GREY, ORANGE], "kantar-videoslukhannia-zhanry")
    bars(lang, "2", [58, 25, 20], t["l2"], t["v2"], [BLUE, ORANGE, GREY], "kantar-videoslukhannia-koly")
print("ok")
