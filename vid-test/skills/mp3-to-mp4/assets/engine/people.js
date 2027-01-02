/* 공 = 사람. 얼굴은 그리지 않는다. 마음은 떨림·거리·크기·밝기·빠르기로만 보인다.
   공은 늘 원에 가깝게 둔다(가로세로 비율 1.07 이하). 겁먹어도 납작해지지 않고 작아지며 떤다. */
// (x,y)=바닥에 닿는 점, r=반지름. 감정은 0~1: fear 겁, sad 처짐, joy 신남, anger 화, shock 놀람(켜지는 순간 한 번), proud 으쓱, shy 움츠림, tired 지침, talk 말하는 중
function who(x,y,r,{c=INK,fear=0,sad=0,joy=0,anger=0,shock=0,proud=0,shy=0,tired=0,talk=0,hop=0,lean=0,seed=0,idle=1,sweat=1,marks=1,land=0,cap}={}){if(!(r>.4))return [x,y];
  [fear,sad,joy,anger,shock,proud,shy,tired]=[fear,sad,joy,anger,shock,proud,shy,tired].map(v=>clamp(v));const low=Math.max(sad,tired),calm=1-Math.max(fear,anger);
  const shake=fear*(Math.sin(RT*61+seed*2.1)*.075+Math.sin(RT*97+seed)*.035)+anger*Math.sin(RT*78+seed)*.045;
  const q=r*(1-.12*fear-.07*sad-.06*tired-.16*shy+.09*proud+.05*anger+.04*joy),br=Math.sin(RT*(5.2-3.2*low)+seed);
  const ww=clamp(.012*fear+.018*low+idle*.01*calm*Math.abs(br)+land,-.032,.032);
  const lift=hop+r*(fear*.05*Math.abs(Math.sin(RT*47+seed*1.7))+idle*calm*(1-low)*.05*Math.abs(br)+joy*.42*Math.abs(Math.sin(RT*8.5+seed*1.3))+talk*.2*VOICE()+shock*.0);
  const rx=q*(1+ww),ry=q*(1-ww),X=x+(shake+lean)*r,cy=y-ry-lift;
  disc(X,cy,1,c,rx,ry);if(window.ROUND)ROUND(rx,ry);if(cap)cap(X,cy,rx,ry);
  if(r>=11&&marks){
    if(fear>.35)alpha(clamp((fear-.35)*2.2)*(.45+.35*Math.sin(RT*30+seed)),()=>{for(const d of[-1,1])for(const m of(r>=20?[1.35,1.62]:[1.42]))ring(X+d*(rx*m-r*.9),cy,r*.9,Math.max(1.6,r*.075),INK,d>0?-.5:Math.PI-.5,d>0?.5:Math.PI+.5)});
    if(anger>.3)alpha(clamp((anger-.3)*2),()=>{for(let i=0;i<3;i++){const p=(RT*1.9+i/3+seed*.31)%1,d=i-1;ring(X+d*rx*.62+d*p*r*.3,cy-ry*1.12-p*r*.9,r*(.1+.16*p),Math.max(1.6,r*.07)*(1-p*.5))}});
    if(shock>.02)burst(X,cy,rx*1.28,rx*(1.28+.5*shock),9,clamp(shock*1.5),Math.max(1.8,r*.08),seed);
    if(proud>.3)alpha(clamp((proud-.3)*1.6),()=>{for(let i=0;i<3;i++){const a=-Math.PI/2+(i-1)*.55,R=rx*1.35+Math.sin(RT*5+i)*r*.05;line(X+Math.cos(a)*R,cy+Math.sin(a)*R,X+Math.cos(a)*(R+r*.3),cy+Math.sin(a)*(R+r*.3),Math.max(1.8,r*.08))}});
  }
  if(sweat&&r>=17&&Math.max(fear,tired)>.35){const a=clamp((Math.max(fear,tired)-.35)*2.2),n=fear>tired?2:1,v=fear>tired?1.5:.6;for(let i=0;i<n;i++){const p=(RT*v+i*.5+seed*.37)%1,d=i?-1:1;alpha(a*Math.min(1,(1-p)*3)*Math.min(1,p*8),()=>drop(X+d*(rx*.92+r*(.12+.25*p)),cy-ry*(.95-1.1*p*p)-r*.18,r*.17))}}
  return [X,cy-ry]} // 머리 꼭대기. think(...) 에 그대로 넘긴다
