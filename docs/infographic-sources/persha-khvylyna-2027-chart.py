# Графік: частка каналів у першу хвилину 2027 року. Дані й джерела — persha-khvylyna-2027-chart.md
from PIL import Image, ImageDraw, ImageFont
F="/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf"
def font(s,w):
    f=ImageFont.truetype(F,s); f.set_variation_by_axes([w]); return f
V=[("1+1 Україна",20.56),("Телемарафон",18.01),("СТБ",6.87),("Новий канал",5.90),("ТЕТ",5.07),("ICTV2",4.09),("НТН",3.11),("2+2",2.79),("Бігуді",2.75)]
im=Image.new("RGB",(1200,1130),"white"); d=ImageDraw.Draw(im)
d.text((60,45),"Кого дивилися",font=font(54,800),fill="#0d0c5c")
d.text((60,111),"у першу хвилину 2027 року",font=font(54,800),fill="#0d0c5c")
d.text((60,192),"Частка аудиторії, %",font=font(34,500),fill="#66667d")
for i,(n,v) in enumerate(V):
    y=268+i*82
    d.text((60,y+10),n,font=font(36,700),fill="#15142f")
    w=int(v/20.56*620)
    d.rounded_rectangle((370,y,370+w,y+62),8,fill="#ffac33" if i<2 else "#c9cbe6")
    d.text((370+w+18,y+8),f"{v:.2f}".replace(".",","),font=font(38,800),fill="#0d0c5c")
d.text((60,1030),"Дані: телеграм-канал «Телекритик».",font=font(29,500),fill="#66667d")
d.text((60,1070),"Графік: ProMedia",font=font(29,500),fill="#66667d")
im.save("public/img/news/persha-khvylyna-2027-chart-uk.png",optimize=True)
