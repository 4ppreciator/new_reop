/* 무대 장치: 카메라, 자막, 조여 오는 빨간 선, 되감기, 처음으로 이어지는 끝. 값은 연출표(plan.json)에서 온다 */
const DUR=PLAN.dur,RB={x:360,y:515,w:628,h:542};
let _i=0;const VOICE=()=>PLAN.e[_i]||0;                                   // 지금 목소리 크기 0~1. 말하는 공을 실제 소리에 맞춰 움직인다
const beat=(d=8)=>{let v=0;for(const b of PLAN.b)if(RT>=b&&RT<b+.5)v=Math.max(v,Math.exp(-(RT-b)*d));return v};   // 심장 박동·노래 박자에 맞춘 0~1
const talking=(t,who)=>{const c=PLAN.caps.find(c=>on(t,c.a-.05,c.b));return c&&(!who||c.who===who)?1:0};         // 지금 who(A, B..)가 말하는 중인가
const STEPS=PLAN.thread?PLAN.thread.steps:[];
const tally=t=>{let n=0;for(const s of STEPS)n+=seg(t,s,s+.4,'back');return n}, tallyK=t=>STEPS.length?clamp(tally(t)/STEPS.length):0;  // 쌓여 온 걸음 수, 0~1

/* ── 카메라: 컷마다 재빨리 옮기고(0.3초) 그 사이에는 천천히 다가간다. 멈춘 화면을 만들지 않는다 ── */
const SHOTS=[];for(const s of PLAN.scenes){const q=s.shots;if(!q.length||q[0][0]>Math.max(s.a,PLAN.m.T0)+.05)SHOTS.push([s.a,360,515,1,1.05]);q.forEach(v=>SHOTS.push(v))}
const HITS=PLAN.scenes.flatMap(s=>s.hits);
function shotAt(t){let i=SHOTS.length-1;while(i>0&&SHOTS[i][0]>t)i--;const f=j=>{const [a,x,y,p,q]=SHOTS[j],b=j+1<SHOTS.length?SHOTS[j+1][0]:Math.max(a+2,PLAN.m.T1);return[x,y,lerp(p,q??p,clamp((t-a)/(b-a||1)))]},c=f(i);
  if(i){const k=seg(t,SHOTS[i][0],SHOTS[i][0]+.3,'out'),p=f(i-1);for(let j=0;j<3;j++)c[j]=lerp(p[j],c[j],k)}return c}
function cam(t){let [x,y,z]=shotAt(t);for(const [a,m] of HITS){const d=t-a;if(d>=0&&d<1.2)z+=m*Math.exp(-5*d)*Math.cos(d*9)}
  const hw=360/Math.max(1,z);x=clamp(x,hw,720-hw);const closed=PLAN.thread&&PLAN.thread.kind==='frame'&&PLAN.thread.close&&t>PLAN.thread.close[1]+.8&&!(t>PLAN.thread.open);
  g.beginPath();if(closed)g.rect(RB.x-RB.w/2,RB.y-RB.h/2,RB.w,RB.h);else g.rect(0,0,W,z>1.03?806:H);g.clip();g.translate(360,515);g.scale(z,z);g.translate(-x,-y)}

/* ── 조여 오는 선: steps 마다 한 칸씩 올라와 close 에서 네모가 닫히고, open 에서 터져 나가며 사라진다 ── */
function threadBack(t){const D=PLAN.thread;if(!D||D.kind!=='frame'||!STEPS.length||t<STEPS[0])return;const [c0,c1]=D.close||[1e9,1e9+1];if(D.open&&t>=D.open){const k=seg(t,D.open,D.open+.5,'out');if(k<1)at(RB.x,RB.y,1+.5*k,0,()=>alpha(1-k,()=>{g.lineWidth=4;g.strokeStyle=RED;g.strokeRect(-RB.w/2,-RB.h/2,RB.w,RB.h)}));return}if(t>=c1){const m=seg(t,c1,c1+.8),l=lerp(16,3.4+2.2*beat(),m)+8*Math.exp(-4*Math.max(0,t-c1))*Math.abs(Math.cos(9*(t-c1)));g.lineWidth=l;g.strokeStyle=RED;g.strokeRect(RB.x-RB.w/2,RB.y-RB.h/2,RB.w,RB.h);return}
  const HW=RB.w/2,x0=RB.x,b=RB.y+RB.h/2,Q=[HW,RB.h,HW],tot=HW*2+RB.h,side=(HW+RB.h)/tot;let last=STEPS[0];for(const s of STEPS)if(t>=s)last=s;
  let p=tally(t)/STEPS.length*(D.close?side*.985:1);p=lerp(p,1,seg(t,c0,c1,'in'));const L=clamp(p)*tot,hot=clamp(1-(t-last)/1.1),hb=beat();
  g.save();for(const d of[-1,1]){let r=L,x=x0,y=b;g.beginPath();g.moveTo(x,y);let k=Math.min(r,Q[0]);x+=d*k;g.lineTo(x,y);r-=k;if(r>0){k=Math.min(r,Q[1]);y-=k;g.lineTo(x,y);r-=k}if(r>0){k=Math.min(r,Q[2]);x-=d*k;g.lineTo(x,y)}
    g.lineWidth=3.4+1.4*hb+1.6*hot;g.strokeStyle=RED;g.stroke();if(L<tot-2){const R=lerp(16,34,hot)+6*hb,m=g.createRadialGradient(x,y,0,x,y,R);m.addColorStop(0,`rgba(236,46,54,${.5+.4*hot})`);m.addColorStop(1,'rgba(236,46,54,0)');g.fillStyle=m;g.fillRect(x-R,y-R,2*R,2*R);disc(x,y,3.6+3*hot,RED)}}g.restore()}

