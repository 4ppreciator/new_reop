// 탕 속의 한판. 320×180 화면에 모든 것을 그리고 6배로 키운다. 시간은 프레임(1초 = 24)으로 센다. 전투의 1박 = 10프레임(144 BPM).
const W = 320, H = 180, FPS = 24, END = 1140, DUR = END / FPS;
const out = document.getElementById('c').getContext('2d'), cv = new OffscreenCanvas(W, H), g = cv.getContext('2d', { willReadFrequently: true });
const img = async s => { const i = new Image(); i.src = 'js/' + s; await i.decode(); return i; };
const [SH, HALL, POOL, DOOR] = await Promise.all(['sheet.png', 'hall.png', 'pool.png', 'door.png'].map(img)), J = await (await fetch('js/sheet.json')).json();
await Promise.all([document.fonts.load('400 12px Gal', '목욕'), document.fonts.load('700 12px Gal', '목욕'), document.fonts.load('700 24px Gal', '목욕')]);
g.imageSmoothingEnabled = out.imageSmoothingEnabled = false;

const R = Math.round, F = Math.floor, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), seg = (f, a, b) => clamp((f - a) / (b - a)), lerp = (a, b, t) => a + (b - a) * t;
const eo = t => 1 - (1 - t) ** 3, eio = t => t < .5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2, rnd = (a, b = 0) => { let h = Math.imul(a * 374761 + b * 668265 + 9973, 1274126177); h ^= h >>> 13; h = Math.imul(h, 1103515245); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + .5) / 16), bay = (x, y) => BAY[(y & 3) * 4 + (x & 3)];
const keys = (f, ks) => { if (f <= ks[0][0]) return ks[0][1]; for (let i = 1; i < ks.length; i++) if (f < ks[i][0]) { const [a, v, ] = ks[i - 1], [b, w, e = x => x] = ks[i]; return lerp(v, w, e((f - a) / (b - a))); } return ks[ks.length - 1][1]; };
const step = (f, ks) => { let v = ks[0][1]; for (const [a, b] of ks) if (f >= a) v = b; return v; };
const hop = (f, a, d, h) => f <= a || f >= a + d ? 0 : -h * 4 * ((f - a) / d) * (1 - (f - a) / d);

// —— 그리기 도구 ——
const rect = (x, y, w, h, c) => { g.fillStyle = c; g.fillRect(R(x), R(y), R(w), R(h)); };
function disc(x, y, r, c) { g.fillStyle = c; x = R(x); y = R(y); if (r < 1) { g.fillRect(x, y, 1, 1); return; } for (let j = -F(r); j <= r; j++) { const w = F(Math.sqrt(r * r - j * j) + .35); g.fillRect(x - w, y + j, 2 * w + 1, 1); } }
function puff(x, y, r, k, c = '#f4fbfb') { g.fillStyle = c; x = R(x); y = R(y); for (let j = -F(r); j <= r; j++) for (let i = -F(r); i <= r; i++) { const d = Math.hypot(i, j) / r; if (d < 1 && bay(x + i, y + j) < k * (1.25 - d)) g.fillRect(x + i, y + j, 1, 1); } }
function spr(n, x, y, { sq = 0, white = 0, flip = 0, clip = 0, ghost = 0 } = {}) {      // sq: 눌림(도트), 발이 기준
  const [sx, sy, w, h] = J[n], foot = h * 48 / 56; x = R(x); y = R(y); g.save(); if (clip) { g.beginPath(); g.rect(0, 0, W, clip); g.clip(); }
  if (white || ghost) { const c = new OffscreenCanvas(w, h), q = c.getContext('2d'); q.drawImage(SH, sx, sy, w, h, 0, 0, w, h); q.globalCompositeOperation = 'source-in'; q.fillStyle = white || ghost; q.fillRect(0, 0, w, h); if (ghost) { q.globalCompositeOperation = 'destination-out'; for (let j = 0; j < h; j++) for (let i = (j & 1); i < w; i += 2) q.fillRect(i, j, 1, 1); } g.drawImage(c, x, y + R(sq * foot / h), w, h - sq); }
  else if (flip) { g.translate(x + w, 0); g.scale(-1, 1); g.drawImage(SH, sx, sy, w, h, 0, y + R(sq * foot / h), w, h - sq); }
  else g.drawImage(SH, sx, sy, w, h, x, y + R(sq * foot / h), w, h - sq);
  g.restore();
}
const font = (n, b) => { g.font = `${b ? 700 : 400} ${n}px Gal`; g.textBaseline = 'alphabetic'; };
function text(s, x, y, c, n = 12, b = false, ol = 0, al = 0) { font(n, b); if (al) x -= g.measureText(s).width * al; x = R(x); y = R(y); if (ol) { g.fillStyle = ol; const k = n / 12; for (let i = -k; i <= k; i += k) for (let j = -k; j <= k * 1; j += k) (i || j) && g.fillText(s, x + i, y + j); } g.fillStyle = c; g.fillText(s, x, y); }
function star(x, y, r, c = '#fffbe0') { x = R(x); y = R(y); for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, l = i % 2 ? r * .55 : r; for (let k = r * .25; k < l; k++) rect(x + Math.cos(a) * k, y + Math.sin(a) * k, k < l * .5 ? 2 : 1, k < l * .5 ? 2 : 1, c); } }

// —— 큐 ——
const VS = 110, FIGHT = 200, T2 = 300, T3 = 400, T4 = 460, RUSH = 520, EYES = 600, HUSH = 668, CLASH = 680, STEAM = 770, DING = 812, CLOSE = 850, SMILE = 886, BATH = 950;
const HITS = [530, 550, 565, 577, 586, 593], EV = [], ev = (f, type, o = {}) => EV.push({ t: +(f / FPS).toFixed(4), type, ...o });
const LINES = [                                                              // [시작, 끝, 이름표, 글, 큰 글자?]
  [10, 106, 0, '보일러가 꺼진 목욕탕.'], [212, 296, 1, '찬물 세례!', 1], [304, 382, 2, '누룽지 부메랑!', 1], [383, 452, 1, '거품 폭탄!', 1], [453, 521, 2, '불맛 볶음!', 1],
  [815, 885, 0, '물 온도 42도.', 1], [SMILE, 950, 3, '…딱 좋다.', 1], [1008, END + 9, 4, '승자: 목욕탕']];
