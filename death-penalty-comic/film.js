// 서명하시겠습니까 (comic history cut) · film assembly: timeline, pages of panels, page camera, puppets, map history, captions, events
import * as E from './engine.js';
import * as M from './map.js';
const { W, H, C, FONT, K, EASE, clamp, lerp, twos, wob, popIn, D2R, rng, hash, canvas, shake } = E;

export let DUR = 60, EV = [];
let LT = {}, CAPS = [];
export const PAGES = [], PANELS = [], MAPOPS = [];
let curPage = null;

// ---- time references: 's01_002' (line start), 's01_002$' (line end), offsets '+0.4-0.2', numbers
export function R(v) {
  if (v == null) return v;
  if (typeof v === 'number') return v;
  const m = /^(s\d\d_\d\d\d)(\$)?((?:[+-][\d.]+)*)$/.exec(v);
  if (!m) throw new Error('bad time ' + v);
  const L = LT[m[1]]; if (!L) throw new Error('no line ' + m[1]);
  return (m[2] ? L.t1 : L.t0) + (m[3] ? m[3].match(/[+-][\d.]+/g).reduce((a, b) => a + parseFloat(b), 0) : 0);
}
export const at = (v, d) => typeof v === 'number' ? v + d : `${v}${d >= 0 ? '+' : ''}${(+d).toFixed(2)}`;

// ---- registration
export function chapter(n, name, firstLine, o = {}) {
  curPage = { n, name, first: firstLine, panels: [], ...o };
  PAGES.push(curPage);
  // the title panel: the chapter's name pasted onto the page, 3 s before its first line
  if (!o.noTitle) panel({ at: o.titleAt || at(firstLine, -3.0), w: 'wide', bg: 'title', title: { n, name, kicker: o.kicker }, items: o.titleItems || [] });
}
export function panel(spec) { const p = { ...spec, page: curPage }; curPage.panels.push(p); PANELS.push(p); return p; }
export function mapop(op) { MAPOPS.push(op); return op; }

// ================================================================ puppets: acts → channels
const HOLD = { pen: { name: 'pen', rot: 150, s: 1.15 }, stamp: { name: 'stamp', rot: 180, s: .9 }, gavel: { name: 'gavel', rot: 160, s: .8 }, lantern: { name: 'lantern', rot: 180, s: .9 },
  magnifier: { name: 'magnifier', rot: 200, s: .8 }, brush: { name: 'brush', rot: 180, s: .9 }, scissors: { name: 'scissorsA', rot: 180, s: .8 } };
