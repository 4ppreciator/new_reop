// 12 살아남은 네 문장 — what is left uncut on the map: four pins, four sentences, four homework notes
import { pup, bub, slip, card, tag, stamp, pin, txt, fn, SPOT } from './kit.js';
export default ({ chapter, panel, mapop, at, C }) => {
  chapter(12, '살아남은 네 문장', 's12_001', { kicker: '제 12 장 · 오려지지 않은 땅' });

  panel({ at: 's12_001', w: 'wide', bg: 'map', cam: [['s12_001', 1.0, [960, 540]]], items: [
    pup('pro', [500, 560], 's12_002', { s: .26, enter: 'hopL', head: 'fluster' }),
    pup('con', [1460, 560], 's12_002', { s: .26, enter: 'hopR', head: 'fluster' }),
    card('약점이 있다 ≠ 틀렸다', 's12_003+0.3', 960, 130, { size: 34 }),
    card('똑같이 약하다 ✕', 's12_004+0.2', 960, 230, { size: 30 }),
  ] });
  const four = [
    ['찬성론', [610, 520], 'navy', ['극단적인 범죄에는', '비례하는 궁극적 책임을'], ['숙제: 왜 사형만이', '비례적인가'], 's12_006', 's12_007'],
    ['반대론', [1110, 520], 'plum', ['오류를 범하는 국가에', '되돌릴 수 없는 권한은 안 된다'], ['숙제: 감수할 수 있는', '위험의 한계는'], 's12_008', 's12_009'],
    ['절충론', [975, 860], 'cream', ['생명을 빼앗지 않고도', '엄중한 처벌과 격리는 가능'], ['숙제: 대체 형벌의', '정당성과 부작용'], 's12_010', 's12_011'],
    ['현상 유지론', [985, 250], 'cream', ['불확실할 때는', '되돌릴 수 없는 결정을 미룬다'], ['숙제: 언제까지,', '어떤 조건으로'], 's12_012', 's12_013'],
  ];
  // each sentence gets its own close-up on the map
  four.forEach(([name, p, col, a, b, ta, tb], i) => panel({ at: ta, w: 'wide', bg: 'map', cam: [[ta, 1.0, [960, 540]], [at(ta, .7), 1.55, [p[0], Math.min(700, Math.max(380, p[1]))], 'io']], items: [
    pin(at(ta, .5), p[0], p[1], { color: col, s: .5 }),
    slip(name, at(ta, .9), p[0], p[1] + 80, { size: 30 }),
    card(a, at(ta, 1.4), p[0], Math.max(150, p[1] - 190), { size: 26 }),
    slip(b, tb, p[0] + (p[0] > 1200 ? -260 : 260), p[1] + 30, { size: 22, bg: '#F3E6C8' }),
  ] }));
  mapop({ k: 'glow', region: '대안 섬', t0: 's12_010+0.5' });
  panel({ at: 's12_014', w: 'wide', bg: 'map', cam: [['s12_014', 1.0, [960, 540]]], items: [
    ...four.map(([name, p, col]) => pin('s12_014', p[0], p[1], { color: col, s: .5, label: name, ly: 70, size: 24 })),
    card(['데이터가 아니라', '가치 위에 서 있다'], 's12_015', 1500, 140, { size: 34, bg: '#E2EAF4' }),
    slip('통계와 연구만으로 끝나지 않는다', 's12_016+0.3', 430, 120, { size: 26 }),
    slip('어떤 가치를 앞에 둘지는 사람이 정한다', 's12_017+0.6', 960, 960 - 120, { size: 28 }),
  ] });
  panel({ at: 's12_018', w: 'narrow', bg: 'paper', col: '#EFE3CB', items: [
    pin('s12_018', 960, 140, { color: 'plum', s: .5 }),
    card(['정의와 안전을', '고민하는 걸까?'], 's12_019', 960, 340, { size: 32 }),
    card(['결론에 맞는 근거를', '모으는 걸까?'], 's12_019+2.4', 960, 520, { size: 32 }),
    stamp('명분에 가까웠다', 's12_020+1.6', 960, 720, { size: 34, tool: false }),
  ] });
  panel({ at: 's12_021', w: 'wide', bg: 'stage', col: '#E0DACD', items: [
    txt('가장 경계해야 할 태도', 's12_021+0.2', 960, 90, { size: 44 }),
    ...[
      ['정의를 말하며', '사법 오류를 외면'], ['인권을 말하며', '남은 안전 위험을 외면'], ['피해자를 위한다며', '서로 다른 목소리를 무시'],
      ['현실적 대안이라며', '부작용을 줄여 말하기'], ['중립이라며', '가치 판단을 사실처럼 포장'], ['과학을 내세우며', '불리한 연구는 빼기'],
    ].map((s, i) => card(s, `s12_0${22 + i}`, 380 + (i % 3) * 580, 300 + Math.floor(i / 3) * 280, { size: 32, rot: [-2, 1, -1, 2, -1, 1][i] })),
    pup('citizen', [960, 820], 's12_027+1.0', { s: .2, enter: 'pop', head: 'resolve' }),
  ] });
};
