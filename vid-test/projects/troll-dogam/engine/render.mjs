// node engine/render.mjs <회차 폴더> <출력.mp4>            전체 렌더
// node engine/render.mjs <회차 폴더> --stills out.png 1 2.5  정지 화면 확인
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path'; import os from 'node:os';
import { W, H, FPS, boil } from './kit.js';
const here = path.dirname(fileURLToPath(import.meta.url));
for (const [f, n] of [['Jua_400Regular', 'Jua'], ['Gaegu_700Bold', 'Gaegu'], ['BlackHanSans_400Regular', 'BlackHanSans']]) GlobalFonts.registerFromPath(path.join(here, '../fonts', f + '.ttf'), n);
const load = ep => import(pathToFileURL(path.resolve(ep, 'scenes.js')).href);
const paint = (m, ctx, t) => { ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; boil.n = Math.floor(t * 8); m.draw(ctx, t); };

if (!isMainThread) {
  const { ep, a, b, out } = workerData, m = await load(ep), cv = createCanvas(W, H), ctx = cv.getContext('2d');
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '14', '-pix_fmt', 'yuv420p', '-threads', '1', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = a; i < b; i++) { paint(m, ctx, i / FPS); if (!ff.stdin.write(Buffer.from(cv.data()))) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise((r, j) => ff.on('close', c => c ? j(new Error('ffmpeg ' + c)) : r())); parentPort.postMessage('done');
} else {
  const [ep, out, ...rest] = process.argv.slice(2), m = await load(ep);
  if (out === '--stills') {
    const [png, ...ts] = rest, cols = Math.min(ts.length, 6), sc = ts.length > 2 ? 1 / 3 : .5, w = W * sc, h = H * sc;
    const sheet = createCanvas(w * cols, h * Math.ceil(ts.length / cols)), sx = sheet.getContext('2d'), cv = createCanvas(W, H), ctx = cv.getContext('2d');
    ts.forEach((t, i) => { paint(m, ctx, +t); sx.drawImage(cv, (i % cols) * w, Math.floor(i / cols) * h, w, h); sx.fillStyle = '#E0F'; sx.font = '20px Jua'; sx.fillText(t, (i % cols) * w + 8, Math.floor(i / cols) * h + 24); });
    writeFileSync(png, sheet.toBuffer('image/png'));
  } else {
    const n = Math.round(m.DUR * FPS), k = os.cpus().length, tmp = mkdtempSync(path.join(os.tmpdir(), 'troll-')), t0 = Date.now(), parts = [];
    await Promise.all([...Array(k)].map((_, i) => new Promise((r, j) => { const o = path.join(tmp, `p${i}.mp4`); parts.push(o); new Worker(fileURLToPath(import.meta.url), { workerData: { ep, a: Math.round(n * i / k), b: Math.round(n * (i + 1) / k), out: o } }).on('message', r).on('error', j); })));
    writeFileSync(path.join(tmp, 'l.txt'), parts.sort().map(p => `file '${p}'`).join('\n'));
    const mixf = path.join(ep, 'mix.wav'), au = existsSync(mixf) ? ['-i', mixf, '-c:a', 'aac', '-b:a', '192k', '-shortest'] : [];
    await new Promise((r, j) => spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'l.txt'), ...au, '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: 'inherit' }).on('close', c => c ? j(new Error('ffmpeg ' + c)) : r()));
    rmSync(tmp, { recursive: true }); console.log(`${n} frames, ${((Date.now() - t0) / 1000).toFixed(0)}s → ${out}`);
  }
}
