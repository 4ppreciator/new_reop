// 스틱맨 뼈대: 손발 위치만 주면 팔꿈치·무릎은 자동(IK), 표정은 눈·눈썹·입 조합
import { C, E, lerp, clamp, ink, oval, line, rect, rnd, trace, boil } from './kit.js';
const R = 70, TORSO = 112, ARM = 66, LEG = 62;

function ik(ax, ay, bx, by, l, dir) {
  let dx = bx - ax, dy = by - ay, d = Math.hypot(dx, dy) || 1; const m = l * 2 - .5;
  if (d > m) { bx = ax + dx / d * m; by = ay + dy / d * m; dx = bx - ax; dy = by - ay; d = m; }
  const h = Math.sqrt(Math.max(0, l * l - d * d / 4));
  return [[ax, ay], [(ax + bx) / 2 - dy / d * h * dir, (ay + by) / 2 + dx / d * h * dir], [bx, by]];
}
const limb = ([a, b, c]) => [a, [lerp(a[0], b[0], .8), lerp(a[1], b[1], .8)], [lerp(b[0], c[0], .2), lerp(b[1], c[1], .2)], c];

export function face(ctx, f, t, ch, L) {
  const { eye = 'dot', mouth = 'flat', look = [0, 0], turn = 0, brow = null, browY = 0, sweat = 0, blush = 0, gloom = 0, bags = 0, vein = 0 } = f;
  const fx = turn * 27, sq = 1 - Math.abs(turn) * .16, ey = -2, ex = 25 * sq, w = 6;
  const eyes = [[-ex + fx, turn < 0 ? .86 : 1], [ex + fx, turn > 0 ? .86 : 1]];
  if (gloom > 0) { ctx.save(); ctx.globalAlpha *= gloom; for (let i = 0; i < 6; i++) line(ctx, -34 + i * 13 + fx * .5, -58 + Math.abs(i - 2.5) * 4, -34 + i * 13 + fx * .5, -30 + (i % 2) * 7, { w: 3.5, color: '#6B7391', seed: 60 + i, amp: .6 }); ctx.restore(); }
  if (blush) for (const [x] of eyes) { ctx.save(); ctx.globalAlpha *= blush * .55; ctx.fillStyle = '#FF6B5E'; ctx.beginPath(); ctx.ellipse(x * 1.35, 20, 12, 7, 0, 0, 7); ctx.fill(); ctx.restore(); }
  eyes.forEach(([x, k], i) => {
    const sd = 30 + i, side = i ? 1 : -1, [lx, ly] = look;
    if (bags) for (let b = 0; b < 2; b++) ink(ctx, [[x - 13, ey + 15 + b * 7], [x, ey + 20 + b * 7], [x + 13, ey + 15 + b * 7]], { w: 3, color: '#7C7F92', seed: sd + 9 + b, amp: .6 });
    if (eye === 'dot') { ctx.fillStyle = L; ctx.beginPath(); ctx.ellipse(x + lx * 7, ey + ly * 6, 7.5 * k, 10.5, 0, 0, 7); ctx.fill(); }
    else if (eye === 'happy') ink(ctx, [[x - 13 * k, ey + 6], [x, ey - 12], [x + 13 * k, ey + 6]], { w: 7, color: L, seed: sd, amp: .8 });
    else if (eye === 'closed') ink(ctx, [[x - 12 * k, ey], [x, ey + 6], [x + 12 * k, ey]], { w: 6.5, color: L, seed: sd, amp: .8 });
    else if (eye === 'x') { line(ctx, x - 10, ey - 10, x + 10, ey + 10, { w: 6, color: L, seed: sd }); line(ctx, x + 10, ey - 10, x - 10, ey + 10, { w: 6, color: L, seed: sd + 3 }); }
    else if (eye === 'wide' || eye === 'tiny') {
      const big = eye === 'tiny' ? 1.1 : 1; oval(ctx, x, ey - 2, 16 * k * big, 19 * big, { w: 5, color: L, fill: '#FFF', seed: sd, amp: .8 });
      ctx.fillStyle = L; ctx.beginPath(); ctx.arc(x + lx * 7 * k, ey - 2 + ly * 8, eye === 'tiny' ? 3.6 : 7, 0, 7); ctx.fill();
    } else if (eye === 'glare' || eye === 'half') {   // 반쯤 감긴 눈 / 노려보는 눈
      const lid = eye === 'glare' ? -4 : -2, rx = 17 * k;
      ctx.save();
      const yl = ey + lid - 7 * (eye === 'glare' ? (side < 0 ? 1 : -1) : 0), yr = ey + lid + 7 * (eye === 'glare' ? (side < 0 ? 1 : -1) : 0);
      ctx.beginPath(); ctx.moveTo(x - rx, yl); ctx.lineTo(x + rx, yr); ctx.quadraticCurveTo(x + rx, ey + 17, x, ey + 17); ctx.quadraticCurveTo(x - rx, ey + 17, x - rx, yl); ctx.closePath();
      ctx.fillStyle = '#FFF'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = f.pupil || L; ctx.beginPath(); ctx.arc(x + lx * 10 * k, ey + 5 + ly * 5, 6.5, 0, 7); ctx.fill(); ctx.restore();
      ctx.strokeStyle = L; ctx.lineWidth = 4.5; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
      line(ctx, x - rx - 3, yl, x + rx + 3, yr, { w: 7.5, color: L, seed: sd, amp: .7 });
    }
    if (brow !== null) { const by = ey - 30 - browY, a = brow * 9 * side; line(ctx, x - 14 * k, by - a, x + 14 * k, by + a, { w: 6.5, color: L, seed: sd + 5, amp: .8 }); }
  });
  const mx = fx * 1.05, my = 31;
  const M = {
    flat: () => line(ctx, mx - 14, my, mx + 14, my, { w: 6.5, color: L, seed: 41, amp: .8 }),
    smile: () => ink(ctx, [[mx - 20, my - 5], [mx, my + 11], [mx + 20, my - 5]], { w: 6.5, color: L, seed: 41, amp: .8 }),
    frown: () => ink(ctx, [[mx - 17, my + 7], [mx, my - 7], [mx + 17, my + 7]], { w: 6.5, color: L, seed: 41, amp: .8 }),
    side: () => ink(ctx, [[mx - 14, my + 2], [mx + 4, my + 3], [mx + 18, my - 6]], { w: 6.5, color: L, seed: 41, amp: .8 }),
    wavy: () => ink(ctx, [[mx - 24, my], [mx - 14, my - 8], [mx - 5, my + 7], [mx + 5, my - 8], [mx + 14, my + 7], [mx + 24, my - 2]], { w: 6, color: L, seed: 41, amp: 1.4 }),
    o: () => oval(ctx, mx, my + 2, 8, 10, { w: 6, color: L, fill: '#5B2024', seed: 41, amp: .7, n: 9 }),
    grin: () => { trace(ctx, [[mx - 25, my - 9], [mx, my - 6], [mx + 25, my - 9], [mx + 17, my + 12], [mx, my + 18], [mx - 17, my + 12]], { seed: 41, closed: true, amp: .8 }); ctx.fillStyle = '#5B2024'; ctx.fill(); ctx.save(); ctx.clip(); ctx.fillStyle = '#FFF'; ctx.fillRect(mx - 26, my - 12, 52, 10); ctx.fillStyle = '#F0685F'; ctx.beginPath(); ctx.ellipse(mx, my + 17, 14, 8, 0, 0, 7); ctx.fill(); ctx.restore(); trace(ctx, [[mx - 25, my - 9], [mx, my - 6], [mx + 25, my - 9], [mx + 17, my + 12], [mx, my + 18], [mx - 17, my + 12]], { seed: 41, closed: true, amp: .8 }); ctx.strokeStyle = L; ctx.lineWidth = 6; ctx.stroke(); },
    stiff: () => { rect(ctx, mx - 25, my - 8, 50, 17, { r: 7, w: 5.5, color: L, fill: '#FFF', seed: 41, amp: .8 }); for (let i = -1; i < 2; i++) line(ctx, mx + i * 13, my - 7, mx + i * 13, my + 8, { w: 3, color: L, seed: 45 + i, amp: .5 }); },
  };
  if (typeof mouth === 'number') {   // 0~1: 말하는 입
    if (mouth < .12) M[f.rest || 'flat'](); else oval(ctx, mx, my + 2, 13 + mouth * 5, 4 + mouth * 15, { w: 5.5, color: L, fill: '#5B2024', seed: 41, amp: .7, n: 10 });
  } else M[mouth]();
  if (sweat > 0) for (let i = 0; i < Math.ceil(sweat * 3); i++) {
    const q = ((t * .9 + i * .37) % 1), sx = [58, -56, 40][i], sy = -46 + q * 62; ctx.save(); ctx.globalAlpha *= clamp((1 - q) * 3) * clamp(q * 6);
    ctx.fillStyle = '#7CCBF5'; ctx.strokeStyle = L; ctx.lineWidth = 3.5; ctx.beginPath(); ctx.moveTo(sx, sy - 13); ctx.quadraticCurveTo(sx + 11, sy + 5, sx, sy + 9); ctx.quadraticCurveTo(sx - 11, sy + 5, sx, sy - 13); ctx.fill(); ctx.stroke(); ctx.restore();
  }
  if (vein) { ctx.save(); ctx.translate(44, -44); ctx.scale(vein, vein); for (let i = 0; i < 4; i++) { ctx.rotate(Math.PI / 2); ink(ctx, [[5, 15], [6, 6], [15, 5]], { w: 5.5, color: C.red, seed: 80 + i, amp: .6 }); } ctx.restore(); }
}

