// 관상 1편. seek(t) 하나로 모든 프레임이 정해진다.
const B=.6688,FPS=30,DUR=60*B,W=1080,H=1920,K='#101010',P='#f6f5f0',R='#dd2418',Y='#ffc400',U='#1450c8';
const c=document.getElementById('c'),g=c.getContext('2d'),N=2.5;
const cl=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,t)=>a+(b-a)*t,ss=(a,b,x)=>{x=cl((x-a)/(b-a));return x*x*(3-2*x)},out=x=>1-Math.pow(1-cl(x),4),inn=x=>Math.pow(cl(x),3),back=x=>{x=cl(x);return 1+2.2*Math.pow(x-1,3)+1.2*Math.pow(x-1,2)},rnd=i=>{const s=Math.sin(i*127.1+11.7)*43758.5453;return s-Math.floor(s)};
const rgb=h=>[1,3,5].map(i=>parseInt(h.substr(i,2),16)/255);
let HZ,words,gl,mat,cam,scene,T3=THREE;
const HW=576,HH=896;
const vert=`uniform sampler2D tH;uniform float uMorph,uRise,uFlat,uN,uCol,uTime;varying vec2 vP;varying float vDrop;
float hs(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
void main(){vP=vec2(uv.x,1.-uv.y);vec2 h=texture2D(tH,vP).rg;float s=h.g*uN;float q=(floor(s)+smoothstep(.5,.95,fract(s)))/uN;
float z=mix(h.r*uFlat,q,uMorph)*uRise;vec3 p=position;vDrop=0.;
if(uCol>0.){vec2 ce=floor(p.xy/1.5);float r=hs(ce);float k=clamp(uCol*2.1-r*.7-abs(p.x)*.04,0.,1.);k=k*k;z=z*(1.-k)-k*3.*r;p.x+=(r-.5)*2.4*k;p.y+=(hs(ce+9.)-.5)*2.4*k-k*1.2;vDrop=k;}
gl_Position=projectionMatrix*modelViewMatrix*vec4(p.xy,z,1.);}`;
const frag=`precision highp float;uniform sampler2D tH,tN,tA;uniform float uMorph,uN,uPitch,uInv,uLev,uLineW,uTex,uAmb,uDif,uPaperA,uGam,uDark;uniform vec3 uL,uInk,uPaper,uLine;varying vec2 vP;varying float vDrop;
void main(){vec4 a=texture2D(tA,vP);float al=a.r,mk=a.g;vec3 nn=texture2D(tN,vP).rgb;vec2 xy=nn.rg*2.-1.;vec3 n=vec3(xy,sqrt(max(0.,1.-dot(xy,xy))));float ao=nn.b*1.2;
float T=texture2D(tH,vP).g;float lam=max(dot(n,normalize(uL)),0.);float tone=clamp((uAmb+uDif*lam)*ao*pow(al,.8),0.,1.);tone=pow(tone,uGam)*(1.-uDark);
float v=uInv>.5?tone:1.-tone;vec2 f=gl_FragCoord.xy*6.28318/uPitch;vec2 r=vec2(f.x*.7071+f.y*.7071,-f.x*.7071+f.y*.7071);float s=(cos(r.x)+cos(r.y))*.25+.5;
float S=T*uN,w=fwidth(S);vec3 col;float A;
float ht=clamp((v*mix(1.,uTex,uMorph)-(1.-s)*.94-.03)*uPitch*.62+.5,0.,1.);
if(uMorph<.5){if(mk<.01)discard;A=max(ht*mk,uPaperA*mk);col=mix(uPaper,uInk,A>0.?ht*mk/max(A,1e-4):0.);
 if(uLev>0.&&T>.02){float d=abs(fract(S-.5)-.5)/w;float i=floor(S+.5);float big=mod(i,5.)<.5?1.9:1.;float ln=(1.-smoothstep(uLineW*big-.6,uLineW*big+.6,d))*step(i,uLev)*step(.5,i);float hot=step(uLev-1.5,i);col=mix(col,uLine,ln);A=max(A,ln);}}
else{if(T<.015)discard;float fr=fract(S);float e=smoothstep(.5-w,.5+w,fr)*(1.-smoothstep(1.-w,1.,fr));e=max(e,1.-smoothstep(0.,w*1.3,fr));e=mix(e,.5,smoothstep(.7,1.6,w));float k=max(e,ht);col=mix(uPaper,uInk,k);A=1.;}
gl_FragColor=vec4(col*A,A);}`;
async function init(){
 const ld=u=>new Promise(r=>{const i=new Image;i.onload=()=>{const t=new T3.Texture(i);t.flipY=false;t.premultiplyAlpha=false;t.generateMipmaps=true;t.minFilter=T3.LinearMipmapLinearFilter;t.anisotropy=8;t.needsUpdate=true;r(t)};i.src=u});
 HZ=new Float32Array(await(await fetch('cache/hz.bin')).arrayBuffer());words=await(await fetch('cache/words.json')).json();
 const[tN,tA]=await Promise.all([ld('cache/n.png'),ld('cache/a.png')]);
 for(const[f,u,w]of[['P','../storyboard/cache/P-Black.woff2','900'],['S','../storyboard/cache/NotoSerifKR.ttf','200 900']]){const F=new FontFace(f,`url(${u})`,{weight:w});await F.load();document.fonts.add(F)}
 gl=new T3.WebGLRenderer({antialias:true,alpha:true,premultipliedAlpha:true,preserveDrawingBuffer:true});gl.setSize(W,H,false);gl.setClearColor(0,0);gl.getContext().getExtension('OES_texture_float_linear');
 const tH=new T3.DataTexture(HZ,HW,HH,T3.RGFormat,T3.FloatType);tH.internalFormat='RG32F';tH.minFilter=tH.magFilter=T3.LinearFilter;tH.needsUpdate=true;
 const u={tH,tN,tA,uMorph:0,uRise:1,uFlat:.6,uN:N,uCol:0,uTime:0,uPitch:13,uInv:0,uLev:0,uLineW:1.6,uTex:.55,uAmb:.16,uDif:1.05,uPaperA:0,uGam:.8,uDark:0,uL:new T3.Vector3(-.55,.5,.62),uInk:new T3.Color(),uPaper:new T3.Color(),uLine:new T3.Color()};
 mat=new T3.ShaderMaterial({uniforms:Object.fromEntries(Object.entries(u).map(([k,v])=>[k,{value:v}])),vertexShader:vert,fragmentShader:frag,transparent:true,side:T3.DoubleSide,extensions:{derivatives:true},blending:T3.NoBlending});
 scene=new T3.Scene();const m=new T3.Mesh(new T3.PlaneGeometry(36,56,432,672),mat);m.position.y=-10;scene.add(m);scene.userData.m=m;cam=new T3.PerspectiveCamera(20,W/H,1,600);
 window.ready=1}
