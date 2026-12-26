// 도트 하나에 생물 하나. 화면 전체가 한 장의 지도다: 칸 (x, y) = 편둘기 스프라이트의 도트 (x, y) = 생물 한 마리.
const W = 1920, H = 1080, FPS = 24, DUR = 26;
const ctx = document.getElementById('c').getContext('2d');
const J = await (await fetch('js/world.json')).json(), N = J.n;
const atlas = new Image(); atlas.src = 'js/atlas.png'; await atlas.decode();
await Promise.all([document.fonts.load('800 80px Pre', '도트001'), document.fonts.load('600 30px Pre', '도트001')]);

const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (t, a, b) => clamp((t - a) / (b - a)), lerp = (a, b, t) => a + (b - a) * t;
const bez = (x1, y1, x2, y2) => x => { if (x <= 0) return 0; if (x >= 1) return 1; let a = 0, b = 1, u = x; for (let i = 0; i < 30; i++) { const m = 3 * u * (1 - u) ** 2 * x1 + 3 * u * u * (1 - u) * x2 + u ** 3; m < x ? a = u : b = u; u = (a + b) / 2; } return 3 * u * (1 - u) ** 2 * y1 + 3 * u * u * (1 - u) * y2 + u ** 3; };
const snap = bez(.7, 0, .2, 1), glide = bez(.5, 0, .22, 1), land = (t, at, d) => snap(seg(t, at - d, at));   // 정각에 도착하는 이동
const hash = (x, y) => { let h = Math.imul(x * 374761 + y * 668265 + 9973, 1274126177); h ^= h >>> 13; h = Math.imul(h, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };

// —— 생물 배치 ——
const X0 = 36, Y0 = 42, NAMES = J.names, WHAT = ['편지 봉투 비둘기', '식빵 고양이', '단추 거북이', '털실 고슴도치', '돌솥 두꺼비', '연필 악어', '수박 벌레', '욕조 고래', '우동 문어', '우산 박쥐', '주먹밥 곰', '주전자 코끼리'];
const starOf = (x, y) => x >= X0 && x < X0 + 4 && y >= Y0 && y < Y0 + 3 ? (y - Y0) * 4 + x - X0 : -1;
const kindOf = (x, y) => { const s = starOf(x, y); return s >= 0 ? s : (Math.floor(hash(x, y) * 4) * 3 + ((x + 2 * y) % 3 + 3) % 3); };   // 옆 칸과는 늘 다른 생물
const inMap = (x, y) => x >= 0 && y >= 0 && x < N && y < N, colA = (x, y) => inMap(x, y) ? J.a[y * N + x] : 0, colB = (x, y) => inMap(x, y) ? J.b[y * N + x] : 0;

// —— 큐 (120 BPM) ——
const ARR = [4, 6, 7, 8, 9, 9.5, 10, 10.5, 11, 11.25, 11.5, 11.75], PAN = [0, .42, .42, .42, .42, .25, .25, .25, .25, 4 / 24, 4 / 24, 4 / 24];
const WIDE = 13, FLIP = 14.5, STOP = 15.5, ZOOM = 16, FAR = 20, BLINK = [21, 24], CAP = 21.5, S0 = 20, S1 = 5, S2 = 24 / N;
const EV = [], ev = (t, type, o = {}) => EV.push({ t: +t.toFixed(4), type, ...o });

// —— 카메라: 칸 좌표의 중심과 도트 하나의 픽셀 크기 ——
const at = i => [X0 + i % 4 + .5, Y0 + (i >> 2) + .5], MID = [X0 + 2, Y0 + 1.5], END = [N / 2, 37.5];
function between(a, sa, b, sb, u) {            // 배율은 등비로, 중심은 한 점을 붙잡고 따라간다
  const s = sa * (sb / sa) ** u, k = (1 / s - 1 / sb) / (1 / sa - 1 / sb); return { x: b[0] + (a[0] - b[0]) * k, y: b[1] + (a[1] - b[1]) * k, s };
}
function cam(t) {
  if (t >= ZOOM) return between(MID, S1, END, S2, glide(seg(t, ZOOM, FAR)));
  if (t >= WIDE - .75) return between(at(11), S0, MID, S1, land(t, WIDE, .75));
  let [x, y] = at(0); for (let i = 1; i < 12; i++) { const u = land(t, ARR[i], PAN[i]), [a, b] = at(i); x = lerp(x, a, u); y = lerp(y, b, u); }
  return { x, y, s: S0 };
}

// —— 연기: 도트 단위로만, 12 fps로 끊어 움직인다 ——
const HOP = [0, -3, -6, -7, -6, -3, 0], q = t => Math.floor(t * 12 + 1e-6);
const hop = (t, t0, k = 1) => { const f = q(t) - q(t0); return f >= 0 && f < 7 ? [Math.round(HOP[f] * k), 0] : f === 7 ? [0, 3] : f === 8 ? [0, 1] : [0, 0]; };
const HK = [.6, .75, .75, .3, .45, .75, .75, .45, .3, .45, .75, .3];      // 키가 큰 생물은 낮게 뛴다
const HOPS = [[4, 4.5, 5.25], ...ARR.slice(1).map(a => [a])];
function act(x, y, star, t) {                  // → [위로 몇 도트, 눌림 몇 도트, 눈 감음]
  const h = hash(x + 71, y + 13), b = (t + h * 9) % 3.2 < .13;
  if (star >= 0 && t < WIDE) { for (const a of HOPS[star]) { const r = hop(t, a, HK[star]); if (r[0] || r[1]) return [...r, false]; } return [0, 0, star ? b : t < 4 || (t > 5.75 && t < 5.92)]; }
  if (t < WIDE) return [0, 0, b];
  if (t < ZOOM) { const T = Math.min(t, STOP), k = ((x - X0) + (y - Y0) + 20) % 6 * .125; for (const a of [13, 14]) { const r = hop(T, a + k); if ((r[0] || r[1]) && t < STOP) return [...r, false]; } return [0, 0, t < STOP && b]; }
  const d = Math.hypot(x - X0, y - Y0), T = t - ZOOM - d * .05; if (T < 0) return [0, 0, false];
  const f = q(T) % 12; return f < 7 ? [HOP[f], 0, false] : [0, f === 7 ? 3 : 0, b];
}
const CENTER_EYE = [34, 28];
function face(x, y, t) {                       // 칸의 색과 넘김판 상태: [색 번호, 세로로 열린 정도, 원래 색인가]
  const s = starOf(x, y), fl = t0 => { const u = seg(t, t0, t0 + 4 / 24); return u <= 0 ? 0 : u >= 1 ? 2 : u; };
  if (s >= 0 && t < ZOOM) { const u = fl(FLIP + s / 12); return u === 0 ? [colA(x, y), 1, true] : u === 2 ? [colA(x, y), 1, false] : [colA(x, y), Math.abs(1 - 2 * u), u < .5]; }
  const a = colA(x, y), b = colB(x, y);
  if (a !== b && t >= BLINK[0]) for (const B of BLINK) { const d = Math.abs(y - CENTER_EYE[1] - .5) * .035 + (Math.abs(x + .5 - 34) - 5) * .012, u = fl(B + d), v = fl(B + .42 + d); if (u > 0 && v < 2) { if (u < 2) return [u < .5 ? a : b, Math.abs(1 - 2 * u), false]; return v ? [v < .5 ? b : a, Math.abs(1 - 2 * v), false] : [b, 1, false]; } }
  return [a, 1, false];
}

// —— 그림판: 도트가 뭉개지지 않게 2의 거듭제곱 크기를 미리 만들어 두고, 늘 더 큰 쪽에서 줄인다 ——
const LV = {}; { const mk = k => { const c = new OffscreenCanvas(atlas.width * k, atlas.height * k), g = c.getContext('2d'); g.imageSmoothingEnabled = k < 1; g.imageSmoothingQuality = 'high'; g.drawImage(k < 1 ? LV[k * 2] : atlas, 0, 0, c.width, c.height); LV[k] = c; }; [1, 2, 4, 8, .5].forEach(mk); }
const lvl = s => s >= 8 || s === Math.round(s) ? 1 : s > 4 ? 8 : s > 2 ? 4 : s > 1 ? 2 : s > .5 ? 1 : .5;
function sprite(kind, row, px, py, s, [dy, sq], open = 1, cy = 0) {
  const k = lvl(s), h = N * s, foot = 56 * s;       // 발은 칸의 56째 줄 근처. 눌릴 때 발은 제자리
  ctx.imageSmoothingEnabled = k !== 1 || s < 1; ctx.imageSmoothingQuality = 'medium';
  const y = py + dy * s + sq * s * (foot / h), hh = h - sq * s;
  ctx.drawImage(LV[k], kind * N * k, row * N * k, N * k, N * k, px, cy ? cy + (y - cy) * open : y, h, hh * open);
}

// —— 첫 장면: 도트가 놓이는 순서 ——
const im = (() => { const c = new OffscreenCanvas(N, N), g = c.getContext('2d'); g.drawImage(atlas, 0, N, N, N, 0, 0, N, N); return g.getImageData(0, 0, N, N).data; })();
const seal = (x, y) => { const a = colA(x, y); return a >= 11 && a <= 14; }, DOTS = [];
for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const i = (y * N + x) * 4; if (im[i + 3] && !seal(x, y)) DOTS.push({ x, y, c: `rgb(${im[i]},${im[i + 1]},${im[i + 2]})`, k: (N - y) / 40 + hash(x, y) * .55 }); }
DOTS.sort((a, b) => a.k - b.k);
[[33, 33], [21, 30], [47, 31], [27, 47], [41, 24], [13, 26], [55, 24]].forEach(([x, y], i) => { const j = DOTS.findIndex(d => d.x === x && d.y === y); if (j >= 0) DOTS.splice(i, 0, DOTS.splice(j, 1)[0]); });
DOTS.forEach((d, i) => { d.t = i < 7 ? [.5, 1, 1.5, 1.75, 2, 2.125, 2.25][i] : 2.25 + 1.0 * ((i - 6) / (DOTS.length - 7)) ** .5; if (i < 7 || i % 24 === 0) ev(d.t, 'dot', { i, x: (d.x - 34) / 30, y: d.y }); });
ev(3.5, 'stamp'); ev(4, 'wake');
HOPS[0].forEach(a => { ev(a, 'hop'); ev(a + .5, 'land'); });
ARR.forEach((a, i) => { i && ev(a - PAN[i], 'pan', { d: PAN[i] }); ev(a, 'arrive', { i }); });
ev(WIDE - .75, 'out', { d: .75 }); ev(WIDE, 'wide'); for (let i = 0; i < 12; i++) ev(FLIP + i / 12, 'flip', { i });
for (const a of [13, 14]) for (let k = 0; k < 6; k++) a + k * .125 + .5 < STOP && ev(a + k * .125 + .5, 'step', { k });
ev(ZOOM, 'zoom'); { let last = 0; for (let f = ZOOM * FPS; f <= FAR * FPS; f++) { const n = Math.floor(W / 2 / (N * cam(f / FPS).s)); if (n > last && f > ZOOM * FPS) ev(f / FPS, 'ring', { n }); last = Math.max(n, last); } }
ev(FAR, 'far'); for (const B of BLINK) { ev(B, 'shut'); ev(B + .42, 'open'); } ev(CAP - .5, 'rule'); ev(CAP, 'caption');

