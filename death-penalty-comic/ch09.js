// 09 사각지대 — each side holds a lantern and lights only its own corner of the page
import { pup, bub, slip, card, tag, stamp, pin, txt, fn } from './kit.js';
import * as E from './engine.js';
// a warm cone of lantern light (screen blend) toward a point
function beam(t0, from, to, o = {}) {
  return { k: 'fn', t0, t1: o.t1, draw: (g, t, it) => {
    const u = E.clamp((t - it._t0) / .4, 0, 1); if (u <= 0 || (it._t1 != null && t > it._t1)) return;
    const a = Math.atan2(to[1] - from[1], to[0] - from[0]), L = Math.hypot(to[0] - from[0], to[1] - from[1]) + 160, sp = o.spread || .32;
    g.save(); g.globalCompositeOperation = 'screen';
    const gr = g.createRadialGradient(from[0], from[1], 10, from[0], from[1], L); gr.addColorStop(0, `rgba(255,226,150,${.55 * u})`); gr.addColorStop(1, 'rgba(255,226,150,0)');
    g.fillStyle = gr; g.beginPath(); g.moveTo(from[0], from[1]); g.arc(from[0], from[1], L, a - sp, a + sp); g.closePath(); g.fill(); g.restore();
  } };
}
const dim = (t0, t1) => ({ k: 'fn', t0, t1, draw: (g, t, it) => { if (it._t1 != null && t > it._t1) return; const u = E.clamp((t - it._t0) / .5, 0, 1); g.fillStyle = `rgba(30,28,40,${.45 * u})`; g.fillRect(0, 0, E.W, E.H); } });