const ARMS = {   // hand targets in sheet px from the neck; [L, R]; null = rest
  rest: null, up: [[-330, -170], [330, -170]], shrug: [[-250, 40], [250, 40]], hips: [[-150, 270], [150, 270]], cross: [[110, 230], [-110, 230]],
  present: [null, [360, 120]], hold: [null, [230, 230]], think: [null, [60, -40]], wave: [null, [300, -220]], reach: [null, [260, -300]],
  both: [[-280, 170], [280, 170]], fist: [null, [260, -120]], chest: [[60, 160], [-60, 160]], ear: [[-150, -170], [150, -170]],
};
function compilePup(o) {
  const rig = E.RIG[o.who], rest = E.restHands(o.who), s = o.s || .45;
  const t0 = R(o.t0 ?? 0), base = o.at;
  const ch = { x: [[t0, base[0]]], y: [[t0, base[1]]], rot: [[t0, 0]], legL: [[t0, 96]], legR: [[t0, 84]], hL: [[t0, rest.L]], hR: [[t0, rest.R]], hat: [[t0, 0]] };
  const heads = [[-1e9, o.head || 'n']], holds = [[-1e9, o.hold ? HOLD[o.hold] : null]], hops = [], trem = [], pts = [], events = [];
  const last = c => ch[c][ch[c].length - 1][1];
  const set = (c, t, v, d = .32, e = 'back') => { ch[c].push([t, last(c)]); ch[c].push([t + d, v, e]); };
  // entrance
  if (o.enter === 'hop' || o.enter === 'hopR' || o.enter === 'hopL') {
    const fromX = o.enter === 'hopL' ? -260 : o.enter === 'hopR' || base[0] > 960 ? W + 260 : -260;
    ch.x = [[t0, fromX]]; hopTo(t0, fromX, base[0]);
  }
  if (o.enter === 'pop') pts.push(t0);
  function hopTo(t, x0, x1, y1) {
    const dist = Math.abs(x1 - x0), n = Math.max(1, Math.round(dist / (260 * s / .45))), d = .42;
    for (let i = 0; i < n; i++) {
      const a = t + i * d; ch.x.push([a, lerp(x0, x1, i / n)]); ch.x.push([a + d, lerp(x0, x1, (i + 1) / n), 'io']);
      hops.push([a, a + d, 44 * s / .45]); events.push({ t: a + d, type: 'hop', i, x: x1 });
    }
    if (y1 != null) set('y', t, y1, n * d, 'io');
    return t + n * d;
  }
  for (const a of (o.acts || []).map(a => [R(a[0]), ...a.slice(1)]).sort((p, q) => p[0] - q[0])) {
    const [t, type, v, w] = a;
    if (type === 'head') { heads.push([t, v]); events.push({ t, type: 'head', v }); }
    else if (type === 'to') { if (w && w.slide) { set('x', t, v[0], w.d || .8, 'io'); set('y', t, v[1] ?? last('y'), w.d || .8, 'io'); } else hopTo(t, last('x'), v[0], v[1]); }
    else if (type === 'arms') {
      const A = ARMS[v] || ARMS.rest;
      set('hL', t, A && A[0] ? A[0] : rest.L, .3); set('hR', t, A && A[1] ? A[1] : rest.R, .3);
      if (v === 'up' || v === 'fist') events.push({ t, type: 'arms' });
    }
    else if (type === 'point') {   // right (or left) hand to a world point; stored relative to the neck at that moment
      const side = (w && w.side) || (v[0] < last('x') ? 'L' : 'R'), nx = last('x'), ny = last('y');
      set('h' + side, t, [(v[0] - nx) / s, (v[1] - ny) / s], .28);
      if (!(w && w.keep)) set('h' + (side === 'L' ? 'R' : 'L'), t, side === 'L' ? rest.R : rest.L, .3);
    }
    else if (type === 'hand') { set('h' + (w || 'R'), t, v, .3); }
    else if (type === 'hold') { holds.push([t, v ? HOLD[v] : null]); }
    else if (type === 'lean') set('rot', t, v, .35);
    else if (type === 'stomp') { ch.legR.push([t, last('legR')], [t + .15, 40, 'o'], [t + .3, 86, 'i']); ch.y.push([t, last('y')], [t + .15, last('y') - 18, 'o'], [t + .3, last('y'), 'i']); events.push({ t: t + .3, type: 'stomp' }); }
    else if (type === 'jump') { hops.push([t, t + .4, v || 60]); events.push({ t: t + .4, type: 'hop', i: 0 }); }
    else if (type === 'hatjump') { ch.hat.push([t, 0], [t + .14, -90, 'o'], [t + .34, 0, 'i']); events.push({ t, type: 'hatjump' }); }
    else if (type === 'tremble') trem.push([t, t + (v || .6)]);
    else if (type === 'exit') { const x1 = v === 'left' ? -300 : W + 300; hopTo(t, last('x'), x1); }
    else if (type === 'puff') events.push({ t, type: 'puff', k: 'puff' });
    else if (type === 'nod') ch.rot.push([t, last('rot')], [t + .15, last('rot') + 5, 'o'], [t + .32, last('rot'), 'back']);
  }
  return { o, s, ch, heads, holds, hops, trem, pts, events, puffs: (o.acts || []).filter(a => a[1] === 'puff').map(a => R(a[0])) };
}
function pupPose(P, t) {
  const tq = twos(t), c = P.ch;
  let x = K(tq, c.x), y = K(tq, c.y), rot = K(tq, c.rot);
  let legL = K(tq, c.legL), legR = K(tq, c.legR);
  for (const [a, b, h] of P.hops) if (tq > a && tq < b) { const u = (tq - a) / (b - a); y -= h * Math.sin(Math.PI * u); rot += -6 * Math.sin(Math.PI * u) * Math.sign((P.o.at[0] - x) || 1); legL += 18 * Math.sin(Math.PI * u); legR += 14 * Math.sin(Math.PI * u); }
  for (const [a, b] of P.trem) if (tq > a && tq < b) { x += (hash(Math.floor(tq * 12)) - .5) * 4; rot += (hash(Math.floor(tq * 12) + 7) - .5) * 2; }
  rot += 1.1 * Math.sin(2 * Math.PI * .42 * tq + P.o.at[0] * .01);   // breathing
  let head = 'n', ht = -1e9; for (const [a, v] of P.heads) if (tq >= a) { head = v; ht = a; }
  let hold = null; for (const [a, v] of P.holds) if (tq >= a) hold = v;
  const pop = 1 + wob(tq, ht, .08, 3, 10) + P.pts.reduce((s, a) => s + (tq >= a && tq < a + .25 ? -(1 - EASE.el(clamp((tq - a) / .2, 0, 1))) : 0), 0);
  const s = P.s * (P.pts.some(a => tq >= a && tq < a + .2) ? Math.max(.05, EASE.el(clamp((tq - P.pts[0]) / .2, 0, 1))) : 1);
  const hL = K(tq, c.hL), hR = K(tq, c.hR);
  return { at: [x, y], s, rot, head, headRot: 2 * Math.sin(2 * Math.PI * .3 * tq), pop, leg: { L: legL, R: legR }, hand: { L: [x + hL[0] * s, y + hL[1] * s], R: [x + hR[0] * s, y + hR[1] * s] }, bend: { L: hL[1] < -50 ? -1 : 1, R: hR[1] < -50 ? 1 : -1 }, hat: [0, K(tq, c.hat), 0], hold: hold ? { R: hold } : null };
}