// —— 글자: 잘린 틀 안에서 올라온다 ——
function text(str, x, y, size, col, u = 1, w = 800, out = 0) {
  if (u <= 0 || out >= 1) return; ctx.save(); ctx.beginPath(); ctx.rect(x - size * .1, y - size * .98, W * 2, size * 1.26); ctx.clip();
  ctx.font = `${w} ${size}px Pre`; ctx.letterSpacing = `${-.025 * size}px`; ctx.fillStyle = col; ctx.textBaseline = 'alphabetic'; ctx.fillText(str, x, y + size * 1.3 * (1 - u) - size * 1.3 * out); ctx.restore();
}
const pad = i => String(i + 1).padStart(3, '0'), lum = c => { const v = parseInt(c.slice(1), 16); return ((v >> 16) * .3 + (v >> 8 & 255) * .59 + (v & 255) * .11) / 255; };
const shade = (c, k) => { const v = parseInt(c.slice(1), 16); return `rgb(${[v >> 16, v >> 8 & 255, v & 255].map(a => Math.round(k < 0 ? a * (1 + k) : a + (255 - a) * k)).join(',')})`; };
const CLEAR = [[-3, 49, 14, 58, CAP - .5], [54, 41, 70, 46, CAP - .5]];

function render(t) {
  t = Math.round(t * FPS) / FPS; const C = cam(t), c = N * C.s, ox = W / 2 - C.x * c, oy = H / 2 - C.y * c, P = J.pal;
  ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.globalAlpha = 1; ctx.fillStyle = '#0c0c0e'; ctx.fillRect(0, 0, W, H);
  const x0 = Math.floor(-ox / c + 1e-6), x1 = Math.ceil((W - ox) / c - 1e-6), y0 = Math.floor(-oy / c + 1e-6), y1 = Math.ceil((H - oy) / c - 1e-6);
  if (t < 4) {                                                               // 도트 하나 속
    ctx.fillStyle = P[colA(X0, Y0)]; ctx.fillRect(0, 0, W, H); const px = ox + X0 * c, py = oy + Y0 * c + (t >= 3.5 && t < 3.58 ? C.s : 0);
    if (t < 3.5) for (const d of DOTS) { const u = seg(t, d.t - 1 / 24, d.t + 2 / 24); if (t < d.t) break; ctx.fillStyle = d.c; ctx.fillRect(px + d.x * C.s, py + (d.y + 1 - u) * C.s, C.s + .5, C.s * u + .5); }
    else sprite(0, 1, px, py, C.s, [0, 0]);
    return;
  }
  const nb = t < 4.5 ? land(t, 4.25, .25) : 1;                                 // 이웃 칸이 옆에서 밀고 들어온다
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const [ci, open, own] = face(x, y, t), star = starOf(x, y), first = x === X0 && y === Y0; let px = ox + x * c, py = oy + y * c;
    if (nb < 1 && !first) { ctx.fillStyle = P[colA(X0, Y0)]; ctx.fillRect(px, py, c + 1, c + 1); px += (x < X0 ? -1 : 1) * (1 - nb) * 160; }
    const e = open < 1 ? 0 : 1; ctx.fillStyle = P[ci]; ctx.fillRect(px, py + c * (1 - open) / 2, c + e, c * open + e);
    if (open <= 0) continue; let hide = 0; for (const [a, b, d, f, T] of CLEAR) if (x >= a && x < d && y >= b && y < f) hide = seg(t, T + (x - a) * .02, T + (x - a) * .02 + .1); if (hide >= 1) continue;
    if (own && star >= 0 && c > 700 && t < WIDE) {                             // 뒤에 깔리는 큰 번호
      const L = lum(P[ci]), u = star ? 1 : land(t, 4.25, .25), k = C.s / S0; ctx.save(); ctx.beginPath(); ctx.rect(px, py, c, c); ctx.clip();
      text(pad(star), px + c / 2 - 672 * k, py + c / 2 + 300 * k, 800 * k, shade(P[ci], L > .6 ? -.075 : -.2), u); ctx.restore();
    }
    const A = act(x, y, star, t), kind = kindOf(x, y), row = own ? (A[2] ? 1 : 0) : 2 + ci;
    ctx.save(); if (C.s > 1 || open < 1) { ctx.beginPath(); ctx.rect(px, py, c, c); ctx.clip(); } if (hide) ctx.globalAlpha = 1 - hide;
    sprite(kind, row, px, py, C.s, A, open, py + c / 2); ctx.restore();
  }
  { ctx.fillStyle = `rgba(128,128,136,${lerp(.16, .5, seg(c, 40, 300))})`; const w = clamp(c * .006, .5, 2); if (nb >= 1) { for (let x = x0; x <= x1; x++) ctx.fillRect(ox + x * c - w / 2, 0, w, H); for (let y = y0; y <= y1; y++) ctx.fillRect(0, oy + y * c - w / 2, W, w); } }
  if (t < WIDE) for (let i = 0; i < 12; i++) {                                 // 점호 이름표
    const [a, b] = at(i), sx = W / 2 + (a - C.x) * c, sy = H / 2 + (b - C.y) * c; if (Math.abs(sx - W / 2) > W || Math.abs(sy - H / 2) > H) continue;
    const col = !i || lum(P[colA(a - .5, b - .5)]) > .5 ? '#141416' : '#ffffff', u = i ? 1 : land(t, 4.25, .25), o = land(t, WIDE - .5, .25);
    text(NAMES[i], sx - S0 * N / 2 + 34, sy - H / 2 + 112, 76, col, u, 800, o); text(WHAT[i], sx - S0 * N / 2 + 37, sy - H / 2 + 158, 30, col, i ? 1 : land(t, 4.375, .25), 600, o);
  }
  if (t >= WIDE - .1 && t < ZOOM + .3) for (let i = 0; i < 12; i++) {          // 표본표 이름표
    const [a, b] = at(i), sx = ox + (a - .5) * c, sy = oy + (b + .5) * c, col = lum(P[colA(a - .5, b - .5)]) > .5 ? '#141416' : '#ffffff', u = land(t, WIDE + .125 + (i % 4 + (i >> 2)) * .04, .2), o = land(t, ZOOM + .2, .2);
    text(pad(i), sx + 14, sy - 14, 21, col, u, 600, o); text(NAMES[i], sx + 60, sy - 14, 24, col, u, 800, o);
  }
  if (t >= CAP - .5) {                                                         // 처음의 도트와 마지막 한 줄
    const [a, b] = at(0), sx = W / 2 + (a - C.x) * c, sy = H / 2 + (b - C.y) * c, u = snap(seg(t, CAP - .5, CAP - .25)), v = land(t, CAP, .25), k = q(t) % 12 < 6 ? 20 : 22;
    ctx.strokeStyle = '#141416'; ctx.lineWidth = 7; if (u > 0) ctx.strokeRect(sx - k, sy - k, k * 2, k * 2);
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = 4; if (u > 0) ctx.strokeRect(sx - k, sy - k, k * 2, k * 2);
    const l = (1460 - sx - 22) * v, x = sx + 22; ctx.fillStyle = '#e6321e'; ctx.fillRect(x, sy - 2, l, 4);
    text('처음 그 도트', 1476, sy + 15, 44, '#ffffff', land(t, CAP + .25, .25));
    text('도트 하나에', 84, 916, 82, '#ffffff', land(t, CAP + .5, .25)); text('생물 하나', 84, 1010, 82, '#ffffff', land(t, CAP + .75, .25));
  }
}
const box = (id, text, x, y, w, h, pass) => ({ id, text, x0: x, y0: y, x1: x + w, y1: y + h, pass });
window.TEXTS = t => {
  const o = []; if (t >= 4.25 && t < WIDE - .75) { let i = 0; while (i < 11 && t >= ARR[i + 1] - PAN[i + 1]) i++; o.push(box('name' + i, NAMES[i], 314, 40, 300, 80, true)); }
  if (t >= WIDE + .4 && t < ZOOM) NAMES.forEach((n, i) => o.push(box('tag' + i, n, 280 + i % 4 * 340, 350 + (i >> 2) * 340, 150, 26, true)));
  if (t >= CAP + .25) o.push(box('first', '처음 그 도트', 1476, 630, 240, 50)); if (t >= CAP + .75) o.push(box('cap', '도트 하나에 생물 하나', 84, 840, 380, 180)); return o;
};
Object.assign(window, { render, DUR, EV: EV.sort((a, b) => a.t - b.t), READY: true });
