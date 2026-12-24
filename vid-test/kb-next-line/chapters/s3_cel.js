// S3 · 1988, painted cels on tape. The same two arms, eighteen years on: a first salary held up to the setting sun.
import { clamp, seg, ss, eio, eo, ei, lerp } from '/core/lib.js';
import { canvas, path, poly, cel, line, ribbon, flutter, mix, rgba, rng, hash, airbrush, vgrad, TAU } from '../engines/cel/cel.js';
import { makePost } from '../engines/cel/post.js';
import { K, SEC, at } from '../timeline.js';
const W = 1920, H = 930, T0 = SEC.S3.t0, CUT2 = at('S3', 3), CUT3 = K.wide88, HY = 430;
const P = {   // colour model, dusk
  skin: { f: '#f6bd9c', s: '#b56e84', h: '#ffe9d0', l: '#64303a' }, suit: { f: '#3d4b92', s: '#272b60', h: '#7f8fd6', l: '#14163a' }, shirt: { f: '#ffeeda', s: '#bfa0c6', l: '#5a4468' }, tie: { f: '#e4483f', s: '#9a2752', l: '#4a1232' },
  hair: { f: '#30244a', s: '#1c1432', h: '#7a5ca6', l: '#120b22' }, env: { f: '#efb94b', s: '#c4843a', h: '#ffe6a0', l: '#6a3c1e' }, shoe: { f: '#2a2036', s: '#17101f', l: '#0c0714' }, rim: '#ffb36a',
};
const SKY = [[0, '#2b2566'], [.30, '#6a3c93'], [.56, '#d9558a'], [.76, '#ff8a6a'], [.92, '#ffc476'], [1, '#ffe7a6']];
let S, s, E, e, post, out, A = {};

