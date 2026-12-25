import { T, V, clamp, lerp, ss, lin, eOut, eIn, eIO, expo, spring, keys, pulse, env, beatTime, beatIdx, noise1, hash, W, H, PAL, mat, mesh, snowfall, TEX, sprite } from './core.js';
import { makeIsland, px, hgt } from './island.js';
import { flakeGeo, sleigh, reindeer } from './props.js';
import { ENV, makeEnv, makeBaubles, makeSky, makeWhite, makeCard, makeMarquee, makeTree, makeFireworks, makeGlobe } from './sets.js';
const lights = await (await fetch('/m/lights.json')).json(); const lightAt = s => lights[clamp(Math.round(s * 30), 0, lights.length - 1)];
const cam = new T.PerspectiveCamera(40, 16 / 9, .05, 900);
const look = (p, t, fov = 40, roll = 0) => { cam.position.set(...p); cam.up.set(Math.sin(roll), Math.cos(roll), 0); cam.lookAt(...t); cam.fov = fov; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); return cam; };
// hand-held life on top of the keyed path
const path = (ks, s, amp = .05) => { const k = keys(ks, s), q = s + 50; for (let i = 0; i < 3; i++) { k[i] += amp * noise1(q * .7 + i * 9); k[i + 3] += amp * .5 * noise1(q * .6 + i * 13); } return look(k.slice(0, 3), k.slice(3, 6), k[6] ?? 40, k[7] ?? 0); };
const place = (o, x, y, z) => { o.position.set(x, y, z).applyMatrix4(cam.matrixWorld); o.quaternion.copy(cam.quaternion); };
export const CUT = [-5, 8.68, 16.28, 27.6, 34.64, 43.47, 51.12, 59.8, 67.87, 76.44, 93];
let I, BA, SK, WH, CA, MQ, TR, FW, GL, flake, wipeA, wipeB, sled, gsnow, landing;
// ---------- on-screen words ----------
function line(x, txt, cx, y, size, s, a, b, o = {}) {
  if (s < a || s > b) return false; const f = `${o.w || 700} ${size}px ${o.font || '"Gowun Batang"'}`; x.font = f; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; const tr = o.track ?? size * .02, chars = [...txt], ws = chars.map(c => x.measureText(c).width + tr), tot = ws.reduce((p, c) => p + c, 0) - tr; let px0 = o.left ? cx : cx - tot / 2; const out = 1 - ss(b - .4, b, s);
  chars.forEach((c, i) => { const q = lin(0, .5, s - a - i * (o.st ?? .055)); if (q > 0) { x.globalAlpha = q * out; const bl = (1 - q) * 10 + (1 - out) * 8; x.filter = bl > .3 ? `blur(${bl.toFixed(1)}px)` : 'none'; x.shadowColor = o.shadow || 'rgba(8,4,40,.85)'; x.shadowBlur = size * .4; x.fillStyle = o.fill || '#fff8ea'; x.fillText(c, px0, y); x.shadowBlur = size * .12; x.fillText(c, px0, y); } px0 += ws[i]; }); x.globalAlpha = 1; x.filter = 'none'; x.shadowBlur = 0; return true;
}
const shadeBottom = (x, a) => { const g = x.createLinearGradient(0, H * .66, 0, H); g.addColorStop(0, 'rgba(6,4,28,0)'); g.addColorStop(1, `rgba(6,4,28,${.55 * a})`); x.fillStyle = g; x.fillRect(0, H * .66, W, H * .34); };

