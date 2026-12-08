// 오지라퍼 — a film in the Isometric People Scene style.
// One building on one floor: the back office (y 6…20), the lobby (y −10…6) and the counter (y −22…−10).
// The narrator walks from the data desk, through the lobby, to the counter. Everything is a function of t.
import { C, W, H, TOPS, LEGS, iso, tri, mix, hex, css, TAU, clamp, lerp, seg, ss, eo, eio,
  onPlane, quad, fillPoly, rect, tracePath, font, phraseLayout, floorType, phraseBox, drawPerson, drawSeated } from './kit.js';

// ---------- narration (out/vo/*.wav, edge-tts ko-KR-SunHiNeural) ----------
export const VO_TEXT = [
  '저는 금융 데이터를 다루며 일을 시작했습니다.',
  '숫자가 맞지 않던 밤, 혼자 붙들고 있었습니다.',
  '먼저 알리고 함께 푸는 것, 그게 진짜 밥값이었습니다.',
  '모두가 망설이던 촬영을 먼저 맡자, 동료들이 모였습니다.',
  '하지만 데이터는, 고객의 고민까지 말해 주지 않았습니다.',
  '그래서 국민은행 스마트매니저로, 고객 앞에 섰습니다.',
  '하루 150명. 요청한 일 너머를, 한 번 더 살폈습니다.',
  '연금을 받는 분께는 혜택을, 다시 오신 분께는 안부를.',
  '모르는 건 아는 척하지 않고, 끝까지 답을 찾았습니다.',
  '그렇게 열 명 중 한 명은, 창구 전에 해결해 드렸습니다.',
  '저는 이런 사람을, 오지라퍼라고 부릅니다.',
  '한 고객을 넘어, 자녀의 청약부터 부모의 돌봄까지.',
  '금융 고민이 생기면, 가장 먼저 떠오르는 행원이 되겠습니다.',
];
export const VO_DUR = [3.119, 3.337, 3.849, 3.923, 3.792, 3.613, 3.995, 4.044, 3.899, 3.498, 3.077, 4.132, 3.994];
const LEAD = [1.7, .35, .35, .35, .35, .35, .35, .35, .35, .35, 1.5, .45, .45];
const TAIL = [.45, .45, .6, .7, .9, .45, .6, .5, .5, .8, 1.0, .7, 4.2];
export const S = [], VO = [];
{ let t = 0; for (let i = 0; i < 13; i++) { const len = LEAD[i] + VO_DUR[i] + TAIL[i]; VO.push(t + LEAD[i]); S.push([t, t + len]); t += len; } }
export const DUR = S[12][1];
const sh = i => S[i - 1];             // shots are numbered 1…13
const st = (i, d = 0) => S[i - 1][0] + d;

// ---------- palette & people ----------
const TEAL = '#2C5B60';              // the narrator's jacket: darker than every customer top
const ME = { i: 0, h: 1.72, top: TEAL, legs: LEGS[0] };
const P = (i, k, o = {}) => ({ i, h: 1.62 + ((i * 37) % 7) * .03, top: TOPS[k % 4], legs: LEGS[(k + 1) % 4], hairLong: i % 3 === 1, ...o });

// ---------- the place ----------
const X1 = 14, Y0 = -22, Y1 = 20, WALLH = 3.2;
const ENT = [-5.6, -3.4], ENT2 = [-11.2, -9.2];          // gaps in the near parapet (x = 14): lobby door, counter door
const DOOR = [10.0, 12.0];                                // door in the office partition (y = 6)
const MYDESK = { x: 1.6, y: 10.8 }, MYCHAIR = [3.15, 11.6];
const TEAMDESK = [[1.6, 13.4], [1.6, 16.0], [5.2, 13.4], [5.2, 16.0]];
const TEAMCHAIR = [[3.15, 14.2], [3.15, 16.8], [6.75, 14.2], [6.75, 16.8]];
const TRIPOD = [9.4, 8.6];
const KIOSK = { x: 11.2, y: -8.8 };                       // 0.6 × 0.6, screen on its +x face
const INFO = { x: 8.9, y: 3.0, w: .9, d: 1.6 };
const ROWS = [-7.0, -5.4, -3.8], SEATX = k => 2.7 + k * .75; // waiting chairs, ten a row, facing the counter (−y)
const COUNTER = { x0: 1.2, x1: 12.4, y0: -13.4, y1: -12.6 };
const WIN = [2.0, 4.6, 7.2];                              // counter windows; the third is the narrator's at the end
const STAFFY = -14.3, CUSTY = -11.75;
const FAMX = [6.5, 7.2, 7.9];

