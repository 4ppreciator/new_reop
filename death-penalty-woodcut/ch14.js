// 14 다시, 그 서류 — the order sheet again; the hidden question printed true; the block washed clean but one line
import { chapTitle, cut, rel, seal, label, fig, ln, arrow, hole, sweep, gouge, solid, glow } from './common.js';
import { SHEET, DESK } from './ch01.js';
import * as WC from './engine/index.js';

export default function ({ plate, ritual, ending, chapter, PW, PH }) {
  chapter(14, '다시, 그 서류', 's14_001');
  ritual({ at: 's14_001-5.0', title: chapTitle(14, '다시, 그 서류') });
  const S2 = { ...SHEET, x: 150, y: 38 };
  plate({
    at: 's14_002', cam: { from: { x: 450, y: 600, z: 1.6 }, to: { x: PW / 2, y: PH / 2, z: 1 }, t0: 's14_004', t1: 's14_005' },
    items: [
      DESK, { ...S2, plate: 1, signGlow: 1, plateAt: 's14_002+0.4' },
      ...['사형이 확정된 사람', '끝난 재판', '법이 허락하는 형벌'].map((s, i) => rel(s, 1240, 220 + i * 130, 40, `s14_003+${(i * 1.1).toFixed(1)}`, { pad: 18, seed: 820 + i, until: 's14_006-0.1' })),
      ...['그 판결이 틀렸을 가능성은, 0이 아니다', '서명한 뒤에는, 되돌릴 수 없다', '서명하지 않는 것도, 공짜가 아니다', '펜을 쥔 사람이, 늘 믿을 만한 사람은 아니다'].map((s, i) => rel(s, 1240, 160 + i * 150, 34, `s14_00${6 + i}`, { pad: 16, seed: 800 + i, ...(i === 1 ? { plate: .9 } : {}) })),
    ],
  });
  plate({
    at: 's14_010', push: .03,
    items: [
      glow('s14_010', { cx: 520, cy: 540, r: 480, sp: 16 }), glow('s14_010', { cx: 1272, cy: 540, r: 480, sp: 16, seed: 59 }),
      fig(520, 780, 300, 's14_010'), fig(1272, 780, 300, 's14_010+0.6', { flip: -1, seed: 39 }),
      rel('정의로운 사회', 520, 170, 48, 's14_010+1.0'), rel('정의로운 사회', 1272, 170, 48, 's14_010+1.4'),
      rel('무고한 사람이 피해를 입는다면,\n그때도 정의로웠다고 말할 수 있을까요?', PW / 2, 440, 42, 's14_011', { pad: 22 }),
    ],
  });
  // the band from the first chapter, still uncut
  plate({
    at: 's14_013', push: .04,
    items: [
      sweep(-1e9, { tone: (x, y) => .3 + .55 * Math.max(0, 1 - Math.abs(y - 420) / 420), sp: 12, angle: 0 }),
      { k: 'ink', box: [250, 350, 1542, 490] },
      ln([[236, 336], [1556, 336], [1556, 504], [236, 504], [236, 336]], null, { w: 4, kind: 'k' }),
    ],
  });
  // the question was carved backwards all along: print it
  const Q1 = '완벽하지 않은 인간들이 운영하는 국가에,\n우리는 어디까지 권력을 허용할 것인가';
  ritual({
    at: 's14_014', push: .02,
    title: [rel(Q1, PW / 2, 300, 62, null, { pad: 40 })],
    items: [
      rel(Q1, PW / 2, 300, 62, null, { pad: 40 }),
      rel('그 결정이 틀렸을 때,', PW / 2 - 280, 620, 54, 's14_016', { pad: 26 }),
      cut('그 대가는 누가 치러야 하는가', PW / 2 + 300, 630, 58, 's14_016+1.2', { plate: 1 }),
    ],
  });
  // once more: the sheet, the signature line
  plate({
    at: 's14_017', cam: { from: { x: PW / 2, y: PH / 2, z: 1 }, to: { x: 986, y: 650, z: 2.2 }, t0: 's14_017', t1: 's14_018$+1.0' },
    items: [DESK, { ...SHEET, plate: 1, signGlow: 1, plateAt: -1e9 }, { k: 'pen', x: 1108, y: 470, len: 520, r: 22, angle: 2.5, t0: 's14_017+0.4', dur: 1.0 }],
  });
  // the block, washed. one line keeps its ink.
  const sy = SHEET.y + SHEET.h * .83, sx0 = SHEET.x + SHEET.w * .42, sx1 = SHEET.x + SHEET.w * .88;
  ending({ at: 's14_018$+1.2', title: [DESK, { ...SHEET }], line: [sx0, sx1, sy] });
}
