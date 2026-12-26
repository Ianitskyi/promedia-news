"""Карта Мексики + Мексика на карті світу з країнами, де вбили найбільше журналістів (1080x1800). UK/EN.
Usage: script OUT_DIR MEXICO_GEOJSON WORLD_GEOJSON"""
import sys, json, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties
from matplotlib.patches import Polygon, Rectangle
import matplotlib.patheffects as pe
OUT, GJ, WJ = sys.argv[1:4]
F = "/home/claude/fonts/Montserrat-"
REG, SEMI, BOLD = (FontProperties(fname=F + n + ".ttf") for n in ("Regular", "SemiBold", "ExtraBold"))
BLUE, ORANGE, GREY, INK, DIM = "#257de0", "#f47230", "#7d868f", "#1d2733", "#3f4a55"
PX_W, PX_H = 1080, 1800
W, H = PX_W / 100, PX_H / 100
def fy(px): return 1 - px / PX_H          # px from top → figure fraction
def fh(px): return px / PX_H
geo = json.load(open(GJ)); world = json.load(open(WJ))
TOP5 = {"Veracruz", "Oaxaca", "Guerrero", "Chihuahua", "Tamaulipas"}; OTHER = {"Sinaloa", "Nuevo León", "Puebla", "Michoacán"}
LP = {"Chihuahua":(-104.9,27.4),"Sinaloa":(-107.6,26.0),"Nuevo León":(-100.0,26.4),"Tamaulipas":(-98.3,24.4),"Veracruz":(-93.6,20.3),
      "Oaxaca":(-96.4,16.5),"Guerrero":(-100.0,17.3),"Puebla":(-97.7,18.3),"Michoacán":(-102.8,18.9)}
halo = [pe.withStroke(linewidth=4, foreground="white")]
T = {
"uk": dict(title="Де вбивають\nжурналістів у Мексиці", src="Джерела: «Репортери без кордонів» (RSF),\nКомітет захисту журналістів (CPJ)", cr="Інфографіка:\nProMedia",
  l1="штати, де сталася половина\nвбивств із 2006 року", l2="інші штати зі статті",
  wt="Мексика на карті світу", ws="Країни, де за рік убили найбільше журналістів (RSF)",
  st={"Veracruz":"Веракрус","Oaxaca":"Оахака","Guerrero":"Герреро","Chihuahua":"Чіуауа","Tamaulipas":"Тамауліпас","Sinaloa":"Сіналоа","Nuevo León":"Нуево-\nЛеон","Puebla":"Пуебла","Michoacán":"Мічоакан"},
  cities=[("Кульякан","Вальдес, 2017",24.80,-107.39,-108.2,22.4,"right"),("Чіуауа","Бріч, 2017",28.63,-106.07,-111.0,30.6,"left"),
          ("Мехіко","",19.43,-99.13,-100.3,21.0,"right"),("Халапа","Мартінес, 2012",19.54,-96.91,-94.9,18.2,"left"),
          ("Поса-Ріка","Кастро, 2026",20.53,-97.46,-96.1,22.5,"left"),("Сіуатанехо","Серна, 2026",17.64,-101.55,-102.4,15.4,"right")],
  wl=[("Мексика — 9", 23.6, -102.5, -128, 6, "left", ORANGE), ("Палестина — 4\nЛіван — 3", 32.6, 35.2, 4, 12, "right", BLUE),
      ("Ємен — 3", 15.6, 47.6, 58, 0, "left", BLUE), ("Філіппіни — 3", 12.5, 122.5, 142, -8, "center", BLUE),
      ("Україна — 1", 49.0, 32.0, 24, 66, "center", GREY)]),
"en": dict(title="Where journalists are\nkilled in Mexico", src="Sources: Reporters Without Borders (RSF),\nCommittee to Protect Journalists (CPJ)", cr="Infographic:\nProMedia",
  l1="states with half of all killings\nsince 2006", l2="other states in the article",
  wt="Mexico on the world map", ws="Countries where most journalists were killed this year (RSF)",
  st={"Veracruz":"Veracruz","Oaxaca":"Oaxaca","Guerrero":"Guerrero","Chihuahua":"Chihuahua","Tamaulipas":"Tamaulipas","Sinaloa":"Sinaloa","Nuevo León":"Nuevo\nLeón","Puebla":"Puebla","Michoacán":"Michoacán"},
  cities=[("Culiacán","Valdez, 2017",24.80,-107.39,-108.2,22.4,"right"),("Chihuahua","Breach, 2017",28.63,-106.07,-111.0,30.6,"left"),
          ("Mexico City","",19.43,-99.13,-100.3,21.0,"right"),("Xalapa","Martínez, 2012",19.54,-96.91,-94.9,18.2,"left"),
          ("Poza Rica","Castro, 2026",20.53,-97.46,-96.1,22.5,"left"),("Zihuatanejo","Serna, 2026",17.64,-101.55,-102.4,15.4,"right")],
  wl=[("Mexico — 9", 23.6, -102.5, -128, 6, "left", ORANGE), ("Palestine — 4\nLebanon — 3", 32.6, 35.2, 4, 12, "right", BLUE),
      ("Yemen — 3", 15.6, 47.6, 58, 0, "left", BLUE), ("Philippines — 3", 12.5, 122.5, 142, -8, "center", BLUE),
      ("Ukraine — 1", 49.0, 32.0, 24, 66, "center", GREY)]),
}
def polys(g):
    ps = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    for p in ps: yield p[0]
