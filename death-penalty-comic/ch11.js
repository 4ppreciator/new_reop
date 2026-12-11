// 11 네 가지 길 — a crossroads printed on the page: four dotted roads, one ends at a cliff edge
import { pup, bub, slip, card, tag, stamp, pin, txt, fn } from './kit.js';
import * as E from './engine.js';
const ROADS = [
  { n: '①', name: '현상 유지', end: [330, 230], col: '#D8D2C0' },
  { n: '②', name: '집행 유예 법제화', end: [760, 150], col: '#E2EAF4' },
  { n: '③', name: '폐지', end: [1180, 150], col: '#F1E2EC' },
  { n: '④', name: '집행 재개', end: [1600, 230], col: '#F2D9D2' },
];
const FORK = [960, 820];
let RR = null;
function roadsBg(g, p, t) {
  g.fillStyle = '#E2DDC6'; g.fillRect(0, 0, E.W, E.H); E.overlayPaper(g, .5);
  // hatched hills, printed
  g.save(); g.strokeStyle = 'rgba(80,90,60,.25)'; g.lineWidth = 2;
  for (let i = 0; i < 40; i++) { const r = E.rng(i * 3 + 1), x = r() * E.W, y = 380 + r() * 600; g.beginPath(); g.arc(x, y, 30 + r() * 40, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
  g.restore();
  g.save(); g.lineCap = 'round';
  ROADS.forEach((R, i) => {
    const c1 = [E.lerp(FORK[0], R.end[0], .3), FORK[1] - 260];
    g.strokeStyle = '#CDBE98'; g.lineWidth = 44; g.beginPath(); g.moveTo(...FORK); g.quadraticCurveTo(...c1, ...R.end); g.stroke();
    g.strokeStyle = E.C.ink; g.lineWidth = 3.5; g.setLineDash([14, 10]); g.stroke(); g.setLineDash([]);
  });
  g.strokeStyle = '#CDBE98'; g.lineWidth = 50; g.beginPath(); g.moveTo(960, 1120); g.lineTo(...FORK); g.stroke();
  g.restore();
  // the cliff edge at the end of road ④
  const cliffAt = RR ? RR('s11_059') + .3 : 1e9;
  if (t >= cliffAt) {
    const u = E.clamp((t - cliffAt) / .5, 0, 1), [x, y] = ROADS[3].end;
    g.save(); g.globalAlpha = u; g.translate(x + 60, y);
    const P = [[0, -150], [26, -90], [6, -30], [34, 30], [10, 90], [30, 160], [0, 230]];
    g.beginPath(); g.moveTo(...P[0]); P.forEach(p => g.lineTo(...p)); g.lineTo(300, 230); g.lineTo(300, -150); g.closePath();
    g.fillStyle = '#6B7684'; g.fill(); g.save(); g.clip(); g.strokeStyle = 'rgba(30,34,44,.55)'; g.lineWidth = 3; for (let k = -300; k < 600; k += 16) { g.beginPath(); g.moveTo(k, -150); g.lineTo(k - 200, 230); g.stroke(); } g.restore();
    g.beginPath(); g.moveTo(...P[0]); P.forEach(p => g.lineTo(...p)); g.strokeStyle = E.C.ink; g.lineWidth = 5; g.stroke();
    g.fillStyle = '#F2E9D6'; g.textBaseline = 'middle'; E.text(g, '낭떠러지', 150, 40, `800 34px ${E.FONT.name}`, 'center');
    g.restore();
  }
  // sign posts
  ROADS.forEach((R, i) => {
    const [x, y] = R.end;
    g.save(); g.fillStyle = '#7A5E3E'; g.fillRect(x - 6, y - 80, 12, 110);
    E.slip(g, `${R.n} ${R.name}`, x, y - 110, i % 2 ? 2 : -2, 1, { size: 30, bg: R.col, tape: false }); g.restore();
  });
}
export default ({ chapter, panel, at, C, R }) => {
  RR = R;
  chapter(11, '네 가지 길', 's11_001', { kicker: '제 11 장 · 갈림길' });
  const road = (o) => panel({ w: 'wide', bg: roadsBg, ...o });

  // A · what both sides already want together
  panel({ at: 's11_001', w: 'wide', bg: 'stage', col: '#E3E4D8', items: [
    pup('pro', [520, 470], 's11_003', { s: .38, enter: 'hopL', head: 'n', acts: [['s11_004', 'head', 'think']] }),
    pup('con', [1400, 470], 's11_003', { s: .38, enter: 'hopR', head: 'n', acts: [['s11_004', 'head', 'think']] }),
    card('생각보다 많은 걸 함께 원한다', 's11_004+0.3', 960, 110, { size: 40 }),
    ...['범죄를 막고 싶다', '피해자가 회복되길', '억울한 판결이 줄길'].map((s, i) => slip(s, at('s11_005', .3 + i * 1.3), 960, 300 + i * 120, { size: 34, bg: '#E3EEDF' })),
  ] });
  panel({ at: 's11_006', w: 'wide', bg: 'paper', col: '#E6E8DA', items: [
    txt('입장과 상관없이 같이 고칠 수 있는 것', 's11_006+0.2', 960, 90, { size: 42 }),
    ...['범죄 예방', '교정시설 안전 · 인력', '피해자 · 유족 지원', '정보 접근', '증거 보존', '방어권 보장', '재심 문턱 낮추기', '투명한 형벌 기준'].map((s, i) => card(s, at(i < 4 ? 's11_007' : 's11_008', .4 + (i % 4) * 1.0), 330 + (i % 4) * 420, 280 + Math.floor(i / 4) * 200, { size: 32, bg: '#E3EEDF', rot: [-2, 1, -1, 2][i % 4] })),
    stamp('유지하든 폐지하든', 's11_009+0.4', 960, 720, { size: 44, tool: false, color: '#3F6A4A' }),
  ] });
  panel({ at: 's11_010', w: 'narrow', bg: 'paper', col: '#E8E6DA', items: [
    pup('citizen', [960, 360], 's11_010', { s: .34, head: 'wow', hold: 'magnifier', acts: [['s11_011', 'point', [1100, 600]], ['s11_012', 'head', 'n']] }),
    card(['재검토 ↑', '→ 숨은 오류 발견 ↑'], 's11_011+0.4', 960, 640, { size: 30 }),
    slip(['재심 증가 ≠ 오류 증가', '들여다보기 시작했다는 뜻'], 's11_012+1.2', 960, 800, { size: 24 }),
  ] });
  panel({ at: 's11_013', w: 'wide', bg: 'stage', col: '#D9D5CF', items: [
    card('타협이 안 되는 지점', 's11_013+0.2', 960, 100, { size: 42, bg: '#F3DFD9' }),
    card(['국가가 형벌로', '생명을 빼앗을 수 있는가'], 's11_014', 560, 320, { size: 38 }),
    card(['사형이 비례적 책임에', '꼭 필요한가'], 's11_015', 1360, 320, { size: 38 }),
    pup('pro', [1360, 620], 's11_016', { s: .3, enter: 'pop', head: 'angry', acts: [['s11_016', 'arms', 'cross']] }),
    pup('con', [560, 620], 's11_016', { s: .3, enter: 'pop', head: 'angry', acts: [['s11_016', 'arms', 'cross']] }),
    slip('솔직하게 인정하는 데서 출발', 's11_017+0.3', 960, 820, { size: 32 }),
  ] });

  // the crossroads
  road({ at: 's11_018', cam: [['s11_018', 1.0, [960, 540]]], items: [
    pup('citizen', [960, 640], 's11_018', { s: .28, enter: 'hopL', head: 'think' }),
    txt('선택지는 크게 네 가지', 's11_018+0.4', 960, 980 - 80, { size: 36 }),
  ] });
  // ① status quo
  road({ at: 's11_019', cam: [['s11_019', 1.0, [960, 540]], ['s11_019+0.8', 1.45, [560, 420], 'io']], items: [
    pup('citizen', [500, 480], 's11_019', { s: .24, enter: 'hopR', head: 'n' }),
    card('장점: 되돌릴 수 없는 결정을 미룬다', 's11_020+0.2', 640, 600, { size: 24, bg: '#E3EEDF' }),
    slip(['법과 현실 사이의 틈', '확정자의 불확실 · 흩어진 책임'], 's11_021+0.4', 640, 700, { size: 22 }),
  ] });
  panel({ at: 's11_022', w: 'wide', bg: 'paper', col: '#E6E1D0', items: [
    card(['현상 유지 ≠ 중립', '= 문제와 비용을 감수하는 정책적 선택'], 's11_022+0.2', 960, 220, { size: 40 }),
    slip('정보를 모을 시간을 번다는 가치도', 's11_024+0.3', 960, 420, { size: 32, bg: '#E3EEDF' }),
    card('합리적 판단 유예', 's11_025+1.2', 560, 600, { size: 36 }), txt('?', 's11_025+1.8', 960, 600, { size: 70 }), card('결정 회피', 's11_025+2.4', 1360, 600, { size: 36, bg: '#F3DFD9' }),
    slip('정보가 부족해서?', 's11_026', 560, 780, { size: 30 }), slip('책임지기 싫어서?', 's11_027', 1360, 780, { size: 30 }),
  ] });
  // ② a named moratorium
  road({ at: 's11_028', cam: [['s11_028', 1.45, [760, 360]]], items: [
    pup('citizen', [760, 380], 's11_028', { s: .24, enter: 'hopL', head: 'n' }),
    card(['애매한 미집행 →', '근거와 책임 주체가 분명한 집행 유예'], 's11_029+0.3', 760, 540, { size: 24, bg: '#E2EAF4' }),
  ] });
  panel({ at: 's11_030', w: 'wide', bg: 'paper', col: '#E4E8EE', items: [
    ...['법 개정이 먼저', '독립 기구의 정기 검토', '결과 공개 (개인정보 보호)'].map((s, i) => card(s, at(['s11_030', 's11_031', 's11_031'][i], .3 + (i === 2 ? 2.4 : 0)), 400 + i * 560, 220, { size: 34, bg: '#E2EAF4' })),
    card(['집행은 미루고,', '바로잡는 장치와 공개 책임은 강화'], 's11_032+0.3', 960, 440, { size: 38 }),
    ...['집행이 곧 정의라는 사람에겐 답이 아님', '형식적 검토로 전락?', '정권 따라 뒤집힐 위험'].map((s, i) => slip(s, at(['s11_033', 's11_034', 's11_034'][i], .4 + (i === 2 ? 2.4 : 0)), 400 + i * 560, 660, { size: 26 })),
  ] });
  panel({ at: 's11_035', w: 'narrow', bg: 'paper', col: '#EFE3D9', items: [
    pup('citizen', [960, 360], 's11_035', { s: .34, head: 'wow', acts: [['s11_037', 'head', 'think']] }),
    card(['영원히 집행하지 않을 형벌을', '왜 계속 선고할까?'], 's11_036', 960, 620, { size: 26 }),
    slip(['집행 없는 사형제 vs', '폐지 + 엄중한 형벌 = ?'], 's11_038+0.5', 960, 790, { size: 24 }),
  ] });
  // ③ abolition
  road({ at: 's11_039', cam: [['s11_039', 1.45, [1180, 360]]], items: [
    pup('citizen', [1180, 380], 's11_039', { s: .24, enter: 'hopR', head: 'n' }),
    card(['장기형 · 무기형으로 대체', '+ 독립적 재검토 (자동 석방 ✕)'], 's11_040+0.4', 1180, 540, { size: 24, bg: '#F1E2EC' }),
    tag('2013', '빈터 판결', 's11_042+0.4', { x: 860, y: 600, size: 44 }),
  ] });
  panel({ at: 's11_043', w: 'wide', bg: 'paper', col: '#ECE2E6', items: [
    card(['되돌릴 수 없음은 지우고', '엄중한 책임과 격리는 유지'], 's11_043+0.2', 960, 180, { size: 38, bg: '#F1E2EC' }),
    ...['사형만이 비례적이라는 사람은 불만족', '장기 수용 비용 · 시설 안 위험', '형벌의 순확대', '형식적 재검토 · 석방 압력'].map((s, i) => slip(s, at(['s11_044', 's11_045', 's11_046', 's11_047'][i], .3), 520 + (i % 2) * 880, 380 + Math.floor(i / 2) * 120, { size: 28 })),
    slip(['대상을 분명히 · 범죄에 맞는 무게', '피해자 의견 · 이유를 밝히는 독립 심사'], 's11_048+0.6', 960, 640, { size: 28, bg: '#E3EEDF' }),
    card('폐지하면 끝? → 재도입 논쟁', 's11_049+0.5', 960, 820, { size: 32 }),
  ] });
  // ④ resumption — and the cliff
  road({ at: 's11_051', cam: [['s11_051', 1.4, [1500, 380]]], items: [
    pup('citizen', [1560, 380], 's11_051', { s: .24, enter: 'hopR', head: 'n' }),
    card(['조용한 재개 ✕', '법적 권한 · 헌법 쟁점 · 방어권 · 구제 절차 · 입법'], 's11_052+0.4', 1400, 560, { size: 22, bg: '#F2D9D2' }),
    slip('응보의 관점: 확정된 형벌의 이행', 's11_053+0.3', 1400, 680, { size: 22 }),
  ] });
  panel({ at: 's11_054', w: 'wide', bg: 'stage', col: '#E3DED3', items: [
    pup('pro', [520, 470], 's11_054', { s: .42, head: 'think', acts: [['s11_055', 'arms', 'present'], ['s11_055', 'head', 'n'], ['s11_057', 'head', 'fluster']] }),
    bub(['몇 건만 시범적으로!', '데이터로 판단하자'], 's11_055+0.2', 600, 110, { who: 'pro', size: 38, t1: 's11_057' }),
    txt('합리적으로 들린다', 's11_056+0.3', 1300, 300, { size: 40 }),
    card(['시범 사업 =', '결과가 나쁘면 되돌릴 수 있을 때'], 's11_058', 1300, 480, { size: 36 }),
  ] });
  road({ at: 's11_059', cam: [['s11_059', 1.0, [960, 540]], ['s11_059+0.6', 1.6, [1650, 300], 'io']], dark: false, items: [
    card('집행은 되돌릴 수 없다', 's11_059+0.6', 1600, 480, { size: 26, bg: '#F2D9D2' }),
    slip(['되돌릴 수 없는 정책에', '되돌릴 수 있는 실험은 불가'], 's11_060+0.3', 1600, 600, { size: 22 }),
  ] });
  panel({ at: 's11_061', w: 'wide', bg: 'paper', col: '#E8E2D4', items: [
    card('"범죄율이 오르거나 만족도가 떨어지면 재개"', 's11_062', 960, 180, { size: 36 }),
    slip('원인이 정말 미집행인가 — 따로 입증', 's11_063+0.4', 960, 360, { size: 32 }),
    slip('드문 사건은 전후 비교로 판단하기 어렵다', 's11_064+0.4', 960, 460, { size: 32 }),
    card('"극히 예외적인 사건에만"', 's11_065', 960, 620, { size: 36 }),
    slip(['노출되는 사람 ↓', '하지만 각 사건의 오류 · 되돌릴 수 없음은 그대로'], 's11_066+0.4', 960, 790, { size: 28 }),
  ] });
  panel({ at: 's11_068', w: 'wide', bg: 'stage', col: '#DEDACF', items: [
    txt('무엇이 극악한 범죄인가, 누가 정하나', 's11_068+0.2', 960, 100, { size: 40 }),
    ...['피해의 크기', '범행 동기', '책임 능력', '사회적 파장'].map((s, i) => card(s, at('s11_069', .3 + i * 1.1), 330 + i * 420, 280, { size: 34 })),
    slip('예외를 넓히라는 압력', 's11_070+0.4', 560, 470, { size: 32 }),
    pup('state', [1360, 560], 's11_071', { s: .3, enter: 'pop', head: 'nervous' }),
    bub(['믿지 않는 정권도', '공정하게 적용할까?'], 's11_071+0.2', 1360, 280, { who: 'state', size: 30 }),
    card(['절차 개선 → 위험 ↓', '되돌릴 수 없음 → 그대로'], 's11_072+0.4', 760, 720, { size: 34 }),
  ] });
  panel({ at: 's11_074', w: 'narrow', bg: roadsBg, cam: [['s11_074', 1.9, [1600, 260]]], items: [
    slip(['생명권을 넘을 수 없는 선으로 보면', '처음부터 테이블에 없다'], 's11_074+0.4', 1600, 380, { size: 16 }),
  ] });
  // victim support is a separate lever
  panel({ at: 's11_075', w: 'wide', bg: 'paper', col: '#E6E6DA', items: [
    card('"폐지하는 대신, 피해자 지원 강화"', 's11_076', 960, 140, { size: 38 }),
    card('사형 정책', 's11_077+1.4', 560, 350, { size: 40 }), card('피해자 지원', 's11_077+1.4', 1360, 350, { size: 40, bg: '#E3EEDF' }),
    txt('따로 움직인다', 's11_077+2.2', 960, 350, { size: 34 }),
    slip(['유지 + 지원 강화 가능', '폐지 + 지원 방치 가능'], 's11_078+0.4', 960, 520, { size: 32 }),
    slip('묶음에 끼워도 효과는 커지지 않는다', 's11_079+0.4', 960, 650, { size: 30 }),
    card(['지원이 응보를 대신할 수 있다고', '누가 결정하나?'], 's11_082+0.4', 960, 800, { size: 32 }),
  ] });
  // summary
  road({ at: 's11_084', cam: [['s11_084', 1.0, [960, 540]]], items: [
    card('어느 길도 모두를 만족시키지 못한다', 's11_084+0.2', 960, 470, { size: 36 }),
    pin('s11_085+0.6', 760, 260, { color: 'cream', s: .4 }), pin('s11_085+1.0', 1180, 260, { color: 'cream', s: .4 }),
    slip('되돌릴 수 없는 위험을 줄이려면 → ② ③', 's11_085+0.4', 960, 600, { size: 26 }),
    slip('생명 박탈 없이 엄중함 → 장기형 · 재검토 설계', 's11_086+0.4', 960, 680, { size: 26 }),
    slip('사형만이 비례적이라면 → 대신하기 어렵다', 's11_087+0.4', 960, 760, { size: 26 }),
  ] });
  panel({ at: 's11_088', w: 'wide', bg: 'paper', col: '#ECE4D0', items: [
    card(['정책 설계의 목표는', '모두를 만족시키는 게 아니다'], 's11_088+0.2', 960, 280, { size: 44 }),
    card(['어떤 가치를 지키려고', '어떤 위험과 희생을 받아들이는지'], 's11_089+0.4', 960, 600, { size: 42, bg: '#E2EAF4' }),
  ] });
};
