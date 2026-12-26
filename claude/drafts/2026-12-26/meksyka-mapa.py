"""Карта Мексики до статті про вбивства журналістів (1080x1350). Usage: script OUT_DIR GEOJSON"""
import sys, json, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties
from matplotlib.patches import Polygon, Rectangle
import matplotlib.patheffects as pe
OUT, GJ = sys.argv[1], sys.argv[2]
F = "/home/claude/fonts/Montserrat-"
REG, SEMI, BOLD = (FontProperties(fname=F + n + ".ttf") for n in ("Regular", "SemiBold", "ExtraBold"))
BLUE, ORANGE, GREY, INK = "#257de0", "#f47230", "#8a939c", "#1d2733"
W, H = 10.8, 13.5
geo = json.load(open(GJ))
TOP5 = {"Veracruz", "Oaxaca", "Guerrero", "Chihuahua", "Tamaulipas"}
OTHER = {"Sinaloa", "Nuevo León", "Puebla", "Michoacán"}
T = {
 "uk": dict(title="Де вбивають журналістів\nу Мексиці", sub="Місця, про які йдеться в статті",
   src="Джерела: «Репортери без кордонів» (RSF), CPJ", credit="Інфографіка: ProMedia",
   l1="5 штатів, де сталася половина вбивств\nжурналістів із 2006 року (RSF)", l2="інші штати, згадані в статті",
   states={"Veracruz":"Веракрус","Oaxaca":"Оахака","Guerrero":"Герреро","Chihuahua":"Чіуауа","Tamaulipas":"Тамауліпас",
           "Sinaloa":"Сіналоа","Nuevo León":"Нуево-Леон","Puebla":"Пуебла","Michoacán":"Мічоакан"},
   cities=[("Кульякан","Хав'єр Вальдес, 2017",24.80,-107.39,(-0.9,-1.6),"right"),
           ("Мехіко","столиця",19.43,-99.13,(-0.5,1.0),"right"),
           ("Халапа","Регіна Мартінес, 2012",19.54,-96.91,(2.6,-1.4),"left"),
           ("Поса-Ріка","Карлос Кастро, 2026",20.53,-97.46,(1.4,1.3),"left"),
           ("Сіуатанехо","Алекс Серна, 2026",17.64,-101.55,(-0.8,-1.6),"right")],
   cap="Чіуауа: тут 2017 року вбили\nМірославу Бріч", mich="2006: тут почалася\n«війна з наркотрафіком»"),
 "en": dict(title="Where journalists are\nkilled in Mexico", sub="Places mentioned in the article",
   src="Sources: Reporters Without Borders (RSF), CPJ", credit="Infographic: ProMedia",
   l1="5 states with half of all journalist\nkillings since 2006 (RSF)", l2="other states mentioned in the article",
   states={"Veracruz":"Veracruz","Oaxaca":"Oaxaca","Guerrero":"Guerrero","Chihuahua":"Chihuahua","Tamaulipas":"Tamaulipas",
           "Sinaloa":"Sinaloa","Nuevo León":"Nuevo León","Puebla":"Puebla","Michoacán":"Michoacán"},
   cities=[("Culiacán","Javier Valdez, 2017",24.80,-107.39,(-0.9,-1.6),"right"),
           ("Mexico City","capital",19.43,-99.13,(-0.5,1.0),"right"),
           ("Xalapa","Regina Martínez, 2012",19.54,-96.91,(2.6,-1.4),"left"),
           ("Poza Rica","Carlos Castro, 2026",20.53,-97.46,(1.4,1.3),"left"),
           ("Zihuatanejo","Alex Serna, 2026",17.64,-101.55,(-0.8,-1.6),"right")],
   cap="Chihuahua: Miroslava Breach\nwas killed here in 2017", mich="2006: the “war on drugs”\nbegan here"),
}
LABELPOS = {"Chihuahua":(-106.4,28.9),"Sinaloa":(-107.9,25.9),"Nuevo León":(-100.1,25.9),"Tamaulipas":(-98.6,24.6),
            "Veracruz":(-94.2,19.9),"Oaxaca":(-96.4,16.6),"Guerrero":(-100.0,17.25),"Puebla":(-98.3,18.2),"Michoacán":(-102.4,18.9)}
