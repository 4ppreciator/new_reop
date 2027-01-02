/* 부탁 탑과 불 꺼진 방 */
const SZ=i=>.7+rnd(i+3)*.32,N=12,BY=i=>{let y=0;for(let j=0;j<i;j++)y+=80*SZ(j);return y};              // 가방마다 크기가 조금씩 다르다
const LAND=[w('가방'),w('두'),w('세'),...[...Array(9)].map((_,i)=>w('어느새')+.35+i*.2)];                 // 가방이 머리에 떨어지는 때
// 머리 위의 짐 탑. k(i): 0 아직 없음, 0~1 날아오는 중, 1 얹힘, 1~2 튕겨 나가는 중
function pile(x,y,k=()=>1,sway=0){for(let i=0;i<N;i++){const q=k(i);if(q<=0||q>=2)continue;const d=i%2?1:-1,Y=y-BY(i),X=x+(rnd(i+8)-.5)*18+sway*(BY(i)/100)**1.6*5;
  if(q<1)bag(lerp(X+d*300,X,q),lerp(GY-60,Y,q)-Math.sin(q*Math.PI)*120,SZ(i));else if(q===1)at(X,Y,1,sway*.05*i,()=>bag(0,0,SZ(i)));
  else{const p=q-1;alpha(1-p*p,()=>at(X+d*520*p,Y-170*Math.sin(p*2.4)+260*p*p,1,d*p*2.2,()=>bag(0,40,SZ(i))))}}}
const sway=()=>Math.sin(RT*2.3)+.4*Math.sin(RT*3.7);
// 첫 부탁, 첫 거절, 돌아온 대답이 모두 같은 자리에서 일어난다
function duo(t,{me={},her={},bagX=392,bagY=0,hx=478,mr=44}={}){ground(-200,920);const top=who(250,GY,mr,{...me}),h2=who(hx,GY,40,{c:gray(.66),seed:5,...her});if(bagX!=null)bag(bagX,GY-bagY,.66);return [top,h2]}

// 부탁하러 온 사람들의 줄. 세로 화면을 위까지 꽉 채우며 구불구불 이어진다
const LINE=(()=>{const q=[];for(let x=566;x<800;x+=70)q.push([x,GY,1]);let y=GY,z=1;for(let j=1;j<8;j++){z*=.93;y-=112*z;const n=Math.floor(900/(70*z));for(let i=0;i<=n;i++){const u=i/n;q.push([j%2?810-u*900:-90+u*900,y,z])}}return q.map((p,i)=>[...p,i]).reverse()})();
const crowd=(t,a,hopAt=1e9)=>{for(const [x,y,z,i] of LINE){const q=pop(t,a+i*.0075,1e9,.24);if(q<=0)continue;const b=hopAt+i*.008,h=(hopY(t,b,b+.34,52)+5*Math.abs(Math.sin(RT*6+i)))*z;who(x,y,34*z*q,{c:gray(.52-(GY-y)*.00045),seed:i,hop:h,marks:0});bag(x,y-68*z*q-h,.5*z*q,gray(.8-(GY-y)*.0006))}};
scene('ask',(t,s)=>{const j=s.w('들어줄래'),b=seg(t,s.a+.4,s.w('하나만')+.25,'back');alpha(s.o,()=>{crowd(t,j-.06);
  duo(t,{me:{joy:t<j?.3:0,lean:-.22*seg(t,j,j+.3),shock:fade(t,j+.1,j+.7,.08,.4)},her:{lean:-.12*b,talk:1},bagX:lerp(424,372,b),bagY:10*b})})});
scene('yes',(t,s)=>{const y=s.w('네'),r=s.w('라고');alpha(s.o,()=>{if(t>y+.1)crowd(t,-9,r);const [m]=duo(t,{me:{fear:.5*fade(t,s.a,y,.2,.05),hop:hopY(t,y-.06,y+.3,30),land:landing(t,y+.3)},her:{joy:t>r?1:0,lean:-.1},bagX:372,bagY:10+(t>r?10:0)});
  say(m[0],m[1],pop(t,y-.03,r+.15),'네')})});

