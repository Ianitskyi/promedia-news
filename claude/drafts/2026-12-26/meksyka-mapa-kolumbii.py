"""Карта Колумбії до статті про Мексику (1080x1350), UK/EN. Usage: script OUT_DIR COL_GEOJSON WORLD_GEOJSON"""
import sys, json, matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.font_manager import FontProperties
from matplotlib.patches import Polygon, Rectangle, FancyBboxPatch
import matplotlib.patheffects as pe
OUT, CJ, WJ = sys.argv[1:4]
F = "/home/claude/fonts/Montserrat-"
REG, SEMI, BOLD = (FontProperties(fname=F + n + ".ttf") for n in ("Regular", "SemiBold", "ExtraBold"))
BLUE, ORANGE, GREY, INK, DIM, CARD = "#257de0", "#f47230", "#7d868f", "#1d2733", "#3f4a55", "#f2f6fc"
W, H = 10.8, 18.0
def fy(px): return 1 - px / 1800
def fh(px): return px / 1800
col = json.load(open(CJ)); world = json.load(open(WJ))
HL = {"ANTIOQUIA", "NORTE DE SANTANDER"}
halo = [pe.withStroke(linewidth=4, foreground="white")]
T = {"uk": dict(title="Колумбія: де вбили\nжурналістів у 2026 році", big="171", bigt="журналіст убитий у Колумбії\nз 1977 року (за даними FLIP)",
        dep={"ANTIOQUIA": ("АНТІОКІЯ", -75.2, 5.95), "NORTE DE SANTANDER": ("НОРТЕ-ДЕ-\nСАНТАНДЕР", -73.4, 9.55)},
        pts=[("Брісеньйо", "Матео Перес Руеда,\nтравень 2026", 7.11, -75.55, -84.6, 6.9, "left"),
             ("Кукута", "Крістіан Еррера,\n6 червня 2026", 7.89, -72.50, -71.4, 6.2, "left"),
             ("Богота", "", 4.71, -74.07, -76.6, 3.4, "right")],
        cn={"Venezuela": ("ВЕНЕСУЕЛА", -66.0, 7.2), "Ecuador": ("ЕКВАДОР", -78.3, -1.6), "Peru": ("ПЕРУ", -75.0, -3.4), "Brazil": ("БРАЗИЛІЯ", -65.5, -2.0)},
        src="Джерела: «Репортери без кордонів» (RSF),\nCPJ, Фонд за свободу преси (FLIP)", cr="Інфографіка:\nProMedia", leg="департаменти, де вбили журналістів", wt="Латинська Америка на карті світу", ws="Країни регіону, де за рік убили журналістів (RSF)", wl=[("Мексика — 9", 23.6, -102.5, -114, 40, "right"), ("Гватемала — 2", 15.5, -90.3, -114, 24, "right"), ("Коста-Рика — 1", 9.9, -84.1, -114, 10, "right"), ("Колумбія — 2", 4.0, -73.5, -114, -4, "right"), ("Еквадор — 1", -1.5, -78.3, -114, -18, "right"), ("Перу — 2", -9.5, -75.0, -114, -32, "right"), ("Гаїті — 1", 19.0, -72.4, -40, 33, "left")]),
     "en": dict(title="Colombia: where journalists\nwere killed in 2026", big="171", bigt="journalists killed in Colombia\nsince 1977 (FLIP data)",
        dep={"ANTIOQUIA": ("ANTIOQUIA", -75.2, 5.95), "NORTE DE SANTANDER": ("NORTE DE\nSANTANDER", -73.4, 9.55)},
        pts=[("Briceño", "Mateo Pérez Rueda,\nMay 2026", 7.11, -75.55, -84.6, 6.9, "left"),
             ("Cúcuta", "Cristian Herrera,\n6 June 2026", 7.89, -72.50, -71.4, 6.2, "left"),
             ("Bogotá", "", 4.71, -74.07, -76.6, 3.4, "right")],
        cn={"Venezuela": ("VENEZUELA", -66.0, 7.2), "Ecuador": ("ECUADOR", -78.3, -1.6), "Peru": ("PERU", -75.0, -3.4), "Brazil": ("BRAZIL", -65.5, -2.0)},
        src="Sources: Reporters Without Borders (RSF),\nCPJ, Foundation for Press Freedom (FLIP)", cr="Infographic:\nProMedia", leg="departments where journalists were killed", wt="Latin America on the world map", ws="Countries in the region where journalists were killed this year (RSF)", wl=[("Mexico — 9", 23.6, -102.5, -114, 40, "right"), ("Guatemala — 2", 15.5, -90.3, -114, 24, "right"), ("Costa Rica — 1", 9.9, -84.1, -114, 10, "right"), ("Colombia — 2", 4.0, -73.5, -114, -4, "right"), ("Ecuador — 1", -1.5, -78.3, -114, -18, "right"), ("Peru — 2", -9.5, -75.0, -114, -32, "right"), ("Haiti — 1", 19.0, -72.4, -40, 33, "left")])}
def polys(g):
    ps = g["coordinates"] if g["type"] == "MultiPolygon" else [g["coordinates"]]
    for p in ps: yield p[0]
