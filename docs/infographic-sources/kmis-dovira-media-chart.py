"""Обкладинка «Довіра й недовіра до українських медіа», 2021-2026. Дані: КМІС, таблиця Д1."""
import subprocess, tempfile, os
Y=[2021,2022,2023,2024,2025,2026]
T=[32,57,29,27,34,38]; D=[39,14,40,42,42,30]
TX={'uk':dict(h='Недовіра до українських медіа впала до 30%',s='Частка опитаних, %',t='Довіряють',d='Не довіряють',f='Дані: КМІС, грудень 2026 року. Решта не визначилися або не відповіли.'),
    'en':dict(h='Distrust in Ukrainian media falls to 30%',s='Share of respondents, %',t='Trust',d='Distrust',f='Data: KIIS, December 2026. The rest were undecided or did not answer.')}
NAVY,OR='#0f1160','#c47200'
x=lambda i:130+i*216
y=lambda v:1010-(v-5)*11.2
for lang,t in TX.items():
    s=''
    for v,c in((D,OR),(T,NAVY)):
        s+=f'<polyline fill="none" stroke="{c}" stroke-width="8" stroke-linejoin="round" points="{" ".join(f"{x(i)},{y(a)}" for i,a in enumerate(v))}"/>'
        o=T if v is D else D
        for i,a in enumerate(v):
            s+=f'<circle cx="{x(i)}" cy="{y(a)}" r="13" fill="{c}" stroke="#fff" stroke-width="4"/><text x="{x(i)}" y="{y(a)+(-28 if a>o[i] else 62)}" text-anchor="middle" font-size="46" font-weight="700" fill="{c}">{a}</text>'
    for i,a in enumerate(Y): s+=f'<text x="{x(i)}" y="1062" text-anchor="middle" font-size="36" fill="#555a6b">{a}</text>'
    s+=f'<text x="{x(5)+45}" y="{y(38)+12}" font-size="38" font-weight="700" fill="{NAVY}">{t["t"]}</text><text x="{x(5)+45}" y="{y(30)+12}" font-size="38" font-weight="700" fill="{OR}">{t["d"]}</text>'
    html=f'''<meta charset=utf-8><style>*{{margin:0}}body{{width:1600px;height:1200px;background:#fff;font-family:Montserrat;color:{NAVY};position:relative;overflow:hidden}}</style>
<div style="position:absolute;left:80px;top:60px;width:90px;height:9px;background:#da8a1a"></div>
<h1 style="position:absolute;left:80px;top:92px;width:1440px;font-size:56px;line-height:1.2;white-space:nowrap">{t['h']}</h1>
<div style="position:absolute;left:80px;top:182px;font-size:36px;color:#555a6b">{t['s']}</div>
<svg style="position:absolute;left:0;top:0" width=1600 height=1200 font-family=Montserrat>{s}</svg>
<div style="position:absolute;left:80px;right:80px;top:1096px;border-top:2px solid #e3e5ea;padding-top:20px;display:flex;justify-content:space-between;font-size:28px;color:#555a6b"><span>{t['f']}</span><b style="color:{NAVY}">ProMedia</b></div>'''
    p=os.path.join(tempfile.mkdtemp(),'c.html'); open(p,'w').write(html)
    subprocess.run(['google-chrome','--headless','--no-sandbox','--hide-scrollbars','--window-size=1600,1200',f'--screenshot={os.path.abspath("public/img/news/kmis-dovira-do-media-2026-"+lang+".png")}','file://'+p],check=True,capture_output=True)