/* ── 자막: 말하는 낱말이 차례로 켜진다. *무거운 낱말*은 굵게, ! 줄은 크게 ── */
function captions(t){const c=PLAN.caps.find(c=>on(t,c.a-.001,c.b));if(!c)return;const meas=z=>c.lines.map(l=>{const ws=l.map(q=>{g.font=`${q.k||c.big?600:500} ${z}px Pretendard,sans-serif`;g.letterSpacing=(-.02*z)+'px';return g.measureText(q.w).width});return{ws,sum:ws.reduce((p,q)=>p+q,0)+z*.25*(l.length-1)}});
  let z=c.big?60:43,m=meas(z);const mx=Math.max(...m.map(q=>q.sum));if(mx>664){z*=664/mx;m=meas(z)}g.letterSpacing='0px';const o=1-seg(t,c.b-.06,c.b,'lin');
  c.lines.forEach((l,li)=>{const y=(c.lines.length>1?834:861)+li*Math.max(57,z*1.3);let x=360-m[li].sum/2;l.forEach((q,i)=>{const k=seg(t,q.t-.05,q.t+.09,'out'),dy=k<1?0:-5*Math.exp(-(t-q.t-.09)*9);alpha(o,()=>{window.CAPTION=1;text(q.w,x,y+dy,z,gray(lerp(.34,1,k)),q.k||c.big?600:500,'left');window.CAPTION=0});x+=m[li].ws[i]+z*.25})})}

/* ── 되감기: 콜드 오픈이 끝나면 화면이 찢어지며 처음으로 돌아간다 ── */
function rewindFx(T){const M=PLAN.m;if(!(M.rew<M.body)||!on(T,M.rew,M.body))return;const u=(T-M.rew)/(M.body-M.rew),f=Math.round(T*30),A=Math.sin(Math.PI*Math.min(1,u*1.15));g.save();g.setTransform(1,0,0,1,0,0);const ww=cv.width,h=cv.height,q0=S/1.5;
  for(let i=0;i<16;i++){const y=Math.floor(rnd(f*7+i)*h),q=(20+rnd(f*3+i*5)*90)*q0,dx=(rnd(f*11+i*3)-.5)*340*A*q0;g.drawImage(cv,0,y,ww,q,dx,y,ww,q)}
  g.fillStyle=BG;for(let y=((f*37)%9)*q0;y<h;y+=9*q0)g.fillRect(0,y,ww,2.5*q0);for(let i=0;i<4;i++){const y=((u*2.3+i*.27)%1)*h;g.globalAlpha=.5*A;g.fillStyle='#cfcfcf';g.fillRect(0,h-y,ww,(5+rnd(f+i)*10)*q0)}g.restore();
  alpha(clamp(A*1.5),()=>{g.fillStyle=INK;for(const d of[-1,1]){g.beginPath();P(360+d*30+26,831,360+d*30-26,861,360+d*30+26,891);g.fill()}})}

/* ── 한 장 그리기 ── */
const LAYERS=[];const layer=(fn,front=1)=>LAYERS.push([fn,front]); // 장면을 넘나들며 늘 그려지는 것(주인공 공, 쌓여 가는 물건)
function draw(t){g.save();threadBack(t);cam(t);for(const [f,z] of LAYERS)if(!z)f(t);for(const s of SCENES)if(t>=s.a-.001&&t<s.z){s.o=s.z>1e8||s.z<s.b+.01?1:1-seg(t,s.b-.18,s.z,'in');s.fn(t,s)}for(const [f,z] of LAYERS)if(z)f(t);g.restore()}
function frame(T){T=clamp(T,0,DUR-1/60);RT=T;_i=Math.min(PLAN.v.length-1,Math.round(T*30));const t=PLAN.v[_i];g.setTransform(S,0,0,S,0,0);g.globalAlpha=1;g.fillStyle=BG;g.fillRect(0,0,W,H);
  // 끝: 마지막 장면이 물러나고 첫 화면이 들어와 이음매 없이 반복된다. 직접 만들 때는 연출표에 "loop":"own"
  const k=PLAN.loop==='auto'?seg(T,DUR-.55,DUR-.1):0;
  if(k<1){if(k>0){g.save();alpha(1-k,()=>{g.translate(360,515);g.scale(1-.5*k,1-.5*k);g.translate(-360,-515);draw(t)});g.restore()}else draw(t)}
  if(k>0){const r=RT,i=_i;RT=T-DUR;_i=0;g.save();g.translate(360,515);g.scale(k,k);g.translate(-360,-515);draw(PLAN.v[0]);g.restore();RT=r;_i=i}
  captions(PLAN.a[_i]);rewindFx(T)}
