# Обкладинки карток «Люди» і «Медіабренди» на data.promedia.report (14.12.2026).
# Малює SVG у /tmp/cov; PNG знімали Playwright-скріншотом 1200×630 і зберігали як hubs-site/data/public/img/{people,brands}.jpg.
import math, random
W,H=1200,630
INK="#0d0c5c"; INK2="#1d1a7e"; ACC="#ffac33"; OR="#f26b1d"; LAV="#cfcbe8"; CREAM="#f8f5ee"; NAVY2="#2b2794"
def bg():
    return f'''<defs><radialGradient id="g" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#262194"/><stop offset="1" stop-color="{INK}"/></radialGradient>
<pattern id="grid" width="40" height="40" patternUnits="userSpaceOnUse"><path d="M40 0H0V40" fill="none" stroke="#ffffff" stroke-opacity=".05"/></pattern>
<filter id="sh" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#05042e" flood-opacity=".55"/></filter>
<filter id="glow"><feGaussianBlur stdDeviation="6"/></filter></defs>
<rect width="{W}" height="{H}" fill="url(#g)"/><rect width="{W}" height="{H}" fill="url(#grid)"/>'''

# ---------- PEOPLE: wall of dossier cards ----------
random.seed(7)
def card(x,y,w,rot,col,hair,hl=False,lines=3):
    h=w*1.28; r=w*0.2
    cx=w/2; cy=h*0.34
    s=f'<g transform="translate({x} {y}) rotate({rot})" filter="url(#sh)">'
    s+=f'<rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="10" fill="{CREAM}"/>'
    if hl: s+=f'<rect x="{-w/2-5}" y="{-h/2-5}" width="{w+10}" height="{h+10}" rx="14" fill="none" stroke="{ACC}" stroke-width="5"/>'
    # paper clip tab
    s+=f'<rect x="{-w*0.12}" y="{-h/2-10}" width="{w*0.24}" height="18" rx="4" fill="{ACC if hl else LAV}"/>'
    # portrait
    px,py=0,-h/2+h*0.32; pr=w*0.27
    s+=f'<clipPath id="c{x}{y}"><circle cx="{px}" cy="{py}" r="{pr}"/></clipPath>'
    s+=f'<circle cx="{px}" cy="{py}" r="{pr}" fill="{col}"/>'
    s+=f'<g clip-path="url(#c{x}{y})"><circle cx="{px}" cy="{py-pr*0.18}" r="{pr*0.36}" fill="{CREAM}"/><ellipse cx="{px}" cy="{py+pr*0.82}" rx="{pr*0.68}" ry="{pr*0.6}" fill="{CREAM}"/></g>'
    # text lines
    ty=-h/2+h*0.62
    s+=f'<rect x="{-w*0.36}" y="{ty}" width="{w*0.72}" height="{w*0.07}" rx="3" fill="{INK}"/>'
    for i in range(lines):
        lw=w*(0.66-0.13*(i%2))
        s+=f'<rect x="{-w*0.36}" y="{ty+w*0.13+i*w*0.085}" width="{lw}" height="{w*0.035}" rx="2" fill="#b9b6d6"/>'
    # date chip
    s+=f'<rect x="{w*0.36-w*0.26}" y="{h/2-w*0.15}" width="{w*0.26}" height="{w*0.07}" rx="{w*0.035}" fill="{OR if hl else "#e3dfef"}"/>'
    return s+'</g>'
cols=[OR,"#3d3a9e",ACC,"#7f7bc4",OR,"#3d3a9e","#e98b4f","#5a56b8",ACC,"#3d3a9e"]
hairs=[INK,"#5b3a1e",INK,"#2b1d0e",ACC,INK,"#3a2a1a",INK,"#6b4a2a",INK]
people=bg()
# faint connecting network behind
pts=[(140,170),(330,420),(520,190),(700,450),(880,175),(1060,430),(240,560),(960,600),(600,40)]
for a in pts:
    for b in pts:
        if a<b and math.dist(a,b)<330: people+=f'<line x1="{a[0]}" y1="{a[1]}" x2="{b[0]}" y2="{b[1]}" stroke="{ACC}" stroke-opacity=".18" stroke-width="2"/>'