const TEMP = [[0, 12], [252, 12], [262, 9], [345, 9], [356, 17], [436, 17], [448, 15], [488, 15], [510, 27], [530, 27], [534, 29], [550, 29], [554, 31], [565, 31], [569, 32.5], [577, 32.5], [580, 34], [586, 34], [589, 35], [593, 35], [597, 36], [690, 36], [766, 41.5, t => t * t * .4 + t * .6], [DING - 24, 41.8], [DING - 12, 41.9], [DING - 1, 41.9], [DING, 42]];
const temp = f => R(keys(f, TEMP) * 10) / 10;
const HPT = [[0, 100], [252, 100], [264, 74], [436, 74], [448, 60], [530, 60], [534, 54], [565, 54], [569, 42], [586, 42], [590, 30], [593, 30], [598, 18]], HPW = [[0, 100], [345, 100], [357, 76], [490, 76], [510, 52], [550, 52], [554, 44], [577, 44], [581, 32], [593, 32], [598, 18]];

// —— 화면 후처리: 방의 온도에 따라 색을 옮기고, 불빛을 층으로 얹고, 5비트 색으로 줄인다 ——
function post(m, lights = [], fog = 0, f = 0, white = 0) {
  const D = g.getImageData(0, 0, W, H), d = D.data;
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = (y * W + x) * 4, b = bay(x, y); let r = m[0], gg = m[1], bb = m[2];
    for (const L of lights) { const q = clamp(1 - Math.hypot((x - L.x) / L.r, (y - L.y) / (L.r * (L.k || .8)))) * L.p; if (q > 0) { const s = Math.min(1, F(q * 6 + b * .9) / 6); r = lerp(r, L.c[0], s); gg = lerp(gg, L.c[1], s); bb = lerp(bb, L.c[2], s); } }
    let a = d[i] * r, c = d[i + 1] * gg, e = d[i + 2] * bb;
    if (fog > 0) { const n = .5 + .25 * Math.sin(x * .031 + f * .021 + Math.sin(y * .05 - f * .013) * 1.7) + .25 * Math.sin(y * .06 - f * .031 + Math.sin(x * .022) * 2); const v = fog * 1.9 - .9 + n * .9 * (1 - Math.abs(fog * 2 - 1) * .3); if (v > b) { const h = n + (b - .5) * .34, s = h > .6 ? 1 : h > .36 ? .965 : .93; a = 250 * s; c = 253 * s; e = 252 * Math.min(1, s + .02); } }
    if (white && b < white) a = c = e = 255;
    d[i] = Math.min(31, R(a / 8.2)) * 8.2; d[i + 1] = Math.min(31, R(c / 8.2)) * 8.2; d[i + 2] = Math.min(31, R(e / 8.2)) * 8.2;
  }
  g.putImageData(D, 0, 0);
}
const low = f => R(24 * eio(seg(f, 516, 530))), drop = (f, fn) => { const o = low(f); g.save(); g.translate(0, o); if (o) { rect(0, -o, W, o, '#5a3e2c'); for (let y = -o; y < 0; y += 6) rect(0, y, W, 1, '#4a3022'); } fn(o); g.restore(); };
const tone = T => { const k = R(clamp((T - 9) / 33) * 8) / 8; return [lerp(.66, 1.05, k), lerp(.82, 1.0, k), lerp(1.06, .9, k)]; };

// —— 이펙트 ——
const WA = ['#e8faff', '#9fdcf6', '#4fa6e8', '#2a66b0'], FI = ['#fff6c8', '#ffd84a', '#ff9a2e', '#e8502a', '#9c2a2a'];
function splash(f, a, x, y, n, sp, cols, seed = 0, grav = .32, life = 16) { const t = f - a; if (t < 0 || t > life) return; for (let i = 0; i < n; i++) { const an = -Math.PI * (.08 + .84 * rnd(i, seed)), v = sp * (.45 + .75 * rnd(i, seed + 7)); disc(x + Math.cos(an) * v * t, y + Math.sin(an) * v * t + grav * t * t / 2, Math.max(0, 2.6 * rnd(i, seed + 3) + .6 - t * .1), cols[i % Math.min(3, cols.length)]); } }
function impact(f, a, x, y, r = 22) { const t = f - a; if (t < 0 || t > 6) return; star(x, y, r * [.7, 1, 1.15, 1, .8, .5, .3][t], t < 3 ? '#ffffff' : '#ffe27a'); }
function steamUp(f, a, b, x, y, w, k = .6, n = 7) { for (let i = 0; i < n; i++) { const p = 26 + 10 * rnd(i, 5), s = a + i * 4; if (f < s) continue; const c = F((f - s) / p), t = (f - s) % p / p; if (s + c * p > b) continue; puff(x + (rnd(i, c) - .5) * w + Math.sin(t * 5 + i) * 3, y - t * 34, 3 + t * 7, k * (1 - t)); } }
function flame(x0, y0, x1, y1, f, a, b, spread, n = 5) { for (let e = Math.max(a, f - 16); e <= Math.min(f, b); e++) for (let i = 0; i < n; i++) { const t = (f - e) / 15; if (t > 1) continue; const s = rnd(e, i) - .5; const x = lerp(x0, x1, t) + s * 8, y = lerp(y0, y1, t) + s * spread * t ** .8 - t * t * 16 * rnd(i, e), q = (1.6 + 6.4 * Math.sin(Math.min(1, t * 1.15) * Math.PI * .86)) * (.5 + .6 * rnd(e + 3, i)), k = Math.min(3, F(t * 2.6 + rnd(i, e + 9) * 1.3)); disc(x, y, q, FI[k + 1]); disc(x + 1, y + q * .25, q * .55, FI[k]); if (t > .5 && i < 2) rect(x + 6 * s, y - q - 3 - 4 * t, 1, 2, FI[2]); } }
function jet(x0, y0, x1, y1, f, a, b, arc, d = 16) { for (let e = Math.max(a, f - d); e <= Math.min(f, b); e++) for (let i = 0; i < 4; i++) { const t = (f - e + i / 4) / d; if (t > 1) continue; const s = rnd(e, i + 40) - .5, x = lerp(x0, x1, t) + s * 9 * t, y = lerp(y0, y1, t) - arc * 4 * t * (1 - t) + s * 8 * t; disc(x, y, 3.4 - (i & 1), WA[2]); disc(x, y - 1, 1.6, WA[(i + e) % 2]); } }
const shadow = (x, y, w) => { for (let j = -2; j <= 2; j++) { const q = F(w * Math.sqrt(1 - j * j / 7)); for (let i = -q; i <= q; i++) if ((R(x) + i + R(y) + j) & 1) rect(R(x) + i, R(y) + j, 1, 1, '#33505f'); } };
function speed(cs, f, dir, x0, x1, y0, y1, slope = 0) { for (let i = 0; i < 26; i++) { const l = 40 + 90 * rnd(i, 2), v = 9 + 14 * rnd(i, 3), y = y0 + (y1 - y0) * rnd(i, 1), p = ((rnd(i, 4) * 500 + f * v) % 500) - 110, x = dir > 0 ? x0 + p : x1 - p - l; rect(x, y, l, 1 + (i % 3 === 0), cs[i % cs.length]); } }