const hz=(x,y)=>{const i=cl(Math.round((x+18)*16),0,HW-1),j=cl(Math.round((18-y)*16),0,HH-1),k=(j*HW+i)*2;return[HZ[k],HZ[k+1]]};
let last={};
// 얼굴 한 번 그리기: w=화면에 담을 가로 cm, tilt=눕히기, yaw=돌리기
function face(o){const d={x:0,y:0,w:24,tilt:0,yaw:0,roll:0,morph:0,rise:1,col:0,pitch:13,inv:0,lev:0,lineW:1.6,tex:.5,L:[-.55,.5,.62],ink:K,paper:P,line:R,paperA:0,amb:.16,dif:1.05,gam:.8,dark:0,zc:0,...o};
 const u=mat.uniforms,s=(k,v)=>u[k].value=v;s('uMorph',d.morph);s('uRise',d.rise);s('uCol',d.col);s('uPitch',d.pitch);s('uInv',d.inv);s('uLev',d.lev);s('uLineW',d.lineW);s('uTex',d.tex);s('uPaperA',d.paperA);s('uAmb',d.amb);s('uDif',d.dif);s('uGam',d.gam);s('uDark',d.dark);u.uL.value.set(...d.L);u.uInk.value.setRGB(...rgb(d.ink));u.uPaper.value.setRGB(...rgb(d.paper));u.uLine.value.setRGB(...rgb(d.line));
 const D=d.w*H/W/2/Math.tan(10*Math.PI/180),q=new T3.Matrix4().makeRotationX(-d.tilt).multiply(new T3.Matrix4().makeRotationZ(d.yaw));
 if(d.morph<.5)q.identity().makeRotationY(d.yaw).multiply(new T3.Matrix4().makeRotationX(d.tilt));
 const piv=new T3.Matrix4().makeTranslation(-d.x,-d.y,-d.zc),m=scene.userData.m;m.matrixAutoUpdate=false;m.matrix.copy(q).multiply(piv).multiply(new T3.Matrix4().makeTranslation(0,-10,0));m.matrixWorldNeedsUpdate=true;
 cam.position.set(0,0,D);cam.rotation.set(0,0,d.roll);cam.updateMatrixWorld();gl.render(scene,cam);last={d,M:new T3.Matrix4().copy(q).multiply(piv)};return gl.domElement}
