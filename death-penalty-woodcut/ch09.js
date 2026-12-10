// 09 사각지대 — the state each side imagines; what each side sees vividly; two kinds of error; before the crime
import { chapTitle, cut, rel, seal, label, fig, ln, arrow, hole, sweep, gouge, solid, glow, scaleItems } from './common.js';
import * as WC from './engine/index.js';

export default function ({ plate, ritual, chapter, PW, PH }) {
  chapter(9, '사각지대', 's09_001');
  ritual({ at: 's09_001-5.0', title: chapTitle(9, '사각지대') });
  // two people, each with a cone of light — and the dark wedge between them
  plate({
    at: 's09_001', push: .03,
    items: [
      { k: 'rays', x: 640, y: 470, n: 30, r0: 60, r1: [600, 800], w: 14, a0: Math.PI * .75, a1: Math.PI * 1.25, t0: 's09_001+0.4', dur: 1.0, seed: 41 },
      { k: 'rays', x: 1152, y: 470, n: 30, r0: 60, r1: [600, 800], w: 14, a0: -Math.PI * .25, a1: Math.PI * .25, t0: 's09_001+0.8', dur: 1.0, seed: 42 },
      fig(640, 780, 330, 's09_001', { flip: -1 }), fig(1152, 780, 330, 's09_001+0.3', { seed: 35 }),
      cut('양쪽 모두의 함정', PW / 2, 150, 52, 's09_002'),
    ],
  });
  // the state they believe in, and the state that exists
  const L1 = ['공정한 수사기관', '유능한 판사', '책임감 있는 정부'], R1 = ['안전한 교정시설', '믿을 만한 가석방 심사', '충분한 교정 인력'];
  plate({
    at: 's09_003', push: .03,
    items: [
      cut('찬성하는 사람이 믿는 국가', 470, 120, 40, 's09_004'), cut('반대하는 사람이 믿는 국가', 1322, 120, 40, 's09_005'),
      ...L1.map((s, i) => rel(s, 470, 250 + i * 120, 46, `s09_004+${(.5 + i * .6).toFixed(1)}`, { pad: 22 })),
      ...R1.map((s, i) => rel(s, 1322, 250 + i * 120, 46, `s09_005+${(.5 + i * .6).toFixed(1)}`, { pad: 22, seed: 40 + i })),
      ...[0, 1, 2].map(i => gouge([150, 190 + i * 120, 1642, 272 + i * 120], `s09_007+${(i * .3).toFixed(1)}`, { w: 28, dur: .6, seed: 80 + i })),
      ...['정권은 바뀌고', '조직은 부패하고', '예산은 줄고', '사람은 실수한다'].map((s, i) => cut(s, 260 + i * 424, 720, 46, `s09_007+${(.4 + i * .9).toFixed(1)}`)),
    ],
  });
  plate({
    at: 's09_008', push: .04,
    items: [
      cut('좋은 제도란', PW / 2, 150, 60, 's09_008'),
      rel('선하고 유능한 사람이 운영할 때만 작동하는 제도가 아니라', PW / 2, 360, 42, 's09_009'),
      rel('무능하거나 부도덕한 사람이 운영해도\n피해를 제한할 수 있는 제도', PW / 2, 560, 60, 's09_010', { dur: 1.4 }),
      cut('찬성에도, 반대에도', PW / 2, 800, 36, 's09_011'),
    ],
  });
  // what each side sees vividly (large) and dimly (small)
  plate({
    at: 's09_012', push: .03,
    items: [
      cut('감정의 비대칭', PW / 2, 100, 50, 's09_012'),
      ln([[PW / 2, 160], [PW / 2, 800]], 's09_012', { w: 4, kind: 'k', dur: .6 }),
      rel('범죄 피해', 440, 260, 76, 's09_013'), rel('유족의 고통', 440, 400, 62, 's09_013+1.2'), rel('재범 피해자', 440, 530, 50, 's09_013+2.4'),
      cut('무고한 사형 · 권력 남용', 440, 690, 26, 's09_014'),
      rel('무고한 사형수', 1352, 260, 76, 's09_015'), rel('인간의 존엄', 1352, 400, 62, 's09_015+1.0'), rel('국가 폭력', 1352, 530, 50, 's09_015+2.0'),
      cut('응보 요구 · 대체 형벌의 위험', 1352, 690, 26, 's09_016'),
    ],
  });
  // two kinds of wrong
  plate({
    at: 's09_019', push: .03,
    items: [
      cut('국가의 두 가지 잘못', PW / 2, 110, 52, 's09_020'),
      rel('잘못된 행동을 해서', 470, 280, 50, 's09_021'), label('무고한 사람의 사형 집행', 470, 400, 36, 's09_021+1.6', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
      rel('해야 할 일을 하지 않아서', 1322, 280, 50, 's09_022'), label('막을 수 있었던 재범', 1322, 400, 36, 's09_022+2.2', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
      cut('반대 쪽이 더 크게 본다', 470, 600, 38, 's09_023+1.0'), cut('찬성 쪽이 더 크게 본다', 1322, 600, 38, 's09_023'),
      seal('주의', PW / 2, 690, 's09_024+0.2', 100), label('두 오류의 확률과 규모가 같다는 뜻은 아니다', PW / 2, 800, 30, 's09_024+0.4', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
    ],
  });
  plate({
    at: 's09_025', push: .04,
    items: [
      glow('s09_025', { cy: 520, r: 700, sp: 18 }),
      ...scaleItems(PW / 2, 330, 700, 0, 's09_025+0.4'),
      rel('국가가 무고한 한 사람을\n직접 죽이는 것', PW / 2 - 350, 640, 36, 's09_026'),
      rel('정책 실패로 막을 수 있던 범죄에\n무고한 한 사람이 죽는 것', PW / 2 + 350, 640, 36, 's09_027'),
      rel('같은 무게일까요?', PW / 2, 150, 54, 's09_028'),
    ],
  });
  // before the crime: the half of the line nobody looks at
  plate({
    at: 's09_030', cam: { from: { x: 1240, y: PH / 2, z: 1.3 }, to: { x: PW / 2, y: PH / 2, z: 1 }, t0: 's09_032', t1: 's09_032$' },
    items: [
      ln([[80, 430], [1712, 430]], 's09_030', { w: 8, kind: 'u', dur: 1 }),
      { k: 'hole', box: [880, 380, 912, 480], t0: 's09_030+0.4', dur: .2, sp: 4 },
      cut('범죄', 896, 330, 60, 's09_030+0.6'),
      ...['수사', '재판', '처벌', '피해 회복'].map((s, i) => rel(s, 1060 + i * 185, 560, 40, `s09_031+${(1 + i * .6).toFixed(1)}`, { pad: 16 })),
      ...['예방', '위험 발견', '개입', '보호'].map((s, i) => rel(s, 180 + i * 185, 560, 40, `s09_032+${(1.6 + i * .7).toFixed(1)}`, { pad: 16, seed: 60 + i })),
      cut('강력한 처벌은 눈에 잘 띈다', 1300, 730, 38, 's09_035'),
      cut('범죄 자체를 줄이는 방법', 480, 730, 38, 's09_036'),
    ],
  });
}
