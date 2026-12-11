// 02 개념 정리 — four steps: 존치 → 선고 → 확정 → 집행 (blocked)
import { pup, bub, slip, card, tag, stamp, pin, doc, txt, stack, fn } from './kit.js';
export default ({ chapter, panel, at, C }) => {
  chapter(2, '개념 정리', 's02_001', { kicker: '제 2 장 · 네 개의 계단' });

  // A · one question hides several
  panel({ at: 's02_001', w: 'wide', bg: 'stage', col: '#DDE5E0', items: [
    pup('citizen', [500, 470], 's02_001', { s: .46, head: 'n', acts: [['s02_003', 'head', 'wow'], ['s02_003+1.4', 'arms', 'shrug'], ['s02_003+1.4', 'head', 'worried']] }),
    bub('사형에 찬성하세요?', 's02_003+0.3', 560, 120, { who: 'citizen', size: 44 }),
    card('질문 ①', 's02_003+1.6', 1150, 330, { size: 40, rot: -5 }),
    card('질문 ②', 's02_003+2.0', 1450, 300, { size: 40, rot: 4 }),
    card('질문 ③', 's02_003+2.4', 1300, 560, { size: 40, rot: -2 }),
    card('질문 ④', 's02_003+2.8', 1610, 560, { size: 40, rot: 6 }),
  ] });

  // B · the staircase: the citizen climbs; the last step is blocked
  const step = (i, name, t) => ({ k: 'fn', t0: t, draw: (g, tt, it) => {
    const u = Math.min(1, Math.max(0, (tt - it._t0) / .3)); if (u <= 0) return;
    const x = 280 + i * 380, y = 760 - i * 140, h = 1 - u;
    g.save(); g.shadowColor = 'rgba(30,20,10,.4)'; g.shadowBlur = 8 + 30 * h; g.shadowOffsetX = 6 + 20 * h; g.shadowOffsetY = 9 + 30 * h;
    g.fillStyle = ['#C9D6E8', '#BFD0E6', '#B5C8E2', '#D7C3D6'][i]; g.fillRect(x - 170, y - 60 * u - 40, 340, 1080 - y + 60);
    g.shadowColor = 'transparent'; g.strokeStyle = C.ink; g.lineWidth = 3; g.strokeRect(x - 170, y - 60 * u - 40, 340, 1080 - y + 60);
    g.fillStyle = C.ink; g.font = `800 50px "Nanum Myeongjo"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(name, x, y + 30 - 60 * u + 60);
    g.restore();
  } });
  panel({ at: 's02_004', w: 'wide', bg: 'stage', col: '#EAE4D2', fy: 2000, items: [
    step(0, '존치', 's02_004'), step(1, '선고', 's02_005'), step(2, '확정', 's02_006'), step(3, '집행', 's02_007'),
    slip('법에 남겨 둘까', 's02_004+0.6', 280, 855, { size: 28 }),
    slip('이 사건에 내릴까', 's02_005+0.6', 660, 715, { size: 28 }),
    slip('불복 끝, 굳어짐', 's02_006+0.6', 1040, 575, { size: 28 }),
    slip('실제로 실행', 's02_007+0.6', 1420, 435, { size: 28 }),
    pup('citizen', [280, 432], 's02_004+0.2', { s: .36, enter: 'hopL', head: 'n', acts: [
      ['s02_005+0.2', 'to', [660, 292]], ['s02_006+0.2', 'to', [1040, 152]], ['s02_008', 'head', 'wow'], ['s02_008+0.3', 'tremble', .6], ['s02_009', 'head', 'worried'] ] }),
    stamp('멈춤', 's02_008+0.9', 1420, 500, { size: 56, rot: -12 }),
    card('사실상 미집행', 's02_009+1.4', 1690, 110, { size: 40, bg: '#F3DFD9' }),
    card('≠ 법률상 폐지', 's02_010+0.6', 1700, 200, { size: 34 }),
  ] });

  // C · two kinds of people who are not contradicting themselves
  const row = (y, a, b, t) => [card(a, t, 760, y, { size: 40 }), card(b, at(t, 1.6), 1240, y, { size: 40 })];
  panel({ at: 's02_011', w: 'wide', bg: 'paper', col: '#EDE3CB', items: [
    txt('이런 사람, 얼마든지 있다', 's02_011', 960, 120, { size: 48 }),
    txt('존치', 's02_011+0.5', 760, 250, { size: 40, color: '#3F5E99' }), txt('집행', 's02_011+0.5', 1240, 250, { size: 40, color: '#7A4A7C' }),
    row(400, '찬성 ○', '반대 ✕', 's02_012+0.5'),
    row(620, '아직 ○', '반대 ✕', 's02_013+0.8'),
    pup('pro', [300, 480], 's02_012', { s: .34, enter: 'pop', head: 'think' }),
    pup('con', [1650, 520], 's02_013', { s: .34, enter: 'pop', head: 'think' }),
  ] });
  panel({ at: 's02_014', w: 'narrow', bg: 'paper', col: '#F0E5CC', items: [
    card(['존치 찬성', '≠', '집행 찬성'], 's02_014+0.3', 960, 400, { size: 54 }),
    pin('s02_015+0.4', 960, 180, { color: 'plum', s: .6, label: '기억해 두기', ly: 90 }),
  ] });
};
