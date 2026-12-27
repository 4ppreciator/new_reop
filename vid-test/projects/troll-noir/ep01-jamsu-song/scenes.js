// 트롤 #01 음악판: 원래 장면을 노래의 박자에 맞춰 다시 배열하고, 드롭에서는 F 돌판 위의 춤을 새로 그린다
import { readFileSync } from 'node:fs';
import { C, E, P, W, clamp, lerp, tw, prog, hit, rnd, mixp, pose, figure, glow, cone } from '../engine/noir.js';
import * as base from '../ep01-jamsu/scenes.js';
const Q = JSON.parse(readFileSync(new URL('./timing.json', import.meta.url))), BEAT = 60 / Q.bpm, SH = 380;
export const DUR = Q.dur;
const beat = T => (T - Q.off) / BEAT;                    // 영상 시각 → 몇 번째 박
const warp = n => { const a = Q.anchors; let i = 1; while (i < a.length - 1 && n > a[i][0]) i++; const [n0, t0] = a[i - 1], [n1, t1] = a[i]; return t0 + (n - n0) / (n1 - n0) * (t1 - t0); };
const KICKS = Object.entries(Q.kicks16).flatMap(([b, qs]) => qs.map(q => [+b + q / 4, q === 0 ? 1 : .8])), ST = Q.stomps, IN = 69, OUT = 85;
export const blur = T => { const n = beat(T); return [[-.3, -.02], [11.1, 11.95], [63.2, 63.95], [68.4, 68.95], [84.5, 84.95]].some(([a, b]) => n > a && n < b) ? 5 : 1; };

// 드롭의 도약: 킥과 킥 사이를 포물선으로 뛰어올랐다가 킥에 맞춰 내리찍는다
const jump = n => { if (n < IN || n >= OUT) return { u: 0, k: 0, i: -1, gap: .75 }; let i = 0; while (n >= ST[i + 1]) i++; const gap = ST[i + 1] - ST[i], u = (n - ST[i]) / gap; return { u, i, gap, k: 4 * u * (1 - u) * (gap < 1.6 ? clamp(gap / .75, .55, 1.4) : 2.0) }; };
// 점프스타일: 앞차기 → 뒤차기를 발 바꿔 가며
const STEP = [pose({ lean: -13, head: 8, ns: -40, ne: 34, fs: 46, fe: 58, nh: 76, nk: 3, fh: -4, fk: 12 }), pose({ lean: 12, head: -4, ns: 48, ne: 58, fs: -36, fe: 26, nh: -40, nk: 66, fh: 9, fk: 12 }), pose({ lean: -13, head: 8, ns: 46, ne: 58, fs: -40, fe: 34, nh: -4, nk: 12, fh: 76, fk: 3 }), pose({ lean: 12, head: -4, ns: -36, ne: 26, fs: 48, fe: 58, nh: 9, nk: 12, fh: -40, fk: 66 })];
const FALL = pose({ lean: 3, head: 6, ns: 152, ne: 16, fs: 204, fe: -14, nh: 26, nk: 44, fh: -12, fk: 40 }), SQUAT = pose({ ...P.crouch, lean: 24, ns: -34, fs: -46 });
const X = [-312, 0, 312];

