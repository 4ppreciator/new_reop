// 06 되돌릴 수 없음 — the colour plate spreads: 4.1 %, one in twenty-four; the door that opens, the door that does not
import { chapTitle, cut, rel, seal, label, fig, ln, arrow, hole, sweep, gouge, solid, glow, crowd } from './common.js';
import * as WC from './engine/index.js';

export default function ({ plate, ritual, chapter, PW, PH }) {
  chapter(6, '되돌릴 수 없음', 's06_001');
  ritual({ at: 's06_001-5.0', title: chapTitle(6, '되돌릴 수 없음') });
  plate({
    at: 's06_002', push: .04,
    items: [
      rel('“명백하게 유죄인 사람만\n사형시키면 되잖아요.”', PW / 2, 260, 64, 's06_002', { dur: 1.2 }),
      cut('오판은, 틀렸다는 걸 모르기 때문에 일어난다', PW / 2, 640, 46, 's06_003'),
    ],
  });
  // the number
  plate({
    at: 's06_005', cam: { from: { x: PW / 2, y: 380, z: 1 }, to: { x: PW / 2, y: 400, z: 1.22 }, t0: 's06_007', t1: 's06_007+0.5', ease: t => 1 - (1 - t) ** 3 },
    items: [
      cut('2014 · 미국 그로스 연구팀', PW / 2, 150, 46, 's06_006'),
      cut('4.1%', PW / 2, 520, 330, 's06_007', { dur: 1.2, plate: 1, angle: -.55, sp: 10 }),
      label('사형 선고 상태로 계속 남는다고 가정할 때, 결국 무죄로 인정될 비율의 추정', PW / 2, 650, 30, 's06_007+1.6', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
    ],
  });
  // one in twenty-four
  const people = [];
  for (let i = 0; i < 24; i++) { const r = Math.floor(i / 12), c = i % 12; people.push({ k: 'figcut', x: 250 + c * 117, y: 370 + r * 330, s: 230, t0: `s06_008+${(i * .06).toFixed(2)}`, dur: .4, seed: 200 + i, flip: i % 2 ? 1 : -1, ...(i === 16 ? { plate: 1, plateAt: 's06_009+0.4' } : {}) }); }
  plate({ at: 's06_008', push: .03, items: [...people, label('백 명 중 네 명 남짓', PW / 2, 800, 36, 's06_008+1.0', { color: '#fff', font: '"Song Myung"', until: 's06_009' }), label('스물네 명 중 한 명', PW / 2, 800, 36, 's06_009', { color: '#fff', font: '"Song Myung"' })] });
  // caveats on the number
  plate({
    at: 's06_010', push: .03,
    items: [
      cut('4.1%', PW / 2, 400, 260, null, { plate: .55, sp: 9 }),
      seal('미국\n연구', 380, 640, 's06_011+0.2', 150), seal('가정\n추정치', 760, 640, 's06_011+1.5', 150),
      seal('한국\n아님', 1140, 640, 's06_012+0.3', 150), seal('집행률\n아님', 1520, 640, 's06_012+1.6', 150),
    ],
  });
  plate({
    at: 's06_013', push: .06,
    items: [
      cut('오류', 640, 470, 200, 's06_014', { dur: .8 }), cut('≠', 1010, 470, 200, 's06_014+0.8', { dur: .3 }), cut('0', 1260, 480, 260, 's06_014+1.2', { dur: .5, plate: 1 }),
    ],
  });
  plate({
    at: 's06_015', push: .03,
    items: [
      ...['DNA', '영상', '자백'].map((s, i) => rel(s, 420 + i * 476, 220, 76, `s06_015+${(i * .7).toFixed(1)}`)),
      ...['증거의 해석', '책임 능력', '공범 관계', '수사 과정'].map((s, i) => cut(s, 320 + i * 384, 560, 46, `s06_016+${(1 + i * 1.3).toFixed(1)}`)),
      ...[0, 1, 2, 3].map(i => cut('?', 320 + i * 384, 690, 80, `s06_016+${(1.6 + i * 1.3).toFixed(1)}`, { dur: .2 })),
    ],
  });
  // verdicts once certain; some overturned
  const SH = i => ({ k: 'sheet', x: 140 + i * 310, y: 160, w: 260, h: 360, title: '판결', rows: 6, t0: `s06_017+${(i * .25).toFixed(2)}`, dur: .5, signLabel: '' });
  plate({
    at: 's06_017', push: .03,
    items: [
      ...[0, 1, 2, 3, 4].map(SH),
      ...[0, 1, 2, 3, 4].map(i => seal('확실', 270 + i * 310, 610, `s06_017+${(1.4 + i * .2).toFixed(1)}`, 90)),
      ...[1, 3].map(i => ln([[150 + i * 310, 170], [390 + i * 310, 510]], `s06_017$-0.6`, { w: 14, kind: 'u', dur: .3, plate: 1 })),
      ...[1, 3].map(i => ln([[390 + i * 310, 170], [150 + i * 310, 510]], `s06_017$-0.3`, { w: 14, kind: 'u', dur: .3, plate: 1 })),
      cut('오늘 우리가 확실하다고 믿는 사건은?', PW / 2, 770, 42, 's06_018'),
    ],
  });
  // thirty years behind bars cannot be returned either
  plate({
    at: 's06_019', push: .03,
    items: [
      rel('징역형도 마찬가지 아닌가?', PW / 2, 150, 52, 's06_020'),
      { k: 'tally', x: 420, y: 300, n: 30, h: 140, t0: 's06_021', dur: 2.8 },
      cut('삼십 년', PW / 2, 600, 80, 's06_021+1.6'),
      label('무기징역과 장기징역까지 흔들린다', PW / 2, 720, 34, 's06_022', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
    ],
  });
  // the door that opens
  const D = [790, 170, 212, 520];
  plate({
    at: 's06_023', cam: { from: { x: PW / 2, y: PH / 2, z: 1 }, to: { x: 900, y: 470, z: 1.12 }, t0: 's06_025', t1: 's06_026$' },
    items: [
      rel('오판을 발견했을 때, 얼마나 되돌릴 수 있는가', PW / 2, 90, 42, 's06_024'),
      ln([[D[0] - 14, D[1] + D[3]], [D[0] - 14, D[1] - 14], [D[0] + D[2] + 14, D[1] - 14], [D[0] + D[2] + 14, D[1] + D[3]]], 's06_023', { w: 4, kind: 'k', dur: .8 }),
      { k: 'hole', box: [D[0], D[1], D[0] + D[2], D[1] + D[3]], t0: 's06_025', dur: 1.0, angle: Math.PI / 2, key: x => (x - D[0]) / D[2] },
      { k: 'rays', x: 896, y: 690, n: 50, r0: 30, r1: [300, 900], w: 16, a0: -.15, a1: Math.PI + .15, t0: 's06_025+0.6', dur: 1.2, seed: 33 },
      { k: 'hole', box: [600, 690, 1200, PH], polys: [[[790, 690], [1002, 690], [1300, PH], [490, PH]]], t0: 's06_025+0.5', dur: .8, angle: 0, sp: 9 },
      fig(905, 700, 230, 's06_025+1.2', { pose: 'walk', dur: .6 }),
      cut('이름을 되찾을 수 있다', 1450, 400, 44, 's06_026'),
    ],
  });
  // the same door, never cut
  plate({
    at: 's06_027', push: .02,
    items: [
      ln([[D[0] - 14, D[1] + D[3]], [D[0] - 14, D[1] - 14], [D[0] + D[2] + 14, D[1] - 14], [D[0] + D[2] + 14, D[1] + D[3]]], null, { w: 4, kind: 'k' }),
      label('그 기회 자체가 없다', 1450, 400, 44, 's06_027+0.8', { color: '#fff', font: '"Song Myung"', plate: 1 }),
    ],
  });
  // one error, then more: a loop of distrust
  const cx = PW / 2, cy = 430, r = 270, st = ['오류가 드러난다', '제도 불신', '수사 협조 감소', '수사가 어려워진다', '오류 위험 상승'];
  plate({
    at: 's06_028', push: .03,
    items: [
      fig(cx, cy + 105, 230, 's06_028', { until: 's06_029$-0.5' }),
      ...[95, 150, 205].map((rr, i) => ln(WC.ellipse(cx, cy, rr * 1.25, rr * .8, 72), `s06_028+${(.7 + i * .5).toFixed(1)}`, { w: 4, kind: 'v', closed: true, dur: .6, seed: 640 + i })),
      ...st.map((s, i) => { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; return rel(s, cx + Math.cos(a) * r * 1.35, cy + Math.sin(a) * r + 14, 36, `s06_029+${(i * 1.1).toFixed(1)}`, { pad: 16 }); }),
      ...st.map((s, i) => { const a0 = -Math.PI / 2 + i * Math.PI * 2 / 5 + .32, a1 = a0 + Math.PI * 2 / 5 - .64, P = []; for (let k = 0; k <= 12; k++) { const a = a0 + (a1 - a0) * k / 12; P.push([cx + Math.cos(a) * r * 1.05, cy + Math.sin(a) * r * .85]); } return arrow(P, `s06_029+${(i * 1.1 + .6).toFixed(1)}`, { w: 6, head: 16, dur: .4 }); }),
      seal('가설', cx, cy, 's06_029$-0.4', 110),
    ],
  });
  // inequality, and power that changes hands
  plate({
    at: 's06_030', push: .03,
    items: [
      ...['돈', '자원', '정보'].map((s, i) => rel(s, 400 + i * 220, 240, 70, `s06_031+${(i * .6).toFixed(1)}`)),
      arrow([[1000, 230], [1180, 230]], 's06_031+2.4', { w: 10, head: 24, dur: .4 }),
      cut('되돌릴 수 없는 결과', 1440, 250, 52, 's06_031+3.0', { plate: 1 }),
      glow('s06_032', { cy: 640, r: 700, sp: 16, box: [0, 400, PW, PH] }),
      fig(600, 800, 260, 's06_032'), fig(1200, 800, 260, 's06_032+0.6', { flip: -1, seed: 38 }),
      arrow([[700, 580], [896, 520], [1090, 580]], 's06_032+1.0', { w: 6, head: 18, dur: .6, spline: 1 }),
      seal('검증\n필요', 1600, 640, 's06_033+1.0', 110),
    ],
  });
  // the heart of the case against — set like the heart of the case for
  plate({
    at: 's06_034', cam: { from: { x: PW / 2, y: PH / 2, z: 1.12 }, to: { x: PW / 2, y: PH / 2, z: 1 }, t0: 's06_035', t1: 's06_036$' },
    items: [
      { k: 'rays', x: PW / 2, y: 410, n: 70, r0: 330, r1: [700, 1100], w: 14, t0: 's06_035', dur: 1.6, seed: 13 },
      rel('오류를 저지를 수 있는 국가에게,\n되돌릴 수 없는 생명 박탈의 권한을 줘서는 안 된다', PW / 2, 370, 60, 's06_035', { dur: 1.6, pad: 40 }),
      cut('바로잡을 가능성을 남겨둔다', PW / 2, 150, 52, 's06_036'),
    ],
  });
  plate({
    at: 's06_037', push: .03,
    items: [
      rel('엄중하게 책임을 묻는 것', 470, 300, 50, 's06_038'), cut('≠', PW / 2, 310, 100, 's06_038+1.0'), rel('생명을 빼앗을 권한', 1322, 300, 50, 's06_038+1.4'),
      cut('처벌로 생명을 빼앗을 수 있느냐는 질문은 남는다', PW / 2, 560, 42, 's06_040'),
      rel('국가는, 어디까지의 위험을 감수할 수 있는가', PW / 2, 720, 46, 's06_042'),
    ],
  });
}
