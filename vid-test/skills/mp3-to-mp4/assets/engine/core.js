/* 바탕 도구. 좌표는 720x1280, 무대 중심은 (360,515), 바닥은 GY=705, 자막은 y 834~918.
   모든 그림은 시간만의 함수다. 그래서 몇 번을 그려도, 어느 순간부터 그려도 결과가 같다(Math.random 금지, rnd 사용). */
const W=720,H=1280,S=+(new URLSearchParams(location.search).get('s')||1.5),GY=705;
const INK='#f6f6f6',MID='#8f8f8f',DIM='#565656',D2='#3a3a3a',BG='#000',RED=PLAN.accent||'#ec2e36';
const cv=document.getElementById('c');cv.width=W*S;cv.height=H*S;const g=cv.getContext('2d',{willReadFrequently:S<1});
for(const k of['arc','ellipse']){const f=g[k].bind(g);g[k]=(x,y,r,...a)=>{if(!(r>0)||(k==='ellipse'&&!(a[0]>0)))return;f(x,y,r,...a)}} // 막 생겨나는 0 크기는 건너뛴다
const TAU=Math.PI*2,clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),lerp=(a,b,k)=>a+(b-a)*k;
let RT=0; // 화면에 실제로 흐르는 시간(초). 떨림·깜빡임·바람처럼 말과 상관없는 움직임은 t가 아니라 RT로 만든다

/* ── 시간 ── */
const E={lin:x=>x,in:x=>x*x*x,out:x=>1-Math.pow(1-x,3),io:x=>x<.5?4*x*x*x:1-Math.pow(-2*x+2,3)/2,
  back:x=>1+2.4*Math.pow(x-1,3)+1.4*Math.pow(x-1,2),fall:x=>x*x};
// a~b 사이를 0→1로. 짧은 움직임은 72%만에 끝내 속도감을 준다(떨어지는 동작 fall 과 일정한 이동 lin 은 그대로)
const seg=(t,a,b,e='io')=>E[e](clamp((t-a)/((b-a)*(b-a<1.7&&(e==='io'||e==='out'||e==='back')?.72:1))));
const on=(t,a,b)=>t>=a&&t<b;
const pop=(t,a,b=1e9,di=.32,dO=.2)=>t<a||t>=b?0:Math.min(seg(t,a,a+di,'back'),1-seg(t,b-dO,b,'in'));  // 튀어나왔다 사라지는 크기
const fade=(t,a,b=1e9,di=.2,dO=.2)=>t<a||t>=b?0:Math.min(seg(t,a,a+di,'out'),1-seg(t,b-dO,b,'in'));     // 켜졌다 꺼지는 밝기
const wob=(dt,amp=1,f=20,d=7)=>dt<0?0:amp*Math.exp(-d*dt)*Math.sin(f*dt);                              // 부딪힌 뒤의 흔들림
const hopY=(t,a,b,h)=>{const k=clamp((t-a)/(b-a));return h*4*k*(1-k)};                                  // 한 번 뛰는 높이
const rnd=i=>{const x=Math.sin(i*127.1+311.7)*43758.5453;return x-Math.floor(x)};                      // 번호마다 정해진 0~1
const wave=(i,n,spread=.5)=>n>1?i/(n-1)*spread:0;                                                       // 여럿이 차례로 반응할 때의 늦춤