export default ({ chapter, panel, at, C }) => {
  chapter(9, '사각지대', 's09_001', { kicker: '제 9 장 · 양쪽의 함정' });

  // A · each imagines its own State
  panel({ at: 's09_001', w: 'wide', bg: 'stage', col: '#DCD9CF', items: [
    txt('양쪽 모두 빠지기 쉬운 함정', 's09_002+0.2', 960, 90, { size: 44 }),
    tag('함정 ①', '자기가 믿는 국가', 's09_003', { x: 80, y: 150, size: 52 }),
    pup('pro', [420, 520], 's09_004', { s: .38, enter: 'pop', head: 'n', acts: [['s09_004', 'arms', 'think']] }),
    bub(['공정한 수사기관', '유능한 판사', '책임감 있는 정부'], 's09_004+0.6', 560, 300, { who: 'pro', size: 30 }),
    pup('con', [1500, 520], 's09_005', { s: .38, enter: 'pop', head: 'n', acts: [['s09_005', 'arms', 'think']] }),
    bub(['안전한 교정시설', '믿을 만한 가석방 심사', '충분한 인력 · 피해자 보호'], 's09_005+0.8', 1320, 300, { who: 'con', size: 28 }),
  ] });
  panel({ at: 's09_006', w: 'wide', bg: 'paper', col: '#E6E1D3', items: [
    txt('제도는 이상적인 국가에서만 돌지 않는다', 's09_006+0.2', 960, 110, { size: 42 }),
    ...['정권은 바뀌고', '조직은 부패할 수 있고', '예산은 줄고', '사람은 실수한다'].map((s, i) => card(s, at('s09_007', .2 + i * 1.1), 300 + i * 440, 300, { size: 32, rot: [-3, 2, -1, 3][i] })),
    card(['좋은 제도 =', '무능하거나 부도덕한 사람이 운영해도', '피해를 제한하는 제도'], 's09_009+0.3', 960, 620, { size: 38, bg: '#E2EAF4' }),
    stamp('양쪽 모두에게', 's09_011+0.4', 1450, 800, { size: 40, tool: false }),
  ] });

  // B · asymmetry of feeling: two lanterns, two lit corners
  panel({ at: 's09_012', w: 'wide', bg: 'stage', col: '#D7D3CA', items: [
    dim('s09_012+0.3'),
    tag('함정 ②', '감정의 비대칭', 's09_012', { x: 80, y: 40, size: 52 }),
    pup('pro', [360, 500], 's09_013', { s: .36, enter: 'pop', head: 'n', hold: 'lantern', acts: [['s09_013', 'point', [300, 200]], ['s09_014', 'head', 'think']] }),
    beam('s09_013+0.2', [440, 330], [760, 330], { t1: 's09_015' }),
    slip(['범죄 피해 · 유족의 고통', '재범 피해자'], 's09_013+0.6', 820, 300, { size: 30, t1: 's09_015' }),
    slip(['오판 집행 · 권력 남용', '(작게 보임)'], 's09_014+0.3', 1400, 700, { size: 22, bg: '#B8B2A6', t1: 's09_015' }),
    pup('con', [1560, 500], 's09_015', { s: .36, enter: 'pop', head: 'n', hold: 'lantern', acts: [['s09_015', 'point', [1600, 200]], ['s09_016', 'head', 'think']] }),
    beam('s09_015+0.2', [1480, 330], [1140, 330]),
    slip(['무고한 사형수 · 존엄', '국가 폭력'], 's09_015+0.6', 1100, 300, { size: 30 }),
    slip(['응보의 요구 · 대체 형벌의 위험', '(작게 보임)'], 's09_016+0.3', 520, 700, { size: 22, bg: '#B8B2A6' }),
    card('생각의 습관', 's09_018+1.0', 960, 820, { size: 36 }),
  ] });

  // C · two kinds of State error
  panel({ at: 's09_019', w: 'wide', bg: 'paper', col: '#E8E2D2', items: [
    tag('함정 ③', '국가의 두 가지 잘못', 's09_019', { x: 80, y: 40, size: 52 }),
    card(['해서 생기는 피해', '예: 무고한 사람의 집행'], 's09_021+0.3', 520, 380, { size: 36, bg: '#F1E2EC' }),
    card(['안 해서 생기는 피해', '예: 막을 수 있었던 재범'], 's09_022+0.3', 1400, 380, { size: 36, bg: '#E2EAF4' }),
    pup('con', [520, 690], 's09_023', { s: .28, enter: 'pop', head: 'angry' }),
    pup('pro', [1400, 690], 's09_023+1.0', { s: .28, enter: 'pop', head: 'angry' }),
    slip('확률 · 규모가 같다는 뜻은 아님', 's09_024+0.3', 960, 160, { size: 30 }),
  ] });
  panel({ at: 's09_025', w: 'wide', bg: 'stage', col: '#D9D6D0', items: [
    card(['국가가 무고한 한 사람을', '직접 죽이는 것'], 's09_026', 520, 300, { size: 38 }),
    card(['정책 실패로, 막을 수 있었던 범죄에', '무고한 한 사람이 죽는 것'], 's09_027', 1400, 300, { size: 34 }),
    txt('같은 무게일까?', 's09_028', 960, 560, { size: 60 }),
    pup('citizen', [960, 760], 's09_028+0.5', { s: .22, enter: 'pop', head: 'worried' }),
  ] });

  // D · before the crime
  panel({ at: 's09_030', w: 'wide', bg: 'paper', col: '#E6E3D4', items: [
    tag('함정 ④', '범죄 이후만 본다', 's09_030', { x: 80, y: 40, size: 52 }),
    ...['수사', '재판', '처벌', '피해 회복'].map((s, i) => slip(s, at('s09_031', 1.4 + i * .7), 1100 + i * 200, 250, { size: 32 })),
    txt('범죄 이후 →', 's09_031+1.0', 860, 250, { size: 32, color: '#7A6A5A' }),
    txt('← 범죄 이전', 's09_032+0.2', 1060, 450, { size: 32, color: '#3F6A4A' }),
    ...['예방', '위험 조기 발견', '개입', '보호'].map((s, i) => slip(s, at('s09_032', 1.2 + i * .8), 260 + i * 200, 450, { size: 32, bg: '#E3EEDF' })),
    card(['처벌은 눈에 띄고', '예방은 체감이 어렵다'], 's09_035+0.3', 640, 700, { size: 34 }),
    card(['생명을 지키고 싶다면', '범죄 자체를 줄이는 방법에도'], 's09_036+0.4', 1320, 700, { size: 34, bg: '#E3EEDF' }),
  ] });
};
