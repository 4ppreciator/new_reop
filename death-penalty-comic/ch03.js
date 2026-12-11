// 03 누가 멈춰 세웠나 — not one hand: the pen passes around three offices; a loop that keeps itself going
import { pup, bub, slip, card, tag, stamp, pin, txt, fn } from './kit.js';
import * as E from './engine.js';
// a circular arrow with labels pasted round it, drawn in step by step
export function loop(t0, labels, cx, cy, r, o = {}) {
  return { k: 'fn', t0, draw: (g, t, it) => {
    const u = E.clamp((E.twos(t) - it._t0) / (o.d || 1.6), 0, 1); if (u <= 0) return;
    g.save(); g.strokeStyle = o.color || E.C.ink; g.lineWidth = 7; g.lineCap = 'round'; g.setLineDash([22, 14]);
    const a0 = -Math.PI / 2, a1 = a0 + Math.PI * 2 * u * .96;
    g.beginPath(); g.arc(cx, cy, r, a0, a1); g.stroke(); g.setLineDash([]);
    const hx = cx + Math.cos(a1) * r, hy = cy + Math.sin(a1) * r, ha = a1 + Math.PI / 2;
    g.fillStyle = o.color || E.C.ink; g.beginPath(); g.moveTo(hx + Math.cos(ha) * 26, hy + Math.sin(ha) * 26); g.lineTo(hx + Math.cos(ha + 2.4) * 22, hy + Math.sin(ha + 2.4) * 22); g.lineTo(hx + Math.cos(ha - 2.4) * 22, hy + Math.sin(ha - 2.4) * 22); g.closePath(); g.fill();
    g.restore();
    labels.forEach((l, i) => { const a = a0 + i / labels.length * Math.PI * 2, k = E.popIn(E.twos(t), it._t0 + (o.d || 1.6) * i / labels.length, .2); E.slip(g, l, cx + Math.cos(a) * r, cy + Math.sin(a) * r, i % 2 ? 2 : -2, k, { size: o.size || 32 }); });
  } };
}
const office = (name, role, x, y, t, col) => card([name, role], t, x, y, { size: 38, bg: col });