export async function init(R) {
  makeEnv(R); I = makeIsland(); BA = makeBaubles(); SK = makeSky(); WH = makeWhite(); CA = makeCard(); MQ = makeMarquee(); TR = makeTree(); FW = makeFireworks(I.S); GL = makeGlobe(I.S); I.U.setGlobe(false);
  flake = mesh(flakeGeo(1, .06), new T.MeshStandardMaterial({ color: 0xeaf6ff, roughness: .12, metalness: .15, envMap: ENV, envMapIntensity: 2.2, emissive: 0x80b0ff, emissiveIntensity: 1.0 }), 0, 0, 0, false); I.S.add(flake); { const g = sprite(TEX.soft, 0x8fb8ff, .42, 4.2), h = sprite(TEX.star, 0xdcecff, .7, 3.4); g.material.fog = h.material.fog = false; flake.add(g, h); }
  const rb = () => { const m = mesh(new T.SphereGeometry(1, 64, 48), mat(0xd01226, { metalness: .8, roughness: .16, envMap: ENV, envMapIntensity: 1.7 }), 0, 0, 0, false); m.material.fog = false; return m; }; wipeA = rb(); I.S.add(wipeA); wipeB = rb(); BA.S.add(wipeB);
  sled = new T.Group(); I.S.add(sled); const sl = sleigh(6.8); sl.position.x = -3.2; sled.add(sl); sled.userData.deer = [[5.6, .62], [5.9, -.62], [8.6, .62], [8.9, -.62]].map(([x, z], i) => { const d = reindeer(i === 2); d.position.set(x, -.1, z); sled.add(d); return d; }); sled.scale.setScalar(.62);
  gsnow = snowfall(2600, [60, 44, 60], .34, TEX.soft, 77); gsnow.u.far.value = 1; gsnow.u.clip.value.set(0, 6.2, 0, 29); gsnow.u.cen.value.set(0, 14, 0); gsnow.u.fall.value = 2.0; I.S.add(gsnow);
  // trees are born on the beat, nearest the stage first
  I.U.firs.forEach(([x, z], i) => { const order = clamp((z + 2) / 19) * 4.6 + hash(i, 44) * .9; I.U.firBirth[i] = Math.round((order + .55) / .5358) * .5358; });
}
const isle = (s, p = {}, extra = {}) => { flake.visible = !!extra.flake; wipeA.visible = !!extra.wipe; sled.visible = !!extra.sled; FW.o.visible = !!extra.fw; gsnow.visible = !!extra.globe; GL.G.visible = !!extra.globe; I.U.snow.visible = I.U.flakes.visible = !extra.globe || extra.near; if (!!extra.globe !== !!I.U.globe) I.U.setGlobe(!!extra.globe); I.U.update(s, cam, { light: lightAt(Math.max(s, 0)), ...p }); I.S.fog.density = extra.fog ?? .011; I.U.sea.fk.value = extra.fk ?? .0085; };
const LAND = V(0, 6.25, .15), T_FALL = 3.35, T_LAND = 5.92;

