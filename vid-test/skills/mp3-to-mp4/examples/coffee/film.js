/* 커피 한 잔의 고향 */
const B=gray(.64),ET=[39.6,8.6],BR=[-52,-11],FL={X:360,Y:500,u:1};
const A_=(t,x,o={})=>who(x,GY,46,{talk:talking(t,'A'),...o}),B_=(t,x,o={})=>who(x,GY,46,{c:B,seed:4,talk:talking(t,'B'),...o});
const cherry=(x,y,r)=>{disc(x,y,r,RED);disc(x-r*.3,y-r*.35,r*.22,'#ff9a9a')};

scene('ask',(t,s)=>{const c=s.w('커피가'),q=s.w('어디서'),k=seg(t,s.a+.4,c,'lin');ground();alpha(s.o,()=>{cup(360,GY,2.2,t<q?1:0);
  const m=pop(t,q-.03,1e9,.4);if(m>0)at(360,GY-262,m,.07*Math.sin(RT*3),()=>text('?',0,0,150,INK,600));
  who(166,lerp(GY-370,GY,k*k),46,{talk:talking(t,'A'),land:landing(t,c),joy:.35*seg(t,q,q+.2)});B_(t,lerp(520,566,seg(t,c,c+.18,'out')),{lean:-.3*(1-seg(t,c,c+.18)),shock:fade(t,c,c+.5,.05,.3)})})});

// 나라 모양 안에 콩이 차오른다
const BEAN=[...Array(190)].map((_,i)=>[150+(i%15)*30+(rnd(i)-.5)*16,250+(i/15|0)*36+(rnd(i+7)-.5)*16]).reverse();
scene('brazil',(t,s)=>{const a=s.w('제일'),z=s.w('맞아'),k=seg(t,a-.05,a+.35);alpha(s.o,()=>{ground(-80,800);
  if(k<1)alpha(1-k,()=>{cup(360,GY,2.2,1);A_(t,166);const [x,y]=B_(t,566,{proud:seg(t,s.a+.3,s.a+.6)});think(x,y,pop(t,s.a+.02,a+.1),()=>land('Brazil',0,-1,46,{lw:2}),-1)});
  if(k>0){const X=lerp(526,360,k),Y=lerp(545,470,k),sz=lerp(46,440,k);land('Brazil',X,Y,sz,{lw:3});const n=seg(t,a+.25,z,'lin')*BEAN.length;g.save();const d=landOf('Brazil'),q=sz/d.size;shape(d.rings,X-d.cx*q,Y-d.cy*q,q);g.clip();
    BEAN.forEach(([x,y],i)=>{const p=clamp((n-i)/6);if(p>0)at(x,y-(1-p)*60,1,rnd(i+3)*3,()=>{disc(0,0,11,gray(.55+.35*rnd(i+1)),1,.7);line(-8,0,8,0,2,BG)})});g.restore();
    label('브라질',360,462,60*seg(t,s.w('브라질#2')-.05,s.w('브라질#2')+.2,'back')+.01);who(110,GY,38*k,{talk:talking(t,'A'),hop:hopY(t,z,z+.32,40),land:landing(t,z+.32)});who(620,GY,38*k,{c:B,seed:4,proud:seg(t,z,z+.2)})}})});

const inAfrica=(lo,la)=>lo>-19&&lo<52&&la<37.5&&la>-36&&!(la>12.5&&lo>43-(la-12.5)*.55)&&!(la>34&&lo>12)&&!(la>36.2&&lo<-1);
function etho(t,a,s=1){const p=world({...FL,k:1,hot:()=>0})(...ET);return p}
scene('home',(t,s)=>{const e=s.w('에티오피아'),h=s.w('고향은');alpha(s.o,()=>{const P0=world({...FL,tone:.5,hot:(lo,la)=>t<h?0:0}),p=P0(...ET),b=P0(...BR);
  alpha(1-seg(t,h,h+.25),()=>{ring(...b,14+4*Math.sin(RT*6),2);disc(...b,5)});link(b,p,seg(t,h-.05,h+.45,'io'),MID,1.6);
  const k=pop(t,e-.05,1e9,.3);if(k>0){alpha(.9,()=>rings(p[0],p[1],seg(t,e,e+.2),60,2,1.1,RED));cherry(p[0],p[1],8*k);const f=seg(t,e+.4,e+.75,'back');line(p[0],p[1],p[0],p[1]-62*f,1.8,'#b5b5b5');flag('et',p[0]+1,p[1]-62*f,46,f,1);label('에티오피아',p[0]+16,p[1]+4,19*k,INK,600,'left')}})});