function ground(g) {
  g.fillStyle = '#EAE2D3'; g.fillRect(0, 0, W, H);       // outdoor concrete
  g.save(); g.strokeStyle = '#DDD3C1'; g.lineWidth = 1; g.globalAlpha = .7; g.beginPath();
  for (let x = -40; x <= 60; x += 4) { g.moveTo(...iso.P(x, -70, 0)); g.lineTo(...iso.P(x, 70, 0)); }
  for (let y = -70; y <= 70; y += 4) { g.moveTo(...iso.P(-40, y, 0)); g.lineTo(...iso.P(60, y, 0)); }
  g.stroke(); g.restore();
  // pavement band along the front of the building, and its kerb in the marking colour
  fillPoly(g, quad(rect(X1, X1 + 3.2, Y0 - 6, Y1 + 6), 0), '#E3DACA');
  fillPoly(g, quad(rect(X1 + 3.2, X1 + 3.35, Y0 - 6, Y1 + 6), 0), C.ginger, .8);
  // floors: office carpet, lobby stone, counter carpet
  fillPoly(g, quad(rect(0, X1, 6, Y1), 0), '#F2E5CE');
  fillPoly(g, quad(rect(0, X1, -10, 6), 0), '#F4ECDD');
  fillPoly(g, quad(rect(0, X1, Y0, -10), 0), '#F0E3CB');
  g.save(); g.strokeStyle = '#E6DBC8'; g.lineWidth = 1; g.beginPath();   // lobby slab grid, 1.6 m
  for (let x = 0; x <= X1; x += 1.6) { g.moveTo(...iso.P(x, -10, 0)); g.lineTo(...iso.P(x, 6, 0)); }
  for (let y = -10; y <= 6; y += 1.6) { g.moveTo(...iso.P(0, y, 0)); g.lineTo(...iso.P(X1, y, 0)); }
  g.stroke(); g.restore();
  // entrance mats (marking colour, pale)
  fillPoly(g, quad(rect(12.6, X1, ENT[0] + .2, ENT[1] - .2), 0), mix(C.ginger, '#F4ECDD', .55));
  fillPoly(g, quad(rect(12.6, X1, ENT2[0] + .2, ENT2[1] - .2), 0), mix(C.ginger, '#F0E3CB', .55));
}
function farWalls(g) {
  const T = tri('#E9DFCD', .3, .16);
  // wall facing +x along x = 0, with tall windows
  fillPoly(g, [iso.P(0, Y0, 0), iso.P(0, Y1, 0), iso.P(0, Y1, WALLH), iso.P(0, Y0, WALLH)], T[2]);
  for (let y = Y0 + 1.5; y < Y1 - 1; y += 3.2) fillPoly(g, [iso.P(.01, y, .9), iso.P(.01, y + 2.0, .9), iso.P(.01, y + 2.0, 2.6), iso.P(.01, y, 2.6)], hex(mix(C.glass, T[2], .35)));
  // wall facing +y along y = Y0
  fillPoly(g, [iso.P(0, Y0, 0), iso.P(X1, Y0, 0), iso.P(X1, Y0, WALLH), iso.P(0, Y0, WALLH)], T[1]);
  // wall tops (cut)
  fillPoly(g, [iso.P(-.25, Y0 - .25, WALLH), iso.P(-.25, Y1, WALLH), iso.P(0, Y1, WALLH), iso.P(0, Y0, WALLH)], T[0]);
  fillPoly(g, [iso.P(-.25, Y0 - .25, WALLH), iso.P(X1, Y0 - .25, WALLH), iso.P(X1, Y0, WALLH), iso.P(0, Y0, WALLH)], T[0]);
}
const fb = (z, h) => ({ bias: -(z + h / 2) });             // sort furniture by its footprint
function furniture(t) {
  const wood = tri('#D8C3A0'), desk = tri('#E7DAC2'), dark = tri('#4A4F4B'), green = tri(C.green), greenLt = tri(C.greenLt);
  // office partition at y = 6 (low, with a door) and the near parapets
  for (const [a, b] of [[0, DOOR[0]], [DOOR[1], X1]]) iso.box(a, 5.85, 0, b - a, .15, 1.1, tri('#E9DFCD', .3, .16), fb(0, 1.1));
  for (const [a, b] of [[Y0, ENT2[0]], [ENT2[1], ENT[0]], [ENT[1], Y1]]) iso.box(X1, a, 0, .25, b - a, .42, tri('#E9DFCD', .3, .16), { bias: -.21 });
  iso.box(0, Y1, 0, X1 + .25, .25, .42, tri('#E9DFCD', .3, .16), { bias: -.21 });
  // office desks, monitors, chairs
  const deskAt = (x, y, lit) => {
    iso.box(x, y, 0, .8, 1.6, .74, desk, fb(0, .74));
    iso.box(x + .08, y + .4, .74, .06, .8, .5, dark, { bias: -1.0, decal: lit });
  };
  deskAt(MYDESK.x, MYDESK.y, myScreen(t));
  TEAMDESK.forEach(([x, y], k) => deskAt(x, y, teamScreen(t, k)));
  for (const [x, y] of [MYCHAIR, ...TEAMCHAIR]) iso.box(x - .25, y - .25, 0, .5, .5, .45, green, fb(0, .45));
  // shelves on the back wall of the office
  for (let y = 7; y < 19; y += 3.3) iso.box(.05, y, 0, .45, 2.2, 1.9, wood, fb(0, 1.9));
  // tripod and camera (shot 4 onward)
  const tp = ss(seg(t, st(4, .15), st(4, .7)));
  if (tp > 0) {
    const [x, y] = TRIPOD, hh = 1.35 * tp;
    for (const [dx, dy] of [[.35, 0], [-.18, .3], [-.18, -.3]]) iso.line3([[x + dx * tp, y + dy * tp, 0], [x, y, hh]], '#3A3E3B', 3, { world: false });
    iso.box(x - .2, y - .14, hh, .4, .28, .26 * tp, tri('#3A3E3B'), fb(hh, .26));
  }
  // lobby: ticket kiosk, info desk, waiting chairs, plants
  iso.box(KIOSK.x, KIOSK.y, 0, .6, .6, 1.45, green, { bias: -.72, decal: kioskFace });
  iso.box(INFO.x, INFO.y, 0, INFO.w, INFO.d, .95, desk, fb(0, .95));
  iso.box(INFO.x + .1, INFO.y + .4, .95, .05, .7, .42, dark, { bias: -1.1, decal: infoFace(t) });
  for (const y of ROWS) for (let k = 0; k < 10; k++) iso.box(SEATX(k) - .27, y - .22, 0, .54, .5, .42, greenLt, fb(0, .42));
  for (const [x, y] of [[.9, 5.2], [.9, -9.2]]) { iso.cyl(x, y, 0, .32, .5, tri('#C9B79A'), fb(0, .5)); iso.sphere(x, y, 1.05, .55, tri('#7C9A6E'), { hi: false, bias: -.8 }); }
  // the counter: one long low desk, staff chairs behind, customer chairs in front
  iso.box(COUNTER.x0, COUNTER.y0, 0, COUNTER.x1 - COUNTER.x0, COUNTER.y1 - COUNTER.y0, 1.02, tri('#E9DFCD', .3, .16), { bias: -.5, decal: counterBand });
  for (const x of WIN) {
    iso.box(x - .26, STAFFY - .22, 0, .52, .5, .45, green, fb(0, .45));
    iso.box(x + 1.05, COUNTER.y0 + .1, 1.02, .05, .6, .45, tri(C.glass), { bias: -1.2 });   // divider between windows
  }
  const lit = famLight(t);
  FAMX.forEach((x, k) => iso.box(x - .26, CUSTY - .22, 0, .52, .5, .42, tri(hex(mix(C.greenLt, C.accent, .6 * lit[k]))), fb(0, .42)));
  for (const x of [2.0, 4.6]) iso.box(x - .26, CUSTY - .22, 0, .52, .5, .42, greenLt, fb(0, .42));
  // filing cabinets behind the counter
  for (let x = 1; x < 10; x += 2.4) iso.box(x, Y0 + .1, 0, 1.6, .5, 1.3, tri('#D9CCB4'), fb(0, 1.3));
}
function counterBand(iso2, b) {   // a thin band of the subject hue along the counter's +y face
  const g = iso.g; fillPoly(g, [iso.P(b.x, b.y + b.d, .78), iso.P(b.x + b.w, b.y + b.d, .78), iso.P(b.x + b.w, b.y + b.d, .88), iso.P(b.x, b.y + b.d, .88)], C.green);
}
function kioskFace(iso2, b) {
  const g = iso.g; fillPoly(g, [iso.P(b.x + b.w + .005, b.y + .1, 1.3), iso.P(b.x + b.w + .005, b.y + .5, 1.3), iso.P(b.x + b.w + .005, b.y + .5, .95), iso.P(b.x + b.w + .005, b.y + .1, .95)], '#DCE7E0');
  fillPoly(g, [iso.P(b.x + b.w + .005, b.y + .2, .7), iso.P(b.x + b.w + .005, b.y + .4, .7), iso.P(b.x + b.w + .005, b.y + .4, .62), iso.P(b.x + b.w + .005, b.y + .2, .62)], C.ink);
}
// the narrator's monitor: two bars that should match. At night the right one is wrong (accent); once the team has it, they match.
function myScreen(t) {
  return (iso2, b) => {
    const g = iso.g, x = b.x + b.w + .004, y0 = b.y + .06, y1 = b.y + b.d - .06, z0 = b.z + .06, z1 = b.z + b.h - .06;
    fillPoly(g, [iso.P(x, y0, z1), iso.P(x, y1, z1), iso.P(x, y1, z0), iso.P(x, y0, z0)], '#2F3532');
    const wrong = ss(seg(t, st(2, .4), st(2, 1.2))) * (1 - ss(seg(t, st(3, 2.4), st(3, 3.1))));
    const hA = .26, hB = lerp(.26, .14, wrong);
    const bar = (yy, h, col) => fillPoly(g, [iso.P(x, yy, z0 + .04 + h), iso.P(x, yy - .16, z0 + .04 + h), iso.P(x, yy - .16, z0 + .04), iso.P(x, yy, z0 + .04)], col);
    bar(y1 - .14, hA, C.greenLt); bar(y1 - .4, hB, wrong > .5 ? C.accent : C.greenLt);
  };
}
function teamScreen(t, k) {
  const on = ss(seg(t, st(3, .6 + k * .35), st(3, .9 + k * .35)));
  return (iso2, b) => {
    const g = iso.g, x = b.x + b.w + .004;
    fillPoly(g, [iso.P(x, b.y + .06, b.z + b.h - .06), iso.P(x, b.y + b.d - .06, b.z + b.h - .06), iso.P(x, b.y + b.d - .06, b.z + .06), iso.P(x, b.y + .06, b.z + .06)], hex(mix('#2F3532', C.greenLt, on)));
  };
}
function infoFace(t) {
  const on = ss(seg(t, st(9, .9), st(9, 1.3)));
  return (iso2, b) => { const g = iso.g, x = b.x + b.w + .004; fillPoly(g, [iso.P(x, b.y + .06, b.z + b.h - .05), iso.P(x, b.y + b.d - .06, b.z + b.h - .05), iso.P(x, b.y + b.d - .06, b.z + .05), iso.P(x, b.y + .06, b.z + .05)], hex(mix('#2F3532', C.greenLt, on))); };
}
const famLight = t => FAMX.map((_, k) => ss(seg(t, st(12, .5 + k * .3), st(12, .8 + k * .3))));