for lg, t in T.items():
    fig = plt.figure(figsize=(W, H), dpi=100); fig.patch.set_facecolor("white")
    fig.patches.append(Rectangle((0, fy(20)), 1, fh(20), transform=fig.transFigure, color=BLUE))
    fig.text(0.06, fy(52), t["title"], fontproperties=BOLD, fontsize=40, color=INK, va="top", linespacing=1.12)
    fig.patches.append(FancyBboxPatch((0.06, fy(400)), 0.88, fh(150), boxstyle="round,pad=0,rounding_size=0.018", transform=fig.transFigure, facecolor=CARD, edgecolor="none"))
    fig.text(0.1, fy(325), t["big"], fontproperties=BOLD, fontsize=58, color=ORANGE, va="center")
    fig.text(0.33, fy(325), t["bigt"], fontproperties=REG, fontsize=21, color=INK, va="center", linespacing=1.3)
    ax = fig.add_axes([0.0, fy(1150), 1.0, fh(730)]); ax.set_aspect(1.0, adjustable="datalim"); ax.axis("off")
    ax.set_facecolor("white")
    for f in world["features"]:
        n = f["properties"]["NAME"]
        if n == "Colombia": continue
        for p in polys(f["geometry"]): ax.add_patch(Polygon(p, closed=True, facecolor="#fafbfc", edgecolor="#e3e7ec", lw=1))
    for f in col["features"]:
        n = f["properties"]["NOMBRE_DPT"]
        for p in polys(f["geometry"]): ax.add_patch(Polygon(p, closed=True, facecolor="#fbd3b9" if n in HL else "#d6dee8", edgecolor="white", lw=1))
    ax.set_xlim(-80.2, -66.2); ax.set_ylim(-4.4, 12.6)
    for k, (lab, x, y) in t["cn"].items():
        ax.text(x, y, lab, fontproperties=SEMI, fontsize=15, color="#9aa4ae", ha="center", va="center")
    for k, (lab, x, y) in t["dep"].items():
        ax.text(x, y, lab, fontproperties=BOLD, fontsize=15, color="#b8501c", ha="center", va="center", path_effects=halo, linespacing=1.0)
    for nm, note, la, lo, tx, ty, ha in t["pts"]:
        ax.plot(lo, la, marker="o" if note else "*", ms=13 if note else 19, color=INK, mec="white", mew=1.8, zorder=5)
        ax.plot([lo, tx], [la, ty], color=INK, lw=1, zorder=4)
        ax.text(tx, ty, nm, fontproperties=BOLD, fontsize=21, color=INK, ha=ha, va="bottom", path_effects=halo, zorder=6)
        if note: ax.text(tx, ty - 0.1, note, fontproperties=REG, fontsize=17, color=DIM, ha=ha, va="top", path_effects=halo, zorder=6, linespacing=1.2)
    fig.patches.append(Rectangle((0.06, fy(1205)), 0.055, fh(46), transform=fig.transFigure, color="#fbd3b9"))
    fig.text(0.135, fy(1182), t["leg"], fontproperties=REG, fontsize=20, color=INK, va="center")
    fig.text(0.06, fy(1778), t["src"], fontproperties=REG, fontsize=17, color=GREY, va="bottom", linespacing=1.35)
    fig.text(0.94, fy(1778), t["cr"], fontproperties=SEMI, fontsize=17, color=BLUE, ha="right", va="bottom")
    fig.add_artist(plt.Line2D([0.06, 0.94], [fy(1245), fy(1245)], transform=fig.transFigure, color="#dfe5ec", lw=2))
    fig.text(0.06, fy(1262), t["wt"], fontproperties=BOLD, fontsize=28, color=INK, va="top")
    fig.text(0.06, fy(1305), t["ws"], fontproperties=REG, fontsize=18, color=DIM, va="top")
    wx = fig.add_axes([0.02, fy(1705), 0.96, fh(355)]); wx.set_aspect(1.0); wx.axis("off")
    LATAM = {"Argentina","Belize","Bolivia","Brazil","Chile","Colombia","Costa Rica","Cuba","Dominican Rep.","Ecuador","El Salvador","Guatemala","Guyana","Haiti","Honduras","Mexico","Nicaragua","Panama","Paraguay","Peru","Puerto Rico","Suriname","Uruguay","Venezuela"}
    KILLED = {"Mexico": ORANGE, "Colombia": ORANGE, "Guatemala": "#f7a46f", "Peru": "#f7a46f", "Costa Rica": "#f7a46f", "Ecuador": "#f7a46f", "Haiti": "#f7a46f"}
    for f in world["features"]:
        n = f["properties"]["NAME"]
        if n == "Antarctica": continue
        c = KILLED.get(n, "#fde6d6" if n in LATAM else "#e3e8ee")
        for p in polys(f["geometry"]): wx.add_patch(Polygon(p, closed=True, facecolor=c, edgecolor="white", lw=0.4))
    wx.set_xlim(-168, 180); wx.set_ylim(-56, 80)
    for lab, la, lo, tx, ty, ha in t["wl"]:
        wx.plot(lo, la, marker="o", ms=7, color=INK, mec="white", mew=1.2, zorder=5)
        wx.plot([lo, tx], [la, ty], color=INK, lw=0.9, zorder=4)
        wx.text(tx, ty, lab, fontproperties=BOLD, fontsize=16, color=INK, ha=ha, va="center", path_effects=halo, zorder=6)
    fig.savefig(f"{OUT}/latam-zhurnalisty-2026-mapa-kolumbii-{lg}-v3.png"); plt.close(fig)
print("ok")
