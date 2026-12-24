// The figure that appears twice: someone looking down at a newborn in their arms.
// 1963: a mother, carved in wood. 2026: that newborn, sixty-three, drawn in lights. Same pose, same frame.
// figure(who) is an ordered display list in a 960 × 540 space: fills (v: 1 white, 0 black, 'cloth') and cuts
// (v: 1 a white cut, 0 ink left standing). The woodcut and the firefly sampler both read it.
export const FW = 960, FH = 540, GLOW = [392, 334];
export function spl(cp, closed = false, step = 3) {   // Catmull-Rom through control points
  const P = closed ? [cp[cp.length - 1], ...cp, cp[0], cp[1]] : [cp[0], ...cp, cp[cp.length - 1]], out = [];
  for (let i = 1; i < P.length - 2; i++) {
    const [a, b, c, d] = [P[i - 1], P[i], P[i + 1], P[i + 2]], n = Math.max(2, Math.ceil(Math.hypot(c[0] - b[0], c[1] - b[1]) / step));
    for (let j = 0; j < n; j++) { const t = j / n, t2 = t * t, t3 = t2 * t; out.push([0, 1].map(k => .5 * (2 * b[k] + (-a[k] + c[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t2 + (-a[k] + 3 * b[k] - 3 * c[k] + d[k]) * t3))); }
  }
  out.push(closed ? [...out[0]] : cp[cp.length - 1]); return out;
}
const frame = (x, y, a, s = 1) => { const c = Math.cos(a) * s, n = Math.sin(a) * s; return p => [x + p[0] * c - p[1] * n, y + p[0] * n + p[1] * c]; };
const H = frame(498, 176, -.44, 1.04), B = frame(382, 316, -.62, 1.06), mix = (a, b, u) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u];
const capsule = (a, b, ra, rb) => { const t = Math.atan2(b[1] - a[1], b[0] - a[0]), o = []; for (let i = 0; i <= 10; i++) { const q = t + Math.PI / 2 + i / 10 * Math.PI; o.push([a[0] + Math.cos(q) * ra, a[1] + Math.sin(q) * ra]); } for (let i = 0; i <= 10; i++) { const q = t - Math.PI / 2 + i / 10 * Math.PI; o.push([b[0] + Math.cos(q) * rb, b[1] + Math.sin(q) * rb]); } o.push(o[0]); return o; };

export function figure(who = 'mother') {
  const old = who !== 'mother', ops = [], S = {};
  const fill = (n, p, v) => { S[n] = p; ops.push({ k: 'fill', n, p, v }); };
  const cut = (n, p, w, v, o = {}) => ops.push({ k: 'cut', n, p, w, v, ...o });
  const h = P => spl(P.map(H)), hc = P => spl(P.map(H), true), b = P => spl(P.map(B)), bc = P => spl(P.map(B), true);

  // ---- back hair ----
  if (!old) {
    fill('bun', hc([[48, 16], [70, 10], [92, 20], [98, 40], [86, 58], [62, 60], [44, 46]]), 0);
    for (let i = 0; i < 6; i++) { const u = i / 5; cut('bunS', h([mix([48, 22], [54, 54], u), mix([68, 14], [70, 58], u), mix([90, 24], [88, 52], u)]), 3.2 - 2.2 * Math.abs(u - .35), 1); }
  }
  // ---- body: cloth, engraved by the woodcut filter ----
  fill('torso', spl(old
    ? [[482, 276], [436, 290], [396, 320], [378, 384], [372, 575], [764, 575], [756, 430], [734, 346], [690, 296], [640, 270], [604, 256], [588, 296], [536, 330], [498, 306]]
    : [[482, 274], [444, 290], [404, 320], [386, 384], [380, 575], [748, 575], [738, 430], [714, 346], [672, 298], [630, 272], [600, 254], [586, 292], [536, 330], [496, 304]], true), 'cloth');
  // ---- neck, in the head's own shadow ----
  fill('neck', spl([[486, 246], [530, 214], [560, 190], [578, 216], [596, 246], [600, 276], [566, 318], [520, 316], [492, 282]], true), 0);
  for (let i = 0; i < 6; i++) { const u = i / 5; cut('neckS', spl([mix([560, 200], [516, 262], u), mix([576, 236], [512, 284], u), mix([580, 276], [516, 312], u)]), 5 - 2.6 * u, 1); }
  // ---- collar ----
  if (old) {
    fill('collar', spl([[596, 246], [606, 280], [578, 324], [548, 342], [534, 330], [566, 306], [584, 276], [584, 252]], true), 1); cut('collarK', S.collar, 4, 0, { closed: true });
    fill('collar2', spl([[484, 278], [500, 306], [532, 332], [518, 344], [486, 318], [472, 290]], true), 1); cut('collarK', S.collar2, 4, 0, { closed: true });
  } else {
    fill('collar', spl([[592, 242], [606, 252], [598, 290], [560, 330], [506, 372], [492, 366], [544, 318], [580, 282]], true), 1); cut('collarK', spl([[606, 256], [596, 292], [560, 332], [506, 374]]), 5, 0);
    fill('collar2', spl([[480, 272], [492, 268], [508, 300], [520, 334], [508, 346], [494, 314]], true), 1); cut('collarK', S.collar2, 4, 0, { closed: true });
  }
  // ---- face: carved white, features left black ----
  fill('face', hc(old
    ? [[-28, -68], [-46, -54], [-55, -36], [-58, -21], [-53, -10], [-59, 2], [-69, 13], [-77, 23], [-70, 30], [-59, 32], [-61, 39], [-64, 43], [-57, 47], [-61, 53], [-56, 59], [-60, 69], [-53, 80], [-35, 83], [-10, 72], [12, 53], [22, 30], [24, 6], [12, -14], [-2, -34], [-14, -52]]
    : [[-28, -68], [-44, -55], [-53, -37], [-56, -21], [-51, -9], [-56, 2], [-64, 12], [-71, 21], [-65, 27], [-56, 29], [-58, 35], [-63, 40], [-55, 44], [-60, 50], [-53, 55], [-56, 63], [-50, 73], [-34, 76], [-11, 66], [9, 49], [19, 28], [22, 6], [11, -14], [-3, -34], [-16, -52]]), 1);
  // the side turned away from the child stays in the wood: cuts of ink that wrap the jaw
  for (let i = 0; i < (old ? 7 : 5); i++) { const u = i / (old ? 6 : 4), k = old ? 5.4 : 4.4; cut('jawK', h([[18 - i * k, 22 + i * 2.4], [9 - i * k, 41 + i * .8], [-9 - i * k * .8, (old ? 62 : 57) - i * 1.2]]), (old ? 4.6 : 3.6) - 2.6 * u, 0); }
  if (old) for (let i = 0; i < 2; i++) cut('templeK', h([[8 - i * 6, -12 - i * 8], [2 - i * 6, -4 - i * 8], [-4 - i * 6, 0 - i * 8]]), 2.6, 0);
  for (let i = 0; i < 3; i++) cut('cheekK', h([[-33 + i * 5.4, 18 + i], [-36 + i * 5.4, 25 + i]]), 2, 0);
  cut('brow', h(old ? [[-56, -17], [-47, -25], [-34, -25], [-23, -18]] : [[-53, -18], [-45, -24], [-34, -24], [-23, -18]]), old ? 7 : 4.4, 0);
  cut('eye', h([[-50, -3], [-44, 2], [-35, 4], [-25, 0]]), 5.4, 0);
  for (const [x, y, u] of [[-47, 1, 1], [-42, 3.4, 1], [-37, 4.6, .8]]) cut('lash', h([[x, y], [x - 4 * u, y + 6 * u]]), 2.6, 0);
  cut('nostril', h([[-60, 21], [-54, 19], [-51, 24], [-55, 28]]), 3.6, 0);
  cut('mouth', h([[-61, 44], [-53, 44.5], [-44, 42], [-40, 37]]), 4.4, 0);
  if (old) { cut('fold', h([[-52, 20], [-42, 30], [-38, 42]]), 3, 0); for (const [a, c] of [[[-22, 2], [-10, -4]], [[-22, 6], [-9, 5]], [[-22, 10], [-11, 13]]]) cut('crow', h([a, c]), 2.4, 0); for (let i = 0; i < 2; i++) cut('fore', h([[-50 + i * 3, -36 - i * 9], [-34 + i * 3, -40 - i * 8], [-20 + i * 3, -34 - i * 8]]), 2.6, 0); }
  cut('faceK', S.face, 3, 0, { closed: true });
  // ---- hair ----
  if (old) {
    fill('hair', hc([[-27, -68], [-20, -82], [6, -91], [34, -86], [57, -66], [68, -36], [66, -4], [54, 20], [40, 34], [30, 26], [33, 4], [27, -12], [13, -17], [-1, -35], [-13, -53]]), 0);
    for (let i = 0; i < 17; i++) { const u = i / 16; cut('hairS', h([mix([-26, -69], [16, -14], u), mix([0, -84], [28, -12], u), mix([36, -78], [40, 2], u), mix([62, -40], [38, 28], u)]), 5.2 - 1.8 * u, 1); }
  } else {
    fill('hair', hc([[-27, -68], [-20, -82], [6, -91], [34, -86], [57, -67], [69, -38], [68, -8], [60, 16], [44, 38], [28, 38], [24, 22], [30, 4], [24, -12], [12, -16], [-2, -35], [-14, -53]]), 0);
    for (let i = 0; i < 13; i++) { const u = i / 12; cut('hairS', h([mix([-26, -69], [14, -15], u), mix([4, -86], [30, -8], u), mix([46, -66], [42, 6], u), mix([62, -14], [48, 22], u), mix([58, 18], [46, 32], u)]), 4.6 - 1.6 * u, 1); }
  }
  // ---- ear ----
  fill('ear', hc([[17, -4], [26, -10], [34, -3], [33, 10], [25, 22], [17, 14]]), 1); cut('earK', S.ear, 3, 0, { closed: true }); cut('earK', h([[22, 0], [28, 1], [26, 11]]), 2.6, 0);
  if (old) { cut('glass', hc([[-57, -8], [-44, -11], [-26, -8], [-22, 5], [-31, 15], [-46, 15], [-56, 6]]), 3.6, 0, { closed: true }); cut('glass', h([[-22, -2], [0, -7], [24, -5]]), 3.6, 0); }
  else { cut('pin', [H([30, 66]), H([112, 2])], 9, 1); cut('pinK', [H([112, 2]), H([119, -4])], 15, 1); }
  // ---- arms ----
  fill('armR', spl(old ? [[690, 300], [738, 348], [764, 430], [746, 486], [676, 494], [606, 456], [584, 430], [596, 396], [648, 400], [682, 376]] : [[672, 302], [720, 348], [746, 428], [730, 488], [662, 494], [602, 456], [582, 430], [594, 394], [640, 398], [668, 374]], true), 'cloth');
  fill('armL', spl(old ? [[424, 304], [372, 332], [314, 402], [292, 456], [316, 510], [420, 520], [530, 502], [540, 456], [430, 436], [406, 384]] : [[432, 306], [382, 332], [322, 400], [294, 456], [312, 516], [420, 524], [532, 506], [540, 456], [432, 436], [412, 384]], true), 'cloth');
  // ---- the child ----
  fill('wrap', spl([[348, 354], [380, 386], [440, 412], [520, 438], [596, 452], [642, 442], [658, 416], [644, 388], [596, 366], [526, 344], [462, 318], [420, 296]], true), 1);
  for (const [a, c, d, w] of [[[452, 318], [448, 362], [424, 402], 6], [[500, 336], [504, 376], [482, 424], 6.5], [[552, 354], [562, 394], [546, 440], 6], [[606, 372], [622, 402], [612, 444], 5.5], [[430, 306], [500, 366], [600, 404], 5.5]]) cut('foldK', spl([a, c, d]), w, 0);
  for (let i = 0; i < 17; i++) { const x = 392 + i * 14.5, y = 388 + i * 3.55; cut('shadeK', spl([[x - 1, y - 6], [x + 6, y + 5], [x + 15, y + 12]]), 3.8, 0); }
  cut('wrapK', S.wrap, 5, 0, { closed: true });
  fill('hood', bc([[-4, -47], [22, -43], [41, -22], [45, 6], [34, 32], [12, 46], [-16, 44], [-37, 26], [-45, -2], [-34, -32]]), 1); cut('hoodK', S.hood, 5, 0, { closed: true });
  for (const [a, c, d] of [[[-34, -26], [-41, -4], [-35, 20]], [[36, -24], [40, 0], [34, 24]], [[-26, 32], [-4, 41], [18, 38]]]) cut('hoodF', b([a, c, d]), 3, 0);
  fill('baby', bc([[0, -33], [18, -28], [29, -12], [30, 7], [21, 23], [4, 31], [-13, 28], [-27, 13], [-30, -7], [-20, -26]]), 1); cut('babyK', S.baby, 4.4, 0, { closed: true });
  for (const [a, c, d] of [[[-7, -30], [-3, -22], [3, -20]], [[1, -31], [4, -24], [9, -23]], [[-13, -27], [-10, -20], [-5, -17]]]) cut('babyH', b([a, c, d]), 2.8, 0);
  cut('bEye', b([[-20, -1], [-13.5, 4], [-6, 1.5]]), 4.2, 0); cut('bEye', b([[6, 1.5], [13.5, 4], [20, -1]]), 4.2, 0);
  cut('bNose', b([[-2.4, 9.4], [1, 11.4], [4, 9]]), 2.8, 0); cut('bMouth', b([[-6, 17], [0, 20.4], [7, 16.4]]), 3.6, 0);
  // ---- the hand that holds ----
  const F = [[[604, 398], [536, 380], 10, 7.5], [[604, 408], [522, 393], 10, 7.6], [[602, 419], [520, 408], 10, 7.6], [[600, 430], [532, 424], 9, 7]];
  fill('palm', spl([[588, 388], [622, 386], [640, 404], [636, 434], [606, 442], [586, 438], [578, 412]], true), 1); cut('palmK', S.palm, 4, 0, { closed: true });
  F.forEach(([a, c, ra, rb], i) => { fill('f' + i, capsule(a, c, ra, rb), 1); cut('fK', S['f' + i], 3.6, 0, { closed: true }); cut('nail', spl([[c[0] - 3, c[1] - 4], [c[0] - 6, c[1]], [c[0] - 3, c[1] + 4]]), 2, 0); });
  fill('palm2', spl([[596, 392], [620, 390], [636, 406], [632, 432], [606, 438], [594, 434]], true), 1);
  fill('cuff', spl([[626, 380], [644, 384], [654, 410], [646, 442], [630, 446], [636, 414]], true), 1); cut('cuffK', S.cuff, 4, 0, { closed: true });
  return { ops, S };
}
export const path = (g, P) => { g.beginPath(); P.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); };

