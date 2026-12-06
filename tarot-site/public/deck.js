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
/*0 Стажер*/()=>`${sky([[30,30,2.4],[70,16,1.6],[120,40,1.8],[16,90,1.6]])}
  ${rays(158,46,22,58,30)}<circle class="f3" cx="158" cy="46" r="18"/><circle class="o" cx="158" cy="46" r="13" stroke-width=".7"/>
  ${mounts}
  <path class="sh" d="M0 256V166Q20 160 44 168Q70 172 86 190L98 256Z"/><path class="o" d="M10 182Q30 178 48 186M20 204Q44 200 62 210" stroke-width=".7"/>
  ${fig(110,186,1,{hair:true})}
  <path class="o" stroke-width="1.6" d="M118 160L160 112"/>${I.cam(166,108,.52,-12)}
  <rect class="f1" x="102" y="164" width="16" height="10" rx="1.5"/><text x="110" y="171.5" text-anchor="middle" class="tiny">PRESS</text><path class="o" d="M104 164L110 152 116 164" stroke-width=".6"/>
  ${spk(88,150,5)}<path class="o" d="M90 160L100 168" stroke-width=".8"/>
  ${I.quill(70,220,.4,-60)}`,
/*I Репортер*/()=>`${sky(SKY1)}
  ${inf(100,28)}
  ${rays(100,108,34,96,32)}
  ${I.pen(100,104,1)}
  <path class="f2" d="M4 194H196V203H4Z"/><path class="sh" d="M10 203H190V240H10Z"/><path class="o" d="M10 240q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0q8 8 16 0" stroke-width=".8"/>
  ${I.cup(40,182,.9)}
  ${I.mic(86,174,.85)}
  ${I.cam(146,178,.85)}
  <path class="sh" d="M174 194h18l-2-12h-14z"/>${I.quill(184,158,.9,8)}
  <path class="f1" d="M54 194l6-6h22l-2 6z"/>`,
/*II Телеведуча*/()=>`${sky([[100,14,2.4],[60,24,1.6],[140,24,1.6]])}
  <path class="f2" d="M34 60H166V230H34Z" opacity=".85"/>
  ${[50,70,90,110,130,150].map((x,i)=>[80,110,140,170,200].map((y,j)=>`<rect class="scr" x="${x-6}" y="${y-5+(i%2)*8}" width="12" height="9" rx="1"/>`).join('')).join('')}
  ${pillar(16,26,'dk','B')}${pillar(158,26,'f1','J')}
  <g transform="translate(100 0)"><circle class="f1" cx="0" cy="58" r="8"/><path class="f3" d="M-16 58a12 12 0 0 1 10-12a9 9 0 0 0 0 24a12 12 0 0 1-10-12zM16 58a12 12 0 0 0-10-12a9 9 0 0 1 0 24a12 12 0 0 0 10-12z"/></g>
  ${fig(100,150,1.15,{hair:true,robe:'f1',cape:true})}
  ${I.mic(122,150,.6,15)}
  <path class="f3" d="M70 236a30 12 0 0 0 60 0a24 8 0 0 1-60 0z"/>
  <path class="f2" d="M40 248H160V256H40Z"/>`,
/*III Головна редакторка*/()=>`
  ${[...Array(12)].map((_,i)=>{const a=(200+i*140/11)*Math.PI/180;return spk(R2(100+Math.cos(a)*44),R2(76+Math.sin(a)*44),3.4)}).join('')}
  
  <path class="f2" d="M56 228V120Q56 102 74 102H126Q144 102 144 120V228Z"/>
  ${fig(100,190,1.1,{hair:true,robe:'f1'})}
  <path class="o" d="M80 200H120" stroke-width=".8"/>
  <g transform="translate(150 196)"><path class="f3" d="M-16 -20H16V6Q16 20 0 26Q-16 20 -16 6Z"/>${I.heart(0,0,1.2)}</g>
  ${[...Array(5)].map((_,i)=>`<ellipse class="f3" cx="38" cy="${230-i*6}" rx="14" ry="4"/>`).join('')}<ellipse class="f3" cx="22" cy="236" rx="12" ry="4"/>
  ${[18,34,166,182,150].map((x,i)=>I.quill(x,236,.55,(i%2?8:-8))).join('')}
  ${ground(240)}`,