function sunDisc(g, x, y, r, bars = true) {
  const q = g.createLinearGradient(0, y - r, 0, y + r); q.addColorStop(0, '#fff3c4'); q.addColorStop(.45, '#ffd05c'); q.addColorStop(1, '#ff7a4e'); g.fillStyle = q; g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); void bars;
}
function skyPlate(sx, sy, sr, hy) {
  const [c, g] = canvas(W, H), [ec, q] = canvas(W, H), R = rng(5); q.fillStyle = '#000'; q.fillRect(0, 0, W, H);
  vgrad(g, 0, 0, W, hy, SKY); g.fillStyle = '#ffe7a6'; g.fillRect(0, hy, W, H - hy);
  airbrush(g, sx, sy, sr * 3.2, sr * 2.1, '#ffd98a', .75, 1); sunDisc(g, sx, sy, sr); q.fillStyle = '#ffb648'; q.beginPath(); q.arc(sx, sy, sr * .97, 0, TAU); q.globalAlpha = .55; q.fill(); q.globalAlpha = 1;
  // cloud bars: violet bodies, undersides lit
  for (let i = 0; i < 26; i++) { const v = R(), y = hy * (.10 + .84 * v), x = R() * W, w = 260 + R() * 520, h = 10 + (1 - v) * 40 * R() + 6; const n = 7; for (let k = 0; k < n; k++) { const u = k / (n - 1) - .5; airbrush(g, x + u * w, y - Math.cos(u * 3) * h * .5, w * .16, h * (.7 + .4 * R()), v > .55 ? '#c64a7e' : '#5a3488', .55, .8); airbrush(g, x + u * w, y + h * .35, w * .15, h * .34, '#ffb07a', .55, .8); } q.fillStyle = 'rgba(0,0,0,.35)'; }
  return { c, ec, g, q };
}
// ---------------------------------------------------------------- shot 1 · insert
const BOKEH = []; { const R = rng(21); for (let i = 0; i < 74; i++) BOKEH.push([R() * W, 560 + R() * 400, 16 + R() * 46, ['#ffd27a', '#ff8f8a', '#ffb05c', '#a8c8ff', '#ff6fae'][Math.floor(R() * 5)], R()]); }
function bokeh(t, k = 1) { const n = Math.floor(t * 8); for (const [x, y, r, c, p] of BOKEH) { const a = (.22 + .22 * hash(n * .37 + p * 90)) * k; for (const [g, m] of [[s, 1], [e, .5]]) { g.fillStyle = rgba(c, a * m); g.beginPath(); g.arc(x, y, r, 0, TAU); g.fill(); g.strokeStyle = rgba(mix(c, '#ffffff', .4), a * m * .9); g.lineWidth = 2.5; g.stroke(); } } }
const cap = (a, b, ra, rb) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]), o = []; for (let i = 0; i <= 8; i++) { const q = t + Math.PI / 2 + i / 8 * Math.PI; o.push([a[0] + Math.cos(q) * ra, a[1] + Math.sin(q) * ra]); } for (let i = 0; i <= 8; i++) { const q = t - Math.PI / 2 + i / 8 * Math.PI; o.push([b[0] + Math.cos(q) * rb, b[1] + Math.sin(q) * rb]); } return o; };
// one hand of a pair holding a card by its edge; origin = the card's lower corner, x inwards. part: behind | front
function hand(g, part, rub = 0) {
  const sk = { f: P.skin.f, s: P.skin.s, h: P.skin.h, l: P.skin.l, lw: 3.4 }, rim = { c: P.rim, d: [5, 5] };
  if (part === 'behind') {
    cel(g, [[-330, 420, 1], [-196, 196, 1], [-46, 268, 1], [-120, 470, 1]], { f: P.suit.f, s: P.suit.s, so: [-40, -26], l: P.suit.l, lw: 4, rim: { c: '#c9708e', d: [6, 6] } });
    cel(g, [[-204, 206, 1], [-172, 146, 1], [-34, 214, 1], [-58, 274, 1]], { f: P.shirt.f, s: P.shirt.s, so: [-30, -20], l: P.shirt.l, lw: 3.4 });
    for (const [y, x, l] of [[-104, -34, 0], [-58, -46, 0], [-12, -50, 0], [32, -44, 0]]) cel(g, cap([x, y + 14], [40, y - 6], 23, 21), { ...sk, so: [-8, -13], rim });
    cel(g, [[-176, 152], [-142, 70], [-84, -4], [-50, -40], [-14, -20], [14, 60], [4, 140], [-34, 218], [-104, 190]], { ...sk, so: [-34, -26], rim });
    for (const y of [-34, 12, 54]) line(g, [[-54, y + 6], [-22, y]], P.skin.l, 2.6);
  } else {
    cel(g, [[-26, 196], [-66, 130], [-44, 52], [8, 4], [62, -40 - rub], [104, -58 - rub], [128, -40 - rub], [118, -10 - rub], [84, 28], [48, 84], [20, 150]], { ...sk, so: [-16, -22], rim });
    cel(g, [[94, -52 - rub], [116, -46 - rub], [120, -30 - rub], [104, -20 - rub], [86, -32 - rub]], { f: '#ffdcc8', l: P.skin.l, lw: 2.2, h: '#ffffff', hi: [[[96, -48 - rub], [112, -44 - rub], [106, -38 - rub], [94, -42 - rub]]] });
    line(g, [[36, 18], [52, 30], [58, 46]], P.skin.l, 2.4); line(g, [[-20, 96], [0, 80]], P.skin.l, 2.2);
  }
}
function envelope(g, w, h, glint) {
  const x = -w / 2, y = -h / 2;
  cel(g, poly([[x + 16, y - 16], [x + w - 20, y - 16], [x + w - 20, y + 30], [x + 16, y + 30]]), { f: '#d9e8c0', s: '#9fb58c', so: [0, -10], l: '#4a5a3c', lw: 3 });   // the edge of what is inside
  cel(g, poly([[x, y], [x + w, y], [x + w, y + h], [x, y + h]]), { f: P.env.f, s: P.env.s, so: [-26, -20], l: P.env.l, lw: 4.5, clipFn: q => {
    q.strokeStyle = '#5b3a52'; q.lineWidth = 3; q.strokeRect(x + 26, y + 24, w - 70, h - 62); q.lineWidth = 2; q.beginPath(); q.moveTo(x + w - 176, y + 24); q.lineTo(x + w - 176, y + h - 38); for (const k of [70, 114, 158]) { q.moveTo(x + w - 176, y + k); q.lineTo(x + w - 44, y + k); } q.stroke();
    q.fillStyle = '#4a2c48'; q.textBaseline = 'middle'; q.textAlign = 'center'; q.font = '168px NanumBrush'; q.fillText('월급', x + 26 + (w - 220) / 2, y + h / 2 - 2);
    q.font = '25px DoHyeon'; q.fillText('1988년', x + w - 110, y + 48); q.fillText('3월분', x + w - 110, y + 93); q.fillText('김국민', x + w - 110, y + 137);
    if (glint > 0 && glint < 1) { const c = lerp(x - 160, x + w + 160, glint); q.fillStyle = 'rgba(255,250,225,.62)'; q.beginPath(); q.moveTo(c - 60, y - 20); q.lineTo(c + 6, y - 20); q.lineTo(c - 96, y + h + 20); q.lineTo(c - 162, y + h + 20); q.fill(); q.fillStyle = 'rgba(255,250,225,.5)'; q.beginPath(); q.moveTo(c + 26, y - 20); q.lineTo(c + 44, y - 20); q.lineTo(c - 58, y + h + 20); q.lineTo(c - 76, y + h + 20); q.fill(); } } });
}
function insert(t) {
  const t2 = Math.floor(t * 12 + 1e-6) / 12, z = lerp(1, 1.30, eio(seg(t, T0, CUT2 + .3))), bob = Math.sin(t2 * 5) * 2.4, w = 430, h = 290;
  s.drawImage(A.sky1.c, 0, 0); e.drawImage(A.sky1.ec, 0, 0);
  bokeh(t); const cy = 455;
  s.save(); s.translate(960, 420 + 20 * (z - 1)); s.scale(z, z); s.translate(-960, -420);
  for (const [k, x] of [[1, 960 - w / 2], [-1, 960 + w / 2]]) { s.save(); s.translate(x, cy + h / 2 - 44 + bob); s.scale(k, 1); hand(s, 'behind'); s.restore(); }
  s.save(); s.translate(960, cy + bob); envelope(s, w, h, seg(t, 34.02, 34.5)); s.restore();
  const rub = t2 > 34.0 ? Math.round(Math.max(0, Math.sin((t2 - 34) * 7)) * 5) : 0;
  for (const [k, x] of [[1, 960 - w / 2], [-1, 960 + w / 2]]) { s.save(); s.translate(x, cy + h / 2 - 44 + bob); s.scale(k, 1); hand(s, 'front', k > 0 ? rub : 0); s.restore(); }
  s.restore();
  stamp(q => { q.translate(960, 420 + 20 * (z - 1)); q.scale(z, z); q.translate(-960, -420); q.fillRect(960 - w / 2 - 40, cy - h / 2 + bob, w + 80, h + 40); q.beginPath(); for (const k of [-1, 1]) { q.moveTo(960 + k * 215, 560); q.lineTo(960 + k * 300, 600); q.lineTo(960 + k * 560, 980); q.lineTo(960 + k * 330, 980); q.lineTo(960 + k * 200, 700); q.closePath(); } q.fill(); });
}
const stamp = f => { e.save(); e.fillStyle = '#000'; f(e); e.restore(); };
// ---------------------------------------------------------------- shot 2 · the face, in profile against the light
function profile(g, t2, look, smile, lidded) {
  const ph = (Math.round(t2 * 12) % 4) / 4, wind = Math.sin(ph * TAU) * 3, hs = { f: P.hair.f, s: P.hair.s, h: P.hair.h, l: P.hair.l, lw: 2.0, so: [-9, 8], rim: { c: P.rim, d: [-2.6, 1.6] } }, sk = { f: P.skin.f, s: P.skin.s, h: P.skin.h, l: P.skin.l, lw: 1.5 };
  // jacket, shirt, tie
  cel(g, [[-330, 420, 1], [-296, 262], [-226, 186], [-140, 150], [-60, 128], [44, 146], [104, 184], [140, 262], [156, 420, 1]], { f: P.suit.f, s: P.suit.s, so: [34, 10], l: P.suit.l, lw: 2.6, rim: { c: '#e08a88', d: [-4, 3] } });
  cel(g, [[-20, 142], [22, 122], [54, 134], [74, 176], [92, 262], [98, 420, 1], [30, 420, 1], [6, 250]], { f: P.shirt.f, s: P.shirt.s, so: [18, 4], l: P.shirt.l, lw: 2 });
  { const f = flutter(66, 168, 2.35, 250, 12, 22, 1.1, ph * TAU, -40); cel(g, ribbon(f, u => 22 + 26 * u * (u < .92 ? 1 : (1 - u) * 12)), { f: P.tie.f, s: P.tie.s, so: [6, -8], l: P.tie.l, lw: 2.2, rim: { c: '#ffb08a', d: [-3, 2] } }); cel(g, [[48, 146], [76, 150], [80, 176], [60, 182], [48, 168]], { f: P.tie.f, s: P.tie.s, so: [6, -3], l: P.tie.l, lw: 2 }); }
  cel(g, [[-84, 146, 1], [-34, 138], [4, 160], [44, 262], [38, 420, 1], [-70, 420, 1], [-110, 250]], { f: P.suit.f, s: P.suit.s, so: [20, 6], l: P.suit.l, lw: 2.4 });
  // neck
  cel(g, [[-40, 40], [24, 96], [32, 138], [4, 158], [-58, 150], [-52, 100]], { ...sk, sh: [[[-70, 40], [30, 86], [34, 112], [-14, 118], [-34, 170], [-70, 170]]] }); cel(g, [[-70, 128, 1], [-8, 150], [36, 134, 1], [40, 150], [-2, 174], [-78, 150, 1]], { f: P.shirt.f, s: P.shirt.s, so: [10, -4], l: P.shirt.l, lw: 1.8 });
  // the face
  cel(g, [[58, -56], [70, -28], [74, -5], [69, 13], [75, 28], [87, 46, 1], [80, 53], [79, 59], [83, 65], [77, 70], [81, 76], [74, 85], [78, 100], [64, 114], [28, 108], [0, 88], [-14, 58], [-12, 16], [14, -54]], { ...sk, so: [30, -10], rim: { c: '#fff0c4', d: [-3.4, 1.2] } });
  { const lid = lidded, y = 21; g.save(); g.translate(56, y); // eye, a wedge seen from the side
    if (lid < .9) { const wp = path([[-14, -4, 1], [-4, -15 * (1 - lid)], [13, 1, 1], [2, 13]]); g.save(); g.clip(wp); g.fillStyle = '#fff4ec'; g.fill(wp); const ix = 5 + look[0] * 3, iy = 1 + look[1] * 6; g.fillStyle = '#6b3b2c'; g.beginPath(); g.ellipse(ix, iy, 6.4, 13, 0, 0, TAU); g.fill(); g.fillStyle = '#24101a'; g.beginPath(); g.ellipse(ix + 1, iy, 3.4, 8, 0, 0, TAU); g.fill(); g.fillStyle = '#ffce7a'; g.beginPath(); g.ellipse(ix + 1, iy + 9, 5, 4, 0, 0, TAU); g.fill(); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(ix + 1, iy - 5, 2.8, 3.6, 0, 0, TAU); g.fill(); g.restore(); cel(g, [[-19, -7 + 6 * lid, 1], [-5, -17 * (1 - lid) - 2], [15, 0, 1], [-4, -13 * (1 - lid) + 1], [-14, -3, 1]], { f: '#1a0f20' }); line(g, [[-10, -21 * (1 - lid * .5)], [6, -19 * (1 - lid * .5)]], mix(P.skin.l, P.skin.f, .3), 1.2); line(g, [[-4, 13], [9, 7]], P.skin.l, 1.2); }
    else cel(g, [[-18, -2, 1], [-3, 7], [14, 3, 1], [-2, 10], [-15, 2, 1]], { f: '#1a0f20' });
    g.restore(); cel(g, [[40, -16 - smile * 3, 1], [56, -22 - smile * 4], [74, -14 - smile * 2, 1], [56, -17 - smile * 4]], { f: '#1c1226' }); }
  line(g, [[73, 50], [78, 50.5]], P.skin.l, 1.5); if (smile > .5) { line(g, [[57, 60], [66, 70], [79, 70]], P.skin.l, 1.9); line(g, [[54, 55], [51, 63]], P.skin.l, 1.4); } else line(g, [[68, 70], [79, 70]], P.skin.l, 1.6);
  g.fillStyle = 'rgba(255,120,110,.32)'; g.beginPath(); g.ellipse(46, 48, 13, 5, 0, 0, TAU); g.fill();
  // ear, hair, everything blown back
  cel(g, [[-22, 6], [-8, -4], [4, 6], [2, 28], [-8, 44], [-18, 34]], { ...sk, so: [-5, 2] }); line(g, [[-14, 8], [-3, 8], [-5, 26]], P.skin.l, 1.2);
  const q = (x, y, k = 1) => [x + wind * 1.7 * k, y + Math.cos(ph * TAU + y * .05) * 3 * k, 1];
  cel(g, [[60, -50, 1], [74, -66], [66, -92], [36, -110], [-6, -115], q(-44, -128, .7), [-46, -106], q(-92, -110), [-74, -88], q(-116, -78, 1.2), [-88, -62], q(-126, -40, 1.2), [-92, -32], q(-122, -4, 1.1), [-88, -2], q(-108, 30), [-80, 26], q(-88, 58, .8), [-60, 46], [-40, 60, 1], [-30, 40], [-24, 14], [-12, -4], [4, 0, 1], [6, -20], [18, -40], [40, -47]], hs);
  for (const [p, w] of [[[[58, -62], [30, -92], [-20, -98], [-76, -84]], 2], [[[50, -56], [14, -80], [-34, -80], [-92, -58]], 1.6], [[[30, -50], [-6, -58], [-44, -52], [-94, -26]], 1.6], [[[10, -30], [-20, -30], [-56, -20], [-90, 4]], 1.5]]) line(g, p, P.hair.s, w + 1.4);
  cel(g, [[58, -84], [76, -72], [84, -48], q(76, -16, .5), [72, -46], [60, -62]], { ...hs, lw: 1.6 });
  g.save(); g.fillStyle = '#8f6fc0'; g.beginPath(); [[-72, -62], [-46, -84], [-8, -96], [30, -92], [54, -76], [40, -78], [30, -70], [18, -80], [2, -70], [-10, -84], [-28, -70], [-38, -78], [-52, -60]].forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.closePath(); g.fill(); g.restore();
}
function bust(t) {
  const t2 = Math.floor(t * 12 + 1e-6) / 12, up = t >= at('S3', 5) - 1e-6, n = Math.round((t2 - at('S3', 5)) * 8), z = 2.62 + .10 * seg(t, CUT2, CUT3);
  const k = 40 * seg(t, CUT2, CUT3); s.drawImage(A.sky2.c, -40 + k, 0, W + 80, H); e.drawImage(A.sky2.ec, -40 + k, 0, W + 80, H); s.save(); s.translate(k * .8, 60); bokeh(t, .8); s.restore();
  const lid = up ? [.95, .5, .12][n] ?? .14 : t2 > at('S3', 4.6) ? .95 : .6, look = up ? [.8, -.3] : [.2, .9], y = 372 + (up ? -6 : 8);
  s.save(); s.translate(800 - k * .3, y); s.scale(z, z); s.rotate(up ? -.05 : .10); profile(s, t2, look, up && n >= 1 ? 1 : 0, lid); s.restore();
  stamp(q => { q.translate(800 - k * .3, y); q.scale(z, z); q.rotate(up ? -.05 : .10); q.beginPath(); q.ellipse(-4, 0, 82, 104, 0, 0, TAU); q.fill(); q.fillRect(-62, 0, 136, 170); q.beginPath(); q.moveTo(-250, 420); q.lineTo(-200, 200); q.lineTo(-60, 120); q.lineTo(70, 140); q.lineTo(120, 420); q.fill(); });
  // light bands sweeping over a held cel
  const u = seg(t, at('S3', 5) - .05, at('S3', 6)); if (u > 0) { s.save(); s.globalCompositeOperation = 'soft-light'; const x = lerp(1900, 200, u), q = s.createLinearGradient(x - 260, 0, x + 260, 0); q.addColorStop(0, 'rgba(255,220,150,0)'); q.addColorStop(.5, 'rgba(255,220,150,.75)'); q.addColorStop(1, 'rgba(255,220,150,0)'); s.fillStyle = q; s.fillRect(0, 0, W, H); s.restore(); }
}
// ---------------------------------------------------------------- shot 3 · the city, layer by layer
const SUNX = 1290;
function cityPlates() {
  const R = rng(9); const mk = () => { const [c, g] = canvas(W + 480, 1100); return { c, g, win: [] }; };
  // far bank
  const far = mk(); { const g = far.g; for (const [y, c, a] of [[330, '#8a4a94', 60], [368, '#74408c', 44]]) { const p = [[0, 470, 1]]; for (let x = 0; x <= 2400; x += 60) p.push([x, y + a * Math.sin(x * .0031 + y) + 22 * Math.sin(x * .011) + 10 * R()]); p.push([2400, 470, 1]); g.fillStyle = c; g.fill(path(p)); }
    for (let x = 0; x < 2400;) { const w = 16 + R() * 42, h = 14 + R() * R() * 86; g.fillStyle = mix('#5c3684', '#7c4488', R()); g.fillRect(x, 462 - h, w, h + 10); g.fillStyle = 'rgba(255,150,120,.55)'; g.fillRect(x + w - 3, 462 - h, 3, h); for (let y = 462 - h + 5; y < 456; y += 9) for (let i = x + 4; i < x + w - 6; i += 8) if (R() < .5) far.win.push([i, y, 3, 4, R() * 5, R() < .8 ? '#ffd98a' : '#bfe0ff']); x += w + (R() < .2 ? 14 : 2); } }
  // hillside: rows of low houses, back to front
  const mid = mk(); { const g = mid.g; for (let r = 0; r < 9; r++) { const v = r / 8, y0 = 560 + Math.pow(v, 1.15) * 360, sc = .42 + v * 1.0; const base = mix('#6a3d84', '#2c2356', v), lit = mix('#ff9f86', '#b4577c', v), roof = mix('#8a4c86', '#43306c', v);
      g.fillStyle = mix('#5b3780', '#241d48', v); g.fill(path([[0, y0 + 14, 1], [0, 1100, 1], [2400, 1100, 1], [2400, y0 + 14, 1], [1800, y0 - 12], [1200, y0 + 14], [600, y0 - 10]]));
      for (let x = -40 + R() * 40; x < 2400;) { const w = (62 + R() * 78) * sc, h = (44 + R() * 58) * sc, y = y0 + (R() - .5) * 26 * sc - 10 * Math.sin(x * .004), sd = 15 * sc + 6 * R(), b = mix(base, '#7a4a90', R() * .25);
        g.fillStyle = b; g.fillRect(x, y - h, w, h + 60 * sc); g.fillStyle = mix(b, lit, .62); g.fillRect(x + w, y - h, sd, h + 60 * sc);
        if (R() < .55) { g.fillStyle = roof; g.beginPath(); g.moveTo(x - 5 * sc, y - h); g.lineTo(x + w * .22, y - h - 24 * sc); g.lineTo(x + w * .86, y - h - 24 * sc); g.lineTo(x + w + sd + 4 * sc, y - h); g.fill(); g.fillStyle = mix(roof, '#ffb08a', .6); g.beginPath(); g.moveTo(x + w * .86, y - h - 24 * sc); g.lineTo(x + w + sd + 4 * sc, y - h); g.lineTo(x + w * .98, y - h); g.fill(); }
        else { g.fillStyle = mix(b, '#000000', .35); g.fillRect(x - 3 * sc, y - h - 6 * sc, w + sd + 6 * sc, 7 * sc); if (R() < .5) { const tx = x + w * R() * .6, tw = 18 * sc; g.fillStyle = R() < .5 ? '#e8b24a' : '#4a78c4'; g.beginPath(); g.roundRect(tx, y - h - 6 * sc - tw, tw * 1.2, tw, 4 * sc); g.fill(); g.fillStyle = 'rgba(30,16,60,.45)'; g.fillRect(tx, y - h - 6 * sc - tw, tw * .5, tw); } }
        const nw = Math.max(1, Math.floor(w / (30 * sc))); for (let i = 0; i < nw; i++) if (R() < .82) { const ww = 13 * sc, wx = x + (i + .5) * w / nw - ww / 2, wy = y - h + (14 + R() * 6) * sc; g.fillStyle = 'rgba(20,12,44,.8)'; g.fillRect(wx, wy, ww, 13 * sc); mid.win.push([wx, wy, ww, 13 * sc, R() * 4.4, R() < .78 ? '#ffd77e' : R() < .5 ? '#ffb36a' : '#cfe8ff']); }
        if (R() < .22) { g.strokeStyle = '#1d1538'; g.lineWidth = 2.2 * sc; const ax = x + w * .5; g.beginPath(); g.moveTo(ax, y - h - 8 * sc); g.lineTo(ax, y - h - 58 * sc); for (const k of [0, 9, 18]) { g.moveTo(ax - (15 - k * .4) * sc, y - h - (56 - k) * sc); g.lineTo(ax + (15 - k * .4) * sc, y - h - (56 - k) * sc); } g.stroke(); }
        x += w + sd + 3 + (R() < .16 ? 26 * sc : 0); } } }
  return { far, mid };
}
function man(g, t2, raise) {   // from behind, about 400 px tall, feet at 0,0
  const ph = (Math.round(t2 * 12) % 4) / 4, w = Math.sin(ph * TAU), su = { f: P.suit.f, s: P.suit.s, l: P.suit.l, lw: 3, so: [13, 4], rim: { c: '#ffa97e', d: [-4.5, 1.5] } };
  for (const [x, k] of [[-34, -1], [34, 1]]) { cel(g, [[x - 19, -14], [x + 19 + k * 4, -14], [x + 24 + k * 5, -2], [x - 22 + k * 3, -2]], { f: P.shoe.f, s: P.shoe.s, l: P.shoe.l, lw: 2.6 }); cel(g, [[x * .55 - 26, -196, 1], [x * .55 + 27, -196, 1], [x + 21, -12, 1], [x - 19 + w * 2, -10, 1], [x - 24 + w * 5, -90]], { ...su, f: '#343f7e' }); }
  const arm = (P0, P1, P2, o = {}) => { cel(g, cap(P0, P1, 23, 19), su); cel(g, cap(P1, P2, 19, 15), su); const a = Math.atan2(P2[1] - P1[1], P2[0] - P1[0]), h = [P2[0] + Math.cos(a) * 20, P2[1] + Math.sin(a) * 20]; cel(g, cap(P2, [P2[0] + Math.cos(a) * 9, P2[1] + Math.sin(a) * 9], 15.5, 15.5), { f: P.shirt.f, s: P.shirt.s, so: [6, 2], l: P.shirt.l, lw: 2.4 }); if (o.env) { g.save(); g.translate(h[0] + Math.cos(a) * 26, h[1] + Math.sin(a) * 26); g.rotate(a + 1.57 + (raise > .5 ? w * .05 : 0)); cel(g, poly([[-34, -26], [34, -26], [34, 22], [-34, 22]]), { f: P.env.f, s: P.env.s, so: [10, 4], l: P.env.l, lw: 2.8, h: P.env.h, ho: [-5, 3] }); g.restore(); } cel(g, cap([h[0] - Math.cos(a) * 4, h[1] - Math.sin(a) * 4], [h[0] + Math.cos(a) * 8, h[1] + Math.sin(a) * 8], 13.5, 12), { f: P.skin.f, s: P.skin.s, so: [6, 2], l: P.skin.l, lw: 2.4 }); };
  arm([-50, -312], [-72, -246], [-60, -186]);
  // tie over the shoulder, jacket with its hem and vent in the wind
  cel(g, ribbon(flutter(-6, -352, Math.PI + .12, 128, 9, 12, 1, ph * TAU, 16), u => 13 + 9 * u), { f: P.tie.f, s: P.tie.s, so: [2, -5], l: P.tie.l, lw: 2.4 });
  cel(g, [[-20, -350], [20, -350], [58, -334], [66, -300], [58, -236], [62, -176 + w * 2, 1], [14, -168, 1], [4, -196], [-4, -172 + w * 3, 1], [-52, -176, 1], [-96 + w * 9, -176 + w * 8, 1], [-108 + w * 12, -192 + w * 10], [-66, -244], [-62, -300], [-56, -334]], su); line(g, [[2, -344], [3, -196]], P.suit.l, 2.4); line(g, [[-40, -300], [-34, -262]], P.suit.l, 1.8);
  cel(g, [[-15, -372], [15, -372], [21, -346], [-20, -346]], { f: P.skin.f, s: P.skin.s, so: [9, 1], l: P.skin.l, lw: 2.4 }); cel(g, [[-24, -354, 1], [0, -346], [25, -354, 1], [22, -342], [0, -335], [-22, -342]], { f: P.shirt.f, s: P.shirt.s, l: P.shirt.l, lw: 2.2 });
  for (const k of [-1, 1]) cel(g, [[k * 27, -402], [k * 35, -400], [k * 33, -384], [k * 26, -382]], { f: P.skin.f, s: P.skin.s, l: P.skin.l, lw: 2.2 });
  const hs = { f: P.hair.f, s: P.hair.s, l: P.hair.l, lw: 2.8, so: [10, 5], rim: { c: '#ffb48a', d: [-4, 2] } }; cel(g, [[-28, -380], [-34, -410], [-22, -438], [4, -446], [28, -434], [35, -408], [29, -380], [18, -366], [8, -372], [0, -362], [-10, -371], [-20, -364]], hs);
  for (const [a, b, c, d, x, y] of [[-30, -424, -34, -400, -66, -418], [-34, -404, -30, -382, -62, -388], [-14, -440, -28, -428, -50, -452], [10, -446, -8, -442, -22, -466]]) cel(g, [[a, b], [(a + x) / 2 + 2, (b + y) / 2 - 5], [x + w * 5, y + w * 6, 1], [(c + x) / 2, (d + y) / 2 + 2], [c, d]], hs);
  const A1 = [lerp(74, 84, raise), lerp(-248, -366, raise)], A2 = [lerp(66, 96, raise), lerp(-186, -446, raise)]; arm([50, -312], A1, A2, { env: true });
}
function wide(t) {
  const t2 = Math.floor(t * 12 + 1e-6) / 12, u = ss(seg(t, CUT3 - .4, SEC.S3.t1 + .9)), dz = 9 * u, up = 5300 * u, T = z => { const k = z / (z + dz); return [k, HY + up / (z + dz)]; };
  const put = (z, f) => { const [k, y] = T(z); for (const g of [s, e]) { g.save(); g.translate(960, y); g.scale(k, k); g.translate(-960, -HY); } f(k); s.restore(); e.restore(); };
  s.drawImage(A.sky3.c, 0, 0); e.drawImage(A.sky3.ec, 0, 0);
  const plate = (p, z, t0) => put(z, () => { s.drawImage(p.c, -240, 0); e.save(); e.globalCompositeOperation = 'source-over'; e.drawImage(p.k, -240, 0); e.restore(); for (const [x, y, w, h, tt, c] of p.win) { const on = t0 + Math.floor(tt * 4) / 4; if (t < on) continue; const f = 1 + 1.6 * Math.exp(-(t - on) * 9); s.fillStyle = c; s.fillRect(x - 240, y, w, h); e.fillStyle = rgba(c, Math.min(.95, .34 * f)); e.fillRect(x - 240 - (f > 1.5 ? 2 : 0), y - (f > 1.5 ? 2 : 0), w + (f > 1.5 ? 4 : 0), h + (f > 1.5 ? 4 : 0)); } });
  plate(A.far, 320, CUT3 - 1.4);
  // the river takes the sun
  put(200, () => { vgrad(s, -500, 466, 2900, 130, [[0, '#ffcf86'], [.25, '#f58a7c'], [.7, '#a2508c'], [1, '#64397f']]); e.fillStyle = '#000'; e.fillRect(-500, 466, 2900, 130); const n = Math.floor(t * 8), R = rng(70 + n % 3); for (let i = 0; i < 110; i++) { const v = R(), y = 468 + v * v * 116, w = (20 + R() * 90) * (.4 + v), x = SUNX + (R() - .5) * (90 + v * 560) - w / 2; s.fillStyle = `rgba(255,240,190,${.75 - v * .4})`; s.fillRect(x, y, w, 1.6 + v * 3); if (v < .8) { e.fillStyle = 'rgba(255,190,110,.35)'; e.fillRect(x, y, w, 1.6 + v * 3); } } });
  // the bridge and the 7 o'clock train
  put(130, () => { const y = 508, tx = lerp(-1250, 2700, seg(t, K.train - .55, K.train + 3.3)); s.fillStyle = '#3a2760'; for (let x = -440; x < 2300; x += 170) s.fillRect(x, y + 10, 16, 74); s.fillRect(-500, y + 4, 2900, 10); stamp(q => { q.fillRect(-500, y + 4, 2900, 10); });
    s.strokeStyle = '#4a3170'; s.lineWidth = 5; s.beginPath(); for (let x = -440; x < 2300; x += 170) { s.moveTo(x, y + 6); s.quadraticCurveTo(x + 85, y - 74, x + 170, y + 6); for (let k = 1; k < 6; k++) { s.moveTo(x + k * 28.3, y + 6); s.lineTo(x + k * 28.3, y + 6 - 160 * (k / 6) * (1 - k / 6)); } } s.stroke();
    for (let c = 0; c < 7; c++) { const x = tx - c * 172; if (x < -760 || x > 2400) continue; cel(s, poly([[x, y - 34], [x + 164, y - 34], [x + 164, y + 4], [x, y + 4]]), { f: '#e9d6c0', s: '#8a5f90', so: [0, -14], l: '#2a1c48', lw: 2.4 }); stamp(q => q.fillRect(x, y - 34, 164, 38)); s.fillStyle = '#d2493f'; s.fillRect(x, y - 9, 164, 6); for (let k = 0; k < 7; k++) { s.fillStyle = '#ffe9a8'; s.fillRect(x + 11 + k * 21.5, y - 28, 14, 14); e.fillStyle = 'rgba(255,205,115,.55)'; e.fillRect(x + 11 + k * 21.5, y - 28, 14, 14); } for (let k = 0; k < 4; k++) { s.fillStyle = 'rgba(255,220,150,.5)'; s.fillRect(x + 16 + k * 38, y + 34 + (k % 2) * 12, 26, 3); e.fillStyle = 'rgba(255,200,120,.3)'; e.fillRect(x + 16 + k * 38, y + 34 + (k % 2) * 12, 26, 3); } if (!c) { const q = e.createRadialGradient(x + 166, y - 10, 0, x + 166, y - 10, 60); q.addColorStop(0, 'rgba(255,240,200,.8)'); q.addColorStop(1, 'rgba(255,220,150,0)'); e.fillStyle = q; e.fillRect(x + 70, y - 100, 200, 180); } } });
  plate(A.mid, 62, CUT3 + .15);
  // his own roof
  put(10, k => {
    const gy = 826; const conc = { f: '#7b5488', s: '#472f66', l: '#1d1338', lw: 4 };
    for (const [x, w, c, d] of [[-420, 200, '#e8b24a', '#a4663c'], [1530, 230, '#4d7fcb', '#2e4488']]) { cel(s, [[x, gy - 40, 1], [x, gy - 190], [x + 26, gy - 214], [x + w - 26, gy - 214], [x + w, gy - 190], [x + w, gy - 40, 1]], { f: c, s: d, so: [44, 8], l: '#241640', lw: 4.4, rim: { c: '#ffd0a0', d: [-8, 3] } }); for (const y of [-160, -110]) line(s, [[x + 4, gy + y], [x + w - 4, gy + y]], '#3a2348', 3); }
    // washing on the line
    { const y0 = gy - 236; line(s, [[960, y0], [1230, y0 + 26], [1530, y0 - 12]], '#241640', 3.4); line(s, [[956, gy], [958, y0 - 22]], '#241640', 8); const ph = (Math.round(t2 * 12) % 6) / 6 * TAU; [['#ffeeda', '#bf9fc4', 78, 96], ['#e4705f', '#9a3a68', 54, 70], ['#8fb4ea', '#5a5fa6', 92, 110], ['#ffeeda', '#bf9fc4', 60, 84]].forEach(([f, d, w, h], i) => { const x = 1020 + i * 122, y = y0 + 8 + 16 * Math.sin((x - 960) / 570 * Math.PI), a = Math.sin(ph + i * 1.3) * 10 - 26; cel(s, [[x, y, 1], [x + w, y + 1, 1], [x + w + a * .6, y + h * .55], [x + w + a, y + h, 1], [x + w * .5 + a * 1.1, y + h + 8], [x + a, y + h - 2, 1], [x + a * .5, y + h * .5]], { f, s: d, so: [16, -4], l: '#2c1a48', lw: 3.2, rim: { c: '#fff0c8', d: [-4, 0] } }); }); }
    cel(s, poly([[-1500, gy], [3400, gy], [3400, gy + 34], [-1500, gy + 34]]), { ...conc, f: '#c4778c' }); cel(s, poly([[-1500, gy + 34], [3400, gy + 34], [3400, gy + 900], [-1500, gy + 900]]), conc); for (let x = -1400; x < 3400; x += 210) line(s, [[x, gy + 36], [x, gy + 900]], '#38245a', 3);
    stamp(q => { q.fillRect(-1500, gy, 4900, 900); q.fillRect(-420, gy - 214, 200, 214); q.fillRect(1530, gy - 214, 230, 214); q.beginPath(); q.ellipse(640, gy - 406, 40, 46, 0, 0, TAU); q.fill(); q.fillRect(574, gy - 350, 134, 350); });
    // pots of soy sauce, sleeping
    for (const [x, r] of [[180, 58], [300, 46], [64, 42]]) { cel(s, [[x - r * .62, gy], [x - r, gy - r * .9], [x - r * .7, gy - r * 1.6], [x + r * .7, gy - r * 1.6], [x + r, gy - r * .9], [x + r * .62, gy]], { f: '#6a3a4e', s: '#38203e', so: [r * .4, 3], l: '#1c1030', lw: 3.6, rim: { c: '#ffb48a', d: [-5, 2] } }); cel(s, [[x - r * .84, gy - r * 1.58], [x, gy - r * 1.92], [x + r * .84, gy - r * 1.58]], { f: '#7a4658', s: '#40243f', so: [r * .3, 3], l: '#1c1030', lw: 3.4 }); }
    const rn = Math.round((Math.floor(t * 8 + 1e-6) / 8 - at('S3', 13)) * 8), raise = rn < 0 ? 0 : [.35, .85, 1.08][rn] ?? 1; s.save(); s.translate(640, gy + 2); s.scale(1.02, 1.02); man(s, t2, raise); s.restore();
  });
}
export async function init() {
  [S, s] = canvas(W, H); [E, e] = canvas(W, H); out = document.createElement('canvas'); out.width = W; out.height = H; post = makePost(out);
  A.sky1 = skyPlate(960, 268, 290, 900); A.sky2 = skyPlate(1560, 560, 230, 760); A.sky3 = skyPlate(SUNX, HY + 6, 128, 470); Object.assign(A, cityPlates());
  for (const k of ['far', 'mid']) { const [c, g] = canvas(A[k].c.width, A[k].c.height); g.drawImage(A[k].c, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); A[k].k = c; }
}
export function draw(g, t) {
  s.setTransform(1, 0, 0, 1, 0, 0); e.setTransform(1, 0, 0, 1, 0, 0); e.globalCompositeOperation = 'source-over'; e.fillStyle = '#000'; e.fillRect(0, 0, W, H);
  t < CUT2 - 1e-6 ? insert(t) : t < CUT3 - 1e-6 ? bust(t) : wide(t);
  const f = Math.round(t * 24), cut = Math.min(...[T0, CUT2, CUT3].map(c => t >= c - 1e-6 ? Math.round((t - c) * 24) : 99));
  post.render(S, E, f, null, { scan: .10, grille: .03, bleed: 5, rshift: 1.4, corner: .16, noiseA: .012, bloom: .8, halo: .26, thr: .93, sk: .10, contrast: .18, sat: 1.08, flick: 0, fade: .02, track: 0, expo: 1.03 + (cut < 2 && t >= T0 ? .10 : 0) });
  g.drawImage(out, 0, 0);
}