// ================================================================ items
let LAYER;
function drawLayer(dst, fn) {   // a puppet is assembled on its own layer, then dropped onto the scene with one big shadow
  const g = LAYER.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, W, H);
  g.setTransform(dst.getTransform());
  g.shadowColor = 'rgba(35,22,8,0.40)'; g.shadowBlur = 6; g.shadowOffsetX = 3; g.shadowOffsetY = 4;
  const r = fn(g);
  dst.save(); dst.setTransform(1, 0, 0, 1, 0, 0);
  dst.shadowColor = 'rgba(30,18,6,.42)'; dst.shadowBlur = 20; dst.shadowOffsetX = 13; dst.shadowOffsetY = 19;
  dst.drawImage(LAYER, 0, 0); dst.restore();
  return r;
}
const kIn = (t, t0, t1, d = .17) => t < t0 ? 0 : t1 != null && t >= t1 ? Math.max(0, 1 - (t - t1) / .12) : popIn(t, t0, d);
const DRAW = {
  pup(g, it, t) {
    if (t < it._t0 - .01 || (it._t1 != null && t > it._t1)) return;
    const pose = pupPose(it._P, t);
    const r = drawLayer(g, q => E.drawPuppet(q, it.who, pose));
    it._last = { pose, ...r };
    for (const p of it._P.puffs) { const u = twos(t) - p; if (u < 0 || u > .9) continue; const k = u < .17 ? EASE.el(u / .17) : Math.max(0, 1 - (u - .6) / .25); [[.18, -.5], [.45, -.35]].forEach(([dx, dy], i) => E.puff(g, pose.at[0] + (dx * 600 + 14 * u) * it._P.s / .45 * (i ? 1 : -1), pose.at[1] + dy * 600 * it._P.s / .45 - 30 * u, k * 1.1)); }
  },
  bub(g, it, t) {
    const k = kIn(twos(t), it._t0, it._t1); if (k <= 0) return;
    let tail = it.tail;
    if (it.who) { const p = PUPS[it.who]; if (p && p._last) tail = [p._last.pose.at[0] + (it.tx || 0), p._last.pose.at[1] - 60 * p._P.s / .45 + (it.ty || 0)]; }
    E.bubble(g, it.text, it.x, it.y, tail || [it.x, it.y + 140], k, it.spiky, it.size || 50);
  },
  slip(g, it, t) {
    const u = clamp((twos(t) - it._t0) / .22, 0, 1); if (u <= 0 || (it._t1 != null && t > it._t1)) return;
    const y = lerp(it.y - (it.drop ?? 160), it.y, EASE.back(u)), h = 1 - EASE.o(u);
    E.slip(g, it.text, it.x, y, lerp((it.rot ?? -1.5) - 7, it.rot ?? -1.5, EASE.o(u)), 1, { size: it.size, h, ink: it.ink, bg: it.bg, tape: it.tape, frame: it.frame });
  },
  card(g, it, t) {   // a bigger paper card held up then slapped down (height is shadow)
    const tq = twos(t), u = clamp((tq - it._t0) / .3, 0, 1); if (u <= 0 || (it._t1 != null && t > it._t1)) return;
    const h = u < 1 ? 1 - EASE.i(u) : 0, k = 1 + .08 * h + wob(tq, it._t0 + .3, .04, 4, 9);
    E.slip(g, it.text, it.x, it.y + (1 - u) * -60, it.rot ?? -1, k, { size: it.size || 52, h, ink: it.ink, bg: it.bg, tape: it.tape ?? false, frame: it.frame });
  },
  tag(g, it, t) { const k = clamp((twos(t) - it._t0) / .22, 0, 1); if (k <= 0 || (it._t1 != null && t > it._t1)) return; E.tag(g, it.big, it.line, it.x ?? 64, it.y ?? 46, k, { size: it.size, color: it.color }); },
  stamp(g, it, t) {   // the stamp comes down from above and leaves a red mark
    const tq = twos(t), t0 = it._t0; if (tq < t0 - .45 || (it._t1 != null && t > it._t1)) return;
    if (tq >= t0) E.stampMark(g, it.text, it.x, it.y, it.rot ?? -11, 1 + .12 * Math.max(0, 1 - (tq - t0) / .12), { size: it.size, color: it.color });
    if (it.tool !== false && tq < t0 + .7) {
      const sy = K(tq, [[t0 - .45, it.y - 700], [t0, it.y - 40, 'i'], [t0 + .2, it.y - 40], [t0 + .7, it.y - 760, 'i']]);
      g.save(); E.lift(g, tq >= t0 && tq < t0 + .2 ? 0 : .7); E.put(g, 'props', E.PROP.stamp.id, [728, 368], [it.x, sy + 40], 0, .62); g.restore();
    }
    if (tq >= t0) E.ticks(g, t, t0, [it.x, it.y], .9);
  },
  pin(g, it, t) {
    const tq = twos(t), u = clamp((tq - it._t0) / .3, 0, 1); if (u <= 0) return;
    const y = lerp(it.y - 420, it.y, EASE.i(u)), name = { cream: 'pinCream', plum: 'pinPlum', navy: 'pinNavy' }[it.color || 'cream'];
    g.save(); E.lift(g, 1 - u); E.put(g, 'props', E.PROP[name].id, [E.PROP[name].grip[0], 568], [it.x, y], -.12, it.s || .55); g.restore();
    if (it.label && u >= 1) E.slip(g, it.label, it.x + (it.lx ?? 0), it.y + (it.ly ?? 62), -2, popIn(tq, it._t0 + .35), { size: it.size || 28, tape: false });
  },
  prop(g, it, t) {
    const tq = twos(t), u = clamp((tq - it._t0) / .3, 0, 1); if (u <= 0 || (it._t1 != null && t > it._t1)) return;
    const y = lerp(it.y - 300, it.y, EASE.back(u));
    E.prop(g, it.name, [it.x, y], (it.rot || 0) * D2R, it.s || .5, { h: it.h ?? (1 - u) * .8 });
  },
  doc(g, it, t) {
    const tq = twos(t), u = clamp((tq - it._t0) / .35, 0, 1); if (u <= 0 || (it._t1 != null && t > it._t1)) return;
    const glow = it.glowAt != null ? clamp((tq - R(it.glowAt)) / .5, 0, 1) : 0;
    it._last = E.orderDoc(g, it.x, lerp(it.y - 120, it.y, EASE.back(u)), it.s || 1, it.rot ?? -2, { h: 1 - EASE.o(u), glow });
  },
  tally(g, it, t) {   // strokes pasted one by one (years)
    const n = Math.floor(clamp((twos(t) - it._t0) / (it.dt || .08), 0, it.n)); const r = rng(9);
    g.save(); g.strokeStyle = it.color || C.ink; g.lineCap = 'round'; g.lineWidth = it.w || 7;
    for (let i = 0; i < n; i++) { const grp = Math.floor(i / 5), k = i % 5, x = it.x + grp * (it.gw || 92) + k * 16, y = it.y + Math.floor(grp / (it.per || 10)) * 120 - (grp % (it.per || 10)) * 0; const gx = it.x + (grp % (it.per || 10)) * (it.gw || 92), gy = it.y + Math.floor(grp / (it.per || 10)) * 110;
      g.beginPath(); if (k < 4) { g.moveTo(gx + k * 16 + (r() - .5) * 3, gy); g.lineTo(gx + k * 16 + (r() - .5) * 3, gy + 70); } else { g.moveTo(gx - 8, gy + 60); g.lineTo(gx + 64, gy + 10); } g.stroke(); }
    g.restore();
  },
  stack(g, it, t) {   // sheets of paper stacked one by one (years of not executing)
    const n = Math.floor(clamp((twos(t) - it._t0) / (it.dt || .09), 0, it.n));
    for (let i = 0; i < n; i++) { const r = rng(i * 7 + 3); g.save(); g.translate(it.x + (r() - .5) * 10, it.y - i * (it.th || 6)); g.rotate((r() - .5) * .05); E.lift(g, i === n - 1 ? .1 : 0); g.fillStyle = i % 2 ? '#F6EFDF' : '#EFE5CF'; g.fillRect(-(it.w || 300) / 2, -10, it.w || 300, 18); g.restore(); }
  },
  text(g, it, t) { const k = kIn(twos(t), it._t0, it._t1); if (k <= 0) return; g.save(); g.globalAlpha = Math.min(1, k); g.fillStyle = it.color || C.ink; g.textBaseline = 'middle'; E.text(g, it.text, it.x, it.y, it.font || `800 ${it.size || 40}px ${FONT.name}`, it.align || 'center'); g.restore(); },
  fn(g, it, t) { it.draw(g, t, it); },
  scissors(g, it, t) {   // free scissors snipping along a path of points
    const tq = twos(t); if (tq < it._t0 || tq > it._t0 + it.d) return;
    const u = (tq - it._t0) / it.d, P = it.path, f = u * (P.length - 1), i = Math.min(P.length - 2, Math.floor(f)), v = f - i;
    const p = [lerp(P[i][0], P[i + 1][0], v), lerp(P[i][1], P[i + 1][1], v)], a = Math.atan2(P[i + 1][1] - P[i][1], P[i + 1][0] - P[i][0]);
    E.scissors(g, p, a, .25 + .25 * Math.abs(Math.sin(tq * Math.PI * 4)), it.s || .5);
  },
};
let PUPS = {};

