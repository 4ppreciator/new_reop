// 04 찬성론 — five claims carved on one tablet, gouged one by one; what the knife cannot cut is the heart
import { chapTitle, cut, rel, seal, label, fig, ln, arrow, hole, sweep, gouge, solid, glow, crowd, scaleItems } from './common.js';
import * as WC from './engine/index.js';

export const PRO = ['범죄가 줄어든다', '흉악범을 세금으로 먹여 살릴 수 없다', '국민 대다수가 원한다', '다시는 범죄를 못 저지른다', '유족을 위한 일이다'];
// a tablet of claims: relief lines on a carved panel. t0s: when each claim appears
export function tablet(claims, t0s, o = {}) {
  const x = o.x ?? 700, y0 = o.y ?? 150, dy = o.dy ?? 132, size = o.size ?? 52;
  return claims.map((s, i) => rel(s, x, y0 + i * dy, size, t0s[i], { dur: .9, pad: 26, seed: 7 + i }));
}
export const rowBox = (i, o = {}) => { const x = o.x ?? 700, y0 = o.y ?? 150, dy = o.dy ?? 132, hw = o.hw ?? 520; return [x - hw, y0 + i * dy - 56, x + hw, y0 + i * dy + 26]; };

export default function ({ plate, ritual, chapter, PW, PH }) {
  chapter(4, '찬성론', 's04_001');
  ritual({ at: 's04_001-5.0', title: chapTitle(4, '찬성론', { extra: [label('집행에 찬성하는 다섯 가지 이유', PW / 2, 640, 34, null, { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 })] }) });
  // the five claims
  plate({ at: 's04_001', push: .03, items: [...tablet(PRO, ['s04_002', 's04_003', 's04_004', 's04_005', 's04_006']), cut('하나씩 따져보겠습니다', 1450, 760, 40, 's04_007')] });

  // 1 · deterrence
  plate({
    at: 's04_009', push: .04,
    items: [
      glow('s04_009', { cx: 600, cy: 520, r: 520, sp: 16 }),
      fig(600, 790, 380, 's04_010', { dur: 1 }),
      cut('2012', 1290, 250, 150, 's04_011', { dur: .9 }),
      label('미국 국가연구위원회 · 연구 검토', 1290, 340, 32, 's04_011+1.0', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
      arrow([[1110, 560], [1110, 450]], 's04_012', { w: 10, head: 26, dur: .3 }),
      arrow([[1290, 450], [1290, 560]], 's04_012+0.8', { w: 10, head: 26, dur: .3 }),
      arrow([[1410, 505], [1530, 505]], 's04_012+1.6', { w: 10, head: 26, dur: .3 }),
      seal('방향\n판단 불가', 1530, 690, 's04_013+0.6', 140),
    ],
  });
  // the real comparison: not "nothing", but life imprisonment
  plate({
    at: 's04_014', push: .03,
    items: [
      rel('사형', 520, 300, 90, 's04_015'), cut('vs', PW / 2, 305, 70, 's04_015+0.4'), rel('아무 처벌 없음', 1272, 300, 70, 's04_015+0.7'),
      gouge([1040, 220, 1510, 345], 's04_016', { w: 38, dur: .7 }),
      rel('무기징역', 1272, 300, 90, 's04_016+0.7'),
      cut('무기징역보다 얼마나 더 막는가', PW / 2, 600, 58, 's04_017', { dur: 1.2 }),
    ],
  });
  // the one who is not stopped by a life behind bars
  plate({
    at: 's04_019', push: .05,
    items: [
      ...[0, 1, 2, 3, 4, 5, 6].map(i => hole([300 + i * 90, 120, 330 + i * 90, 760], 's04_019', { dur: .5, sp: 5, angle: Math.PI / 2, key: (x, y) => (y - 120) / 640 })),
      fig(1000, 780, 360, 's04_019+0.8', { dur: .9 }),
      rel('잡힐 가능성', 1460, 260, 40, 's04_020+0.6'), rel('범행 순간의 심리', 1460, 400, 40, 's04_020+1.6'), rel('자기 미래를 보는 눈', 1460, 540, 40, 's04_020+2.6'),
    ],
  });
  // two countries: too many differences to credit one cause
  const bar = (x, h, t) => hole([x - 70, 720 - h, x + 70, 720], t, { dur: .7, angle: Math.PI / 2, key: (xx, y) => 1 - (y - (720 - h)) / h });
  plate({
    at: 's04_021', push: .03,
    items: [
      bar(560, 430, 's04_021+0.5'), bar(1232, 300, 's04_021+0.9'),
      cut('사형 있는 나라', 560, 790, 40, 's04_021+0.5'), cut('사형 없는 나라', 1232, 790, 40, 's04_021+0.9'),
      ...['경제', '사회 조건', '제도', '문화', '치안'].map((s, i) => rel(s, 760 + (i % 3) * 140, 260 + Math.floor(i / 3) * 110 + (i % 2) * 30, 36, `s04_022+${(1 + i * .5).toFixed(1)}`, { pad: 14 })),
      cut('?', 896, 560, 150, 's04_022$'),
    ],
  });
  // back to the tablet: the first claim is cut away
  const t1 = [...tablet(PRO, [null, null, null, null, null])];
  plate({ at: 's04_023', push: .02, items: [...t1, gouge(rowBox(0), 's04_023+0.6', { w: 34, dur: .8 }), seal('미입증', 1400, 130, 's04_023$-0.2', 110)] });

  // 2 · cost: everything the penalty costs before the moment of execution
  plate({
    at: 's04_024', push: .03,
    items: [
      rel('“평생 먹여 살리는 건 낭비”', PW / 2, 180, 56, 's04_025'),
      ...['수사', '재판', '변호', '재심', '수용', '검증'].map((s, i) => cut(s, 260 + i * 255, 470, 70, `s04_027+${(i * .55).toFixed(2)}`, { dur: .4 })),
      ...[0, 1, 2, 3, 4].map(i => ln([[330 + i * 255, 450], [440 + i * 255, 450]], `s04_027+${(i * .55 + .3).toFixed(2)}`, { w: 4, kind: 'k', dur: .3 })),
      cut('얼마가 절약될지, 자료 없이는 아무도 모른다', PW / 2, 680, 44, 's04_028'),
    ],
  });
  plate({
    at: 's04_029', push: .05,
    items: [
      rel('사형이 더 비싸다면,\n그땐 반대하시겠어요?', PW / 2, 330, 76, 's04_030', { dur: 1.3 }),
      seal('곁들인\n명분', 1450, 620, 's04_031$-0.6', 140),
    ],
  });
  // 3 · the majority
  plate({
    at: 's04_032', cam: { from: { x: PW / 2, y: 520, z: 1.25 }, to: { x: PW / 2, y: PH / 2, z: 1 }, t0: 's04_033', t1: 's04_034$' },
    items: [
      glow('s04_032', { cy: 700, r: 900, sp: 16 }),
      ...crowd(140, 1650, 790, 24, 150, 's04_032'),
      ...['기본권', '적법한 절차', '권력 분립'].map((s, i) => rel(s, 420 + i * 476, 260, 54, `s04_034+${(1 + i * 1.1).toFixed(1)}`)),
    ],
  });
  plate({
    at: 's04_036', push: .03,
    items: [
      rel('사형제 유지에 찬성?', 470, 330, 62, 's04_037'), cut('≠', PW / 2, 340, 120, 's04_037+1.2'), rel('집행 재개에 찬성?', 1322, 330, 62, 's04_037+1.6'),
      ...['질문 문구', '조사 시점', '대안 제시', '사건 직후인가'].map((s, i) => cut(s, 320 + i * 384, 620, 44, `s04_038+${(i * .9).toFixed(1)}`)),
    ],
  });
  // 4 · incapacitation
  plate({
    at: 's04_040', push: .03,
    items: [
      rel('다시는 범죄를 저지를 수 없다', PW / 2, 230, 64, 's04_040'),
      seal('확실', PW / 2 + 520, 230, 's04_041+0.2', 120),
      ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => hole([520 + i * 90, 380, 548 + i * 90, 760], 's04_042', { dur: .5, sp: 5, angle: Math.PI / 2, key: (x, y) => (y - 380) / 380 })),
      rel('격리로 감당할 수 없는 위험', PW / 2, 580, 50, 's04_043+1.0'),
      label('시설 안의 범죄 · 탈옥', PW / 2, 680, 34, 's04_044', { color: '#000', font: '"Nanum Myeongjo"', weight: 800 }),
    ],
  });
  // 5 · the bereaved
  plate({
    at: 's04_046', push: .04,
    items: [
      glow('s04_046', { cx: PW / 2, cy: 560, r: 600, sp: 16 }),
      fig(800, 780, 300, 's04_047', { pose: 'bow' }), fig(990, 780, 280, 's04_047+0.4', { pose: 'bow', flip: -1, seed: 34 }),
      rel('책임이 실현되었다', 380, 200, 44, 's04_047+1.2'), rel('피해의 공식 인정', 1420, 200, 44, 's04_048'),
    ],
  });
  plate({
    at: 's04_050', push: .03,
    items: [
      glow('s04_050', { cx: 520, cy: 560, r: 460, sp: 16 }), glow('s04_050', { cx: 1272, cy: 560, r: 460, sp: 16, seed: 55 }),
      fig(520, 780, 280, 's04_051'), fig(1272, 780, 280, 's04_051+1.0', { flip: -1, seed: 36 }),
      rel('사형을 원한다', 520, 200, 46, 's04_051'), rel('원하지 않는다', 1272, 200, 46, 's04_051+1.0'),
      rel('잠깐의 안도 ≠ 오랜 회복', PW / 2, 470, 44, 's04_052'),
    ],
  });
  plate({
    at: 's04_053', push: .04,
    items: [
      ...scaleItems(PW / 2, 220, 760, .2, 's04_054'),
      rel('형벌의 무게', PW / 2 + 370, 560, 44, 's04_054+0.8'),
      rel('생계 · 심리 치료 · 법률 지원', PW / 2 - 380, 400, 36, 's04_055'),
      cut('피해자를 위한 정의라고 부를 수 있을까요?', PW / 2, 780, 44, 's04_056'),
    ],
  });
  // the tally of weights: the tablet, recut
  const W4 = ['집행된 사람은 다시 범죄를 저지를 수 없다', '법에 대한 신뢰가 높아진다', '일부 유족이 정의가 실현됐다고 느낀다', '사회 전체의 범죄가 줄어든다'];
  plate({
    at: 's04_057', push: .02,
    items: [
      ...W4.map((s, i) => rel(s, 700, 170 + i * 150, 46, `s04_0${58 + i}`, { pad: 22, seed: 20 + i })),
      ...['확실', '가설', '가설', '미입증'].map((s, i) => seal(s, 1450, 150 + i * 150, `s04_0${58 + i}+1.0`, 110)),
      ...[1, 2, 3].map(i => gouge([180, 170 + i * 150 - 50, 1220, 170 + i * 150 + 22], `s04_062+${(i * .4).toFixed(1)}`, { w: 30, dur: .7, seed: 60 + i })),
    ],
  });
  // the heart: one sentence the knife cannot take
  plate({
    at: 's04_063', cam: { from: { x: PW / 2, y: PH / 2, z: 1.12 }, to: { x: PW / 2, y: PH / 2, z: 1 }, t0: 's04_065', t1: 's04_067$' },
    items: [
      { k: 'rays', x: PW / 2, y: 410, n: 70, r0: 330, r1: [700, 1100], w: 14, t0: 's04_066', dur: 1.6, seed: 12 },
      rel('극단적으로 중대한 범죄에는,\n그에 걸맞은 최고 수준의 책임을', PW / 2, 370, 68, 's04_066', { dur: 1.6, pad: 40 }),
      cut('응보적 정의', PW / 2, 150, 60, 's04_067'),
    ],
  });
  // retribution is not revenge: one hand vs. the community's procedure
  plate({
    at: 's04_068', push: .03,
    items: [
      glow('s04_068', { cx: 450, cy: 560, r: 420, sp: 16 }),
      fig(450, 780, 300, 's04_068'), cut('개인의 복수', 450, 220, 52, 's04_068+0.6'),
      gouge([230, 160, 670, 800], 's04_069', { w: 50, dur: .9, passes: 9 }),
      glow('s04_069', { cx: 1300, cy: 560, r: 520, sp: 16, seed: 57 }),
      ...crowd(1080, 1520, 790, 7, 170, 's04_069+0.4'),
      ...scaleItems(1300, 170, 300, 0, 's04_069+1.0'),
      rel('공적인 절차로 책임을 묻는다', 1300, 100, 38, 's04_069+1.8'),
    ],
  });
  // law, verdict, reality — and the crack between them
  plate({
    at: 's04_070', push: .03,
    items: [
      ...['법', '판결', '현실'].map((s, i) => rel(s, 380 + i * 516, 380, 96, `s04_071+${(i * .9).toFixed(1)}`, { pad: 60 })),
      ln([[1070, 230], [1100, 330], [1060, 420], [1110, 530]], 's04_072', { w: 12, kind: 'u', dur: .5 }),
      cut('국가는 책임을 피하지 않는다', PW / 2, 690, 50, 's04_073'),
      label('사회계약', PW / 2, 780, 34, 's04_074', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
      seal('검증\n필요', 1600, 680, 's04_075+0.6', 110),
    ],
  });
  plate({
    at: 's04_076', push: .05,
    items: [
      rel('억지 효과가 없어도', 520, 220, 52, 's04_076'), rel('비용이 더 들어도', 1272, 220, 52, 's04_077'),
      cut('그게 정의이기 때문에', PW / 2, 500, 110, 's04_078', { dur: 1.2 }),
      cut('그래서 강합니다', PW / 2, 690, 46, 's04_079'),
    ],
  });
  // the four pillars this argument stands on
  plate({
    at: 's04_080', push: .03,
    items: [
      { k: 'hole', box: [180, 120, 1612, 250], t0: 's04_080', dur: .6, angle: 0 },
      label('찬성론', PW / 2, 210, 70, 's04_080+0.5', { font: '"Song Myung"' }),
      ...['적법한 절차', '충분한 방어권', '믿을 수 있는\n사실 판단', '오류를 바로잡을\n구제 절차'].map((s, i) => [
        hole([200 + i * 360, 280, 450 + i * 360, 740], `s04_081+${(i * .9).toFixed(1)}`, { dur: .5, angle: Math.PI / 2, key: (x, y) => (y - 280) / 460 }),
        label(s, 325 + i * 360, 470, 30, `s04_081+${(i * .9 + .4).toFixed(1)}`, { font: '"Nanum Myeongjo"', weight: 800 }),
      ]).flat(),
      seal('전제', 1600, 640, 's04_082+1.0', 110),
    ],
  });
  // we do not burn the arsonist's house
  const house = [[640, 760], [640, 480], [896, 300], [1152, 480], [1152, 760]];
  plate({
    at: 's04_084', push: .04,
    items: [
      glow('s04_084', { cy: 600, r: 700, sp: 16 }),
      solid([house], 's04_084', { sp: 6, dir: 0, halo: 8, dur: .8 }),
      hole([840, 600, 952, 760], 's04_084+0.6', { dur: .3, sp: 5 }),
      hole([700, 520, 790, 600], 's04_084+0.7', { dur: .3, sp: 5 }), hole([1002, 520, 1092, 600], 's04_084+0.8', { dur: .3, sp: 5 }),
      rel('폭행범에게 똑같은 상처를 입히지 않는다', PW / 2, 120, 40, 's04_085'),
      rel('왜 살인에만, 죽음이라는 같은 결과가?', PW / 2, 210, 40, 's04_086'),
    ],
  });
  // the gap the argument must cross
  plate({
    at: 's04_087', push: .03,
    items: [
      { k: 'hole', box: [0, 520, 700, PH], polys: [[[0, 520], [640, 520], [700, PH], [0, PH]]], t0: 's04_087', dur: .7, angle: 0 },
      { k: 'hole', box: [1092, 520, PW, PH], polys: [[[1152, 520], [PW, 520], [PW, PH], [1092, PH]]], t0: 's04_088', dur: .7, angle: 0 },
      label('엄중한 처벌이 필요하다', 330, 620, 42, 's04_087+0.6', { font: '"Song Myung"' }),
      label('그러니까 사형이어야 한다', 1460, 620, 42, 's04_088+0.6', { font: '"Song Myung"' }),
      cut('사형만이 유일하게 비례적인 형벌이라는 논증', PW / 2, 300, 40, 's04_088+2.0'),
      seal('가치의\n영역', PW / 2, 640, 's04_089+0.8', 140),
    ],
  });
  plate({
    at: 's04_090', push: .03,
    items: [
      rel('저지른 만큼 고통받는 것', 470, 330, 54, 's04_090'),
      rel('정당한 한계 안에서 책임을 묻는 것', 1322, 330, 46, 's04_091'),
      cut('정의란', PW / 2, 150, 64, 's04_090'),
      cut('이 질문은 열어둡니다', PW / 2, 640, 44, 's04_092'),
    ],
  });
}
