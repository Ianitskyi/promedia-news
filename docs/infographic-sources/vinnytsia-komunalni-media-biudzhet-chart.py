# Графік: гроші Вінниці на телеканал «ВІТА» і радіо «Місто над Бугом», 2024–2027. Дані й джерела — vinnytsia-komunalni-media-biudzhet.md
from PIL import Image, ImageDraw, ImageFont
F="/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf"
def font(s,w):
    f=ImageFont.truetype(F,s); f.set_variation_by_axes([w]); return f
NAVY="#0d0c5c"; GREY="#66667d"; TV="#ffac33"; RADIO="#7ec8e3"
V_UK=[("2024",32.7,11.6,"44,3","отримали"),("2025",46.9,13.6,"60,5","отримали"),("2026",57.1,21.7,"78,8","план"),("2027",73.7,23.4,"97,1","проєкт")]
V_EN=[("2024",32.7,11.6,"0.98 (44.3)","received"),("2025",46.9,13.6,"1.34 (60.5)","received"),("2026",57.1,21.7,"1.75 (78.8)","planned"),("2027",73.7,23.4,"2.15 (97.1)","draft")]
RATE=45.1048 # НБУ, 30.12.2026
UK=dict(out="uk",t=["Скільки Вінниця дає на свої","телеканал і радіо"],s="Мільйони гривень на рік",a="телеканал «ВІТА»",b="радіо «Місто над Бугом»",bx=470,V=V_UK,w=700,f=34,num=lambda x:str(x).replace(".",","),
 src=["2024 і 2026 — VAJR.info, 2025 — ІМІ за звітом міськради,","2027 — проєкт бюджету, за «20 хвилин».","Графік: ProMedia"])
EN=dict(out="en",t=["How much Vinnytsia, Ukraine,","gives its own TV and radio"],s="Million US dollars a year (UAH in brackets)",a="VITA TV",b="Misto nad Buhom radio",bx=290,V=V_EN,w=620,f=29,num=lambda x:f"{x/RATE:.2f}",
 src=["Sources: VAJR.info (2024, 2026), Institute of Mass Information","(2025), 20 Khvylyn (2027 draft budget). Rate: National Bank","of Ukraine, 30 December 2026. Chart: ProMedia"])
for L in (UK,EN):
    im=Image.new("RGB",(1200,1080),"white"); d=ImageDraw.Draw(im)
    for i,t in enumerate(L["t"]): d.text((60,45+i*66),t,font=font(54,800),fill=NAVY)
    d.text((60,192),L["s"],font=font(34,500),fill=GREY)
    d.rounded_rectangle((60,256,92,288),6,fill=TV); d.text((106,250),L["a"],font=font(32,600),fill="#15142f")
    d.rounded_rectangle((L["bx"],256,L["bx"]+32,288),6,fill=RADIO); d.text((L["bx"]+46,250),L["b"],font=font(32,600),fill="#15142f")
    S=L["w"]/97.1; X=250
    for i,(y,a,b,tot,note) in enumerate(L["V"]):
        Y=330+i*138
        d.text((60,Y+12),y,font=font(44,700),fill="#15142f"); d.text((62,Y+64),note,font=font(28,500),fill=GREY)
        w1=int(a*S); w2=int(b*S)
        d.rectangle((X,Y,X+w1,Y+100),fill=TV); d.rectangle((X+w1+4,Y,X+w1+4+w2,Y+100),fill=RADIO)
        d.text((X+w1/2,Y+50),L["num"](a),font=font(L["f"],700),fill="#15142f",anchor="mm"); d.text((X+w1+4+w2/2,Y+50),L["num"](b),font=font(L["f"],700),fill="#15142f",anchor="mm")
        d.text((X+w1+w2+26,Y+22),tot,font=font(48,800),fill=NAVY)
    for i,t in enumerate(L["src"]): d.text((60,908+i*42),t,font=font(29,500),fill=GREY)
    im.save(f"public/img/news/vinnytsia-komunalni-media-biudzhet-2024-2027-{L['out']}.png",optimize=True)