export default ({ chapter, panel, at, C }) => {
  chapter(3, '누가 멈춰 세웠나', 's03_001', { kicker: '제 3 장 · 흩어진 서명' });

  panel({ at: 's03_001', w: 'wide', bg: 'stage', col: '#E2DCCB', items: [
    pup('citizen', [700, 460], 's03_001', { s: .48, head: 'think', acts: [['s03_001', 'arms', 'think'], ['s03_004', 'head', 'n'], ['s03_004', 'arms', 'rest'], ['s03_005', 'head', 'wow']] }),
    bub(['왜 집행이', '안 될까?'], 's03_002+0.2', 760, 120, { who: 'citizen', size: 44, t1: 's03_004' }),
    bub('누가 막고 있지?', 's03_003', 760, 120, { who: 'citizen', size: 44, t1: 's03_004' }),
    card(['막는 사람이', '한 명이 아니다'], 's03_005+0.3', 1380, 400, { size: 48 }),
  ] });

  panel({ at: 's03_006', w: 'wide', bg: 'stage', col: '#DCE3E6', items: [
    office('국회', '법을 만든다', 340, 300, 's03_007', '#E5ECF3'),
    office('법원', '형을 선고한다', 960, 300, 's03_007+1.4', '#EFE9DA'),
    office('법무부', '집행 명령 권한', 1580, 300, 's03_008+0.8', '#F1E2DC'),
    pup('state', [960, 560], 's03_006', { s: .36, enter: 'pop', head: 'n', hold: 'pen', acts: [['s03_007', 'point', [340, 420]], ['s03_007+1.4', 'point', [960, 420]], ['s03_008+0.8', 'point', [1580, 420]], ['s03_009', 'head', 'closed']] }),
    pin('s03_009+0.6', 1580, 520, { color: 'navy', label: '형사소송법 제465·466조', ly: 70, size: 26 }),
  ] });

  panel({ at: 's03_010', w: 'narrow', bg: 'paper', col: '#EFE6CF', items: [
    card(['헌 법'], 's03_010', 960, 230, { size: 64 }),
    pin('s03_011+0.4', 960, 400, { color: 'cream', label: '제110조 제4항 · 사형 선고 언급', ly: 70, size: 24 }),
    tag('2010', '헌재 · 합헌 결정', 's03_012+1.0', { x: 700, y: 600, size: 70 }),
  ] });
  panel({ at: 's03_013', w: 'narrow', bg: 'paper', col: '#F2E6CC', items: [
    txt('조심할 부분', 's03_013', 960, 150, { size: 46, color: C.red }),
    card(['헌법에 언급됨', '≠', '반드시 유지하라'], 's03_014+0.4', 960, 400, { size: 42 }),
    card(['2010년 결정', '= 그 시점의 판단'], 's03_015+0.6', 960, 700, { size: 38 }),
  ] });

  // the responsibility bounces between offices
  panel({ at: 's03_016', w: 'wide', bg: 'stage', col: '#E0DED4', items: [
    office('만드는 곳', '국회', 340, 260, 's03_017', '#E5ECF3'),
    office('내리는 곳', '법원', 960, 260, 's03_017+0.9', '#EFE9DA'),
    office('실행하는 곳', '법무부', 1580, 260, 's03_017+1.8', '#F1E2DC'),
    pup('state', [960, 560], 's03_016', { s: .36, head: 'nervous', hold: 'pen', acts: [['s03_018', 'point', [1580, 380]], ['s03_018+1.0', 'point', [340, 380]], ['s03_018+2.0', 'point', [960, 380]], ['s03_019', 'point', [1580, 380]], ['s03_019+1.3', 'point', [340, 380]], ['s03_019+2.4', 'arms', 'shrug'], ['s03_019+2.4', 'hold', null]] }),
    bub('"그래서, 집행할 거냐?"', 's03_018+0.3', 960, 80, { size: 40, tail: [960, 200] }),
    card('책임이 흩어진다', 's03_019+0.8', 1450, 800, { size: 40, bg: '#F3DFD9' }),
  ] });

  panel({ at: 's03_020', w: 'wide', bg: 'paper', col: '#E9E1CC', items: [
    txt('스스로를 강화하는 고리', 's03_020+0.3', 960, 90, { size: 46 }),
    loop('s03_021', ['멈춘 기간 ↑', '재개 부담 ↑', '재개 이유 ↓'], 960, 520, 280, { d: 7.6, size: 36 }),
    stamp('가설', 's03_024+0.6', 1450, 780, { size: 56, rot: -10 }),
    pup('state', [960, 560], 's03_022', { s: .3, enter: 'pop', head: 'closed' }),
  ] });

  panel({ at: 's03_025', w: 'wide', bg: 'stage', col: '#E6D9C9', shakes: [['s03_026', 14], ['s03_027+0.6', 10], ['s03_028+0.4', 10]], items: [
    card('끔찍한 범죄', 's03_027', 360, 220, { size: 40, bg: '#F2D9D2' }),
    card('관심 집중', 's03_027+1.2', 760, 320, { size: 40 }),
    card('강한 처벌 요구', 's03_027+2.4', 1160, 220, { size: 40 }),
    card('정치권 반응', 's03_028+0.4', 1560, 320, { size: 40 }),
    pup('pro', [960, 620], 's03_029', { s: .38, enter: 'hopL', head: 'angry', acts: [['s03_030', 'arms', 'fist'], ['s03_030', 'stomp']] }),
    bub(['사형제가 있으면 뭐 하나,', '집행을 해야지!'], 's03_030', 1300, 520, { who: 'pro', spiky: true, size: 40 }),
  ] });

  panel({ at: 's03_031', w: 'narrow', bg: 'paper', col: '#EFE3CB', items: [
    pup('citizen', [960, 420], 's03_031', { s: .4, head: 'think', acts: [['s03_032', 'arms', 'think'], ['s03_034', 'head', 'worried']] }),
    card(['정의와 안전을', '고민하는 걸까?'], 's03_033', 960, 700, { size: 36, t1: 's03_034' }),
    card(['결론에 맞는 근거를', '모으는 걸까?'], 's03_034', 960, 700, { size: 36 }),
  ] });
};
