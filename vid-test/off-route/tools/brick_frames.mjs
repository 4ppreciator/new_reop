// Renders the 3D brick segments (?page=brick) to out/brick/f0000.jpg …: resumable, frames already there are kept.
// LIB=<library> node tools/brick_frames.mjs [--workers 2] [--only 0,24,48] [--out out/brick]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const P = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), LIB = process.env.LIB, a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs')); const out = path.resolve(P, opt('--out', 'out/brick')); fs.mkdirSync(out, { recursive: true });
const { A, B } = await import(path.join(P, 'brick/times.js')), N = Math.round((A.len + B.len) * 24), file = n => path.join(out, `f${String(n).padStart(4, '0')}.jpg`), only = opt('--only', ''), todo = (only ? only.split(',').map(Number) : [...Array(N).keys()]).filter(n => !fs.existsSync(file(n)));
const t0 = Date.now(), WK = +opt('--workers', 2); let done = 0; console.log(`${todo.length} of ${N} frames to render`);
await Promise.all([...Array(Math.min(WK, todo.length || 1))].map(async () => {
  if (!todo.length) return; const { browser, page } = await openDemo(P, { q: 'page=brick&ss=1' });
  while (todo.length) { const n = todo.shift(); if (fs.existsSync(file(n))) continue; await page.evaluate(t => window.render(t), n / 24); fs.writeFileSync(file(n) + '.part', await page.screenshot({ type: 'jpeg', quality: 95 })); fs.renameSync(file(n) + '.part', file(n)); if (++done % 20 === 0) console.log(`${done} done, ${todo.length} left, ${((Date.now() - t0) / 1000 / done).toFixed(2)} s/frame`); }
  await browser.close();
}));
closeServer(); console.log(`finished in ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(0);