// the office roof: a paper flap hinged on its far edge (x = 0); it turns up and over, then glides away
function officeLid(g, t, phase) {
  const u = seg(t, .25, 1.55), th = eio(u) * Math.PI, slide = eio(seg(t, 1.55, 2.4)) * 22;
  if (slide >= 21.9) return;
  const behind = th > Math.PI / 2;
  if ((phase === 'back') !== behind) return;
  const R = (x, y) => [x * Math.cos(th) - slide, y, WALLH + x * Math.sin(th)];
  const pts = [R(0, 5.85), R(X1 + .25, 5.85), R(X1 + .25, Y1 + .25), R(0, Y1 + .25)].map(p => iso.P(...p));
  fillPoly(g, pts, behind ? '#FAF4E8' : '#D9CBB3');
  if (!behind) { // ridge seams so it reads as a roof, not a card
    g.save(); g.strokeStyle = '#CDBEA4'; g.lineWidth = 2; g.beginPath();
    for (let y = 7; y < Y1; y += 2) { const a = iso.P(...R(0, y)), b = iso.P(...R(X1 + .25, y)); g.moveTo(...a); g.lineTo(...b); }
    g.stroke(); g.restore();
  }
}

// ---------- actors: segments of sitting, standing and walking ----------
const ACT = [];
function actor(p, t0, x, y) { const A = { p, segs: [], t: t0, x, y, vin: t0, vout: 1e9, fin: 0 }; ACT.push(A); return A; }
const B = {
  sit(A, sx, sy, until, o = {}) { A.segs.push({ k: 'sit', t0: A.t, t1: until, x: sx, y: sy, px: A.x, py: A.y, fin: o.fin ?? true, fout: o.fout ?? true }); A.t = until; return A; },
  stand(A, until) { if (until > A.t) A.segs.push({ k: 'stand', t0: A.t, t1: until, x: A.x, y: A.y }); A.t = Math.max(A.t, until); return A; },
  walk(A, pts, v = 1.3) {
    const P0 = [[A.x, A.y], ...pts]; let L = 0; const d = [0];
    for (let i = 1; i < P0.length; i++) { L += Math.hypot(P0[i][0] - P0[i - 1][0], P0[i][1] - P0[i - 1][1]); d.push(L); }
    const dur = Math.max(.6, L / v);
    A.segs.push({ k: 'walk', t0: A.t, t1: A.t + dur, pts: P0, d, L });
    A.t += dur; [A.x, A.y] = P0[P0.length - 1]; return A;
  },
};
function along(s, f) {
  const D = f * s.L; let i = 1; while (i < s.d.length - 1 && s.d[i] < D) i++;
  const a = s.pts[i - 1], b = s.pts[i], u = (D - s.d[i - 1]) / ((s.d[i] - s.d[i - 1]) || 1);
  return [lerp(a[0], b[0], clamp(u)), lerp(a[1], b[1], clamp(u))];
}
function drawActor(A, t, mark = 0) {
  if (t < A.vin - .4 || t > A.vout + .4) return;
  const vis = ss(seg(t, A.vin - .4, A.vin)) * (1 - ss(seg(t, A.vout, A.vout + .4)));
  let s = A.segs.find(s => t >= s.t0 && t < s.t1) || (t < A.segs[0].t0 ? A.segs[0] : A.segs[A.segs.length - 1]);
  if (s.k === 'sit') {
    const fi = s.fin ? ss(seg(t, s.t0, s.t0 + .4)) : 1, fo = s.fout ? 1 - ss(seg(t, s.t1 - .4, s.t1)) : 1, a = Math.min(fi, fo);
    if (a > 0) seated(A.p, s.x, s.y, vis * a, mark);
    if (a < 1) standing(A.p, s.px, s.py, {}, vis * (1 - a), mark);
    return;
  }
  if (s.k === 'stand') { standing(A.p, s.x, s.y, {}, vis, mark); return; }
  const f = t < s.t0 ? 0 : t >= s.t1 ? 1 : ss((t - s.t0) / (s.t1 - s.t0));
  const [x, y] = along(s, f), moving = t > s.t0 && t < s.t1;
  standing(A.p, x, y, { walking: moving, phase: f * s.L * 4.2 }, vis, mark);
}
function standing(p, x, y, pose, a, mark) {
  if (a <= 0) return;
  globalThis.__POS?.push({ i: p.i, k: 'w', x, y, a });
  iso.bill(x, y, 0, gg => { gg.globalAlpha *= a; drawPerson(gg, p, pose); if (mark > 0) marker(gg, p.h + .35, mark); }, { r: 2 });
}
function seated(p, x, y, a, mark) {
  globalThis.__POS?.push({ i: p.i, k: 's', x, y, a });
  const s = p.h / 1.7;
  iso.bill(x, y + .02, 0, gg => { gg.globalAlpha *= a; gg.scale(s, s); gg.translate(0, .32); drawSeated(gg, p); gg.translate(0, -.32); if (mark > 0) marker(gg, 1.45, mark); }, { r: 2, bias: .45 });
}
function marker(gg, y, a) { gg.save(); gg.globalAlpha *= a; gg.fillStyle = C.accent; gg.beginPath(); gg.moveTo(-.13, -y - .22); gg.lineTo(.13, -y - .22); gg.lineTo(0, -y); gg.closePath(); gg.fill(); gg.restore(); }