/*IV CEO медіа*/()=>`${sky([[24,20,2.4],[176,22,2.6]])}
  ${mounts}
  <path class="f2" d="M34 244V84Q34 64 54 64H146Q166 64 166 84V244Z"/><path class="o" d="M44 100H156M44 230H156" stroke-width=".7"/>
  <g class="o" stroke-width="1.6"><path d="M54 70c-18 0-18 26 0 26c10 0 10-14 0-14"/><path d="M146 70c18 0 18 26 0 26c-10 0-10-14 0-14"/></g>
  ${fig(100,190,1.15,{robe:'f1'})}
  ${I.redpen(76,150,1.2,-10)}
  <g transform="translate(124 156)"><circle class="f3" r="9"/><path class="o" d="M-9 0H9M0 -9Q5 0 0 9Q-5 0 0 -9" stroke-width=".7"/></g>
  ${I.paper(150,226,.7,10)}${I.paper(52,228,.6,-12)}
  <path class="o" d="M140 222q6-4 12 0t12 0" stroke="#c0392b" stroke-width="1.4"/>`,
/*V Телевежа*/()=>`${sky(SKY1)}
  ${pillar(14,24,'f2')}${pillar(162,24,'f2')}
  ${I.tower(100,110,1.4)}
  ${g(100,226,1,0,`<g transform="rotate(35)"><circle class="f3" cx="0" cy="-34" r="7"/><path class="f3" d="M-2.5-27h5v40h-5zM2.5 6h7v5h-7z"/></g><g transform="rotate(-35)"><circle class="f1" cx="0" cy="-34" r="7"/><path class="f1" d="M-2.5-27h5v40h-5zM-2.5 6h-7v5h7z"/></g>`)}
  ${fig(52,236,.6)}${fig(148,236,.6)}
  <path class="f2" d="M40 248H160V256H40Z"/>`,
/*VI Закохані в новини*/()=>`
  ${rays(100,36,22,52,28)}<circle class="f3" cx="100" cy="36" r="18"/>
  <path class="o" d="M80 36H60M120 36H140" stroke-width="2.4"/><rect class="f1" x="48" y="30" width="12" height="12"/><rect class="f1" x="140" y="30" width="12" height="12"/>
  <path class="o" d="M100 58q-12 14 0 26q12 14 0 26" stroke-width=".8"/>
  <path class="sh" d="M60 256L100 140L140 256Z" opacity=".8"/>
  <path class="f2" d="M162 256V170"/><circle class="f2" cx="164" cy="150" r="26"/>${[0,1,2,3,4].map(i=>`<circle class="rd" cx="${150+i*7}" cy="${140+(i%2)*14}" r="3"/>`).join('')}<path class="o" d="M164 176V256" stroke-width="3"/>
  ${fig(54,196,1,{hair:true,robe:'f1'})}${fig(142,196,1)}
  ${I.paper(70,168,.55,12)}${I.phone(126,166,.8,-12)}
  <path class="o" d="M46 150l-4-6M62 150l4-6M134 150l-4-6M150 150l4-6" stroke-width=".9"/>
  ${spk(40,140,3)}${spk(158,138,3)}
  ${ground(236)}`,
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
/*IX Розслідувач*/()=>`${sky([[24,22,2.6],[176,18,3],[150,60,1.8],[40,74,2.2],[100,10,1.8],[188,96,2]])}
  <path class="sh" d="M0 256V200L60 120L96 156L130 110L200 196V256Z"/><path class="o" d="M60 120L70 140M130 110L142 132" stroke-width=".8"/>
  ${fig(104,150,1.05,{cape:true})}<path class="f2" d="M93 102Q104 86 115 102Q110 98 104 98Q98 98 93 102Z"/>
  <path class="o" d="M136 86V210" stroke-width="2.6"/>
  ${rays(70,98,18,40,16)}<path class="f3" d="M58 86h24l-3 24H61Z"/><path class="o" d="M70 86V76M64 76h12" stroke-width="1.2"/>${star(70,98,7,6,.5,'f1')}
  <g transform="translate(148 222) rotate(-20)"><circle class="f1" r="10"/><circle class="scr" r="7"/><path class="o" d="M7 7L18 18" stroke-width="4"/></g>`,
