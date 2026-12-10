// 11 네 가지 길 — a crossroads carved under a wide sky; each road walked to its end; one ends at a cliff
import { chapTitle, cut, rel, seal, label, fig, ln, arrow, hole, sweep, gouge, solid, glow } from './common.js';
import * as WC from './engine/index.js';

const HZ = 330, FORK = [896, 836];
const ENDS = [270, 700, 1092, 1522];
const NAMES = ['현상 유지', '집행 유예', '폐지', '집행 재개'];
function road(i, w0 = 170, w1 = 14) {
  const ex = ENDS[i], [fx, fy] = FORK;
  return [[fx - w0 / 2, fy + 10], [ex - w1 / 2, HZ], [ex + w1 / 2, HZ], [fx + w0 / 2, fy + 10]];
}
// the landscape as a list of items; t0 = when it is carved
export function crossroads(t0, o = {}) {
  const items = [
    sweep(t0, { box: [0, 0, 1792, HZ], sp: 12, kind: 'u', angle: 0, tone: (x, y) => .22 + .78 * (y / HZ) ** 1.6, dur: 1.4, seed: 71 }),
    ln([[0, HZ], [1792, HZ]], t0, { w: 3, kind: 'k', dur: 1 }),
    sweep(t0, { box: [0, HZ + 4, 1792, 846], sp: 22, kind: 'v', dir: WC.dirRadial(896, HZ - 260), tone: (x, y) => .12 + .3 * ((y - HZ) / (846 - HZ)), lo: .1, dur: 1.2, seed: 73, key: (x, y) => 1 - (y - HZ) / (846 - HZ) }),
    ...[0, 1, 2, 3].map(i => ({ k: 'hole', box: [0, HZ, 1792, 846], polys: [road(i)], t0: AT(t0, .6 + i * .25), dur: .9, sp: 6, angle: Math.atan2(HZ - FORK[1], ENDS[i] - FORK[0]), key: (x, y) => 1 - (y - HZ) / (FORK[1] - HZ), clean: false, tone: (x, y) => .55 + .45 * (y - HZ) / (FORK[1] - HZ), seed: 90 + i })),
    ...NAMES.map((s, i) => rel(s, ENDS[i], HZ - 50, 34, AT(t0, 1.4 + i * .3), { pad: 14, seed: 120 + i })),
  ];
  if (o.figure !== false) items.push(fig(FORK[0], 800, 120, AT(t0, 1.0)));
  return items;
}
// look down one road (camera keyframe)
const AT = (t0, d) => typeof t0 === 'number' ? t0 + d : `${t0}+${d.toFixed(2)}`;
const look = i => ({ x: (ENDS[i] + FORK[0]) / 2 * .4 + ENDS[i] * .6, y: HZ + 60, z: 2.1 });