// --- the narrator ---
const me = actor(ME, -1, ...MYCHAIR);
B.sit(me, ...MYCHAIR, st(3, .5), { fin: false });
me.x = MYCHAIR[0] + .7; me.y = MYCHAIR[1];
me.segs[0].px = me.x; me.segs[0].py = me.y;
B.walk(me, [[4.3, 11.6], [4.3, 15.5]], 1.2); B.stand(me, st(4, .5));
B.walk(me, [[4.3, 12.9], [8.6, 9.5]], 1.5); B.stand(me, st(5, .2));
B.walk(me, [[8.4, 7.9], [11.0, 7.6], [11.0, 5.0], [10.4, -.6]], 1.45); B.stand(me, st(8, .2));
B.walk(me, [[11.7, -7.75]], 1.4); B.stand(me, st(8, 2.0));                 // beside the customer at the kiosk
B.walk(me, [[10.4, -5.95]], 1.3); B.stand(me, st(9, .3));                // to the regular, seated on row 2
B.walk(me, [[10.5, -1.0], [10.4, 3.6]], 1.4); B.stand(me, st(9, 2.4));  // to the info desk to check
B.walk(me, [[10.5, -1.0], [10.4, -5.95]], 1.5); B.stand(me, st(10, .5)); // back with the answer
B.walk(me, [[10.5, -7.6]], 1.0); B.stand(me, st(12, 0));
// a cut at the start of shot 12: the narrator is now behind the counter, at the third window
const me2 = actor({ ...ME, i: 99 }, st(12), WIN[2], STAFFY); me2.vin = st(12) + .4; me.vout = st(12) - .4;
B.sit(me2, WIN[2], STAFFY, DUR + 1, { fin: false });

