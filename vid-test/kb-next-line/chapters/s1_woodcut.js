// S1 · 1963, woodcut. Plate one: a line of light in the dark is a door; it opens and the light is carved.
// Plate two: a mother and a newborn; the one colour is printed on the child.
import { clamp, seg, ss, eio, eo, ei, lerp, mulberry, hash } from '/core/lib.js';
import * as WC from '../engines/woodcut/index.js';
import { paintCloth, figure, FW, FH, GLOW } from '../figures.js';
import { K, SEC, at } from '../timeline.js';
const IMG = { x: 34, y: 28, w: 1852, h: 868 }, GOLD = '#E3A32B';
let M, m, C, c, P, D = null, H = null;

// union of brush-drawn body parts → one clean outline (marching squares)
function sil(draw, [x0, y0, x1, y1], res = 2.5) {
  const W = Math.ceil((x1 - x0) / res) + 4, Hh = Math.ceil((y1 - y0) / res) + 4, cv = document.createElement('canvas'); cv.width = W; cv.height = Hh;
  const g = cv.getContext('2d', { willReadFrequently: true }); g.setTransform(1 / res, 0, 0, 1 / res, 2 - x0 / res, 2 - y0 / res); g.fillStyle = g.strokeStyle = '#000'; g.lineCap = g.lineJoin = 'round'; draw(g);
  const d = g.getImageData(0, 0, W, Hh).data, A = (x, y) => x < 0 || y < 0 || x >= W || y >= Hh ? 0 : d[(y * W + x) * 4 + 3] / 255;
  const segs = new Map(), key = (x, y) => Math.round(x * 64) * 100000 + Math.round(y * 64), ip = (a, b) => (0.5 - a) / (b - a);
  const add = (p, q) => { const k = key(...p); (segs.get(k) || segs.set(k, []).get(k)).push([p, q]); };
  for (let y = -1; y < Hh; y++) for (let x = -1; x < W; x++) {
    const a = A(x, y), b = A(x + 1, y), e = A(x + 1, y + 1), f = A(x, y + 1), i = (a > .5 ? 1 : 0) | (b > .5 ? 2 : 0) | (e > .5 ? 4 : 0) | (f > .5 ? 8 : 0); if (!i || i === 15) continue;
    const T = () => [x + ip(a, b), y], Rr = () => [x + 1, y + ip(b, e)], B = () => [x + ip(f, e), y + 1], L = () => [x, y + ip(a, f)];
    ({ 1: () => add(L(), T()), 2: () => add(T(), Rr()), 3: () => add(L(), Rr()), 4: () => add(Rr(), B()), 5: () => { add(L(), T()); add(Rr(), B()); }, 6: () => add(T(), B()), 7: () => add(L(), B()), 8: () => add(B(), L()), 9: () => add(B(), T()), 10: () => { add(T(), Rr()); add(B(), L()); }, 11: () => add(B(), Rr()), 12: () => add(Rr(), L()), 13: () => add(Rr(), T()), 14: () => add(T(), L()) })[i]();
  }
  const out = []; for (const [k0, list] of segs) while (list.length) {
    let [p, q] = list.pop(); const poly = [p]; for (let n = 0; n < 40000; n++) { poly.push(q); const nx = segs.get(key(...q)); if (!nx || !nx.length) break; [p, q] = nx.pop(); if (key(...q) === key(...poly[0])) break; }
    if (poly.length > 24) { let S = poly; for (let r = 0; r < 2; r++) S = S.map((p, i) => { const a = S[(i + S.length - 1) % S.length], b = S[(i + 1) % S.length]; return [(a[0] + 2 * p[0] + b[0]) / 4, (a[1] + 2 * p[1] + b[1]) / 4]; }); out.push(S.map(([x, y]) => [(x - 2) * res + x0, (y - 2) * res + y0])); }
  }
  return out;
}
const ln = (g, w, ...p) => { g.lineWidth = w; g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.stroke(); };
const ov = (g, x, y, rx, ry, a = 0) => { g.beginPath(); g.ellipse(x, y, rx, ry, a, 0, 7); g.fill(); };
const pg = (g, ...p) => { g.beginPath(); p.forEach((q, i) => i ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fill(); };
// people from behind, 100 units tall, feet at 0,0 ; inner = white cuts inside the silhouette (seams, sticks, folds)
const MAN = (g, o = {}) => { ov(g, 0, -92, 6.4, 7.6); ln(g, 6, [0, -86], [0, -78]); pg(g, [-13, -78], [-8, -81], [8, -81], [13, -78], [15, -48], [13, -38], [-13, -38], [-15, -48]); ln(g, 6.5, [-14, -74], [-18, -56], [-15, -42]); ln(g, 6.5, [14, -74], [18, -56], [15, -42]); if (!o.coat) { ln(g, 9, [-6, -40], [-7, -20], [-7, -2]); ln(g, 9, [6, -40], [7, -20], [7, -2]); ov(g, -8, -1, 6, 2.6); ov(g, 8, -1, 6, 2.6); } };
const CAST = {
  porter: { box: [-46, -142, 46, 4], draw: g => { MAN(g); ln(g, 3.2, [-9, -128], [-19, -26]); ln(g, 3.2, [9, -128], [19, -26]); pg(g, [-36, -132], [-30, -140], [30, -140], [37, -131], [39, -92], [34, -84], [-34, -84], [-39, -92]); ln(g, 2.4, [17, -58], [31, -2]); },
    inner: [...Array(9)].map((_, i) => [[-34 + (i % 2) * 5, -135 + i * 5.6], [33 - (i % 3) * 5, -134 + i * 5.5]]).concat([[[-20, -140], [-20, -84]], [[20, -140], [20, -84]], [[-12, -74], [12, -44]], [[12, -74], [-12, -44]]]) },
  bundle: { box: [-44, -140, 40, 4], draw: g => { ov(g, 0, -88, 6.6, 7.8); ov(g, 3, -83, 5, 4.4); ln(g, 5.5, [0, -83], [0, -76]); ov(g, 1, -112, 23, 17); pg(g, [-8, -127], [-14, -138], [0, -130], [12, -139], [9, -126]); pg(g, [-11, -76], [11, -76], [14, -60], [-14, -60]); pg(g, [-11, -62], [11, -62], [25, -4], [21, 0], [-21, 0], [-25, -4]); ln(g, 7.5, [-11, -73], [-25, -88], [-19, -105]); ln(g, 7, [12, -73], [19, -58], [15, -44]); },
    inner: [[[-18, -108], [-4, -100], [16, -103]], [[-14, -120], [2, -113], [18, -119]], [[-8, -56], [-15, -6]], [[-2, -56], [-5, -4]], [[4, -56], [6, -4]], [[9, -56], [16, -6]]] },
  hat: { box: [-30, -112, 30, 4], draw: g => { ov(g, 0, -90, 6, 7); ov(g, 0, -95, 24, 4.6); pg(g, [-7.5, -95], [-6.5, -109], [6.5, -109], [7.5, -95]); ln(g, 6, [0, -86], [0, -79]); pg(g, [-12, -79], [12, -79], [18, -50], [22, -4], [18, 0], [-18, 0], [-22, -4], [-18, -50]); ln(g, 9, [-13, -74], [-20, -54], [-17, -38]); ln(g, 9, [13, -74], [20, -54], [19, -40]); ln(g, 2, [20, -42], [27, -1]); },
    inner: [[[0, -74], [0, -44], [-3, -4]], [[-8, -46], [-13, -6]], [[8, -46], [13, -6]], [[-20, -95], [20, -95]]] },
  student: { box: [-26, -106, 28, 4], draw: g => { MAN(g); pg(g, [-9, -97], [-10, -102], [-6, -105], [6, -105], [10, -102], [9, -97]); pg(g, [15, -54], [25, -52], [24, -34], [13, -36]); ln(g, 2, [-10, -78], [17, -52]); },
    inner: [[[-9, -97.5], [9, -97.5]], [[-10, -77], [16, -53]], [[0, -72], [0, -42]]] },
  piggyback: { box: [-26, -104, 28, 4], draw: g => { ov(g, -1, -90, 6.6, 7.8); ov(g, 2, -84, 7.4, 5.4); ln(g, 5.5, [0, -83], [0, -76]); pg(g, [-12, -77], [12, -77], [17, -50], [15, -42], [-15, -42], [-17, -50]); ov(g, 2, -58, 16.5, 17); ov(g, 7, -75, 6.2, 6.4); pg(g, [-14, -46], [14, -46], [22, -4], [18, 0], [-18, 0], [-22, -4]); },
    inner: [[[-14, -66], [2, -60], [17, -66]], [[-14, -52], [2, -46], [17, -53]], [[-6, -38], [-10, -6]], [[5, -38], [9, -6]], [[2, -70], [10, -68]]] },
  cap: { box: [-22, -104, 22, 4], draw: g => { MAN(g); ov(g, 0, -98, 9.4, 4.4, -.08); }, inner: [[[-9, -95], [9, -96]], [[0, -74], [0, -40]], [[-12, -60], [-8, -44]]] },
  bob: { box: [-22, -102, 22, 4], draw: g => { ov(g, 0, -90, 7.6, 8.6); pg(g, [-8, -90], [8, -90], [8.6, -80], [-8.6, -80]); ln(g, 5, [0, -82], [0, -76]); pg(g, [-12, -77], [12, -77], [15, -40], [18, -22], [-18, -22], [-15, -40]); ln(g, 7, [-12, -73], [-17, -56], [-14, -42]); ln(g, 7, [12, -73], [17, -56], [14, -42]); ln(g, 5, [-6, -24], [-6, -1]); ln(g, 5, [6, -24], [6, -1]); }, inner: [[[0, -72], [0, -26]], [[-8, -46], [-12, -24]], [[8, -46], [12, -24]]] },
  kid: { box: [-20, -100, 20, 4], draw: g => { ov(g, 0, -84, 11, 12); ov(g, 0, -97, 3.4, 3.4); pg(g, [-13, -72], [13, -72], [16, -28], [-16, -28]); ln(g, 8, [-13, -66], [-19, -46]); ln(g, 8, [13, -66], [22, -76]); ln(g, 8, [-6, -30], [-6, -2]); ln(g, 8, [6, -30], [6, -2]); }, inner: [[[-11, -86], [11, -86]], [[0, -66], [0, -32]]] },
};
const DOOR = { x: 960, y0: 262, y1: 664, w: 152 };                       // half width of the opening
// who stands where: kind, x, y of the feet, height in px of 100 units, order = depth
const CROWD = [['bob', 838, 716, 2.10], ['cap', 1086, 718, 2.16], ['kid', 1034, 738, 1.18], ['hat', 712, 790, 3.05], ['student', 1212, 792, 3.05], ['piggyback', 534, 846, 3.6], ['cap', 1398, 850, 3.7], ['porter', 270, 936, 4.85], ['bundle', 1640, 940, 4.85], ['bob', 60, 960, 4.6], ['hat', 1868, 960, 4.7]];

function buildDoor() {
  const T0 = SEC.S1.t0, o = { people: [] };
  const key = (x, y) => clamp(Math.hypot(x - DOOR.x, (y - 470) * 1.1) / 1050);
  for (const [i, [kind, x, y, s]] of CROWD.entries()) {
    const K1 = CAST[kind], fl = x > DOOR.x ? -1 : 1, map = ([a, b]) => [x + a * s * fl, y + b * s];
    const polys = sil(K1.draw, K1.box, .62).map(p => p.map(map));
    const dx = DOOR.x - x, L = WC.light(Math.sign(dx) * .86, -.36, .17), dist = clamp(Math.hypot(dx, y - 600) / 900);
    const rv = { t0: T0 + 1.0, t1: T0 + 4.4, key, speed: 700, jit: .14 };
    const dim = WC.shape(polys, { light: L, R: 9 * s, amb: 0, k: .62, sp: 6.4 + s * .35, lo: .30, hi: .95, halo: 0, seed: 11 + i, reveal: rv, res: 1.6 });
    const lit = WC.shape(polys, { light: L, R: 15 * s, amb: 0, k: 1.15 - .3 * dist, sp: 6.0 + s * .5, lo: .22, hi: .9, halo: 0, seed: 31 + i, reveal: { t0: K.door + .02 + dist * .12, t1: K.door + .30 + dist * .2, key, speed: 2600, jit: .2 }, res: 1.6 });
    const inner = K1.inner.flatMap((q, j) => WC.cutAlong(q.map(map), { w: (u) => (1.5 + s * .34) * (1 - .3 * u), kind: 'v', seg: [40, 150], gap: [2, 7], seed: i * 17 + j, reveal: { t0: T0 + 2.0 + dist * 2 + (j % 5) * .1, t1: T0 + 2.9 + dist * 2 + (j % 5) * .1, speed: 700 } }));
    const out = polys.flatMap((p, j) => WC.cutAlong(p, { closed: true, w: 2.0, kind: 'k', seg: [50, 170], gap: [1, 5], seed: 5 * i + j, reveal: { t0: K.door + .05, t1: K.door + .4, speed: 2600 } }));
    // the long shadow it throws at us
    const wx = s * 13, far = 1180, k2 = (far - DOOR.y1 + 160) / (y - DOOR.y1 + 160), shx = X => DOOR.x + (X - DOOR.x) * k2;
    o.people.push({ x, y, s, polys, dim, lit, inner, out, sh: [[x - wx, y - 6], [x + wx, y - 6], [shx(x + wx * 1.25), far], [shx(x - wx * 1.25), far]] });
  }
  // architecture: courses of stone, seen only where light grazes them
  const rv = { t0: T0 + 1.6, t1: T0 + 4.6 }, R = mulberry(3), fr = (a, w, t0, t1) => WC.cutAlong(a, { w, kind: 'v', seg: [70, 210], gap: [2, 8], seed: a[0][0], reveal: { t0, t1, speed: 900 } });
  o.frame = [fr([[DOOR.x - DOOR.w - 16, DOOR.y1], [DOOR.x - DOOR.w - 16, DOOR.y0 - 14]], 4.5, T0 + .5, T0 + 1.6), fr([[DOOR.x + DOOR.w + 16, DOOR.y1], [DOOR.x + DOOR.w + 16, DOOR.y0 - 14]], 4.5, T0 + .6, T0 + 1.7), fr([[DOOR.x - DOOR.w - 44, DOOR.y0 - 16], [DOOR.x + DOOR.w + 44, DOOR.y0 - 16]], 6, T0 + 1.3, T0 + 2.1), fr([[DOOR.x - DOOR.w - 60, DOOR.y0 - 40], [DOOR.x + DOOR.w + 60, DOOR.y0 - 40]], 4, T0 + 1.6, T0 + 2.4),
    ...[-1, 1].flatMap(k => [0, 1].map(j => fr([[DOOR.x + k * (250 + j * 58), DOOR.y1 + 4], [DOOR.x + k * (250 + j * 58), 96]], 5 - j, T0 + 1.8 + j * .3, T0 + 3.2 + j * .3))), fr([[596, 92], [1324, 92]], 6, T0 + 2.6, T0 + 3.6), fr([[560, 66], [1360, 66]], 4, T0 + 2.9, T0 + 3.9), fr([[600, DOOR.y1 + 6], [1320, DOOR.y1 + 6]], 5, T0 + 1.2, T0 + 2.4)].flat();
  o.stone = []; for (let j = 0; j < 9; j++) { const y = 120 + j * 62; for (const k of [-1, 1]) for (let x = 330 + (j % 2) * 40; x < 940; x += 150 + R() * 50) o.stone.push(...WC.cutAlong([[DOOR.x + k * x, y], [DOOR.x + k * (x + 60 + R() * 70), y + (R() - .5) * 3]], { w: 3.2 - x / 460, kind: 'v', seed: x + j, reveal: { t0: rv.t0 + x / 420, t1: rv.t0 + x / 420 + .4, speed: 500 } })); }
  // the sign, cut as letters
  { const [cv, q] = WC.canvas(1920, 1080); q.fillStyle = '#fff'; q.font = '96px DoHyeon'; q.textAlign = 'center'; q.textBaseline = 'alphabetic'; q.letterSpacing = '22px'; q.fillText('국민은행', 971, 194); o.sign = cv; o.signBox = [742, 104, 1178, 210]; }
  // carved light
  o.crack = WC.cutAlong([[DOOR.x, DOOR.y0 + 2], [DOOR.x, DOOR.y1]], { w: u => 5.5 + 2 * Math.sin(u * 9), kind: 'u', seg: [900, 1000], seed: 2, reveal: { t0: T0, t1: T0 + .05, speed: 1500 } });
  o.leak = WC.rays(DOOR.x, DOOR.y1 - 4, { n: 9, r0: 10, r1: [120, 330], w: 7, seed: 8, a0: Math.PI * .40, a1: Math.PI * .60, bend: .02, reveal: { t0: T0 + 1.0, t1: T0 + 3.4, jit: .5 } });
  const rvb = (a, b) => ({ t0: K.door - .04 + a, t1: K.door + b, jit: .35 });
  o.burst = [...WC.rays(DOOR.x, 452, { n: 74, r0: 232, r1: [420, 1250], w: 17, seed: 21, a0: -Math.PI * 1.02, a1: Math.PI * .02, bend: .03, reveal: rvb(0, .38) }), ...WC.rays(DOOR.x, 452, { n: 60, r0: 250, r1: [300, 620], w: 9, seed: 5, a0: -Math.PI * 1.02, a1: Math.PI * .02, bend: .03, reveal: rvb(.05, .5) })];
  o.floor = [...WC.rays(DOOR.x, DOOR.y1 - 175, { n: 96, r0: 178, r1: [560, 1500], w: 24, seed: 33, a0: Math.PI * .045, a1: Math.PI * .955, bend: .015, jit: .5, reveal: rvb(0, .34) }), ...WC.rays(DOOR.x, DOOR.y1 - 175, { n: 60, r0: 178, r1: [320, 760], w: 14, seed: 12, a0: Math.PI * .08, a1: Math.PI * .92, bend: .015, reveal: rvb(.04, .42) })];
  // someone inside, holding the door
  o.clerk = sil(g => { MAN(g); }, [-22, -104, 22, 4], .62).map(p => p.map(([a, b]) => [DOOR.x + 6 + a * 2.55, DOOR.y1 - 6 + b * 2.55]));
  return o;
}
function buildMother() {
  const cv = document.createElement('canvas'); cv.width = FW; cv.height = FH; paintCloth(cv.getContext('2d'), 'mother');
  const k = 2, off = [-34, -122], map = ([x, y]) => [x * k + off[0], y * k + off[1]], T1 = K.plate2, [gx, gy] = map(GLOW);
  const key = (x, y) => clamp(Math.hypot(x - gx, y - gy) / 900);
  const F = WC.woodcutFilter(cv, { rect: [off[0], off[1], 1920, 1080], sp: 6.6, wmax: 6.6, res: 2.5, black: .07, white: .80, gamma: .95, pre: .6, tensor: 5, a0: .5, seg: [40, 130], seed: 4, chip: .12, reveal: { t0: T1 - .5, t1: T1 + 1.15, mode: key, speed: 1500, jit: .07 } });
  const { ops, S } = figure('mother');
  // every line is one cut: thin entry, full belly, long exit
  const list = ops.map((o, i) => {
    if (o.k === 'fill') return { fill: o.p.map(map), v: o.v === 'cloth' ? 0 : o.v, n: o.n };
    const P = o.p.map(map), c = P[P.length >> 1], t = T1 - .3 + key(...c) * 1.5, w = o.w * k * (o.closed ? 1 : 1.12);
    const s = o.closed ? WC.cutAlong(P, { closed: true, w, kind: 'v', seg: [160, 420], gap: [0, 0], seed: i, chip: .12 })
      : [WC.mkStroke(WC.resample(P, 5), WC.resample(P, 5).map((_, j, A) => { const u = j / (A.length - 1); return w * (.42 + .58 * Math.sin(Math.PI * Math.pow(clamp(.10 + u * .84), .8))); }), { kind: 'k', seed: i * 3.1, chip: .14, t0: o.v ? t : -1e9, dur: .22 })];
    return { s, v: o.v, n: o.n };
  });
  const body = sil(g => { for (const o of ops) if (o.k === 'fill') pg(g, ...o.p.map(map)); }, [off[0], off[1], off[0] + 1920, off[1] + 1160], 3);
  const edge = body.flatMap((p, i) => WC.cutAlong(p, { closed: true, w: 3.4, kind: 'k', seg: [60, 220], gap: [2, 9], seed: 40 + i, reveal: { t0: T1 - .2, t1: T1 + .7, speed: 1700 } }));
  const halo = WC.rays(gx, gy, { n: 124, r0: 236, r1: [430, 1380], w: 11, seed: 9, jit: .5, bend: .02, reveal: { t0: T1 + .1, t1: T1 + 1.7, jit: .6 } }).filter(q => { const a = Math.atan2(q.p[1] - gy, q.p[0] - gx); return a < -1.17 || a > -.93; });
  return { F, list, body, edge, halo, cx: gx, cy: gy, gold: [S.wrap, S.hood].map(p => p.map(map)), face: S.baby.map(map), skin: [S.palm, S.palm2, S.f0, S.f1, S.f2, S.f3, S.cuff].map(p => p.map(map)) };
}
export async function init() { [M, m] = WC.canvas(); [C, c] = WC.canvas(); P = WC.makePrinter(); D = buildDoor(); H = buildMother(); }

function begin(cam) {
  m.setTransform(1, 0, 0, 1, 0, 0); c.setTransform(1, 0, 0, 1, 0, 0); m.fillStyle = '#fff'; m.fillRect(0, 0, 1920, 1080); c.clearRect(0, 0, 1920, 1080);
  for (const q of [m, c]) { q.save(); q.beginPath(); q.rect(IMG.x, IMG.y, IMG.w, IMG.h); q.clip(); q.setTransform(cam.z, 0, 0, cam.z, IMG.x + IMG.w / 2 - cam.x * cam.z, IMG.y + IMG.h / 2 - cam.y * cam.z); }
  m.fillStyle = '#000'; m.fillRect(-3000, -3000, 9000, 9000);
}
const end = () => { m.restore(); c.restore(); };
const poly = (q, p, col) => { q.fillStyle = col; q.beginPath(); p.forEach((a, i) => i ? q.lineTo(...a) : q.moveTo(...a)); q.closePath(); q.fill(); };

function plateDoor(t) {
  const T0 = SEC.S1.t0, u = eio(seg(t, T0, K.door - .2)), z = lerp(3.1, 1.02, Math.pow(u, .8)) + .05 * ss(seg(t, K.door, K.plate2)), hit = t > K.door ? Math.exp(-(t - K.door) * 9) * Math.sin((t - K.door) * 60) * 5 : 0;
  begin({ x: lerp(960, 960, u), y: lerp(455, 462, u) + hit, z });
  const op = t < K.door - .45 ? 0 : .10 * ss(seg(t, K.door - .45, K.door - .02)) + .90 * eo(seg(t, K.door - .02, K.door + .42)), w2 = Math.floor(t * 12) / 12;
  if (t > K.door - .1) { WC.drawStrokes(m, D.burst, { t }); WC.drawStrokes(m, D.floor, { t }); }
  WC.drawStrokes(m, D.stone, { t }); WC.drawStrokes(m, D.frame, { t }); WC.drawStrokes(m, D.leak, { t });
  // sign: keep it black behind, cut the letters one after another
  { const [x0, y0, x1, y1] = D.signBox; m.fillStyle = '#000'; if (t > K.door - .1) m.fillRect(x0 - 22, y0 - 12, x1 - x0 + 44, y1 - y0 + 22); const n = 4 * seg(t, T0 + 2.5, T0 + 4.1); m.save(); m.beginPath(); m.rect(x0 - 20, y0 - 20, (x1 - x0 + 40) * n / 4, 200); m.clip(); m.drawImage(D.sign, 0, 0); m.restore(); }
  // the opening: two leaves swing in, light between them
  if (op > 0) {
    const w = DOOR.w * op; m.fillStyle = '#fff'; m.fillRect(DOOR.x - w, DOOR.y0, 2 * w, DOOR.y1 - DOOR.y0); c.fillStyle = 'rgba(0,0,0,.95)'; c.fillRect(DOOR.x - w, DOOR.y0, 2 * w, DOOR.y1 - DOOR.y0);
    for (const k of [-1, 1]) { const x = DOOR.x + k * w, d = 34 * op; poly(m, [[x, DOOR.y0], [x + k * 3, DOOR.y0], [x + k * 3, DOOR.y1], [x, DOOR.y1]], '#000'); poly(m, [[x, DOOR.y0 + d * .7], [x - k * d, DOOR.y0 + d], [x - k * d, DOOR.y1 - d * .5], [x, DOOR.y1]], '#000'); }
    const a = seg(t, K.door + .1, K.door + .3); if (a > 0) { D.clerk.forEach(p => poly(m, p, `rgba(0,0,0,${a > .5 ? 1 : 0})`)); }
    // gold also lies on the ground right in front of the door
    if (t > K.door) { const g2 = c.createRadialGradient(DOOR.x, DOOR.y1, 30, DOOR.x, DOOR.y1, 560 * eo(seg(t, K.door, K.door + .6))); g2.addColorStop(0, 'rgba(0,0,0,.9)'); g2.addColorStop(.55, 'rgba(0,0,0,.55)'); g2.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g2; c.fillRect(0, DOOR.y1 - 2, 1920, 520); c.beginPath(); c.rect(DOOR.x - 420, 100, 840, 560); const g3 = c.createRadialGradient(DOOR.x, 452, 150, DOOR.x, 452, 430); g3.addColorStop(0, 'rgba(0,0,0,.75)'); g3.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g3; c.fill(); }
  } else WC.drawStrokes(m, D.crack, { t }), c.fillStyle = 'rgba(0,0,0,.9)', c.fillRect(DOOR.x - 12, DOOR.y0, 24, DOOR.y1 - DOOR.y0);
  // shadows first, then the crowd, back to front, on twos; they lean towards the light once it is there
  if (t > K.door - .05) for (const p of D.people) poly(m, p.sh, '#000');
  for (const [i, p] of D.people.entries()) {
    const go = ss(seg(w2, K.door + .5 + (i % 4) * .12, K.door + 2.6)), st = Math.sin(w2 * 7.5 + i * 1.7), dx = (DOOR.x - p.x) * .035 * go, dy = -10 * go - Math.max(0, st) * 5 * go + (t < K.door ? Math.sin(w2 * 1.8 + i * 2.1) * 1.4 : 0);
    m.save(); m.translate(dx, dy); c.save(); c.translate(dx, dy); c.globalCompositeOperation = 'destination-out'; for (const q of p.polys) poly(c, q, '#000'); c.restore();
    for (const q of p.polys) poly(m, q, '#000');
    WC.drawStrokes(m, p.dim.strokes, { t }); WC.drawStrokes(m, p.inner, { t }); if (t > K.door - .1) { WC.drawStrokes(m, p.lit.strokes, { t }); WC.drawStrokes(m, p.out, { t }); }
    m.restore();
  }
  end();
}
function plateMother(t) {
  const T1 = K.plate2, u = ss(seg(t, T1, SEC.S1.t1)); begin({ x: lerp(960, 920, u), y: lerp(456, 446, u), z: 1 + .08 * u });
  WC.drawStrokes(m, H.halo, { t });
  // the figure stands in its own dark: a band of uncut wood, then the knife line, then the cloth
  m.strokeStyle = '#000'; m.lineWidth = 54; m.lineJoin = 'round'; for (const p of H.body) { m.beginPath(); WC.pathOf(m, p); m.stroke(); poly(m, p, '#000'); }
  let cloth = false;
  for (const o of H.list) {
    if (o.fill) { poly(m, o.fill, o.v ? '#fff' : '#000'); if (o.n === 'armL' && !cloth) { cloth = true; } if (o.n === 'torso' || o.n === 'armR' || o.n === 'armL') { m.save(); m.beginPath(); WC.pathOf(m, o.fill); m.clip(); WC.drawStrokes(m, H.F.strokes, { t }); m.restore(); } }
    else WC.drawStrokes(m, o.s, { t, color: o.v ? '#fff' : '#000' });
  }
  WC.drawStrokes(m, H.edge, { t });
  // the colour is a separate pull: it lands on the child on the beat
  const a = seg(t, K.gold, K.gold + .10);
  if (a > 0) {
    const r = 200 + 620 * eo(seg(t, K.gold, K.gold + 1.4)), q = c.createRadialGradient(H.cx, H.cy, 120, H.cx, H.cy, r); q.addColorStop(0, `rgba(0,0,0,${.62 * a})`); q.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = q; c.fillRect(-100, -200, 2200, 1500);
    for (const p of H.gold) poly(c, p, `rgba(0,0,0,${.95 * a})`);
    c.globalCompositeOperation = 'destination-out'; poly(c, H.face, 'rgba(0,0,0,.72)'); for (const p of H.skin) poly(c, p, 'rgba(0,0,0,.8)'); c.globalCompositeOperation = 'source-over';
  }
  end();
}
export function draw(g, t) {
  const second = t >= K.plate2 - 1e-6; second ? plateMother(t) : plateDoor(t);
  // a hard cut is a new impression: two frames of misregistration; the colour pull knocks the sheet once more
  const cut = second ? K.plate2 : SEC.S1.t0, n = Math.round((t - cut) * 24), g2 = Math.round((t - K.gold) * 24), dx = second && n < 2 ? (n ? -4 : 9) : 0, dy = second && n < 2 ? (n ? 2 : -6) : 0;
  const reg = second ? (g2 >= 0 && g2 < 3 ? [14 - g2 * 5, 8 - g2 * 3] : [4, 3]) : [3, 2];
  const o = P.render(M, C, { seed: second ? 7 : 4, inkSeed: (second ? 7 : 4) + Math.floor(t * 6) * .013, plate: GOLD, ink: '#121216', paper: '#EFE8D8', reg, edge: .9 });
  g.fillStyle = '#EFE8D8'; g.fillRect(0, 0, 1920, 1080); g.drawImage(o, dx, dy);
}
