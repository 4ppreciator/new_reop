// Render the film in pieces, so a corrected chapter costs a chapter and not the whole film.
//   LIB=<library> node tools/render.mjs [--only S0,S7a,…] [--from 73.8 --to 84.5] [--workers 3] [--chunk 48] [--force]
//   LIB=<library> node tools/render.mjs --join            → build/video.mp4 (fails if a piece is missing)
// A piece is at most --chunk frames of one chapter, kept as build/seg/<first>_<last>.mp4. A piece that exists is left alone unless --force.
// Pieces cut to another length make way for the new ones; --join wants every frame exactly once and names what is missing.
// Workers take pieces from one queue (a glass frame costs a hundred pixel-art frames), and load the page afresh at each new chapter,
// because Chrome keeps only 16 WebGL contexts alive.
import fs from 'fs'; import path from 'path'; import { spawn, execFileSync } from 'child_process'; import { fileURLToPath, pathToFileURL } from 'url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), LIB = process.env.LIB;
if (!LIB || !fs.existsSync(path.join(LIB, 'core/render/page.mjs'))) { console.error('set LIB to the library folder'); process.exit(1); }
const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; }, has = k => args.includes(k);
const { FPS, SEC, ORDER, DUR, K } = await import(pathToFileURL(path.join(HERE, 'timeline.js')));
const SEG = path.join(HERE, 'build', 'seg'), CH = +opt('--chunk', 48), WK = +opt('--workers', 3); fs.mkdirSync(SEG, { recursive: true });
const F = s => Math.round(s * FPS), TOTAL = F(DUR);

// the film as shots that share a page load; the four shots of the montage are separate worlds
const RUNS = []; for (const id of ORDER) { if (id === 'S7') for (const [n, a, b] of [['S7a', K.brick, K.glass], ['S7b', K.glass, K.neon], ['S7c', K.neon, K.page], ['S7d', K.page, SEC.S7.t1]]) RUNS.push([n, F(a), F(b)]); else RUNS.push([id, SEC[id].f0, SEC[id].f1]); }
const PIECES = RUNS.flatMap(([id, a, b]) => { const n = Math.ceil((b - a) / CH), o = []; for (let i = 0; i < n; i++) o.push({ id, a: a + Math.round((b - a) * i / n), b: a + Math.round((b - a) * (i + 1) / n) }); return o; });
const have = () => fs.readdirSync(SEG).map(f => /^(\d+)_(\d+)\.mp4$/.exec(f)).filter(Boolean).map(m => ({ a: +m[1], b: +m[2], f: m[0] })).sort((p, q) => p.a - q.a);
const covered = (p, H) => { let at = p.a; for (const q of H) if (q.a <= at && q.b > at) at = q.b; return at >= p.b; };
const file = p => path.join(SEG, `${String(p.a).padStart(4, '0')}_${String(p.b).padStart(4, '0')}.mp4`);

if (has('--join')) {
  const H = have(); let at = 0;   // whatever sizes they were rendered in, they must cover every frame once
  for (const p of H) { if (p.a !== at) { console.error(p.a > at ? `missing frames ${at}–${p.a}` : `${p.f} overlaps the piece before it: delete one of them`); process.exit(1); } at = p.b; } if (at !== TOTAL) { console.error(`missing frames ${at}–${TOTAL}`); process.exit(1); }
  const out = path.join(HERE, 'build', 'video.mp4'), tmp = path.join(HERE, 'build', 'video.part.mp4'); fs.writeFileSync(path.join(SEG, 'segs.txt'), H.map(p => `file '${p.f}'`).join('\n'));
  execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'concat', '-safe', '0', '-i', 'segs.txt', '-c', 'copy', tmp], { cwd: SEG, stdio: ['ignore', 'inherit', 'inherit'] });
  const n = parseInt(execFileSync('ffprobe', ['-v', 'error', '-count_packets', '-select_streams', 'v:0', '-show_entries', 'stream=nb_read_packets', '-of', 'csv=p=0', tmp]).toString(), 10);
  if (n !== TOTAL) { console.error(`joined ${n} frames, the timeline has ${TOTAL}`); process.exit(1); }
  let same = false; try { execFileSync('cmp', ['-s', tmp, out]); same = true; } catch {} if (same) fs.rmSync(tmp); else fs.renameSync(tmp, out);   // an unchanged picture keeps its date, so deliver.sh does not encode it again
  console.log('joined', out, n, 'frames', same ? '(unchanged)' : ''); process.exit(0);
}

const only = opt('--only', '').split(',').filter(Boolean), f0 = F(+opt('--from', 0)), f1 = F(+opt('--to', DUR));
let todo = PIECES.filter(p => (!only.length || only.includes(p.id)) && p.b > f0 && p.a < f1); if (!has('--force')) { const H = have(); todo = todo.filter(p => !covered(p, H)); }
const total = todo.reduce((s, p) => s + p.b - p.a, 0); console.log(`${todo.length} pieces, ${total} frames, ${WK} workers`); if (!total) process.exit(0);
const { openDemo, closeServer, glLost } = await import(pathToFileURL(path.join(LIB, 'core/render/page.mjs')));
const t0 = Date.now(); let done = 0, failed = null;
const take = last => { if (failed) return null; let i = todo.findIndex(p => p.id === last); if (i < 0) i = 0; return todo.splice(i, 1)[0] ?? null; };   // stay in the chapter you have loaded if you can
async function work(w) {
  let B = null, last = null;
  for (let p = take(null); p; p = take(last)) {
    if (p.id !== last) { if (B) await B.browser.close(); B = await openDemo(HERE, { q: opt('--q', '') }); last = p.id; }
    const out = file(p), tmp = out.replace('.mp4', `.part${w}.mp4`), t1 = Date.now();
    const ff = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(FPS), '-c:v', 'mjpeg', '-i', '-', '-c:v', 'libx264', '-preset', 'medium', '-crf', '13', '-pix_fmt', 'yuv420p', tmp], { stdio: ['pipe', 'inherit', 'inherit'] });
    const closed = new Promise(r => { ff.on('close', r); ff.on('error', () => r(-1)); }); ff.stdin.on('error', () => {});
    for (let f = p.a; f < p.b; f++) { await B.page.evaluate(t => window.render(t), f / FPS); const buf = await B.page.screenshot({ type: 'jpeg', quality: 96 }); if (!ff.stdin.write(buf)) await Promise.race([new Promise(r => ff.stdin.once('drain', r)), closed]); }
    ff.stdin.end(); const code = await closed, lost = await glLost(B.page);
    if (code !== 0 || lost) { failed = `${p.id} ${p.a}–${p.b}: ${lost ? 'WebGL context lost' : 'ffmpeg exit ' + code}`; fs.rmSync(tmp, { force: true }); break; }
    fs.renameSync(tmp, out); for (const q of have()) if (q.f !== path.basename(out) && q.a < p.b && q.b > p.a) fs.rmSync(path.join(SEG, q.f), { force: true });
    done += p.b - p.a; const el = (Date.now() - t0) / 1000;
    console.log(`w${w} ${p.id} ${p.a}–${p.b}  ${((Date.now() - t1) / 1000 / (p.b - p.a)).toFixed(2)} s/frame  ·  ${done}/${total}  ${el.toFixed(0)} s`);
  }
  if (B) await B.browser.close();
}
await Promise.all([...Array(Math.min(WK, todo.length))].map((_, w) => work(w)));
closeServer(); if (failed) { console.error('stopped:', failed); process.exit(1); } console.log('rendered', done, 'frames in', ((Date.now() - t0) / 1000).toFixed(0), 's'); process.exit(0);