// grey maquette of the cloth only, lit by the child: what the engraver's filter reads
export function paintCloth(g, who) {
  const { S } = figure(who), old = who !== 'mother', [lx, ly] = GLOW;
  const lit = (r, a, b, c = 0) => { const q = g.createRadialGradient(lx, ly, 10, lx, ly, r), v = x => { const k = Math.round(255 * x); return `rgb(${k},${k},${k})`; }; q.addColorStop(0, v(a)); q.addColorStop(.45, v(b)); q.addColorStop(1, v(c)); return q; };
  const fill = (P, st) => { path(g, P); g.closePath(); g.fillStyle = st; g.fill(); };
  const rim = (P, w, r, a) => { g.save(); path(g, P); g.closePath(); g.clip(); path(g, P); g.closePath(); g.strokeStyle = lit(r, a, a * .8, 0); g.lineWidth = w; g.stroke(); g.restore(); };
  const dark = L => L.forEach(c => { path(g, spl(c)); g.strokeStyle = '#000'; g.lineWidth = 7; g.lineCap = 'round'; g.stroke(); });
  g.fillStyle = '#000'; g.fillRect(0, 0, FW, FH);
  fill(S.torso, lit(380, .62, .34, .03)); rim(S.torso, 12, 440, .75); dark([[[640, 296], [662, 350], [660, 392]], [[604, 320], [612, 344], [610, 362]]]);
  fill(S.armR, lit(420, .9, .52, .05)); rim(S.armR, 12, 440, .8); dark([[[704, 356], [716, 404], [706, 456]], [[690, 396], [676, 436], [652, 462]]]);
  fill(S.armL, lit(280, .95, .5, .04)); rim(S.armL, 12, 340, .95); dark([[[372, 372], [346, 414], [336, 462]], [[404, 394], [386, 430], [392, 462]], [[452, 440], [446, 470], [460, 500]]]);
  void old;
}
// flat black-and-white proof (also used for thumbnails and as the firefly map)
export function proof(g, who, { bg = '#000', cloth = '#1c1c1c' } = {}) {
  const { ops } = figure(who); if (bg) { g.fillStyle = bg; g.fillRect(0, 0, FW, FH); } g.lineCap = g.lineJoin = 'round';
  for (const o of ops) { path(g, o.p); if (o.k === 'fill') { g.closePath(); g.fillStyle = o.v === 'cloth' ? cloth : o.v ? '#fff' : '#000'; g.fill(); if (o.v === 'cloth') { g.strokeStyle = '#999'; g.lineWidth = 2; g.stroke(); } } else { if (o.closed) g.closePath(); g.strokeStyle = o.v ? '#fff' : '#000'; g.lineWidth = o.w; g.stroke(); } }
}