/*X Колесо Фортуни*/()=>`
  ${corners((x,y)=>I.cam(x,y,.42),(x,y)=>I.mic(x,y+4,.5),(x,y)=>I.quill(x,y,.45,-30),(x,y)=>I.laptop(x,y+2,.45))}
  <circle class="f3" cx="100" cy="122" r="64"/><circle class="dk" cx="100" cy="122" r="58"/><circle class="f1" cx="100" cy="122" r="50"/>
  ${[0,1,2,3,4].map(k=>{const a=k*72*Math.PI/180-Math.PI/2;return `<circle class="sh" cx="${R2(100+Math.cos(a)*28)}" cy="${R2(122+Math.sin(a)*28)}" r="13"/>`}).join('')}
  <circle class="f3" cx="100" cy="122" r="8"/><circle class="dk" cx="100" cy="122" r="3"/>
  ${[...Array(36)].map((_,k)=>{const a=k*10*Math.PI/180;return `<rect class="f1" x="${R2(100+Math.cos(a)*61-1.6)}" y="${R2(122+Math.sin(a)*61-1.6)}" width="3.2" height="3.2"/>`}).join('')}
  <text x="100" y="54" text-anchor="middle" class="lt">T</text><text x="172" y="126" text-anchor="middle" class="lt">A</text><text x="100" y="200" text-anchor="middle" class="lt">R</text><text x="28" y="126" text-anchor="middle" class="lt">O</text>
  <path class="o" d="M100 186q30 30 70 40" stroke-width="1"/><path class="o" d="M100 186q-30 30 -70 40" stroke-width="1"/>`,
/*XI Фактчек*/()=>`
  <path class="f2" d="M30 40H170V240H30Z" opacity=".8"/>${pillar(10,22,'dk')}${pillar(168,22,'dk')}
  ${fig(100,200,1.2,{robe:'f1'})}
  ${I.pen(100,54,.55)}
  <path class="o" stroke-width="1.6" d="M48 128H152M100 108V128"/><path class="o" d="M56 128l-16 34h32zM144 128l-16 34h32z"/>
  <path class="f3" d="M38 162q18 12 36 0z"/><path class="f3" d="M126 162q18 12 36 0z"/>
  ${I.paper(56,150,.42)}<path class="o" d="M50 146l4 4 8-9" stroke="#2f8f5b" stroke-width="2"/>
  <g transform="translate(144 150)"><rect class="f1" x="-7" y="-9" width="14" height="18"/><path class="o" d="M-5-5l10 10M5-5l-10 10" stroke="#c0392b" stroke-width="1.8"/></g>
  <path class="f2" d="M40 248H160V256H40Z"/>`,
/*XII Втомлений*/()=>`${sky([[30,24,2.4],[170,30,2.6],[130,16,1.6]])}
  <path class="f3" d="M168 56a18 18 0 1 1-14-28a14 14 0 0 0 14 28z"/>
  <path class="o" d="M100 0V40" stroke-width="1"/><path class="f3" d="M82 40H118L110 52H90Z"/><path class="bm" d="M90 52L44 180H156L110 52Z"/>
  ${I.clock(36,90,18)}<path class="o" d="M36 90L36 78M36 90L44 96" stroke-width="1.8"/>
  <path class="f2" d="M14 200H186V210H14Z"/><path class="sh" d="M24 210H176V256H24Z"/>
  ${I.laptop(132,182,1.05)}
  <path class="f2" d="M58 200Q56 168 76 160Q96 156 104 172L110 200Z"/><path class="f1" d="M60 182Q72 168 102 178Q108 186 104 196H62Z"/><circle class="f1" cx="80" cy="170" r="11"/><path class="dk" d="M70 166Q72 154 84 156Q92 158 90 166Q82 162 70 166Z"/>
  <text x="92" y="140" class="z">z</text><text x="102" y="126" class="z">z</text><text x="114" y="110" class="z">Z</text>
  ${I.cup(30,190,.55)}${I.cup(178,190,.5)}${I.cup(48,192,.5,8)}`,