function drop(x,y,s,c=INK){g.beginPath();g.moveTo(x,y-s*1.9);g.quadraticCurveTo(x+s*1.25,y-s*.1,x+s*.95,y+s*.35);g.arc(x,y+s*.35,s*.95,0,Math.PI);g.quadraticCurveTo(x-s*1.25,y-s*.1,x,y-s*1.9);g.closePath();g.fillStyle=c;g.fill()}
function burst(x,y,r1,r2,n=9,a=1,lw=2.6,seed=0,c=INK){alpha(a,()=>{for(let i=0;i<n;i++){const q=i/n*TAU+seed;line(x+Math.cos(q)*r1,y+Math.sin(q)*r1,x+Math.cos(q)*r2,y+Math.sin(q)*r2,lw,c)}})}
// 착지할 때의 아주 작은 눌림. land:landing(t,착지시각)
const landing=(t,a)=>{const q=t-a;return q<0||q>.6?0:.035*Math.exp(-8*q)*Math.cos(20*q)};

/* ── 생각 풍선. (x,y)=머리 꼭대기, s=크기(등장은 pop 으로), draw=IC.그림 또는 함수, side=1 오른쪽 -1 왼쪽 ── */
const CLOUD=[[-34,4,20],[-16,-15,22],[12,-18,23],[34,-3,21],[20,14,20],[-12,15,21]];
function think(x,y,s,draw,side=1){if(!(s>.01))return;at(x,y-3,s,0,()=>{const b=Math.sin(RT*3+x)*2.2,two=(X,Y,R)=>{disc(X,Y,R+1.3);disc(X,Y,R-1.3,BG)};two(side*7,-11,4.4);two(side*18,-27+b*.4,7.4);
  g.save();g.translate(side*40,-72+b);for(const [a,c,r] of CLOUD)disc(a,c,r+1.6);for(const [a,c,r] of CLOUD)disc(a,c,r-1.3,BG);disc(0,0,24,BG,1.4,.8);(typeof draw==='string'?IC[draw]:draw)();g.restore()})}
// 말풍선: 소리 내어 한 말. 안에는 짧은 말이나 기호만
function say(x,y,s,str,side=1){if(!(s>.01))return;at(x,y-6,s,0,()=>{g.font='600 30px Pretendard,sans-serif';const ww=Math.max(56,g.measureText(str).width+36);ol(()=>{g.roundRect(side>0?-14:14-ww,-76,ww,54,16);});ol(()=>{g.moveTo(side*2,-23);g.lineTo(side*-2,-4);g.lineTo(side*18,-23)},{});line(side*3,-22.5,side*17,-22.5,4,BG);text(str,side>0?-14+ww/2:14-ww/2,-49,30,INK,600)})}
/* 풍선 안 그림(가운데 0,0 / 대략 56x40). props 의 물건도 ()=>phone(0,16,.3) 처럼 줄여 넣을 수 있다 */
const IC={q:()=>text('?',0,-1,42,INK,600),ex:()=>text('!',0,-1,42,INK,600),dots:()=>{for(let i=0;i<3;i++)disc(-16+i*16,-Math.max(0,Math.sin(RT*7-i*.9))*5,4.6)},
  won:()=>text('₩',0,-1,34,INK,600),x:()=>{line(-12,-13,12,11,4);line(12,-13,-12,11,4)},ok:()=>curve([[-14,-1],[-4,10],[15,-13]],4.4),heart:()=>heart(0,0,30),star:()=>star(0,0,34),
  house:()=>house(0,18,.3),clock:()=>clock(0,-1,18,RT*5),bulb:()=>bulb(0,17,.34,1),sheet:()=>sheet(0,-1,.62,-.06),bowl:()=>bowl(0,14,.42),
  kid:()=>{disc(-9,3,12);disc(13,8,7)},zz:()=>{for(let i=0;i<3;i++)text('z',-14+i*14,8-i*9-Math.sin(RT*3+i)*2,18+i*5,INK,600)},note:()=>{disc(-7,9,6);line(-1.5,9,-1.5,-15,3);curve([[-1.5,-15],[9,-10],[11,-2]],3)},
  me:()=>disc(0,0,12),two:()=>{disc(-10,0,10);disc(11,0,10)},broken:()=>{heart(0,0,30);curve([[1,-11],[-5,-3],[5,3],[-1,13]],3.4,BG)}};