def rings(g):
    polys = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    for p in polys: yield p[0]
for lang, t in T.items():
    fig = plt.figure(figsize=(W, H), dpi=100); fig.patch.set_facecolor("white")
    fig.patches.append(Rectangle((0, 0.985), 1, 0.015, transform=fig.transFigure, color=BLUE))
    fig.text(0.07, 0.955, t["title"], fontproperties=BOLD, fontsize=34, color=INK, va="top", linespacing=1.15)
    fig.text(0.07, 0.835, t["sub"], fontproperties=REG, fontsize=19, color="#4a5560", va="top")
    fig.text(0.07, 0.025, t["src"], fontproperties=REG, fontsize=13, color=GREY, va="bottom")
    fig.text(0.93, 0.025, t["credit"], fontproperties=SEMI, fontsize=13, color=BLUE, ha="right", va="bottom")
    ax = fig.add_axes([0.0, 0.19, 1.0, 0.66]); ax.set_aspect(1.06); ax.axis("off")
    for f in geo["features"]:
        n = f["properties"]["name"]
        col = "#fbd3b9" if n in TOP5 else ("#cfe2f8" if n in OTHER else "#edf0f3")
        for r in rings(f["geometry"]):
            ax.add_patch(Polygon(r, closed=True, facecolor=col, edgecolor="white", lw=1.2))
    ax.set_xlim(-117.5, -86.3); ax.set_ylim(14.3, 33.0)
    halo = [pe.withStroke(linewidth=3.5, foreground="white")]
    for n, lab in t["states"].items():
        x, y = LABELPOS[n]
        ax.text(x, y, lab.upper(), fontproperties=BOLD if n in TOP5 else SEMI, fontsize=11.5,
                color="#b8501c" if n in TOP5 else "#1a5fae", ha="center", va="center", path_effects=halo)
    for name, note, la, lo, (dx, dy), ha in t["cities"]:
        star = name in ("Мехіко", "Mexico City")
        ax.plot(lo, la, marker="*" if star else "o", ms=13 if star else 9, color=INK, mec="white", mew=1.5, zorder=5)
        tx, ty = lo + dx, la + dy
        if abs(dx) + abs(dy) > 1: ax.plot([lo, tx], [la, ty + 0.25], color=INK, lw=0.8, zorder=4)
        ax.text(tx, ty + 0.25, name, fontproperties=BOLD, fontsize=14, color=INK, ha=ha, va="bottom", path_effects=halo, zorder=6)
        ax.text(tx, ty + 0.2, note, fontproperties=REG, fontsize=11.5, color="#4a5560", ha=ha, va="top", path_effects=halo, zorder=6)
    ax.text(-111.6, 31.0, t["cap"], fontproperties=REG, fontsize=11.5, color="#b8501c", ha="left", va="center", path_effects=halo, linespacing=1.25)
    ax.text(-107.2, 19.2, t["mich"], fontproperties=REG, fontsize=11.5, color="#1a5fae", ha="center", va="center", path_effects=halo, linespacing=1.25)
    for i, (c, txt) in enumerate([("#fbd3b9", t["l1"]), ("#cfe2f8", t["l2"])]):
        y = 0.15 - i * 0.065
        fig.patches.append(Rectangle((0.07, y - 0.018), 0.05, 0.036, transform=fig.transFigure, color=c))
        fig.text(0.14, y, txt, fontproperties=REG, fontsize=16, color=INK, va="center", linespacing=1.3)
    fig.savefig(f"{OUT}/latam-zhurnalisty-2026-mapa-meksyky-{lang}.png"); plt.close(fig)
print("ok")
