// 01 서류 한 장 (cold open) + film title
import { chapTitle } from './common.js';
import * as WC from './engine/index.js';

export const SHEET = { k: 'sheet', x: 596, y: 38, w: 600, h: 760, title: '집행 명령서', rows: 9 };
// the desk under the sheet: a pool of carved light from above
export const DESK = { k: 'sweep', box: [0, 0, 1792, 836], sp: 14, angle: .02, lo: .3, tone: (x, y) => .22 + .62 * Math.max(0, 1 - Math.hypot((x - 896) / 1.5, y - 380) / 760) };

export default function ({ plate, ritual, chapter, PW, PH }) {
  chapter(1, '서류 한 장', 's01_001');
  // the order sheet arrives whole: inked block → paper → peel
  ritual({
    at: 0, title: [DESK, { ...SHEET }],
    items: [DESK, { ...SHEET, plate: 1, plateAt: 's01_002', signGlow: 1 }],
    cam: { from: { x: PW / 2, y: PH / 2, z: 1 }, to: { x: 986, y: 630, z: 1.85 }, t0: 's01_002-0.2', t1: 's01_003$' },
  });
  // the one who was sentenced: a high window, light carved down onto the floor
  const win = [790, 70, 200, 210];
  plate({
    at: 's01_004', cam: { from: { x: PW / 2, y: PH / 2 - 20, z: 1.08 }, to: { x: PW / 2 + 40, y: PH / 2 + 10, z: 1.18 } },
    items: [
      { k: 'rays', x: 890, y: 175, n: 34, r0: 90, r1: [560, 820], w: 18, a0: Math.PI * .28, a1: Math.PI * .72, t0: 's01_004', dur: 1.4, seed: 4 },
      { k: 'hole', box: [win[0], win[1], win[0] + win[2], win[1] + win[3]], t0: 's01_004', dur: .5, angle: -.4 },
      { k: 'ink', polys: [0, 1, 2, 3].map(i => WC.rect(win[0] + 34 + i * 42, win[1] - 4, 11, win[3] + 8)) },
      { k: 'hole', box: [600, 700, 1240, 790], polys: [[[700, 705], [1130, 705], [1260, 795], [560, 795]]], t0: 's01_004+0.6', dur: .8, angle: .05, sp: 9 },
      { k: 'solid', polys: [WC.rect(760, 690, 420, 26)], t0: 's01_004+0.3', dur: .6, sp: 5, halo: 5, dir: 0 },
      { k: 'figure', x: 930, y: 716, s: 250, pose: 'sit', t0: 's01_004+0.5', dur: .9 },
      { k: 'carve', s: '재판은 끝났다', x: 1440, y: 430, size: 52, t0: 's01_005' },
      { k: 'carve', s: '법도 허락한다', x: 1440, y: 510, size: 52, t0: 's01_005+1.2' },
    ],
  });
  // the pen is already in your hand
  plate({
    at: 's01_006', cam: { from: { x: 960, y: 600, z: 1.55 }, to: { x: 975, y: 625, z: 1.75 } },
    items: [DESK, { ...SHEET, plate: 1, signGlow: 1, plateAt: -1e9 }, { k: 'pen', x: 1108, y: 470, len: 520, r: 22, angle: 2.5, t0: 's01_006', dur: 1.1 }],
  });
  plate({
    at: 's01_007', push: .05,
    items: [
      { k: 'carve', s: '서명하시겠습니까?', x: PW / 2, y: 470, size: 150, t0: 's01_007', dur: 1.3, angle: -.45 },
      { k: 'line', pts: [[PW / 2 - 330, 560], [PW / 2 + 330, 562]], w: 8, kind: 'u', t0: 's01_008', dur: .6, plate: 1 },
    ],
  });
  // the law book: the penalty is written in it
  const bk = [[620, 120], [1000, 140], [1000, 740], [620, 740]], spine = [[560, 150], [620, 120], [620, 740], [560, 760]];
  plate({
    at: 's01_011', cam: { from: { x: 1000, y: PH / 2, z: 1 }, to: { x: 1040, y: PH / 2, z: 1.06 } },
    items: [
      { k: 'sweep', box: [0, 0, PW, PH], t0: 's01_011', dur: 1.6, tone: (x, y) => .18 + .5 * Math.max(0, 1 - Math.hypot(x - 820, y - 420) / 900), sp: 16 },
      { k: 'solid', polys: [spine], t0: 's01_012', dur: .5, sp: 4, dir: Math.PI / 2, light: WC.light(-.8, -.2, .3) },
      { k: 'solid', polys: [bk], t0: 's01_012', dur: .9, sp: 6, dir: Math.PI / 2, light: WC.light(.7, -.5, .35), halo: 8 },
      { k: 'carve', s: '형\n법', x: 810, y: 350, size: 120, t0: 's01_012+0.4', dur: 1.0, lh: 1.15 },
      { k: 'carve', s: '사형', x: 810, y: 640, size: 64, t0: 's01_012$', plate: 0 },
      ...[0, 1, 2].map(i => ({ k: 'sheet', x: 1130 + i * 46, y: 210 + i * 40, w: 300, h: 400, title: '판결', rows: 6, t0: `s01_013+${(i * .5).toFixed(1)}`, dur: .7, signLabel: '' })),
      { k: 'seal', s: '확정', x: 1440, y: 560, size: 120, t0: 's01_013$-0.3' },
    ],
  });
  // 1997 — and one cut for every year since
  plate({
    at: 's01_014', cam: { from: { x: PW / 2, y: PH / 2, z: 1 }, to: { x: PW / 2, y: PH / 2 + 30, z: 1.05 } },
    items: [
      { k: 'carve', s: '1997', x: PW / 2, y: 380, size: 300, t0: 's01_014+0.6', dur: 1.5, angle: -.5 },
      { k: 'carve', s: '마지막 집행', x: PW / 2, y: 140, size: 44, t0: 's01_014$-0.6' },
      { k: 'tally', x: 482, y: 520, n: 29, h: 150, t0: 's01_015', dur: 6.2 },
    ],
  });
  plate({
    at: 's01_017', push: .04,
    items: [
      { k: 'carve', s: '있는데, 쓰지 않는 형벌', x: PW / 2, y: 330, size: 96, mode: 'relief', t0: 's01_017', dur: 1.3 },
      { k: 'carve', s: '선고는 되는데, 집행은 되지 않는 판결', x: PW / 2, y: 600, size: 60, t0: 's01_018', dur: 1.4 },
    ],
  });
  plate({
    at: 's01_019', push: .03,
    items: [
      { k: 'carve', s: '찬성', x: 560, y: 300, size: 130, t0: 's01_019+0.3' },
      { k: 'carve', s: '반대', x: 1232, y: 300, size: 130, t0: 's01_019+0.9' },
      { k: 'carve', s: '이냐', x: 896, y: 300, size: 54 },
      { k: 'gouge', box: [380, 170, 1420, 330], t0: 's01_020-0.3', dur: .8, w: 40, passes: 4 },
      { k: 'carve', s: '국가는 이미 확정된 사형을,\n실제로 집행해야 할까요?', x: PW / 2, y: 520, size: 72, mode: 'relief', t0: 's01_020', dur: 1.6 },
    ],
  });
  // the question that is not visible yet: a band the knife will not enter
  plate({
    at: 's01_021', push: .05,
    items: [
      { k: 'sweep', box: [0, 0, PW, PH], t0: 's01_021', dur: 1.8, tone: (x, y) => .3 + .55 * Math.max(0, 1 - Math.abs(y - 420) / 420), sp: 12, angle: 0 },
      { k: 'ink', box: [250, 350, 1542, 490], t0: 's01_021' },
      { k: 'line', pts: [[236, 336], [1556, 336], [1556, 504], [236, 504], [236, 336]], w: 4, kind: 'k', t0: 's01_022', dur: 1.2 },
      { k: 'carve', s: '?', x: 1640, y: 452, size: 120, t0: 's01_023', dur: .5 },
    ],
  });
  // film title
  chapter(0, '서명하시겠습니까', 's02_001-9.6');
  ritual({
    at: 's02_001-9.6', push: .025,
    title: [
      { k: 'carve', s: '서명하시겠습니까', x: PW / 2, y: 430, size: 168, angle: -.5 },
      { k: 'line', pts: [[PW / 2 - 420, 500], [PW / 2 + 420, 503]], w: 6, kind: 'u', plate: 1 },
      { k: 'carve', s: '사형 집행을 둘러싼 열네 장의 판화', x: PW / 2, y: 590, size: 40 },
    ],
  });
}