function prj(x,y,up=0){const d=last.d,[z,t]=hz(x,y),s=t*N,q=(Math.floor(s)+ss(.5,.95,s%1))/N,v=new T3.Vector3(x,y,(d.morph>.5?q:z*.6)*d.rise+up).applyMatrix4(last.M).project(cam);return[(v.x+1)*W/2,(1-v.y)*H/2]}
// 글자
function tx(s,x,y,sz,o={}){const{t=9,col=P,f='P',al='left',box,pad=.16,ls=-.05,sl=1.35,rot=0,stroke,d=.17}=o;if(t<0)return;const k=mix(sl,1,out(t/d));g.save();g.font=`900 ${sz}px ${f}`;g.letterSpacing=(f=='S'?0:ls*sz)+'px';g.textBaseline='alphabetic';const w=g.measureText(s).width;g.translate(al=='left'?x:al=='center'?x-w/2:x-w,y);g.translate(w/2,-sz*.36);g.rotate(rot);g.scale(k,k);g.globalAlpha=cl(t/.04+.3);
 if(box){g.fillStyle=box;g.fillRect(-w/2-sz*pad*1.6,-sz*.5-sz*pad,w+sz*pad*3.2,sz+sz*pad*1.9)}
 if(stroke){g.strokeStyle=col;g.lineWidth=stroke;g.strokeText(s,-w/2,sz*.36)}else{g.fillStyle=col;g.fillText(s,-w/2,sz*.36)}g.restore();return w}
function seal(s,x,y,sz,t,col=R,ink=P,rot=-.08){if(t<0)return;const k=mix(2.4,1,out(t/.12));g.save();g.translate(x,y);g.rotate(rot);g.scale(k,k);g.globalAlpha=cl(t/.05);g.fillStyle=col;g.beginPath();const n=28;for(let i=0;i<n*4;i++){const e=i/n|0,u=(i%n)/n*2-1,j=(rnd(i+3)-.5)*sz*.03,q=sz/2+j;const[a,b]=[[u*sz/2,-q],[q,u*sz/2],[-u*sz/2,q],[-q,-u*sz/2]][e];i?g.lineTo(a,b):g.moveTo(a,b)}g.fill();g.fillStyle=ink;g.font=`900 ${sz*.78}px S`;g.textAlign='center';g.textBaseline='middle';g.fillText(s,0,sz*.0);g.restore()}
const bg=k=>{g.fillStyle=k;g.fillRect(0,0,W,H)};
const put=(im,mode='source-over')=>{g.globalCompositeOperation=mode;g.drawImage(im,0,0);g.globalCompositeOperation='source-over'};
// 갓 쓴 사람
function man(x,y,s,col,eye,rot=0,a=1,ol=K,lg=0){const px=Math.sign(rot)*88*(Math.abs(rot)>.05?1:0);g.save();g.translate(x+px*s,y);g.rotate(rot);g.scale(s,s);g.translate(-px,0);g.globalAlpha=a;g.fillStyle=col;g.strokeStyle=ol;g.lineWidth=5;g.lineJoin='round';const F=()=>{g.stroke();g.fill()};g.beginPath();g.moveTo(-20,-256);g.quadraticCurveTo(-92,-240,-112,-150);g.lineTo(-138,-42);g.quadraticCurveTo(-104,-22,-78,-50);g.lineTo(-88-lg*.1,lg);g.lineTo(88+lg*.1,lg);g.lineTo(78,-50);g.quadraticCurveTo(104,-22,138,-42);g.lineTo(112,-150);g.quadraticCurveTo(92,-240,20,-256);g.closePath();F();g.beginPath();g.ellipse(0,-292,37,48,0,0,7);F();g.beginPath();g.moveTo(-34,-338);g.lineTo(-30,-400);g.quadraticCurveTo(0,-412,30,-400);g.lineTo(34,-338);g.closePath();F();g.beginPath();g.ellipse(0,-334,112,17,0,0,7);F();
 if(eye){g.fillStyle=eye;for(const k of[-1,1]){g.beginPath();g.moveTo(k*6,-296);g.lineTo(k*25,-305);g.lineTo(k*21,-294);g.closePath();g.fill()}}g.restore()}