// —— 창과 계기 ——
function panel(x, y, w, h) { rect(x + 1, y, w - 2, h, '#16323f'); rect(x, y + 1, w, h - 2, '#16323f'); for (let i = 1; i < w - 1; i += 4) for (const yy of [y + 1, y + h - 4]) rect(x + i, yy, Math.min(3, w - 1 - i), 3, (i >> 2) & 1 ? '#5aa0c0' : '#a8dbe0'); for (let j = 1; j < h - 1; j += 4) for (const xx of [x + 1, x + w - 4]) rect(xx, y + j, 3, Math.min(3, h - 1 - j), (j >> 2) & 1 ? '#5aa0c0' : '#a8dbe0'); rect(x + 5, y + 5, w - 10, h - 10, '#f6fbf4'); rect(x + 5, y + 5, w - 10, 1, '#cfe2e0'); }
const NAME = ['', '욕조고래', '솥꺼비', '둘 다', '결과'], NCOL = ['', '#2458a8', '#4c7a1e', '#c23a2a', '#c23a2a'];
function dialog(f) {
  for (const [a, b, who, s, big] of LINES) if (f >= a && f < b) {
    const dy = R((1 - eo(seg(f, a, a + 4))) * 44) + R(seg(f, b - 3, b) * 44), y = 143 + dy, n = Math.min(s.length, F((f - a - 3) / 1.6)); if (n < 0 && dy > 40) return;
    panel(8, y, 304, 34); if (who) { font(12, true); const w = R(g.measureText(NAME[who]).width) + 12; rect(17, y - 9, w + 2, 16, '#16323f'); rect(18, y - 8, w, 14, NCOL[who]); rect(18, y - 8, w, 1, '#ffffff55'); text(NAME[who], 24, y + 4, '#fff6e4', 12, true); }
    if (n > 0) { if (big) text(s.slice(0, n), 160 - 6 * s.length * 2 + 10, y + 28, '#1c2a3a', 24, true); else if (who === 4) { text(s.slice(0, n), 24, y + 22, '#1c2a3a', 12, true); f >= 1032 && text('개운함 +42'.slice(0, F((f - 1032) / 1.6)), 214, y + 22, '#c23a2a', 12, true); } else text(s.slice(0, n), 24, y + 22, '#1c2a3a', 12, false); }
    if (n >= s.length && F(f / 6) % 2 && f < b - 4 && f < END - 30) { rect(296, y + 22, 7, 1, '#c23a2a'); rect(297, y + 23, 5, 1, '#c23a2a'); rect(298, y + 24, 3, 1, '#c23a2a'); rect(299, y + 25, 1, 1, '#c23a2a'); }
  }
}
function plate(x, y, name, hp, f, right) {
  panel(x, y, 90, 31); text(name, x + 9, y + 17, '#1c2a3a', 12, true); const n = Math.ceil(hp / 10 - 1e-6), low = hp <= 34;
  for (let i = 0; i < 10; i++) { const on = i < n, c = !on ? '#c4d4d2' : low ? (F(f / 4) % 2 ? '#ff5a3a' : '#b82a1c') : hp <= 60 ? '#f2a51e' : '#3aa86a'; rect(x + 9 + i * 7, y + 20, 6, 5, '#16323f'); rect(x + 9 + i * 7, y + 20, 6, 4, c); on && rect(x + 9 + i * 7, y + 20, 6, 1, '#ffffff88'); }
}
function gauge(f, y, x = 104) {                                              // 물 온도계: 눈금 42 에만 김 표시
  const T = temp(f), w = 112, hot = T >= 42; panel(x, y, w, 36); const tx = x + 22, tw = 78, ty = y + 24, px = v => tx + R(v / 50 * tw), col = T < 16 ? '#3a8cd8' : T < 28 ? '#38b0a8' : T < 38 ? '#f2a51e' : '#e8502a';
  text(T.toFixed(1) + '도', x + 17, y + 17, hot && F(f / 4) % 2 ? '#ff5a3a' : '#1c2a3a', 12, true);
  disc(x + 15, ty + 2, 5, '#16323f'); disc(x + 15, ty + 2, 4, col); rect(x + 13, ty, 1, 2, '#ffffff'); rect(tx - 4, ty - 1, tw + 7, 7, '#16323f'); rect(tx - 4, ty, tw + 6, 5, '#d8e6e4'); rect(tx - 4, ty, px(T) - tx + 4, 5, col); rect(tx - 4, ty, px(T) - tx + 4, 1, '#ffffff88');
  for (let v = 10; v <= 50; v += 10) rect(px(v), ty + 3, 1, 2, '#16323f');
  const m = px(42), c = hot && F(f / 4) % 2 ? '#ff8a5a' : '#c23a2a'; rect(m, ty - 3, 1, 9, c); rect(m - 4, ty - 5, 9, 1, c); rect(m - 5, ty - 8, 1, 3, c); rect(m + 5, ty - 8, 1, 3, c); for (const d of [-2, 0, 2]) { const o = F(f / 6 + d) & 1; rect(m + d + o, ty - 11, 1, 2, c); rect(m + d + 1 - o, ty - 9, 1, 2, c); }
  if (f >= DING && f < DING + 10) { g.fillStyle = '#fff'; for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6, r = 12 + (f - DING) * 3; g.fillRect(R(m + Math.cos(a) * r), R(ty - 4 + Math.sin(a) * r * .6), 2, 2); } }
}
function hud(f, k = 1, plates = 1) { const o = R((1 - eo(k)) * -48); if (plates) { plate(6, 6 + o, '솥꺼비', keys(f, HPT), f); plate(224, 6 + o, '욕조고래', keys(f, HPW), f, 1); } gauge(f, 4 + o); }

