# Графік: гроші Вінниці на телеканал «ВІТА» і радіо «Місто над Бугом», 2024–2027. Дані й джерела — vinnytsia-komunalni-media-biudzhet.md
from PIL import Image, ImageDraw, ImageFont
F="/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf"
def font(s,w):
    f=ImageFont.truetype(F,s); f.set_variation_by_axes([w]); return f
NAVY="#0d0c5c"; GREY="#66667d"; TV="#ffac33"; RADIO="#7ec8e3"
V=[("2024",32.7,11.6,"44,3","отримали"),("2025",46.9,13.6,"60,5","отримали"),("2026",57.1,21.7,"78,8","план"),("2027",73.7,23.4,"97,1","проєкт")]
num=lambda x:str(x).replace(".",",")
im=Image.new("RGB",(1200,1080),"white"); d=ImageDraw.Draw(im)
for i,t in enumerate(["Скільки Вінниця дає на свої","телеканал і радіо"]): d.text((60,45+i*66),t,font=font(54,800),fill=NAVY)
d.text((60,192),"Мільйони гривень на рік",font=font(34,500),fill=GREY)
d.rounded_rectangle((60,256,92,288),6,fill=TV); d.text((106,250),"телеканал «ВІТА»",font=font(32,600),fill="#15142f")
d.rounded_rectangle((470,256,502,288),6,fill=RADIO); d.text((516,250),"радіо «Місто над Бугом»",font=font(32,600),fill="#15142f")
S=700/97.1; X=250
for i,(y,a,b,tot,note) in enumerate(V):
    Y=330+i*138
    d.text((60,Y+12),y,font=font(44,700),fill="#15142f"); d.text((62,Y+64),note,font=font(28,500),fill=GREY)
    w1=int(a*S); w2=int(b*S)
    d.rectangle((X,Y,X+w1,Y+100),fill=TV); d.rectangle((X+w1+4,Y,X+w1+4+w2,Y+100),fill=RADIO)
    d.text((X+w1/2,Y+50),num(a),font=font(34,700),fill="#15142f",anchor="mm"); d.text((X+w1+4+w2/2,Y+50),num(b),font=font(34,700),fill="#15142f",anchor="mm")
    d.text((X+w1+w2+26,Y+22),tot,font=font(48,800),fill=NAVY)
for i,t in enumerate(["2024 і 2026 — VAJR.info, 2025 — ІМІ за звітом міськради,","2027 — проєкт бюджету, за «20 хвилин».","Графік: ProMedia"]): d.text((60,908+i*42),t,font=font(29,500),fill=GREY)
im.save("public/img/news/vinnytsia-komunalni-media-biudzhet-2024-2027-uk.png",optimize=True)