// ---- map operations (persist through the film): cut / tear / slap / peel / glow / pinmark
function mapOpDraw(g, op, t, live) {
  const tq = twos(t), t0 = op._t0, name = op.region;
  if (tq < t0) return;
  if (op.k === 'cut') {   // the dashed line prints, scissors snip along it, the piece lifts and flies off; the land underneath is hatched grey
    const pu = clamp((tq - t0) / .4, 0, 1), cu = clamp((tq - t0 - .45) / (op.d || 1.2), 0, 1), lift0 = t0 + .45 + (op.d || 1.2);
    if (tq < lift0) { M.cutLine(g, name, pu, cu); if (live && cu > 0 && cu < 1) { const b = M.alongBorder(name, cu); E.scissors(g, b.p, b.a, .2 + .3 * Math.abs(Math.sin(tq * Math.PI * 4)), .42); } return; }
    M.hatchRegion(g, name, 1);
    const fu = clamp((tq - lift0) / .7, 0, 1);
    if (live && fu < 1) { const P = M.PATCH[name]; const to = op.to || [P.c[0] + (P.c[0] < 960 ? -700 : 700), P.c[1] - 500]; M.drawPatch(g, name, { c: [lerp(P.c[0], to[0], EASE.i(fu)), lerp(P.c[1], to[1], EASE.i(fu)) - 120 * Math.sin(Math.PI * fu)], rot: 40 * fu * (to[0] < P.c[0] ? -1 : 1), h: Math.min(1, fu * 3) }); }
    return;
  }
  if (op.k === 'tear') {   // grabbed and torn off in one rip: same end state as cut, the piece crumples away
    const fu = clamp((tq - t0) / .55, 0, 1);
    M.hatchRegion(g, name, 1);
    if (live && fu < 1) { const P = M.PATCH[name]; const to = op.to || [P.c[0] + (P.c[0] < 960 ? -800 : 800), P.c[1] + 200]; const k = 1 - .5 * fu; M.drawPatch(g, name, { c: [lerp(P.c[0], to[0], EASE.i(fu)), lerp(P.c[1], to[1], EASE.i(fu)) - 160 * Math.sin(Math.PI * fu)], rot: 70 * fu, h: Math.min(1, fu * 2.5), k }); E.flecks(g, tq, t0, P.c, [C.paper, op.col || C.pro], 12); }
    return;
  }
  if (op.k === 'slap') {   // a new patch dropped from high (big shadow) and slapped flat
    const P = M.PATCH[name], u = clamp((tq - t0 + .45) / .45, 0, 1);
    if (!op._patch) op._patch = M.bakePatch(name, op.col, 31 + name.length, op.label !== false);
    if (tq < t0 + .01 && live) { M.drawPatch(g, name, { patch: op._patch, c: [P.c[0], P.c[1] - 80 * (1 - u)], h: 1 - EASE.i(u) * .9 }); return; }
    M.drawPatch(g, name, { patch: op._patch, h: 0 });
    if (live) { E.ticks(g, t, t0, P.c, .9); E.flecks(g, tq, t0, P.c, [C.paper, op.col], 10); }
    return;
  }
  if (op.k === 'peel') {   // a piece glued on by force: a dog-eared corner that will not lie flat
    const u = EASE.back(clamp((tq - t0) / .4, 0, 1)), R0 = M.REG[name].label, x = R0[0] + (op.dx ?? 30), y = R0[1] + (op.dy ?? 26), L = 64 * u, f = 1 + .07 * Math.sin(tq * 4);
    if (u <= 0) return;
    g.save(); g.fillStyle = 'rgba(40,40,52,.55)'; g.beginPath(); g.moveTo(x + L, y); g.lineTo(x + L, y + L); g.lineTo(x, y + L); g.closePath(); g.fill();
    g.shadowColor = 'rgba(30,20,10,.5)'; g.shadowBlur = 10; g.shadowOffsetX = 7 * f; g.shadowOffsetY = 9 * f;
    g.fillStyle = '#F1EADA'; g.beginPath(); g.moveTo(x + L, y); g.lineTo(x + L * (1 - f) , y + L * (1 - f)); g.lineTo(x, y + L); g.closePath(); g.fill();
    g.shadowColor = 'transparent'; g.strokeStyle = 'rgba(43,34,25,.55)'; g.lineWidth = 1.5; g.stroke(); g.restore();
    return;
  }
  if (op.k === 'glow') { if (op.t1 != null && tq > R(op.t1)) return; const u = clamp((tq - t0) / .5, 0, 1); g.save(); M.regionClip(g, name); g.fillStyle = `rgba(255,236,170,${.35 * u})`; g.fillRect(0, 0, W, H); g.restore(); M.label(g, name); return; }
  if (op.k === 'shade') { const u = clamp((tq - t0) / .5, 0, 1); g.save(); M.regionClip(g, name); g.fillStyle = `rgba(40,40,50,${.28 * u})`; g.fillRect(0, 0, W, H); g.restore(); return; }
}
// map ops evaluated earlier than t0 too (pre-scheduled times): the map is the same sheet through the whole film
function drawMapState(g, t, live) { for (const op of MAPOPS) if (t >= op._t0) mapOpDraw(g, op, t, live && t < op._t0 + 4); }

