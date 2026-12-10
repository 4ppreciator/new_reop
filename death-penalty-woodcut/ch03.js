// 03 누가 멈춰 세웠나 — three houses, scattered responsibility, a loop that feeds itself, waves of anger
import { chapTitle, cut, rel, seal, label, fig, ln, arrow, hole, sweep, gouge, solid, glow, building, windows, scaleItems } from './common.js';
import * as WC from './engine/index.js';

export default function ({ plate, ritual, chapter, PW, PH }) {
  chapter(3, '누가 멈춰 세웠나', 's03_001');
  ritual({ at: 's03_001-5.0', title: chapTitle(3, '누가 멈춰 세웠나') });
  // a corridor carved in perspective, a shut door at the end
  plate({
    at: 's03_002', push: .1,
    items: [
      { k: 'rays', x: PW / 2, y: 400, n: 90, r0: 150, r1: [900, 1200], w: 10, seed: 8, t0: 's03_002', dur: 1.2 },
      { k: 'ink', box: [PW / 2 - 95, 250, PW / 2 + 95, 560] },
      ln([[PW / 2 - 105, 560], [PW / 2 - 105, 240], [PW / 2 + 105, 240], [PW / 2 + 105, 560]], 's03_002+0.8', { w: 4, kind: 'k', dur: .6 }),
      hole([PW / 2 + 52, 396, PW / 2 + 70, 414], 's03_003', { dur: .2, sp: 3 }),
      cut('누가 막고 있나', PW / 2, 700, 48, 's03_003'),
    ],
  });
  // the three institutions
  const B = [['assembly', 330, '국회', '법을 만든다'], ['court', PW / 2, '법원', '형을 선고한다'], ['ministry', 1462, '법무부', '집행을 명령한다']];
  const bItems = (t0s, extra = true) => B.flatMap(([k, x, n, d], i) => [
    solid(building(k, x, 560, 300), t0s[i], { sp: 5, dir: Math.PI / 2, light: WC.light(.6, -.5, .4), halo: 7, dur: .8 }),
    ...(k === 'ministry' ? windows(x, 560, 300, t0s[i] + '+0.6') : []),
    rel(n, x, 668, 50, t0s[i], { dur: .6 }),
    ...(extra ? [label(d, x, 765, 32, t0s[i] + '+0.5', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 })] : []),
  ]);
  plate({
    at: 's03_006', cam: { from: { x: PW / 2, y: PH / 2, z: 1 }, to: { x: 1340, y: 400, z: 1.3 }, t0: 's03_009', t1: 's03_009$' },
    items: [glow('s03_006', { r: 900, cy: 380 }), ...bItems(['s03_007', 's03_007+1.4', 's03_008']),
      rel('형사소송법 465조 · 466조', 1400, 190, 40, 's03_009', { dur: 1.2 })],
  });
  // the constitution
  plate({
    at: 's03_010', push: .03,
    items: [
      cut('헌법 110조 4항', 520, 330, 96, 's03_011', { dur: 1.2 }),
      label('사형 선고에 대한 언급', 520, 430, 36, 's03_011$', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
      cut('2010', 1290, 340, 150, 's03_012', { dur: 1 }),
      label('헌법재판소 · 형법의 사형 조항 합헌', 1290, 430, 36, 's03_012+1.2', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
      seal('명령\n아님', 520, 600, 's03_014+0.8', 130),
      seal('그 시점\n판단', 1290, 600, 's03_015+0.8', 130),
    ],
  });
  // responsibility, scattered: knife lines from each house to the sheet, then broken
  const tgt = [PW / 2, 150];
  plate({
    at: 's03_016', push: .03,
    items: [
      glow('s03_016', { r: 900, cy: 380 }), ...bItems(['s03_016', 's03_016', 's03_016'], false).map(it => ({ ...it, t0: it.t0 ?? 's03_016', dur: .4 })),
      { k: 'sheet', x: PW / 2 - 70, y: 40, w: 140, h: 180, rows: 5, t0: 's03_017', dur: .5, signLabel: '' },
      ...B.map(([k, x], i) => ln([[x, 290], [lerp(x, tgt[0], .5), 230 + i * 4], [tgt[0] + (i - 1) * 40, 230]], 's03_017+0.4', { w: 5, kind: 'v', dur: .6, seed: 410 + i })),
      ...B.map(([k, x], i) => gouge([lerp(x, tgt[0], .35) - 40, 215, lerp(x, tgt[0], .35) + 40, 300], 's03_018+0.8', { w: 30, passes: 3, dur: .5, seed: 420 + i })),
      arrow([[480, 760], [740, 790], [1000, 760]], 's03_019', { w: 6, dur: .6, spline: 1 }),
      arrow([[1310, 760], [1050, 795], [800, 765]], 's03_019+0.7', { w: 6, dur: .6, spline: 1 }),
    ],
  });
  // the loop that keeps itself going
  const cx = PW / 2, cy = 430, r = 250;
  const arc = (a0, a1) => { const P = []; for (let i = 0; i <= 24; i++) { const a = a0 + (a1 - a0) * i / 24; P.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * .82]); } return P; };
  plate({
    at: 's03_020', push: .04,
    items: [
      glow('s03_020', { cx, cy, r: 560, sp: 18 }),
      arrow(arc(-2.5, -.75), 's03_021', { w: 9, head: 24, dur: .8 }),
      arrow(arc(-.35, 1.45), 's03_021$', { w: 9, head: 24, dur: .8 }),
      arrow(arc(1.85, 3.55), 's03_022', { w: 9, head: 24, dur: .8 }),
      rel('멈춘 기간이 길어진다', cx, cy - r * .82 - 10, 40, 's03_021', { dur: .8 }),
      rel('재개 부담이 커진다', cx + r + 80, cy + 150, 40, 's03_021+2.0', { dur: .8 }),
      rel('재개할 이유가 줄어든다', cx - r - 80, cy + 150, 40, 's03_022+1.2', { dur: .8 }),
      rel('스스로를\n강화하는 고리', cx, cy - 20, 48, 's03_023', { dur: .9 }),
      seal('가설', 1560, 150, 's03_024+0.3', 110),
    ],
  });
  // it shakes: waves of anger
  const wave = []; for (let x = 0; x <= PW; x += 12) wave.push([x, 520 - 160 * Math.exp(-(((x - 700) / 160) ** 2)) - 110 * Math.exp(-(((x - 1350) / 150) ** 2)) + 10 * Math.sin(x * .02)]);
  plate({
    at: 's03_025', cam: { from: { x: PW / 2, y: PH / 2, z: 1 }, to: { x: PW / 2, y: PH / 2, z: 1.04 } },
    items: [
      { k: 'hole', box: [0, 0, PW, PH], polys: [[...wave, [PW, PH], [0, PH]]], t0: 's03_026', dur: 1.6, angle: -.1, sp: 10, clean: false, tone: (x, y) => .75 + .25 * Math.min(1, (y - 300) / 500), key: (x) => x / PW },
      ...['범죄', '관심', '처벌 요구', '정치권 반응'].map((s, i) => label(s, 330 + i * 360, 720, 44, `s03_027+${(i * .8).toFixed(1)}`, { font: '"Song Myung"' })),
      ...[0, 1, 2].map(i => arrow([[420 + i * 360, 708], [560 + i * 360, 708]], `s03_027+${(i * .8 + .4).toFixed(1)}`, { w: 4, head: 12, dur: .3 })),
      rel('“사형제가 있으면 뭐 하나,\n집행을 해야지.”', 896, 200, 60, 's03_030', { dur: 1.3 }),
    ],
  });
  // the question to carry: justice and safety, or reasons for a verdict already reached?
  plate({
    at: 's03_032', push: .04,
    items: [
      glow('s03_032', { cy: 460, r: 700 }),
      ...scaleItems(PW / 2, 280, 620, -.12, 's03_032+0.3'),
      rel('정의와 안전', PW / 2 - 300, 620, 46, 's03_033', { dur: .8 }),
      rel('결론에 맞춘 근거', PW / 2 + 300, 580, 46, 's03_034', { dur: .8 }),
    ],
  });
}
const lerp = (a, b, u) => a + (b - a) * u;
