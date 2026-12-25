// node render.cjs --at 3.2,8 [--out dir] | --from 0 --to 300 --out dir [--fast]   (film frames unless --s = song seconds)
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const A = {}; process.argv.slice(2).forEach((a, i, v) => { if (a.startsWith('--')) A[a.slice(2)] = v[i + 1] && !v[i + 1].startsWith('--') ? v[i + 1] : 1; });
const MEDIA = process.env.MEDIA || path.join(__dirname, 'media'), NM = process.env.NM || path.join(__dirname, 'node_modules'), out = A.out || 'out'; fs.mkdirSync(out, { recursive: true });
const types = { js: 'text/javascript', mjs: 'text/javascript', html: 'text/html', css: 'text/css', json: 'application/json', jpg: 'image/jpeg', png: 'image/png', woff: 'font/woff', woff2: 'font/woff2' };
const srv = http.createServer((q, r) => { const u = decodeURIComponent(q.url.split('?')[0]), f = u.startsWith('/m/') ? path.join(MEDIA, u.slice(3)) : u.startsWith('/nm/') ? path.join(NM, u.slice(4)) : path.join(__dirname, u === '/' ? 'index.html' : u); fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); return r.end(); } r.writeHead(200, { 'content-type': types[f.split('.').pop()] || 'application/octet-stream' }); r.end(d); }); });
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }), p = await b.newPage({ viewport: { width: 1920, height: 1080 } }); let bad = 0;
  p.on('console', m => { const t = m.text(); if (m.type() === 'error' || (m.type() === 'warning' && !/GPU stall|GL Driver/.test(t))) console.log('[' + m.type() + ']', t.slice(0, 900)); }); p.on('pageerror', e => { console.log('PAGEERR', e.stack || e.message); process.exit(1); });
  await p.goto(`http://localhost:${srv.address().port}/`); await p.waitForFunction('window.ready', null, { timeout: 90000 }).catch(() => { console.log('not ready'); process.exit(1); });
  const fr = A.at ? String(A.at).split(',').map(x => Math.round((+x + 5) * 30)) : Array.from({ length: +A.to - +A.from }, (_, i) => +A.from + i); let t0 = Date.now(), n = 0;
  for (const f of fr) { const o = path.join(out, String(f).padStart(5, '0') + '.jpg'); if (!A.at && fs.existsSync(o)) continue; const t = Date.now(), nm = await p.evaluate(([f, x]) => renderFrame(f, { fast: x }), [f, !!A.fast]); const d = await p.evaluate('grab(.96)'); fs.writeFileSync(o + '.tmp', Buffer.from(d.split(',')[1], 'base64')); fs.renameSync(o + '.tmp', o); n++; if (A.at) console.log(f, (f / 30 - 5).toFixed(2), nm, Date.now() - t, 'ms', (await p.evaluate('lastN')).map(x => +x.toFixed(1)).join(' sub, '), 'px'); else if (n % 50 === 0) console.log(f, ((Date.now() - t0) / n).toFixed(0), 'ms/f'); }
  await b.close(); srv.close();
});
