// 사용: node scripts/battle/render.mjs <match폴더> <출력.mp4> [--frames a,b] [--stills t1,t2,...]
import { createRequire } from 'node:module'; const { chromium } = createRequire(import.meta.url)('playwright');
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.resolve(here, '../..');
const [matchDir, out] = process.argv.slice(2); const arg = k => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : null; };
const match = JSON.parse(fs.readFileSync(path.join(matchDir, 'match.json'), 'utf8'));
const url = p => 'file://' + path.resolve(p);
const images = { sov: url(path.join(root, 'characters/blue-drum-sovereign/assets/sovereign.png')), drum: url(path.join(root, 'characters/blue-drum-sovereign/assets/blue_drum.png')),
  logo: url(path.join(matchDir, 'assets/prosecution_logo.png')), bars: url(path.join(matchDir, 'assets/prosecution_bars.png')) };
const fonts = { display: url(path.join(root, 'assets/fonts/BlackHanSans-Regular.ttf')), body: url(path.join(root, 'assets/fonts/NotoSansKR[wght].ttf')) };
const browser = await chromium.launch({ args: ['--allow-file-access-from-files'] });
const page = await browser.newPage({ viewport: { width: 1080, height: 1920 } });
page.on('pageerror', e => { console.error('PAGE ERROR', e); process.exit(1); });
await page.goto(url(path.join(here, 'render.html')));
const info = await page.evaluate(([m, i, f]) => window.BATTLE.init(m, i, f), [match, images, fonts]);
fs.writeFileSync(path.join(matchDir, 'cues.json'), JSON.stringify({ total: info.total, events: await page.evaluate(() => window.BATTLE.cues()) }, null, 1));
console.log('duration', info.total.toFixed(2), 'frames', info.frames);
const stills = arg('--stills');
if (stills) {
  for (const s of stills.split(',')) { const f = Math.round(parseFloat(s) * 30); const d = await page.evaluate(f => window.BATTLE.frameJPEG(f, .9), f);
    fs.writeFileSync(path.join(out, `still_${s}.jpg`), Buffer.from(d.split(',')[1], 'base64')); }
  await browser.close(); process.exit(0);
}
const [a, b] = (arg('--frames') || `0,${info.frames}`).split(',').map(Number);
const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-framerate', '30', '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-pix_fmt', 'yuv420p', '-r', '30', out], { stdio: ['pipe', 'inherit', 'inherit'] });
const t0 = Date.now();
for (let f = a; f < b; f++) {
  const d = await page.evaluate(f => window.BATTLE.frameJPEG(f), f);
  if (!ff.stdin.write(Buffer.from(d.split(',')[1], 'base64'))) await new Promise(r => ff.stdin.once('drain', r));
  if (f % 150 === 0) console.log(`frame ${f}/${b} ${((Date.now() - t0) / 1000).toFixed(0)}s`);
}
ff.stdin.end(); await new Promise(r => ff.on('close', r)); await browser.close(); console.log('done', out);
