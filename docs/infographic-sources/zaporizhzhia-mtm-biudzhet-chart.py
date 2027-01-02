# Графік: гроші міста на телеканал МТМ у Запоріжжі, 2022–2027. Дані й джерела — zaporizhzhia-mtm-biudzhet.md
from PIL import Image, ImageDraw, ImageFont
F="/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf"
def font(s,w):
    f=ImageFont.truetype(F,s); f.set_variation_by_axes([w]); return f
PLAN={"2026","2027"}
UK=dict(out="uk",t=["Скільки Запоріжжя витрачає","на свій телеканал МТМ"],s="Мільйони гривень на рік",n="план",m=720,
 v=[("2022",19.690,"19,7"),("2023",24.162,"24,2"),("2024",26.308,"26,3"),("2025",30.451,"30,5"),("2026",39.259,"39,3"),("2027",38.189,"38,2")],
 src=["2022–2025 — витрачено. 2026–2027 — план, бо звіту за 2026 рік","ще немає. За даними Запорізької міської ради.","Графік: ProMedia"])
for L in (UK,):
    im=Image.new("RGB",(1200,1160),"white"); d=ImageDraw.Draw(im)
    for i,t in enumerate(L["t"]): d.text((60,45+i*66),t,font=font(54,800),fill="#0d0c5c")
    d.text((60,192),L["s"],font=font(34,500),fill="#66667d")
    for i,(y,v,lab) in enumerate(L["v"]):
        Y=265+i*122; plan=y in PLAN
        d.text((60,Y+(6 if plan else 20)),y,font=font(42,700),fill="#15142f")
        if plan: d.text((62,Y+54),L["n"],font=font(27,500),fill="#66667d")
        w=int(v/39.259*L["m"])
        if plan: d.rounded_rectangle((210,Y,210+w,Y+92),10,fill="#fff2dd",outline="#d98a17",width=5)
        else: d.rounded_rectangle((210,Y,210+w,Y+92),10,fill="#ffac33")
        d.text((210+w+22,Y+18),lab,font=font(46,800),fill="#0d0c5c")
    for i,t in enumerate(L["src"]): d.text((60,1015+i*42),t,font=font(29,500),fill="#66667d")
    im.save(f"public/img/news/zaporizhzhia-mtm-biudzhet-2022-2027-{L['out']}.png",optimize=True)