// —— 두 선수 (홀 좌표: 솥꺼비 96, 욕조고래 288, 발 130) ——
const TX = 96 - 34, WX = 288 - 34, GY = 82, between = (f, a, b) => f >= a && f < b;
function toad(f) {
  let x = TX, y = GY, pose = f % 74 < 3 ? 'blink' : 'idle', sq = F(f / 10) % 2, white = 0;
  if (between(f, 252, 284)) { pose = 'hurt'; x += -8 * Math.sin(seg(f, 252, 284) * Math.PI) + (F(f / 2) % 2) * 2 - 1; sq = 2; if (f < 256) white = '#e8faff'; }
  if (between(f, 312, 322)) { sq = R(6 * seg(f, 312, 319)); pose = 'charge'; } if (between(f, 322, 336)) { y += hop(f, 322, 14, 26); sq = 0; pose = 'charge'; }
  if (between(f, 378, 384)) sq = 5 - F((f - 378) / 2) * 2; if (between(f, 380, 398)) { pose = 'smile'; sq = F(f / 3) % 2 * 2; }
  if (between(f, 436, 456)) { pose = 'hurt'; x += (F(f / 2) % 2) * 2 - 1 - 3; sq = 2; if ([436, 440, 444].includes(f)) white = '#ffffff'; }
  if (between(f, 466, 480)) { pose = 'charge'; sq = R(-5 * seg(f, 466, 478)); x -= 5 * seg(f, 466, 478); } if (between(f, 480, 508)) { pose = 'fire'; sq = 2 + F(f / 2) % 2; x += 3; }
  return { x, y, pose, sq, white };
}
function whale(f) {
  let x = WX, y = GY, pose = f % 83 < 3 ? 'blink' : f < FIGHT ? 'idle' : 'fight', sq = F((f + 5) / 10) % 2, white = 0;
  if (f < 72) x += F(f / 2) % 2 * (f % 48 < 34 ? 1 : 0);
  if (between(f, 220, 232)) sq = R(7 * seg(f, 220, 228)); if (between(f, 232, 262)) { pose = 'puff'; y += hop(f, 232, 30, 16); sq = F(f / 2) % 2; } if (between(f, 262, 266)) sq = 5;
  if (between(f, 345, 368)) { pose = 'hurt'; x += 9 * Math.sin(seg(f, 345, 368) * Math.PI) + (F(f / 2) % 2) * 2 - 1; sq = 2; if (f < 349) white = '#fff6c8'; }
  if (between(f, 408, 430)) { pose = 'puff'; sq = F(f / 3) % 2 * 3; }
  if (between(f, 490, 518)) { pose = 'hurt'; x += (F(f / 2) % 2) * 2 + 1; sq = F(f / 3) % 2 * 2; if (f < 494) white = '#ffd84a'; }
  return { x, y, pose, sq, white };
}
const CAM = [[0, 64], [56, 64], [80, 0, eio], [199, 0], [200, 60], [234, 60], [254, 6, eio], [286, 6], [300, 32, eio], [312, 12, eio], [326, 12], [346, 58, eio], [356, 60], [378, 8, eio], [392, 8], [402, 32, eio]];
const door = f => f < 78 ? 0 : f < 80 ? .4 : 1;
function hall(f, cam) {
  g.drawImage(HALL, -cam, 0); const o = door(f), rat = between(f, 62, 78) && F(f / 2) % 2;
  if (o > 0) { const w = F(28 * o); g.drawImage(DOOR, 31 - w + 0, 0, w * 2, 76, 51 - w - cam, 30, w * 2, 76); g.drawImage(HALL, 19, 20, 64, 23, 19 - cam, 20, 64, 23); } else if (rat) g.drawImage(HALL, 24, 44, 54, 60, 25 - cam, 44, 54, 60);
}
function fighters(f, cam, ts, ws) {
  shadow(96 - cam + ts.x - TX, 130, 24 + (ts.y - GY) * .3); shadow(288 - cam + ws.x - WX, 130, 27 + (ws.y - GY) * .3);
  spr('whale_' + ws.pose, ws.x - cam, ws.y, ws); spr('toad_' + ts.pose, ts.x - cam, ts.y, ts);
}