// --- the team (back office) ---
const team = TEAMCHAIR.map((c, k) => actor(P(1 + k, k), -1, ...c));
const GATHER = [[3.6, 14.75], [3.6, 16.3], [4.95, 15.1], [5.6, 15.55]];
const ROUTE1 = [[[3.6, 14.75]], [[3.6, 16.3]], [[6.75, 15.4], [4.95, 15.4], [4.95, 15.1]], [[6.75, 15.7], [5.6, 15.6]]];
const AROUND = [[10.5, 9.8], [7.5, 10.6], [9.5, 10.5], [8.5, 11.0]];
const LEAVE = [0, 3, 1, 2];   // order out of the huddle: nearest the gap first; the first to go walks farthest
team.forEach((A, k) => {
  const [cx, cy] = TEAMCHAIR[k];
  A.x = cx + (k < 2 ? .55 : .0); A.y = cy + (k < 2 ? 0 : .7);
  B.sit(A, cx, cy, st(3, .9 + k * .3), { fin: false }); A.segs[0].px = A.x; A.segs[0].py = A.y;
  B.walk(A, ROUTE1[k].slice(k < 2 ? 0 : 1), 1.2); B.stand(A, st(4, 1.5 + LEAVE[k] * 1.2));
  B.walk(A, [[4.6, 12.7], AROUND[k]], 1.35); B.stand(A, DUR + 1);
});
for (const A of team) A.vout = sh(5)[1] + 1;

// --- the lobby: people already waiting, people arriving, and the regular on row 2 ---
const SEAT = (r, k) => [SEATX(k), ROWS[r]], LEG = (r, k) => [SEATX(k), ROWS[r] - .55];
const pre = [];
{ let n = 10;
  for (let k = 0; k < 10; k++) pre.push([0, k]);                                   // the front row is full: these ten wait for the counter
  for (const [r, k] of [[1, 1], [1, 4], [1, 9], [2, 0], [2, 3], [2, 6], [2, 8]]) pre.push([r, k]);
  pre.forEach(([r, k], j) => { const A = actor(P(10 + j, j + r), -1, ...LEG(r, k)); A.seat = [r, k]; B.sit(A, ...SEAT(r, k), DUR + 1, { fin: false, fout: false }); });
}
const front = ACT.filter(A => A.seat && A.seat[0] === 0);
const regular = ACT.find(A => A.seat && A.seat[0] === 1 && A.seat[1] === 9); regular.p.hair = '#B9B3A9';
// arrivals: through the lobby door, a ticket at the kiosk, then a seat (weave: every other chair)
const FREE = [[1, 0], [1, 2], [1, 6], [1, 8], [2, 1], [2, 5], [2, 9], [1, 3], [2, 7], [1, 5], [2, 2], [1, 7]];
const ARR = [];
FREE.slice(0, 3).forEach(([r, k], j) => {
  const t0 = st(5, 1.2) + j * 3.2, A = actor(P(40 + j, j + 2), t0, X1 + 1.2, -4.5); A.vin = t0 + .5;
  B.walk(A, [[12.4, -4.5], [12.4, -8.5]], 1.35); B.stand(A, A.t + .7);
  B.walk(A, [[10.2, ROWS[r] - .55], LEG(r, k)], 1.35);
  B.sit(A, ...SEAT(r, k), DUR + 1, { fout: false }); ARR.push(A);
});
// the customer at the kiosk in shot 8 (pension), who meets the narrator
const pens = actor(P(70, 1, { hair: '#9E978C' }), st(7, 1.4), X1 + 1.2, -4.5); pens.vin = st(7, 1.9);
B.walk(pens, [[12.4, -4.5], [12.4, -8.45]], 1.3); B.stand(pens, st(8, 2.3));
B.walk(pens, [[12.4, -4.5], [X1 + 1.2, -4.5]], 1.3); pens.vout = pens.t - .6;
// shot 10: one of the ten on the front row has been helped by the narrator and leaves before the counter (accent path)
const solved = front[7];
{ const s = solved.segs[0]; s.t1 = st(10, 1.3); s.fout = true; solved.x = s.px; solved.y = s.py; solved.t = s.t1;
  B.walk(solved, [[11.6, -7.55], [12.7, -6.2], [12.7, -4.5], [X1 + 1.3, -4.5]], 1.3); solved.vout = solved.t - .5; B.stand(solved, DUR + 1); }
