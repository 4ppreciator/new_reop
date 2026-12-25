// Renders the two desk scenes (?page=desk) to out/desk/f00000.jpg …: resumable, frames already there are kept. Frame numbers run through both scenes.
//   LIB=<library> node tools/desk_frames.mjs [--workers 3] [--only 0,24,48] [--force]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const P = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), LIB = process.env.LIB, a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs')); const out = path.resolve(P, opt('--out', 'out/desk')); fs.mkdirSync(out, { recursive: true });
const J = f => JSON.parse(fs.readFileSync(path.join(P, f))), { build } = await import(path.join(P, 'js/timeline.js')), TL = build(J('lines.json').lines, J('voices/meta.json')), LEN = n => TL.scenes.find(s => s.name === n).len, N = Math.round((LEN('open') + LEN('home')) * 24), force = a.includes('--force'), file = n => path.join(out, `f${String(n).padStart(5, '0')}.jpg`), only = opt('--only', ''), todo = (only ? only.split(',').map(Number) : [...Array(N).keys()]).filter(n => force || !fs.existsSync(file(n)));
const t0 = Date.now(), WK = +opt('--workers', 3); let done = 0; console.log(`${todo.length} of ${N} frames to render`);
await Promise.all([...Array(Math.min(WK, todo.length || 1))].map(async () => {
  if (!todo.length) return; const { browser, page } = await openDemo(P, { q: 'page=desk' }); await page.waitForFunction(() => window.READY === true, null, { timeout: 240000 });
  while (todo.length) { const n = todo.shift(); if (!force && fs.existsSync(file(n))) continue; await page.evaluate(t => window.render(t), n / 24); fs.writeFileSync(file(n) + '.part', await page.screenshot({ type: 'jpeg', quality: 95 })); fs.renameSync(file(n) + '.part', file(n)); if (++done % 20 === 0) console.log(`${done} done, ${todo.length} left, ${((Date.now() - t0) / 1000 / done).toFixed(2)} s/frame`); }
  await browser.close();
}));
closeServer(); console.log(`finished in ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(0);
