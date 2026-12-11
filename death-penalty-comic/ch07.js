// 07 종신형의 함정 — the alternative island throws a net, and the net lands far wider than meant
import { pup, bub, slip, card, tag, stamp, pin, txt, fn, SPOT } from './kit.js';
import * as E from './engine.js';
// a fishing net cast from a point: grows from a knot to a wide sheet with sagging cords
function net(t0, from, to, w0, w1, o = {}) {
  return { k: 'fn', t0, draw: (g, t, it) => {
    const u = E.EASE.o(E.clamp((E.twos(t) - it._t0) / (o.d || 1.2), 0, 1)); if (u <= 0) return;
    const c = [E.lerp(from[0], to[0], u), E.lerp(from[1], to[1], u) - 160 * Math.sin(Math.PI * u)], w = E.lerp(w0[0], w1[0], u), h = E.lerp(w0[1], w1[1], u), n = o.n || 12;
    g.save(); g.translate(c[0], c[1]); g.rotate((o.rot || -4) * E.D2R);
    g.shadowColor = 'rgba(20,15,10,.35)'; g.shadowBlur = 6 + 20 * (1 - u); g.shadowOffsetX = 6 + 26 * (1 - u); g.shadowOffsetY = 8 + 34 * (1 - u);
    g.strokeStyle = o.color || '#5A4630'; g.lineWidth = 3.2;
    for (let i = 0; i <= n; i++) { const x = -w / 2 + i * w / n; g.beginPath(); g.moveTo(x, -h / 2); g.quadraticCurveTo(x + 8, 0, x, h / 2); g.stroke(); }
    for (let j = 0; j <= n * .7; j++) { const y = -h / 2 + j * h / (n * .7); g.beginPath(); g.moveTo(-w / 2, y); g.quadraticCurveTo(0, y + 14, w / 2, y); g.stroke(); }
    g.lineWidth = 7; g.strokeStyle = '#7A5E3E'; g.strokeRect(-w / 2, -h / 2, w, h);
    g.restore();
  } };
}
export default ({ chapter, panel, mapop, at, C }) => {
  chapter(7, '종신형의 함정', 's07_001', { kicker: '제 7 장 · 대안 섬' });

  panel({ at: 's07_001', w: 'wide', bg: 'map', cam: [['s07_001', 1.0, [960, 540]], ['s07_002', 1.45, [975, 700], 'io']], items: [
    pup('con', [975, 690], 's07_001+0.4', { s: .26, enter: 'hopR', head: 'n', acts: [['s07_002', 'arms', 'present'], ['s07_003', 'head', 'fluster']] }),
    bub(['사형 대신 종신형!', '안전도, 생명도'], 's07_002+0.2', 1180, 520, { who: 'con', size: 30 }),
    stamp('함정?', 's07_003+0.8', 820, 880, { size: 36, tool: false }),
  ] });
  mapop({ k: 'glow', region: '대안 섬', t0: 's07_002', t1: 's07_004' });

  panel({ at: 's07_004', w: 'wide', bg: 'paper', col: '#E6E6DE', items: [
    tag('2013', '유럽인권재판소 · 빈터 사건', 's07_004+0.3', { x: 80, y: 60, size: 66 }),
    card(['다시 심사받을 기회가 전혀 없는 종신형', '→ 인권의 관점에서 문제'], 's07_005+0.3', 960, 400, { size: 40 }),
    slip('한국에 직접 적용되는 판결은 아님', 's07_006+0.4', 960, 620, { size: 32 }),
  ] });
  panel({ at: 's07_007', w: 'wide', bg: 'stage', col: '#E8E0EA', items: [
    pup('con', [960, 470], 's07_007', { s: .44, head: 'n', acts: [['s07_007', 'point', [480, 300]], ['s07_008', 'point', [1440, 300]], ['s07_009', 'head', 'fluster'], ['s07_009', 'arms', 'shrug']] }),
    card(['사람은 변할 수 있다', '→ 사형 반대'], 's07_007+0.2', 480, 300, { size: 36, bg: '#F1E2EC' }),
    card(['아무리 변해도 못 나온다', '→ 찬성?'], 's07_008+0.3', 1440, 300, { size: 36 }),
    stamp('일관된가?', 's07_009+0.3', 960, 120, { size: 44, tool: false }),
  ] });

  // net widening
  panel({ at: 's07_010', w: 'wide', bg: 'map', cam: [['s07_010', 1.0, [960, 540]]], items: [
    slip('가석방 없는 무기징역 도입', 's07_011+0.3', 975, 760, { size: 28 }),
    bub('원래 사형 대상에게만?', 's07_012+0.2', 1280, 140, { size: 32, tail: [1100, 300] }),
    net('s07_014', [975, 860], [960, 520], [120, 90], [1500, 820], { d: 1.6, n: 16 }),
    card(['더 촘촘한 그물, 더 넓게', '= 형벌의 순확대'], 's07_015+0.5', 960, 110, { size: 32 }),
  ] });
  panel({ at: 's07_016', w: 'narrow', bg: 'paper', col: '#E9E3D3', items: [
    txt('소수의 사형 위험 ↓', 's07_016+0.2', 960, 200, { size: 34 }),
    txt('많은 사람의 복귀 가능성 ↓↓', 's07_016+2.0', 960, 300, { size: 34, color: C.red }),
    ...['늙어가는 수용자', '시설 내부 안전', '의료 비용'].map((s, i) => slip(s, at('s07_017', .4 + i * 1.1), 960, 440 + i * 95, { size: 28 })),
    slip('나갈 희망 없이 교정에 참여할까?', 's07_018+0.4', 960, 750, { size: 24 }),
  ] });
  panel({ at: 's07_019', w: 'wide', bg: 'stage', col: '#E1DDD2', items: [
    card(['사형을 없앤 대가로', '형벌 체계 전체가 더 가혹해진다면'], 's07_019+0.2', 960, 260, { size: 42 }),
    card('그것이 인권의 발전일까?', 's07_020', 960, 480, { size: 44, bg: '#F3DFD9' }),
    card(['재검토의 기회', '≠ 석방'], 's07_021+0.6', 960, 720, { size: 38, bg: '#E2EAF4' }),
    pin('s07_022+1.2', 1230, 660, { color: 'plum', s: .45, label: '뒤에서 다시', ly: 60, size: 24 }),
  ] });
};
