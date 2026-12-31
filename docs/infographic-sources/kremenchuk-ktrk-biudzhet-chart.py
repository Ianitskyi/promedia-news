# Графік: гроші міста на Кременчуцьку міську телерадіокомпанію, 2022–2027. Дані й джерела — kremenchuk-ktrk-biudzhet.md
from PIL import Image, ImageDraw, ImageFont
F="/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf"
def font(s,w):
    f=ImageFont.truetype(F,s); f.set_variation_by_axes([w]); return f
PLAN={"2025","2026","2027"}
UK=dict(out="uk",t=["Скільки Кременчук дає","на свою телерадіокомпанію"],s="Мільйони гривень на рік",n="план",m=720,
 v=[("2022",24,"24"),("2023",22,"22"),("2024",21.9,"21,9"),("2025",23.745,"23,7"),("2026",28.324,"28,3"),("2027",29.975,"30")],
 src=["2022–2024 — виділені кошти, 2025–2027 — суми,","заплановані в проєктах бюджету.","За даними «Кременчуцького Телеграфа». Графік: ProMedia"])
EN=dict(out="en",t=["How much Kremenchuk, Ukraine,","gives its municipal broadcaster"],s="Thousand US dollars a year (million UAH in brackets)",n="plan",m=600,
 v=[("2022",24,"531 (24)"),("2023",22,"486 (22)"),("2024",21.9,"484 (21.9)"),("2025",23.745,"525 (23.7)"),("2026",28.324,"626 (28.3)"),("2027",29.975,"663 (30)")],
 src=["2022–2024: allocated; 2025–2027: planned in draft budgets.","Source: Kremenchutskyi Telegraf. Rate: 31 December 2026.","Chart: ProMedia"])
for L in (UK,EN):
    im=Image.new("RGB",(1200,1160),"white"); d=ImageDraw.Draw(im)
    for i,t in enumerate(L["t"]): d.text((60,45+i*66),t,font=font(54,800),fill="#0d0c5c")
    d.text((60,192),L["s"],font=font(34,500),fill="#66667d")
    for i,(y,v,lab) in enumerate(L["v"]):
        Y=265+i*122; plan=y in PLAN
        d.text((60,Y+(6 if plan else 20)),y,font=font(42,700),fill="#15142f")
        if plan: d.text((62,Y+54),L["n"],font=font(27,500),fill="#66667d")
        w=int(v/29.975*L["m"])
        if plan: d.rounded_rectangle((210,Y,210+w,Y+92),10,fill="#fff2dd",outline="#d98a17",width=5)
        else: d.rounded_rectangle((210,Y,210+w,Y+92),10,fill="#ffac33")
        d.text((210+w+22,Y+18),lab,font=font(46,800),fill="#0d0c5c")
    for i,t in enumerate(L["src"]): d.text((60,1015+i*42),t,font=font(29,500),fill="#66667d")
    im.save(f"public/img/news/kremenchuk-ktrk-biudzhet-2022-2027-{L['out']}.png",optimize=True)