function intro(f) {
  const cam = R(keys(f, CAM)); hall(f, cam); const w = whale(f); shadow(288 - cam, 130, 27); spr('whale_' + w.pose, w.x - cam, w.y, w);
  for (let k = 0; k < 3; k++) { const a = 6 + k * 24, t = seg(f, a, a + 20); if (t > 0 && t < 1) puff(262 - cam - t * 16, 108 - t * 7, 2 + t * 5, .8 * (1 - t), '#d8ecf6'); }       // 입김
  const dr = f % 30; dr < 9 && rect(303 - cam, 81 + dr * dr * .3, 1, 2, '#bfe0ea');
  let lx = 51, ly = 96, p = 0; if (f >= 78) { const t = seg(f, 90, 104), x = lerp(51 - 34, TX, t), y = lerp(58, GY, t) + hop(f, 90, 14, 18); spr('toad_charge', x - cam, y, { sq: f < 82 ? 0 : between(f, 86, 90) || between(f, 104, 107) ? 5 : F(f / 6) % 2 }); lx = x + 34; ly = y + 20; p = clamp((f - 78) / 4); steamUp(f, 80, 200, lx - cam, ly - 16, 16, .7, 4); }
  const L = [{ x: 288 - cam, y: 104, r: 92, k: .75, p: .8, c: [.68, .86, 1.12] }]; p && L.push({ x: lx - cam, y: ly, r: 104 + (F(f / 3) % 2) * 4, k: .8, p: 1.25 * p, c: [1.18, .92, .62] }); post([.34, .46, .8], L);
}
function versus(f) {
  const t = eo(seg(f, VS, VS + 7)), s = f > VS + 7 && f < VS + 11 ? (F(f) % 2) * 2 - 1 : 0, off = R((1 - t) * 190);
  rect(0, 0, W, H, '#14101c'); const half = side => { g.save(); g.beginPath(); side ? (g.moveTo(184 + off, 0), g.lineTo(W + 200, 0), g.lineTo(W + 200, H), g.lineTo(136 + off, H)) : (g.moveTo(-200, 0), g.lineTo(180 - off, 0), g.lineTo(132 - off, H), g.lineTo(-200, H)); g.clip(); };
  half(0); rect(-200, 0, 560, H, '#b8341e'); speed(['#e8602a', '#ff9a3a', '#8f2214'], f, 1, -90, 260, 0, H); spr('TOAD_' + (between(f, 158, 161) ? 'blink' : 'charge'), -28 - off + F((f - VS) / 14), 6 + s, {}); g.restore();
  half(1); rect(0, 0, 560, H, '#1c4a96'); speed(['#3a7ad0', '#6fb8f0', '#12306a'], f, -1, 60, 420, 0, H); spr('WHALE_' + (between(f, 170, 173) ? 'blink' : 'fight'), 138 + off - F((f - VS) / 14), 0 - s, {}); g.restore();
  if (t >= .98) for (let y = 0; y < H; y++) rect(182 - y * 48 / H - 4, y, 6, 1, '#fff6e4');
  post([1, 1, 1], [], 0, f, f < VS + 2 ? 1 : f < VS + 4 ? .5 : 0);
  const k = eo(seg(f, 126, 132)), y = 128 + R((1 - k) * 60); if (k > 0) { rect(68, y - 1, 184, 42, '#2a180e'); rect(70, y + 1, 180, 38, '#a8703c'); for (let i = 0; i < 6; i++) rect(70, y + 4 + i * 6, 180, 1, i % 2 ? '#c08a50' : '#8f5a2c'); rect(70, y + 1, 180, 1, '#e0ae74'); rect(74, y + 5, 2, 2, '#3a2418'); rect(244, y + 5, 2, 2, '#3a2418'); rect(74, y + 33, 2, 2, '#3a2418'); rect(244, y + 33, 2, 2, '#3a2418'); text('탕 속의 한판', 160, y + 29, '#fff6e4', 24, true, '#2a180e', .5); }
}
function fight(f) {
  let cam = R(keys(f, CAM)), sh = 0; for (const a of [252, 345, 436, 490]) if (between(f, a, a + 8)) sh = R((1 - (f - a) / 8) * 3.4) * (F(f) % 2 ? 1 : -1); cam = clamp(cam + sh, 0, 64);
  let ts = toad(f), ws = whale(f), lights = [], ghost = false; const oy = low(f);
  if (f >= RUSH) {                                                                                              // 말없는 연타: 가운데서 부딪치고 튕긴다
    const D = 70; let p = 0; const pr = [RUSH, ...HITS]; for (let i = 1; i < pr.length; i++) if (f >= pr[i - 1] && f <= pr[i]) { const u = (f - pr[i - 1]) / (pr[i] - pr[i - 1]); p = i === 1 ? u ** 2.4 : 1 - .72 * Math.sin(u * Math.PI) ** .8; } if (f > 593) p = 1 - eo(seg(f, 593, 600)) * .5;
    ts = { x: TX + D * p, y: GY + (p < .98 ? -10 * Math.sin(p * Math.PI) : 0), pose: 'charge', sq: p > .95 ? 3 : 0 }; ws = { x: WX - D * p + 8 * p, y: GY + (p < .98 ? -10 * Math.sin(p * Math.PI) : 0), pose: 'fight', sq: p > .95 ? 3 : 0 };
    for (const a of HITS) if (between(f, a, a + 3)) { ts.white = '#ffd84a'; ws.white = '#9fdcf6'; }
    ghost = p > .1 && p < .9;
  }
  const tx = ts.x + 34 - cam, wx = ws.x + 34 - cam;
  if (between(f, 478, 516)) lights.push({ x: lerp(tx, wx, seg(f, 480, 492)), y: 112, r: 130, k: .7, p: 1.1 * seg(f, 478, 484) * (1 - seg(f, 506, 516)), c: [1.3, .98, .62] }); if (between(f, 312, 336)) lights.push({ x: tx, y: ts.y + 20, r: 60, p: .9, c: [1.25, 1, .7] });
  const hit = HITS.some((a, i) => i % 2 === 0 && (f === a || f === a + 1));   // 화면 전체가 밝아지는 것은 1초에 세 번을 넘기지 않는다
  drop(f, () => { hall(f, cam); if (ghost) { spr('toad_charge', ts.x - cam - 9, ts.y, { ghost: '#ff9a3a' }); spr('whale_fight', ws.x - cam + 9, ws.y, { ghost: '#6fb8f0' }); } fighters(f, cam, ts, ws); });
  post(tone(temp(f)).map(v => hit ? v * 1.35 : v), lights, f >= RUSH ? .07 * HITS.filter(a => f > a).length : 0, f, f === 252 || f === 345 || f === 490 ? .35 : 0);
  g.save(); g.translate(0, oy);                                                                                  // 물과 불은 스스로 빛나므로 방 색을 입히지 않는다
  // 찬물 세례
  jet(ws.x + 33 - cam, ws.y + 14, 96 - cam, 96, f, 236, 262, 46); for (let k = 0; k < 7; k++) splash(f, 252 + k * 4, 96 - cam, 96, 9, 2.6, WA, k); impact(f, 252, 96 - cam, 100, 26); steamUp(f, 256, 292, 96 - cam, 86, 34, .9, 8);
  if (between(f, 266, 300)) for (let i = 0; i < 5; i++) rect(74 - cam + i * 11, 104 + (f * 1.6 + i * 9) % 26, 1, 3, WA[1]);
  // 누룽지 부메랑
  if (between(f, 326, 378)) { const o = f < 352 ? eo(seg(f, 326, 352)) * .35 + seg(f, 326, 352) * .65 : 0, b = eio(seg(f, 352, 378)), x = f < 352 ? lerp(96, 318, o) : lerp(318, 96, b), y = f < 352 ? lerp(76, 104, seg(f, 326, 345)) : lerp(100, 92, b) - 44 * Math.sin(b * Math.PI); for (const k of [3, 2, 1]) f - k * 2 >= 326 && disc(x - (f < 352 ? 1 : -1) * k * 9 - cam, y + 2, 4 - k, FI[k]); spr('nurung' + F(f / 2) % 4, x - 34 - cam, y - 28); }
  impact(f, 345, 278 - cam, 104, 28); splash(f, 345, 278 - cam, 100, 16, 2.8, ['#ffe09a', '#f2bd5c', '#a8641c'], 3); splash(f, 346, 288 - cam, 112, 14, 2.4, WA, 5); between(f, 382, 396) && splash(f, 382 + F((f - 382) / 5) * 5, 96 - cam, 118, 5, 1.2, ['#ffe09a', '#f2bd5c'], f >> 3, .3, 6);
  // 거품 폭탄
  for (let i = 0; i < 7; i++) { const a = 410 + i * 2, b = 436 + [0, 4, 8, 2, 6, 10, 12][i], t = seg(f, a, b), X = lerp(262, 74 + 44 * rnd(i, 8), t) - cam, Y = lerp(108, 92 + 26 * rnd(i, 9), t) + Math.sin(t * 9 + i) * 9 - 26 * Math.sin(t * Math.PI), r = 4 + 4 * rnd(i, 6); if (t > 0 && t < 1) { disc(X, Y, r, '#eafaff'); disc(X, Y, r - 1, '#9fd8f0'); disc(X + 1, Y + 1, r - 2, '#c4ecfa'); rect(X - r * .5, Y - r * .5, 2, 2, '#ffffff'); } if (f >= b && f < b + 5) for (let k = 0; k < 8; k++) rect(X + Math.cos(k * .785) * (r + (f - b) * 2.4), Y + Math.sin(k * .785) * (r + (f - b) * 2.4), 2, 2, k % 2 ? '#ffffff' : '#9fdcf6'); }
  // 불맛 볶음
  if (between(f, 466, 480)) for (let i = 0; i < 10; i++) { const t = ((f - 466) / 10 + i / 10) % 1, a = i * .63; disc(tx + Math.cos(a) * 34 * (1 - t), 118 + Math.sin(a) * 26 * (1 - t), 1, FI[1 + i % 2]); }
  flame(tx + 4, 120, 286 - cam, 104, f, 480, 504, 46); f >= 490 && f < 520 && (steamUp(f, 490, 516, 288 - cam, 106, 46, 1, 12), F(f / 2) % 2 && disc(276 - cam + 24 * rnd(f), 112, 2, '#ffffff')); f === 490 && impact(f, 490, 280 - cam, 104, 28);
  // 연타
  HITS.forEach((a, i) => { impact(f, a, 192 - cam, 104, 26 + i * 3); splash(f, a, 192 - cam, 104, 12, 3.2, i % 2 ? FI : WA, i + 20); splash(f, a + 1, 192 - cam, 104, 10, 2.6, i % 2 ? WA : FI, i + 30); f >= a && steamUp(f, a, a + 8, 192 - cam, 100, 60, .8 + i * .05, 6); }); 
  g.restore(); hud(f, seg(f, FIGHT, FIGHT + 10));
}
function eyes(f) {
  rect(0, 0, W, H, '#0e0a14'); if (f >= HUSH) { post([1, 1, 1]); return; }
  const strip = (a, y, h, c, cs, n, sy, dir) => { const t = eo(seg(f, a, a + 6)); if (t <= 0) return; const o = R((1 - t) * 340) * dir, sx = R(Math.sin(f * .9) * seg(f, 630, 668) * 2); g.save(); g.beginPath(); g.rect(0, y, W, h); g.clip(); rect(0, y, W, h, c); speed(cs, f, -dir, 0, W, y, y + h); const [a0, b0, w0] = J[n]; g.drawImage(SH, a0, b0 + sy, w0, h, -10 + o + sx - dir * F((f - a) / 9), y, w0, h); g.restore(); rect(0, y - 2, W, 2, '#fff6e4'); rect(0, y + h, W, 2, '#fff6e4'); };
  strip(EYES, 18, 66, '#a82c18', ['#e8602a', '#ff9a3a', '#7a1c10'], 'EYE_toad', 122, -1); strip(EYES + 12, 98, 66, '#173f84', ['#3a7ad0', '#6fb8f0', '#0f2a5c'], 'EYE_whale', 92, 1);
  for (const [a, x, y] of [[640, 118, 34], [650, 113, 130]]) { const t = f - a; if (t >= 0 && t < 8) { const r = [4, 9, 13, 11, 8, 5, 3, 1][t]; rect(x - r, y, r * 2 + 1, 1, '#ffffff'); rect(x, y - r, 1, r * 2 + 1, '#ffffff'); disc(x, y, r * .25, '#ffffff'); } }
  post([1, 1, 1], [], 0, f, f < EYES + 2 ? .9 : between(f, EYES + 12, EYES + 14) ? .4 : 0);
}
function clash(f) {
  const u = seg(f, CLASH, STEAM), cam = clamp(32 + R((rnd(f, 1) - .5) * (4 + 7 * u))), sy = R((rnd(f, 2) - .5) * (3 + 6 * u)), C = 32 + (R((rnd(f, 1) - .5) * (4 + 7 * u))); const oy = 24 + (f > 688 ? sy : 0);
  const ts = { x: TX - 6 * u, y: GY, pose: 'fire', sq: 2 + F(f / 2) % 2 }, ws = { x: WX + 6 * u, y: GY, pose: 'puff', sq: 2 + F(f / 2 + 1) % 2 };
  const grow = eo(seg(f, CLASH + 4, CLASH + 14)), mx = 192 - C + Math.sin(f * .55) * 9, y = 117, x0 = 101 - C, x1 = 266 - C, th = 5 + 8 * u;
  g.save(); g.translate(0, oy); rect(0, -40, W, 40, '#5a3e2c'); hall(f, C); fighters(f, C, ts, ws); g.restore(); post(tone(temp(f)), f > CLASH + 12 ? [{ x: mx, y: y + oy, r: 120 + 80 * u, k: .9, p: .9, c: [1.35, 1.25, 1.1] }] : []); g.save(); g.translate(0, oy);
  if (grow > 0) { for (let x = x0; x < lerp(x0, mx, grow); x += 3) { const w = th * (.75 + .25 * Math.sin(x * .3 - f * 1.4)) + 2 * rnd(x, f); disc(x, y + Math.sin(x * .12 - f) * 2, w, FI[3]); } for (let x = x0; x < lerp(x0, mx, grow); x += 3) disc(x, y + Math.sin(x * .12 - f) * 2, th * .68, FI[2]); for (let x = x0; x < lerp(x0, mx, grow); x += 3) disc(x, y + Math.sin(x * .12 - f) * 2, th * .36, FI[F(x / 6 - f / 2) & 1]);
    for (let x = x1; x > lerp(x1, mx, grow); x -= 3) disc(x, y + Math.sin(x * .12 + f) * 2, th * (.8 + .2 * Math.sin(x * .3 + f * 1.4)) + 1, WA[3]); for (let x = x1; x > lerp(x1, mx, grow); x -= 3) disc(x, y + Math.sin(x * .12 + f) * 2, th * .7, WA[2]); for (let x = x1; x > lerp(x1, mx, grow); x -= 3) disc(x, y + Math.sin(x * .12 + f) * 2, th * .34, WA[F(x / 6 + f / 2) & 1]); }
  if (f > CLASH + 12) { const r = 9 + 26 * u + (f % 2) * 3; star(mx, y, r * 2, '#ffe27a'); disc(mx, y, r, '#fff6c8'); disc(mx, y, r * .72, '#ffffff'); for (let k = 0; k < 6; k++) splash(f, CLASH + 14 + F((f - CLASH - 14) / 12) * 12 + k * 2, mx, y, 6, 3.4, k % 2 ? FI : WA, k + F(f / 12), .2, 14); for (let k = 0; k < 14; k++) { const t = ((f * .06 + rnd(k, 3)) % 1); puff(mx + (rnd(k, 4) - .5) * 150 * t, y - 10 - t * 95, 5 + t * 15 * (.5 + u), .95 * (1 - t * .6)); } }
  g.restore(); post([1, 1, 1], [], u * .35, f, clamp((f - 748) / 20)); hud(f);
}
function steam(f) { const v = keys(f, [[STEAM, 1], [DING, .97], [CLOSE, .74]]); drop(f, () => { hall(f, 32); fighters(f, 32, { x: TX, y: GY, pose: 'blink', sq: 0 }, { x: WX, y: GY, pose: 'blink', sq: 0 }); }); post(tone(42), [], v, f, 1 - seg(f, STEAM, STEAM + 14)); gauge(f, 4 + R(-44 * (1 - eo(seg(f, STEAM + 4, STEAM + 14))))); }
function close(f) {
  g.drawImage(HALL, 0, 0, 384, 180, -160 - F((f - CLOSE) / 12), -92, 768, 360); const a = f >= SMILE, bob = a ? F(f / 10) % 2 * 2 : 0, T = a ? 'smile' : between(f, 864, 868) || between(f, 876, 880) ? 'blink' : 'idle', Q = a ? 'smile' : between(f, 868, 872) || between(f, 882, 886) ? 'blink' : 'idle', s = eo(seg(f, SMILE, SMILE + 6)) * 5;
  spr('WHALE_' + Q, 142 - s, -2 + bob); spr('TOAD_' + T, -34 + s, 2 + (a ? 2 - bob : 0)); if (a) for (const [x, y, k] of [[134, 22, 0], [150, 12, 8], [166, 24, 16]]) { const t = ((f - SMILE + k) % 24) / 24; rect(x, y - t * 14, 3, 1, '#e8502a'); rect(x + 1 - (F(f / 6) % 2) * 2, y - 3 - t * 14, 3, 1, '#e8502a'); rect(x, y - 6 - t * 14, 3, 1, '#e8502a'); }
  post([1.06, 1, .9], [], keys(f, [[CLOSE, .7], [CLOSE + 24, .2, eo], [BATH - 12, .17], [BATH, 1]]), f); if (f < 890) gauge(f, 4 - R(44 * seg(f, 882, 890)));
}
// —— 큰 탕 ——
const POOLERS = [   // [그림, 화면 x, 수면 y, 잠기는 줄, 들어오는 프레임]  뒤쪽부터
  ['c_jujeonko', 8, 100, 38, 1010], ['c_udongmuneo', 58, 100, 40, 990], ['c_sikppangnyang', 202, 96, 47, 1000], ['c_gimbapgom', 252, 100, 36, 980], ['c_usanjwi', 104, 98, 41, 1020], ['c_pyeondulgi', 154, 98, 39, 970],
  ['c_danchubuk', -8, 134, 39, 980], ['c_yeonpirak', 40, 136, 40, 1000], ['toad_bath', 88, 138, 40, 0], ['whale_bath', 156, 138, 38, 0], ['c_tteugaedochi', 206, 138, 41, 990], ['c_subakbeolle', 258, 136, 41, 1010]];
