// 12 살아남은 네 문장 — the whole block of claims, cut down until four sentences stand
import { chapTitle, cut, rel, seal, label, fig, ln, arrow, hole, sweep, gouge, solid, glow, scaleItems } from './common.js';
import * as WC from './engine/index.js';

const ALL = ['범죄가 줄어든다', '세금 낭비다', '국민 대다수가 원한다', '다시는 못 저지른다', '유족을 위해서', '예방 효과가 없다', '세계적인 추세다', '국가의 살인이다', '누구나 교화된다', '생명은 절대적이다',
  '명백한 유죄만 집행하면 된다', '종신형이면 다 된다', '시범적으로 해보자', '예외만 집행하자', '지원으로 대신하자', '여론이 원한다'];
export const FOUR = [
  ['찬성론', '극단적인 범죄에는, 그에 비례하는 궁극적인 책임을', '왜 사형만이 비례적인 형벌인가'],
  ['반대론', '오류를 범하는 국가에게, 되돌릴 수 없는 권한을 주지 않는다', '국가가 감수할 수 있는 위험의 한계는'],
  ['절충론', '생명을 빼앗지 않고도, 엄중한 처벌과 격리는 가능하다', '대체 형벌 자체의 정당성과 부작용'],
  ['현상 유지론', '불확실할 때는, 되돌릴 수 없는 결정을 미룰 가치가 있다', '언제까지, 어떤 조건으로 미룰 것인가'],
];
export const fourItems = (t0s, o = {}) => FOUR.flatMap(([who, s, hw], i) => {
  const y = (o.y ?? 150) + i * (o.dy ?? 170);
  return [
    cut(who, 220, y + 10, 40, t0s[i][0]),
    rel(s, 1040, y, 37, t0s[i][0], { pad: 18, seed: 300 + i }),
    label('숙제 · ' + hw, 1040, y + 66, 26, t0s[i][1], { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
  ];
});

export default function ({ plate, ritual, chapter, PW, PH }) {
  chapter(12, '살아남은 네 문장', 's12_001');
  ritual({ at: 's12_001-5.0', title: chapTitle(12, '살아남은 네 문장') });
  // every claim from the film, crowded on one block
  const crowdItems = ALL.map((s, i) => rel(s, 230 + (i % 4) * 444, 140 + Math.floor(i / 4) * 170, 36, `s12_002+${(i * .12).toFixed(2)}`, { pad: 16, seed: 400 + i }));
  plate({
    at: 's12_002', push: .02,
    items: [
      ...crowdItems,
      ...[0, 1, 2, 3].map(r => gouge([20, 140 + r * 170 - 50, 1772, 140 + r * 170 + 24], `s12_005+${(r * .35).toFixed(2)}`, { w: 34, dur: .7, seed: 500 + r })),
    ],
  });
  // four sentences stand; their homework is cut beneath
  plate({
    at: 's12_006', push: .02,
    items: fourItems([['s12_006', 's12_007'], ['s12_008', 's12_009'], ['s12_010', 's12_011'], ['s12_012', 's12_013']]),
  });
  // they stand on values, not on data
  plate({
    at: 's12_014', cam: { from: { x: PW / 2, y: PH / 2, z: 1.1 }, to: { x: PW / 2, y: PH / 2 + 30, z: .92 }, t0: 's12_014', t1: 's12_015$' },
    items: [
      ...fourItems([[null, null], [null, null], [null, null], [null, null]], { y: 110, dy: 140 }),
      { k: 'hole', box: [80, 700, 1712, 800], t0: 's12_015', dur: .8, angle: 0 },
      label('가치', PW / 2, 778, 70, 's12_015+0.6', { font: '"Song Myung"' }),
    ],
  });
  plate({
    at: 's12_016', push: .04,
    items: [
      rel('통계와 연구만으로 끝나지 않는다', PW / 2, 260, 56, 's12_016'),
      cut('어떤 가치를 앞에 둘지는, 결국 사람이 정한다', PW / 2, 520, 52, 's12_017', { dur: 1.2 }),
    ],
  });
  plate({
    at: 's12_018', push: .03,
    items: [
      glow('s12_018', { cy: 460, r: 650, sp: 18 }),
      ...scaleItems(PW / 2, 280, 620, .14, 's12_018+0.3'),
      rel('정의와 안전', PW / 2 - 300, 650, 44, 's12_019'), rel('결론에 맞춘 근거', PW / 2 + 300, 570, 44, 's12_019+1.6'),
      seal('명분', PW / 2 + 300, 330, 's12_020+1.4', 100),
    ],
  });
  // six attitudes to watch for
  const SIX = ['정의를 말하면서, 사법의 오류를 외면하는 것', '인권을 말하면서, 남은 위험을 외면하는 것', '피해자를 위한다면서, 서로 다른 목소리를 무시하는 것', '현실적 대안이라면서, 부작용을 줄여 말하는 것', '중립이라면서, 가치 판단을 사실처럼 포장하는 것', '과학을 내세우면서, 불리한 연구는 빼는 것'];
  plate({
    at: 's12_021', push: .02,
    items: [
      cut('가장 경계해야 할 태도', PW / 2, 90, 46, 's12_021'),
      ...SIX.map((s, i) => rel(s, PW / 2, 200 + i * 110, 36, `s12_0${22 + i}`, { pad: 16, seed: 600 + i })),
    ],
  });
}