/*XIII Дедлайн*/()=>`${sky([[30,24,2.6],[170,30,3],[100,14,2],[64,60,2],[140,58,2.2]])}
  ${rays(100,212,58,108,25,180,360)}
  ${I.clock(100,212,52)}<path class="o" stroke-width="3" d="M100 212L97 184"/><path class="o" stroke-width="2" d="M100 212L100 172"/><circle class="f3" cx="100" cy="212" r="4"/>
  <path class="sh" d="M0 224Q100 212 200 224V256H0Z"/><path class="wt" d="M86 256Q92 240 100 226Q108 240 114 256Z"/>
  <path class="f2" d="M6 256V128H44V256Z"/><path class="f2" d="M2 128h46v-10h-7v6h-6v-6h-7v6h-6v-6h-7v6h-6v-6H2Z"/><path class="dk" d="M18 168a7 7 0 0 1 14 0v14H18Z"/><path class="dk" d="M18 206a7 7 0 0 1 14 0v14H18Z"/>
  <path class="f2" d="M156 256V128H194V256Z"/><path class="f2" d="M152 128h46v-10h-7v6h-6v-6h-7v6h-6v-6h-7v6h-6v-6h-7Z"/><path class="dk" d="M168 168a7 7 0 0 1 14 0v14h-14Z"/><path class="dk" d="M168 206a7 7 0 0 1 14 0v14h-14Z"/>
  <path class="o" stroke-width="2.4" d="M64 34V126"/><circle class="f3" cx="64" cy="32" r="3.5"/>
  <path class="dk" d="M65 38H126L116 56L126 74H65Z"/><path class="f1" d="M86 46h16l-8 10 8 10H86l8-10Z"/>`,
/*XIV Тайм-менеджмент*/()=>`${sky([[30,24,2.4],[176,20,2.6]])}
  ${rays(168,212,12,34,18)}<path class="f3" d="M150 222a18 18 0 0 1 36 0z"/><path class="o" d="M120 240Q140 228 160 222" stroke-width=".8"/>
  <path class="f1" d="M84 70L30 40L48 120ZM116 70L170 40L152 120Z"/><path class="o" d="M40 56L80 80M44 76L82 88M46 96L82 98M160 56L120 80M156 76L118 88M154 96L118 98" stroke-width=".7"/>
  ${fig(100,150,1.25,{robe:'f1',halo:true})}
  <g transform="translate(100 112)"><path class="f3" d="M-6 -8h12l-6 8 6 8h-12l6-8z"/></g>
  ${I.cup(62,132,.7,-35)}${I.cup(138,160,.7)}
  <path class="o" d="M72 122Q100 104 128 150" stroke="#6b3a1a" stroke-width="3.2"/>
  ${water(226)}
  ${[[22,214],[34,222],[46,212]].map(([x,y])=>`<path class="f3" d="M${x} ${y}l-4-8 4 2 4-2z"/><path class="o" d="M${x} ${y}v14" stroke-width=".8"/>`).join('')}`,
/*XV Штучний інтелект*/()=>`${sky([[30,24,2],[170,26,2.2]])}
  ${rays(100,92,48,100,36)}
  <path class="f2" d="M58 150H142V200H58Z"/><path class="o" d="M58 160H142M58 190H142" stroke-width=".7"/>
  <rect class="dk" x="50" y="44" width="100" height="98" rx="12"/><rect class="scr" x="58" y="52" width="84" height="72" rx="5"/>
  <path class="f3" d="M60 46L50 20L72 40ZM140 46L150 20L128 40Z"/>
  <circle class="f1" cx="82" cy="80" r="8"/><circle class="f1" cx="118" cy="80" r="8"/><circle class="dk" cx="82" cy="80" r="3"/><circle class="dk" cx="118" cy="80" r="3"/>
  <path class="o" d="M82 102q18 10 36 0" stroke-width="1.6"/><rect class="f3" x="96" y="128" width="8" height="10"/>
  <path class="o" d="M68 112h10M122 112h10" stroke-width=".7"/>
  ${I.bubble(36,120,.9)}${I.bubble(166,110,.9)}
  ${[0,1,2,3].map(i=>`<circle class="o" cx="${60-i*7}" cy="${200+i*6}" r="3.4" stroke-width="1.2"/><circle class="o" cx="${140+i*7}" cy="${200+i*6}" r="3.4" stroke-width="1.2"/>`).join('')}
  ${fig(30,224,.7,{hair:true})}${fig(170,224,.7)}
  ${ground(238)}`,
