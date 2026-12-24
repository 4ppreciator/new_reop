// Everything the sound side needs from the picture side, written once:  LIB=<library> node tools/dump_timeline.mjs
//   timeline.json  sections, beats, hits, narration, subtitles, and `prints`: every printed line as strikes [t, pins], column by column,
//                  so the printer in the mix fires exactly the pins the picture shows
//   events.json    window.EV (what core/render/events.mjs would write)
//   cues.json      the subtitles, for core/render/srt.py
import fs from 'fs'; import path from 'path'; import { fileURLToPath, pathToFileURL } from 'url';
const HERE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), LIB = process.env.LIB; if (!LIB) { console.error('set LIB to the library folder'); process.exit(1); }
const { openDemo, closeServer } = await import(pathToFileURL(path.join(LIB, 'core/render/page.mjs'))), { browser, page } = await openDemo(HERE, { q: 'textonly=1', gl: false });
const out = await page.evaluate(async () => {
  const T = await import('/@film/timeline.js'), { dots } = await import('/@film/dot.js'), { SUBS, LEDGER, K, SEC, at } = T, { START, ROWS } = await import('/@film/chapters/s7d_page.js'), P = [];
  const pins = (D, y0 = 0, y1 = 1e3) => { const c = new Array(D.w).fill(0); for (let i = 0; i < D.n; i++) if (D.y[i] >= y0 && D.y[i] < y1) c[D.x[i]]++; return c; };
  const job = (id, kind, cols, f, o = {}) => P.push({ id, kind, s: cols.map((n, x) => [f(x), n]).filter(([t, n]) => n > 0 && t !== null).map(([t, n]) => [+t.toFixed(4), n]).sort((a, b) => a[0] - b[0]), ...o });
  const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
  // the cover: one column a frame for the names, 150 pins a second for the date
  job('S0A', 'macro', pins(dots('국민은행')), x => x < 6 ? null : Math.max(0, (x - 7) / 24)); job('S0B', 'macro', pins(dots('김국민 님')), x => 3.92 + x / 24); job('S0C', 'macro', pins(dots('1963.02.01.')), x => 10.05 + x / 150);
  // the strip: FEED .17, sweep .34 scaled by length (strip.js)
  for (const s of SUBS) { if (s.t0 > SEC.S8.t0 + 5) continue; const D = dots(s.text), w = D.w * 3, t0 = s.t0 + .1275, d = .34 * clamp(w / 900, .55, 1.15); job(s.id, 'strip', pins(D), x => t0 + (x + 1) * 3 / (w + 20) * d); }
  LEDGER.forEach((l, i) => { const D = dots(l.date); job('date' + i, 'cell', pins(D), x => l.t + (x + 1) * 3 / (D.w * 3 + 16) * .28); if (l.bal) { const B = dots(l.bal); job('bal' + i, 'cell', pins(B), x => l.t + .30 + x / B.w * .32); } });
  // the page that cannot keep up: each row is one sweep, odd rows fly back unprinted once it hurries
  const T0 = K.page, SPB = 8 / 24; START.forEach(([b, per], i) => { const c = new Array(340).fill(0), put = (s, x) => pins(dots(s)).forEach((n, k) => { if (x + k < 340) c[x + k] += n; }), [a, l, m] = ROWS[i]; put(a, 0); put(l, 104); put(m, 340 - dots(m).w); const back = i >= 6 && i % 2; job('row' + i, 'page', c, x => T0 + (b + per * (back ? 1 - x / 340 : x / 340)) * SPB, { row: i }); });
  { const D = dots('2024.02.13 전기 요'); job('jamrow', 'page', pins(D), x => x < 20 || x > 150 ? null : T0 + (7.86 + .14 * (x - 20) / 130) * SPB); }
  // the last page
  const D16 = dots('맡기신 날들. 찾으신 꿈.', { px: 32, base: 26, h: 32 }), a16 = dots('맡기신 날들.').w * 2 + 8, c16 = pins(D16); job('L16', 'close', c16, x => x < a16 ? 108.15 + x / a16 * .25 : 109.80 + (x - a16) / (D16.w + 4 - a16) * .18);
  const D17 = dots('그리고 남은 건, 당신과 함께 쓸, 다음 한 줄.'), a17 = dots('그리고 남은 건,').w + 4, b17 = dots('그리고 남은 건, 당신과 함께 쓸,').w + 4; job('L17', 'close', pins(D17), x => x < a17 ? 112.15 + x / a17 * .25 : x < b17 ? 113.10 + (x - a17) / (b17 - a17) * .26 : 114.55 + (x - b17) / (D17.w + 4 - b17) * .25);
  const TH = 80, DT = dots('KB국민은행', { font: 'BlackHan', px: 86, base: 72, h: TH, th: 120 }), L = DT.w + 14; for (let i = 0; i < 5; i++) job('title' + i, 'title', pins(DT, i * 16, i * 16 + 16), x => 116.6667 + (i + (i % 2 ? 1 - (x + 6) / L : (x + 6) / L)) / 6, { pass: i });
  ['공개 자료로 만든 비공식 소개 영상입니다. 등장인물과 통장 내역은 허구입니다.', 'KB스타뱅킹 월 이용자 1,478만 명은 모바일인덱스의 2026년 11월 추정치입니다.'].forEach((s, i) => { const D = dots(s, { font: 'Galmuri11', px: 12, base: 12, h: 16 }), x0 = 236 - D.w / 2; job('fine' + i, 'fine', pins(D), x => K.fine + i * .45 + (x0 + x) / 640 * .40); });
  return { tl: { FPS: T.FPS, DUR: T.DUR, ORDER: T.ORDER, SEC, K, VO: T.VO, VOLEN: T.VOLEN, SUBS, LEDGER, prints: P }, ev: { dur: window.DUR, ev: window.EV } };
});
await browser.close(); closeServer();
fs.writeFileSync(path.join(HERE, 'timeline.json'), JSON.stringify(out.tl)); fs.writeFileSync(path.join(HERE, 'events.json'), JSON.stringify(out.ev)); fs.writeFileSync(path.join(HERE, 'cues.json'), JSON.stringify(out.tl.SUBS.map(({ t0, t1, text }) => ({ t0, t1, text })), null, 1));
console.log(`timeline.json: ${out.tl.prints.length} printed lines, ${out.tl.prints.reduce((n, p) => n + p.s.length, 0)} strikes · events.json: ${out.ev.ev.length} cues · cues.json: ${out.tl.SUBS.length} subtitles`);