const load=t=>LAND.reduce((n,a)=>n+seg(t,a-.02,a+.12,'out'),0),last=t=>LAND.filter(a=>t>=a).pop()??-9;
function bearer(t,{extra=0,mood={}}={}){const n=load(t)/N,r=lerp(46,35,clamp(n+extra)),[X,top]=who(360,GY,r,{c:gray(lerp(1,.56,n)),tired:n>.3?.5+n*.5:0,idle:1-n,land:landing(t,last(t)),joy:.7*fade(t,w('하나였어요'),w('그다음엔')),...mood});return [X,top,n]}
scene('tower',(t,s)=>{ground(-200,920);for(let i=0;i<6;i++){const d=i%2?1:-1,x=360+d*(178+(i>>1)*62),q=pop(t,w('어느새',s.a)-.1+i*.06),L=LAND.filter((_,j)=>j>2&&(j-3)%6===i);let h=0;for(const a of L)h+=hopY(t,a-.42,a-.08,38);who(x,GY,27*q,{c:gray(.42),seed:i,hop:h})}
  const [X,top,n]=bearer(t);alpha(s.o,()=>pile(X,top+4,i=>t>=LAND[i]?1:seg(t,LAND[i]-.34,LAND[i],'lin')*.999,n*sway()*.5+wob(t-last(t),.5*n,16,6)))});

scene('praise',(t,s)=>{const L=s.w('사람이라고'),d=s.w('다들');ground(-200,920);const dn=seg(t,L,L+.14,'out');
  for(let i=0;i<8;i++){const e=i%2?1:-1,x=360+e*(170+(i>>1)*58);who(x,GY,27*(i<6?1:pop(t,d))*s.o,{c:gray(.42+.16*seg(t,d,d+.3)),seed:i,joy:fade(t,d+wave(i,8,.3),L+.5)})}
  const [X,top]=bearer(t,{extra:.35*dn,mood:{tired:1,fear:.5*dn,land:landing(t,L)}}),sw=sway()*.55+wob(t-L,1.1,13,3.5);alpha(s.o,()=>{pile(X,top+4,()=>1,sw);
    const k=seg(t,s.w('좋은')-.1,L,'lin'),Y=top-BY(N)-30;if(k>0)star(lerp(620,X+sw*(BY(N)/100)**1.6*5,k),lerp(GY-60,Y,k)-Math.sin(k*Math.PI)*90,84*Math.min(1,k*3),INK,(1-k)*7)});
  const a=s.a+.1;think(X+18,top+18,pop(t,a,d-.05),'q')});

// 내 방: 집의 단면. on=불 켜짐 0~1
function room(on,c=INK){const H=()=>P(360,282,566,438,520,438,520,GY,200,GY,200,438,154,438);ol(H,{c,w:3.4});
  if(on>0){g.save();g.beginPath();H();g.clip();const m=g.createRadialGradient(360,452,0,360,452,330);m.addColorStop(0,`rgba(246,246,246,${.62*on})`);m.addColorStop(.5,`rgba(246,246,246,${.2*on})`);m.addColorStop(1,`rgba(246,246,246,${.05*on})`);g.fillStyle=m;g.fillRect(150,270,420,440);g.restore()}
  line(360,300,360,402,2.6,on>.5?INK:MID);at(360,402,.72,Math.PI,()=>bulb(0,18,1,on));const f=gray(lerp(.34,.95,on));bed2(440,GY-4,f)}