/* ── 주인공: 화면을 떠나지 않고 이 장면에서 저 장면으로 옮겨 다니는 공.
   const me=actor([[시각,걸리는 초,x,y,r,방식,높이],...]); const m=me(t); who(m.x,m.y,m.r,{hop:m.hop,land:m.land})
   방식: cut 순간이동 / hop 뛰기 / slide 미끄러지기 / walk 통통 걷기 / fall 떨어지기 / grow 제자리에서 크기만 ── */
function actor(K){K=K.map(k=>[w(k[0]),...k.slice(1)]);return t=>{let p={x:K[0][2],y:K[0][3],r:K[0][4]},hop=0,ld=0,mv=0;
  for(const [a,d,x,y,r,m='hop',h=70] of K){if(t<a)break;const Y=typeof y==='function'?y(t):y,k=d?clamp((t-a)/d):1,b={x,y:Y,r:r??p.r};hop=0;ld=0;mv=0;
    if(k>=1||m==='cut'){p=b;if(m==='hop'||m==='fall')ld=landing(t,a+d);continue}mv=1;
    if(m==='hop'){hop=h*4*k*(1-k);p={x:lerp(p.x,b.x,k),y:lerp(p.y,b.y,k),r:lerp(p.r,b.r,k)}}
    else if(m==='walk'){const n=Math.max(1,Math.round(Math.abs(b.x-p.x)/44));hop=Math.abs(Math.sin(k*n*Math.PI))*Math.min(14,h);p={x:lerp(p.x,b.x,k),y:lerp(p.y,b.y,k),r:lerp(p.r,b.r,k)}}
    else if(m==='fall')p={x:lerp(p.x,b.x,k),y:lerp(p.y,b.y,E.fall(k)),r:lerp(p.r,b.r,k)};
    else{const q=E.io(k);p={x:lerp(p.x,b.x,q),y:lerp(p.y,b.y,q),r:lerp(p.r,b.r,q)}}break}
  return {...p,hop,land:ld,mv}}}

/* ── 무리. 반응은 한꺼번이 아니라 물결처럼. f(i)는 사람마다의 감정 ── */
// 한 줄로 선 사람들: row(t,시작,끝,{n,y,x0,x1,r,tone,f:i=>({fear:..})}) → 머리 위치 배열
function row(t,a,b,{n=11,y=770,x0=110,x1=610,r=13,tone=.66,f=()=>({})}={}){const out=[];for(let i=0;i<n;i++){const q=pop(t,a+rnd(i+20)*.4,b-rnd(i+20)*.15),x=n>1?lerp(x0,x1,i/(n-1)):(x0+x1)/2;out.push(q>0?who(x,y,(r*.85+rnd(i)*r*.3)*q,{c:gray(tone),seed:i,...f(i)}):[x,y])}return out}
// 바둑판으로 모인 사람들. 사회·다수·국민
const gridXY=(i,c=9,rw=7,d=56,X=360,Y=516)=>[X+((i%c)-(c-1)/2)*d,Y+((i/c|0)-(rw-1)/2)*d];
function grid(t,a,b,{c=9,rows=7,d=56,X=360,Y=516,r=13,tone=.82,f=()=>({})}={}){for(let i=0;i<c*rows;i++){const [x,y]=gridXY(i,c,rows,d,X,Y),q=pop(t,a+rnd(i+5)*.35,b-rnd(i+5)*.1);if(q>0)who(x,y+r,r*q,{c:gray(tone),seed:i,marks:rnd(i+2)<.4,...f(i,x,y)})}}
