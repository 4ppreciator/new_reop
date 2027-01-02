#!/usr/bin/env node
// 연출 살펴보기: sheet.mjs 폴더 출력.jpg [시작 간격 장수] [열=8]      시작을 생략하면 장면마다 4장
//               sheet.mjs 폴더 출력폴더 --still 12.3 15.0 ...         원본 크기 한 장씩
import fs from 'fs';import path from 'path';import {open} from './pw.mjs';const [,,dir,out,...r]=process.argv;
if(r[0]==='--still'){const [b,p]=await open(dir);fs.mkdirSync(out,{recursive:true});for(const t of r.slice(1)){const u=await p.evaluate(t=>{frame(+t);return cv.toDataURL('image/png')},t);fs.writeFileSync(path.join(out,`t${t}.png`),Buffer.from(u.slice(22),'base64'))}await b.close();process.exit()}
const [b,p]=await open(dir,'?s=0.75'),u=await p.evaluate(([r])=>{const cols=+(r[3]||8);let L=[];if(r.length>=3)for(let i=0;i<+r[2];i++)L.push([+r[0]+i*+r[1],'']);else{const inv=x=>{let k=PLAN.v.findIndex((v,i)=>i/30>=PLAN.m.body&&v>=x);return k<0?PLAN.m.end:k/30};L.push([0,'첫 화면']);for(const s of PLAN.scenes){const a=inv(Math.max(s.a,PLAN.m.T0)),z=Math.min(PLAN.m.end,inv(s.b));for(const q of[.12,.4,.68,.93])L.push([lerp(a,z,q),q<.2?s.id:''])}L.push([DUR-.3,'이음'],[DUR-.02,'끝'])}
  const w0=230,h0=294,c=document.createElement('canvas');c.width=cols*(w0+4);c.height=Math.ceil(L.length/cols)*(h0+4);const x=c.getContext('2d');x.fillStyle='#6a6a6a';x.fillRect(0,0,c.width,c.height);L.forEach(([t,n],i)=>{frame(t);const X=i%cols*(w0+4),Y=(i/cols|0)*(h0+4);x.drawImage(cv,0,40*S,W*S,920*S,X,Y,w0,h0);x.fillStyle='#ff0';x.font='13px sans-serif';x.fillText(t.toFixed(2)+' '+n,X+4,Y+14)});return c.toDataURL('image/jpeg',.9)},[r]);
fs.writeFileSync(out,Buffer.from(u.split(',')[1],'base64'));await b.close();
