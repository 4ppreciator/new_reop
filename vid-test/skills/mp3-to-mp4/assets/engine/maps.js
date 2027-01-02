/* 국기·로고·지도. 그림 자료는 scripts/fetch.mjs 가 프로젝트의 art.js 에 담고(ART), 여기서 회색조로 구워 쓴다 */
const IMG={},artOf=typeof ART!=='undefined'?ART:{img:{},land:{}};
const assetsReady=Promise.all(Object.entries(artOf.img).map(async([k,src])=>{const m=new Image();m.src=src;await m.decode();const W0=Math.min(700,m.naturalWidth||480),c=document.createElement('canvas');c.width=W0;c.height=Math.round(W0*m.naturalHeight/m.naturalWidth);const x=c.getContext('2d');x.filter='grayscale(1)'+(k.length===2?' brightness(.95) contrast(1.08)':'');x.drawImage(m,0,0,c.width,c.height);IMG[k]=c}));
// 바람에 물결치는 국기. (x,y)=깃대 쪽 위 모서리
function flag(k,x,y,ww,s=1,wv=1){const m=IMG[k];if(!m)throw Error(`국기 없음: ${k} (node scripts/fetch.mjs flag ${k})`);if(s<=0)return;const h=ww*.62,n=28;at(x,y,s,0,()=>{for(let i=0;i<n;i++){const u=i/n,dy=Math.sin(RT*5.2-u*5)*ww*.05*u*wv,sh=.5+.5*Math.cos(RT*5.2-u*5);g.drawImage(m,m.width*u,0,m.width/n+1,m.height,ww*u,dy,ww/n+.7,h);if(wv){g.fillStyle=`rgba(0,0,0,${(.22*sh*Math.min(1,u*3)).toFixed(3)})`;g.fillRect(ww*u,dy,ww/n+.1,h)}}if(!wv){g.lineWidth=1.4;g.strokeStyle=MID;g.strokeRect(0,0,ww,h)}})}
function logo(k,x,y,h,s=1){const m=IMG[k];if(!m)throw Error(`로고 없음: ${k}`);if(s<=0)return;const ww=h*m.width/m.height;at(x,y,s,0,()=>g.drawImage(m,-ww/2,-h/2,ww,h))} // 가운데 기준
/* 나라 모양: fetch.mjs land "Japan" → land('Japan',360,480,300). 너비·높이 중 큰 쪽이 size */
function shape(R,X,Y,k){g.beginPath();for(const p of R){p.forEach((q,i)=>i?g.lineTo(X+q[0]*k,Y+q[1]*k):g.moveTo(X+q[0]*k,Y+q[1]*k));g.closePath()}}
const KR={rings:GEO.s,cx:0,cy:.09,size:5.43,lon:127.6,lat:36,kx:.79};
const landOf=n=>{const d=n==='Korea'?KR:artOf.land[n];if(!d)throw Error(`지도 없음: ${n} (node scripts/fetch.mjs land "${n}")`);return d};
function land(n,X,Y,size=300,{s=1,fill='#101010',c=INK,lw=2.2}={}){const d=landOf(n),k=size/d.size*s;if(k<=0)return;shape(d.rings,X-d.cx*k,Y-d.cy*k,k);if(fill){g.fillStyle=fill;g.fill()}if(c){g.lineWidth=lw;g.lineJoin='round';g.strokeStyle=c;g.stroke()}
  if(n==='Korea')for(const [lo,la,r] of[[130.87,37.5,2.6],[131.87,37.24,2]])disc(...spotOn(n,X,Y,size*s,lo,la),r,c||INK)} // 울릉도, 독도
const spotOn=(n,X,Y,size,lon,lat)=>{const d=landOf(n),k=size/d.size;return[X+((lon-d.lon)*d.kx-d.cx)*k,Y+(-(lat-d.lat)-d.cy)*k]}; // 지도 위 위경도 → 화면 좌표
function place(n,x,y,s=1,{side=1,r=6,z=24,c=INK}={}){if(s<=0)return;disc(x,y,r*s,c);alpha(clamp(s),()=>label(n,x+side*(r+9),y,z,c,600,side>0?'left':'right'))}
/* 세계: 땅을 점으로 찍은 지도. u=0 도는 지구본, u=1 펼친 지도. at(lon,lat) 로 화면 좌표를 얻는다 */
function world({X=360,Y=500,R=172,u=1,lon=127.6,lat=22,k=1,tone=.4,hot}={}){const a0=(lo,la)=>{const a=(lo-lon)*Math.PI/180,b=la*Math.PI/180,c=lat*Math.PI/180,lo2=lo<-28?lo+360:lo,q=Math.sin(c)*Math.sin(b)+Math.cos(c)*Math.cos(b)*Math.cos(a);
    const gx=X+R*k*Math.cos(b)*Math.sin(a),gy=Y-R*k*(Math.cos(c)*Math.sin(b)-Math.sin(c)*Math.cos(b)*Math.cos(a));return[lerp(gx,40+(lo2+28)/360*640,u),lerp(gy,Y-(la-14)*1.84,u),q]};
  if(u<1)alpha((1-u)*clamp(k),()=>ring(X,Y,R*k*1.02,2.6,MID));
  for(const d of GEO.dots){const [x,y,z]=a0(d[0],d[1]),v=lerp(z>0?1:0,1,u);if(v<=.02)continue;const h=hot?hot(d[0]>180?d[0]-360:d[0],d[1]):0;disc(x,y,2.6*lerp(.55+.6*Math.max(0,z),1,u)*Math.min(1,k)*(1+.6*h),gray(lerp(v*lerp(.16+.42*Math.max(0,z),tone,u),1,h)))}
  return a0}
function link(a,b,k=1,c='#cfcfcf',lw=2.4){const mx=(a[0]+b[0])/2,my=Math.min(a[1],b[1])-Math.abs(b[0]-a[0])*.28-14;if(k<=0)return;g.beginPath();g.moveTo(a[0],a[1]);for(let j=1;j<=24*k;j++){const q=j/24;g.lineTo((1-q)**2*a[0]+2*q*(1-q)*mx+q*q*b[0],(1-q)**2*a[1]+2*q*(1-q)*my+q*q*b[1])}g.lineWidth=lw;g.strokeStyle=c;g.stroke()} // 두 곳을 잇는 포물선
