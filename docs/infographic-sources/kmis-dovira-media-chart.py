"""Дві діаграми в тексті новини про довіру (КМІС, грудень 2026, таблиця Д1), під смартфон, 1080 px завширшки."""
import subprocess, tempfile, os
NAVY,OR,GR='#0f1160','#c47200','#d5d8e0'
def page(name,h,title,sub,body,foot):
    html=f'''<meta charset=utf-8><style>*{{margin:0;box-sizing:border-box}}body{{width:1080px;height:{h}px;background:#fff;font-family:Montserrat;color:{NAVY};position:relative;overflow:hidden}}</style>
<div style="position:absolute;left:60px;top:50px;width:80px;height:8px;background:#da8a1a"></div>
<h1 style="position:absolute;left:60px;top:78px;width:960px;font-size:52px;line-height:1.17">{title}</h1>
<div style="position:absolute;left:60px;top:152px;font-size:32px;color:#555a6b">{sub}</div>
<svg style="position:absolute;left:0;top:0" width=1080 height={h} font-family=Montserrat>{body}</svg>
<div style="position:absolute;left:60px;right:60px;bottom:36px;border-top:2px solid #e3e5ea;padding-top:16px;display:flex;justify-content:space-between;align-items:flex-end;font-size:27px;line-height:1.35;color:#555a6b"><span style="width:740px">{foot}</span><b style="color:{NAVY}">ProMedia</b></div>'''
    p=os.path.join(tempfile.mkdtemp(),'c.html'); open(p,'w').write(html)
    subprocess.run(['google-chrome','--headless','--no-sandbox','--hide-scrollbars',f'--window-size=1080,{h}','--screenshot='+os.path.abspath('public/img/news/'+name),'file://'+p],check=True,capture_output=True)
def text(x,y,s,c,size=34,w=400,a='start'): return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{c}" text-anchor="{a}">{s}</text>'
# 1. Медіа, 2021-2026
Y=[2021,2022,2023,2024,2025,2026]; T=[32,57,29,27,34,38]; D=[39,14,40,42,42,30]
x=lambda i:105+i*174
y=lambda v:955-(v-10)*12
def line(tr,di):
    s=f'<circle cx="75" cy="243" r="13" fill="{NAVY}"/>'+text(100,255,tr,NAVY,36,700)+f'<circle cx="395" cy="243" r="13" fill="{OR}"/>'+text(420,255,di,OR,36,700)
    for v,c,o in((D,OR,T),(T,NAVY,D)):
        s+=f'<polyline fill="none" stroke="{c}" stroke-width="8" stroke-linejoin="round" points="{" ".join(f"{x(i)},{y(a)}" for i,a in enumerate(v))}"/>'
        for i,a in enumerate(v): s+=f'<circle cx="{x(i)}" cy="{y(a)}" r="13" fill="{c}" stroke="#fff" stroke-width="4"/>'+text(x(i),y(a)+(-26 if a>o[i] else 60),a,c,46,700,'middle')
    return s+''.join(text(x(i),1040,a,'#555a6b',34,400,'middle') for i,a in enumerate(Y))
# 2. Усі інституції: довіряють, важко сказати, не довіряють
I=[('Збройні сили','Armed Forces',95,4,1),('Волонтери','Volunteers',77,19,4),('Президент','President',60,17,23),('Церква','Church',45,29,26),('СБУ','Security Service (SBU)',43,31,26),('Місцева влада','Local authorities',43,20,37),('НАБУ','Anti-Corruption Bureau (NABU)',40,34,27),('Медіа','Media',38,32,30),('Поліція','Police',27,26,48),('Уряд','Government',25,26,48),('Суди','Courts',14,26,60),('Верховна Рада','Parliament',14,24,61),('Прокурори','Prosecutors',7,26,67)]
def bars(l,tr,un,di):
    s=''.join(f'<rect x="{a}" y="222" width="28" height="28" rx="4" fill="{c}"/>'+text(a+42,247,n,'#1d1f2e',32,600) for a,c,n in((60,NAVY,tr),(330,GR,un),(690,OR,di)))
    for k,r in enumerate(I):
        t=300+k*86; tot=sum(r[2:]); X=60
        s+=text(60,t+26,r[l],NAVY,31,800 if r[0]=='Медіа' else 500)
        for v,c,tc in((r[2],NAVY,'#fff'),(r[3],GR,'#1d1f2e'),(r[4],OR,'#fff')):
            w=960*v/tot; s+=f'<rect x="{X}" y="{t+36}" width="{max(w-3,3)}" height="38" fill="{c}"/>'
            if v>=4: s+=text(X+w/2-1,t+65,v,tc,28,700,'middle')
            X+=w
    return s
page('kmis-dovira-do-media-2026-uk.png',1200,'Чи довіряють українці медіа?','Частка опитаних, %',line('Довіряють','Не довіряють'),'Дані: КМІС, грудень 2026 року. Решта не визначилися або не відповіли.')
page('kmis-dovira-do-media-2026-en.png',1200,'Do Ukrainians trust their media?','Share of respondents, %',line('Trust','Distrust'),'Data: KIIS, December 2026. The rest were undecided or did not answer.')
page('kmis-dovira-instytutsii-2026-uk.png',1570,'Кому довіряють українці','Частка опитаних, %',bars(0,'Довіряють','Важко сказати','Не довіряють'),'Дані: КМІС, грудень 2026 року. Через округлення сума може відрізнятися від 100%.')
page('kmis-dovira-instytutsii-2026-en.png',1570,'Whom Ukrainians trust','Share of respondents, %',bars(1,'Trust','Undecided','Distrust'),'Data: KIIS, December 2026. Totals may differ from 100% due to rounding.')
