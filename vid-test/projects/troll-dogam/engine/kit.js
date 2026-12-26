// 공통 도구: 색, 난수, 이징, 손그림 선, 글자, 말풍선, 카메라
export const W = 1080, H = 1920, FPS = 30;
export const C = {
  paper: '#FBF8F1', ink: '#1A1A1F', night: '#14172B', nightLine: '#EDEFFB',
  troll: '#FF9A2E', pale: '#D5DCE6', mask: '#27B3C4', maskDark: '#12818F',
  red: '#E5322D', water: '#5DB7EA', deep: '#12365F', gray: '#A9A7A0', soft: '#E9E4D8', yellow: '#FFD84D',
};
export const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a, b, k) => a + (b - a) * k;
export const E = {
  lin: k => k, in: k => k * k * k, out: k => 1 - (1 - k) ** 3, io: k => k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2,
  back: k => 1 + 2.70158 * (k - 1) ** 3 + 1.70158 * (k - 1) ** 2,
  elastic: k => k <= 0 ? 0 : k >= 1 ? 1 : 2 ** (-9 * k) * Math.sin((k * 9 - .75) * 2.0944) + 1,
};
export const prog = (t, a, b, e = E.io) => e(clamp((t - a) / (b - a)));
// 키프레임: key(t, [[시각, 값, 이징?], ...])
export function key(t, ks) {
  if (t <= ks[0][0]) return ks[0][1];
  for (let i = 1; i < ks.length; i++) if (t < ks[i][0]) {
    const [t0, a] = ks[i - 1], [t1, b, e = E.io] = ks[i], k = e((t - t0) / (t1 - t0));
    return Array.isArray(a) ? a.map((v, j) => lerp(v, b[j], k)) : lerp(a, b, k);
  }
  return ks.at(-1)[1];
}
export const step = (t, ks) => { let v = ks[0][1]; for (const [a, b] of ks) if (t >= a) v = b; return v; };
export const rnd = n => { const x = Math.sin(n * 127.1 + 311.7) * 43758.5453; return x - Math.floor(x); };
export const mix = (c1, c2, k) => {
  const p = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), a = p(c1), b = p(c2);
  return '#' + a.map((v, i) => Math.round(lerp(v, b[i], clamp(k))).toString(16).padStart(2, '0')).join('');
};

// ── 손그림 선: 초당 8번 다시 그린 듯 살짝 떨림 ─────────────────────
export const boil = { n: 0, amp: 1.7 };
const jit = (seed, i, a) => (rnd(seed * 13.7 + i * 7.3 + boil.n * 91.1) - .5) * 2 * a;
export function trace(ctx, pts, { seed = 1, closed = false, amp = boil.amp } = {}) {
  const p = pts.map(([x, y], i) => [x + jit(seed, i, amp), y + jit(seed + 50, i, amp)]), n = p.length;
  ctx.beginPath();
  if (closed) {
    ctx.moveTo((p[n - 1][0] + p[0][0]) / 2, (p[n - 1][1] + p[0][1]) / 2);
    for (let i = 0; i < n; i++) { const q = p[(i + 1) % n]; ctx.quadraticCurveTo(p[i][0], p[i][1], (p[i][0] + q[0]) / 2, (p[i][1] + q[1]) / 2); }
    ctx.closePath();
  } else {
    ctx.moveTo(...p[0]);
    if (n === 2) ctx.lineTo(...p[1]);
    else { for (let i = 1; i < n - 1; i++) { const ex = i === n - 2 ? p[n - 1] : [(p[i][0] + p[i + 1][0]) / 2, (p[i][1] + p[i + 1][1]) / 2]; ctx.quadraticCurveTo(p[i][0], p[i][1], ex[0], ex[1]); } }
  }
}
export function ink(ctx, pts, o = {}) {
  trace(ctx, pts, o);
  if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
  if (o.color !== null) { ctx.strokeStyle = o.color || C.ink; ctx.lineWidth = o.w || 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.stroke(); }
}
// 직선도 중간점을 넣어 손맛을 줌
export function line(ctx, x1, y1, x2, y2, o = {}) {
  const n = Math.max(2, Math.round(Math.hypot(x2 - x1, y2 - y1) / 90)), pts = [];
  for (let i = 0; i <= n; i++) pts.push([lerp(x1, x2, i / n), lerp(y1, y2, i / n)]);
  ink(ctx, pts, o);
}
export function oval(ctx, x, y, rx, ry, o = {}) {
  const n = o.n || 14, pts = [];
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + .3; pts.push([x + Math.cos(a) * rx * 1.03, y + Math.sin(a) * ry * 1.03]); }
  ink(ctx, pts, { ...o, closed: true });
}
export function rect(ctx, x, y, w, h, o = {}) {
  const r = o.r ?? 10, j = k => jit(o.seed || 3, k, o.amp ?? boil.amp);
  ctx.beginPath(); ctx.moveTo(x + r + j(1), y + j(2));
  ctx.lineTo(x + w - r + j(3), y + j(4)); ctx.quadraticCurveTo(x + w, y, x + w + j(5), y + r);
  ctx.lineTo(x + w + j(6), y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h + j(7));
  ctx.lineTo(x + r + j(8), y + h + j(9)); ctx.quadraticCurveTo(x, y + h, x + j(10), y + h - r);
  ctx.lineTo(x + j(11), y + r); ctx.quadraticCurveTo(x, y, x + r + j(1), y + j(2)); ctx.closePath();
  if (o.fill) { ctx.fillStyle = o.fill; ctx.fill(); }
  if (o.color !== null) { ctx.strokeStyle = o.color || C.ink; ctx.lineWidth = o.w || 8; ctx.lineJoin = 'round'; ctx.stroke(); }
}