const bed2=(x,y,c)=>{line(x-66,y-52,x-66,y,4,c);line(x+62,y-30,x+62,y,4,c);line(x-66,y-22,x+62,y-22,4,c);ol(()=>rr(x-60,y-40,38,16,8),{c,w:2.4})};
scene('dark',(t,s)=>{const a=s.w('방'),z=s.b+.1,p=clamp((t-a)/(z-a)),n=5*(p*p*.55+p*.45);alpha(s.o,()=>{
  for(let i=0;i<6;i++){const q=n-i;if(q<=-.12||q>=1.12)continue;const an=Math.PI*(1-q),x=360+Math.cos(an)*330,y=560-Math.sin(an)*390;alpha(clamp(Math.sin(clamp(q)*Math.PI)*3),()=>i%2?moon(x,y,34,gray(.8)):sun(x,y,26,gray(.9)))}
  ground(-60,780);room(0,gray(.62));at(96,GY,.34,0,()=>{const [X,top]=who(0,0,40,{c:gray(.62),tired:1,lean:.15,marks:0});pile(X,top+4,()=>1,sway()*.5)})})});

scene('day',(t,s)=>{const q=s.w('처음으로'),m=s.w('미안해'),e=s.w('이번엔'),x=s.w('어느'),h=clamp((t-s.a)/Math.max(.2,x-s.a+.25)),push=seg(t,e-.05,e+.35,'out');alpha(s.o,()=>{
  const hx=lerp(760,478,E.io(h)),[tp]=duo(t,{mr:35,hx:hx+26*push,bagX:lerp(hx-106,458,push),bagY:10*(1-push),me:{c:gray(.56+.3*seg(t,m,m+.4)),tired:t<q?.9:0,fear:t<q?0:lerp(.9,.35,seg(t,m,m+.3)),lean:.35*fade(t,e-.1,e+.5,.15,.3),talk:t>m?1:0},her:{hop:h<1?Math.abs(Math.sin(h*9.4))*16:0,lean:.16*push,shock:fade(t,e+.1,e+.6,.08,.4)}});
  pile(tp[0],tp[1]+4,()=>1,sway()*.4+wob(t-m,.7,15,4))})});

const HB=()=>{const a=w('심장이');return[0,.42,.84,1.26,1.64,2.0].map(d=>a+d)};
scene('heart',(t,s)=>{let b=0;for(const h of HB())if(t>=h)b=Math.max(b,Math.exp(-(t-h)*6));const grow=seg(t,s.a,s.b,'lin');
  for(let i=0;i<2;i++)alpha(b*.5*(1-i*.4),()=>ring(360,545,190+i*46+60*(1-b),3,RED));who(360,GY,160,{fear:.75,marks:0,sweat:1,cap:(X,Y)=>heart(X,Y+6,lerp(92,170,grow)*(1+.2*b),RED)})});

scene('leave',(t,s)=>{const a=s.w('다')-.05,M=14;alpha(s.o,()=>{const q=seg(t,a,s.b);spot(360,GY+14,lerp(300,64,q),1,360,140);
  for(let i=0;i<M;i++){const an=i/M*TAU+.2,far=i%2?235:160,L=a+rnd(i+3)*1.0,k=seg(t,L,L+.75,'in'),x=360+Math.cos(an)*(far+k*560),y=GY-30+Math.sin(an)*far*.36+Math.sin(an)*k*60-Math.abs(Math.sin(k*14))*8;
    alpha(.85*(1-k),()=>{g.save();g.setLineDash([5,5]);ring(x,y,21,2.4,gray(.8));g.restore()})}
  who(360,GY,lerp(40,30,q),{fear:.55,sad:q,c:gray(lerp(.9,.6,q))})})});

scene('reply',(t,s)=>{const y=s.w('아 그래'),o=s.w('알겠어'),k=clamp((t-o-.12)/1.1),hp=Math.abs(Math.sin(k*Math.PI*4))*30*(k<1?1:0),hx=504+k*420;alpha(s.o,()=>{
  const [m,h]=duo(t,{mr:35,hx,bagX:lerp(458,hx,seg(t,o-.05,o+.16,'out')),bagY:seg(t,o-.05,o+.16,'out')*82+hp,me:{c:gray(.8),fear:t<y?1:0,shock:fade(t,y+.05,y+.6,.06,.4),lean:.25*seg(t,o+.3,o+.7)},her:{hop:hp+hopY(t,y-.05,y+.2,12),talk:t>y?1:0}});
  pile(m[0],m[1]+4,()=>1,sway()*.25);say(h[0],h[1],pop(t,y-.03,o-.1),'아 그래?',-1)})});