function bath(f) {
  g.drawImage(POOL, 0, 0); const q = F(f / 5);
  for (let j = 0; j < 16; j++) { const y = 85 + j * 4 + (j * j >> 3); if (y > 152) break; for (let i = 0; i < 7; i++) { const x = ((rnd(j, i) * 360 + (j % 2 ? 1 : -1) * q * .8) % 340 + 340) % 340 - 14, l = 6 + 14 * rnd(i, j + 5) * (y / 130); rect(x, y, l, 1, rnd(i, j + 9) > .5 ? '#a8ece0' : '#3a9ca0'); } }
  for (const [n, x, wy, cut, a] of POOLERS) {
    if (n === 'c_danchubuk') { const px = 118 + F(Math.sin(f * .04) * 3), py = 74 + F(f / 14) % 2; spr('potboat', px, py, { clip: 121 }); rect(px + 10, 121, 48, 1, '#e8fffa'); }
    if (a && f < a - 8) continue; const d = f - a, by = a && d < 0 ? -((-d) ** 2) * 1.6 - (-d) * 4 : a && d < 14 ? [6, 9, 8, 5, 2, 0, -1, -1, 0, 0, 1, 1, 0, 0][d] : F((f + x) / 14) % 2, bl = (f + x * 3) % 90 < 3 && n[0] === 'c' ? 'b' + n.slice(1) : n, y = wy - cut + by;
    if (n === 'c_sikppangnyang') { spr(bl, x, y - 4, { clip: wy + 6 }); spr('tub', x, y + 6 - 4, { clip: wy + 6 }); } else if (a && d < 0) spr(bl, x, y); else spr(bl, x, y, { clip: wy });
    if (!a || d >= 0) { const w = 25 + F(f / 8 + x) % 2 * 2, c = x + (n === 'whale_bath' ? 31 : 34), yy = n === 'c_sikppangnyang' ? wy + 6 : wy; rect(c - w, yy, w * 2, 1, '#e8fffa'); rect(c - w - 4, yy + 2, w * 2 + 8, 1, '#8fe0d4'); }
    if (a) { splash(f, a, x + 34, wy, 16, 2.7, ['#ffffff', '#a8ece0', '#4fbcb6'], x, .34, 15); }
  }
   for (let i = 0; i < 9; i++) { const p = 60, c = F((f + i * 13) / p), t = ((f + i * 13) % p) / p; puff(rnd(i, c) * W, 118 - t * 62, 6 + t * 12, .42 * Math.sin(t * Math.PI)); }
  post([1.06, 1, .9], [], keys(f, [[BATH, 1], [BATH + 16, .16, eo], [END, .16]]), f);
  if (f > END - 14) { const k = seg(f, END - 14, END - 2); g.fillStyle = '#0e0a14'; for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (bay(x, y) < k) g.fillRect(x, y, 1, 1); }
}
function render(t) {
  const f = clamp(R(t * FPS), 0, END - 1); g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  (f < VS ? intro : f < FIGHT ? versus : f < EYES ? fight : f < CLASH ? eyes : f < STEAM ? clash : f < CLOSE ? steam : f < BATH ? close : bath)(f); if (f < END - 14) dialog(f); out.drawImage(cv, 0, 0, 1920, 1080);
}