export function draw(c, T) {
  const n = beat(T), t = warp(n), J = jump(n); let p = 0; for (const [k, s] of KICKS) if (n >= k) p = Math.max(p, s * Math.exp(-(n - k) / .3)); for (const k of ST) if (n >= k) p = Math.max(p, Math.exp(-(n - k) / .3));
  const landed = Q.land.reduce((a, l) => a + hit(n, l, .35), 0), end = n >= OUT;
  base.draw(c, t, {
    p: n < 44 ? p : 0,
    lift: n >= 12 && n < 38 ? -17 * p : n >= IN && n < OUT ? 34 * J.k : -26 * landed,
    hop: q => n < IN || end ? 0 : 34 * q.s * (.6 + .8 * q.d) * 4 * clamp(J.u * (1 + q.d * .2)) * (1 - clamp(J.u * (1 + q.d * .2))) * clamp(J.gap / .6, .6, 2),
    cam(k) {
      if (n >= 12 && n < 44) { k.z *= 1 + .014 * p; k.oy += 5 * p; }
      if (n > 8.5 && n < 12) { const r = (n - 8.5) / 3.5; k.z *= 1 + .05 * r * r; k.ox += Math.sin(T * 190) * 3 * r; }
      if (n > 66) { const a = prog(n, 66, 67.3); k.z = lerp(k.z, tw(n, .6, [[IN, .2, .9, E.out], [IN + .3, 1.6, .78, E.io], [71.5, 2.6, .83, E.io], [74.2, 1.3, .62, E.io], [82.6, 2.3, .68, E.io], [OUT, .8, .62, E.out]]) * (n > IN && !end ? 1 + .03 * p : 1), a); k.y = lerp(k.y, tw(n, 1390, [[IN, .2, 1500, E.out], [IN + .3, 1.6, 1480, E.io], [74.2, 1.3, 1425, E.io], [82.6, 2.3, 1450, E.io], [OUT, .8, 1400, E.out]]), a);
        const s = 52 * hit(n, IN, 1.1) + 46 * hit(n, OUT, 1.6) + 10 * landed + (n > IN + .5 && !end ? 11 * p : 0); k.ox = Math.sin(T * 173) * s; k.oy = Math.cos(T * 211) * s + (n > IN ? 7 * p : 0); }
    },
    light(c, sy, K) {
      if (n >= 12 && n < 44) glow(c, 'cool', W / 2, sy - 430, 900, 760, .13 * p);
      if (n > 67.2) { const a = prog(n, 67.2, 68) * (1 - prog(n, OUT + .5, OUT + 3)); cone(c, W / 2, -60, sy, 560 * K.z, .2 * a * (1 + .5 * p), 'wide'); if (n >= IN) glow(c, 'red', W / 2, sy - 300, 1100, 800, .2 * p * (end ? 0 : 1)); }
    },
    top(c, s, badge) {                                   // 셋이 F 돌판 위로 뛰어내려 박자마다 구른다
      if (n < 66.8) return;
      const dt = (n - OUT) * BEAT, dir = tw(n, 1, [[73, .25, -1], [77, .25, 1], [81, .25, -1]]);
      X.forEach((x, i) => {
        const l = Q.land[i], top = -s.y - SH + Math.tan(s.r) * x; let q, y;
        if (n < l) { q = FALL; y = top - 1500 * (1 - clamp((n - l + .8) / .8) ** 1.7); }
        else if (n < IN) { q = mixp(SQUAT, pose({ ...P.stand, ns: 20, fs: -22, nh: 16, nk: 20, fh: -14, fk: 16 }), prog(n, l + .05, l + .5)); y = top; }
        else if (!end) { const a = STEP[J.i % 4], b = STEP[(J.i + 1) % 4], hi = J.gap > 1.6; q = mixp(a, b, prog(J.u, hi ? .78 : .45, 1)); if (hi) q = mixp(q, FALL, prog(J.u, .06, .3) * (1 - prog(J.u, .72, .95))); y = top - 46 * J.k; if (J.i === 0) q = mixp(SQUAT, q, prog(n, IN + .1, IN + .5)); }
        else { q = mixp(STEP[2], FALL, prog(dt, 0, .1)); y = -300 - SH - 1500 * dt - 2600 * dt * dt - i % 2 * 90 * dt; }
        if (y < -3600) return; c.save(); const r = figure(c, { x, y, p: q, dir }); const k = prog(n, 70.5 + i, 70.75 + i, E.back) * (1 + .16 * p); if (k > 0) { glow(c, 'white', r.head[0], r.head[1] - 106, 130, 110, .5); badge(c, r.head[0], r.head[1] - 106, k); } c.restore();
      });
    },
    fx(c, s) {                                           // 내리찍을 때마다 튀는 돌가루
      const list = [...Q.land.map((l, i) => [l, X[i], 90, 10, 1]), ...ST.slice(1, -1).map(k => [k, 0, 450, 16, 0])];
      for (const [k, x0, w, m, up] of list) { const q = (n - k) * BEAT; if (q <= 0 || q > .7) continue; for (let i = 0; i < m; i++) { const z = 3 + rnd(i + k) * 7, x = x0 + (rnd(i * 2 + k) - .5) * 2 * w + (rnd(i + 3 + k) - .5) * 260 * q, y = -s.y - (up ? SH : 0) + (up ? -(260 + rnd(i) * 300) * q : 0) + 1000 * q * q; if (y > 0) continue; c.globalAlpha = (1 - q / .7) * .9; c.fillStyle = up ? '#C9C6D0' : '#C98A86'; c.fillRect(x, y, z, z); } } c.globalAlpha = 1;
    },
  });
}
