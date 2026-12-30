"""Діаграма до новини про довіру до ЄС, НАТО і США (КМІС, грудень 2026, таблиця Д1), під смартфон, 1080 px."""
import subprocess, tempfile, os
NAVY,OR,GR='#0f1160','#c47200','#6b7080'
Y=[2024,2025,2026]; V={'eu':[46,48,63],'nato':[43,30,33],'us':[40,18,19]}
C={'eu':NAVY,'nato':GR,'us':OR}
x=lambda i:130+i*330
y=lambda v:960-(v-10)*12.5
def text(X,Yy,s,c,size=34,w=400,a='start'): return f'<text x="{X}" y="{Yy}" font-size="{size}" font-weight="{w}" fill="{c}" text-anchor="{a}">{s}</text>'
def page(name,title,sub,names,foot):
    s=''
    for k,v in V.items():
        c=C[k]; s+=f'<polyline fill="none" stroke="{c}" stroke-width="8" stroke-linejoin="round" points="{" ".join(f"{x(i)},{y(a)}" for i,a in enumerate(v))}"/>'
        for i,a in enumerate(v):
            s+=f'<circle cx="{x(i)}" cy="{y(a)}" r="13" fill="{c}" stroke="#fff" stroke-width="4"/>'
            if i==0: s+=text(x(i)-28,y(a)+15,a,c,42,700,'end')
            elif i==1: s+=text(x(i),y(a)+(60 if k=='us' else -26),a,c,42,700,'middle')
            else: s+=text(x(i)+28,y(a)+16,a,c,46,700)+text(x(i)+96,y(a)+16,names[k],c,36,700)
    s+=''.join(text(x(i),1040,a,'#555a6b',34,400,'middle') for i,a in enumerate(Y))
    h=1200
    html=f'''<meta charset=utf-8><style>*{{margin:0;box-sizing:border-box}}body{{width:1080px;height:{h}px;background:#fff;font-family:Montserrat;color:{NAVY};position:relative;overflow:hidden}}</style>
<div style="position:absolute;left:60px;top:50px;width:80px;height:8px;background:#da8a1a"></div>
<h1 style="position:absolute;left:60px;top:78px;width:960px;font-size:52px;line-height:1.17">{title}</h1>
<div style="position:absolute;left:60px;top:152px;font-size:32px;color:#555a6b">{sub}</div>
<svg style="position:absolute;left:0;top:0" width=1080 height={h} font-family=Montserrat>{s}</svg>
<div style="position:absolute;left:60px;right:60px;bottom:36px;border-top:2px solid #e3e5ea;padding-top:16px;display:flex;justify-content:space-between;align-items:flex-end;font-size:27px;line-height:1.35;color:#555a6b"><span style="width:740px">{foot}</span><b style="color:{NAVY}">ProMedia</b></div>'''
    p=os.path.join(tempfile.mkdtemp(),'c.html'); open(p,'w').write(html)
    subprocess.run(['google-chrome','--headless','--no-sandbox','--hide-scrollbars',f'--window-size=1080,{h}','--screenshot='+os.path.abspath('public/img/news/'+name),'file://'+p],check=True,capture_output=True)
page('kmis-dovira-partnery-2026-uk.png','Кому довіряють українці','Частка тих, хто довіряє, %',{'eu':'ЄС','nato':'НАТО','us':'США'},'Дані: КМІС, грудень кожного року.')
page('kmis-dovira-partnery-2026-en.png','Whom Ukrainians trust','Share of those who trust, %',{'eu':'EU','nato':'NATO','us':'US'},'Data: KIIS, December of each year.')