const HAIR = {
  leader(ctx, L, tn, sw, D) {
    ink(ctx, [[-tn * 40 - 20, -58], [-tn * 50 - 66, -84 + sw], [-tn * 50 - 92, -46 + sw * 1.5], [-tn * 50 - 84, -8 + sw * 2]], { w: 11, color: L, seed: 21 });
    ink(ctx, [[-52, -47], [-30, -68], [6, -73], [38, -60], [56, -40]], { w: 13, color: L, seed: 22 });
    ink(ctx, [[-4 + tn * 14, -70], [-16 + tn * 16, -52], [-34 + tn * 14, -40]], { w: 8, color: D, seed: 23 }); ink(ctx, [[-2 + tn * 14, -70], [16 + tn * 16, -50], [38 + tn * 10, -42]], { w: 8, color: D, seed: 24 });
  },
  glasses(ctx, L, tn) {
    for (let i = 0; i < 5; i++) ink(ctx, [[-34 + i * 17, -60 - (2 - Math.abs(i - 2)) * 5], [-38 + i * 19, -84 - (i % 2) * 10], [-30 + i * 20, -92 - (i % 2) * 12]], { w: 8, color: L, seed: 25 + i });
  },
  curly(ctx, L, tn, sw, D) {
    const p = []; for (let i = 0; i < 13; i++) { const a = Math.PI * (1.02 + i / 12 * .96); p.push([Math.cos(a) * (R + (i % 2 ? 24 : 2)), Math.sin(a) * (R + (i % 2 ? 24 : 2)) * 1.02]); }
    ink(ctx, p, { w: 9, color: L, seed: 28 }); ink(ctx, p.slice(2, 11).map(([x, y]) => [x * .8, y * .78]), { w: 7, color: D, seed: 29 });
  },
  troll(ctx, L, tn, sw) { ink(ctx, [[-4, -68], [-10, -96], [14 + sw, -112], [30 + sw * 1.4, -96]], { w: 9, color: L, seed: 26 }); ink(ctx, [[6, -69], [10, -88], [28 + sw, -88]], { w: 7, color: L, seed: 27 }); },
  prof(ctx, L, tn) {
    for (const s of [-1, 1]) { ink(ctx, [[s * 62, -34], [s * 84, -30], [s * 74, -14], [s * 90, -4], [s * 72, 8]], { w: 8, color: L, seed: 31 + s }); }
    ink(ctx, [[-10, -70], [2, -84], [18, -78]], { w: 5, color: L, seed: 33 });
    ink(ctx, [[-24 + tn * 28, 22], [-10 + tn * 28, 14], [tn * 28, 20], [10 + tn * 28, 14], [24 + tn * 28, 22]], { w: 9, color: L, seed: 34 });
  },
};
function glasses(ctx, tn, L, glint) {
  const f = tn * 27, sq = 1 - Math.abs(tn) * .16;
  for (const s of [-1, 1]) { ctx.save(); ctx.globalAlpha *= glint ? 1 : 1; oval(ctx, s * 25 * sq + f, -2, 21, 21, { w: 5, color: L, seed: 36 + s, amp: .8, fill: glint ? 'rgba(255,255,255,.93)' : null }); ctx.restore(); if (glint) line(ctx, s * 25 * sq + f - 7, 5, s * 25 * sq + f + 6, -10, { w: 4, color: '#9BB7D4', seed: 70 }); }
  line(ctx, -4 * sq + f, -4, 4 * sq + f, -4, { w: 5, color: L, seed: 39, amp: .5 });
}
// 스노클 마스크: up=1 이마 위, up=0 눈 위
export function snorkel(ctx, up, tn, L) {
  const y = lerp(-2, -56, up), f = tn * 24;
  ink(ctx, [[-68, y + 4], [f - 40, y]], { w: 9, color: C.maskDark, seed: 90 }); ink(ctx, [[68, y + 4], [f + 40, y]], { w: 9, color: C.maskDark, seed: 91 });
  ink(ctx, [[60, lerp(40, -8, up)], [80, lerp(34, -16, up)], [84, y - 30], [84, y - 92]], { w: 15, color: L, seed: 92 }); ink(ctx, [[60, lerp(40, -8, up)], [80, lerp(34, -16, up)], [84, y - 30], [84, y - 92]], { w: 7, color: C.mask, seed: 92 });
  line(ctx, 84, y - 92, 84, y - 76, { w: 9, color: C.red, seed: 93, amp: .4 });
  rect(ctx, f - 48, y - 25, 96, 48, { r: 21, w: 7, color: L, fill: up > .5 ? 'rgba(160,228,238,.95)' : 'rgba(160,228,238,.42)', seed: 94, amp: .9 });
  rect(ctx, f - 40, y - 18, 80, 34, { r: 15, w: 5, color: C.mask, seed: 95, amp: .6 });
  line(ctx, f - 26, y + 4, f - 15, y - 10, { w: 5, color: '#FFF', seed: 96, amp: .4 });
}