/*XVI Breaking*/()=>`${sky([[30,30,2.2],[176,60,2.6],[150,16,1.6]])}
  <path class="o" d="M30 20Q60 10 80 24" stroke-width=".8"/>
  <path class="f3" d="M120 2L98 52h18L88 104l42-60h-20L132 2z"/>
  ${mounts}
  <path class="f1" d="M66 256V82H134V256Z"/><path class="o" d="M66 130H134M66 180H134M66 230H134" stroke-width=".7"/>
  <g transform="translate(118 56) rotate(-28)"><path class="f3" d="M-26 16l8-22 9 12 9-16 9 16 9-12 8 22z"/></g>
  <rect class="rd" x="56" y="140" width="88" height="20"/><text x="100" y="154" text-anchor="middle" class="bk">BREAKING</text>
  <path class="dk" d="M84 106a8 8 0 0 1 16 0v14H84ZM104 106a8 8 0 0 1 16 0v14h-16ZM82 196a8 8 0 0 1 16 0v14H82ZM102 196a8 8 0 0 1 16 0v14h-16Z"/>
  <path class="fl" d="M84 106q-14-10-8-24 6 10 12 14M120 100q14-10 8-24-6 10-12 14"/>
  ${I.paper(30,120,.55,-28)}${I.paper(168,170,.5,32)}${I.paper(40,196,.45,18)}${I.paper(160,96,.4,-12)}`,
/*XVII Зірка*/()=>`${rays(100,62,46,76,32)}
  ${star(100,62,40,8,.42,'f3')}${star(100,62,18,8,.45,'f1')}
  ${[[30,34],[170,34],[20,92],[180,92],[50,116],[150,116],[100,6]].map(([x,y])=>star(x,y,7,8,.38,'f1')).join('')}
  ${[0,1,2].map(c=>[0,1].map(r=>{const x=20+c*56,y=138+r*42;return I.monitor(x,y)+star(x+24,y+15,6,8,.4,'st')+`<path class="o" stroke-width=".7" d="M${x+8} ${y+24}h${12+c*4}"/>`}).join('')).join('')}
  <path class="f2" d="M30 220h140v6H30Z"/><path class="o" d="M60 226v6M100 226v6M140 226v6"/>
  ${water(236)}`,
/*XVIII Місяць*/()=>`${sky([[20,20,2],[180,24,2.4],[40,70,1.6],[160,74,1.8]])}
  ${rays(100,52,32,50,28)}<circle class="f3" cx="100" cy="52" r="30"/><circle class="sky" cx="114" cy="46" r="26" style="stroke:#e2c27a;stroke-width:1"/><circle class="o" cx="84" cy="48" r="1.8"/><path class="o" d="M80 60q4 3 8 0" stroke-width=".9"/>
  ${[70,92,110,130].map((x,i)=>`<path class="f3" d="M${x} ${96+i%2*8}q3 6 0 9q-3-3 0-9z"/>`).join('')}
  ${I.lamp(26,96,.9,12)}${I.lamp(174,96,.9,-12)}
  <path class="o" d="M100 250Q86 220 104 196T96 140" stroke-width="2.4" stroke-dasharray="6 5"/>
  ${I.cam(58,170,.62,-18)}${I.tripod(58,180,.9)}${I.cam(142,170,.62,18)}${I.tripod(142,180,.9)}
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
/*XXI Світ*/()=>`
  ${corners((x,y)=>I.cam(x,y,.42),(x,y)=>I.mic(x,y+4,.5),(x,y)=>I.quill(x,y,.45,-30),(x,y)=>I.laptop(x,y+2,.45))}
  <ellipse class="o" cx="100" cy="124" rx="52" ry="84" stroke-width="12" stroke="#2a4a2a"/>
  ${[...Array(28)].map((_,k)=>{const a=k*Math.PI*2/28,x=100+Math.cos(a)*52,y=124+Math.sin(a)*84,ang=a*180/Math.PI+90;return `<ellipse class="lf" cx="${R2(x)}" cy="${R2(y)}" rx="4.5" ry="9" transform="rotate(${R2(ang+30)} ${R2(x)} ${R2(y)})"/>`}).join('')}
  <path class="rd" d="M92 36l8 6 8-6-4 10 4 10-8-6-8 6 4-10zM92 202l8 6 8-6-4 10 4 10-8-6-8 6 4-10z"/>
  ${fig(100,148,1.1,{hair:true,robe:'f1'})}
  <path class="f2" d="M80 128Q100 116 120 132Q118 150 112 160Q96 146 86 150Z" opacity=".9"/>
  ${I.pen(76,112,.34,-30)}${I.pen(124,112,.34,30)}
  ${spk(100,60,4)}`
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