scene('drop',(t,s)=>{const a=s.w('전부'),n=seg(t,a+.1,a+.75),j=a+.55;ground(-200,920);alpha(s.o,()=>{
  for(let i=0;i<6;i++){const d=i%2?1:-1,c=a+.2+i*.07;who(360+d*(178+(i>>1)*62),GY,27,{c:gray(.5),seed:i,hop:hopY(t,c,c+.35,40)})}
  const [X,top]=who(360,GY,lerp(35,50,seg(t,a+.45,a+.8,'back')),{c:gray(lerp(.8,1,n)),hop:hopY(t,j,j+.5,96),land:landing(t,j+.5),proud:seg(t,j+.5,j+.7)});pile(X,top+4,i=>{const b=a+(N-1-i)*.045;return t<b?1:1+seg(t,b,b+.62,'lin')},sway()*.25*(1-n))})});

scene('door',(t,s)=>{const c=s.w('문을'),d=s.w('닫는'),o=s.w('아니었어요'),k=lerp(lerp(.95,.08,seg(t,c,d+.1,'in')),1,seg(t,o-.05,o+.4,'back'));ground(0,720);alpha(s.o,()=>{at(430,GY,1,0,()=>{
    g.fillStyle=gray(.16+.2*clamp(k));g.fillRect(-88,-318,176,318);g.save();g.beginPath();g.rect(-88,-318,176,318);g.clip();who(34,-6,34,{c:gray(.72),seed:5,hop:hopY(t,o+.35,o+.65,26)+hopY(t,o+.7,o+1,26),marks:0});g.restore();
    ol(()=>g.rect(-88,-318,176,318),{fill:null,w:4});ol(()=>P(-88,-318,lerp(88,-44,k),-318+k*30,lerp(88,-44,k),k*26,-88,0),{w:3.4});disc(lerp(66,-54,k),-150+k*12,7)});
  who(208,GY,46,{fear:.5*fade(t,d-.1,o,.1,.1),joy:t>o+.3?.5:0,shock:fade(t,o,o+.5,.08,.3),lean:.1*k})})});

scene('light',(t,s)=>{const k=s.w('켜는'),on=seg(t,k,k+.28,'out')*(t<k+.1?.6+.4*Math.sin(t*90):1),p=seg(t,k-.3,k,'in');ground(-60,780);
  room(on,gray(lerp(.62,1,on)));const pull=10*fade(t,k-.12,k+.1,.1,.1);line(330,418,330,496+pull,2,on>.5?INK:MID);disc(330,500+pull,5,on>.5?INK:MID);
  const m=actor([[s.a,0,262,GY,44,'cut'],[k-.34,.52,300,GY,46,'hop',96]])(t);who(m.x,m.y,m.r,{hop:m.hop,land:m.land,c:gray(lerp(.72,1,on)),joy:t>k+.4?.8:0});
  for(const [i,x] of[[0,74],[1,650]]){const q=seg(t,k+.25+i*.15,k+.8+i*.15,'out');who(lerp(x,x+(i?-36:36),q),GY,30,{c:gray(lerp(.2,.74,on)),seed:i+5,joy:q*.7})}
  if(on>0)for(const d of[-1,1])alpha(on*.5,()=>{const gr=g.createLinearGradient(360+d*160,0,360+d*420,0);gr.addColorStop(0,'rgba(246,246,246,.30)');gr.addColorStop(1,'rgba(246,246,246,0)');g.fillStyle=gr;g.beginPath();P(360+d*162,GY-2,360+d*420,GY-2,360+d*420,GY+30,360+d*162,GY+6);g.fill()})});