const EXIT = [[SEATX(7), -7.55], [11.6, -7.55], [12.7, -6.2], [12.7, -4.5], [X1 + 1.3, -4.5]];
// the counter is already working: staff at windows 1 and 2, a customer at each
[[0, 90], [1, 91]].forEach(([w, i]) => { const A = actor(P(i, w + 1), -1, WIN[w], STAFFY); B.sit(A, WIN[w], STAFFY, DUR + 1, { fin: false, fout: false });
  const Cu = actor(P(i + 10, w + 2), -1, WIN[w], CUSTY + .6); B.sit(Cu, WIN[w], CUSTY, DUR + 1, { fin: false, fout: false }); });
// shot 12: a family comes in through the counter door: parent, child, grandparent
const fam = [actor(P(80, 2), st(12, -1.8), X1 + 1.2, -10.2), actor(P(81, 0, { h: 1.12, hairLong: false }), st(12, -1.0), X1 + 1.2, -10.2), actor(P(82, 3, { hair: '#BDB6AA', h: 1.6 }), st(12, -.4), X1 + 1.2, -10.2)];
fam.forEach((A, k) => { A.vin = A.t + .5; B.walk(A, [[FAMX[k], -10.25 - (k === 1 ? .0 : 0)], [FAMX[k], -11.2]], k === 2 ? 1.05 : 1.25); B.sit(A, FAMX[k], CUSTY, DUR + 1, { fout: false }); });

// ---------- floor type ----------
const PH = {
  t1: { x: 10.6, y: 18.2, t0: st(1, 1.9), t1: sh(1)[1] - .2, lines: [[['데이', 'B'], ['터', 'A']]] },
  t2: { x: 9.0, y: 15.0, t0: st(2, .6), t1: sh(2)[1] - .2, lines: [[['밤', 'A']]] },
  t3: { x: 10.6, y: 18.4, t0: st(3, 1.9), t1: sh(3)[1] - .2, lines: [[['밥', 'A'], ['값', 'B']]] },
  t4: { x: 12.6, y: 13.8, t0: st(4, 1.2), t1: sh(4)[1] - .2, lines: [[['먼', 'A'], ['저', 'B']]] },
  t6: { x: 13.1, y: 4.6, t0: st(6, 1.6), t1: sh(6)[1] - .2, lines: [[['고객 ', 'B'], ['앞', 'A']]] },
  t7: { x: 13.1, y: 4.4, t0: st(7, .5), t1: sh(7)[1] - .2, lines: [[['150', 'na'], ['명', 'B']], [['한 번 더', 's']]] },
  t8: { x: 13.3, y: -.2, t0: st(8, 2.3), t1: sh(8)[1] - .2, lines: [[['안', 'A'], ['부', 'B']]] },
  t9: { x: 13.1, y: 4.4, t0: st(9, 1.4), t1: sh(9)[1] - .2, lines: [[['끝', 'A'], ['까지', 'B']]] },
  t10: { x: 13.3, y: 1.6, scale: .85, t0: st(10, .5), t1: sh(10)[1] - .2, lines: [[['10', 'na'], ['명 중 ', 's'], ['1', 'nsa'], ['명', 's']]] },
  t11: { x: 13.5, y: 4.6, t0: st(11, 1.55), t1: DUR + 5, scale: 1.45, lines: [[['오', 'A'], ['지라퍼', 'B']]] },
  t12: { x: 12.9, y: -14.6, t0: st(12, 1.4), t1: sh(12)[1] - .2, lines: [[['가', 'B'], ['족', 'A']]] },
  t13: { x: 12.9, y: -14.4, t0: st(13, .9), t1: DUR + 5, scale: .82, lines: [[['가장 ', 'B'], ['먼', 'A'], ['저', 'B']]] },
};
const LAY = {}; for (const k in PH) LAY[k] = phraseLayout(PH[k]);
const SHOT_TYPE = [['t1'], ['t2'], ['t3'], ['t4'], [], ['t6'], ['t7'], ['t8'], ['t9'], ['t10'], ['t11'], ['t12'], ['t13', 't11']];