const S0 = { name: 'isle', a: CUT[0], b: CUT[1], need: ['tent'], mb: s => s > 8.1 ? 4 : 1, draw(s) {
  path([[-5, [-30, 15, 62, 2, 5, 0, 40, -.05]], [-1.6, [-10, 8.2, 40, 0, 4.2, 0, 38, -.02]], [1.6, [1.6, 5.2, 27, 0, 3.7, 0, 36, .015]], [3.4, [1.3, 6.4, 20, .1, 5.6, 0, 36, .01]], [4.7, [.5, 8.4, 15.5, 0, 7.9, 0, 44, 0]], [5.9, [-.7, 7.4, 11.5, 0, 5.6, 0, 42, 0]], [6.9, [-1.8, 5.4, 18, 0, 3.5, 0, 42, -.01]], [8.0, [-.4, 3.7, 13.2, 0, 3.0, 0, 38, 0]], [8.68, [0, 3.1, 11.0, 0, 2.9, 0, 36, 0]]], s, .06);
  const f = lin(T_FALL, T_LAND, s), fy = lerp(15.5, LAND.y, eIO(f, 1.5)); flake.position.set(LAND.x + Math.sin(f * 7) * 1.1 * (1 - f), fy, lerp(5, LAND.z, f)); flake.rotation.set(.30 * Math.sin(s * 1.9) * (1 - f), .55 * Math.sin(s * 1.5) * (1 - f * .6), s * .8); flake.scale.setScalar(s > T_LAND ? Math.max(.001, 1 - eOut((s - T_LAND) / .3, 2)) : .92 + .08 * f);
  const q = s - T_LAND, R = q > 0 ? 34 * eOut(q / 2.5, 1.6) : 0; isle(s, { snowR: R, snow: ss(T_LAND, T_LAND + 1.6, s), trees: -9, village: -9, kids: -9, canes: -9, lights: 0, roof: ss(T_LAND + .1, T_LAND + 1.7, s), ice: ss(T_LAND + 1, T_LAND + 3, s), edge: q > 0 ? 1.7 * Math.exp(-q * .9) : 0 }, { flake: s > T_FALL && s < T_LAND + .3, wipe: s > 8.2, fog: .011 });
  if (s > 8.2) { const w = eIn(lin(8.22, 8.66, s), 2.2); place(wipeA, lerp(3.4, 0, w), lerp(2.6, 0, w), lerp(-3.6, -1.32, w)); }
  const pop = q > 0 ? Math.exp(-q * 7) : 0;
  return { S: I.S, cam, post: { fade: 1 - ss(-5.05, -4.2, s), flash: .55 * pop, fcol: 0xcfe4ff, bloom: .55 + .5 * pop, ca: .006 * pop, exp: 1.08 }, hud(x, s) { let on = false; if (s < -.7) { shadeBottom(x, ss(-4, -3.2, s) * (1 - ss(-1.1, -.7, s))); on = line(x, '2026년 12월 20일 저녁', W / 2, 864, 42, s, -3.9, -.7, { w: 700, st: .02, fill: '#d9d2ff', track: 3 }) | line(x, '눈이 내리지 않는 섬, 괌.', W / 2, 948, 66, s, -3.4, -.7, { st: .05 }); } if (s > .2 && s < 3.4) { shadeBottom(x, ss(.2, .8, s) * (1 - ss(3, 3.4, s))); on = line(x, '아저씨들이 노래를 시작했다.', W / 2, 948, 66, s, .35, 3.4, { st: .045 }); } return !!on; } };
} };

const S2 = { name: 'baubles', a: CUT[1], b: CUT[2], need: ['sing', 'tent'], mb: s => { const k = [9.45, 10.55, 11.6, 12.7, 13.75, 14.85]; return s < 8.95 || k.some(t => Math.abs(s - t) < .3) ? 4 : 1; }, draw(s) {
  const P = BA.U.pos, ks = [[8.68, [-1.2, .5, 9.5, -1.6, .2, 0, 44, .08]]], hit = [9.21, 10.29, 11.36, 12.44, 13.5]; hit.forEach((h, i) => { const p = P[i], sd = Math.sign(p.x); ks.push([h - .18, [p.x - sd * 1.15, p.y + .3, p.z + 5.4, p.x - sd * .25, p.y, p.z, 42, sd * .05]], [h + .46, [p.x - sd * .55, p.y + .12, p.z + 4.55, p.x - sd * .1, p.y, p.z, 42, sd * .02]]); }); const L = P[5]; ks.push([14.75, [.7, .7, L.z + 8.2, 0, L.y, L.z, 42, -.02]], [15.6, [.1, .3, L.z + 5.8, 0, L.y, L.z, 40, 0]], [16.28, [0, L.y + .02, L.z + 2.62, 0, L.y, L.z, 40, 0]]); path(ks, s, .03);
  BA.U.update(s, cam); const w = eIn(lin(8.68, 9.12, s), 1.7); wipeB.visible = w < 1; place(wipeB, lerp(0, -3.6, w), lerp(0, -2.4, w), lerp(-1.32, -3.4, w));
  return { S: BA.S, cam, post: { bloom: .7, exp: 1.05, ca: s < 9 ? .004 * (1 - w) : 0, flash: .35 * ss(16.0, 16.28, s), fcol: 0xffc8f0 } };
} };

