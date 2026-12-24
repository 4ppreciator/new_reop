// The ledger strip: the bottom 150 px of the frame is always a row of the passbook. Date · words · balance.
// The narrator is the passbook, so the narration is printed here, one row per sentence.
import { clamp, seg, ss, eo, eio, hash, mulberry } from '/core/lib.js';
import { dots, drawDots } from './dot.js';
import { SUBS, LEDGER, SEC, K, at } from './timeline.js';
export const SY = 930, SH = 150, XD = 62, XT = 372, XR = 1858;
const INK = '#1A1B42', TEAL = '#5E9A8C', FEED = .17, SWEEP = .34;
let paper = null, W = 1920;
function makePaper() {   // the pre-printed form, three rows tall so it can feed
  paper = document.createElement('canvas'); paper.width = W; paper.height = SH * 3; const g = paper.getContext('2d'), R = mulberry(9);
  const q = g.createLinearGradient(0, 0, W, 0); q.addColorStop(0, '#F1EADA'); q.addColorStop(.5, '#F6F0E3'); q.addColorStop(1, '#EEE6D4'); g.fillStyle = q; g.fillRect(0, 0, W, SH * 3);
  g.lineWidth = 1; for (let k = 0; k < 2; k++) for (let j = -8; j < SH * 3 / 13 + 8; j++) { g.strokeStyle = 'rgba(94,154,140,.17)'; g.beginPath(); for (let x = 0; x <= W; x += 8) { const y = j * 13 + (k ? Math.cos(x * .0082) * 19 - Math.sin(x * .021) * 6 : Math.sin(x * .0105) * 17 + Math.sin(x * .0037) * 14); x ? g.lineTo(x, y) : g.moveTo(x, y); } g.stroke(); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = R() < .5 ? 'rgba(120,100,70,.05)' : 'rgba(255,255,255,.16)'; const a = R() * 3.14, l = 4 + R() * 16; g.save(); g.translate(R() * W, R() * SH * 3); g.rotate(a); g.fillRect(0, 0, l, 1); g.restore(); }
  g.fillStyle = TEAL; g.globalAlpha = .75; for (let j = 0; j <= 3; j++) g.fillRect(0, j * SH - 1, W, 2.5); g.globalAlpha = .55; for (const x of [342, 1542]) g.fillRect(x, 0, 2, SH * 3); g.globalAlpha = 1;
}
const glyph = new Map();
function row(text, o = {}) {   // printed text cached as a picture
  const s = o.s ?? 3, k = [text, s, o.color, o.wear, o.seed].join('|'); if (glyph.has(k)) return glyph.get(k);
  const D = dots(text), c = document.createElement('canvas'); c.width = D.w * s + 12; c.height = 16 * s + 12;
  drawDots(c.getContext('2d'), D, 4, 4, s, { color: o.color || INK, r: .60, wear: o.wear ?? .2, seed: o.seed ?? 1 }); const r = { c, w: D.w * s, D }; if (glyph.size > 160) glyph.clear(); glyph.set(k, r); return r;
}
const fmt = n => Math.round(n).toLocaleString('en-US') + '원';
// what the balance cell says at t: it can roll
function balance(t) {
  if (t >= at('S4', 8) && t < SEC.S4.t1 + .5) { const u = seg(t, at('S4', 8), K.zero); if (u >= 1) return '0원'; const v = 31240000 * Math.pow(1 - u, 1.6); return fmt(Math.floor(v / 10) * 10); }
  let b = ''; for (const l of LEDGER) if (t >= l.t) b = l.bal; return b;
}
export function subAt(t) { let i = -1; SUBS.forEach((s, k) => { if (t >= s.t0) i = k; }); return i; }
// feeds: every new sentence and every new section moves the paper up one row
const FEEDS = SUBS.filter(s => s.t0 < SEC.S8.t0 + 5).map(s => s.t0);
export const headG = (g, x, y, k = 1) => { g.save(); g.translate(x, y); g.scale(k, k); g.shadowColor = 'rgba(20,20,40,.45)'; g.shadowBlur = 16; g.shadowOffsetY = 7; const q = g.createLinearGradient(-30, 0, 34, 0); q.addColorStop(0, '#6b6a70'); q.addColorStop(.18, '#b9b4aa'); q.addColorStop(.32, '#55545c'); q.addColorStop(1, '#232329'); g.fillStyle = q; g.beginPath(); g.roundRect(-26, -48, 56, 96, 9); g.fill(); g.shadowColor = 'transparent'; g.fillStyle = '#17171d'; g.fillRect(-26, -26, 9, 52); g.fillStyle = 'rgba(255,255,255,.16)'; for (let i = 0; i < 5; i++) g.fillRect(-8 + i * 7, -40, 2, 80); g.restore(); };

