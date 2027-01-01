// node snap.js 0 1.5 ... : 지정 시각 미리보기 / node snap.js render <몫> <전체> : 프레임 출력
const {chromium}=require('playwright'),fs=require('fs'),http=require('http'),path=require('path');const root=path.resolve(__dirname,'..');
(async()=>{const a=process.argv.slice(2),srv=http.createServer((q,r)=>{const f=path.join(root,decodeURIComponent(q.url.split('?')[0]));if(!f.startsWith(root)||!fs.existsSync(f)){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':f.endsWith('.html')?'text/html':f.endsWith('.js')?'text/javascript':'application/octet-stream'});fs.createReadStream(f).pipe(r)}).listen(0,'127.0.0.1');await new Promise(r=>srv.on('listening',r));
const b=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']}),p=await b.newPage({viewport:{width:1080,height:1920}});p.on('pageerror',e=>console.log('ERR',e.message));p.on('console',m=>{if(/error|warn/.test(m.type()))console.log(m.text().slice(0,600))});
await p.goto(`http://127.0.0.1:${srv.address().port}/ep1/film.html`);await p.waitForFunction('window.ready',null,{timeout:60000});
const shot=async(t,f,q)=>{const d=await p.evaluate(([t,q])=>{seek(t);return document.getElementById('c').toDataURL('image/jpeg',q)},[t,q]);fs.writeFileSync(f,Buffer.from(d.split(',')[1],'base64'))};
if(a[0]=='render'){const[i,n]=[+a[1],+a[2]],N=Math.round(60*.6688*30);fs.mkdirSync(__dirname+'/cache/f',{recursive:true});for(let k=i;k<N;k+=n)await shot(k/30,`${__dirname}/cache/f/${String(k).padStart(5,'0')}.jpg`,.95)}
else{fs.mkdirSync(__dirname+'/cache/s',{recursive:true});const t0=Date.now();for(let k=0;k<a.length;k++)await shot(+a[k],`${__dirname}/cache/s/${String(k).padStart(2,'0')}.jpg`,.85);console.log('ms/frame',(Date.now()-t0)/a.length)}
await b.close();srv.close()})()