const S3 = { name: 'forest', a: CUT[2], b: CUT[3], need: ['tent'], mb: s => s < 17 || s > 26.9 ? 3 : 1, draw(s) {
  path([[16.28, [0, 3.1, 7.4, 0, 3.0, 0, 40, 0]], [17.4, [.3, 2.7, 10.5, 0, 3.1, 0, 44, 0]], [19.4, [-.5, 2.5, 16.5, 0, 3.1, 0, 46, .02]], [21.3, [.6, 3.3, 21.8, 0, 3.4, 0, 42, -.02]], [22.6, [.1, 3.1, 17, .1, 2.8, 0, 40, .01]], [23.5, [-.35, 2.9, 13.6, .1, 2.7, 0, 40, .01]], [24.6, [-1.2, 2.75, 10.8, .2, 2.65, 0, 40, .02]], [26.6, [1.4, 2.8, 10.6, -.2, 2.75, 0, 40, -.02]], [27.15, [1.9, 2.4, 11.2, -.2, 4.4, 0, 44, -.02]], [27.6, [2.0, 3.2, 11.5, -.1, 19, 2, 48, 0]]], s, .05);
  isle(s, { snowR: 60, trees: s - CUT[2], lights: ss(16.5, 21, s) * .999, village: s - 19.0, kids: s - 21.55, canes: s - 16.8, aurora: .55 * ss(20, 26, s) });
  return { S: I.S, cam, post: { bloom: .6, exp: 1.06, flash: .5 * (1 - ss(16.28, 16.75, s)), fcol: 0xffd0f4, ca: .005 * ss(27.0, 27.6, s) } };
} };

const S4 = { name: 'sleigh', a: CUT[3], b: CUT[4], need: ['sing', 'mask'], mb: s => 8, // the snow streams past much faster than the camera
  draw(s) {
  const sx = keys([[27.6, [-34, -7, -8]], [29.2, [-4, .6, 0]], [30.6, [0, 0, 0]], [33.2, [1.2, .2, 0]], [34.64, [3.0, .5, 0]]], s);
  path([[27.6, [2, -14, 27, -6, -10, 0, 48, .1]], [28.3, [2, -1.2, 27, -5, 1.6, 0, 46, .05]], [29.5, [1.5, 1.0, 19.5, .2, 1.3, 0, 42, 0]], [30.9, [-4.4, 1.7, 9.6, -2.6, 1.35, 0, 40, -.03]], [32.0, [-1.4, 1.8, 9.2, -1.6, 1.3, 0, 40, .02]], [33.0, [2.0, 2.6, 13.6, 1.0, 1.4, 0, 42, .04]], [34.0, [9.6, 2.5, 8.6, 8.4, 1.9, .3, 42, .05]], [34.64, [14.3, 2.35, 4.4, 12.5, 2.2, .6, 40, .02]]], s, .05);
  SK.U.rig.position.set(...sx); SK.U.update(s, cam); SK.U.rig.position.x = sx[0]; SK.U.rig.position.y += sx[1]; SK.U.rig.position.z = sx[2]; SK.U.moon.position.set(lerp(-26, 10, lin(27.6, 32, s)) + 2, 15, -72); SK.U.sl.userData.sg.userData.cards.forEach((c, i) => { c.rotation.z = .02 * Math.sin(beatIdx(s) * 1.57 + i); });
  const w = eIn(lin(34.0, 34.64, s), 2); return { S: SK.S, cam, post: { bloom: .6, exp: 1.08, flash: w, fcol: 0xf4f8ff, ca: .006 * (1 - ss(27.6, 28.2, s)) + .005 * w } };
} };

const S5 = { name: 'white', a: CUT[4], b: CUT[5], need: ['sing', 'mask'], mb: s => s < 35.3 ? 4 : s < 37.92 || (s > 39.05 && s < 41.15) ? 12 : 1, // 12 while letters fall
  draw(s) {
  path([[34.64, [-20, 13, 22, -6, 6.6, -8, 46, .12]], [35.7, [-9.5, 7.6, 7.5, -4.2, 7.0, -8, 46, .06]], [36.8, [-3.0, 6.6, 6.4, -.8, 7.0, -8, 46, .0]], [37.8, [4.2, 6.7, 7.6, 1.6, 6.8, -8, 46, -.05]], [38.5, [3.2, 4.2, 12.5, .6, 3.4, 0, 44, -.03]], [39.4, [-1.0, 2.6, 15.0, -.6, 2.7, 0, 44, .01]], [40.6, [-.6, 3.9, 20.5, 0, 3.9, -2, 42, 0]], [41.9, [-.8, 4.3, 19.6, 0, 3.7, -2, 41, 0]], [43.0, [.2, 4.4, 18.6, 0, 3.7, -2, 41, 0]], [43.47, [.4, 4.3, 17.0, 0, 3.8, -2, 41, 0]]], s, .05);
  WH.U.update(s, cam); return { S: WH.S, cam, post: { bloom: .22, th: 1.35, exp: .96, vig: .18, sat: 1.12, flash: Math.max(1 - ss(34.64, 35.35, s), ss(43.1, 43.47, s)), fcol: s < 40 ? 0xf4f8ff : 0xfdf6ea } };
} };

