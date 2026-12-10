// 05 반대론 — the same knife on the other tablet; then silence, and one word
import { chapTitle, cut, rel, seal, label, fig, ln, arrow, hole, sweep, gouge, solid, glow, crowd } from './common.js';
import { tablet, rowBox } from './ch04.js';
import * as WC from './engine/index.js';

const ANTI = ['사형은 범죄 예방 효과가 없다', '사형 폐지는 세계적인 추세다', '국가가 사람을 죽이는 건 살인과 같다', '누구에게나 교화될 가능성이 있다', '생명은 절대적으로 존엄하다'];
// the carving knife itself: a blade and a turned handle
function knife(x, y, s, a) {
  const ca = Math.cos(a), sa = Math.sin(a), P = (u, v) => [x + (u * ca - v * sa) * s, y + (u * sa + v * ca) * s];
  const blade = [P(0, -.05), P(.42, -.05), P(.52, 0), P(.42, .05), P(0, .05)];
  const handle = []; for (let i = 0; i <= 16; i++) { const u = i / 16; handle.push(P(-u * .62, -.07 - .03 * Math.sin(u * Math.PI))); } for (let i = 16; i >= 0; i--) { const u = i / 16; handle.push(P(-u * .62, .07 + .03 * Math.sin(u * Math.PI))); }
  return { blade, handle };
}