/* ── 말: w('낱말')은 그 말이 나오는 원음 시각. w('낱말$')=말이 끝나는 때, w('낱말#2')=두 번째, w('낱말+.3')=0.3초 뒤 ── */
const norm=s=>s.toLowerCase().replace(/[^\p{L}\p{N}]/gu,''),CH=PLAN.chars,HEAD=new Set(CH.b),_w={};
function w(ref,from=-1e9){if(typeof ref==='number')return ref;const key=ref+'|'+from;if(key in _w)return _w[key];
  const m=ref.match(/^@?(.+?)(?:#(\d+))?(\$)?([+-]\d*\.?\d+)?$/),q=norm(m[1]);let i=-1;
  for(const head of[1,0]){let n=+(m[2]||1),p=0;while(n&&(i=CH.s.indexOf(q,p))>=0){p=i+1;if(CH.t[i]>=from-.05&&(!head||HEAD.has(i)))n--}if(i>=0)break} // 낱말의 첫 글자에서 시작하는 것을 먼저 찾는다
  if(i<0||!q)throw Error(`말에서 못 찾음: "${ref}"${from>0?` (${from.toFixed(1)}초 뒤)`:''}`);
  return _w[key]=(m[3]?CH.e[i+q.length-1]:CH.t[i])+(+(m[4]||0))}

/* ── 그리기 ── */
const gray=v=>{v=Math.round(clamp(v)*246);return`rgb(${v},${v},${v})`};
function at(x,y,s,r,f,sy){if(!s||sy===0)return;g.save();g.translate(x,y);if(r)g.rotate(r);g.scale(s,sy??s);f();g.restore()}
function alpha(a,f){if(a<=.003)return;g.save();g.globalAlpha*=clamp(a);f();g.restore()}
function line(x1,y1,x2,y2,lw=2.4,c=INK,dash){g.save();g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.lineWidth=lw;g.strokeStyle=c;g.lineCap='round';if(dash){g.setLineDash(dash);g.lineCap='butt'}g.stroke();g.restore()}
function curve(p,lw=2.4,c=INK,close){g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));if(close)g.closePath();g.lineWidth=lw;g.strokeStyle=c;g.lineJoin='round';g.lineCap='round';g.stroke()}
function disc(x,y,r,c=INK,sx=1,sy=1){if(!(r>0))return;g.beginPath();g.ellipse(x,y,r*sx,r*sy,0,0,TAU);g.fillStyle=c;g.fill()}
function ring(x,y,r,lw=2.4,c=INK,a=0,b=TAU){if(!(r>0))return;g.beginPath();g.arc(x,y,r,a,b);g.lineWidth=lw;g.strokeStyle=c;g.lineCap='round';g.stroke()}
// 테마의 기본 물건: 검은 속 + 흰 선. f 안에서 moveTo/lineTo 로 윤곽만 그린다
function ol(f,{c=INK,w:lw=2.6,fill=BG,dash}={}){g.beginPath();f();if(fill){g.fillStyle=fill;g.fill()}if(lw){g.save();if(dash)g.setLineDash([7,6]);g.lineWidth=lw;g.strokeStyle=c;g.lineJoin='round';g.lineCap='round';g.stroke();g.restore()}}
const P=(...a)=>{for(let i=0;i<a.length;i+=2)i?g.lineTo(a[i],a[i+1]):g.moveTo(a[0],a[1]);g.closePath()},rr=(x,y,ww,h,r=8)=>g.roundRect(x,y,ww,h,r);
function text(s,x,y,size=26,c=INK,wt=500,al='center'){s=String(s);g.font=`${wt} ${size}px Pretendard,sans-serif`;g.letterSpacing=(-.02*size)+'px';g.textAlign=al;g.textBaseline='middle';g.fillStyle=c;
  if(window.LOG)LOG(s,x,y,size,al);g.fillText(s,x,y+size*.04);g.letterSpacing='0px'}
// 선이나 그림 위에 놓이는 이름: 검은 테두리를 둘러 읽히게 한다
function label(s,x,y,z=24,c=INK,wt=600,al='center'){g.save();g.font=`${wt} ${z}px Pretendard,sans-serif`;g.letterSpacing=(-.02*z)+'px';g.textAlign=al;g.textBaseline='middle';g.lineJoin='round';g.lineWidth=z*.42;g.strokeStyle=BG;g.strokeText(s,x,y+z*.04);g.restore();text(s,x,y,z,c,wt,al)}
const ground=(x1=80,x2=640,y=GY,c=D2,lw=2)=>line(x1,y,x2,y,lw,c);
// 숫자가 올라가는 글: count(1,22,k) → "1".."22". 천 단위 쉼표
const count=(a,b,k)=>Math.round(lerp(a,b,clamp(k))).toLocaleString('ko-KR');

