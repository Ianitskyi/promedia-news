# Крива «Читачі сайту ProMedia за місяцями». Дані: docs/infographic-sources/promedia-chytachi-2026.md
import sys,pathlib
from playwright.sync_api import sync_playwright
OUT=pathlib.Path(sys.argv[1]); NOV=int(sys.argv[2]) if len(sys.argv)>2 else None
ALL=[273,447,436,360,1921,4661]; UA=[225,352,341,137,NOV,2830]
T={'uk':dict(m=["лип*","сер","вер","жов","лис","гру"],h="Як зростала аудиторія сайту ProMedia",s="Унікальні читачі за місяць, 2026 рік",a="Увесь сайт",b="З України",n="* Облік почався 19 липня. Дані: Google Analytics, без заходів, схожих на ботів (оцінка). Серед заходів з-за кордону могли лишитися автоматичні.",mk="у 8 разів більше<br>читачів з України,<br>ніж у серпні"),
'en':dict(m=["Jul*","Aug","Sep","Oct","Nov","Dec"],h="How ProMedia’s site audience grew",s="Unique readers per month, 2026",a="Whole site",b="From Ukraine",n="* Tracking began on 19 July. Data: Google Analytics, excluding visits that look like bots (estimate). Some automated visits from abroad may remain.",mk="8 times more<br>readers from Ukraine<br>than in August")}
BL,OR,INK,MUT="#257de0","#c2410c","#100f60","#555a6b"
fm=lambda v,l:f"{v:,}" if l=='en' else str(v)
def path(p):  # монотонна крива (Fritsch–Carlson): без вигаданих піків між місяцями
    n=len(p);dx=[p[i+1][0]-p[i][0] for i in range(n-1)];d=[(p[i+1][1]-p[i][1])/dx[i] for i in range(n-1)]
    m=[d[0]]+[0 if d[i-1]*d[i]<=0 else 2*d[i-1]*d[i]/(d[i-1]+d[i]) for i in range(1,n-1)]+[d[-1]]
    s=f"M{p[0][0]:.1f},{p[0][1]:.1f}"
    for i in range(n-1):
        h=dx[i]/3;s+=f"C{p[i][0]+h:.1f},{p[i][1]+m[i]*h:.1f} {p[i+1][0]-h:.1f},{p[i+1][1]-m[i+1]*h:.1f} {p[i+1][0]:.1f},{p[i+1][1]:.1f}"
    return s
def svg(l,w,h,f):
    t=T[l];L,R,TP,B=112,120,70,64;X=lambda i:L+(w-L-R)*i/5;Y=lambda v:TP+(h-TP-B)*(1-v/5000);o=''
    for g in range(0,5001,1000): o+=f'<line x1="{L}" x2="{w}" y1="{Y(g)}" y2="{Y(g)}" stroke="{"#c9cddb" if g==0 else "#eceef4"}" stroke-width="2"/><text x="{L-16}" y="{Y(g)+f*.33}" text-anchor="end" font-size="{f*.8}" fill="{MUT}">{fm(g,l)}</text>'
    for i,m in enumerate(t['m']): o+=f'<text x="{X(i)}" y="{h-14}" text-anchor="middle" font-size="{f}" font-weight="600" fill="{INK}">{m}</text>'
    for V,c in ((UA,OR),(ALL,BL)):
        if None in V: continue
        p=[(X(i),Y(v)) for i,v in enumerate(V)];o+=f'<path d="{path(p)}" fill="none" stroke="{c}" stroke-width="6" stroke-linecap="round"/>'
        for x,y in p:o+=f'<circle cx="{x}" cy="{y}" r="9" fill="{c}" stroke="#fff" stroke-width="3"/>'
    tx=lambda i,v,dy,c,a="middle",dx=0:f'<text x="{X(i)+dx}" y="{Y(v)+dy}" text-anchor="{a}" font-size="{f*1.1}" font-weight="700" fill="{c}" paint-order="stroke" stroke="#fff" stroke-width="8">{fm(v,l)}</text>'
    for i in range(6):
        o+=tx(i,ALL[i],-f*.85,INK,*(('end',-20) if i==4 else ('middle',0)))
        if None not in UA:
            o+=(tx(i,UA[i],f*1.3,OR,'start',14) if i==4 else tx(i,UA[i],f*.4,OR,'start',20)) if i>3 else ''
    return f'<svg viewBox="0 0 {w} {h}" width="{w}" height="{h}" font-family="Montserrat">{o}</svg>'
def html(l,w,h,k):
    t=T[l];two=None not in UA;cw,ch=k['c']
    lg=f'<div class=g><span><i style="background:{BL}"></i>{t["a"]}</span>'+(f'<span><i style="background:{OR}"></i>{t["b"]}</span>' if two else '')+'</div>'
    hd=f'<div class=k></div><h1>{t["h"]}</h1><div class=s>{t["s"]}</div>{lg}'
    ft=f'<div class=f>{t["n"]}</div><div class=u>news.promedia.report</div>'
    body=f'<div class=hd>{hd}{ft}</div><div>{svg(l,cw,ch,k["f"])}</div>' if k.get('row') else f'<div>{hd}</div><div class=mid>{svg(l,cw,ch,k["f"])}</div><div>{ft}</div>'
    return f'''<!doctype html><meta charset=utf-8><style>*{{box-sizing:border-box}}body{{margin:0;width:{w}px;height:{h}px;background:#fff;color:{INK};font-family:Montserrat;padding:{k['p']};display:flex;flex-direction:{'row' if k.get('row') else 'column'};justify-content:space-between;{'align-items:center;gap:50px' if k.get('row') else ''}}}
.hd{{width:470px}}.k{{width:80px;height:8px;background:#d98a1b}}h1{{font-size:{k['h']}px;line-height:1.15;margin:28px 0 14px;font-weight:700}}.s{{font-size:{k['s']}px;color:{MUT}}}.g{{display:flex;gap:36px;flex-wrap:wrap;margin-top:26px;font-size:{k['s']}px;font-weight:600}}.g span{{display:flex;align-items:center;gap:12px}}.g i{{width:34px;height:8px;border-radius:4px}}.f{{font-size:{k['n']}px;line-height:1.4;color:{MUT};margin-top:20px}}.u{{font-size:{k['n']*1.15}px;font-weight:700;margin-top:14px}}</style>{body}'''
S={'4x5':(1080,1350,dict(p="64px 64px 52px",h=56,s=31,f=29,n=23,c=(952,800))),'9x16':(1080,1920,dict(p="260px 64px 340px",h=62,s=34,f=31,n=25,c=(952,820))),'16x9':(1600,900,dict(p="56px 60px",h=50,s=25,f=27,n=20,c=(960,780),row=1))}
with sync_playwright() as p:
    b=p.chromium.launch()
    for name,l,sz in [("promedia-chytachi-2026-uk",'uk','4x5'),("promedia-chytachi-2026-en",'en','4x5'),("promedia-chytachi-2026-storis-9x16-uk",'uk','9x16'),("promedia-chytachi-2026-16x9-uk",'uk','16x9')]:
        w,h,k=S[sz];g=b.new_page(viewport=dict(width=w,height=h));g.set_content(html(l,w,h,k));g.evaluate("document.fonts.ready");g.wait_for_timeout(300)
        print(name,g.evaluate("[document.documentElement.scrollWidth,document.documentElement.scrollHeight]"));g.screenshot(path=str(OUT/f"{name}.png"))
    b.close()
