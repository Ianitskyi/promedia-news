"""Українська версія графіка «Скільки людей грали у «Вероніку Феншуй»» (7–13.12.2026), 1200x675.
Дані: Google Analytics, tarot.promedia.report (ті самі, що в англійському графіку veronika-fenshui-tyzhden-dni.jpg).
Шрифт: Montserrat (статичні ваги з варіативного файлу, /home/claude/fonts/MontS-*.ttf).
"""
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib import font_manager as fm
from matplotlib.font_manager import FontProperties as FP

FD = "/home/claude/fonts/"
R, M, B, XB = (FP(fname=FD + f"MontS-{w}.ttf") for w in ("Regular", "Medium", "Bold", "ExtraBold"))

NAVY, FILL, ORANGE, MUTED, AXIS = "#12104f", "#ebeaf3", "#f5a63a", "#7b7f8e", "#e3e3ea"
OUT = "/home/claude/promedia-news/public/img/news/veronika-fenshui-tyzhden-dni-uk.jpg"

days = ["7 грудня", "8 грудня", "9 грудня", "10 грудня", "11 грудня", "12 грудня", "13 грудня"]
vals = [15, 26, 85, 35, 9, 3, 3]

fig = plt.figure(figsize=(12, 6.75), dpi=100)
fig.patch.set_facecolor("white")
fig.text(0.06, 0.95, "Скільки людей грали у «Вероніку Феншуй»", fontproperties=XB, fontsize=27, color=NAVY, va="top")
fig.text(0.06, 0.875, "Людей за день, 7–13 грудня 2026 року", fontproperties=R, fontsize=15.5, color=MUTED, va="top")
fig.text(0.06, 0.03, "Дані: Google Analytics, tarot.promedia.report  ·  ProMedia", fontproperties=R, fontsize=12.5, color=MUTED, va="bottom")

ax = fig.add_axes([0.06, 0.135, 0.915, 0.62])
x = list(range(len(vals)))
ax.fill_between(x, vals, 0, color=FILL, zorder=1)
ax.plot(x, vals, color=NAVY, lw=3.2, zorder=2, solid_joinstyle="round")
for i, v in enumerate(vals):
    c = ORANGE if v == max(vals) else NAVY
    ax.scatter(i, v, s=110 if c == ORANGE else 75, color=c, edgecolors="white", linewidths=1.8, zorder=3)
    ax.text(i, v + 5.5, str(v), fontproperties=B, fontsize=17, color=NAVY, ha="center", va="bottom")
peak = vals.index(max(vals))
ax.text(peak + 0.22, max(vals) + 1.5, "← вийшла новина про гру", fontproperties=M, fontsize=14, color=NAVY, va="center")
ax.axhline(0, color=AXIS, lw=1.2, zorder=0)
ax.set_xlim(-0.35, len(vals) - 0.65)
ax.set_ylim(0, 100)
ax.set_xticks(x)
ax.set_xticklabels(days, fontproperties=M, fontsize=14, color=NAVY)
ax.tick_params(axis="x", length=0, pad=10)
ax.set_yticks([])
for s in ax.spines.values():
    s.set_visible(False)

fig.savefig(OUT, facecolor="white", pil_kwargs={"quality": 92})
print(OUT)