/* ── 변신: 앞 장면의 도형이 다음 장면의 도형이 된다. morph(OUT.circle(50), OUT.house(120), k, x, y) ── */
const resample=(p,n=120)=>{const q=[...p,p[0]],L=[0];for(let i=1;i<q.length;i++)L.push(L[i-1]+Math.hypot(q[i][0]-q[i-1][0],q[i][1]-q[i-1][1]));const T=L[L.length-1],o=[];let j=0;
  for(let i=0;i<n;i++){const d=i/n*T;while(L[j+1]<d)j++;const k=(d-L[j])/(L[j+1]-L[j]||1);o.push([lerp(q[j][0],q[j+1][0],k),lerp(q[j][1],q[j+1][1],k)])}
  // 맨 위 점에서 시작해 시계 방향으로 맞춰야 꼬이지 않는다
  const A=o.reduce((s,a,i)=>{const b=o[(i+1)%n];return s+a[0]*b[1]-b[0]*a[1]},0);if(A<0)o.reverse();let m=0;const cx=o.reduce((s,a)=>s+a[0],0)/n;o.forEach((a,i)=>{const f=b=>b[1]+Math.abs(b[0]-cx)*.35;if(f(a)<f(o[m]))m=i});return [...o.slice(m),...o.slice(0,m)]};
const arcPts=(cx,cy,r,a,b,n=24)=>[...Array(n+1)].map((_,i)=>[cx+Math.cos(lerp(a,b,i/n))*r,cy+Math.sin(lerp(a,b,i/n))*r]);
const OUT={ // 모두 가운데가 (0,0), s=대략의 너비
  circle:s=>arcPts(0,0,s/2,0,TAU,60).slice(0,-1),box:(s,h=s)=>[[-s/2,-h/2],[s/2,-h/2],[s/2,h/2],[-s/2,h/2]],
  house:s=>[[0,-.55*s],[.55*s,-.08*s],[.4*s,-.08*s],[.4*s,.5*s],[-.4*s,.5*s],[-.4*s,-.08*s],[-.55*s,-.08*s]],
  tri:s=>[[0,-.5*s],[.55*s,.45*s],[-.55*s,.45*s]],star:s=>[...Array(10)].map((_,i)=>{const r=i%2?.23*s:.55*s,a=-Math.PI/2+i*Math.PI/5;return[Math.cos(a)*r,Math.sin(a)*r]}),
  heart:s=>[...Array(60)].map((_,i)=>{const a=i/60*TAU;return[.034*s*16*Math.sin(a)**3,-.034*s*(13*Math.cos(a)-5*Math.cos(2*a)-2*Math.cos(3*a)-Math.cos(4*a))]}),
  drop:s=>[[0,-.62*s],...arcPts(0,.1*s,.36*s,-.5,Math.PI+.5,30)],arrow:s=>[[0,-.5*s],[.42*s,-.02*s],[.17*s,-.02*s],[.17*s,.5*s],[-.17*s,.5*s],[-.17*s,-.02*s],[-.42*s,-.02*s]],
  sheet:s=>OUT.box(s*.74,s),door:s=>OUT.box(s*.5,s),bar:(s,h)=>OUT.box(s,h),cloud:s=>[...arcPts(-.28*s,.06*s,.2*s,Math.PI*.55,Math.PI*1.4,12),...arcPts(-.06*s,-.12*s,.24*s,Math.PI*1.15,Math.PI*1.75,12),...arcPts(.24*s,.02*s,.22*s,-Math.PI*.6,Math.PI*.45,14)],
};
function morph(A,B,k,x,y,{s=1,r=0,fill=BG,c=INK,w:lw=2.6}={}){const a=resample(A),b=resample(B);k=clamp(k);at(x,y,s,r,()=>{g.beginPath();a.forEach((p,i)=>{const X=lerp(p[0],b[i][0],k),Y=lerp(p[1],b[i][1],k);i?g.lineTo(X,Y):g.moveTo(X,Y)});g.closePath();if(fill){g.fillStyle=fill;g.fill()}if(lw){g.lineWidth=lw;g.lineJoin='round';g.strokeStyle=c;g.stroke()}})}

/* ── 장면 등록: scene('연출표의 id',(t,s)=>{...}). s.a 시작, s.b 끝, s.o 퇴장(1→0), s.w('낱말') 이 장면 안에서 찾은 시각 ── */
const SCENES=[];function scene(id,fn){const d=PLAN.scenes.find(q=>q.id===id);if(!d)throw Error('연출표에 없는 장면: '+id);SCENES.push({id,fn,a:d.a,b:d.b,z:d.end,w:r=>w(r,d.a)})}
