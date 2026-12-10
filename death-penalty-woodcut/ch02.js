// 02 찬성하는데 반대할 수 있다 — four steps, the last one never carved
import { chapTitle, cut, rel, seal, label, fig, ln, arrow, hole, sweep, gouge, solid, glow } from './common.js';
import * as WC from './engine/index.js';

export default function ({ plate, chapter, PW, PH }) {
  chapter(2, '찬성하는데 반대할 수 있다', 's02_001');
  plate({ at: 's02_001-3.4', items: chapTitle(2, '찬성하는데 반대할 수 있다', { t0: 's02_001-3.3', size: 104 }), push: .03 });
  // "사형에 찬성하세요?" — one question that holds four
  plate({
    at: 's02_003', push: .04,
    items: [
      rel('사형에 찬성하세요?', PW / 2, 300, 92, 's02_003', { dur: 1.2 }),
      ...[0, 1, 2, 3].map(i => arrow([[PW / 2 + (i - 1.5) * 60, 400], [330 + i * 380, 560]], `s02_003+${(1.2 + i * .35).toFixed(2)}`, { w: 5, head: 16, dur: .4 })),
      ...[0, 1, 2, 3].map(i => cut('?', 330 + i * 380, 680, 90, `s02_003+${(1.5 + i * .35).toFixed(2)}`, { dur: .3 })),
    ],
  });
  // the staircase: 존치 → 선고 → 확정 → 집행. The fourth step stays uncut.
  const step = i => [200 + i * 360, 690 - i * 125, 200 + i * 360 + 350, 800];
  const names = ['존치', '선고', '확정', '집행'];
  const items = [glow('s02_004', { cx: 700, cy: 500, r: 900 })];
  for (let i = 0; i < 3; i++) {
    const [x0, y0, x1, y1] = step(i);
    items.push(hole([x0, y0, x1, y1], `s02_00${4 + i}`, { dur: .6, angle: 0, sp: 7 }), label(names[i], (x0 + x1) / 2, y0 + 78, 62, `s02_00${4 + i}+0.4`, { font: '"Song Myung"' }));
  }
  { const [x0, y0, x1, y1] = step(3); items.push({ k: 'ink', box: [x0 - 6, y0 - 6, x1 + 6, y1 + 6] }, ln([[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]], 's02_007', { w: 3, kind: 'k', dur: 1 }), cut('집행', (x0 + x1) / 2, y0 + 80, 62, 's02_007+0.6')); }
  items.push(
    fig(375, 690, 120, 's02_004+0.6', { pose: 'walk', until: 's02_005' }), fig(735, 565, 120, 's02_005+0.4', { pose: 'walk', until: 's02_006' }), fig(1095, 440, 120, 's02_006+0.4', { pose: 'walk', until: 's02_008' }),
    fig(1235, 440, 120, 's02_008', { pose: 'stand' }),
    seal('미집행', 1460, 250, 's02_009+0.5', 130),
  );
  plate({ at: 's02_004', cam: { from: { x: PW / 2, y: PH / 2 + 20, z: 1 }, to: { x: 1150, y: 360, z: 1.35 }, t0: 's02_007', t1: 's02_009' }, items });
  // 사실상 미집행 ≠ 법률상 폐지
  plate({
    at: 's02_010', push: .03,
    items: [
      rel('사실상 미집행', 470, 420, 76, 's02_010', { dur: .8 }),
      cut('≠', PW / 2, 430, 120, 's02_010+0.6'),
      rel('법률상 폐지', 1322, 420, 76, 's02_010+0.9', { dur: .8 }),
      label('법에는 남아 있다 · 집행만 멈췄다', 470, 590, 34, 's02_010+1.6', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
      label('입법으로 제도를 없앤다', 1322, 590, 34, 's02_010+1.9', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
    ],
  });
  // two people who seem to contradict themselves
  plate({
    at: 's02_011', push: .03,
    items: [
      glow('s02_011', { cx: 520, cy: 520, r: 520 }), glow('s02_011+0.4', { cx: 1270, cy: 520, r: 520, seed: 52 }),
      fig(520, 760, 300, 's02_011+0.3', { flip: 1 }), fig(1270, 760, 300, 's02_011+0.6', { flip: -1, seed: 32 }),
      rel('존치 찬성 · 집행 반대', 520, 170, 50, 's02_012', { dur: .9 }),
      rel('집행 반대 · 폐지는 아직', 1270, 170, 50, 's02_013', { dur: 1 }),
    ],
  });
  plate({
    at: 's02_014', push: .04,
    items: [
      rel('존치에 찬성', 470, 360, 84, 's02_014', { dur: .8 }),
      cut('≠', PW / 2, 370, 130, 's02_014+0.8'),
      rel('집행에 찬성', 1322, 360, 84, 's02_014+1.0', { dur: .8 }),
      ln([[300, 560], [1492, 564]], 's02_015', { w: 6, kind: 'u', dur: 1 }),
      cut('기억해 두세요', PW / 2, 660, 48, 's02_015+0.6'),
    ],
  });
}