const S6 = { name: 'card', a: CUT[5], b: CUT[6], need: ['sing', 'mask'], mb: s => s > 50.7 ? 4 : 1, draw(s) {
  path([[43.47, [-.4, 5.6, 4.6, -.4, 0, 3.0, 40, 0]], [44.3, [.5, 9.6, 7.0, .1, 0, 3.1, 40, .02]], [45.1, [.8, 9.4, 11.6, 0, .4, 3.0, 40, 0]], [46.4, [-1.5, 5.6, 15.2, 0, 2.0, 2.2, 38, -.01]], [47.8, [-3.4, 3.2, 14.0, -.1, 2.25, 2.2, 36, -.01]], [49.4, [2.6, 2.9, 12.6, .1, 2.2, 2.4, 36, .01]], [50.6, [1.0, 2.5, 11.4, .1, 2.1, 2.6, 36, 0]], [51.12, [0, 2.2, 7.6, 0, 1.9, 2.6, 40, 0]]], s, .04);
  CA.U.update(s, cam); return { S: CA.S, cam, post: { bloom: .5, exp: 1.03, vig: 1.1, flash: Math.max(1 - ss(43.47, 44.0, s), .8 * eIn(lin(50.75, 51.12, s), 2)), fcol: s < 45 ? 0xfdf6ea : 0xffe0a0, ca: .004 * ss(50.6, 51.12, s) } };
} };

const S7 = { name: 'merry', a: CUT[6], b: CUT[7], need: ['sing', 'mask'], mb: s => [51.12, 52.2, 53.75, 56.4].some(t => s >= t && s < t + .4) || s > 59.3 ? 4 : 1, draw(s) {
  let m, c; const E = (t0, d) => expo((s - t0) / d);
  if (s < 52.2) { const q = E(51.12, 1); c = [lerp(-9, -2.2, q), .8 + .3 * q, lerp(9, 10.6, q), .6, 1.0, 3, 44, lerp(.35, .05, q)]; m = { pal: 2, echo: 0, word: 0 }; }
  else if (s < 53.75) { const q = E(52.2, 1.1); c = [lerp(9, 1.2, q), lerp(4.5, 1.8, q), lerp(9, 15.5, q), 0, 1.0, 2, 44, lerp(-.3, -.03, q)]; m = { pal: 0, echo: eOut(lin(52.2, 52.9, s), 3), word: 0 }; }
  else if (s < 56.4) { const q = E(53.75, 1.4), d = s - 53.75; c = [lerp(-3, 1.6, d / 2.65), lerp(-.6, 2.0, q), lerp(11, 18.6, q) - .5 * d, 0, lerp(4.4, 3.0, q), 0, 44, lerp(.14, -.02, q)]; m = { pal: 1, echo: 1, word: 1, t0: 53.72 }; }
  else { const q = E(56.4, 1.4), d = s - 56.4, z = eIn(lin(59.1, 59.8, s), 3); c = [lerp(3, -1.8, d / 3.4) * (1 - z), lerp(7, 2.2, q) + 2.2 * z, lerp(25, 18.4, q) - .4 * d - 14 * z, 0, lerp(3.0, 3.1, q) + 1.6 * z, 0, 44, lerp(-.12, .02, q)]; m = { pal: 3, echo: 1, word: 2, t0: 56.36 }; }
  for (const t of [51.12, 52.2, 53.75, 56.4]) if (s >= t) m.flash = .8 * Math.exp(-(s - t) * 9);
  look(c.slice(0, 3), c.slice(3, 6), c[6], c[7]); MQ.U.update(s, cam, m); const f0 = [51.12, 52.2, 53.75, 56.4].reduce((a, t) => s >= t ? .5 * Math.exp(-(s - t) * 10) : a, 0);
  return { S: MQ.S, cam, post: { bloom: s > 56.4 ? .62 : .42, th: 1.15, exp: .98, vig: .8, sat: 1.1, flash: Math.max(f0, eIn(lin(59.3, 59.8, s), 2)), fcol: 0xffe6b0, ca: .010 * f0 } };
} };

