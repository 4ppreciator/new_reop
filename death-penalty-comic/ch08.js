// 08 사고실험 — six narrow panels, six heads; quick gut answers
import { pup, bub, slip, card, tag, stamp, pin, txt } from './kit.js';
const Q = [
  ['s08_007', 's08_008', ['오판 가능성 0%라면', '집행에 찬성?'], 'wow'],
  ['s08_009', 's08_010', ['예방 효과 전혀 없어도', '사형에 찬성?'], 'think'],
  ['s08_011', 's08_012', ['무고한 생명을 훨씬 많이 지킨다면', '그래도 반대?'], 'worried'],
  ['s08_013', 's08_014', ['사형을 원하지 않는 유족의 목소리도', '똑같이 존중?'], 'think'],
  ['s08_015', 's08_016', ['가장 믿지 않는 정부가 권한을 쥔다면', '그래도 지지?'], 'worried'],
  ['s08_017', 's08_018', ['충분히 교화됐어도', '죽을 때까지 가둬야?'], 'resolve'],
];
const NB = ['①', '②', '③', '④', '⑤', '⑥'];
export default ({ chapter, panel, at, C }) => {
  chapter(8, '사고실험', 's08_001', { kicker: '제 8 장 · 여섯 개의 질문' });

  panel({ at: 's08_001', w: 'wide', bg: 'stage', col: '#E9E3CF', items: [
    pup('citizen', [960, 450], 's08_001', { s: .46, head: 'think', acts: [['s08_002', 'head', 'worried'], ['s08_002', 'arms', 'ear'], ['s08_003', 'head', 'resolve'], ['s08_003', 'arms', 'hips']] }),
    slip('통계가 아니라 가정', 's08_004+0.2', 480, 300, { size: 34 }),
    slip('점수 없음', 's08_004+1.8', 480, 420, { size: 34 }),
    ...['그렇다', '아니다', '모르겠다'].map((s, i) => card(s, at('s08_005', 1.0 + i * .5), 1440, 250 + i * 140, { size: 40, bg: ['#E2EAF4', '#F1E2EC', '#ECE6D6'][i] })),
    stamp('직감으로!', 's08_006+0.3', 960, 830, { size: 44, tool: false }),
  ] });
  Q.forEach(([tn, tq, q, head], i) => panel({ at: tn, w: 'narrow', bg: 'paper', col: ['#E8EEF2', '#F1E9DA', '#ECE4EE'][i % 3], items: [
    txt(NB[i], tn, 960, 110, { size: 80 }),
    pup('citizen', [960, 380], tn, { s: .34, head, acts: [[tq, 'nod']] }),
    card(q, tq, 960, 720, { size: 26 }),
  ] }));
  panel({ at: 's08_019', w: 'wide', bg: 'paper', col: '#EEE6D2', items: [
    txt('어떻게 답하셨나요', 's08_019+0.2', 960, 90, { size: 44 }),
    ...[
      ['① 그렇다', '반대 이유 = 오판 쪽', 's08_020'],
      ['② 그렇다', '찬성 = 응보적 정의 쪽', 's08_021'],
      ['③', '더 많은 생명 vs 빼앗지 않는다는 원칙', 's08_022'],
      ['④', '피해자 중심 = 모든 피해자의 뜻?', 's08_023'],
      ['⑤', '제도를 믿나, 지금의 정부를 믿나', 's08_024'],
      ['⑥', '교화 · 응보 · 복귀 · 존엄의 순서', 's08_025'],
    ].map(([a, b, t], i) => slip(`${a}  ${b}`, t, i % 2 ? 1390 : 530, 260 + Math.floor(i / 2) * 170, { size: 30 })),
    pup('citizen', [960, 470], 's08_026', { s: .3, enter: 'pop', head: 'worried', acts: [['s08_027', 'head', 'n'], ['s08_027', 'arms', 'shrug']] }),
    card('대부분 조금씩 어긋난다', 's08_027+0.4', 960, 840, { size: 34 }),
  ] });
};
