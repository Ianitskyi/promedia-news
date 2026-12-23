"""Діаграма до новини про моніторинг ІМІ (четвертий квартал 2026), під смартфон, 1080 px завширшки. Запуск із кореня репозиторію."""
import subprocess, tempfile, os
NAVY,OLD,SUB='#0f1160','#b9bfd0','#555a6b'
D=[(97.4,95.4),(95.1,94.3),(83.6,83.44)]
T={'uk':dict(t='Скільки новин відповідають стандартам',s='Середнє для 25 онлайн-медіа, 2026 рік, %',a='Другий квартал',b='Четвертий квартал',n=['Баланс думок','Достовірність','Відокремлення фактів від коментарів'],f='Дані: Інститут масової інформації (ІМІ), грудень 2026 року.',c=','),
'en':dict(t='How much news meets the standards',s='Average for 25 Ukrainian online outlets, 2026, %',a='Second quarter',b='Fourth quarter',n=['Balance of opinions','Reliability','Separating facts from comment'],f='Data: Institute of Mass Information (IMI), December 2026.',c='.')}
def tx(x,y,s,size,w,c): return f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{c}">{s}</text>'
H=1130
for l,d in T.items():
    b=''.join(f'<rect x="{x}" y="288" width="30" height="30" rx="5" fill="{c}"/>'+tx(x+44,315,n,33,600,NAVY) for x,c,n in((60,OLD,d['a']),(420,NAVY,d['b'])))
    for i,v in enumerate(D):
        y=400+i*205; b+=tx(60,y,d['n'][i],36,700,NAVY)
        for k,(q,c) in enumerate(zip(v,(OLD,NAVY))):
            yy=y+20+k*62; w=q*7.9
            b+=f'<rect x="60" y="{yy}" width="{w:.1f}" height="52" rx="5" fill="{c}"/>'+tx(60+w+16,yy+40,str(q).replace('.',d['c']),40,700,NAVY if k else SUB)
    html=f'''<meta charset=utf-8><style>*{{margin:0;box-sizing:border-box}}body{{width:1080px;height:{H}px;background:#fff;font-family:Montserrat;color:{NAVY};position:relative;overflow:hidden}}</style>
<div style="position:absolute;left:60px;top:50px;width:80px;height:8px;background:#da8a1a"></div>
<h1 style="position:absolute;left:60px;top:78px;width:960px;font-size:52px;line-height:1.17">{d['t']}</h1>
<div style="position:absolute;left:60px;top:214px;font-size:32px;color:{SUB}">{d['s']}</div>
<svg style="position:absolute;left:0;top:0" width=1080 height={H} font-family=Montserrat>{b}</svg>
<div style="position:absolute;left:60px;right:60px;bottom:36px;border-top:2px solid #e3e5ea;padding-top:16px;display:flex;justify-content:space-between;align-items:flex-end;font-size:27px;line-height:1.35;color:{SUB}"><span style="width:740px">{d['f']}</span><b style="color:{NAVY}">ProMedia</b></div>'''
    p=os.path.join(tempfile.mkdtemp(),'c.html'); open(p,'w').write(html)
    subprocess.run(['google-chrome','--headless','--no-sandbox','--hide-scrollbars',f'--window-size=1080,{H}','--screenshot='+os.path.abspath(f'public/img/news/imi-standarty-4kv-2026-{l}.png'),'file://'+p],check=True,capture_output=True)
