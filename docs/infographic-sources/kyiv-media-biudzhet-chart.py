# Графік: гроші Києва на телеканал і радіо, 2023–2027. Дані й джерела — kyiv-media-biudzhet.md
# EN-версію додати разом із перекладом (курс НБУ на день виходу).
from PIL import Image, ImageDraw, ImageFont
F="/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf"
def font(s,w):
    f=ImageFont.truetype(F,s); f.set_variation_by_axes([w]); return f
NOTE={"2025":"факт","2026":"план","2027":"план"}
T=["Скільки Київ дає","на свої телеканал і радіо"]
V=[("2023",181.756,"181,8"),("2024",214.01473,"214"),("2025",232.6,"232,6"),("2026",256.21742,"256,2"),("2027",292.509842,"292,5")]
SRC=["2023, 2024 і 2026 — бюджет міста з останніми змінами,","2025 — витрачено, за даними Руху ЧЕСНО,","2027 — ухвалений бюджет. Графік: ProMedia"]
im=Image.new("RGB",(1200,1050),"white"); d=ImageDraw.Draw(im)
for i,t in enumerate(T): d.text((60,45+i*66),t,font=font(54,800),fill="#0d0c5c")
d.text((60,192),"Мільйони гривень на рік",font=font(34,500),fill="#66667d")
for i,(y,v,lab) in enumerate(V):
    Y=265+i*122; n=NOTE.get(y); plan=n=="план"
    d.text((60,Y+(6 if n else 20)),y,font=font(42,700),fill="#15142f")
    if n: d.text((62,Y+54),n,font=font(27,500),fill="#66667d")
    w=int(v/292.509842*720)
    if plan: d.rounded_rectangle((210,Y,210+w,Y+92),10,fill="#fff2dd",outline="#d98a17",width=5)
    else: d.rounded_rectangle((210,Y,210+w,Y+92),10,fill="#ffac33")
    d.text((210+w+22,Y+18),lab,font=font(46,800),fill="#0d0c5c")
for i,t in enumerate(SRC): d.text((60,900+i*42),t,font=font(29,500),fill="#66667d")
im.save("public/img/news/kyiv-media-biudzhet-2023-2027-uk.png",optimize=True)
