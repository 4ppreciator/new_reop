// 08 사고실험 — six locked plates, a numeral, a question, three empty boxes
import { chapTitle, cut, rel, seal, label, fig, ln, arrow, hole, sweep, gouge, solid, glow, scaleItems } from './common.js';
import * as WC from './engine/index.js';

const Q = [
  '사법 시스템이 완벽해서 오판 가능성이 0%라면,\n사형 집행에 찬성하시나요?',
  '사형이 무기징역보다 범죄 예방에 전혀 효과가 없다고\n입증되더라도, 사형에 찬성하시나요?',
  '사형이 무기징역보다 훨씬 많은 무고한 생명을\n지킨다고 입증된다면, 그래도 반대하시나요?',
  '사형을 원하지 않는 유족의 목소리도,\n원하는 유족의 목소리만큼 존중받아야 할까요?',
  '당신이 가장 믿지 않는 정부가 집행 권한을 쥐고 있다면,\n그래도 이 제도를 지지하시나요?',
  '충분히 교화되었더라도,\n죽을 때까지 가둬두는 형벌에 찬성하시나요?',
];
const NUM = ['1', '2', '3', '4', '5', '6'];
const ANS = ['그렇다', '아니다', '모르겠다'];
export function boxes(t0, o = {}) {
  const y = o.y ?? 640, out = [];
  ANS.forEach((s, i) => { const x = 560 + i * 336; out.push(ln([[x - 120, y - 50], [x + 120, y - 50], [x + 120, y + 50], [x - 120, y + 50], [x - 120, y - 50]], `${t0}+${(i * .25).toFixed(2)}`, { w: 4, kind: 'k', dur: .5, seed: 900 + i }), cut(s, x, y + 16, 44, `${t0}+${(i * .25 + .3).toFixed(2)}`)); });
  return out;
}

export default function ({ plate, ritual, chapter, PW, PH }) {
  chapter(8, '사고실험', 's08_001');
  ritual({ at: 's08_001-5.0', title: chapTitle(8, '사고실험', { extra: [label('현실의 통계가 아니라, 가정입니다', PW / 2, 640, 34, null, { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 })] }) });
  plate({
    at: 's08_001', push: .03,
    items: [
      glow('s08_001', { cy: 460, r: 600, sp: 18 }),
      ...scaleItems(PW / 2, 230, 560, .16, 's08_001+0.3'),
      rel('기울었거나', PW / 2 - 280, 640, 44, 's08_001+1.0'), rel('헷갈리거나', PW / 2 + 280, 560, 44, 's08_002'),
    ],
  });
  plate({
    at: 's08_003', push: .03,
    items: [
      cut('스스로를 시험해 보겠습니다', PW / 2, 220, 70, 's08_003'),
      label('가정입니다 · 점수는 없습니다', PW / 2, 330, 36, 's08_004', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
      ...boxes('s08_005'),
      cut('빠르게, 직감으로', PW / 2, 790, 40, 's08_006'),
    ],
  });
  Q.forEach((q, i) => {
    const id = `s08_${String(7 + i * 2).padStart(3, '0')}`, qid = `s08_${String(8 + i * 2).padStart(3, '0')}`;
    plate({
      at: id, push: .025,
      items: [
        cut(NUM[i], 200, 330, 190, id, { dur: .5 }),
        rel(q, 1010, 300, 46, qid, { dur: 1.4, pad: 34 }),
        ...boxes(`${qid}$`),
      ],
    });
  });
  // what each answer reveals
  const R = ['오판이 이유인가', '안전인가, 응보인가', '결과인가, 원칙인가', '어떤 피해자인가', '제도인가, 정부인가', '교화 · 응보 · 복귀 · 존엄'];
  plate({
    at: 's08_019', push: .02,
    items: [
      cut('어떻게 답하셨나요', PW / 2, 110, 52, 's08_019'),
      ...R.map((s, i) => { const c = i % 2, r = Math.floor(i / 2), x = 240 + c * 820, y = 280 + r * 190, t = `s08_0${20 + i}`; return [cut(NUM[i], x, y + 20, 90, t, { dur: .3 }), rel(s, x + 340, y, 42, t + '+0.4', { pad: 20 })]; }).flat(),
    ],
  });
  // answers that do not line up
  const marks = [[0, 0], [1, 2], [2, 1], [3, 0], [4, 2], [5, 1]];
  plate({
    at: 's08_026', push: .04,
    items: [
      ...NUM.map((n, i) => label(n, 240, 160 + i * 110, 56, null, { color: '#fff', font: '"Song Myung"' })),
      ...ANS.map((s, j) => label(s, 600 + j * 380, 90, 36, null, { color: '#fff', font: '"Song Myung"' })),
      ...marks.map(([i, j], k) => hole([560 + j * 380, 118 + i * 110, 640 + j * 380, 166 + i * 110], `s08_026+${(k * .25).toFixed(2)}`, { dur: .2, sp: 5 })),
      ln(marks.map(([i, j]) => [600 + j * 380, 142 + i * 110]), 's08_026+1.8', { w: 5, kind: 'v', dur: 1.2 }),
      rel('대부분 그렇습니다', 1500, 760, 44, 's08_027+0.6'),
    ],
  });
}
