# Діаграма «ШІ у знайомствах»: python3 docs/infographic-sources/shi-znaiomstva-match-chart.py
from PIL import Image, ImageDraw, ImageFont
P='/usr/share/fonts/truetype/google-fonts/ofl/montserrat/Montserrat[wght].ttf'
def F(s,w):
    f=ImageFont.truetype(P,s); f.set_variation_by_axes([w]); return f
V=[(64,'#2F7DE9'),(47,'#F37735'),(40,'#C9D3DF')]
T={'uk':(['Що самотні американці','думають про ШІ','у знайомствах'],'Частка опитаних віком 18–39 років, %, 2026',
 [['Вважають, що ШІ може допомогти','їм у знайомствах'],['Негативно ставляться до ШІ','в романтичному контексті'],['Не зустрічалися б з людиною, яка','користується ШІ-компаньйоном']],
 ['Джерело: Match Group, близько 1000 самотніх людей','у США, квітень–травень 2026. Інфографіка: ProMedia']),
'en':(['What US singles think','about AI in dating'],'Share of respondents aged 18–39, %, 2026',
 [['Can see AI helping','in their dating journey'],['View AI in romantic contexts','negatively'],['Would refuse to date someone','who uses an AI companion app']],
 ['Source: Match Group, approx. 1,000 US singles,','April–May 2026. Infographic: ProMedia'])}
for l,(t,s,rows,src) in T.items():
    im=Image.new('RGB',(1080,1350),'white'); d=ImageDraw.Draw(im); y=70
    for x in t: d.text((76,y),x,font=F(62,700),fill='#1A1A1A'); y+=78
    y+=16; d.text((76,y),s,font=F(35,400),fill='#666'); y+=84
    for (v,c),r in zip(V,rows):
        for x in r: d.text((76,y),x,font=F(40,400),fill='#1A1A1A'); y+=52
        y+=12; w=int(v/100*925); d.rectangle((76,y,76+w,y+58),fill=c)
        d.text((76+w+16,y+29),f'{v}%',font=F(54,700),fill='#1A1A1A' if c=='#C9D3DF' else c,anchor='lm'); y+=94
    y=1235
    for x in src: d.text((76,y),x,font=F(27,400),fill='#666'); y+=42
    im.save(f'public/img/news/shi-znaiomstva-match-{l}.png')
im=Image.open('public/img/news/seksualna-recesiia-tinder.jpg').convert('RGB').crop((0,58,1200,858))
im.save('public/img/news/tinder-smartfon-horyzontalne.jpg',quality=90)