// ---- backgrounds
const BG = {
  map(g) { g.drawImage(M.MAP.base, 0, 0, W, H); },
  paper(g, p) { g.fillStyle = p.col || '#EFE6CF'; g.fillRect(0, 0, W, H); E.overlayPaper(g, .5); },
  stage(g, p) {   // a printed wall and a wooden floor strip
    g.fillStyle = p.col || '#DCE6E2'; g.fillRect(0, 0, W, H); E.overlayPaper(g, .55);
    g.save(); E.SH(g, true); g.fillStyle = p.floor || '#B9A27E'; g.fillRect(-20, p.fy || 880, W + 40, H); E.SH(g, false);
    g.strokeStyle = 'rgba(70,50,30,.3)'; g.lineWidth = 2; for (let x = -40; x < W; x += 140) { g.beginPath(); g.moveTo(x, p.fy || 880); g.lineTo(x + 60, H); g.stroke(); } g.restore();
  },
  desk(g) { g.fillStyle = '#A48A68'; g.fillRect(0, 0, W, H); E.overlayPaper(g, .7); g.strokeStyle = 'rgba(70,45,25,.25)'; g.lineWidth = 3; for (let y = 30; y < H; y += 70) { g.beginPath(); g.moveTo(0, y); g.bezierCurveTo(600, y + 20, 1300, y - 20, W, y + 8); g.stroke(); } },
  dark(g, p) { g.fillStyle = p.col || '#2F3441'; g.fillRect(0, 0, W, H); E.overlayPaper(g, .45); },
  title(g, p) {   // the chapter's title card: printed cartouche on page paper
    g.fillStyle = '#ECE2CA'; g.fillRect(0, 0, W, H); E.overlayPaper(g, .6);
  },
};
function drawTitle(g, p, t) {
  const tq = twos(t), t0 = p._t0, u = clamp((tq - t0 - .25) / .3, 0, 1), h = 1 - EASE.i(u);
  if (u <= 0) return;
  g.save(); g.translate(960, 500 - 60 * (1 - u)); g.rotate(-1.6 * D2R); g.scale(1 + .06 * h, 1 + .06 * h);
  E.lift(g, h); g.fillStyle = '#F6EEDC'; g.fillRect(-640, -230, 1280, 460); E.SH(g, false);
  g.strokeStyle = C.ink; g.lineWidth = 4; g.strokeRect(-616, -206, 1232, 412); g.lineWidth = 1.5; g.strokeRect(-602, -192, 1204, 384);
  g.fillStyle = C.ink; g.textBaseline = 'middle';
  g.font = `800 40px ${FONT.name}`; spacedT(g, p.title.kicker || `제 ${p.title.n} 장`, 0, -110, 14);
  g.fillStyle = C.ink; E.text(g, p.title.name, 0, 30, `${p.title.size || 108}px ${FONT.bub}`, 'center');
  g.strokeStyle = C.red; g.lineWidth = 4; g.beginPath(); g.moveTo(-180, 130); g.lineTo(180, 130); g.stroke();
  g.restore();
  if (u >= 1) E.ticks(g, t, t0 + .55, [960, 500], 2.6);
}
function spacedT(g, s, x, y, sp) { const a = g.textAlign; g.textAlign = 'left'; E.spaced(g, s, x, y, sp); g.textAlign = a; }

