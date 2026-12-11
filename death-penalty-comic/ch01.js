// 01 서류 한 장 — the citizen and the order; the years pile up since 1997
import { pup, bub, slip, card, tag, stamp, pin, doc, txt, stack, fn, SPOT } from './kit.js';
export default ({ chapter, panel, mapop, at, C }) => {
  chapter(1, '서류 한 장', 's01_001', { noTitle: true });

  // A · the citizen holds the order; the signature line glows; the State stamps it ready
  panel({ at: 0, w: 'wide', bg: 'stage', col: '#E4E0CF', items: [
    pup('citizen', [560, 470], 0.4, { s: .5, enter: 'pop', head: 'n', acts: [
      ['s01_001', 'point', [930, 560], { side: 'R' }], ['s01_003', 'head', 'worried'],
      ['s01_006', 'hold', 'pen'], ['s01_006', 'point', [1120, 760], { side: 'R' }], ['s01_007', 'head', 'resolve'], ['s01_007+0.9', 'head', 'worried'],
    ] }),
    doc('s01_001-0.2', 1180, 450, { s: .95, rot: -2, glowAt: 's01_002' }),
    slip('한 사람의 형이 집행됩니다', 's01_003+0.3', 1180, 860, { size: 34 }),
    pup('state', [1640, 520], 's01_004-0.3', { s: .4, enter: 'hopR', head: 'n', acts: [['s01_005', 'head', 'closed']] }),
    slip(['법원: 사형 확정', '재판 끝 · 법이 허락'], 's01_004+0.3', 1600, 140, { size: 30 }),
    stamp('확정', 's01_005+0.8', 1330, 290, { size: 46, rot: -12 }),
  ] });

  // B · the film's title card
  panel({ at: 's01_007-0.25', w: 'wide', bg: 'title', title: { name: '서명하시겠습니까?', kicker: '사형 집행 찬반 탐구', size: 124 }, items: [] });

  // C · remember your answer
  panel({ at: 's01_008', w: 'narrow', bg: 'stage', col: '#E9DCC4', items: [
    pup('citizen', [960, 440], 's01_008', { s: .46, head: 'wow', acts: [['s01_008+0.8', 'arms', 'think'], ['s01_008+0.8', 'head', 'n'], ['s01_010', 'head', 'worried'], ['s01_010', 'arms', 'shrug']] }),
    bub('내 답은…?', 's01_008+0.5', 960, 130, { who: 'citizen', size: 46 }),
    slip('마지막에 다시 꺼냅니다', 's01_009+0.2', 960, 820, { size: 32 }),
  ] });

  // D · the reality: law ✓, sentences ✓, executions ✗ since 1997; a sheet for every year
  panel({ at: 's01_011', w: 'wide', bg: 'desk', items: [
    slip('대한민국 법에는 사형이 있다', 's01_012', 520, 190, { size: 36 }),
    slip('법원은 사형을 선고하고 확정해 왔다', 's01_013', 560, 330, { size: 36 }),
    stamp('있음', 's01_012+1.0', 860, 170, { size: 40, rot: 8 }),
    stamp('있음', 's01_013+1.6', 960, 310, { size: 40, rot: -7 }),
    tag('1997', '마지막 집행', 's01_014+1.2', { x: 140, y: 470, size: 74 }),
    stack('s01_014+2.0', 1400, 800, 29, { dt: .13, w: 380, th: 17 }),
    txt('1998 → 지금', 's01_014+2.0', 1400, 850, { size: 34 }),
    pup('citizen', [520, 640], 's01_015', { s: .38, enter: 'pop', head: 'wow', acts: [['s01_015', 'point', [1400, 600], { side: 'R' }], ['s01_016', 'head', 'n'], ['s01_016', 'arms', 'rest']] }),
    bub(['태어나기', '전이네!'], 's01_015+0.6', 820, 520, { who: 'citizen', size: 42 }),
  ] });

  // E · a punishment on the books, never used
  panel({ at: 's01_017', w: 'narrow', bg: 'paper', col: '#EDE3CB', items: [
    card(['있는데,', '쓰지 않는 형벌'], 's01_017', 960, 300, { size: 46 }),
    card(['선고는 되는데,', '집행은 되지 않는 판결'], 's01_018', 960, 620, { size: 42 }),
    stamp('미집행', 's01_018+1.6', 1120, 740, { size: 44, rot: -14 }),
  ] });

  // F · the map of the argument opens; the question is narrower than "for or against"
  panel({ at: 's01_019', w: 'wide', bg: 'map', items: [
    slip('「사형 논쟁 전도」', 's01_019', 960, 70, { size: 38 }),
    pup('pro', [520, 540], 's01_019+1.0', { s: .34, enter: 'hopL', head: 'angry', acts: [['s01_019+2.4', 'arms', 'fist'], ['s01_020', 'arms', 'rest'], ['s01_020', 'head', 'think']] }),
    pup('con', [1430, 540], 's01_019+1.0', { s: .34, enter: 'hopR', head: 'angry', acts: [['s01_019+2.4', 'arms', 'up'], ['s01_020', 'arms', 'rest'], ['s01_020', 'head', 'think']] }),
    bub('찬성!', 's01_019+2.2', 430, 220, { who: 'pro', spiky: true, size: 44, t1: 's01_020' }),
    bub('반대!', 's01_019+2.3', 1500, 200, { who: 'con', spiky: true, size: 44, t1: 's01_020' }),
    pup('state', [975, 600], 's01_020', { s: .3, enter: 'pop', head: 'troubled' }),
    card(['확정된 사형을,', '실제로 집행해야 할까?'], 's01_020+0.5', 980, 160, { size: 40 }),
    card('더 근본적인 질문 하나 → 마지막에', 's01_022', 980, 800, { size: 32 }),
  ] });
};