// ── 글자 ─────────────────────────────────────────────
export const F = { main: 'Jua', hand: 'Gaegu', fat: 'BlackHanSans' };
export function text(ctx, s, x, y, { size = 60, font = F.main, color = C.ink, align = 'center', stroke, sw = 14, rot = 0, sc = 1, alpha = 1 } = {}) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.scale(sc, sc); ctx.globalAlpha *= alpha;
  ctx.font = `${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = sw; ctx.lineJoin = 'round'; ctx.strokeText(s, 0, 0); }
  ctx.fillStyle = color; ctx.fillText(s, 0, 0); ctx.restore();
}
export const measure = (ctx, s, size, font = F.main) => { ctx.save(); ctx.font = `${size}px ${font}`; const w = ctx.measureText(s).width; ctx.restore(); return w; };
// 색 구절이 섞인 한 줄: parts = [['글자', 색?], ...]
export function rich(ctx, parts, x, y, { size = 60, font = F.main, color = C.ink, stroke, sw = 14 } = {}) {
  const ws = parts.map(p => measure(ctx, p[0], size, font)); let cx = x - ws.reduce((a, b) => a + b, 0) / 2;
  if (stroke) { let sx = cx; parts.forEach((p, i) => { text(ctx, p[0], sx, y, { size, font, color: stroke, stroke, sw, align: 'left' }); sx += ws[i]; }); }
  parts.forEach((p, i) => { text(ctx, p[0], cx, y, { size, font, color: p[1] || color, align: 'left' }); cx += ws[i]; });
}
// 내레이션 자막 (화면 위쪽 고정)
export function narr(ctx, t, t0, t1, lines, { y = 330, dark = false, size = 70 } = {}) {
  if (t < t0 || t > t1) return;
  const k = E.back(clamp((t - t0) / .22)), a = clamp((t - t0) / .1) * clamp((t1 - t) / .12);
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(W / 2, y); ctx.scale(lerp(.86, 1, k), lerp(.86, 1, k));
  lines.forEach((p, i) => rich(ctx, p, 0, (i - (lines.length - 1) / 2) * size * 1.22, { size, color: dark ? '#FFFFFF' : C.ink, stroke: dark ? C.night : C.paper, sw: 20 }));
  ctx.restore();
}
// 말풍선: (x,y)=풍선 중심, tip=꼬리 끝
export function bubble(ctx, t, t0, t1, s, x, y, tip, { size = 58, fill = '#FFFFFF', color = C.ink, line: lc = C.ink, pad = 36, seed = 9, shake = 0 } = {}) {
  if (t < t0 || t > t1) return;
  const ls = Array.isArray(s) ? s : [s], w = Math.max(...ls.map(l => measure(ctx, l, size))) + pad * 2, h = ls.length * size * 1.18 + pad * 1.35;
  const k = E.back(clamp((t - t0) / .2)), a = clamp((t1 - t) / .1);
  const sx = shake ? (rnd(Math.floor(t * 30)) - .5) * shake : 0, sy = shake ? (rnd(Math.floor(t * 30) + 9) - .5) * shake : 0;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(tip[0], tip[1]); ctx.scale(k, k); ctx.translate(-tip[0] + sx, -tip[1] + sy);
  const dx = clamp(tip[0] - x, -w / 2 + 60, w / 2 - 60), up = tip[1] < y, by = up ? y - h / 2 : y + h / 2;
  rect(ctx, x - w / 2, y - h / 2, w, h, { fill, r: 38, w: 8, color: lc, seed });
  ctx.beginPath(); ctx.moveTo(x + dx - 24, by + (up ? 7 : -7)); ctx.lineTo(tip[0], tip[1]); ctx.lineTo(x + dx + 24, by + (up ? 7 : -7)); ctx.fillStyle = fill; ctx.fill();
  ctx.beginPath(); ctx.moveTo(x + dx - 25, by); ctx.lineTo(tip[0], tip[1]); ctx.lineTo(x + dx + 25, by); ctx.strokeStyle = lc; ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  ls.forEach((l, i) => text(ctx, l, x, y + (i - (ls.length - 1) / 2) * size * 1.18 + 3, { size, color }));
  ctx.restore();
}
// 카메라: (x,y)를 화면 중앙에 두고 z배 확대
export function cam(ctx, { x = W / 2, y = H / 2, z = 1, rot = 0, shake = 0, t = 0 }, fn) {
  ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(rot); ctx.scale(z, z);
  ctx.translate(-x + (rnd(Math.floor(t * 30) + 1) - .5) * shake, -y + (rnd(Math.floor(t * 30) + 77) - .5) * shake); fn(); ctx.restore();
}
export const impulse = (t, t0, d = .35, a = 40) => t < t0 || t > t0 + d ? 0 : a * (1 - (t - t0) / d) ** 2;