for (x,y) in pts: people+=f'<circle cx="{x}" cy="{y}" r="4" fill="{ACC}" fill-opacity=".5"/>'
layout=[(150,175,150,-7),(335,430,150,5),(1060,440,150,-5),(890,180,150,6),(165,520,120,4),(1080,95,110,-3),(620,560,0,0)]
i=0
for (x,y,w,r) in layout:
    if w==0: continue
    people+=card(x,y,w,r,cols[i],hairs[i]); i+=1
people+=card(612,318,215,-2,OR,INK,hl=True,lines=4)
# magnifier over main card
people+=f'<g transform="translate(735 410) rotate(-35)" filter="url(#sh)"><circle r="52" fill="#ffffff" fill-opacity=".12" stroke="{ACC}" stroke-width="12"/><rect x="-9" y="56" width="18" height="78" rx="9" fill="{ACC}"/></g>'
open('/tmp/cov/people.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{people}</svg>')

# ---------- BRANDS: dotted globe + floating brand chips ----------
br=bg()
gx,gy,R=600,318,228
random.seed(3)
lat0=math.radians(25)
dots=[]
for lat in range(-80,81,6):
    for lon in range(-180,180,6):
        la,lo=math.radians(lat),math.radians(lon)
        x=math.cos(la)*math.sin(lo); y=math.sin(la); z=math.cos(la)*math.cos(lo)
        # tilt
        y2=y*math.cos(lat0)-z*math.sin(lat0); z2=y*math.sin(lat0)+z*math.cos(lat0)
        if z2<0: continue
        dots.append((gx+R*x, gy-R*y2, z2))
