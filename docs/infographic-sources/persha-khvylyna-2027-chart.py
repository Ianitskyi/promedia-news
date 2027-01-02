"""Діаграма «Перша хвилина 2027 року»: частки телеканалів за графіком Ореста Білоскурського, 1080 px."""
import subprocess, tempfile, os, sys
NAVY,OR,LB='#0f1160','#da8a1a','#9aa3c7'
D=[('1+1 Україна','1+1 Ukraina',20.56,NAVY),('Телемарафон','Telemarathon',18.01,OR),('СТБ','STB',6.87,LB),('Новий канал','Novyi Kanal',5.90,LB),('ТЕТ','TET',5.07,LB),('ICTV2','ICTV2',4.09,LB),('НТН','NTN',3.11,LB),('2+2','2+2',2.79,LB),('Бігуді','Bigudi',2.75,LB)]
def page(name,lang,title,sub,foot):
    s=''
    for i,d in enumerate(D):
        y=270+i*88; w=d[2]/20.56*510
        v=f'{d[2]:.2f}%'; v=v.replace('.',',') if lang==0 else v
        s+=f'<text x="330" y="{y+42}" font-size="36" font-weight="600" fill="{NAVY}" text-anchor="end">{d[lang]}</text><rect x="352" y="{y}" width="{w:.1f}" height="58" rx="5" fill="{d[3]}"/><text x="{352+w+16:.1f}" y="{y+42}" font-size="36" font-weight="700" fill="{NAVY}">{v}</text>'
    h=1230
    html=f'''<meta charset=utf-8><style>*{{margin:0;box-sizing:border-box}}body{{width:1080px;height:{h}px;background:#fff;font-family:Montserrat;color:{NAVY};position:relative;overflow:hidden}}</style>
<div style="position:absolute;left:60px;top:50px;width:80px;height:8px;background:#da8a1a"></div>
<h1 style="position:absolute;left:60px;top:78px;width:960px;font-size:52px;line-height:1.17">{title}</h1>
<div style="position:absolute;left:60px;top:156px;width:960px;font-size:32px;color:#555a6b">{sub}</div>
<svg style="position:absolute;left:0;top:0" width=1080 height={h} font-family=Montserrat>{s}</svg>
<div style="position:absolute;left:60px;right:60px;bottom:36px;border-top:2px solid #e3e5ea;padding-top:16px;display:flex;justify-content:space-between;align-items:flex-end;font-size:27px;line-height:1.35;color:#555a6b"><span style="width:740px">{foot}</span><b style="color:{NAVY}">ProMedia</b></div>'''
    p=os.path.join(tempfile.mkdtemp(),'c.html'); open(p,'w').write(html)
    subprocess.run([sys.argv[1] if len(sys.argv)>1 else 'google-chrome','--headless','--no-sandbox','--hide-scrollbars',f'--window-size=1080,{h}','--screenshot='+os.path.abspath('public/img/news/'+name),'file://'+p],check=True,capture_output=True)
page('persha-khvylyna-2027-uk.png',0,'Перша хвилина 2027 року','Частка телеканалу серед усіх, хто дивився телевізор','Джерело: графік, який опублікував Орест Білоскурський. Показано дев’ять каналів із найбільшою часткою.')
page('persha-khvylyna-2027-en.png',1,'The first minute of 2027','Channel’s share of everyone watching TV in Ukraine','Source: chart published by Orest Biloskurskyi. The nine channels with the largest shares are shown.')