// —— 소리 목록 ——
for (const a of [0, 48]) for (let i = 0; i < 17; i += 2) ev(a + i * 2, 'chatter'); [8, 38, 68].forEach(a => ev(a, 'drip')); for (let i = 62; i < 78; i += 3) ev(i, 'rattle'); ev(78, 'door'); ev(90, 'hop'); ev(104, 'land'); ev(VS, 'versus'); ev(VS + 7, 'slam'); ev(131, 'sign'); ev(FIGHT, 'hud');
LINES.forEach(([a, , who, s]) => { ev(a, 'box'); [...s].forEach((c, i) => c.trim() && ev(a + 3 + Math.ceil((i + 1) * 1.6), 'blip', { who })); }); [...'개운함+42'].forEach((c, i) => ev(1032 + Math.ceil((i + 1) * 1.6), 'blip', { who: 4 }));
ev(220, 'charge', { d: 12 }); ev(232, 'hop'); ev(236, 'jet', { d: 28 }); ev(252, 'hit', { who: 2 }); ev(254, 'splash'); ev(256, 'hiss', { d: 30 }); ev(312, 'charge', { d: 10 }); ev(322, 'hop'); ev(326, 'spin', { d: 52 }); ev(345, 'hit', { who: 1 }); ev(345, 'crack'); ev(346, 'splash'); ev(378, 'catch'); [382, 387, 392].forEach(a => ev(a, 'crunch'));
for (let i = 0; i < 7; i++) { ev(410 + i * 2, 'bubble', { i }); ev(436 + i * 2, 'popb', { i }); } ev(436, 'hit', { who: 2, soft: 1 }); ev(466, 'charge', { d: 14 }); ev(480, 'fire', { d: 28 }); ev(490, 'hit', { who: 1 }); ev(492, 'hiss', { d: 26 });
HITS.forEach((a, i) => { ev(a, 'clash', { i }); }); ev(EYES, 'strip', { i: 0 }); ev(EYES + 12, 'strip', { i: 1 }); ev(640, 'glint'); ev(650, 'glint'); ev(HUSH, 'hush'); ev(CLASH, 'beam', { d: STEAM - CLASH }); ev(STEAM, 'white'); ev(784, 'drip'); ev(DING, 'ding'); ev(SMILE, 'smile'); ev(BATH, 'bath'); [...new Set(POOLERS.map(p => p[4]).filter(Boolean))].sort().forEach((a, i) => ev(a, 'plunge', { i }));
{ let last = temp(0); for (let f = 200; f < STEAM; f++) { const T = temp(f); if (F(T) !== F(last)) ev(f, 'deg', { up: T > last, T: F(T) }); last = T; } }
const box = (id, text, x, y, w, h, pass) => ({ id, text, x0: x * 6, y0: y * 6, x1: (x + w) * 6, y1: (y + h) * 6, pass });
window.TEXTS = t => { const f = R(t * FPS), o = []; LINES.forEach(([a, b, , s], i) => { if (f >= a + 4 && f < Math.min(b - 3, END - 14)) o.push(box('line' + i, s, 24, 148, 260, 24)); }); f >= 1032 && f < END - 14 && o.push(box('gain', '개운함 +42', 214, 148, 80, 24)); if (f >= 132 && f < FIGHT) o.push(box('title', '탕 속의 한판', 80, 132, 160, 32)); if (f >= FIGHT + 10 && f < EYES) { o.push(box('n1', '솥꺼비', 14, 10, 60, 14, true), box('n2', '욕조고래', 232, 10, 60, 14, true)); } return o; };
Object.assign(window, { render, DUR, EV: EV.sort((a, b) => a.t - b.t), READY: true });