for lg, t in T.items():
    fig = plt.figure(figsize=(W, H), dpi=100); fig.patch.set_facecolor("white")
    fig.patches.append(Rectangle((0, fy(20)), 1, fh(20), transform=fig.transFigure, color=BLUE))
    fig.text(0.06, fy(52), t["title"], fontproperties=BOLD, fontsize=40, color=INK, va="top", linespacing=1.12)
    # Mexico
    ax = fig.add_axes([0.0, fy(1010), 1.0, fh(800)]); ax.set_aspect(1.06); ax.axis("off")
    for f in geo["features"]:
        n = f["properties"]["name"]; col = "#fbd3b9" if n in TOP5 else ("#cfe2f8" if n in OTHER else "#edf0f3")
        for p in polys(f["geometry"]): ax.add_patch(Polygon(p, closed=True, facecolor=col, edgecolor="white", lw=1.2))
    ax.set_xlim(-117.3, -86.5); ax.set_ylim(14.2, 32.9)
    for n, lab in t["st"].items():
        x, y = LP[n]
        ax.text(x, y, lab.upper(), fontproperties=BOLD, fontsize=15, color="#b8501c" if n in TOP5 else "#1a5fae", ha="center", va="center", path_effects=halo, linespacing=1.0)
    for nm, note, la, lo, tx, ty, ha in t["cities"]:
        ax.plot(lo, la, marker="o" if note else "*", ms=12 if note else 18, color=INK, mec="white", mew=1.8, zorder=5)
        ax.plot([lo, tx], [la, ty], color=INK, lw=1, zorder=4)
        ax.text(tx, ty, nm, fontproperties=BOLD, fontsize=20, color=INK, ha=ha, va="bottom", path_effects=halo, zorder=6)
        if note: ax.text(tx, ty - 0.05, note, fontproperties=REG, fontsize=17, color=DIM, ha=ha, va="top", path_effects=halo, zorder=6)
    for i, (c, txt) in enumerate([("#fbd3b9", t["l1"]), ("#cfe2f8", t["l2"])]):
        y = fy(1050 + i * 85)
        fig.patches.append(Rectangle((0.06, y - fh(27)), 0.055, fh(54), transform=fig.transFigure, color=c))
        fig.text(0.135, y, txt, fontproperties=REG, fontsize=20, color=INK, va="center", linespacing=1.25)
    # World
    fig.add_artist(plt.Line2D([0.06, 0.94], [fy(1185), fy(1185)], transform=fig.transFigure, color="#dfe5ec", lw=2))
    fig.text(0.06, fy(1210), t["wt"], fontproperties=BOLD, fontsize=28, color=INK, va="top")
    fig.text(0.06, fy(1258), t["ws"], fontproperties=REG, fontsize=19, color=DIM, va="top")
    wx = fig.add_axes([0.02, fy(1700), 0.96, fh(400)]); wx.set_aspect(1.0); wx.axis("off")
    for f in world["features"]:
        n = f["properties"]["NAME"]
        if n == "Antarctica": continue
        col = ORANGE if n == "Mexico" else "#dde3ea"
        for p in polys(f["geometry"]): wx.add_patch(Polygon(p, closed=True, facecolor=col, edgecolor="white", lw=0.4))
    wx.set_xlim(-168, 180); wx.set_ylim(-56, 80)
    for lab, la, lo, tx, ty, ha, col in t["wl"]:
        wx.plot(lo, la, marker="o", ms=11, color=col, mec="white", mew=1.8, zorder=5)
        wx.plot([lo, tx], [la, ty], color=col, lw=1.2, zorder=4)
        va = "bottom" if ty > la else "top"
        wx.text(tx, ty, lab, fontproperties=BOLD, fontsize=18, color=col if col != GREY else DIM, ha=ha, va=va, path_effects=halo, zorder=6, linespacing=1.1)
    fig.text(0.06, fy(1778), t["src"], fontproperties=REG, fontsize=17, color=GREY, va="bottom", linespacing=1.35)
    fig.text(0.94, fy(1778), t["cr"], fontproperties=SEMI, fontsize=17, color=BLUE, ha="right", va="bottom")
    fig.savefig(f"{OUT}/latam-zhurnalisty-2026-mapa-meksyky-{lg}-v2.png"); plt.close(fig)
print("ok")