/* p = { x, y(바닥), s, lean, crouch, sit, handL, handR, footL, footR, headRot, headDx, headDy, sq, flip, face:{} }
   손은 어깨 기준, 발은 바닥 기준 좌표 */
export function stick(ctx, who, p, t, o = {}) {
  const L = o.line || C.ink, fill = o.head || (who === 'troll' ? C.troll : '#FFFFFF'), s = p.s || 1, w = o.w || 10.5;
  ctx.save(); ctx.translate(p.x, p.y); ctx.scale(s * (p.flip ? -1 : 1), s); if (p.rot) ctx.rotate(p.rot);
  const br = Math.sin(t * 2.3 + (p.x || 0)) * 1.6, legH = LEG * 2 * .97, hy = -legH + (p.crouch || 0), lean = p.lean || 0, sq = p.sq || 0;
  const hip = [p.hipDx || 0, hy], T = TORSO * (1 - sq * .25), nk = [hip[0] + Math.sin(lean) * T, hip[1] - Math.cos(lean) * T + br];
  const sh = [lerp(hip[0], nk[0], .8), lerp(hip[1], nk[1], .8)];
  const legs = () => {
    const fl = p.footL || [-24, 0], fr = p.footR || [24, 0];
    ink(ctx, limb(ik(...hip, ...fl, LEG, p.kneeL ?? 1)), { w, color: L, seed: 2 }); ink(ctx, limb(ik(...hip, ...fr, LEG, p.kneeR ?? -1)), { w, color: L, seed: 3 });
  };
  const arm = (h, d, sd, dir) => { const j = ik(...sh, sh[0] + h[0], sh[1] + h[1], ARM, dir); ink(ctx, limb(j), { w, color: L, seed: sd }); return j[2]; };
  const hl = p.handL || [-34, 112], hr = p.handR || [34, 112];
  if (!p.noLegs) legs();
  const front = p.armsFront !== false; let a, b;
  if (!front) { a = arm(hl, -1, 4, p.elbL ?? 1); b = arm(hr, 1, 5, p.elbR ?? -1); }
  ink(ctx, [hip, [lerp(hip[0], nk[0], .5) - lean * 14, lerp(hip[1], nk[1], .5)], nk], { w, color: L, seed: 1 });
  if (who === 'troll' && !p.noLegs) { ctx.save(); ctx.translate(hip[0], hip[1]); trace(ctx, [[-15, -26], [15, -26], [27, 20], [4, 22], [0, 8], [-4, 22], [-27, 20]], { closed: true, seed: 7 }); ctx.fillStyle = C.mask; ctx.fill(); ctx.strokeStyle = L; ctx.lineWidth = 6; ctx.stroke(); ctx.restore(); }
  const f = p.face || {}, tn = f.turn || 0, hx = nk[0] + (p.headDx || 0), hY = nk[1] - R * .93 + (p.headDy || 0);
  ctx.save(); ctx.translate(hx, hY); ctx.rotate((p.headRot || 0) + lean * .35); ctx.scale(1 + sq * .22, 1 - sq * .22);
  const sw = Math.sin(t * 3.1) * 3 + (p.sway || 0);
  oval(ctx, 0, 0, R, R * .97, { w, color: L, fill, seed: 11, n: 16 });
  if (o.under) o.under(ctx);
  if (!f.hide) face(ctx, f, t, who, o.faceLine || C.ink);
  if (who === 'glasses' || who === 'prof') glasses(ctx, tn, o.faceLine || C.ink, f.glint);
  HAIR[who]?.(ctx, L, tn, sw, o.faceLine || C.ink);
  if (p.mask !== undefined) snorkel(ctx, p.mask, tn, L);
  if (o.onHead) o.onHead(ctx, R);
  ctx.restore();
  if (front) { a = arm(hl, -1, 4, p.elbL ?? 1); b = arm(hr, 1, 5, p.elbR ?? -1); }
  if (o.hands) o.hands(ctx, a, b);
  ctx.restore();
  const fl = p.flip ? -1 : 1;
  return { head: [p.x + hx * s * fl, p.y + hY * s], L: [p.x + a[0] * s * fl, p.y + a[1] * s], R: [p.x + b[0] * s * fl, p.y + b[1] * s], r: R * s };
}
// 시선 가시: from → to 로 날아가 꽂히고 파르르 떨림
export function needle(ctx, t, t0, from, to, { len = 120, color = C.red, w = 9, fly = .16, sd = 1 } = {}) {
  if (t < t0) return; const k = clamp((t - t0) / fly), a = Math.atan2(to[1] - from[1], to[0] - from[0]);
  const q = t > t0 + fly ? Math.sin((t - t0 - fly) * 70) * Math.exp(-(t - t0 - fly) * 9) * .22 : 0, e = E.in(k) * .9 + k * .1;
  const x = lerp(from[0], to[0], e), y = lerp(from[1], to[1], e);
  ctx.save(); ctx.translate(x, y); ctx.rotate(a + q);
  if (k < 1) { ctx.globalAlpha *= .45; line(ctx, -len * 2.6, 0, -len, 0, { w: w * .4, color, seed: sd, amp: .5 }); ctx.globalAlpha /= .45; }
  ctx.beginPath(); ctx.moveTo(10, 0); ctx.lineTo(-len, -w); ctx.lineTo(-len * .92, 0); ctx.lineTo(-len, w); ctx.closePath(); ctx.fillStyle = color; ctx.fill(); ctx.restore();
}