export default function ({ plate, ritual, chapter, PW, PH }) {
  chapter(5, '반대론', 's05_001');
  ritual({ at: 's05_001-5.0', title: chapTitle(5, '반대론', { extra: [label('같은 칼을 대보겠습니다', PW / 2, 640, 34, null, { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 })] }) });
  const K = knife(1180, 790, 520, -.06);
  plate({
    at: 's05_001', push: .03,
    items: [
      ...tablet(ANTI, ['s05_002', 's05_003', 's05_004', 's05_005', 's05_006'], { y: 130, dy: 128 }),
      solid([K.handle], 's05_007', { sp: 5, dir: -.06, halo: 6, dur: .5, light: WC.light(.3, -.9, .4) }),
      { k: 'hole', box: [1180, 760, 1460, 820], polys: [K.blade], t0: 's05_007+0.3', dur: .4, sp: 4, angle: -.06 },
    ],
  });
  // 1 · not proven ≠ proven absent
  plate({
    at: 's05_008', push: .03,
    items: [
      cut('2012', PW / 2, 200, 120, 's05_009'),
      rel('효과가 입증되지 않았다', 470, 430, 52, 's05_010+1.0'), cut('≠', PW / 2, 440, 110, 's05_011'), rel('효과가 없다고 입증되었다', 1322, 430, 52, 's05_011+0.8'),
      seal('과장', 470, 640, 's05_012+0.6', 110), seal('과장', 1322, 640, 's05_012+2.2', 110),
    ],
  });
  plate({
    at: 's05_013', push: .04,
    items: [
      rel('사형이 무기징역보다 범죄를 더 막는지는,\n아직 믿을 만하게 입증되지 않았다', PW / 2, 280, 52, 's05_013', { dur: 1.6 }),
      cut('더 강한 연구가 효과를 확인한다면, 그땐 찬성하시겠어요?', PW / 2, 600, 40, 's05_015'),
    ],
  });
  plate({
    at: 's05_017', push: .04,
    items: [
      rel('불확실한 효과', 440, 360, 56, 's05_018'), arrow([[700, 340], [880, 340]], 's05_018+0.8', { w: 10, head: 24, dur: .4 }),
      rel('되돌릴 수 없는 수단', 1180, 360, 56, 's05_018+1.2'),
      cut('그만큼 높은 입증 기준', PW / 2, 620, 76, 's05_018+2.4', { dur: 1 }),
    ],
  });
  // 2 · the world trend: a carved globe
  const G = { x: 600, y: 430, r: 300 };
  plate({
    at: 's05_019', push: .03,
    items: [
      { k: 'solid', polys: [WC.ellipse(G.x, G.y, G.r, G.r, 96)], t0: 's05_019', dur: 1, sp: 7, halo: 10, R: 120, light: WC.light(-.5, -.6, .6), dir: WC.dirRing(G.x, G.y, 1) },
      rel('많은 나라가 선택했다', 1300, 250, 46, 's05_021'), cut('≠', 1300, 360, 90, 's05_021+1.2'), rel('도덕적으로 옳다', 1300, 470, 46, 's05_021+1.6'),
      seal('보조\n근거', 1300, 680, 's05_024+0.5', 120),
    ],
  });
  // 3 · the state is not a murderer by definition
  plate({
    at: 's05_025', push: .03,
    items: [
      rel('징역형', 380, 230, 52, 's05_026'), cut('≠', 640, 236, 70, 's05_026+0.6'), rel('불법 감금', 900, 230, 52, 's05_026+0.9'),
      rel('세금', 380, 400, 52, 's05_027'), cut('≠', 640, 406, 70, 's05_027+0.5'), rel('절도', 900, 400, 52, 's05_027+0.8'),
      ...['법적 권한', '공적 목적', '적법한 절차'].map((s, i) => cut(s, 1440, 200 + i * 120, 50, `s05_028+${(1 + i * .8).toFixed(1)}`)),
      cut('생명을 빼앗는 강제력만은, 어떤 절차로도 정당화될 수 없는가', PW / 2, 680, 38, 's05_031'),
    ],
  });
  // 4 · rehabilitation: who carries the risk
  plate({
    at: 's05_032', push: .03,
    items: [
      rel('가능성이 있다', 470, 220, 54, 's05_033'), cut('≠', PW / 2, 228, 90, 's05_033+0.8'), rel('충분히 높다', 1322, 220, 54, 's05_033+1.1'),
      glow('s05_036', { cy: 640, r: 700, sp: 16, box: [0, 400, PW, PH] }),
      ...crowd(280, 760, 790, 6, 170, 's05_037'), ...crowd(1040, 1520, 790, 6, 170, 's05_037+1.4', { each: i => ({ seed: 140 + i }) }),
      rel('앞으로의 피해자', 520, 470, 40, 's05_037+0.4'), rel('교정시설 직원', 1280, 470, 40, 's05_037+1.8'),
    ],
  });
  // 5 · the dignity of life: one carved flame
  const flame = WC.spline([[896, 160], [940, 250], [960, 330], [930, 400], [896, 420], [862, 400], [832, 330], [852, 250]], 3, true);
  plate({
    at: 's05_039', push: .05,
    items: [
      { k: 'rays', x: 896, y: 330, n: 56, r0: 150, r1: [450, 760], w: 12, t0: 's05_040', dur: 1.4, seed: 21 },
      { k: 'hole', box: [830, 160, 962, 420], polys: [flame], t0: 's05_039+0.4', dur: .6, sp: 4, angle: Math.PI / 2 },
      solid([WC.rect(866, 430, 60, 260)], 's05_039', { sp: 4, dir: Math.PI / 2, halo: 6 }),
      cut('정당방위', 380, 640, 54, 's05_042'), cut('전쟁', 1412, 640, 54, 's05_042+0.8'),
    ],
  });
  plate({
    at: 's05_043', push: .03,
    items: [
      rel('눈앞의 위협을 멈추는 것', 470, 280, 46, 's05_044'), cut('≠', PW / 2, 290, 90, 's05_044+1.2'), rel('갇힌 사람을 처벌로서 죽이는 것', 1322, 280, 44, 's05_044+1.8'),
      cut('왜 처벌을 목적으로\n생명을 빼앗는 일만은 안 되는가', PW / 2, 560, 64, 's05_046', { dur: 1.4 }),
    ],
  });
  // the tablet, cut down too
  plate({
    at: 's05_047', push: .02,
    items: [
      ...tablet(ANTI, [null, null, null, null, null], { y: 130, dy: 128 }),
      ...[0, 1, 2, 3, 4].map(i => gouge(rowBox(i, { y: 130, dy: 128 }), `s05_047+${(i * .3).toFixed(1)}`, { w: 30, dur: .6, seed: 70 + i })),
      solid([WC.rect(1380, 250, 260, 360)], 's05_048', { sp: 6, dir: .4, halo: 8, dur: .6 }),
      ln([[1370, 240], [1650, 240], [1650, 620], [1370, 620], [1370, 240]], 's05_048+0.4', { w: 4, kind: 'k', dur: .6 }),
    ],
  });
  // silence. then one word.
  plate({
    at: 's05_049', push: .06,
    items: [
      cut('오판', PW / 2, 560, 380, 's05_049', { dur: .5, plate: 1, angle: -.6, sp: 10 }),
    ],
  });
}