// ---- a panel scene at time t (panel-local cam)
function panelCam(p, t) {
  const c = p.cam ? (typeof p.cam === 'function' ? p.cam(t) : { z: K(t, p._camK.z), f: K(t, p._camK.f) }) : { z: 1 + (p.push ?? .025) * clamp((t - p._t0) / Math.max(4, (p._t1 - p._t0)), 0, 1), f: [960, 540] };
  const hz = 960 / c.z, vz = 540 / c.z;   // keep the view inside the panel's printed area
  c.f = [clamp(c.f[0], Math.min(hz, 960), Math.max(W - hz, 960)), clamp(c.f[1], Math.min(vz, 540), Math.max(H - vz, 540))];
  let sx = 0, sy = 0, sr = 0;
  for (const s of p._shakes) { const v = shake(t, s[0], s[1]); sx += v[0]; sy += v[1]; sr += v[2]; }
  return { ...c, sx, sy, sr };
}
function renderPanel(g, p, t) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.shadowColor = 'transparent'; g.globalAlpha = 1;
  const cam = panelCam(p, t);
  g.translate(960 + cam.sx, 540 + cam.sy); g.rotate(cam.sr * D2R); g.scale(cam.z, cam.z); g.translate(-cam.f[0], -cam.f[1]);
  const bg = typeof p.bg === 'function' ? p.bg : BG[p.bg || 'paper']; bg(g, p, t);
  if (p.bg === 'map') drawMapState(g, t, true);
  if (p.bg === 'title') drawTitle(g, p, t);
  PUPS = p._pups;
  for (const it of p._items) { if (it.under) continue; DRAW[it.k](g, it, t); }
  g.setTransform(1, 0, 0, 1, 0, 0);
  if (p.dark) { g.fillStyle = 'rgba(16,22,34,.38)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'saturation'; g.fillStyle = 'rgba(128,128,128,.55)'; g.fillRect(0, 0, W, H); g.globalCompositeOperation = 'source-over'; }
  for (const it of p._items) if (it.over) DRAW[it.k](g, it, t);
  E.vignette(g, p.dark ? .4 : .2);
}

// ================================================================ the page layout and the page camera
const GUT = 60, PAD = 70, NW = 720;
function layout() {
  let px = 0;
  for (const pg of PAGES) {
    let x = 0, y = 0, rowW = 0, rowH = 1080;
    for (const p of pg.panels) {
      const w = p.w === 'narrow' ? NW : 1920;
      if (rowW > 0 && rowW + GUT + w <= 2700 && p.w === 'narrow') { x = rowW + GUT; }
      else if (rowW > 0) { y += rowH + GUT; x = 0; }
      p.x = px + x; p.y = y; p.pw = w; p.sx = w === NW ? 600 : 0; rowW = x + w;
      p.first = x === 0;
    }
    pg.x = px - PAD; pg.y = -PAD; pg.w = 2700 + PAD * 2; pg.h = y + 1080 + PAD * 2;
    px += pg.w + 260;
  }
}
// camera on a panel: wide → fills the frame; narrow → parked at the right, the panel before it still visible
function camOnFix(p) { if (p.pw === 1920) return [p.x + 960, p.y + 540, 1]; if (p.first) return [p.x + 360, p.y + 540, 1]; return [p.x + NW - 890, p.y + 540, 1]; }
function pageView(pg) { const z = Math.min(1700 / pg.w, 1000 / pg.h); return [pg.x + pg.w / 2, pg.y + pg.h / 2, z]; }
let PCAM = [];
function buildCam() {
  const keys = [];
  PANELS.forEach((p, i) => {
    const c = camOnFix(p), prev = PANELS[i - 1];
    if (!prev) { const v = pageView(p.page); keys.push([0, ...v, 'lin', 0], [1.2, ...v, 'io', 0], [3.4, ...c, 'io', 0]); return; }
    if (p.fromAll) {   // the finale: pull out over the whole book on the table, then drop into the last panel
      const a = R(p.fromAll), x0 = PAGES[0].x, x1 = PAGES[PAGES.length - 1].x + PAGES[PAGES.length - 1].w, y1 = Math.max(...PAGES.map(q => q.y + q.h));
      const all = [(x0 + x1) / 2, (-PAD + y1) / 2, Math.min(1800 / (x1 - x0), 1000 / (y1 + PAD))];
      keys.push([a, ...camOnFix(prev), 'io', 0], [a + 2.0, ...all, 'io', 0], [p._t0 - 1.3, ...all, 'io', 0], [p._t0, ...c, 'io', 0]);
      p._pullOut = a;
    } else if (prev.page !== p.page) {   // pull back to the whole page, slide across the table to the next page, push into its first panel
      const a = p._t0 - 2.4, v0 = pageView(prev.page), v1 = pageView(p.page);
      keys.push([a, ...camOnFix(prev), 'io', 0], [a + .8, ...v0, 'io', 0], [a + 1.0, ...v0, 'io', 0], [a + 1.7, ...v1, 'io', 2], [a + 1.75, ...v1, 'io', 0], [p._t0, ...c, 'io', 0]);
      p._pageIn = a + 1.0;
    } else {
      const d = p.y !== prev.y ? .7 : .55, a = p._t0 - d, cp = camOnFix(prev);
      if (p.y !== prev.y) keys.push([a, ...cp, 'io', 0], [a + d * .5, (cp[0] + c[0]) / 2, (cp[1] + c[1]) / 2, .7, 'i', 1], [p._t0, ...c, 'o', 0]);
      else keys.push([a, ...cp, 'io', 0], [p._t0, ...c, 'io', 1]);
    }
  });
  PCAM = keys.sort((a, b) => a[0] - b[0]);
}
function pageCam(t) {
  let i = 1; while (i < PCAM.length - 1 && t > PCAM[i][0]) i++;
  const a = PCAM[i - 1], b = PCAM[i], u = EASE[b[4] || 'io'](clamp((t - a[0]) / Math.max(b[0] - a[0], 1e-6), 0, 1));
  return { cx: lerp(a[1], b[1], u), cy: lerp(a[2], b[2], u), z: Math.exp(lerp(Math.log(a[3]), Math.log(b[3]), u)), speed: b[5] ? Math.sin(Math.PI * u) : 0, dir: [b[1] - a[1], b[2] - a[2]] };
}

