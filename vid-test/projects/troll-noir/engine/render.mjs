// node engine/render.mjs <회차 폴더> <출력.mp4>                전체 렌더
// node engine/render.mjs <회차 폴더> --stills out.png 1 2.5 …  정지 화면 확인
import { createCanvas, GlobalFonts } from '@napi-rs/canvas';
import { Worker, isMainThread, workerData, parentPort } from 'node:worker_threads';
import { spawn } from 'node:child_process';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { existsSync, mkdtempSync, writeFileSync, rmSync } from 'node:fs';
import path from 'node:path'; import os from 'node:os';
import { W, H, FPS } from './noir.js';
const here = path.dirname(fileURLToPath(import.meta.url));
for (const [f, n] of [['SemiBold', 'P6'], ['ExtraBold', 'P8'], ['Black', 'P9']]) GlobalFonts.registerFromPath(path.join(here, `../fonts/Pretendard-${f}.otf`), n);
const load = ep => import(pathToFileURL(path.resolve(ep, 'scenes.js')).href);
const sub = createCanvas(W, H), sc = sub.getContext('2d');
const one = (m, c, t) => { c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; m.draw(c, t); };
// 빠른 순간만 한 프레임을 여러 번 겹쳐 그려 움직임 번짐을 만든다
const paint = (m, c, t) => { const n = m.blur?.(t) || 1; one(m, c, t); for (let i = 1; i < n; i++) { one(m, sc, t + i / n / FPS * .7); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1 / (i + 1); c.drawImage(sub, 0, 0); c.globalAlpha = 1; } };

if (!isMainThread) {
  const { ep, a, b, out } = workerData, m = await load(ep), cv = createCanvas(W, H), ctx = cv.getContext('2d');
  const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', FPS, '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '10', '-pix_fmt', 'yuv420p', '-threads', '1', out], { stdio: ['pipe', 'inherit', 'inherit'] });
  for (let i = a; i < b; i++) { paint(m, ctx, i / FPS); if (!ff.stdin.write(Buffer.from(cv.data()))) await new Promise(r => ff.stdin.once('drain', r)); }
  ff.stdin.end(); await new Promise((r, j) => ff.on('close', c => c ? j(new Error('ffmpeg ' + c)) : r())); parentPort.postMessage('done');
} else {
  const [ep, out, ...rest] = process.argv.slice(2), m = await load(ep);
  if (out === '--stills') {
    const [png, ...ts] = rest, cols = Math.min(ts.length, 6), k = ts.length > 2 ? 1 / 3 : .5, w = W * k, h = H * k;
    const sheet = createCanvas(w * cols, h * Math.ceil(ts.length / cols)), sx = sheet.getContext('2d'), cv = createCanvas(W, H), ctx = cv.getContext('2d');
    ts.forEach((t, i) => { paint(m, ctx, +t); sx.drawImage(cv, (i % cols) * w, Math.floor(i / cols) * h, w, h); sx.fillStyle = '#0F0'; sx.font = '20px P8'; sx.fillText(t, (i % cols) * w + 8, Math.floor(i / cols) * h + 24); });
    writeFileSync(png, sheet.toBuffer('image/png'));
  } else {
    const n = Math.round(m.DUR * FPS), k = os.cpus().length, tmp = mkdtempSync(path.join(os.tmpdir(), 'troll-')), t0 = Date.now(), jobs = k * 3, parts = [...Array(jobs)].map((_, i) => path.join(tmp, `p${String(i).padStart(2, '0')}.mp4`)); let next = 0;
    const lane = async () => { while (next < jobs) { const i = next++; await new Promise((r, j) => new Worker(fileURLToPath(import.meta.url), { workerData: { ep, a: Math.round(n * i / jobs), b: Math.round(n * (i + 1) / jobs), out: parts[i] } }).on('message', r).on('error', j)); } };
    await Promise.all([...Array(k)].map(lane));
    writeFileSync(path.join(tmp, 'l.txt'), parts.map(p => `file '${p}'`).join('\n'));
    const mixf = path.join(ep, 'mix.wav'), au = existsSync(mixf) ? ['-i', mixf, '-c:a', 'aac', '-b:a', '192k', '-shortest'] : [];
    await new Promise((r, j) => spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', path.join(tmp, 'l.txt'), ...au, '-c:v', 'libx264', '-preset', 'medium', '-crf', '19', '-x264-params', 'aq-mode=3:aq-strength=1.0', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out], { stdio: 'inherit' }).on('close', c => c ? j(new Error('ffmpeg ' + c)) : r()));
    rmSync(tmp, { recursive: true }); console.log(`${n} frames, ${((Date.now() - t0) / 1000).toFixed(0)}s → ${out}`);
  }
}
