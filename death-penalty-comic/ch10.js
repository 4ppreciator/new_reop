// 10 서명은 누구의 몫 — everyone tied to one signature; and a bowl with its exit shut
import { pup, bub, slip, card, tag, stamp, pin, txt, fn, doc } from './kit.js';
import * as E from './engine.js';
// strings from the State's pen to each stakeholder tag
function strings(t0, from, pts, ts, R) {
  return { k: 'fn', t0, draw: (g, t) => {
    g.save(); g.strokeStyle = 'rgba(120,40,35,.6)'; g.lineWidth = 2.5; g.setLineDash([6, 6]);
    pts.forEach((p, i) => { const u = E.clamp((t - R(ts[i]) - .2) / .4, 0, 1); if (u <= 0) return; g.beginPath(); g.moveTo(from[0], from[1]); g.lineTo(E.lerp(from[0], p[0], u), E.lerp(from[1], p[1], u)); g.stroke(); });
    g.restore();
  } };
}
// the bowl of people under final sentence: in-flow, out-flows, one exit shut
function bowl(t0) {
  return { k: 'fn', t0, draw: (g, t, it) => {
    const u = E.clamp((t - it._t0) / .5, 0, 1); if (u <= 0) return;
    const cx = 960, cy = 560, fill = E.clamp((t - it._t0 - 6) / 14, 0, 1);
    g.save(); g.globalAlpha = u;
    g.fillStyle = '#C9B48E'; g.strokeStyle = E.C.ink; g.lineWidth = 5;
    g.beginPath(); g.moveTo(cx - 330, cy - 180); g.quadraticCurveTo(cx - 320, cy + 220, cx, cy + 230); g.quadraticCurveTo(cx + 320, cy + 220, cx + 330, cy - 180); g.closePath(); g.fill(); g.stroke();
    const lvl = cy + 150 - 300 * (.35 + .55 * fill);
    g.save(); g.clip(); g.fillStyle = 'rgba(70,90,120,.55)'; g.fillRect(cx - 340, lvl + Math.sin(t * 3) * 4, 680, 500); g.restore();
    g.restore();
  } };
}
export default ({ chapter, panel, at, C, R }) => {
  chapter(10, '서명은 누구의 몫', 's10_001', { kicker: '제 10 장 · 얽힌 사람들' });

  const tags = [
    ['대통령 · 정부', '행정 · 정치적 책임', 's10_003', [330, 170]],
    ['교정시설 직원', '몸과 마음의 부담', 's10_004', [330, 420]],
    ['확정자와 가족', '생명 그 자체', 's10_005', [330, 670]],
    ['유족', '기다림의 끝 · 원치 않은 결말', 's10_006', [1590, 170]],
    ['변호인', '마지막까지의 싸움', 's10_007', [1590, 400]],
    ['수사기관 · 법원', '오류의 무게', 's10_008', [1590, 600]],
    ['시민 · 언론 · 국제기구', '국가를 평가', 's10_009', [1590, 800]],
  ];
  panel({ at: 's10_001', w: 'wide', bg: 'stage', col: '#E4DED0', items: [
    doc('s10_001', 960, 380, { s: .55, rot: -2 }),
    pup('state', [960, 690], 's10_002', { s: .26, enter: 'pop', head: 'n', hold: 'pen', acts: [['s10_004', 'head', 'troubled'], ['s10_008', 'head', 'nervous']] }),
    strings('s10_003', [960, 480], tags.map(x => x[3]), tags.map(x => x[2]), R),
    ...tags.map(([a, b, t, p]) => card([a, b], t, p[0], p[1], { size: 28 })),
  ] });
  panel({ at: 's10_010', w: 'narrow', bg: 'paper', col: '#E8E4D6', items: [
    card(['국제 인권 규범', '사법 협력'], 's10_010+0.2', 960, 250, { size: 34 }),
    card(['"수출에 영향"?', '경로 · 근거부터'], 's10_011+0.4', 960, 520, { size: 34 }),
    stamp('경로 확인 필요', 's10_011+3.6', 960, 700, { size: 32, tool: false }),
  ] });
  panel({ at: 's10_012', w: 'wide', bg: 'stage', col: '#DCD8CE', items: [
    card('결정하는 사람', 's10_013', 520, 300, { size: 44, bg: '#E2EAF4' }),
    txt('≠', 's10_013+1.2', 960, 300, { size: 90 }),
    card('위험을 짊어지는 사람', 's10_013+1.8', 1400, 300, { size: 44, bg: '#F1E2EC' }),
    txt('무슨 일이 생길까?', 's10_013+3.2', 960, 560, { size: 50 }),
    pup('state', [960, 760], 's10_013+3.4', { s: .22, enter: 'pop', head: 'nervous' }),
  ] });

  // the bowl
  panel({ at: 's10_014', w: 'wide', bg: 'paper', col: '#E7E1D0', items: [
    txt('집행하지 않는 쪽에도 무게가 있다', 's10_014+0.2', 960, 80, { size: 42 }),
    bowl('s10_016'),
    slip('사형 확정자', 's10_016+0.6', 960, 500, { size: 36 }),
    card('들어옴: 새 확정', 's10_017', 960, 200, { size: 32, bg: '#E3EEDF' }),
    card('나감: 집행', 's10_018', 420, 520, { size: 30 }),
    card('나감: 감형 · 사면', 's10_018+1.4', 1500, 440, { size: 30 }),
    card('나감: 수용 중 사망', 's10_018+2.8', 1500, 640, { size: 30 }),
    stamp('닫힘', 's10_019+0.4', 420, 540, { size: 50 }),
  ] });
  panel({ at: 's10_021', w: 'narrow', bg: 'paper', col: '#ECE4D3', items: [
    txt('쌓이는 부담', 's10_021+0.2', 960, 120, { size: 40 }),
    ...['교정 인력', '시설', '의료', '내부 안전'].map((s, i) => card(s, at('s10_022', .2 + i * .7), 960, 260 + i * 110, { size: 32 })),
    slip('언제일지, 영영 아닐지 모르는 기다림', 's10_024+0.4', 960, 760, { size: 24 }),
  ] });
  panel({ at: 's10_025', w: 'narrow', bg: 'stage', col: '#E0DBCE', items: [
    card(['멈춰 있는 것도', '공짜가 아니다'], 's10_025', 960, 330, { size: 40 }),
    pup('state', [960, 620], 's10_025', { s: .28, enter: 'pop', head: 'closed' }),
  ] });
};