// ================================================================ render
const SCN = [], THUMB = new Map();
let pagePat, tablePat;
export function render(g, t) {
  const pc = pageCam(t);
  g.setTransform(1, 0, 0, 1, 0, 0); g.shadowColor = 'transparent'; g.globalAlpha = 1;
  const view = { x0: pc.cx - 960 / pc.z, y0: pc.cy - 540 / pc.z, x1: pc.cx + 960 / pc.z, y1: pc.cy + 540 / pc.z };
  const cur = PANELS.find(p => pc.z === 1 && p.pw === 1920 && Math.abs(pc.cx - (p.x + 960)) < .01 && Math.abs(pc.cy - (p.y + 540)) < .01);
  if (!cur) {
    g.fillStyle = tablePat; g.fillRect(0, 0, W, H);
    g.save(); g.translate(960, 540); g.scale(pc.z, pc.z); g.translate(-pc.cx, -pc.cy);
    for (const pg of PAGES) { if (pg.x + pg.w < view.x0 || pg.x > view.x1) continue;
      g.shadowColor = 'rgba(20,12,4,.5)'; g.shadowBlur = 40 * pc.z; g.shadowOffsetX = 18 * pc.z; g.shadowOffsetY = 26 * pc.z;
      g.fillStyle = pagePat; g.fillRect(pg.x, pg.y, pg.w, pg.h); g.shadowColor = 'transparent';
      g.fillStyle = 'rgba(43,34,25,.55)'; g.font = `700 34px ${FONT.num}`; g.textAlign = 'center'; g.fillText(String(pg.n || ''), pg.x + pg.w / 2, pg.y + pg.h - 22); }
    g.restore();
  }
  let n = 0;
  for (const p of PANELS) {
    if (cur && p !== cur) continue;
    if (p.x + p.pw < view.x0 || p.x > view.x1 || p.y + 1080 < view.y0 || p.y > view.y1) continue;
    const pt = clamp(t, p._t0 - 3, p._t1 + 3);
    // panels far from their own time (seen small on the page) are drawn once and kept
    const small = pc.z < .6, done = t > p._t1 + 3 || t < p._t0 - 3;
    let sc;
    if (small && done) { const key = p._id + (t < p._t0 ? 'a' : 'b'); sc = THUMB.get(key); if (!sc) { sc = canvas(W / 2, H / 2); const tmp = SCN[99] || (SCN[99] = canvas(W, H)); renderPanel(tmp.getContext('2d'), p, t < p._t0 ? p._t0 + .6 : p._t1); sc.getContext('2d').drawImage(tmp, 0, 0, W / 2, H / 2); THUMB.set(key, sc); } }
    else { if (!SCN[n]) SCN[n] = canvas(W, H); sc = SCN[n++]; renderPanel(sc.getContext('2d'), p, pt); }
    const k = sc.width / W;
    if (cur) { g.drawImage(sc, 0, 0, W, H); continue; }
    g.save(); g.translate(960, 540); g.scale(pc.z, pc.z); g.translate(-pc.cx, -pc.cy);
    g.shadowColor = 'rgba(30,18,6,.35)'; g.shadowBlur = 10 * pc.z; g.shadowOffsetX = 5 * pc.z; g.shadowOffsetY = 7 * pc.z;
    g.fillStyle = C.ink; g.fillRect(p.x - 6, p.y - 6, p.pw + 12, 1080 + 12); g.shadowColor = 'transparent';
    g.drawImage(sc, p.sx * k, 0, p.pw * k, H * k, p.x, p.y, p.pw, 1080);
    g.restore();
  }
  if (pc.speed > .25) {   // comic speed lines at the frame edges while the camera whips across the page
    const [dx, dy] = pc.dir, a = Math.atan2(dy, dx), r = rng(Math.floor(t * 12));
    g.save(); g.translate(960, 540); g.rotate(a); g.strokeStyle = `rgba(43,34,25,${.7 * pc.speed})`; g.lineCap = 'round';
    for (let i = 0; i < 16; i++) { const side = i % 2 ? 1 : -1, y = side * (330 + r() * 520), x = (r() - .5) * 2000, l = 220 + r() * 520; g.lineWidth = 4 + r() * 6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y); g.stroke(); }
    g.restore();
  }
  caption(g, t);
}
function caption(g, t) {
  const c = CAPS.find(c => t >= c.t0 && t < c.t1); if (!c) return;
  const u = EASE.o(clamp((t - c.t0) / .14, 0, 1)), v = clamp((c.t1 - t) / .1, 0, 1);
  const f = `40px ${FONT.cap}`;
  g.save(); g.setTransform(1, 0, 0, 1, 0, 0);
  const w = Math.max(...c.rows.map(r => E.measure(g, r, f))) + 72, h = 40 + 54 * c.rows.length, x = 960 - w / 2, y = 1062 - h + (1 - u) * 18 + (1 - v) * 10;
  g.globalAlpha = Math.min(u, v);
  g.shadowColor = 'rgba(30,20,10,.35)'; g.shadowBlur = 10; g.shadowOffsetX = 4; g.shadowOffsetY = 6;
  g.fillStyle = C.caption; g.fillRect(x, y, w, h); g.shadowColor = 'transparent';
  g.strokeStyle = C.ink; g.lineWidth = 3; g.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  g.fillStyle = C.ink; g.textBaseline = 'middle';
  c.rows.forEach((r, i) => E.text(g, r, 960, y + 20 + 27 + i * 54, f, 'center'));
  g.restore();
}

