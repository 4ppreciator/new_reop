// Three reasons are stacked across the road; the hand pulls the law out of the pile, counts down, and the truck goes through the rest.
import { G, at, tag, COL, RED, INK, box, cyl, disc, toss, post } from './parts.js'; import { makeBank, makeTruck, makeHand } from './actors.js'; import { X } from '../js/shots.js'; import { clamp, lerp, seg, eo, eio, hash } from '/core/lib.js';
const st = t => Math.floor(t * 12 + 1e-6) / 12, BEAT = 10 / 24, BX = 9.5, HB = 3.6;
export function build(S) {
  const g = G(), m = S.m, L = S.L; g.position.x = X.wall;
  const truck = makeTruck(), bank = makeBank(), hand = makeHand(); g.add(truck, bank, hand);
  const why = [['공공기관 아님', COL.white], ['법 7조 · 본점은 서울', COL.cream], ['새 단장 3년 차', COL.white]].map(([s, c]) => { const b = tag(17, 3, HB, c, [[s, .58]]); g.add(b); return b; });
  const cam = G(at(post(13), 0, 0, 0), at(box(3.4, 3, 2.6, INK, { tile: true }), 0, 12.2, .4), at(disc(.95, .5, '#dfe6ea'), 0, 13.5, 1.9), at(disc(.55, .2, '#17324a'), 0, 13.5, 2.4)), lamp = at(disc(.3, .2, RED), 1.2, 14.3, 1.9); cam.add(lamp); cam.position.set(27.5, 0, -3); g.add(cam);
  const bits = [...Array(26)].map((_, i) => { const b = box(1 + i % 2, 1, i % 3 ? .4 : 1.2, [COL.white, COL.cream, '#c9c6be'][i % 3]); g.add(b); return b; });
  return { g, update(t) {
    const q = st(t), hit = m.crash, z = Math.max(0, Math.min(t, m.flash) - m.go); let d = z > 0 ? -1.6 * Math.sin(Math.min(1, z / .18) * Math.PI) * (z < .18 ? 1 : 0) + (z > .18 ? 175 * (z - .18) ** 2 : 0) : 0; const rev = t > m.dig[0] && t < m.go ? .07 * (Math.floor(t * 24) % 2 ? 1 : -1) * clamp((t - m.dig[0]) * 1.2) : 0;
    const inn = 1 - eo(clamp((t + .1) / .62)), TX = -14.5 - 44 * inn + d; truck.position.set(TX + rev, .4, 5.5); truck.rotation.z = inn > 0 && inn < .5 ? -.04 * inn : z > .18 ? .035 : 0; truck.userData.wheels.forEach(w => { w.rotation.z = -(TX) / 1.65 - (t > m.dig[0] && z <= 0 ? (t - m.dig[0]) ** 2 * 9 : 0); });
    // the bank argues from the truck bed
    const say = id => L[id] && q >= L[id].t && q < L[id].e, talk = ['c2', 'c3', 'c4', 'c6'].some(say), f = Math.floor(q * 12), k = m.sh.findIndex((h, i) => q >= h - .25 && q < h + .5);
    let look = [.7, .35], mouth = talk ? ['open', 'shut', 'wide', 'open'][f % 4] : 'shut', arm = [.3, .3], lid = 0; if (say('c1')) { look = [.8, .7]; lid = f % 9 === 0 ? 1 : 0; } if (k >= 0) { arm = [.5, 2.0 - .9 * (q > m.sh[k] ? 1 : 0)]; look = [.8, -.05]; } if (q > m.pull) { look = [.85, .3]; if (say('c5')) mouth = 'open'; } if (say('c6')) { look = [.8, .6]; arm = [1.2, 1.2]; } if (q > m.dig[0]) { arm = [2.2 + (f % 2) * .5, 2.7 - (f % 2) * .5]; mouth = 'wide'; look = [.4, -.2 + .3 * (f % 2)]; }
    bank.position.set(TX - 4.6 + rev, 2.72 + (k >= 0 ? .25 * Math.abs(Math.sin((q - m.sh[k]) * 13)) : 0), 5.5); bank.rotation.z = z > .18 ? .16 : inn > .02 && inn < .6 ? -.07 : 0; bank.face({ look, mouth, arm, lid });
    // the pile
    why.forEach((b, i) => { const u = t - m.sh[i]; b.visible = u > -.24; let y = .4 + i * HB + (u < 0 ? 300 * u * u : .3 * Math.exp(-u * 13) * Math.abs(Math.cos(u * 32))), x = BX, r = 0, zz = 5.5, ry = 0;
      if (i === 1) { const v = t - m.pull; if (v > 0) { const e = v < .12 ? .5 * v / .12 : .5 + 34 * (v - .12) + 60 * (v - .12) ** 2; x += e; r = -.03 * Math.min(1, v * 6); if (v > .62) b.visible = false; } }
      if (i === 2) { const v = t - m.pull - .24; if (v > 0) { y = .4 + HB + Math.max(0, HB - 60 * v * v) + (v > .245 ? .35 * Math.exp(-(v - .245) * 10) * Math.abs(Math.sin((v - .245) * 26)) : 0); r = .035 * Math.exp(-Math.max(0, v - .2) * 4) * Math.sin(v * 24); } }
      const c = Math.min(t, m.flash + .02) - hit; if (c > 0 && i !== 1) { const up = i === 2; x += c * (up ? 34 : 46); y += c * (up ? 50 : 26) - 40 * c * c; zz += c * (up ? 16 : -14); r = c * (up ? -3.2 : 2.3); ry = c * (up ? 1.4 : -1); }
      b.position.set(x, y, zz); b.rotation.set(0, ry, r); });
    bits.forEach((b, i) => { const c = Math.min(t, m.flash + .02) - hit; b.visible = c > 0; if (c > 0) { const a = i * 2.4; b.position.set(BX - 6 + c * (22 + 40 * hash(i)), 2 + 5 * hash(i + 9) + c * (18 + 46 * hash(i + 5)) - 40 * c * c, 5.5 + Math.sin(a) * (2 + c * 26)); b.rotation.set(c * 14 * hash(i + 2), c * 11, c * 13 * hash(i + 7)); } });
    // the hand
    const hp = (x, y, zz, ry, pose, n) => { hand.position.set(x, y, zz); hand.rotation.set(0, ry, 0); n ? hand.count(n) : hand.pose(pose); }; hand.visible = true; const bob = .35 * Math.sin(q * 7);
    if (t < m.pull - .55) { const u = eo(clamp((t - .1) / .4)), jab = say('c1') ? .9 * Math.max(0, Math.sin((q - L.c1.t) * 9)) : 0; hp(26 - jab, 15.5 + 22 * (1 - u) + bob * .4, 3, -1.57, { point: 1 }); }
    else if (t < m.pull + .8) { const a = eio(clamp((t - m.pull + .55) / .4)), v = t - m.pull, e = v > 0 ? (v < .12 ? .5 * v / .12 : .5 + 34 * (v - .12) + 60 * (v - .12) ** 2) : 0; hp(lerp(26, BX + 9.6, a) + e, lerp(15.5, .4 + HB * 2 - 1.0, a), lerp(3, 5.5, a), -1.57, { grab: a > .95 ? 1 : .2 }); hand.rotation.set(0, -1.57 * (1 - a), 0); hand.visible = v < .62; }
    else { const u = eo(clamp((t - m.dig[0] + .34) / .3)), n = t < m.dig[1] ? 3 : t < m.dig[2] ? 2 : 1, h = [...m.dig].reverse().find(x => t >= x) ?? m.dig[0], up = t > m.go ? 26 * clamp((t - m.go) / .3) ** 2 : 0; hp(17.5, 13.5 + 24 * (1 - u) - .9 * Math.exp(-(t - h) * 9) * (t >= h ? 1 : 0) + up, -2, 0, {}, n); }
    lamp.visible = Math.floor(t * 4) % 2 === 0; return { span: 44 };
  } };
}
