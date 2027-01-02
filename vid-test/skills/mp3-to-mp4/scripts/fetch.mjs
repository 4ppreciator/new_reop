#!/usr/bin/env node
// 국기·로고·나라 모양 받기. 결과는 폴더/art.js 에 쌓이고, 화면에서는 회색조로 바뀐다.
//   fetch.mjs 폴더 flag kr us un         국기(flag-icons, MIT). 두 글자 나라 부호, 유엔은 un, 유럽연합은 eu
//   fetch.mjs 폴더 land "Japan" "France"  나라 모양(Natural Earth, 공공 영역). 영어 이름. 한국은 엔진에 들어 있다('Korea')
//   fetch.mjs 폴더 logo 이름 주소|파일    로고. 위키미디어 공용 등 공식 원본 SVG·PNG. 흰 선으로 바꾸려면 끝에 --white
import fs from 'fs';import path from 'path';import {execFileSync} from 'child_process';
const [,,dir,kind,...a]=process.argv,F=path.join(dir,'art.js'),src=fs.readFileSync(F,'utf8'),ART=JSON.parse(src.slice(src.indexOf('{'),src.lastIndexOf('}')+1)),get=u=>execFileSync('curl',['-sSfL','--max-time','60','-A','Mozilla/5.0',u],{maxBuffer:5e7}),CDN='https://cdn.jsdelivr.net/npm/';
const uri=(b,t)=>`data:${t};base64,`+Buffer.from(b).toString('base64'),sized=s=>{const v=s.match(/viewBox="([^"]+)"/),[w,h]=v?v[1].trim().split(/[ ,]+/).slice(2).map(Number):[+(s.match(/width="([\d.]+)/)||[0,400])[1],+(s.match(/height="([\d.]+)/)||[0,400])[1]],K=700/Math.max(w,h);return s.replace(/<svg[^>]*>/,m=>m.replace(/\s(width|height)="[^"]*"/g,'').replace('<svg',`<svg width="${Math.round(w*K)}" height="${Math.round(h*K)}"${v?'':` viewBox="0 0 ${w} ${h}"`}`))};
if(kind==='flag')for(const k of a){ART.img[k]=uri(sized(get(`${CDN}flag-icons@7/flags/4x3/${k}.svg`).toString()),'image/svg+xml');console.log('국기',k)}
else if(kind==='logo'){const white=a.includes('--white'),[k,u]=a.filter(q=>q!=='--white'),b=/^https?:/.test(u)?get(u):fs.readFileSync(u),svg=b.toString('utf8',0,600).includes('<svg')||/\.svg$/i.test(u);if(svg){let s=sized(b.toString());if(white)s=s.replace(/fill:\s*#[0-9a-fA-F]{3,6}/g,'fill:#f6f6f6').replace(/fill="#[0-9a-fA-F]{3,6}"/g,'fill="#f6f6f6"');ART.img[k]=uri(s,'image/svg+xml')}else ART.img[k]=uri(b,b[0]===0x89?'image/png':'image/jpeg');console.log('로고',k,'— 쓰기 전에 이용 조건을 확인하고 사용자에게 알린다')}
else if(kind==='land'){const w=JSON.parse(get(CDN+'world-atlas@2/countries-50m.json')),{scale:sc,translate:tr}=w.transform,arc=w.arcs.map(r=>{let x=0,y=0;return r.map(([p,q])=>{x+=p;y+=q;return[x*sc[0]+tr[0],y*sc[1]+tr[1]]})}),ringOf=r=>r.flatMap((i,n)=>{const p=i<0?[...arc[~i]].reverse():arc[i];return n?p.slice(1):p});
  for(const n of a){const G=w.objects.countries.geometries,c=G.find(q=>q.properties.name.toLowerCase()===n.toLowerCase());if(!c){console.error('없음:',n,'/ 비슷한 이름:',G.map(q=>q.properties.name).filter(q=>q.toLowerCase().includes(n.toLowerCase().slice(0,4))).join(', '));process.exitCode=1;continue}
    let R=(c.type==='Polygon'?[c.arcs]:c.arcs).map(p=>ringOf(p[0]));const A=p=>Math.abs(p.reduce((s,q,i)=>{const r=p[(i+1)%p.length];return s+q[0]*r[1]-r[0]*q[1]},0)/2),big=R.reduce((p,q)=>A(p)>A(q)?p:q),mid=k=>(Math.min(...big.map(q=>q[k]))+Math.max(...big.map(q=>q[k])))/2,lon=mid(0),lat=mid(1),kx=Math.cos(lat*Math.PI/180),am=A(big);
    // 본토에서 너무 먼 섬과 아주 작은 섬은 뺀다
    R=R.filter(p=>A(p)>am*.002&&Math.abs(p[0][0]-lon)<40&&Math.abs(p[0][1]-lat)<25).map(p=>p.map(([x,y])=>[+((x-lon)*kx).toFixed(3),+(lat-y).toFixed(3)]));const X=R.flat().map(q=>q[0]),Y=R.flat().map(q=>q[1]),[x0,x1,y0,y1]=[Math.min(...X),Math.max(...X),Math.min(...Y),Math.max(...Y)];
    ART.land[n]={rings:R,cx:+((x0+x1)/2).toFixed(3),cy:+((y0+y1)/2).toFixed(3),size:+Math.max(x1-x0,y1-y0).toFixed(3),lon:+lon.toFixed(3),lat:+lat.toFixed(3),kx:+kx.toFixed(4)};console.log('지도',n,R.length+'조각')}}
else{console.error('쓰기: fetch.mjs 폴더 flag|land|logo ...');process.exit(1)}
fs.writeFileSync(F,'/* fetch.mjs 가 받은 국기·로고·나라 모양이 여기 담긴다 */\nconst ART='+JSON.stringify(ART)+';\n');