// 엽전
function coin(x,y,r,rot,sq,a=0){g.save();g.translate(x,y);g.rotate(a);g.scale(1,Math.max(.12,Math.abs(sq)));g.lineWidth=r*.11;g.strokeStyle=K;g.fillStyle='#c98f00';g.beginPath();g.arc(0,r*.1,r,0,7);g.fill();g.stroke();g.fillStyle=P;g.beginPath();g.arc(0,0,r,0,7);g.fill();g.stroke();g.rotate(rot);g.lineWidth=r*.07;g.beginPath();g.arc(0,0,r*.82,0,7);g.stroke();g.fillStyle=K;g.fillRect(-r*.24,-r*.24,r*.48,r*.48);g.font=`900 ${r*.4}px S`;g.textAlign='center';g.textBaseline='middle';[['常',0,-.53],['平',0,.53],['通',.53,0],['寶',-.53,0]].forEach(([s,a,b])=>g.fillText(s,a*r,b*r));g.restore()}
function chest(x,y,w,h,on,ch){g.save();g.translate(x,y);g.fillStyle=on?Y:'#1c1c1c';g.strokeStyle=on?K:'#3a3a3a';g.lineWidth=6;g.fillRect(0,0,w,h);g.strokeRect(0,0,w,h);g.beginPath();g.moveTo(0,h*.3);g.lineTo(w,h*.3);g.stroke();g.fillStyle=on?K:'#3a3a3a';g.fillRect(w*.08,0,w*.06,h);g.fillRect(w*.86,0,w*.06,h);if(on){g.font=`900 ${h*.52}px S`;g.textAlign='center';g.textBaseline='middle';g.fillText(ch,w/2,h*.66)}else{g.beginPath();g.arc(w/2,h*.42,h*.09,0,7);g.fill()}g.restore()}
const age=[[0,8.2,16],[0,5.2,28],[-2.4,4.9,31],[-4.7,5.0,34],[-3.4,2.9,38],[0,2.9,41],[0,.8,45],[0,-1.3,48],[0,-3.4,51],[1.5,-4.1,53],[2.9,-4.6,56]],rest=[[2.2,-6.3,59],[0,-5.1,60],[0,-7.0,61],[0,-9.3,71]];
function cr(p,n=14){const o=[];for(let i=0;i<p.length-1;i++){const a=p[i-1]||p[i],b=p[i],d=p[i+1],e=p[i+2]||d;for(let k=0;k<n;k++){const t=k/n,f=j=>.5*(2*b[j]+(d[j]-a[j])*t+(2*a[j]-5*b[j]+4*d[j]-e[j])*t*t+(3*b[j]-a[j]-3*d[j]+e[j])*t*t*t);o.push([f(0),f(1),mix(b[2],d[2],t)])}}o.push(p[p.length-1]);return o}
const AG=cr(age),RS=cr([age[age.length-1],...rest]);
const SC=[[0,hook],[4,lines],[8,rise],[16,nose],[24,cheek],[32,brow],[40,trail],[44,fall],[52,karma],[56,loop]];
const wt=(i,j=0)=>words[i].words[j][0];
function kick(b){return(b>=8&&b<40)||b>=52?Math.exp(-(b%1)*B*10):0}
function seek(t){const b=t/B;let i=SC.length-1;while(SC[i][0]>b+1e-6)i--;g.setTransform(1,0,0,1,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over';
 const k=kick(b),z=1+.03*k;g.save();g.translate(W/2,H/2);g.scale(z,z);g.translate(-W/2,-H/2);SC[i][1](t,b-SC[i][0],b);g.restore()}
// 0 훅
function hook(t,b){bg(K);const sw=mix(-1.1,.9,ss(0,4,b)),L=[sw,.35,.55];let im;
 if(b<1)im=face({x:-3.3,y:2.95,w:mix(7.6,7.0,b),inv:1,ink:P,pitch:19,L:[mix(-1.2,-.5,b),.4,.5],amb:.1,gam:.75});
 else if(b<1.75)im=face({x:0,y:-5.2,w:mix(8.6,8.0,b-1),inv:1,ink:P,pitch:19,L:[.9,.4,.5],amb:.1,gam:.75});
 else im=face({x:0,y:2.75,w:mix(13.2,12.0,out((b-1.75)/2.2)),inv:1,ink:P,pitch:17,L,amb:.1,gam:.72,roll:mix(.03,0,out((b-1.75)))});
 g.save();g.beginPath();g.rect(0,520,W,800);g.clip();put(im);g.restore();
 tx('이 상을',56,420,300,{t:t+.2});tx('조심하라',50,1560,282,{t:t-wt(0,2)});
 seal('貪',900,1700,210,b-3);g.globalAlpha=.75;tx('창작, 가상의 인물',60,1710,40,{ls:-.02});g.globalAlpha=1}
// 1 등고선
function lines(t,b){bg(P);const q=out(b/4),lev=Math.floor(cl(b/3.35)*23*2)/2;
 if(b<3.5){put(face({y:mix(1.5,.6,q),w:mix(34,23,q),pitch:12,lev,lineW:2.3,L:[mix(-.9,-.3,q),.5,.62]}))}else{bg(R);put(face({y:.6,w:23,morph:1,rise:.02,tex:0,pitch:12,paper:R,ink:P}))}
 if(b<3.5){tx('얼굴에서',60,1440,118,{t:t-wt(1,1),box:K});tx('다섯 산을 본다',60,1606,118,{t:t-wt(1,2),box:K})}}
// 2 산맥
const FL=[['南',0,7.0,R,P],['東',5,.2,U,P],['西',-5,.2,P,K],['中',0,-1.2,Y,K],['北',0,-9.3,K,P]];
function rise(t,b){const n=Math.floor(b)-1,col=b<1?P:b<6?[R,U,P,Y,K][cl(n,0,4)]:P;bg(col);const r=back(b/.9),til=mix(0,.98,out(b/1.1)),yaw=mix(-.5,.42,ss(0,8,b)),push=ss(6,8,b);
 const im=face({x:0,y:mix(mix(.6,2.6,out(b)),-1,push),w:mix(mix(23,26,out(b)),13,push*push),tilt:til,yaw,morph:1,rise:1.15*r,tex:.42,pitch:9,zc:mix(2.5,5,push),L:[-.6,.6,.5],amb:.3,paper:P,ink:K});
 if(b<6.6)tx('산 다섯',540,350,290,{t:t-8*B,al:'center',col:col==P||col==Y?K:P});put(im);
 FL.forEach(([s,x,y,f,k],i)=>{const a=b-1-i;if(a<0||push>.6)return;const[u,v]=prj(x,y),[,v2]=prj(x,y,5.2+(i==0?1.2:0)),h=(v-v2)*back(a/.3);g.lineWidth=15;g.strokeStyle=P;g.beginPath();g.moveTo(u,v);g.lineTo(u,v-h);g.stroke();g.lineWidth=8;g.strokeStyle=K;g.stroke();if(a<.7){g.globalAlpha=1-a/.7;g.lineWidth=9;g.strokeStyle=f==P?K:f;g.beginPath();g.ellipse(u,v,30+a*240,(30+a*240)*.5,0,0,7);g.stroke();g.globalAlpha=1}const sz=132,sx=i==2||i==0?-sz:0,wv=Math.sin(t*9+i)*6;g.fillStyle=f;g.strokeStyle=f==K?P:K;g.lineWidth=7;g.beginPath();g.moveTo(u+sx,v-h);g.quadraticCurveTo(u+sx+sz/2,v-h+wv,u+sx+sz,v-h);g.lineTo(u+sx+sz,v-h+sz);g.quadraticCurveTo(u+sx+sz/2,v-h+sz+wv,u+sx,v-h+sz);g.closePath();g.fill();g.stroke();g.fillStyle=k;g.font='900 104px S';g.textAlign='center';g.textBaseline='middle';g.fillText(s,u+sx+sz/2,v-h+sz/2);g.textAlign='left'})}
// 3 코
const CN=Array.from({length:190},(_,i)=>({t:3.45+i*.022,x:60+rnd(i)*960,r:62+rnd(i+50)*26,a:rnd(i+9)*6,s:rnd(i+77)*8+5}));
function nose(t,b){bg(Y);tx('中',540,1090,1180,{f:'S',al:'center',col:P,t:t-16*B,sl:1.6});
 const two=b>=3.5,q=two?out((b-3.5)/4):out(b/3.5);put(two?face({x:0,y:-.4,w:mix(13.5,11.5,q),yaw:mix(-.5,-.3,q),tilt:-.12,pitch:16,L:[.7,.5,.5],lev:0}):face({x:0,y:-.1,w:mix(13,10.6,q),pitch:16,L:[mix(-1,-.3,q),.5,.6],lev:cl(b*9,0,23),lineW:3}),'multiply');
 if(!two){tx('가운데 산',60,1500,128,{t:t-wt(2,0),box:K,col:Y});tx('코',60,1690,150,{t:t-wt(2,2),box:K})}
 CN.forEach((o,i)=>{const a=(b-o.t)*B;if(a<0)return;const row=Math.floor(i/10),yl=1930-row*44+rnd(i+5)*24,side=i%2?1:-1,x0=540+(rnd(i+31)-.5)*90,tf=.34,ht=870;let x,y,sq,ro=o.a;if(a<tf){x=x0;y=mix(-160,ht,a/tf*(.4+.6*a/tf));sq=Math.cos(a*o.s*4)}else{const d=a-tf,T=.52,u=cl(d/T);x=mix(x0,o.x,u);y=mix(ht,yl,u*u)-Math.sin(u*Math.PI)*210;sq=u<1?Math.cos(a*o.s*4):.62+.3*rnd(i+2);ro+=u*3}coin(x,y,o.r,ro,sq,u_(a,tf)*(rnd(i+8)-.5))});
 if(two){const h=t-wt(3,0);tx('한번 쥔 재물은',540,330,140,{t:h,al:'center',box:K,col:Y});tx('놓지 않는다',540,540,170,{t:t-wt(3,3),al:'center',box:K})}}
const u_=(a,f)=>cl((a-f)/.5);
// 4 광대
const CR=Array.from({length:22},(_,i)=>{const r=i/22,s=.85+1.0*r;return{t:3.5+i*.2,x:((i*.618)%1)*1180-50,y:mix(1610,2130,r),s}});
function cheek(t,b){const o=out(b/.45);g.fillStyle=P;g.fillRect(0,0,540,H);g.fillStyle=U;g.fillRect(540,0,540,H);
 tx('東',806,486,500,{f:'S',al:'center',col:P,t:t-wt(4,0)+.03});tx('西',274,486,500,{f:'S',al:'center',col:K,t:t-wt(4,1)});const im=face({x:0,y:-.6,w:mix(17.5,15.2,ss(0,8,b)),pitch:14,L:[mix(-.9,.9,ss(0,8,b)),.45,.55],yaw:mix(-.12,.12,ss(0,8,b))});
 g.globalCompositeOperation='multiply';g.save();g.beginPath();g.rect(0,570,540,H);g.clip();g.drawImage(im,0,(1-o)*1500+120);g.restore();g.save();g.beginPath();g.rect(540,570,540,H);g.clip();g.drawImage(im,0,(1-o)*-1500+120);g.restore();g.globalCompositeOperation='source-over';
 if(b<3.5)tx('광대',540,1640,230,{t:t-wt(4,2),al:'center',box:K});
 CR.forEach((m,i)=>{const a=(b-m.t)*B;if(a<0)return;const e=back(a/.22);g.lineWidth=5;man(m.x,m.y+(1-e)*460,m.s,K,i%3==1?R:P,Math.sin(t*2+i)*.02,1,P,400)});
 if(b>=3.4){tx('권세가 높으니',540,1010,142,{t:t-wt(5,0),al:'center',box:K});tx('욕심이 모인다',540,1210,142,{t:t-wt(5,3),al:'center',box:R})}}
// 5 이마
function brow(t,b){bg(R);const dk=ss(3.4,5.2,b),sp=b-5.35;tx('南',540,1030,1160,{f:'S',al:'center',col:P,t:t-32*B,sl:1.6});
 const im=face({x:0,y:mix(5.4,4.4,ss(0,5,b)),w:mix(15.5,13.4,ss(0,5,b)),pitch:15,L:[mix(-.5,0,dk),mix(.5,1.6,dk),mix(.6,.28,dk)],amb:mix(.16,.03,dk),lev:b<3.4?cl(b*9,0,23):0,line:P,lineW:2.6,gam:mix(.8,1.15,dk)});
 if(sp<0){g.save();g.beginPath();g.rect(0,700,W,H);g.clip();put(im,'multiply');g.restore();if(b<3.4){tx('남쪽 산',60,1560,140,{t:t-wt(6,0),box:K});tx('이마',60,1760,170,{t:t-wt(6,2),box:K,col:P})}else tx('그늘이 깊다',540,1640,185,{t:t-wt(7,0),al:'center',box:K})}
 else{const o=out(sp/.55)*760;g.save();g.beginPath();g.rect(0,960-o,W,2*o);g.clip();bg(K);const ch='貨秘金銀穀帛田奴印契',cw=238,hh=196;for(let r=0;r<7;r++)for(let q=0;q<4;q++){const i=r*4+q,ord=(i*11)%28,on=sp*B>.14+ord*.032;chest(42+q*252,236+r*214,cw,hh,on,ch[(i*7)%ch.length])}g.restore();
  for(const s of[-1,1]){g.save();g.beginPath();s<0?g.rect(0,-900,W,1860):g.rect(0,960,W,1860);g.translate(0,s*o);g.beginPath();s<0?g.rect(0,-40,W,1000):g.rect(0,960,W,1000);g.clip();bg(R);put(im,'multiply');g.fillStyle=K;g.fillRect(0,s<0?944:960,W,16);g.restore()}
  tx('숨긴 것이 많다',540,1010,166,{t:t-wt(8,0),al:'center',box:R})}}
// 6 나이 길
function trail(t,b){bg(P);const q=cl((t-40*B)/(wt(9,2)-40*B+.25)),pr=q*q*(3-2*q),n=Math.floor(pr*(AG.length-1)+1e-6),now=AG[n],a=Math.max(1,Math.round(n==0?pr*400:now[2])),end=q>=1;
 put(face({x:0,y:1.2,w:mix(25,20.5,pr),tilt:.34,yaw:mix(.1,-.05,pr),morph:1,rise:.6,tex:0,pitch:10,zc:2}));
 const ln=(A,c,w,ds)=>{g.beginPath();A.forEach((p,i)=>{const[u,v]=prj(p[0],p[1],.15);i?g.lineTo(u,v):g.moveTo(u,v)});g.lineJoin=g.lineCap='round';g.setLineDash(ds||[]);g.strokeStyle=c;g.lineWidth=w;g.stroke();g.setLineDash([])};
 ln(AG.slice(0,n+1),P,42);ln(AG.slice(0,n+1),R,24);if(end){ln(RS,P,26);ln(RS,K,11,[3,30])}
 const[u,v]=prj(now[0],now[1],.15),pu=end?1+.25*Math.sin((t-29)*30)*Math.exp(-(t-wt(9,2)-.25)*4):1;g.fillStyle=R;g.strokeStyle=P;g.lineWidth=12;g.beginPath();g.arc(u,v,36*pu,0,7);g.fill();g.stroke();
 if(end){g.strokeStyle=K;g.lineWidth=16;g.beginPath();for(const s of[-1,1]){g.moveTo(u-64,v-64*s);g.lineTo(u+64,v+64*s)}g.stroke()}
 tx(String(end?56:Math.min(a,56)),50,470,500,{col:end?R:K,ls:-.07});tx('끊긴다',1020,1700,210,{al:'right',t:t-wt(9,2),box:K})}
// 7 쓰러지는 사람들
function fall(t,b,bb){bg(K);const ey=ss(4.3,6.6,b)*(1-ss(7.55,7.7,b));
 if(ey>0){g.globalAlpha=1;put(face({x:0,y:-1.6,w:17,inv:1,ink:P,pitch:15,L:[.05,-.7,.5],amb:.02,dif:1.1,gam:1.0,dark:1-ey}));g.globalAlpha=1;g.fillStyle=K;g.fillRect(0,1330,W,700)}
 g.save();g.beginPath();g.rect(0,0,W,1330);g.clip();const fx=[3,5,1,6,0,4,2];for(let i=0;i<7;i++){const k=fx.indexOf(i),t0=2.5+k*.5,a=(b-t0)*B,s=i%2?1:-1,f=inn(cl(a/.26)),bo=a>.26?Math.exp(-(a-.26)*12)*Math.sin((a-.26)*40)*.06:0,fade=1-ss(.3,.75,a);man(150+i*130,1330,1.12,P,K,a>0?s*(f*1.52-bo):0,fade)}g.restore();
 g.fillStyle=P;g.fillRect(0,1330,W,7);
 if(b<2)tx('그런데',540,760,330,{t:t-wt(10,0),al:'center'});else if(t<wt(12,0)-.02){tx('먼저',540,520,250,{t:t-wt(11,0),al:'center'});tx('쓰러진 건',540,790,250,{t:t-wt(11,1),al:'center'})}else if(b<7.6){tx('곁에 있던',540,1530,150,{t:t-wt(12,0),al:'center',box:K});tx('자들이었다',540,1760,190,{t:t-wt(12,2),al:'center',box:R})}}
// 8 업보
function karma(t,b){const fl=b<.12;bg(fl?P:R);const co=cl((b-1.9)/2.1),sh=(b>1.8?1:.4)*14*Math.exp(-((b*2)%1)*2.4);g.save();g.translate((rnd(Math.floor(t*30))-.5)*sh*2,(rnd(Math.floor(t*30)+7)-.5)*sh*2);
 tx('업보는',540,470,370,{t:t-wt(13,0),al:'center'});put(face({x:0,y:-.5,w:mix(25,20,b/4),tilt:1.02,yaw:mix(.5,-.15,b/4),morph:1,rise:1.25*back(b/.7+.25),col:co,tex:.42,pitch:9,zc:2.5,amb:.3,L:[-.6,.6,.5]}));
 if(co>0)for(let i=0;i<90;i++){const a=(b-1.95-rnd(i)*1.3)*B;if(a<0)continue;const an=rnd(i+3)*6.28,v=260+rnd(i+6)*900;g.fillStyle=i%3?K:P;const s=12+rnd(i+1)*34;g.save();g.translate(540+Math.cos(an)*v*a*1.3,1120+Math.sin(an)*v*a*.8-500*a+1100*a*a);g.rotate(a*9+i);g.fillRect(-s/2,-s/2,s,s);g.restore()}
 g.restore();tx('혼자 오지',540,1560,210,{t:t-wt(14,0),al:'center',box:K});tx('않는다',540,1790,210,{t:t-wt(14,2),al:'center',box:K})}
// 9 되감기, 첫 장면으로
function loop(t,b){const i=Math.floor(b*2);if(b>=3){hook(t-DUR,b-4);return}
 const S=[[Y,'中',P,{x:0,y:-.2,w:9.5,pitch:17}],[U,'東',P,{x:4.6,y:.2,w:9,pitch:17,L:[.9,.4,.5]}],[P,'西',K,{x:-4.6,y:.2,w:9,pitch:17}],[R,'南',P,{x:0,y:6.0,w:12,pitch:16}],[K,'北',P,{x:0,y:-8.4,w:12,pitch:16,inv:1,ink:P}],[R,'貪',P,{x:0,y:1.6,w:22,pitch:12}]][i];bg(S[0]);tx(S[1],540,1330,1060,{f:'S',al:'center',col:S[2],t:(b*2%1)*B/2,sl:1.25});put(face({...S[3],w:S[3].w*(1.06-.06*(b*2%1))}),S[0]==K?'source-over':'multiply')}
init();