scene('africa',(t,s)=>{const c=s.w('이 한 잔이'),f=s.w('아프리카'),j=s.a;alpha(s.o,()=>{const r=seg(t,f-.05,f+.6,'out')*75,p=world({...FL,tone:.5,hot:(lo,la)=>inAfrica(lo,la)&&Math.hypot(lo-ET[0],la-ET[1])<r?1:0})(...ET);rings(p[0],p[1],.8,60,2,1.1,RED);
  const bx=275,by=594,h=clamp((t-j+.1)/.42),[x,y]=who(lerp(420,bx,h),by,19,{c:B,seed:4,talk:talking(t,'B'),hop:60*4*h*(1-h),land:landing(t,j+.32),shock:fade(t,j+.3,j+.9,.05,.4)});
  const q=pop(t,c-.05);cup(330,by,.5*q,1);const e=[330,by-38],L=seg(t,s.w('시작된')-.35,s.w('시작된')+.25);if(L>0)link(p,e,L,RED,2.2);cherry(p[0],p[1],8)})});

scene('sea',(t,s)=>{const d=s.w('네 책상'),k=seg(t,d-.1,d+.35),x=lerp(-60,430,seg(t,s.a-.1,d+.1,'lin'))+k*420,amp=13*(1-k),Y=GY-6,wy=X=>Y+Math.sin(X*.021+RT*3)*amp;alpha(s.o,()=>{
  moonPath(t,1-k);alpha(1-k*.7,()=>boat(x,wy(x)+6,1.15));const dr=w('책상까지+.45'),h=clamp((t-d-.05)/Math.max(.1,dr-d-.05));
  if(t<d+.05)cherry(x-46,wy(x)-48+Math.sin(RT*1.8)*4,13);
  const p=[];for(let X=-60;X<=780;X+=10)p.push([X,wy(X)]);g.beginPath();p.forEach((q,i)=>i?g.lineTo(...q):g.moveTo(...q));g.lineTo(780,1000);g.lineTo(-60,1000);g.closePath();g.fillStyle=BG;g.fill();curve(p,lerp(2.6,5,k),lerp(0,1,k)>.5?INK:'#cfcfcf');alpha(1-k,()=>waves(Y+30,10,1,DIM,2));
  if(k>0){for(const X of[150,590])line(X,Y,X,Y+90*k,3.4);cup(470,Y-2,1.9*seg(t,d,d+.3,'back'),t>dr?1:0);if(h>0&&h<1)cherry(lerp(384,470,h),lerp(Y-52,Y-132,h)-150*Math.sin(h*Math.PI)*.9,13);if(t>dr)burst(470,Y-140,20,20+50*seg(t,dr,dr+.3),7,1-seg(t,dr,dr+.35),3,.3,RED)}
  A_2(t,s)})});
const moonPath=(t,k)=>alpha(k,()=>{moon(560,330,40,gray(.85));for(let i=0;i<14;i++)disc(rnd(i)*720,160+rnd(i+30)*300,1.6+.8*Math.sin(RT*3+i),gray(.6))});
const A_2=(t,s)=>{const d=s.w('네 책상');who(222,GY-8,42*seg(t,d+.1,d+.4,'back'),{talk:talking(t,'A')})};

scene('save',(t,s)=>{const a=s.w('아껴'),u=seg(t,s.a-.05,s.a+.45),Y=GY-150*u;ground();spot(360,GY+4,150,seg(t,a-.1,a+.15),360,90);ol(()=>g.rect(300,Y,120,GY-Y));line(286,Y,434,Y,5);cup(360,Y-3,1.5,1);
  for(const d of[-1,1]){const q=seg(t,a+(d>0?.12:0),a+.22+(d>0?.12:0),'back');for(const X of[190,250])line(360+d*(X-60),GY,360+d*(X-60),GY-86*q,5);if(q>.5){rope(360+d*130,GY-80*q,360+d*190,GY-80*q,26*q);disc(360+d*130,GY-88*q,7);disc(360+d*190,GY-88*q,7)}}
  const m=s.w('마셔야');A_(t,116,{joy:seg(t,m,m+.2)});const pe=Math.abs(Math.sin((t-m)*5))*fade(t,m,s.w('같아$'),.1,.1);B_(t,606,{shy:.7*seg(t,a,a+.3),lean:-.35*pe,sweat:1,tired:0})});