const S8 = { name: 'tree', a: CUT[7], b: CUT[8], need: ['sing'], mb: s => s < 60.4 ? 3 : 2, draw(s) {
  // a helix that climbs with the ribbon, then rises above the star
  const u = eIO(lin(59.8, 65.4, s), 1.5), y = lerp(1.6, 22.5, u), a = 1.55 - u * 5.3, r = TR.U.RAD(y) + lerp(9.6, 11.6, u); const e = ss(64.6, 66.6, s), zoom = eIn(lin(66.6, 67.87, s), 2.6);
  const p = [Math.cos(a) * r, y + 1.4, Math.sin(a) * r], tg = [0, y + .5, 0], q = [Math.cos(a) * (16 - 11 * zoom), lerp(p[1], 27.2, e), Math.sin(a) * (16 - 11 * zoom)]; look([lerp(p[0], q[0], e), lerp(p[1], q[1], e), lerp(p[2], q[2], e)], [0, lerp(tg[1], 26.3, e), 0], lerp(46, 42, e), .07 * Math.sin(s * .9) * (1 - e));
  TR.U.update(s, cam); return { S: TR.S, cam, post: { bloom: .75, exp: 1.08, flash: Math.max(1 - ss(59.8, 60.35, s), eIn(lin(66.9, 67.87, s), 2.4)), fcol: 0xffe9c0, ca: .004 * zoom } };
} };

const FB = [68.4, 68.94, 69.47, 69.6, 70.0, 70.55, 71.08, 71.2, 71.6, 72.15, 72.3, 72.67, 73.2, 73.3, 73.76, 74.3, 74.4, 74.84, 75.1, 75.37, 75.6, 75.9];
const S9 = { name: 'sky', a: CUT[8], b: CUT[9], need: ['tent', 'sing', 'mask'], mb: s => s > 75.4 ? 3 : 1, draw(s) {
  path([[67.87, [0, 30, 30, 0, 14, -10, 50, 0]], [69.6, [-20, 13.5, 32, 0, 7.5, -4, 48, -.05]], [71.6, [-6, 7.6, 31, 0, 8.6, -6, 48, 0]], [73.6, [15, 10.5, 29, 0, 7.0, -4, 48, .05]], [75.3, [5, 6.6, 23, 0, 5.0, 0, 44, .02]], [76.44, [0, 3.2, 9.8, 0, 2.9, 0, 38, 0]]], s, .06);
  FB.forEach((t, i) => FW.u.B.value[i] = t); FW.u.t.value = s; const L = FB.reduce((a, t) => a + (s > t ? Math.exp(-(s - t) * 2.6) : 0), 0);
  { const u = Math.min(1, (s - 68.6) / 7), a = lerp(2.7, -1.6, u), R = 17.5, k = 1 - lin(67.87, 69.5, s); // swoops in from beyond the left edge, then laps the island
    sled.position.set(Math.cos(a) * R * 1.12 - 30 * k * k, 10.4 + 2.2 * Math.sin(u * 7), Math.sin(a) * R * .8 + 1); sled.rotation.set(0, 0, 0); sled.rotation.y = Math.atan2(Math.cos(a) * 10.7, Math.sin(a) * 10.7 + 36.8 * k); sled.rotation.x = .1; const hb = beatIdx(s) * Math.PI; sled.userData.deer.forEach((d, i) => d.userData.pose(hb + (i >> 1) * .9)); }
  isle(s, { aurora: 1.15, kids: 99, edge: 0, lights: 1 }, { fw: true, sled: true, fog: .007, fk: .006 }); I.U.hemi.intensity = 1.6 + .5 * Math.min(1.6, L);
  return { S: I.S, cam, post: { bloom: .65, exp: 1.08, flash: 1 - ss(67.87, 68.55, s), fcol: 0xffe9c0 } };
} };

