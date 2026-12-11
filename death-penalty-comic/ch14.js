// 14 다시, 그 서류 — the dark ending: the same order, a pile of thirty years, a pin that says 서명란; then the whole book on the table
import { pup, bub, slip, card, tag, stamp, pin, txt, doc, stack, fn } from './kit.js';
import * as E from './engine.js';
const DK = '#2C313D', PALE = '#E9E1CF';
// the stack of thirty years seen from the side: layered edges with year marks
function strata(t0, x, y) {
  return { k: 'fn', t0, draw: (g, t, it) => {
    const n = Math.floor(E.clamp((E.twos(t) - it._t0) / .06, 0, 29));
    for (let i = 0; i < n; i++) {
      const r = E.rng(i * 5 + 2), yy = y - i * 16;
      g.save(); g.translate(x + (r() - .5) * 8, yy); g.rotate((r() - .5) * .02);
      g.fillStyle = i % 2 ? '#DCD5C4' : '#CFC8B6'; g.shadowColor = 'rgba(0,0,0,.35)'; g.shadowBlur = 4; g.shadowOffsetY = 3; g.fillRect(-360, -8, 720, 15); g.restore();
      if (i % 5 === 0) { g.save(); g.fillStyle = 'rgba(233,225,207,.75)'; g.textBaseline = 'middle'; E.text(g, String(1998 + i), x + 400, yy, `700 22px ${E.FONT.num}`, 'left'); g.restore(); }
    }
  } };
}
export default ({ chapter, panel, at, C, finale }) => {
  chapter(14, '다시, 그 서류', 's14_001', { kicker: '제 14 장' });

  panel({ at: 's14_001', w: 'wide', bg: 'stage', col: '#BFC1C6', floor: '#857C6E', dark: true, items: [
    doc('s14_001', 1180, 450, { s: .95, rot: -2, glowAt: 's14_002' }),
    pup('citizen', [560, 470], 's14_001', { s: .5, head: 'n', acts: [['s14_002', 'point', [1120, 760], { side: 'R' }], ['s14_004', 'head', 'worried']] }),
    slip(['사형 확정 · 끝난 재판', '법이 허락하는 형벌'], 's14_003+0.3', 1600, 150, { size: 28 }),
    txt('"죽어 마땅한가?"', 's14_004+0.4', 560, 120, { size: 44, color: '#3A3530' }),
  ] });
  panel({ at: 's14_005', w: 'wide', bg: 'dark', col: DK, items: [
    txt('이제 더 보이는 것', 's14_005+0.2', 960, 100, { size: 42, color: '#B8B2A6' }),
    ...[['틀렸을 가능성', '0이 아니다', 's14_006'], ['서명한 뒤 알아도', '되돌릴 수 없다', 's14_007'], ['서명하지 않는 것도', '공짜가 아니다', 's14_008'], ['펜을 쥔 사람이', '언제나 믿는 사람은 아니다', 's14_009']]
      .map(([a, b, t], i) => card([a, b], at(t, .2), 330 + i * 420, 420, { size: 30, bg: PALE, rot: [-2, 1, -1, 2][i] })),
  ] });
  panel({ at: 's14_010', w: 'wide', bg: 'stage', col: '#BDBFC6', floor: '#857C6E', dark: true, items: [
    pup('pro', [520, 480], 's14_010', { s: .38, head: 'think' }),
    pup('con', [1400, 480], 's14_010', { s: .38, head: 'think' }),
    card('정의로운 사회를 원한다', 's14_010+1.0', 960, 160, { size: 38 }),
    card(['지지한 제도 때문에', '무고한 사람이 피해를 입는다면'], 's14_011+0.3', 960, 560, { size: 34 }),
    txt('그래도 정의로웠다고 말할 수 있을까', 's14_012+0.3', 960, 800, { size: 36, color: '#2E2A26' }),
  ] });
  // the pile of years; the citizen stands on it with the pen; a pin labelled 서명란 drops
  panel({ at: 's14_013', w: 'wide', bg: 'dark', col: DK, cam: [['s14_013', 1.0, [960, 540]], ['s14_015$', 1.12, [960, 500], 'io']], items: [
    strata('s14_013', 960, 900),
    pup('citizen', [960, 205], 's14_014', { s: .42, enter: 'pop', head: 'resolve', hold: 'pen', acts: [['s14_015', 'head', 'worried'], ['s14_016', 'head', 'resolve']] }),
    txt('1997 ─ 지금', 's14_013+1.0', 960, 960 - 30, { size: 30, color: '#B8B2A6' }),
    card(['완벽하지 않은 인간들이 운영하는 국가에', '어디까지 권력을 허용할 것인가'], 's14_015', 1500, 230, { size: 30, bg: PALE }),
    pin('s14_016-0.3', 1480, 600, { color: 'cream', s: .55, label: '서명란', ly: 72, size: 30 }),
  ] });
  panel({ at: 's14_016+0.6', w: 'narrow', bg: 'dark', col: '#30353F', items: [
    card(['틀렸을 때,', '그 대가는', '누가 치러야 하는가'], 's14_016+0.8', 960, 440, { size: 40, bg: PALE }),
  ] });
  // the camera pulls out over all fourteen pages, then returns to the first question
  panel({ at: 's14_018-0.2', w: 'wide', bg: 'title', fromAll: 's14_016$+0.4', title: { name: '서명하시겠습니까?', kicker: '다시 묻겠습니다', size: 124 }, items: [] });
};