export default function ({ plate, ritual, chapter, PW, PH }) {
  chapter(11, '네 가지 길', 's11_001');
  ritual({ at: 's11_001-5.0', title: chapTitle(11, '네 가지 길') });
  // shared goals: two circles overlap
  plate({
    at: 's11_002', push: .03,
    items: [
      ln(WC.ellipse(720, 430, 330, 300, 80), 's11_004', { w: 6, kind: 'v', closed: true, dur: .9 }),
      ln(WC.ellipse(1072, 430, 330, 300, 80), 's11_004+0.6', { w: 6, kind: 'v', closed: true, dur: .9, seed: 62 }),
      cut('찬성', 520, 430, 60, 's11_004'), cut('반대', 1272, 430, 60, 's11_004+0.6'),
      ...['범죄 예방', '피해 회복', '억울한 판결 ↓'].map((s, i) => rel(s, PW / 2, 300 + i * 120, 34, `s11_005+${(i * 1.1).toFixed(1)}`, { pad: 14 })),
      cut('사형에 대한 입장과 상관없이', PW / 2, 790, 36, 's11_006'),
    ],
  });
  plate({
    at: 's11_007', push: .02,
    items: [
      ...['범죄 예방', '교정시설 안전과 인력', '피해자 · 유족 지원', '정보 접근', '증거 보존', '방어권 보장', '재심 문턱 낮추기', '형벌 기준의 투명성', '정기 점검'].map((s, i) => rel(s, 330 + (i % 3) * 566, 180 + Math.floor(i / 3) * 170, 40, `s11_00${i < 4 ? 7 : 8}+${((i < 4 ? i : i - 4) * 1.2).toFixed(1)}`, { pad: 18, seed: 30 + i })),
      cut('유지하든 폐지하든 개선할 수 있다', PW / 2, 760, 44, 's11_009'),
    ],
  });
  // look harder, find more: light carved over hidden flecks
  plate({
    at: 's11_010', push: .04,
    items: [
      { k: 'rays', x: 200, y: 120, n: 40, r0: 40, r1: [1200, 1700], w: 12, a0: .15, a1: 1.1, t0: 's11_011', dur: 1.4, seed: 81 },
      { k: 'flecks', box: [600, 300, 1700, 800], n: 60, r: 7, t0: 's11_011+1.0', dur: 2.2, seed: 82 },
      rel('재심이 늘었다', 520, 640, 50, 's11_012'), cut('≠', 820, 650, 80, 's11_012+0.8'), rel('오류가 늘었다', 1120, 640, 50, 's11_012+1.1'),
      cut('제도가 들여다보기 시작했다는 신호', 1250, 780, 36, 's11_012+3.0'),
    ],
  });
  plate({
    at: 's11_013', push: .04,
    items: [
      rel('국가가 형벌로 생명을 빼앗을 수 있는가', PW / 2, 220, 56, 's11_014'),
      rel('사형이 비례적인 책임에 꼭 필요한가', PW / 2, 400, 56, 's11_015'),
      cut('어떤 대안도 양쪽을 다 만족시킬 수 없다', PW / 2, 640, 44, 's11_016'),
    ],
  });
  // THE CROSSROADS
  plate({ at: 's11_018', cam: { from: { x: PW / 2, y: 700, z: 1.5 }, to: { x: PW / 2, y: PH / 2, z: 1 }, t0: 's11_018', t1: 's11_018$+0.5' }, items: crossroads('s11_018') });
  // road 1: status quo
  const roadPlate = (i, at, items, cam) => plate({ at, cam: cam || { from: { x: PW / 2, y: PH / 2, z: 1 }, to: look(i), t0: at, t1: at + '+1.6' }, items: [...crossroads(-1e9, { figure: false }), ...items] });
  roadPlate(0, 's11_019', [cut('첫 번째 길', ENDS[0], 140, 44, 's11_019+0.4')]);
  plate({
    at: 's11_020', push: .03,
    items: [
      rel('되돌릴 수 없는 결정을 미룬다', PW / 2, 160, 50, 's11_020'),
      ...['법과 현실 사이의 틈', '확정자들의 불확실한 처지', '흩어진 책임'].map((s, i) => cut(s, 330 + i * 566, 360, 40, `s11_021+${(i * 1.4).toFixed(1)}`)),
      rel('현상 유지는 중립이 아니다', PW / 2, 560, 64, 's11_022', { dur: 1.1 }),
      label('지금의 문제와 비용을 계속 감수하겠다는 정책적 선택', PW / 2, 680, 32, 's11_023', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
    ],
  });
  plate({
    at: 's11_024', push: .04,
    items: [
      rel('합리적인 판단 유예', 470, 250, 54, 's11_025'), cut('인가', PW / 2, 260, 50, 's11_025+0.8'), rel('결정 회피', 1322, 250, 54, 's11_025+1.2'),
      cut('정보가 부족해서?', 470, 560, 52, 's11_026'), cut('책임을 지고 싶지 않아서?', 1322, 560, 52, 's11_027'),
    ],
  });
  // road 2: name the pause
  roadPlate(1, 's11_028', [cut('두 번째 길', ENDS[1], 140, 44, 's11_028+0.4')]);
  plate({
    at: 's11_029', push: .03,
    items: [
      ln([[300, 200], [260, 200], [260, 460], [300, 460]], 's11_029', { w: 8, kind: 'u', dur: .5 }), ln([[1492, 200], [1532, 200], [1532, 460], [1492, 460]], 's11_029+0.3', { w: 8, kind: 'u', dur: .5 }),
      cut('법으로 정한 집행 유예', PW / 2, 360, 84, 's11_029+0.5', { dur: 1.1 }),
      ...['법 개정', '독립 기구', '정기 검토', '결과 공개'].map((s, i) => rel(s, 320 + i * 384, 600, 40, `s11_0${i ? 31 : 30}+${(i ? (i - 1) * .9 : .4).toFixed(1)}`, { pad: 16 })),
      cut('집행은 미루고, 바로잡을 장치는 강화한다', PW / 2, 760, 36, 's11_032'),
    ],
  });
  plate({
    at: 's11_033', push: .03,
    items: [
      ...['집행이 곧 정의라는 사람에겐 답이 아니다', '형식적인 검토로 전락할 수 있다', '정권이 바뀌면 뒤집힐 수 있다'].map((s, i) => cut(s, PW / 2, 160 + i * 110, 40, `s11_03${i ? 4 : 3}+${(i === 2 ? 2.4 : .3).toFixed(1)}`)),
      rel('영원히 집행하지 않을 형벌을,\n왜 계속 선고하는 걸까요?', PW / 2, 560, 60, 's11_036', { dur: 1.3 }),
    ],
  });
  plate({
    at: 's11_037', push: .03,
    items: [
      rel('집행하지 않는 사형제', 470, 330, 54, 's11_038'), cut('?', PW / 2, 340, 110, 's11_038+1.2'), rel('폐지 + 엄중한 형벌', 1322, 330, 54, 's11_038+1.6'),
      cut('실제로 무엇이 다를까요', PW / 2, 600, 50, 's11_038+3.0'),
    ],
  });
  // road 3: abolition
  roadPlate(2, 's11_039', [cut('세 번째 길', ENDS[2], 140, 44, 's11_039+0.4')]);
  plate({
    at: 's11_040', push: .03,
    items: [
      rel('장기형 · 무기형으로 대체', PW / 2, 160, 54, 's11_040'),
      rel('독립적인 재검토', 520, 360, 48, 's11_041'), cut('≠', PW / 2, 370, 90, 's11_041+1.2'), rel('자동 석방', 1272, 360, 48, 's11_041+1.6'),
      cut('2013 · 빈터 판결', PW / 2, 560, 54, 's11_042'),
      label('종신형에도 실질적인 재검토의 기회가 필요하다', PW / 2, 650, 32, 's11_042+1.5', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
    ],
  });
  plate({
    at: 's11_044', push: .03,
    items: [
      ...['사형만이 비례적이라는 사람은 만족하지 않는다', '장기 수용의 비용과 시설 안의 위험', '형벌의 순확대', '형식적 재검토 · 석방 압력'].map((s, i) => cut(s, PW / 2, 140 + i * 110, 40, `s11_04${4 + i}`)),
      ...['적용 대상', '비례성', '피해자 의견', '이유 공개'].map((s, i) => rel(s, 320 + i * 384, 640, 38, `s11_048+${(i * .9).toFixed(1)}`, { pad: 16 })),
      cut('그다음엔 재도입 논쟁', PW / 2, 790, 38, 's11_050'),
    ],
  });
  // road 4: resuming executions — and the road that ends in a cliff
  roadPlate(3, 's11_051', [cut('네 번째 길', ENDS[3], 140, 44, 's11_051+0.4')]);
  plate({
    at: 's11_052', push: .03,
    items: [
      cut('조용한 재개가 아니라, 먼저 따져야 할 것', PW / 2, 120, 40, 's11_052'),
      ...['법적 권한', '헌법적 쟁점', '방어권', '독립적 구제 절차', '누가 무엇을 책임지는가'].map((s, i) => rel(s, 300 + (i % 3) * 596, 300 + Math.floor(i / 3) * 150, 40, `s11_052+${(1.4 + i * .9).toFixed(1)}`, { pad: 16 })),
      cut('확정된 형벌이 마침내 이행된다는 의미', PW / 2, 700, 40, 's11_053'),
    ],
  });
  plate({
    at: 's11_054', push: .03,
    items: [
      rel('“일단 몇 건만 시범적으로 집행해 보고,\n결과가 좋으면 늘리고 나쁘면 멈추자.”', PW / 2, 280, 54, 's11_055', { dur: 1.5 }),
      cut('합리적으로 들립니다', PW / 2, 580, 46, 's11_056'),
      seal('치명적\n결함', 1560, 650, 's11_057+0.6', 130),
    ],
  });
  // the cliff: a carved road that ends; below it, uncut black
  const cliff = [[0, 470], [980, 470], [1010, 500], [1000, 560], [1030, PH + 10], [0, PH + 10]];
  plate({
    at: 's11_058', cam: { from: { x: 700, y: 520, z: 1.05 }, to: { x: 1020, y: 500, z: 1.4 }, t0: 's11_058', t1: 's11_059$' },
    items: [
      sweep('s11_058', { box: [0, 0, PW, 470], sp: 12, kind: 'u', angle: 0, tone: (x, y) => .25 + .7 * (y / 470) ** 1.4, dur: 1.2 }),
      { k: 'hole', box: [0, 470, 1040, PH], polys: [[[0, 520], [960, 488], [990, 500], [990, 520], [0, 600]]], t0: 's11_058+0.4', dur: 1, sp: 6, angle: 0, clean: false, tone: () => .85 },
      { k: 'solid', polys: [cliff], t0: 's11_058', dur: .8, sp: 7, dir: Math.PI / 2 + .2, light: WC.light(.8, -.3, .3), halo: 6 },
      fig(800, 520, 140, 's11_058+0.8', { pose: 'walk' }),
      cut('되돌릴 수 있을 때만 의미 있는 시험', 600, 120, 40, 's11_058'),
      cut('집행은 되돌릴 수 없습니다', 1360, 640, 54, 's11_059', { plate: 1, dur: 1 }),
    ],
  });
  plate({
    at: 's11_060', push: .05,
    items: [rel('되돌릴 수 없는 정책에,\n되돌릴 수 있는 실험의 방식을 쓸 수는 없다', PW / 2, 360, 60, 's11_060', { dur: 1.5 })],
  });
  plate({
    at: 's11_061', push: .03,
    items: [
      rel('“범죄율이 오르거나 유족 만족도가 떨어지면,\n그때 집행을 재개하자.”', PW / 2, 230, 50, 's11_062', { dur: 1.4 }),
      cut('지표가 나빠진 원인, 따로 입증해야 한다', PW / 2, 520, 42, 's11_063'),
      cut('드문 사건은 전후 비교로 알기 어렵다', PW / 2, 640, 42, 's11_064'),
    ],
  });
  plate({
    at: 's11_065', push: .03,
    items: [
      rel('극히 예외적인 사건에만', PW / 2, 140, 54, 's11_065'),
      cut('노출되는 사람은 줄어든다', 470, 300, 40, 's11_066'), cut('오류 가능성과 되돌릴 수 없음은 그대로', 1322, 300, 40, 's11_067'),
      ...['피해의 크기', '범행 동기', '책임 능력', '사회적 파장'].map((s, i) => rel(s, 320 + i * 384, 500, 40, `s11_069+${(i * .7).toFixed(1)}`, { pad: 16 })),
      cut('예외는 넓어지라는 압력을 부른다', PW / 2, 680, 40, 's11_070'),
      cut('당신이 믿지 않는 정권도 공정하게 적용할까요?', PW / 2, 790, 38, 's11_071'),
    ],
  });
  plate({
    at: 's11_072', push: .04,
    items: [
      rel('절차를 개선하면 오류의 위험은 낮출 수 있다', PW / 2, 240, 50, 's11_072'),
      cut('되돌릴 수 없다는 성질은 없앨 수 없다', PW / 2, 470, 66, 's11_073', { plate: 1 }),
      cut('생명권을 넘을 수 없는 선으로 보는 사람에겐, 처음부터 테이블에 없다', PW / 2, 700, 34, 's11_074'),
    ],
  });
  // victim support is its own lever
  plate({
    at: 's11_075', push: .03,
    items: [
      rel('“사형을 폐지하는 대신, 피해자 지원을 강화하자.”', PW / 2, 130, 46, 's11_076'),
      ...[['유지', '강화'], ['유지', '방치'], ['폐지', '강화'], ['폐지', '방치']].map(([a, b], i) => rel(`사형 ${a} · 지원 ${b}`, 520 + (i % 2) * 752, 330 + Math.floor(i / 2) * 150, 42, `s11_078+${(i * .9).toFixed(1)}`, { pad: 18, seed: 210 + i })),
      ln([[PW / 2, 250], [PW / 2, 520]], 's11_077+1.0', { w: 6, kind: 'u', dur: .6 }),
      cut('지원은 지원대로, 형벌은 형벌대로', PW / 2, 680, 44, 's11_079'),
    ],
  });
  plate({
    at: 's11_081', push: .04,
    items: [rel('지원이 응보적 정의를 대신할 수 있다고,\n그건 누가 결정하는 걸까요?', PW / 2, 360, 60, 's11_082', { dur: 1.4 })],
  });
  // back at the crossroads: what each value points to
  plate({
    at: 's11_084', cam: { from: { x: PW / 2, y: PH / 2, z: 1 }, to: { x: PW / 2, y: PH / 2 - 10, z: 1.03 } },
    items: [
      ...crossroads(-1e9, { figure: false }),
      cut('어느 길도 모두를 만족시키지 못한다', PW / 2, 90, 40, 's11_084'),
      rel('되돌릴 수 없는 위험을 줄이려면 → 유예 또는 폐지', 900, 560, 32, 's11_085', { pad: 14 }),
      rel('생명은 지키고 엄중하게 → 장기형과 재검토의 설계', 900, 660, 32, 's11_086', { pad: 14, seed: 77 }),
      rel('사형만이 비례적이라면 → 다른 길로는 대신하기 어렵다', 900, 760, 32, 's11_087', { pad: 14, seed: 78 }),
    ],
  });
  plate({
    at: 's11_088', push: .05,
    items: [
      cut('정책 설계의 목표는 모두를 만족시키는 것이 아니다', PW / 2, 200, 40, 's11_088'),
      rel('어떤 가치를 지키기 위해,\n어떤 위험과 희생을 받아들이는가', PW / 2, 470, 70, 's11_089', { dur: 1.5 }),
    ],
  });
}