br+=f'<circle cx="{gx}" cy="{gy}" r="{R+40}" fill="{ACC}" fill-opacity=".06" filter="url(#glow)"/>'
br+=f'<circle cx="{gx}" cy="{gy}" r="{R}" fill="#1a1675" stroke="{LAV}" stroke-opacity=".25" stroke-width="2"/>'
for (x,y,z) in dots: br+=f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{1.2+1.6*z:.2f}" fill="{LAV}" fill-opacity="{0.15+0.45*z:.2f}"/>'
# meridians ring
br+=f'<ellipse cx="{gx}" cy="{gy}" rx="{R}" ry="{R*0.36}" fill="none" stroke="{ACC}" stroke-opacity=".35" stroke-width="2" stroke-dasharray="4 8"/>'
def chip(x,y,kind,col,w=150,h=96,rot=0):
    s=f'<g transform="translate({x} {y}) rotate({rot})" filter="url(#sh)"><rect x="{-w/2}" y="{-h/2}" width="{w}" height="{h}" rx="14" fill="{CREAM}"/>'
    if kind=="paper":  # newspaper masthead
        s+=f'<rect x="{-w*0.38}" y="{-h*0.3}" width="{w*0.76}" height="{h*0.16}" rx="2" fill="{INK}"/><rect x="{-w*0.38}" y="{-h*0.05}" width="{w*0.76}" height="3" fill="{col}"/>'
        for i in range(3): s+=f'<rect x="{-w*0.38+i*w*0.265}" y="{h*0.07}" width="{w*0.22}" height="{h*0.22}" rx="2" fill="#c9c6e0"/>'
    elif kind=="tv":
        s+=f'<rect x="{-w*0.28}" y="{-h*0.3}" width="{w*0.56}" height="{h*0.48}" rx="8" fill="{col}"/><path d="M-8 {-h*0.16}L12 {-h*0.06}L-8 {h*0.04}Z" fill="{CREAM}"/><rect x="{-w*0.14}" y="{h*0.26}" width="{w*0.28}" height="5" rx="2" fill="{INK}"/>'
    elif kind=="radio":
        for i,a in enumerate([10,22,34]): s+=f'<path d="M{-a} {-a*0.9}A{a*1.35} {a*1.35} 0 0 0 {-a} {a*0.9}" fill="none" stroke="{col}" stroke-width="6" stroke-linecap="round" transform="translate(-6 0)"/><path d="M{a} {-a*0.9}A{a*1.35} {a*1.35} 0 0 1 {a} {a*0.9}" fill="none" stroke="{col}" stroke-width="6" stroke-linecap="round" transform="translate(6 0)"/>'
        s+=f'<circle r="9" fill="{INK}"/>'
    elif kind=="mono":
        s+=f'<circle cx="{-w*0.22}" r="{h*0.28}" fill="{col}"/><rect x="{-w*0.02}" y="{-h*0.14}" width="{w*0.34}" height="{h*0.12}" rx="3" fill="{INK}"/><rect x="{-w*0.02}" y="{h*0.06}" width="{w*0.24}" height="{h*0.08}" rx="3" fill="#b9b6d6"/>'
    elif kind=="web":
        s+=f'<rect x="{-w*0.38}" y="{-h*0.32}" width="{w*0.76}" height="{h*0.64}" rx="6" fill="none" stroke="{INK}" stroke-width="4"/><rect x="{-w*0.38}" y="{-h*0.32}" width="{w*0.76}" height="{h*0.15}" fill="{INK}"/>'
        for i,c in enumerate([OR,ACC,LAV]): s+=f'<circle cx="{-w*0.32+i*9}" cy="{-h*0.245}" r="3" fill="{c}"/>'
        s+=f'<rect x="{-w*0.3}" y="{-h*0.05}" width="{w*0.25}" height="{h*0.28}" rx="2" fill="{col}"/><rect x="{-w*0.0}" y="{-h*0.05}" width="{w*0.3}" height="6" rx="2" fill="#b9b6d6"/><rect x="0" y="{h*0.08}" width="{w*0.24}" height="6" rx="2" fill="#b9b6d6"/>'
    elif kind=="mic":
        s+=f'<rect x="-13" y="{-h*0.34}" width="26" height="{h*0.42}" rx="13" fill="{col}"/><path d="M-24 0A24 24 0 0 0 24 0" fill="none" stroke="{INK}" stroke-width="5"/><rect x="-3" y="22" width="6" height="12" fill="{INK}"/>'
    elif kind=="search":  # investigative
        s+=f'<circle cx="-8" cy="-6" r="20" fill="none" stroke="{INK}" stroke-width="7"/><rect x="7" y="9" width="10" height="28" rx="5" fill="{col}" transform="rotate(-45 7 9)"/>'
    elif kind=="wire":  # agency: ticker
        s+=f'<rect x="{-w*0.38}" y="-14" width="{w*0.76}" height="28" rx="14" fill="{INK}"/><circle cx="{-w*0.3}" cy="0" r="6" fill="{col}"/>'
        for i in range(3): s+=f'<rect x="{-w*0.2+i*w*0.2}" y="-3" width="{w*0.14}" height="6" rx="3" fill="{LAV}"/>'
    return s+'</g>'
chips=[(170,140,"paper",OR,-5),(150,330,"tv",OR,4),(205,515,"radio",ACC,-3),(1030,130,"web",OR,5),(1060,320,"mono",ACC,-4),(1000,510,"search",OR,3),(600,66,"wire",ACC,0),(600,560,"mic",OR,0)]
for (x,y,k,c,r) in chips:
    ex,ey=gx+(x-gx)*0.42, gy+(y-gy)*0.42
    br+=f'<line x1="{x}" y1="{y}" x2="{ex:.0f}" y2="{ey:.0f}" stroke="{ACC}" stroke-opacity=".45" stroke-width="2" stroke-dasharray="2 7" stroke-linecap="round"/><circle cx="{ex:.0f}" cy="{ey:.0f}" r="6" fill="{ACC}"/>'
for (x,y,k,c,r) in chips:
    w,h=(190,56) if k=="wire" else (150,96)
    br+=chip(x,y,k,c,w,h,r)
open('/tmp/cov/brands.svg','w').write(f'<svg xmlns="http://www.w3.org/2000/svg" width="{W}" height="{H}" viewBox="0 0 {W} {H}">{br}</svg>')