// ---------- camera ----------
const K = (a, b, u) => ({ x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u), z: lerp(a.z, b.z, u), k: lerp(a.k, b.k, u) });
const CAM = [
  [{ x: 5.4, y: 14.5, z: 7.5, k: 31 }, { x: 5.4, y: 13.8, z: .6, k: 64 }],    // 1 tilt down as the roof lifts
  [{ x: 4.2, y: 12.8, z: .7, k: 76 }, { x: 3.8, y: 12.4, z: .7, k: 86 }],     // 2 push in on the desk at night
  [{ x: 5.0, y: 14.0, z: .5, k: 74 }, { x: 5.6, y: 13.8, z: .5, k: 66 }],     // 3 step back: the whole incident
  [{ x: 7.6, y: 12.0, z: .5, k: 64 }, { x: 7.7, y: 11.9, z: .5, k: 66 }],     // 4 locked
  [{ x: 8.6, y: 9.6, z: .5, k: 56 }, { x: 10.2, y: -1.2, z: .5, k: 50 }],     // 5 travel with the narrator
  [{ x: 10.4, y: -1.0, z: .5, k: 62 }, { x: 10.0, y: -1.6, z: .9, k: 56 }],    // 6 rise to see the lobby
  [{ x: 9.8, y: -2.0, z: .9, k: 56 }, { x: 9.8, y: -2.4, z: .9, k: 58 }],
  [{ x: 11.2, y: -5.4, z: .5, k: 72 }, { x: 11.0, y: -4.2, z: .5, k: 74 }],   // 8 follow the narrator: kiosk, then the regular
  [{ x: 11.2, y: .6, z: .5, k: 70 }, { x: 11.0, y: -.8, z: .5, k: 70 }],      // 9 the info desk and back
  [{ x: 9.8, y: -3.4, z: .5, k: 60 }, { x: 10.0, y: -3.2, z: .5, k: 58 }],     // 10 one whole incident
  [{ x: 10.8, y: -.2, z: .5, k: 56 }, { x: 10.8, y: -.2, z: .5, k: 56 }],     // 11 locked, nearly silent
  [{ x: 8.8, y: -12.8, z: .6, k: 64 }, { x: 8.6, y: -13.2, z: .6, k: 72 }],   // 12 push in on the counter
  [{ x: 8.8, y: -14.0, z: .6, k: 68 }, { x: 7.0, y: -1.0, z: 0, k: 32 }],     // 13 scale jump: the whole building
];
export function camAt(t) {
  let i = S.findIndex(([a, b]) => t >= a && t < b); if (i < 0) i = 12;
  const [a, b] = S[i], u = seg(t, a, b), [A, Bc] = CAM[i];
  if (i === 0) return K(A, Bc, eio(seg(t, .2, 2.6)));
  if (i === 4) return K(A, Bc, eio(seg(t, a + .3, b + .2)));
  if (i === 12) { const v = seg(t, a + .9, a + 4.4); return K(A, Bc, eio(v)); }
  return K(A, Bc, ss(u));
}

// ---------- marks on the floor: "stand here" outlines, the accent path out ----------
function standHere(g, x, y, a, r = .55) {
  if (a <= 0) return; g.save(); g.globalAlpha *= a; g.strokeStyle = C.accent; g.lineWidth = Math.max(2, iso.cam.k * .05); g.lineJoin = 'round';
  g.beginPath(); for (const [dx, dy] of [[-r, -r], [r, -r], [r, r], [-r, r]]) g.lineTo(...iso.P(x + dx, y + dy, 0)); g.closePath(); g.stroke(); g.restore();
}
function exitPath(g, t) {
  const grow = ss(seg(t, st(10, .9), st(10, 1.9))), fade = 1 - ss(seg(t, st(10, 4.0), st(10, 4.6)));
  if (grow <= 0 || fade <= 0) return;
  g.save(); g.globalAlpha = .9 * fade; g.strokeStyle = C.accent; g.lineWidth = iso.cam.k * .14; g.lineCap = 'round'; g.lineJoin = 'round';
  tracePath(g, EXIT.map(([x, y]) => iso.P(x, y, 0)), grow);
  // arrow head at the door
  if (grow > .98) { const a = iso.P(X1 + .2, -4.5, 0), b = iso.P(X1 + .9, -4.5, 0); g.fillStyle = C.accent; const dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L, ny = dx / L, w = iso.cam.k * .3;
    g.beginPath(); g.moveTo(b[0], b[1]); g.lineTo(a[0] + nx * w, a[1] + ny * w); g.lineTo(a[0] - nx * w, a[1] - ny * w); g.closePath(); g.fill(); }
  g.restore();
}

// ---------- subtitles: one Korean line on a pale bar ----------
export const CUES = VO.map((t0, i) => ({ t0: t0 - .05, t1: Math.min(t0 + VO_DUR[i] + .35, (VO[i + 1] ?? 1e9) - .1), text: VO_TEXT[i] }));
const SUBY = 1008;
function subtitles(g, t) {
  for (const s of CUES) {
    if (t < s.t0 || t >= s.t1) continue;
    g.save(); g.font = font(500, 36); const w = g.measureText(s.text).width + 44;
    g.fillStyle = 'rgba(250,245,236,.88)'; g.beginPath(); g.roundRect(W / 2 - w / 2, SUBY - 44, w, 60, 6); g.fill();
    g.fillStyle = C.ink; g.textAlign = 'center'; g.textBaseline = 'alphabetic'; g.fillText(s.text, W / 2, SUBY);
    g.restore();
  }
}

