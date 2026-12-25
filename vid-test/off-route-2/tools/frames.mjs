// Renders the brick layer to out/3d/f00000.png … (transparent ground; resumable: frames already there are kept).
// Where the camera runs with a vehicle, the vehicle goes to a second file, f00000b.png.
//   LIB=<library> node tools/frames.mjs [--workers 3] [--scenes wall,past] [--at 16.2,18.5] [--force]
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const P = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), LIB = process.env.LIB, a = process.argv.slice(2), opt = (k, d) => { const i = a.indexOf(k); return i >= 0 ? a[i + 1] : d; };
const { openDemo, closeServer } = await import(path.join(LIB, 'core/render/page.mjs')), { build } = await import(path.join(P, 'js/timeline.js')), J = f => JSON.parse(fs.readFileSync(path.join(P, f)));
const TL = build(J('lines.json').lines, J('voices/meta.json')), out = path.resolve(P, opt('--out', 'out/3d')); fs.mkdirSync(out, { recursive: true }); const file = n => path.join(out, `f${String(n).padStart(5, '0')}.png`);
const want = opt('--scenes', ''), ats = opt('--at', ''), force = a.includes('--force'); let jobs = [];
if (ats) jobs = ats.split(',').map(t => Math.round(+t * 24)); else for (const S of TL.scenes) { if (S.name === 'open' || S.name === 'home' || (want && !want.split(',').includes(S.name))) continue; for (let n = Math.round(S.t0 * 24); n < Math.round((S.t0 + S.len) * 24); n++) jobs.push(n); }
jobs = [...new Set(jobs)].filter(n => force || !fs.existsSync(file(n))); const t0 = Date.now(), WK = Math.min(+opt('--workers', 3), jobs.length); let done = 0; const total = jobs.length; console.log(`${total} frames`);
const near = n => { const i = TL.scenes.findIndex((s, k) => n / 24 >= s.t0 - 1e-4 && (k === TL.scenes.length - 1 || n / 24 < TL.scenes[k + 1].t0 - 1e-4)); return TL.scenes[i].name; };
await Promise.all([...Array(WK)].map(async (_, w) => { const { browser, page } = await openDemo(P, { q: 'page=3d' + (opt('--q', '') ? '&' + opt('--q', '') : '') }); await page.waitForFunction(() => window.READY === true, null, { timeout: 240000 }); await page.evaluate(() => { document.documentElement.style.background = document.body.style.background = 'transparent'; });
  const shoot = async f => { const q = `${f}.${process.pid}-${w}.part`; fs.writeFileSync(q, await page.screenshot({ type: 'png', omitBackground: true })); fs.renameSync(q, f); };
  while (jobs.length) { const n = jobs.shift(); if (!force && fs.existsSync(file(n))) { done++; continue; } const two = await page.evaluate(t => window.render(t), n / 24); if (two) { await page.evaluate(t => window.render(t, 1), n / 24); await shoot(file(n).replace('.png', 'b.png')); await page.evaluate(t => window.render(t), n / 24); } await shoot(file(n)); if (++done % 50 === 0) console.log(`${done}/${total}  ${((Date.now() - t0) / 1000 / done).toFixed(2)} s/frame  ${near(n)}`); } await browser.close(); }));
closeServer(); console.log(`finished ${done} in ${((Date.now() - t0) / 1000).toFixed(0)} s`); process.exit(0);
