"""Інфографіка для статті WMF (Інтерньюз-Україна 2026), портретний формат під смартфон 1080x1350."""
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm

for _f in ("/home/claude/charts/MontserratS-Regular.ttf", "/home/claude/charts/MontserratS-Bold.ttf"):
    fm.fontManager.addfont(_f)
plt.rcParams["font.family"] = "MontserratS"

BLUE, ORANGE, GREY, INK, MUTED = "#2b7de9", "#f07534", "#c9d3df", "#1b1b1b", "#6b6b6b"
OUT = "/home/claude/promedia-news/public/img/news/"

T = {
 "uk": dict(
  c1_title="Звідки українці\nдізнаються новини",
  c1_sub="Частка опитаних, %, 2026",
  c1_labels=["Соцмережі", "Телебачення", "Новинні сайти", "Штучний інтелект", "Радіо", "Друковані видання"],
  c1_note="ШІ як джерело новин уже наздогнав\nтелебачення і новинні сайти",
  c2_title="Упевнені, що розпізнають\nфейки. Насправді — ні",
  c2_sub="Частка опитаних, %, 2026",
  c2_labels=["Знають, що в інтернеті\nє фейки", "Упевнені, що вміють\nїх розпізнати*", "Правильно оцінили\nвсі три тестові новини"],
  c2_note="* серед тих, хто знає про фейки",
  src="Джерело: «Інтерньюз-Україна», InMind, 2520 опитаних\nу містах понад 50 тис. Інфографіка: ProMedia"),
 "en": dict(
  c1_title="Where Ukrainians\nget their news",
  c1_sub="Share of respondents, %, 2026",
  c1_labels=["Social media", "Television", "News websites", "Artificial intelligence", "Radio", "Print media"],
  c1_note="AI has caught up with television\nand news websites as a news source",
  c2_title="Sure they can spot fakes.\nIn practice, they can't",
  c2_sub="Share of respondents, %, 2026",
  c2_labels=["Know there are fakes\nonline", "Confident they can\nspot them*", "Correctly assessed all\nthree test news items"],
  c2_note="* among those who know about fakes",
  src="Source: Internews-Ukraine, InMind, 2,520 respondents\nin cities of 50,000+. Graphic: ProMedia"),
}

def frame(t, title, sub):
    fig = plt.figure(figsize=(10.8, 13.5), dpi=100)
    fig.patch.set_facecolor("white")
    fig.text(0.07, 0.95, title, fontsize=46, fontweight="bold", color=INK, va="top", linespacing=1.15)
    fig.text(0.07, 0.80, sub, fontsize=26, color=MUTED, va="top")
    fig.text(0.07, 0.035, t["src"], fontsize=19, color=MUTED, va="bottom", linespacing=1.4)
    return fig

def chart1(lang):
    t = T[lang]
    vals = [87, 22, 22, 22, 9, 3]
    colors = [BLUE, GREY, GREY, ORANGE, GREY, GREY]
    fig = frame(t, t["c1_title"], t["c1_sub"])
    ax = fig.add_axes([0.07, 0.25, 0.86, 0.52])
    n = len(vals)
    for i, (v, lab, c) in enumerate(zip(vals, t["c1_labels"], colors)):
        y = n - 1 - i
        ax.barh(y, v, height=0.32, color=c)
        ax.text(0, y + 0.22, lab, fontsize=28, color=INK, va="bottom")
        ax.text(v + 1.5, y, f"{v}%", fontsize=32, fontweight="bold", color=c if c != GREY else INK, va="center")
    ax.set_xlim(0, 100); ax.set_ylim(-0.5, n - 0.1); ax.axis("off")
    fig.text(0.07, 0.205, t["c1_note"], fontsize=26, color=ORANGE, fontweight="bold", va="top", linespacing=1.3)
    fig.savefig(f"{OUT}wmf-interniuz-dzherela-novyn-{lang}.png", facecolor="white"); plt.close(fig)

def chart2(lang):
    t = T[lang]
    vals = [85, 74, 10]
    colors = [GREY, BLUE, ORANGE]
    fig = frame(t, t["c2_title"], t["c2_sub"])
    ax = fig.add_axes([0.07, 0.25, 0.86, 0.50])
    n = len(vals)
    for i, (v, lab, c) in enumerate(zip(vals, t["c2_labels"], colors)):
        y = n - 1 - i
        ax.barh(y, v, height=0.30, color=c)
        ax.text(0, y + 0.21, lab, fontsize=28, color=INK, va="bottom", linespacing=1.2)
        ax.text(v + 1.5, y, f"{v}%", fontsize=40, fontweight="bold", color=c if c != GREY else INK, va="center")
    ax.set_xlim(0, 100); ax.set_ylim(-0.5, n - 0.05); ax.axis("off")
    fig.text(0.07, 0.20, t["c2_note"], fontsize=22, color=MUTED, va="top")
    fig.savefig(f"{OUT}wmf-interniuz-feiky-{lang}.png", facecolor="white"); plt.close(fig)

for lang in T:
    chart1(lang); chart2(lang)
print("ok")
