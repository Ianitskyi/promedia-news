// Колода «Вероніка Феншуй» / Media Tarot — малюнки 22 арканів у стилі нічного гравірування.
// Кожен сюжет малюється в локальних координатах вікна-арки 200×256; класи (.o, .f1, .f2…) задають стиль у index.html.
(function(){
const R2=n=>n.toFixed(1);
const rays=(cx,cy,r1,r2,n,a0=0,a1=360)=>{let d='';const full=(a1-a0)>=360;for(let i=0;i<n;i++){const a=(a0+(a1-a0)*i/(full?n:n-1))*Math.PI/180;d+=`M${R2(cx+Math.cos(a)*r1)} ${R2(cy+Math.sin(a)*r1)}L${R2(cx+Math.cos(a)*r2)} ${R2(cy+Math.sin(a)*r2)}`}return `<path class="ry" d="${d}"/>`};
const star=(cx,cy,r,n=8,k=.4,cls='f3')=>{let d='';for(let i=0;i<n*2;i++){const a=i/(n*2)*Math.PI*2-Math.PI/2,rr=i%2?r*k:r;d+=(i?'L':'M')+R2(cx+Math.cos(a)*rr)+' '+R2(cy+Math.sin(a)*rr)}return `<path class="${cls}" d="${d}Z"/>`};
const spk=(x,y,r)=>{x=+x;y=+y;r=+r;return `<path class="st" d="M${x} ${y-r}Q${x} ${y} ${x+r} ${y}Q${x} ${y} ${x} ${y+r}Q${x} ${y} ${x-r} ${y}Q${x} ${y} ${x} ${y-r}Z"/>`};
const sky=(list)=>list.map(a=>spk(...a)).join('');
const g=(x,y,s,r,inner)=>`<g transform="translate(${x} ${y})${r?` rotate(${r})`:''}${s!==1?` scale(${s})`:''}">${inner}</g>`;
// Фігури-силуети в мантіях (штрихування дає об'єм)
const fig=(x,y,s=1,o={})=>g(x,y,s,o.r||0,`
  ${o.cape?'<path class="f2" d="M-20 -20Q-30 20 -26 44H26Q30 20 20 -20Z"/>':''}
  <path class="${o.robe||'f2'}" d="M-7 -30Q-17 -27 -18 -8L-21 44H21L18 -8Q17 -27 7 -30Z"/>
  <path class="o" d="M-12 0Q0 6 12 0M-14 20Q0 26 14 20" stroke-width=".7"/>
  <path class="f1" d="M-5 -31Q0 -27 5 -31V-36H-5Z"/>
  <circle class="f1" cx="0" cy="-44" r="9.5"/>
  ${o.hair?'<path class="dk" d="M-10 -44Q-11 -56 0 -56Q11 -56 10 -44Q8 -52 0 -51Q-8 -52 -10 -44Z"/>':''}
  ${o.halo?'<circle class="o" cx="0" cy="-44" r="14" stroke-width=".8"/>':''}`);
const cloud=(x,y,s=1)=>g(x,y,s,0,`<path class="f1" d="M-30 6Q-34 -6 -22 -8Q-20 -20 -6 -16Q2 -26 14 -16Q28 -18 28 -4Q38 0 30 8Z"/><path class="o" d="M-20 2Q-8 -2 4 2M6 -6Q14 -9 20 -4" stroke-width=".7"/>`);
const mounts='<path class="sh" d="M0 210L30 176L52 194L84 150L112 186L140 160L170 192L200 170V256H0Z" opacity=".9"/>';
const ground=(y=222)=>`<path class="sh" d="M0 ${y}Q100 ${y-10} 200 ${y}V256H0Z"/><path class="o" d="M10 ${y+12}Q60 ${y+6} 110 ${y+12}M80 ${y+24}Q140 ${y+18} 190 ${y+24}" stroke-width=".7"/>`;
const water=(y=232)=>`<path class="wt" d="M0 ${y}Q50 ${y-6} 100 ${y}T200 ${y}V256H0Z"/><path class="o" d="M16 ${y+9}q18-4 36 0M110 ${y+13}q22-4 44 0M64 ${y+18}q14-3 28 0" stroke-width=".7"/>`;
const pillar=(x,w,cls,letter)=>`<path class="${cls}" d="M${x} 256V70H${x+w}V256Z"/><path class="f1" d="M${x-4} 70h${w+8}v-8h-${w+8}ZM${x-4} 256h${w+8}v-8h-${w+8}Z"/><path class="o" d="M${x+w*.3} 78V246M${x+w*.7} 78V246" stroke-width=".6"/>${letter?`<text x="${x+w/2}" y="96" text-anchor="middle" class="lt">${letter}</text>`:''}`;
// Медійні предмети
const I={
mic:(x,y,s=1,r=0)=>g(x,y,s,r,`<path class="o" d="M-10 -10Q-10 6 0 6Q10 6 10 -10M0 6V20" stroke-width="1.4"/><ellipse class="f2" cx="0" cy="21" rx="10" ry="3"/><rect class="f1" x="-7" y="-28" width="14" height="24" rx="7"/><path class="o" d="M-7 -21h14M-7 -16h14M-7 -11h14" stroke-width=".7"/>`),
cam:(x,y,s=1,r=0)=>g(x,y,s,r,`<rect class="f2" x="-24" y="-14" width="48" height="30" rx="4"/><rect class="f2" x="-14" y="-20" width="15" height="7"/><circle class="f1" cx="4" cy="1" r="12"/><circle class="sh" cx="4" cy="1" r="7"/><circle class="st" cx="1" cy="-2" r="1.8"/><circle class="f3" cx="-18" cy="-8" r="2"/>`),
quill:(x,y,s=1,r=0)=>g(x,y,s,r,`<path class="f1" d="M0 30Q-7 2 9 -30Q21 -6 0 30Z"/><path class="o" d="M0 30L8 -24M2 14l8-5M3 4l8-6M5 -7l7-6M6 -16l6-5" stroke-width=".7"/>`),
pen:(x,y,s=1,r=0)=>g(x,y,s,r,`<rect class="f3" x="-8" y="-52" width="16" height="36" rx="7"/><path class="o" d="M5 -48v28" stroke-width=".8"/><rect class="f1" x="-7" y="-18" width="14" height="52"/><path class="o" d="M-3 -12v40" stroke-width=".7"/><rect class="f3" x="-8" y="32" width="16" height="6"/><path class="f2" d="M-7 38H7L0 68Z"/><path class="o" d="M0 46V62" stroke-width=".8"/><circle class="o" cx="0" cy="45" r="1.4"/>`),
redpen:(x,y,s=1,r=0)=>g(x,y,s,r,`<rect class="rd" x="-4" y="-30" width="8" height="42" rx="2"/><path class="f1" d="M-4 12L0 24 4 12Z"/>`),
cup:(x,y,s=1,r=0)=>g(x,y,s,r,`<ellipse class="f1" cx="0" cy="12" rx="20" ry="4"/><path class="f1" d="M-15 -12H15V1Q15 12 0 12Q-15 12 -15 1Z"/><path class="o" d="M15 -8q11 0 11 7t-11 7M-5 -18q-5-7 0-13t0-13M4 -18q-5-7 0-13t0-13" stroke-width=".9"/>`),
laptop:(x,y,s=1,r=0)=>g(x,y,s,r,`<rect class="f2" x="-22" y="-18" width="44" height="28" rx="2"/><rect class="scr" x="-18" y="-14" width="36" height="20"/><path class="o" d="M-14 -9h18M-14 -4h24M-14 1h12" stroke-width=".7"/><path class="f1" d="M-28 10H28L23 16H-23Z"/>`),
phone:(x,y,s=1,r=0)=>g(x,y,s,r,`<rect class="dk" x="-8" y="-14" width="16" height="28" rx="3"/><rect class="scr" x="-6" y="-11" width="12" height="20" rx="1"/>`),
paper:(x,y,s=1,r=0)=>g(x,y,s,r,`<rect class="f1" x="-15" y="-20" width="30" height="40"/><path class="o" d="M-11 -15h22" stroke-width="2.4"/><path class="o" d="M-11 -8h10M-11 -4h10M-11 0h10M2 -8h9M2 -4h9M2 0h9M-11 6h22M-11 10h22M-11 14h16" stroke-width=".6"/>`),
monitor:(x,y,w=48,h=34)=>`<rect class="f2" x="${x}" y="${y}" width="${w}" height="${h}" rx="3"/><rect class="scr" x="${x+4}" y="${y+4}" width="${w-8}" height="${h-10}" rx="1.5"/>`,
clock:(x,y,r)=>`<circle class="f1" cx="${x}" cy="${y}" r="${r}"/><circle class="o" cx="${x}" cy="${y}" r="${r*.86}"/>${[...Array(12)].map((_,i)=>{const a=i*Math.PI/6,l=i%3?.1:.18;return `<path class="o" stroke-width="${i%3?.8:1.6}" d="M${R2(x+Math.sin(a)*r*.86)} ${R2(y-Math.cos(a)*r*.86)}L${R2(x+Math.sin(a)*r*(.86-l))} ${R2(y-Math.cos(a)*r*(.86-l))}"/>`}).join('')}`,
tower:(x,y,s=1)=>g(x,y,s,0,`<path class="o" stroke-width="1.6" d="M-22 70L0 -50L22 70M-18 50H18M-14 30H14M-10 10H10M-6 -10H6M-18 50L14 30M18 50L-14 30M-14 30L10 10M14 30L-10 10M-10 10L6 -10M10 10L-6 -10"/><circle class="f3" cx="0" cy="-54" r="5"/><path class="o" stroke-width="1" d="M-12 -66q-7 12 0 24M12 -66q7 12 0 24M-22 -74q-12 20 0 40M22 -74q12 20 0 40"/>`),
lamp:(x,y,s=1,r=0)=>g(x,y,s,r,`<path class="bm" d="M-10 -4L-46 90H46L10 -4Z"/><path class="f2" d="M-14 -18H14L10 -2H-10Z"/><rect class="dk" x="-15" y="-23" width="30" height="6"/>`),
tripod:(x,y,s=1)=>g(x,y,s,0,`<path class="o" stroke-width="1.6" d="M0 0L-16 40M0 0L16 40M0 0V40"/>`),
heads:(x,y,s=1)=>g(x,y,s,0,`<path class="o" stroke-width="2.4" d="M-13 0Q-13 -17 0 -17Q13 -17 13 0"/><rect class="f3" x="-17" y="-4" width="8" height="12" rx="3"/><rect class="f3" x="9" y="-4" width="8" height="12" rx="3"/>`),
heart:(x,y,s=1)=>g(x,y,s,0,`<path class="rd" d="M0 10C-14 1 -13 -11 -6 -11C-3 -11 0 -8 0 -6C0 -8 3 -11 6 -11C13 -11 14 1 0 10Z"/>`),
bubble:(x,y,s=1)=>g(x,y,s,0,`<path class="f1" d="M-16 -10H16V8H-4L-10 14V8H-16Z"/><path class="o" d="M-11 -4h22M-11 1h14" stroke-width=".7"/>`)
};
const inf=(x,y,k=1)=>`<path class="o" stroke-width="1.6" d="M${x} ${y}C${x-8*k} ${y-10*k} ${x-22*k} ${y-10*k} ${x-22*k} ${y}S${x-8*k} ${y+10*k} ${x} ${y} ${x+8*k} ${y-10*k} ${x+22*k} ${y} ${x+8*k} ${y+10*k} ${x} ${y}Z"/>`;
const corners=(a,b,c,d)=>`${cloud(34,82,.7)}${cloud(166,82,.7)}${cloud(30,224,.7)}${cloud(170,224,.7)}${a(34,68)}${b(166,68)}${c(30,212)}${d(170,212)}`;
const SKY1=[[22,22,2.8],[178,26,3.2],[150,70,1.8],[40,78,2.2],[14,130,1.8],[188,132,2]];

const ART=[
/*0 Стажер — алюзія: К. Д. Фрідріх, «Мандрівник над морем туману» (1818)*/()=>`${sky([[24,20,2.2],[66,12,1.6],[176,90,1.6]])}
  ${rays(156,48,20,60,32)}<circle class="f3" cx="156" cy="48" r="16"/><circle class="o" cx="156" cy="48" r="11" stroke-width=".7"/>
  <path class="sh" d="M0 150L22 128L40 142L66 112L90 144L118 120L140 140L168 116L200 138V180H0Z" opacity=".8"/>
  <path class="f1" d="M0 156Q16 146 34 152T70 150T108 156T146 148T182 154T200 150V196H0Z" opacity=".92"/>
  <path class="o" d="M8 164q14-5 28 0M60 160q16-5 32 0M120 162q18-5 36 0M24 178q20-6 40 0M100 176q20-6 40 0M150 184q16-5 32 0" stroke-width=".7"/>
  <path class="f1" d="M0 186Q30 176 60 184T120 182T200 186V214H0Z" opacity=".75"/>
  <path class="sh" d="M28 256L62 214L80 206L90 194L104 192L116 204L138 214L168 256Z"/>
  <path class="o" d="M70 230l10-8M120 222l8 10M96 210l-4 14" stroke-width=".7"/>
  <g transform="translate(100 178)">
    <path class="o" d="M-4 14L-7 30M4 14L6 30" stroke-width="3"/>
    <path class="dk" d="M-10 -24Q-17 -20 -17 -4L-19 16Q-9 22 0 20Q9 22 19 16L17 -4Q17 -20 10 -24Z"/>
    <path class="o" d="M-12 0q12 5 24 0" stroke-width=".7"/>
    <rect class="f2" x="-9" y="-22" width="18" height="20" rx="3"/><rect class="f1" x="-7" y="-14" width="14" height="6"/><text x="0" y="-9.6" text-anchor="middle" class="tiny">PRESS</text>
    <circle class="dk" cx="0" cy="-32" r="8"/><path class="f1" d="M-6 -36Q0 -42 6 -36Q4 -40 0 -40Q-4 -40 -6 -36Z"/>
    <path class="o" d="M16 -2L30 30" stroke-width="1.6"/>${I.cam(36,-10,.42,-10)}
  </g>`,
/*I Репортер — алюзія: статуя Свободи (1886): ручка замість смолоскипа, блокнот «2027» замість скрижалі*/()=>`${sky(SKY1)}
  ${inf(56,34,.7)}
  ${rays(132,30,12,50,28)}
  <g transform="translate(100 150)">
    <path class="f1" d="M10 -38L24 -100L32 -98L22 -36Z"/><circle class="f1" cx="28" cy="-102" r="5"/>
    ${I.pen(30,-128,.55)}
    <path class="f2" d="M-12 -40Q-24 -34 -24 -10L-28 44H28L22 -10Q20 -34 10 -40Z"/>
    <path class="o" d="M-18 -20Q-4 -10 16 -30M-22 6Q0 14 20 -4M-24 30Q0 38 24 24" stroke-width=".8"/>
    <path class="f1" d="M-22 -30L-36 -6L-30 -2L-16 -22Z"/>
    <g transform="translate(-34 -6) rotate(-12)"><rect class="f1" x="-9" y="-14" width="18" height="24"/><text x="0" y="1" text-anchor="middle" class="tab">2027</text></g>
    <path class="f1" d="M-6 -40Q0 -36 6 -40V-46H-6Z"/><circle class="f1" cx="0" cy="-54" r="9"/>
    ${[...Array(7)].map((_,k)=>{const a=(-160+k*23.3)*Math.PI/180;return `<path class="f3" d="M${R2(Math.cos(a)*8)} ${R2(-54+Math.sin(a)*8)}L${R2(Math.cos(a)*20)} ${R2(-54+Math.sin(a)*20)}L${R2(Math.cos(a+.12)*8)} ${R2(-54+Math.sin(a+.12)*8)}Z"/>`}).join('')}
  </g>
  <path class="f2" d="M50 194H150V204H50Z"/><path class="sh" d="M56 204H144V256H56Z"/><path class="o" d="M64 216H136M64 244H136" stroke-width=".7"/>
  ${I.cup(26,232,.7)}${I.mic(170,226,.7)}${I.cam(22,196,.5)}${I.quill(178,192,.6,10)}`,
/*II Телеведуча — алюзія: Леонардо, «Мона Ліза» (1503–1519): складені руки, звивиста дорога й річка позаду; колони B і J — від Верховної Жриці*/()=>`${sky([[100,10,2.2],[64,22,1.4],[136,22,1.4]])}
  <path class="sh" d="M30 128Q50 110 70 124T100 112T130 124T170 110V150H30Z" opacity=".8"/>
  <path class="wt" d="M40 150Q60 140 52 132Q46 124 66 120" stroke-width=".8"/>
  <path class="o" d="M150 150Q136 140 150 130T140 114" stroke-width="2" stroke-dasharray="4 3"/>
  ${pillar(10,24,'dk','B')}${pillar(166,24,'f1','J')}
  <path class="f2" d="M52 256L58 176Q62 150 100 146Q138 150 142 176L148 256Z"/>
  <path class="o" d="M70 172Q100 190 130 172M66 200q34 16 68 0" stroke-width=".7"/>
  <path class="dk" d="M74 152Q70 112 84 92Q100 76 116 92Q130 112 126 152Q118 146 116 130Q116 100 100 98Q84 100 84 130Q82 146 74 152Z"/>
  <ellipse class="f1" cx="100" cy="114" rx="14" ry="18"/>
  <path class="o" d="M94 112h3M103 112h3M96 124q4 3 8 0" stroke-width="1"/>
  <path class="f1" d="M92 132h16v12H92Z"/>
  <path class="f1" d="M68 214Q84 202 104 210Q124 204 136 214Q120 226 100 222Q80 226 68 214Z"/><path class="o" d="M84 208q6 6 2 12M118 208q-6 6-2 12" stroke-width=".7"/>
  <circle class="f3" cx="112" cy="160" r="2.6"/><path class="o" d="M112 162q8 20 -4 46" stroke-width=".7"/>
  <path class="f3" d="M88 72a12 12 0 0 0 24 0a9 9 0 0 1-24 0z"/>`,
/*III Головна редакторка — алюзія: Боттічеллі, «Народження Венери» (1485): мушля, хвилі, вітер; замість квітів падають лайки*/()=>`
  ${[...Array(12)].map((_,i)=>{const a=(200+i*140/11)*Math.PI/180;return spk(R2(100+Math.cos(a)*48),R2(70+Math.sin(a)*40),3.2)}).join('')}
  ${cloud(24,116,.6)}<path class="o" d="M40 112q14 2 26 10M40 120q14 4 24 12M38 128q12 4 20 12" stroke-width=".9" stroke-dasharray="3 3"/>
  ${I.heart(40,62,.7)}${I.heart(160,70,.6)}${I.heart(150,112,.55)}${I.heart(30,130,.5)}
  ${water(214)}
  ${(()=>{const n=11,pts=[...Array(n)].map((_,k)=>{const a=Math.PI*(1-k/(n-1));return [100+Math.cos(a)*58,236-Math.sin(a)*40]});let d=`M100 240L${R2(pts[0][0])} ${R2(pts[0][1])}`;for(let k=1;k<n;k++){const [x0,y0]=pts[k-1],[x1,y1]=pts[k],mx=(x0+x1)/2,my=(y0+y1)/2,dx=mx-100,dy=my-240,L=Math.hypot(dx,dy);d+=`Q${R2(mx+dx/L*7)} ${R2(my+dy/L*7)} ${R2(x1)} ${R2(y1)}`}d+='Z';return `<path class="f3" d="${d}"/>`+pts.slice(1,-1).map(([x,y])=>`<path d="M100 240L${R2(x)} ${R2(y)}" stroke="#7a5418" stroke-width="1" fill="none"/>`).join('')})()}<path class="f3" d="M92 238h16l-3 10h-10z"/>
  <g transform="translate(100 196)">
    <path class="f1" d="M-11 -76Q-20 -70 -18 -40Q-16 -16 -10 0H10Q16 -16 18 -40Q20 -70 11 -76Z"/>
    <path class="o" d="M-8 -50q8 6 16 0M-6 -26q6 4 12 0" stroke-width=".7"/>
    <path class="f3" d="M-10 -96Q-30 -90 -28 -60Q-26 -36 -16 -20Q-20 -50 -12 -70Q-4 -84 10 -90Z"/><path class="o" d="M-24 -84q-4 20 2 40M-18 -90q-6 24 2 50" stroke-width=".6"/>
    <circle class="f1" cx="0" cy="-90" r="9"/>
    ${I.redpen(16,-58,.8,25)}
  </g>`,
/*IV CEO медіа — алюзія: Енгр, «Наполеон на імператорському троні» (1806): фронтальна поза, круглий спинник, лаврова гілка*/()=>`${sky([[24,20,2.4],[176,22,2.6]])}
  ${mounts}
  <circle class="f3" cx="100" cy="118" r="62"/><circle class="dk" cx="100" cy="118" r="54"/>${[...Array(24)].map((_,k)=>{const a=k*15*Math.PI/180;return `<circle class="f3" cx="${R2(100+Math.cos(a)*58)}" cy="${R2(118+Math.sin(a)*58)}" r="1.8"/>`}).join('')}
  <path class="f2" d="M38 248V150Q38 134 54 134H146Q162 134 162 150V248Z"/>
  <g class="o" stroke-width="1.6"><path d="M50 140c-16 0-16 24 0 24c10 0 10-14 0-14"/><path d="M150 140c16 0 16 24 0 24c-10 0-10-14 0-14"/></g>
  ${fig(100,196,1.2,{robe:'f1'})}
  ${[...Array(7)].map((_,k)=>`<ellipse class="lf" cx="${R2(86+k*4.7)}" cy="${R2(136-Math.sin(k/6*Math.PI)*6)}" rx="2.4" ry="4.6" transform="rotate(${-60+k*20} ${R2(86+k*4.7)} ${R2(136-Math.sin(k/6*Math.PI)*6)})"/>`).join('')}
  ${I.redpen(74,160,1.3,-8)}
  <g transform="translate(126 170)"><circle class="f3" r="9"/><path class="o" d="M-9 0H9M0 -9Q5 0 0 9Q-5 0 0 -9" stroke-width=".7"/></g>
  ${I.paper(160,230,.7,10)}${I.paper(42,232,.6,-12)}`,
/*V Телевежа*/()=>`${sky(SKY1)}
  ${pillar(14,24,'f2')}${pillar(162,24,'f2')}
  ${I.tower(100,110,1.4)}
  ${g(100,226,1,0,`<g transform="rotate(35)"><circle class="f3" cx="0" cy="-34" r="7"/><path class="f3" d="M-2.5-27h5v40h-5zM2.5 6h7v5h-7z"/></g><g transform="rotate(-35)"><circle class="f1" cx="0" cy="-34" r="7"/><path class="f1" d="M-2.5-27h5v40h-5zM-2.5 6h-7v5h7z"/></g>`)}
  ${fig(52,236,.6)}${fig(148,236,.6)}
  <path class="f2" d="M40 248H160V256H40Z"/>`,
/*VI Закохані в новини — алюзія: Клімт, «Поцілунок» (1908): спільний золотий плащ із візерунком, квітучий луг; читають одну газету*/()=>`
  ${rays(100,30,16,40,24)}<circle class="f3" cx="100" cy="30" r="12"/><path class="o" d="M84 30H70M116 30H130" stroke-width="2"/><rect class="f1" x="62" y="25" width="9" height="10"/><rect class="f1" x="129" y="25" width="9" height="10"/>
  <path class="f2" d="M0 216Q100 196 200 216V256H0Z"/>${[...Array(26)].map((_,k)=>`<circle class="${k%3?'f3':'rd'}" cx="${R2(6+k*7.4)}" cy="${R2(224+(k*37%22))}" r="2.4"/>`).join('')}
  <path class="f3" d="M60 226Q50 150 70 96Q84 64 108 66Q136 70 142 110Q152 170 140 226Z"/>
  ${[[72,110],[78,140],[70,170],[80,196],[90,124],[88,160]].map(([x,y])=>`<rect class="dk" x="${x}" y="${y}" width="9" height="16"/>`).join('')}
  ${[[118,120],[128,146],[116,172],[130,196],[122,100]].map(([x,y])=>`<circle class="dk" cx="${x}" cy="${y}" r="6"/><circle class="f1" cx="${x}" cy="${y}" r="2.4"/>`).join('')}
  <circle class="f1" cx="92" cy="80" r="11"/><path class="dk" d="M80 80Q80 64 94 66Q106 68 104 78Q96 70 84 82Z"/>
  <circle class="f1" cx="112" cy="90" r="10"/><path class="f3" d="M102 90Q100 76 112 76Q124 78 122 88Q116 80 106 90Z"/>
  ${I.paper(102,120,.9,-6)}
  <path class="o" d="M98 72l-4-6M106 70l2-7M120 84l6-4" stroke-width=".9"/>`,
/*VII ПТС*/()=>`
  <path class="o" d="M30 22H170" stroke-width="1.4"/>${[42,66,90,110,134,158].map(x=>star(x,34,6,6,.42,'f3')).join('')}<path class="o" d="M30 22q70 30 140 0" stroke-width=".7"/>
  <path class="sh" d="M0 150h20v-20h14v20h18v-30h16v30h70v-26h16v26h20v-18h14v18h12V200H0Z" opacity=".9"/>
  <path class="f2" d="M22 120H140L172 156V200H22Z"/><path class="f1" d="M146 126L166 154H146Z"/>
  <rect class="f1" x="34" y="134" width="96" height="26"/><text x="82" y="152" text-anchor="middle" class="lv">LIVE</text>
  <path class="o" d="M60 120V102" stroke-width="1.6"/><path class="f1" d="M38 104a30 16 0 0 1 48 -20z"/><path class="o" d="M64 94l14-16" stroke-width="1.2"/>${spk(80,76,4)}
  <circle class="f1" cx="52" cy="204" r="15"/><circle class="sh" cx="52" cy="204" r="6"/><circle class="f1" cx="142" cy="204" r="15"/><circle class="sh" cx="142" cy="204" r="6"/>
  ${I.lamp(18,180,.55,-30)}${I.lamp(184,180,.55,30)}
  ${ground(220)}`,
/*VIII Голос ефіру*/()=>`${sky(SKY1)}
  <rect class="dk" x="62" y="14" width="76" height="20" rx="3"/><text x="100" y="28" text-anchor="middle" class="air">ON AIR</text>
  ${inf(100,50,.8)}
  ${rays(108,112,40,86,40)}
  <g transform="translate(108 112)"><path class="o" stroke-width="1.4" d="M-26 -16a26 26 0 0 0 52 0M0 10V96"/><rect class="f1" x="-17" y="-50" width="34" height="58" rx="17"/><path class="o" d="M-17 -38h34M-17 -30h34M-17 -22h34M-17 -14h34" stroke-width=".7"/><rect class="f3" x="-19" y="-24" width="38" height="5"/><ellipse class="f2" cx="0" cy="98" rx="22" ry="5"/></g>
  ${fig(50,196,1,{hair:true})}${I.heads(50,148,1.05)}
  <path class="o" d="M62 160Q80 150 90 132" stroke-width=".8" stroke-dasharray="2 3"/>
  ${ground(232)}`,
/*IX Розслідувач — алюзія: Діоген з ліхтарем удень шукає чесну людину; поруч його бочка*/()=>`
  ${rays(160,40,18,52,28)}<circle class="f3" cx="160" cy="40" r="14"/>
  ${[30,52,74].map(x=>`<path class="f1" d="M${x} 150V96h12v54z"/><path class="f1" d="M${x-3} 96h18v-6h-18z"/>`).join('')}<path class="f1" d="M24 90H96L60 72Z"/>
  <path class="sh" d="M0 210Q100 198 200 210V256H0Z"/>
  <g transform="translate(150 204) rotate(-8)"><ellipse class="f2" cx="0" cy="0" rx="34" ry="24"/><ellipse class="dk" cx="-30" cy="0" rx="6" ry="20"/><path class="o" d="M-18 -22v44M0 -24v48M18 -22v44" stroke-width=".8"/></g>
  ${fig(96,186,1.1,{cape:true})}
  <path class="f1" d="M88 152Q96 170 104 152Q100 160 96 160Q92 160 88 152Z"/>
  <path class="o" d="M120 110V230" stroke-width="2.6"/>
  ${rays(66,128,16,36,16)}<path class="f3" d="M56 118h20l-3 20H59Z"/><path class="o" d="M66 118V110M60 110h12M76 132L86 138" stroke-width="1.2"/>${star(66,128,6,6,.5,'f1')}
  ${I.paper(40,226,.5,-14)}`,
/*X Колесо Фортуни — алюзія: Майбрідж, «Кінь у русі» (1878): кадри скачущого коня на плівці навколо бобіни*/()=>`
  ${corners((x,y)=>I.cam(x,y,.42),(x,y)=>I.mic(x,y+4,.5),(x,y)=>I.quill(x,y,.45,-30),(x,y)=>I.laptop(x,y+2,.45))}
  <circle class="dk" cx="100" cy="124" r="82" style="stroke:#e2c27a;stroke-width:1.2"/><circle class="dk" cx="100" cy="124" r="60" style="stroke:#e2c27a;stroke-width:1.2"/>
  ${[...Array(10)].map((_,k)=>{const a=k*36;const rad=a*Math.PI/180,x=100+Math.cos(rad)*71,y=124+Math.sin(rad)*71;const legs=['M-6 3l-3 6M-2 3l1 6M5 3l3 6M8 2l4 5','M-6 3l-6 4M-2 3l-3 6M5 3l5 5M8 2l6 2','M-6 3l2 6M-2 3l-2 6M5 3l-2 6M8 2l-1 6','M-6 3l-7 1M-2 3l-6 3M5 3l7 3M8 2l7 0'][k%4];return `<g transform="translate(${R2(x)} ${R2(y)}) rotate(${a+90})"><rect class="f1" x="-14" y="-10" width="28" height="20"/><g transform="scale(.9)"><path class="dk" d="M-9 -2Q-8 -6 0 -5Q6 -6 9 -4L12 -9L15 -7L12 -2Q10 3 8 3H-6Q-10 2 -9 -2Z" style="stroke:none"/><path d="${legs}" stroke="#0b1230" stroke-width="1.3" fill="none"/><path d="M-9 -2L-13 2" stroke="#0b1230" stroke-width="1.2"/></g></g>`}).join('')}
  ${[...Array(40)].map((_,k)=>{const a=k*9*Math.PI/180;return `<rect class="f1" x="${R2(100+Math.cos(a)*85-1.5)}" y="${R2(124+Math.sin(a)*85-1.5)}" width="3" height="3"/>`}).join('')}
  <circle class="f3" cx="100" cy="124" r="44"/><circle class="dk" cx="100" cy="124" r="40"/>
  ${[0,1,2,3,4].map(k=>{const a=k*72*Math.PI/180-Math.PI/2;return `<circle class="sh" cx="${R2(100+Math.cos(a)*22)}" cy="${R2(124+Math.sin(a)*22)}" r="10"/>`}).join('')}<circle class="f3" cx="100" cy="124" r="6"/>
  <text x="100" y="40" text-anchor="middle" class="lt">T</text><text x="190" y="128" text-anchor="middle" class="lt">A</text><text x="100" y="220" text-anchor="middle" class="lt">R</text><text x="10" y="128" text-anchor="middle" class="lt">O</text>`,
/*XI Фактчек — алюзія: Феміда з пов'язкою на очах; фактчекерка підняла пов'язку й дивиться в лупу*/()=>`
  <path class="f2" d="M30 40H170V240H30Z" opacity=".8"/>${pillar(10,22,'dk')}${pillar(168,22,'dk')}
  <g transform="translate(100 204)">
    <path class="f1" d="M-12 -86Q-26 -80 -26 -52L-30 40H30L26 -52Q26 -80 12 -86Z"/><path class="o" d="M-18 -60Q0 -48 18 -60M-22 -20Q0 -8 22 -20M-26 16Q0 28 26 16" stroke-width=".7"/>
    <path class="f1" d="M-6 -86Q0 -82 6 -86V-92H-6Z"/><circle class="f1" cx="0" cy="-100" r="10"/>
    <path class="f3" d="M-11 -104H11V-98H-11Z" transform="rotate(-14 0 -101)"/><path class="f3" d="M8 -106q8 -8 16 -4q-6 2 -8 8z"/>
    <circle class="dk" cx="-4" cy="-100" r="1.6"/>
  </g>
  <path class="o" stroke-width="1.6" d="M40 120H116M78 104V120"/><path class="o" d="M48 120l-14 30h28zM108 120l-14 30h28z"/>
  <path class="f3" d="M34 150q14 10 28 0z"/><path class="f3" d="M94 150q14 10 28 0z"/>
  ${I.paper(48,140,.34)}<path class="o" d="M43 137l3 3 6-7" stroke="#2f8f5b" stroke-width="2"/>
  <g transform="translate(108 140)"><rect class="f1" x="-6" y="-7" width="12" height="14"/><path class="o" d="M-4-4l8 8M4-4l-8 8" stroke="#c0392b" stroke-width="1.6"/></g>
  ${I.pen(140,118,.5,20)}
  <g transform="translate(130 92)"><circle class="f1" r="9"/><circle class="scr" r="6.5"/><path class="o" d="M-6 6L-14 14" stroke-width="3.4"/></g>
  <path class="f2" d="M40 248H160V256H40Z"/>`,
/*XII Втомлений — алюзія: Гойя, «Сон розуму породжує чудовиськ» (1799): сплячий за столом, над ним сови й кажани*/(lang)=>`
  ${[[150,40],[176,74],[128,60],[160,104]].map(([x,y],k)=>`<g transform="translate(${x} ${y}) scale(${k%2?.8:1})"><ellipse class="f2" cx="0" cy="4" rx="9" ry="12"/><path class="f2" d="M-9 -4L-6 -14L-2 -6H2L6 -14L9 -4Z"/><circle class="f1" cx="-4" cy="-2" r="3.2"/><circle class="f1" cx="4" cy="-2" r="3.2"/><circle class="dk" cx="-4" cy="-2" r="1.2"/><circle class="dk" cx="4" cy="-2" r="1.2"/><path class="f3" d="M-1 2L0 5L1 2Z"/></g>`).join('')}
  ${[[60,40],[96,26],[40,80],[110,90]].map(([x,y])=>`<path class="dk" d="M${x} ${y}q-8-8-18-4q6 2 6 8q-6-2-10 2q8 0 10 4q4-6 12-10q8 4 12 10q2-4 10-4q-4-4-10-2q0-6 6-8q-10-4-18 4z" style="stroke:#e2c27a;stroke-width:.8"/>`).join('')}
  <path class="f2" d="M14 196H186V206H14Z"/><path class="sh" d="M24 206H176V256H24Z"/>
  <rect class="dk" x="58" y="218" width="84" height="22" style="stroke:#e2c27a"/><text x="100" y="228" text-anchor="middle" class="cap">${lang==='en'?'The sleep of the newsroom':'Сон редакції'}</text><text x="100" y="236.5" text-anchor="middle" class="cap">${lang==='en'?'produces fakes':'народжує фейки'}</text>
  ${I.laptop(146,180,.95)}
  <path class="f2" d="M54 196Q52 160 74 152Q96 148 104 166L110 196Z"/><path class="f1" d="M56 180Q70 164 104 174Q110 184 106 194H58Z"/><circle class="f1" cx="78" cy="160" r="12"/><path class="dk" d="M66 156Q68 142 82 144Q92 146 90 156Q82 150 66 156Z"/>
  <path class="f1" d="M28 196q2-14 14-16q6-6 10 2q4 8-2 14z"/><path class="o" d="M34 186l-3-6M44 182l3-6" stroke-width=".8"/>
  ${I.cup(178,190,.45)}`,
/*XIII Дедлайн*/()=>`${sky([[30,24,2.6],[170,30,3],[100,14,2],[64,60,2],[140,58,2.2]])}
  ${rays(100,212,58,108,25,180,360)}
  ${I.clock(100,212,52)}<path class="o" stroke-width="3" d="M100 212L97 184"/><path class="o" stroke-width="2" d="M100 212L100 172"/><circle class="f3" cx="100" cy="212" r="4"/>
  <path class="sh" d="M0 224Q100 212 200 224V256H0Z"/><path class="wt" d="M86 256Q92 240 100 226Q108 240 114 256Z"/>
  <path class="f2" d="M6 256V128H44V256Z"/><path class="f2" d="M2 128h46v-10h-7v6h-6v-6h-7v6h-6v-6h-7v6h-6v-6H2Z"/><path class="dk" d="M18 168a7 7 0 0 1 14 0v14H18Z"/><path class="dk" d="M18 206a7 7 0 0 1 14 0v14H18Z"/>
  <path class="f2" d="M156 256V128H194V256Z"/><path class="f2" d="M152 128h46v-10h-7v6h-6v-6h-7v6h-6v-6h-7v6h-6v-6h-7Z"/><path class="dk" d="M168 168a7 7 0 0 1 14 0v14h-14Z"/><path class="dk" d="M168 206a7 7 0 0 1 14 0v14h-14Z"/>
  <path class="o" stroke-width="2.4" d="M64 34V126"/><circle class="f3" cx="64" cy="32" r="3.5"/>
  <path class="dk" d="M65 38H126L116 56L126 74H65Z"/><path class="f1" d="M86 46h16l-8 10 8 10H86l8-10Z"/>`,
/*XIV Тайм-менеджмент — алюзія: Вермеєр, «Молочниця» (бл. 1658): світло з вікна, жінка переливає — тут каву з джезви в горнятко; годинник на стіні*/()=>`
  <path class="f2" d="M0 0H200V256H0Z" opacity=".55"/>
  <path class="f1" d="M10 30H62V140H10Z"/><path class="o" d="M36 30V140M10 66H62M10 102H62" stroke-width="1"/>${[[14,34],[40,34],[14,70],[40,70],[14,106],[40,106]].map(([x,y])=>`<path class="o" d="M${x} ${y+14}L${x+18} ${y+4}" stroke-width=".5"/>`).join('')}
  <path class="bm" d="M62 40L150 120L150 220L62 140Z"/>
  ${I.clock(160,52,16)}<path class="o" d="M160 52V42M160 52L168 56" stroke-width="1.6"/>
  <path class="f2" d="M10 200H190V210H10Z"/><path class="sh" d="M16 210H184V256H16Z"/>
  <g transform="translate(104 196)">
    <path class="f2" d="M-20 -60Q-30 -54 -30 -30L-34 4H34L28 -30Q26 -54 16 -60Z"/>
    <path class="f1" d="M-18 -40Q-20 -10 -16 4H18Q22 -12 18 -40Q0 -34 -18 -40Z"/>
    <path class="f1" d="M-8 -60Q0 -56 8 -60V-66H-8Z"/><circle class="f1" cx="0" cy="-76" r="10"/><path class="f1" d="M-12 -80Q-10 -94 2 -92Q14 -90 12 -78Q4 -88 -12 -80Z"/>
    <path class="f1" d="M-26 -44L-44 -30L-40 -24L-20 -36Z"/>
  </g>
  <g transform="translate(58 166) rotate(-36)"><path class="f3" d="M-8 -10H8L10 10H-10Z"/><path class="o" d="M8 -6H22" stroke-width="2"/></g>
  <path class="o" d="M48 170Q46 186 50 190" stroke="#6b3a1a" stroke-width="2.6"/>
  ${I.cup(52,196,.6)}
  <path class="f1" d="M130 196q4-12 22-10q10 2 10 10z"/><path class="o" d="M136 192q8-4 18 0" stroke-width=".7"/>
  ${I.paper(176,190,.4,8)}`,
/*XV Штучний інтелект — алюзія: Мікеланджело, «Створення Адама» (1512): людська рука й рука машини майже торкаються; ріжки на екрані — від Диявола*/()=>`${sky([[30,24,2],[170,200,2.2],[100,16,1.6]])}
  ${cloud(150,70,2)}
  <rect class="dk" x="122" y="34" width="56" height="44" rx="7" style="stroke:#e2c27a"/><rect class="scr" x="128" y="40" width="44" height="32" rx="3"/>
  <circle class="f1" cx="142" cy="54" r="4"/><circle class="f1" cx="158" cy="54" r="4"/><path class="o" d="M142 64q8 5 16 0" stroke-width="1.2"/>
  <path class="f3" d="M128 36L122 20L136 32ZM172 36L178 20L164 32Z"/>
  <path class="f2" d="M126 84L96 112L104 120L134 94Z"/><path class="o" d="M110 96h6M104 104h6" stroke-width=".7"/>
  <path class="f1" d="M96 112L88 116L86 120L92 119L98 120Z"/>
  ${spk(82,124,7)}
  <path class="sh" d="M0 256V178Q40 160 80 172Q120 186 150 200L200 214V256Z"/>
  <g transform="translate(40 168)">
    <path class="f1" d="M-14 -6Q-4 -18 18 -14Q32 -10 36 4L6 14Q-12 10 -14 -6Z"/>
    <path class="f1" d="M22 -12L52 -40L58 -36L30 -6Z"/><path class="f1" d="M52 -40L66 -46L68 -42L58 -36Z"/>
    <circle class="f1" cx="-16" cy="-16" r="9"/><path class="dk" d="M-24 -18Q-22 -30 -12 -28Q-6 -26 -8 -20Q-16 -24 -24 -18Z"/>
    <path class="o" d="M0 -4q12 6 24 0" stroke-width=".7"/>
  </g>
  ${I.bubble(30,100,.8)}${I.bubble(176,124,.7)}`,
/*XVI Breaking — алюзія: Хокусай, «Велика хвиля в Канаґаві» (бл. 1831): гребінь хвилі з газет, човен з репортерами; удалині вежа з BREAKING і блискавкою*/()=>`${sky([[30,20,2],[60,40,1.6],[100,12,1.8]])}
  <path class="f3" d="M168 30L156 54h9L150 82l24-32h-10L176 30z"/>
  <path class="f1" d="M150 160V86H178V160Z"/><rect class="rd" x="144" y="104" width="40" height="11"/><text x="164" y="112.5" text-anchor="middle" class="bk2">BREAKING</text>
  <path class="f3" d="M144 80l6-10 6 6 6-10 6 10 6-6 6 10z" transform="rotate(-24 162 78) translate(8 -8)"/>
  <path class="sh" d="M120 160L150 136L176 160Z" opacity=".8"/>
  <path class="wt" d="M0 256V168Q30 150 52 116Q70 82 104 70Q138 62 150 84Q124 76 108 92Q96 106 112 118Q128 126 120 140Q110 132 98 142Q80 160 96 190Q120 220 200 210V256Z"/>
  <path class="o" d="M20 200Q40 170 58 140M34 216Q56 186 74 150M56 232Q74 206 86 176M12 182Q28 160 42 132" stroke-width=".8"/>
  ${[[106,72,-20],[122,66,-5],[138,70,14],[148,82,40],[96,80,-40],[112,90,-60]].map(([x,y,r])=>`<g transform="translate(${x} ${y}) rotate(${r})"><rect class="f1" x="-6" y="-8" width="12" height="16"/><path class="o" d="M-4 -5h8M-4 -1h8M-4 3h6" stroke-width=".5"/></g>`).join('')}
  <path class="f2" d="M118 210Q150 202 186 212L178 222H126Z"/>${fig(140,204,.32)}${fig(156,206,.32)}${fig(170,207,.32)}`,
/*XVII Зірка — алюзія: Ван Гог, «Зоряна ніч» (1889): закручене небо, кипарис, місяць; замість вікон містечка — монітори*/()=>`
  ${[[60,60,18],[120,40,14],[150,90,12]].map(([x,y,r])=>`<path class="o" d="M${x-r} ${y}a${r} ${r} 0 1 1 ${r} ${r}a${r*.6} ${r*.6} 0 1 1 ${-r*.6} ${-r*.6}" stroke-width="1"/>`).join('')}
  <path class="o" d="M0 110Q40 90 70 110T140 100T200 112M0 126Q50 104 90 124T200 128" stroke-width=".8"/>
  ${[[100,66,24],[30,30,8],[172,28,9],[20,92,6],[176,140,7],[136,128,6]].map(([x,y,r])=>`<circle class="o" cx="${x}" cy="${y}" r="${r*1.8}" stroke-width=".7"/><circle class="o" cx="${x}" cy="${y}" r="${r*1.35}" stroke-width=".5"/>${star(x,y,r,8,.42,r>20?'f3':'f1')}`).join('')}
  <path class="f3" d="M190 30a14 14 0 1 1-12-20a10 10 0 0 0 12 20z"/>
  ${[0,1,2].map(c=>[0,1].map(r=>{const x=58+c*46,y=164+r*34;return I.monitor(x,y,40,28)+star(x+20,y+12,5,8,.4,'st')}).join('')).join('')}
  <path class="f2" d="M60 230h134v5H60Z"/>
  <path class="sh" d="M30 256Q18 200 26 150Q32 110 38 84Q44 112 50 150Q58 200 48 256Z"/><path class="o" d="M36 100q-6 30 0 60M42 120q4 30 0 60M32 180q6 30 0 60" stroke-width=".7"/>
  ${water(240)}`,
/*XVIII Місяць — алюзія: Мельєс, «Подорож на Місяць» (1902): у око місяцю влетіла кінокамера; студійні лампи, стежка, камери на штативах*/()=>`${sky([[20,20,2],[180,24,2.4],[40,70,1.6],[160,74,1.8]])}
  ${rays(100,58,36,54,28)}<circle class="f3" cx="100" cy="58" r="34"/>
  <path class="o" d="M84 46q5-4 10 0M92 70q8 6 18 0M100 54v8" stroke-width="1.4" stroke="#0b1230"/>
  <circle class="dk" cx="89" cy="50" r="2.4"/>
  <g transform="translate(116 46) rotate(30)">${I.cam(0,0,.5)}</g><path class="o" d="M112 40l-8-6M120 38l2-9M124 48l8-3" stroke-width="1" stroke="#0b1230"/>
  ${[70,92,110,130].map((x,i)=>`<path class="f3" d="M${x} ${100+i%2*8}q3 6 0 9q-3-3 0-9z"/>`).join('')}
  ${I.lamp(24,100,.85,12)}${I.lamp(176,100,.85,-12)}
  <path class="o" d="M100 250Q86 220 104 196T96 140" stroke-width="2.4" stroke-dasharray="6 5"/>
  ${I.cam(56,176,.55,-18)}${I.tripod(56,186,.8)}${I.cam(144,176,.55,18)}${I.tripod(144,186,.8)}
  ${water(232)}`,
/*XIX Сонце*/()=>`${rays(100,66,44,98,40)}
  <circle class="f3" cx="100" cy="66" r="42"/><circle class="o" cx="100" cy="66" r="34" stroke-width=".7"/>
  <circle class="dk" cx="86" cy="60" r="3.6"/><circle class="dk" cx="114" cy="60" r="3.6"/><path d="M84 78q16 12 32 0M100 62v8" fill="none" stroke="#0b1230" stroke-width="2" stroke-linecap="round"/>
  ${I.mic(26,140,.9)}${I.mic(56,136,.8,-8)}${I.mic(144,136,.8,8)}${I.mic(174,140,.9)}
  ${[0,1,2,3].map(r=>[0,1,2,3,4,5,6].map(c=>{const x=c*30-(r%2)*15,y=160+r*24;return `<rect class="f1" x="${x}" y="${y}" width="30" height="24"/><path class="o" d="M${x+4} ${y+5}h22" stroke-width="1.6"/><path class="o" d="M${x+4} ${y+10}h10M${x+4} ${y+14}h10M${x+4} ${y+18}h10M${x+16} ${y+10}h10M${x+16} ${y+14}h10M${x+16} ${y+18}h10" stroke-width=".5"/>`}).join('')).join('')}`,
/*XX Суд*/()=>`
  ${rays(100,40,14,120,40,10,170)}
  ${cloud(100,70,1.8)}${cloud(48,64,1)}${cloud(152,64,1)}
  <circle class="f1" cx="100" cy="30" r="11"/><path class="f1" d="M88 44Q100 36 112 44L108 64H92Z"/><path class="f1" d="M88 46L60 22 70 58ZM112 46L140 22 130 58Z"/>
  <g transform="translate(108 52) rotate(30)"><path class="f3" d="M-3 0H3L10 52H-10Z"/><path class="f3" d="M-16 52Q0 46 16 52Q0 62 -16 52Z"/></g>
  <g transform="translate(124 92)"><rect class="f1" x="0" y="0" width="22" height="16"/><path class="o" d="M11 2V14M4 8H18" stroke="#c0392b" stroke-width="2"/></g>
  ${mounts}
  ${I.laptop(46,222,1)}${I.laptop(154,222,1)}${I.laptop(100,236,.9)}
  ${fig(46,200,.6,{hair:true})}${fig(154,200,.6)}${fig(100,214,.55)}
  <path class="o" d="M30 176l-6-8M62 176l6-8M138 176l-6-8M170 176l6-8" stroke-width=".9"/>`,
/*XXI Світ — алюзія: Леонардо, «Вітрувіанська людина» (бл. 1490): коло і квадрат, руки в двох положеннях; у руках ручка й мікрофон*/()=>`
  ${corners((x,y)=>I.cam(x,y,.42),(x,y)=>I.mic(x,y+4,.5),(x,y)=>I.quill(x,y,.45,-30),(x,y)=>I.laptop(x,y+2,.45))}
  <ellipse class="o" cx="100" cy="128" rx="58" ry="58" stroke-width="10" stroke="#2a4a2a"/>
  ${[...Array(30)].map((_,k)=>{const a=k*Math.PI*2/30,x=100+Math.cos(a)*58,y=128+Math.sin(a)*58,ang=a*180/Math.PI+90;return `<ellipse class="lf" cx="${R2(x)}" cy="${R2(y)}" rx="4" ry="8" transform="rotate(${R2(ang+30)} ${R2(x)} ${R2(y)})"/>`}).join('')}
  <path class="rd" d="M92 62l8 6 8-6-4 10 4 10-8-6-8 6 4-10z"/>
  <rect class="o" x="54" y="86" width="92" height="92" stroke-width=".9"/><circle class="o" cx="100" cy="128" r="48" stroke-width=".9"/>
  <g transform="translate(100 128)">
    <path class="o" d="M-46 -14L46 -14" stroke-width="5" stroke="#f1e0b2"/><path class="o" d="M-40 -34L0 -14L40 -34" stroke-width="4" stroke="#f1e0b2" opacity=".55"/>
    <path class="o" d="M-6 30L-10 50M6 30L10 50" stroke-width="5" stroke="#f1e0b2"/><path class="o" d="M-6 30L-30 46M6 30L30 46" stroke-width="4" stroke="#f1e0b2" opacity=".55"/>
    <path class="f1" d="M-10 -20H10L8 32H-8Z"/><circle class="f1" cx="0" cy="-30" r="9"/><path class="dk" d="M-9 -32Q-8 -42 0 -42Q8 -42 9 -32Q4 -38 0 -38Q-4 -38 -9 -32Z"/>
    ${I.pen(-50,-30,.28,-90)}${I.mic(52,-18,.4)}
  </g>`

];

// Зворот: об'єктив-діафрагма в центрі, медійні знаки по колу, REC угорі, рівень звуку внизу
const BACK=(title)=>{
  const ring=[...Array(60)].map((_,k)=>{const a=k*6*Math.PI/180,l=k%5?5:10;return `<path d="M${R2(130+Math.cos(a)*92)} ${R2(222+Math.sin(a)*92)}L${R2(130+Math.cos(a)*(92-l))} ${R2(222+Math.sin(a)*(92-l))}" stroke="#e2c27a" stroke-width="${k%5?.6:1.2}"/>`}).join('');
  const blades=[...Array(8)].map((_,k)=>`<path d="M0 -58L22 -30L-6 -24Z" transform="rotate(${k*45})" fill="url(#hatchB)" stroke="#e2c27a" stroke-width="1"/>`).join('');
  const icons=[I.mic,I.cam,I.quill,I.laptop,I.phone,I.paper,(x,y,s)=>g(x,y,s,0,'<path class="o" stroke-width="1.6" d="M-10 16L0 -14L10 16M-6 4H6"/><path class="o" d="M-8 -20q-5 6 0 12M8 -20q5 6 0 12"/>'),I.cup];
  const ic=icons.map((f,k)=>{const a=(k*45-90)*Math.PI/180;return f(R2(130+Math.cos(a)*112),R2(222+Math.sin(a)*112),.42,0)}).join('');
  const bars=[4,9,14,8,18,12,22,16,10,20,13,7,15,9,5];
  return `<rect width="260" height="440" fill="#0b1230"/><rect width="260" height="440" fill="url(#dotsB)"/>
  <rect x="9" y="9" width="242" height="422" rx="9" fill="none" stroke="#e2c27a" stroke-width="1.4"/><rect x="14" y="14" width="232" height="412" rx="6" fill="none" stroke="#e2c27a" stroke-width=".6"/>
  ${[[24,24],[236,24],[24,416],[236,416]].map(([x,y])=>`<path fill="#e2c27a" d="M${x} ${y-7}Q${x} ${y} ${x+7} ${y}Q${x} ${y} ${x} ${y+7}Q${x} ${y} ${x-7} ${y}Q${x} ${y} ${x} ${y-7}Z"/>`).join('')}
  <circle cx="98" cy="46" r="5" fill="#d64545"/><text x="108" y="51" font-family="Cormorant SC,serif" font-weight="600" font-size="15" fill="#e2c27a">REC</text>
  <text x="196" y="51" text-anchor="end" font-family="Cormorant SC,serif" font-weight="600" font-size="15" fill="#e2c27a">2027</text>
  <text x="130" y="84" text-anchor="middle" font-family="Cormorant SC,serif" font-weight="600" font-size="20" fill="#e2c27a">${title}</text>
  <path d="M50 94H210" stroke="#e2c27a" stroke-width=".6"/>
  <g class="bk-ic">${ic}</g>
  <circle cx="130" cy="222" r="96" fill="none" stroke="#e2c27a" stroke-width="1.2"/>${ring}
  <circle cx="130" cy="222" r="78" fill="#0b1230" stroke="#e2c27a" stroke-width="1"/>
  <g transform="translate(130 222)">${blades}<circle r="22" fill="#060a1c" stroke="#e2c27a" stroke-width="1.2"/><circle cx="-7" cy="-7" r="4" fill="#f1e0b2" opacity=".7"/>${star(0,0,9,8,.4,'f3')}</g>
  <path d="M50 352H210" stroke="#e2c27a" stroke-width=".6"/>
  ${bars.map((h,k)=>`<rect x="${58+k*10}" y="${392-h}" width="5" height="${h}" fill="#e2c27a" opacity="${.45+h/44}"/>`).join('')}
  <path d="M54 396H206" stroke="#e2c27a" stroke-width=".8"/>`;
};
window.TAROT_ART={ART,BACK};
})();