// ================================================================ init
export async function init(qs) {
  const [tl, caps, idx] = await Promise.all(['timeline.json', 'captions.json', 'parts/index.json'].map(f => fetch(f).then(r => r.json())));
  for (const l of tl.lines) LT[l.id] = l;
  CAPS = caps; DUR = tl.dur;
  E.setIndex(idx);
  const names = []; for (const sh in idx) idx[sh].parts.forEach(p => names.push(`${sh}_${p.id}`));
  await Promise.all(names.map(nm => new Promise((ok, no) => { const i = new Image(); i.onload = () => { E.IMG[nm] = i; ok(); }; i.onerror = no; i.src = `parts/${nm}.png`; })));
  E.TEX.paper = E.makePaper(W, H, 7);
  { const tp = canvas(1024, 1024), tg = tp.getContext('2d'); tg.fillStyle = '#ECE2CA'; tg.fillRect(0, 0, 1024, 1024); tg.globalCompositeOperation = 'overlay'; tg.globalAlpha = .6; tg.drawImage(E.makePaper(1024, 1024, 21), 0, 0);
    pagePat = tg.createPattern(tp, 'repeat');
    const tb = canvas(1024, 1024), bg = tb.getContext('2d'); bg.fillStyle = C.table; bg.fillRect(0, 0, 1024, 1024); bg.globalCompositeOperation = 'overlay'; bg.globalAlpha = .7; bg.drawImage(E.makePaper(1024, 1024, 33), 0, 0);
    tablePat = bg.createPattern(tb, 'repeat'); }
  M.bakeMaps();
  LAYER = canvas(W, H);
  const mods = (await Promise.all(Array.from({ length: 14 }, (_, i) => import(`./ch${String(i + 1).padStart(2, '0')}.js`).catch(e => { if (!/Failed to fetch|404|Importing a module/.test(String(e))) throw e; return null; })))).filter(Boolean);
  const api = { chapter, panel, mapop, at, R, W, H, C };
  for (const m of mods) m.default(api);
  finalize();
}
function finalize() {
  PANELS.forEach((p, i) => { p._id = i; p._t0 = R(p.at); });
  PANELS.sort((a, b) => a._t0 - b._t0);
  PANELS.forEach((p, i) => {
    p._t1 = i + 1 < PANELS.length ? PANELS[i + 1]._t0 : DUR;
    // whatever is on the panel from its first moment is already printed there while the camera slides in
    p._items = (p.items || []).flat(9).filter(Boolean).map(it => { const t0 = R(it.t0 ?? p.at); return { ...it, _t0: (t0 <= p._t0 + .05 && !it.enter && it.k !== 'stamp' && it.k !== 'pin') ? Math.min(t0, p._t0 - 1.2) : t0, _t1: it.t1 != null ? R(it.t1) : null }; });
    p._pups = {};
    for (const it of p._items) if (it.k === 'pup') { it._P = compilePup({ ...it, t0: it._t0 }); if (it.id) p._pups[it.id] = it; else p._pups[it.who] = it; }
    p._shakes = (p.shakes || []).map(s => [R(s[0]), s[1]]);
    if (p.cam && typeof p.cam !== 'function') p._camK = { z: p.cam.map(c => [R(c[0]), c[1], c[3]]), f: p.cam.map(c => [R(c[0]), c[2], c[3]]) };
  });
  for (const op of MAPOPS) op._t0 = R(op.t0);
  MAPOPS.sort((a, b) => a._t0 - b._t0);
  layout(); buildCam();
  EV = buildEvents();
}
// ---- sound events
function buildEvents() {
  const ev = [], add = (t, type, o = {}) => ev.push({ t: +(+t).toFixed(3), type, ...o });
  PANELS.forEach((p, i) => {
    const prev = PANELS[i - 1];
    if (p.fromAll) { add(p._pullOut, 'pullout', { d: 2.0 }); add(p._t0 - 1.3, 'pagein', { d: 1.3 }); }
    else if (prev && prev.page !== p.page) { add(p._t0 - 2.4, 'pageout', { d: .8 }); add(p._t0 - 1.4, 'pageslide', { d: .7 }); add(p._t0 - .7, 'pagein', { d: .7 }); }
    else if (prev) add(p._t0 - .55, p.y !== prev.y ? 'drop' : 'slide', { d: .55 });
    if (p.bg === 'title') add(p._t0 + .55, 'titleslap');
    for (const s of p._shakes) add(s[0], 'thump', { amp: s[1] });
    for (const it of p._items) {
      const t0 = it._t0;
      if (it.k === 'pup') { if (it.enter === 'pop') add(t0, 'popup'); for (const e of it._P.events) add(e.t, e.type, { who: it.who }); }
      else if (it.k === 'bub') add(t0, it.spiky ? 'shout' : 'bubble');
      else if (it.k === 'slip' || it.k === 'tag') add(t0, 'slip');
      else if (it.k === 'card') add(t0 + .3, 'slap', { soft: 1 });
      else if (it.k === 'stamp') add(t0, 'stamp');
      else if (it.k === 'pin') add(t0 + .3, 'pin');
      else if (it.k === 'prop') add(t0 + .3, 'drop');
      else if (it.k === 'doc') add(t0 + .35, 'paper');
      else if (it.k === 'tally') for (let k = 0; k < it.n; k += 1) add(t0 + k * (it.dt || .08), 'tick');
      else if (it.k === 'stack') for (let k = 0; k < it.n; k += 2) add(t0 + k * (it.dt || .09), 'sheet');
      else if (it.k === 'scissors') add(t0, 'snip', { d: it.d });
      if (it.sfx) add(t0 + (it.sfxOff || 0), it.sfx);
    }
  });
  for (const op of MAPOPS) {
    if (op.k === 'cut') { add(op._t0, 'print', { d: .4 }); add(op._t0 + .45, 'snip', { d: op.d || 1.2 }); add(op._t0 + .45 + (op.d || 1.2), 'whoosh', { d: .6 }); }
    if (op.k === 'tear') { add(op._t0, 'rip', { d: .35 }); add(op._t0 + .2, 'whoosh', { d: .5 }); }
    if (op.k === 'slap') add(op._t0, 'slap');
    if (op.k === 'glow') add(op._t0, 'glow');
    if (op.k === 'peel') add(op._t0, 'peel');
  }
  return ev.sort((a, b) => a.t - b.t);
}