const S10 = { name: 'globe', a: CUT[9], b: 99, need: ['tent'], mb: s => s > 81 && s < 83.6 ? 3 : 1, draw(s) {
  const c = keys([[76.44, [0, 3.2, 9.8, 0, 2.9, 0, 38]], [78.0, [-.9, 3.35, 6.9, .1, 3.3, 0, 38]], [79.9, [.9, 3.45, 6.3, .25, 3.4, 0, 38]], [81.2, [0, 6.2, 17, 0, 4.2, 0, 40]], [82.3, [0, 15, 38, 0, 5.5, 0, 42]], [83.6, [5, 17, 78, 9, 2.6, 0, 42]], [85.2, [9, 14, 100, 25, -.2, 0, 42]], [93, [-1, 12, 104, 25.5, -.4, 0, 42]]], s); const o = Math.hypot(c[0], c[1] - 6.2, c[2]); look(c.slice(0, 3), c.slice(3, 6), c[6], 0);
  const out = ss(24, 34, o); isle(s, { aurora: 1, ice: 1 }, { globe: true, near: o < 27, fog: lerp(.011, .0012, out), fk: lerp(.0085, .001, out) }); gsnow.u.t.value = s + 20; gsnow.u.wind.value.set(1.2, .5); gsnow.u.up.value = 0; gsnow.visible = o > 22; GL.U.room.visible = true; GL.U.lp.intensity = 9000 * lerp(.12, .62, out);
  const cross = Math.exp(-Math.pow((o - 30) / 3.2, 2)); const end = ss(91.2, 92.9, s);
  return { S: I.S, cam, post: { bloom: .6, exp: lerp(1.08, 1.12, out), flash: .75 * cross, fcol: 0xe8f0ff, ca: .012 * cross, fade: end, vig: lerp(1, 1.25, out) }, hud(x, s) { if (s < 84) return false; const X = 1150; let on = line(x, '그날 밤,', X, 420, 62, s, 84.3, 93, { left: 1, st: .07, shadow: 'rgba(20,6,10,.9)' }) | line(x, '괌에 눈이 내렸다.', X, 512, 62, s, 85.0, 93, { left: 1, st: .07, shadow: 'rgba(20,6,10,.9)' });
    if (s > 87.0) { const T1 = ['메리', '크리스마스']; x.font = '132px "Bagel Fat One"'; x.textAlign = 'left'; x.textBaseline = 'alphabetic'; let n = 0; T1.forEach((w, r) => { let xx = X; for (const ch of w) { const k = spring(s - 87.0 - n * .085, 1.8, .42), cw = x.measureText(ch).width; if (k > .001) { x.save(); x.translate(xx + cw / 2, 690 + r * 138); x.scale(k, k); x.rotate((1 - Math.min(1, k)) * -.5); x.textAlign = 'center'; x.shadowColor = 'rgba(30,4,8,.8)'; x.shadowBlur = 26; x.fillStyle = '#8e0f1f'; x.fillText(ch, 5, 7); x.shadowBlur = 0; const g = x.createLinearGradient(0, -110, 0, 10); g.addColorStop(0, '#fff6da'); g.addColorStop(1, '#ffc24a'); x.fillStyle = g; x.fillText(ch, 0, 0); x.restore(); x.font = '132px "Bagel Fat One"'; } xx += cw; n++; } }); on = 1; } if (end > 0) { x.globalCompositeOperation = 'destination-in'; x.fillStyle = `rgba(0,0,0,${1 - end})`; x.fillRect(0, 0, W, H); } return !!on; } };
} };
export const shots = [S0, S2, S3, S4, S5, S6, S7, S8, S9, S10];