// o: { y: vertical offset (0 = in place), a: alpha, sub: draw the words, fade: ink strength, only: 'dot' keeps just the last full stop }
export const lastDot = (() => { let c = null; return () => c ??= (() => { const s = SUBS.find(x => x.id === 'L13'), D = dots(s.text), mx = Math.max(...D.x), P = []; for (let i = 0; i < D.n; i++) if (D.x[i] > mx - 4) P.push([D.x[i], D.y[i]]); const a = P.reduce((q, [x, y]) => [q[0] + x / P.length, q[1] + y / P.length], [0, 0]); return { x: XT + (a[0] + .5) * 3, y: SY + 56 + (a[1] + .5) * 3, from: mx - 4, D }; })(); })();
// the row in the dark. k: 0 lit paper → 1 black; out: how far the words have gone out, left to right. The last dot breathes once every 1.6 s, then draws one deep breath and is a firefly at the cut
export function drawEmber(g, t, k, out = 0) {
  const { D, from, x, y } = lastDot(), swell = ss(seg(t, 92.05, 92.5)), breath = 1 + .42 * Math.sin((t - 90.9) / 1.6 * Math.PI * 2) * seg(k, .9, 1) + 1.1 * swell; g.save(); g.fillStyle = `rgba(0,0,0,${k})`; g.fillRect(0, SY - 30, W, SH + 30);
  const e = seg(k, .55, 1); if (e > 0) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < D.n; i++) { const last = D.x[i] > from, a = last ? 1 : 1 - seg(out * (D.w + 60) - D.x[i], 0, 60); if (a <= 0) continue; const n = hash(i * 1.7), fl = .8 + .2 * Math.sin(t * 9 + n * 40); g.fillStyle = `rgba(${255},${last ? 190 : 158 + 30 * n | 0},${last ? 92 : 58},${a * e * fl * (last ? 1 : .92)})`; g.beginPath(); g.arc(XT + (D.x[i] + .5) * 3, SY + 56 + (D.y[i] + .5) * 3, 1.75 + (last ? .4 + .9 * swell : 0), 0, 7); g.fill(); }
    const r = (34 + 26 * out) * (.88 + .12 * breath), q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, `rgba(255,176,64,${.55 * e * breath})`); q.addColorStop(.3, `rgba(255,140,40,${.2 * e * breath})`); q.addColorStop(1, 'rgba(255,120,30,0)'); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.restore();
}
export function drawStrip(g, t, o = {}) {
  if (!paper) makePaper();
  const y0 = SY + (o.y || 0), i = subAt(t), s = SUBS[i]; if (y0 >= 1080) return;
  g.save(); g.globalAlpha = o.a ?? 1;
  g.save(); g.shadowColor = 'rgba(0,0,0,.42)'; g.shadowBlur = 26; g.shadowOffsetY = -5; g.fillStyle = '#efe8d8'; g.fillRect(-60, y0, 2040, SH + 60); g.restore();
  g.beginPath(); g.rect(0, y0, W, SH + 4); g.clip();
  const u = s ? seg(t, s.t0, s.t0 + FEED) : 1, f = eo(u) * SH, base = (Math.max(0, i) % 2) * 37;      // the feed
  g.drawImage(paper, 0, y0 - f - (SH - SH) - (u < 1 ? 0 : 0) + (u < 1 ? 0 : SH) - 0);
  g.drawImage(paper, 0, y0 - f + (u < 1 ? SH * 0 : SH) - SH * (u < 1 ? 0 : 0)); void base;
  const ty = y0 + 56;
  const put = (txt, x, dy, opt = {}) => { if (!txt) return; const r = row(txt, opt), w = opt.right ? r.w : 0; if (opt.reveal !== undefined && opt.reveal < r.w) { if (opt.reveal <= 0) return; g.drawImage(r.c, 0, 0, opt.reveal + 4, r.c.height, x - w - 4, ty - 4 + dy, opt.reveal + 4, r.c.height); } else g.drawImage(r.c, x - w - 4, ty - 4 + dy); };
  const fade = o.ink ?? 1; g.globalAlpha = (o.a ?? 1) * fade;
  // previous sentence leaves upwards
  if (i > 0 && u < 1 && t < SUBS[i - 1].t1 + .4 && o.sub !== false) put(SUBS[i - 1].text, XT, -f, { seed: i - 1 });
  // current sentence, printed left to right
  let hx = -1;
  if (s && o.sub !== false && t < s.t1) { const r = row(s.text, { seed: i }), v = seg(t, s.t0 + FEED * .75, s.t0 + FEED * .75 + SWEEP * clamp(r.w / 900, .55, 1.15)); put(s.text, XT, u < 1 ? SH - f : 0, { seed: i, reveal: v * (r.w + 20) }); if (v > 0 && v < 1) hx = XT + v * (r.w + 20) + 26; }
  // the row's date and balance stay in place: they are typed over, not fed
  let L = LEDGER[0]; for (const l of LEDGER) if (t >= l.t) L = l;
  const du = seg(t, L.t, L.t + .28), dt = o.date ?? L.date, dr = row(dt, { seed: 77 });
  put(dt, XD, 0, { seed: 77, reveal: o.date ? undefined : du * (dr.w + 16) });
  const bal = balance(t); if (bal) { const rolling = t > at('S4', 8) && t < K.zero; const r = row(bal, { seed: rolling ? 5 : 41 }), bu = L.bal ? seg(t, L.t + .30, L.t + .62) : 1; g.save(); g.beginPath(); g.rect(XR - r.w - 8, y0, (r.w + 16) * bu, SH); g.clip(); put(bal, XR, rolling ? (Math.floor(t * 24) % 2 ? -1.5 : 0) : 0, { right: true, seed: rolling ? 5 : 41 }); g.restore(); }
  g.globalAlpha = (o.a ?? 1) * .92 * fade; g.fillStyle = '#3F7B6D'; g.font = '500 20px NotoKR'; g.textBaseline = 'alphabetic'; g.fillText('날짜', XD, y0 + 36); g.fillText('내용', XT, y0 + 36); g.textAlign = 'right'; g.fillText('남은 금액', XR, y0 + 36); g.textAlign = 'left';
  g.globalAlpha = o.a ?? 1;
  if (hx > 0 && o.head !== false) headG(g, hx, y0 + 80 + (Math.floor(t * 24) % 2 ? .8 : -.8));
  const e = g.createLinearGradient(0, y0, 0, y0 + 12); e.addColorStop(0, 'rgba(255,255,255,.75)'); e.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = e; g.fillRect(0, y0, W, 12);
  g.restore();
  if (o.dark) drawEmber(g, t, o.dark, o.out || 0);
}
