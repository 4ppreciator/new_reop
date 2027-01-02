#!/usr/bin/env node
// 모든 프레임을 그려 보고 문제를 찾는다: check.mjs 폴더
import {open} from './pw.mjs';import os from 'os';const dir=process.argv[2],K=Math.min(4,os.cpus().length),[b,...P]=await open(dir,'?s=0.3333',K);
const R=await Promise.all(P.map((p,k)=>p.evaluate(([k,K])=>{const n=Math.round(DUR*30),a=Math.round(n*k/K),z=Math.round(n*(k+1)/K),o={err:[],round:[],still:[],cut:[],small:[],foreign:{},red:[],dark:[],over:[],tiny:[],top:[]},sp=norm(PLAN.caps.map(c=>c.lines.flat().map(q=>q.w).join('')).join(''));
  let T=0,mx=1,tx=[];window.ROUND=(x,y)=>{const m=Math.abs(g.getTransform().a/S);if(x*m>=7)mx=Math.max(mx,x/y,y/x)};
  window.LOG=(s,x,y,size,al)=>{if(!s.trim()||g.globalAlpha<.25)return;const m=g.getTransform(),w=g.measureText(s).width,l=al==='left'?x:al==='right'?x-w:x-w/2,A=(X,Y)=>[(m.a*X+m.c*Y+m.e)/S,(m.b*X+m.d*Y+m.f)/S],[x0,y0]=A(l,y-size*.45),[x1,y1]=A(l+w,y+size*.45);const k=Math.hypot(m.a,m.b)/S;tx.push({s,x0:Math.min(x0,x1),x1:Math.max(x0,x1),y0:Math.min(y0,y1),y1:Math.max(y0,y1),z:size*k,cap:window.CAPTION})};
  const add=(L,T,m)=>{const q=L[L.length-1];if(q&&T-q[1]<.12&&q[2]===m)q[1]=T;else L.push([T,T,m])};let pv=null;
  for(let i=Math.max(0,a-1);i<z;i++){T=i/30;mx=1;tx=[];try{frame(T)}catch(e){add(o.err,T,e.message);continue}if(i<a){}
    const d=g.getImageData(0,0,cv.width,Math.round(810*S)).data;let df=0,lit=0,rd=0,y0=1e9,y1=-1,x0=1e9,x1=-1;for(let j=0;j<d.length;j+=16){const v=d[j+1];if(v>95||d[j]>150){const Y=(j>>2)/cv.width|0,X=(j>>2)%cv.width;if(Y<y0)y0=Y;if(Y>y1)y1=Y;if(X<x0)x0=X;if(X>x1)x1=X}if(pv)df+=Math.abs(v-pv[j>>4]);if(d[j]>60)lit++;if(d[j]>150&&d[j+1]<90)rd++}const N=d.length>>4;
    const c=new Uint8Array(N);for(let j=0;j<N;j++)c[j]=d[(j<<4)+1];if(pv&&df/N<.05)add(o.still,T,'');pv=c;if(i<a)continue;
    if(y1>=0){const h=(y1-y0)/S,ww=(x1-x0)/S;if(h<110&&ww<260)add(o.tiny,T,'');if(y0/S>520)add(o.top,T,'')}if(mx>1.07)add(o.round,T,'');if(lit/N<.0006)add(o.dark,T,'');const t=PLAN.v[i];if(rd/N>.0004&&!PLAN.thread&&!PLAN.accent_on.some(([p,q])=>t>=p-.3&&t<=q+.3))add(o.red,T,'');
    const ts=tx.filter(q=>!q.cap);for(const q of ts){if(q.x0<6||q.x1>714||q.y0<40)add(o.cut,T,q.s);if(q.y1>812)add(o.over,T,q.s);if(q.z<17&&q.z>4&&q.s.length>1)add(o.small,T,q.s);const u=norm(q.s);if(u&&!sp.includes(u))(o.foreign[q.s]=o.foreign[q.s]||[T,T])[1]=T}
    for(let p=0;p<ts.length;p++)for(let r=p+1;r<ts.length;r++){const A=ts[p],B=ts[r],w=Math.min(A.x1,B.x1)-Math.max(A.x0,B.x0),h=Math.min(A.y1,B.y1)-Math.max(A.y0,B.y0);if(w>6&&h>6&&A.s!==B.s)add(o.over,T,A.s+' ↔ '+B.s)}}
  return o},[k,K])));await b.close();
const M=k=>R.flatMap(r=>r[k]),f=(L,min=0)=>L.filter(q=>q[1]-q[0]>=min).map(q=>`${q[0].toFixed(1)}${q[1]-q[0]>.1?'~'+q[1].toFixed(1):''}${q[2]?` "${q[2]}"`:''}`),show=(n,L,why)=>{console.log(`${L.length?'✗':'✓'} ${n}${L.length?': '+L.slice(0,10).join(', ')+(L.length>10?` 외 ${L.length-10}곳`:''):''}${L.length&&why?'\n    → '+why:''}`);return L.length};
let bad=0;bad+=show('그리다 멈춘 곳',f(M('err')));bad+=show('공 찌그러짐(1.07배 초과)',f(M('round')),'공은 늘 원으로 보여야 한다');bad+=show('멈춘 화면(0.6초 이상)',f(M('still'),.6),'일부러 둔 침묵이 아니면 카메라나 반응을 넣는다');bad+=show('빈 화면(0.3초 이상)',f(M('dark'),.3));bad+=show('잘린 글자',f(M('cut'),.15),'카메라 배율이나 글자 자리를 고친다');bad+=show('겹친 글자',f(M('over'),.15));bad+=show('너무 작은 글자',f(M('small'),.3));
if(R.length)bad+=show('정한 곳 밖의 빨강',f(M('red'),.1),'빨강은 한 가지 뜻에만 쓴다(plan.json 의 accent_on)');
const hint=(n,L,why)=>console.log(`${L.length?'?':'✓'} ${n}${L.length?': '+L.slice(0,10).join(', ')+'\n    → '+why:''}`);
hint('주인공이 너무 작은 곳(1.2초 이상)',f(M('tiny'),1.2),'카메라를 당기거나 물건을 키운다. 외로움을 말하는 장면이면 그대로 둔다');hint('위쪽이 빈 곳(1.5초 이상)',f(M('top'),1.5),'세로 화면의 위를 쓴다: 생각, 쌓이는 것, 내려오는 것, 멀리 이어지는 줄. 또는 shots 의 y 를 주인공 높이(공이면 650 안팎)로 내린다');
const F={};for(const r of R)for(const [s,[a,z]] of Object.entries(r.foreign))F[s]=F[s]?[Math.min(F[s][0],a),Math.max(F[s][1],z)]:[a,z];const L=Object.entries(F).filter(([,[a,z]])=>z-a>.12).map(([s,[a,z]])=>`"${s}" ${a.toFixed(1)}~${z.toFixed(1)}`);console.log(`${L.length?'?':'✓'} 말에 없는 글자${L.length?': '+L.join(', ')+'\n    → 말을 그대로 줄인 이름표인지 하나씩 본다. 새로운 사실·날짜·설명이면 뺀다(특히 끝부분)':''}`);
process.exitCode=bad?1:0;