// ======================================================================
export function render(g, t, Q) {
  iso.g = g; iso.cam = camAt(t);
  ground(g);
  // floor marks under everything
  if (t >= st(8) && t < sh(8)[1]) standHere(g, 12.4, -8.45, ss(seg(t, st(8, 1.6), st(8, 1.9))) * (1 - ss(seg(t, st(8, 2.0), st(8, 2.5)))));
  if (t >= st(8, 2.0) && t < sh(8)[1]) standHere(g, SEATX(9), ROWS[1], ss(seg(t, st(8, 2.3), st(8, 2.8))), .5);
  exitPath(g, t);
  const shot = S.findIndex(([a, b]) => t >= a && t < b), keys = SHOT_TYPE[shot < 0 ? 12 : shot];
  for (const k of keys) floorType(g, t, PH[k], LAY[k], k === 't11' && shot !== 10 ? ss(seg(t, st(13, 2.6), st(13, 3.6))) : 1);
  farWalls(g);
  if (t < 3) officeLid(g, t, 'back');
  furniture(t);
  const markMe = t >= st(5, 2.4) && t < st(7) ? 1 : 0;
  for (const A of ACT) {
    let m = 0;
    if (A === me) m = Math.max(markMe ? ss(seg(t, st(5, 2.4), st(5, 2.9))) * (1 - ss(seg(t, st(6, 2.6), st(6, 3.1)))) : 0, t < sh(1)[1] ? ss(seg(t, 2.0, 2.5)) * (1 - ss(seg(t, sh(1)[1] - .5, sh(1)[1]))) : 0);
    if (A === solved) m = ss(seg(t, st(10, .2), st(10, .7))) * (1 - ss(seg(t, st(10, 4.0), st(10, 4.5))));
    if (A === me2) m = ss(seg(t, st(13, .4), st(13, .9))) * (1 - ss(seg(t, st(13, 3.0), st(13, 3.6))));
    drawActor(A, t, m);
  }
  iso.flush();
  if (t < 3) officeLid(g, t, 'front');
  // night falls on the back office in shot 2, and lifts as the team comes in
  const night = ss(seg(t, st(2, .1), st(2, 1.0))) * (1 - ss(seg(t, st(3, 1.0), st(3, 2.2))));
  if (night > 0) {
    g.save(); g.globalAlpha = .38 * night; g.fillStyle = '#3B3128'; g.fillRect(0, 0, W, H); g.restore();
    // the desk lamp pool around the narrator stays warm
    g.save(); g.globalAlpha = .55 * night; g.globalCompositeOperation = 'lighter';
    const [sx, sy] = iso.P(2.6, 11.6, .6), r = iso.cam.k * 1.6, gr = g.createRadialGradient(sx, sy, 0, sx, sy, r);
    gr.addColorStop(0, 'rgba(120,88,40,.9)'); gr.addColorStop(1, 'rgba(120,88,40,0)'); g.fillStyle = gr; g.fillRect(sx - r, sy - r, 2 * r, 2 * r); g.restore();
    floorType(g, t, PH.t2, LAY.t2);
  }
  if (!Q.has('nosub')) subtitles(g, t);
}

// ---------- readcheck ----------
export function texts(t) {
  iso.cam = camAt(t); const out = [];
  let i = S.findIndex(([a, b]) => t >= a && t < b); if (i < 0) i = 12;
  for (const k of SHOT_TYPE[i]) {
    const P = PH[k], L = LAY[k]; if (t < L[0].tc || t >= P.t1) continue;
    for (const li of [...new Set(L.map(c => c.li))]) out.push({ id: `${k}.${li}`, text: L.filter(c => c.li === li).map(c => c.ch).join(''), pass: k === 't11' && i === 12, ...phraseBox(P, L, li) });
  }
  return out;
}

// ---------- sound cues ----------
export function events() {
  const ev = [], E = (t, type, o = {}) => ev.push({ t: +t.toFixed(3), type, ...o });
  E(0, 'timeline', { S, VO, VO_DUR, DUR });
  E(.25, 'lid_open'); E(1.55, 'lid_rest');
  E(st(2, .1), 'night'); E(st(2, .8), 'wrong');
  E(st(3, .5), 'stand'); team.forEach((A, k) => E(A.segs[0].t1 - .3, 'stand'));
  [0, 1, 2, 3].forEach(k => E(st(3, .6 + k * .35), 'screen', { k }));
  E(st(3, 2.6), 'fixed');
  E(st(4, .15), 'tripod'); E(st(4, .75), 'click');
  E(st(5, .9), 'door'); E(st(5, 2.4), 'ambience_in');
  for (const A of ARR) { E(A.segs[1].t0 + .15, 'ticket'); E(A.segs[3].t0 + .2, 'sit'); }
  E(pens.segs[1].t0 + .15, 'ticket');
  E(st(8, .9), 'mark'); E(st(8, 2.3), 'mark');
  E(st(9, .9), 'screen', { k: 4 });
  E(st(10, .2), 'mark'); E(st(10, .9), 'path'); E(st(10, 1.3), 'stand');
  E(st(11), 'hush'); E(st(12), 'cut'); E(st(12, .1), 'chime');
  famLight(0).forEach((_, k) => E(st(12, .5 + k * .3), 'light', { k }));
  fam.forEach(A => E(A.segs[1].t0 + .25, 'sit'));
  E(st(13, .9), 'pull');
  const walkers = [me, ...team, ...ARR, pens, solved, ...fam];
  for (const A of walkers) for (const s of A.segs) if (s.k === 'walk') for (let u = s.t0 + .25; u < s.t1 - .1; u += .42) E(u, 'step', { child: A.p.h < 1.3 });
  for (const k of Object.keys(PH)) LAY[k].forEach((c, i) => E(c.tc, 'char', { p: k, i, big: c.size >= 1.4, acc: c.col === C.accent }));
  VO.forEach((t, i) => E(t, 'vo', { id: `V${String(i + 1).padStart(2, '0')}`, dur: VO_DUR[i] }));
  return ev.sort((a, b) => a.t - b.t);
}
