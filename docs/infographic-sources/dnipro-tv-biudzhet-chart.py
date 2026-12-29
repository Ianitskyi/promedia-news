# Графік: гроші міста на телеканал «Дніпро TV», 2024–2027. Дані й джерела — dnipro-tv-biudzhet.md
from PIL import Image, ImageDraw, ImageFont
F="/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf"
def font(s,w):
    f=ImageFont.truetype(F,s); f.set_variation_by_axes([w]); return f
UK=dict(out="uk",t=["Скільки місто дає","на телеканал «Дніпро TV»"],s="Мільйони гривень на рік",
 v=[("2024",65,"65"),("2025",75,"75"),("2026",79,"79"),("2027",80.8,"80,8")],n="план",
 src=["2024 — АПР, 2025–2026 — Рух ЧЕСНО,","2027 — проєкт бюджету, за Суспільним Дніпро.","Графік: ProMedia"])
EN=dict(out="en",t=["How much the city of Dnipro,","Ukraine, gives Dnipro TV"],s="Million US dollars a year (UAH in brackets)",
 v=[("2024",65,"1.4 (65)"),("2025",75,"1.7 (75)"),("2026",79,"1.8 (79)"),("2027",80.8,"1.8 (80.8)")],n="plan",
 src=["Sources: APR (2024), Chesno (2025–2026),","Suspilne Dnipro (2027 draft budget).","Rate: 29 December 2026. Chart: ProMedia"])
for L in (UK,EN):
    im=Image.new("RGB",(1200,1000),"white"); d=ImageDraw.Draw(im)
    for i,t in enumerate(L["t"]): d.text((60,45+i*66),t,font=font(54,800),fill="#0d0c5c")
    d.text((60,192),L["s"],font=font(34,500),fill="#66667d")
    for i,(y,v,lab) in enumerate(L["v"]):
        Y=270+i*138; plan=y=="2027"
        d.text((60,Y+20),y,font=font(44,700),fill="#15142f")
        if plan: d.text((62,Y+72),L["n"],font=font(28,500),fill="#66667d")
        w=int(v/80.8*(720 if L is UK else 620))
        if plan: d.rounded_rectangle((210,Y,210+w,Y+100),10,fill="#fff2dd",outline="#d98a17",width=5)
        else: d.rounded_rectangle((210,Y,210+w,Y+100),10,fill="#ffac33")
        d.text((210+w+22,Y+22),lab,font=font(48,800),fill="#0d0c5c")
    for i,t in enumerate(L["src"]): d.text((60,846+i*42),t,font=font(29,500),fill="#66667d")
    im.save(f"public/img/news/dnipro-tv-biudzhet-2024-2027-{L['out']}.png",optimize=True)
