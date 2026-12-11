// 04 찬성론 — the land of 찬성 is cut down piece by piece; only its heart, 응보 고원, is left standing
import { pup, bub, slip, card, tag, stamp, pin, txt, fn, prop, SPOT } from './kit.js';
export default ({ chapter, panel, mapop, at, C }) => {
  chapter(4, '찬성론', 's04_001', { kicker: '제 4 장 · 찬성국의 땅' });

  // A · the five claims, each pinned to a piece of land
  panel({ at: 's04_001', w: 'wide', bg: 'map', cam: [['s04_001', 1.0, [960, 540]], ['s04_001+2.2', 1.32, [640, 500], 'io']], items: [
    pup('pro', [620, 470], 's04_001', { s: .3, enter: 'hopL', head: 'n', acts: [
      ['s04_002', 'point', SPOT['억제 반도']], ['s04_003', 'point', SPOT['비용 평야']], ['s04_004', 'point', SPOT['여론 평원']], ['s04_005', 'point', SPOT['격리 섬']], ['s04_006', 'point', SPOT['유족 골짜기']], ['s04_007', 'arms', 'hips'], ['s04_008', 'head', 'think']] }),
    slip('범죄가 줄어든다', 's04_002', 870, 800, { size: 26 }),
    slip('세금 낭비 그만', 's04_003', 380, 800, { size: 26 }),
    slip('국민 대다수가 원한다', 's04_004', 360, 290, { size: 26 }),
    slip('다시는 못 저지른다', 's04_005', 260, 240, { size: 26 }),
    slip('유족을 위해', 's04_006', 820, 250, { size: 26 }),
    pup('citizen', [1150, 500], 's04_007', { s: .3, enter: 'hopR', head: 'n', hold: 'magnifier', acts: [['s04_007+0.6', 'point', [900, 560]], ['s04_008', 'head', 'think']] }),
  ] });

  // B · deterrence: even the direction is unknown
  panel({ at: 's04_009', w: 'wide', bg: 'stage', col: '#DCE4EE', items: [
    pup('pro', [420, 470], 's04_009', { s: .46, head: 'n', acts: [['s04_010', 'arms', 'present'], ['s04_011', 'head', 'think'], ['s04_013', 'head', 'fluster']] }),
    bub(['죽을 수도 있는데', '누가 살인을 하겠어?'], 's04_010+0.4', 520, 110, { who: 'pro', size: 40, t1: 's04_011' }),
    tag('2012', '미국 국가연구위원회 검토', 's04_011+0.8', { x: 1080, y: 60, size: 66 }),
    card('줄인다?', 's04_012+0.2', 1000, 420, { size: 44, rot: -4 }),
    card('늘린다?', 's04_012+1.2', 1320, 440, { size: 44, rot: 3 }),
    card('영향 없다?', 's04_012+2.2', 1640, 420, { size: 44, rot: -2 }),
    stamp('방향조차 판단 어려움', 's04_013+0.6', 1320, 640, { size: 46, rot: -6 }),
  ] });
  panel({ at: 's04_014', w: 'narrow', bg: 'paper', col: '#EFE6CF', items: [
    card(['사형', 'vs', '아무 처벌 없음'], 's04_015+0.2', 960, 270, { size: 38 }),
    stamp('잘못된 비교', 's04_015+2.2', 1010, 330, { size: 36, rot: -12 }),
    card(['사형', 'vs', '무기징역'], 's04_016+0.3', 960, 640, { size: 44, bg: '#E6EEF6' }),
  ] });
  panel({ at: 's04_017', w: 'narrow', bg: 'paper', col: '#F0E4CC', items: [
    txt('보여줘야 할 것', 's04_017', 960, 140, { size: 40 }),
    card(['무기징역보다', '얼마나 더 막는가'], 's04_017+0.6', 960, 320, { size: 40, bg: '#E6EEF6' }),
    pup('citizen', [960, 600], 's04_018', { s: .34, enter: 'pop', head: 'think', acts: [['s04_019', 'arms', 'think'], ['s04_020', 'head', 'worried']] }),
  ] });
  panel({ at: 's04_019+0.8', w: 'wide', bg: 'stage', col: '#E2DED0', items: [
    bub(['평생 갇히는 것도 두렵지 않은 사람이,', '사형 때문에 멈출까?'], 's04_019+0.9', 960, 160, { size: 42, tail: [700, 400] }),
    slip('잡힐 가능성', 's04_020+1.2', 520, 520, { size: 36 }),
    slip('범행 순간의 심리', 's04_020+2.4', 960, 560, { size: 36 }),
    slip('자기 미래 판단', 's04_020+3.6', 1400, 520, { size: 36 }),
    txt('처벌의 무게만 따지지 않는다', 's04_020+0.6', 960, 380, { size: 38 }),
  ] });
  panel({ at: 's04_021', w: 'wide', bg: 'paper', col: '#EAE2CE', items: [
    card(['A국', '사형 있음'], 's04_021+0.3', 560, 300, { size: 44, bg: '#DCE4F2' }),
    card(['B국', '사형 없음'], 's04_021+0.9', 1360, 300, { size: 44, bg: '#EBDDEA' }),
    txt('범죄율 차이 = 사형 하나 때문?', 's04_022', 960, 520, { size: 42 }),
    slip('경제', 's04_022+1.6', 560, 680, { size: 36 }), slip('사회 조건', 's04_022+2.2', 960, 700, { size: 36 }), slip('제도', 's04_022+2.8', 1360, 680, { size: 36 }),
  ] });
  // deterrence is cut out of the map
  panel({ at: 's04_023', w: 'wide', bg: 'map', cam: [['s04_023', 1.25, [800, 620]], ['s04_023$', 1.4, [840, 680], 'io']], items: [
    pup('pro', [520, 520], 's04_023', { s: .28, head: 'fluster', acts: [['s04_023+3.4', 'tremble', .8]] }),
    stamp('미입증', 's04_023$-0.4', 860, 640, { size: 46, rot: -10 }),
  ] });
  mapop({ k: 'cut', region: '억제 반도', t0: 's04_023+0.7', d: 2.0 });

  // C · cost
  panel({ at: 's04_024', w: 'wide', bg: 'desk', items: [
    pup('pro', [360, 460], 's04_024', { s: .42, head: 'angry', acts: [['s04_025', 'arms', 'fist']] }),
    bub('평생 세금으로 먹여 살려?', 's04_025', 420, 110, { who: 'pro', spiky: true, size: 40, t1: 's04_026' }),
    txt('사형의 비용', 's04_026', 1180, 90, { size: 44, color: '#F4EAD3' }),
    ...['수사', '재판', '변호', '재심', '집행 전 수용', '더 꼼꼼한 사법 검증'].map((s, i) => slip(s, at('s04_027', .3 + i * .9), 980 + (i % 2) * 380, 220 + Math.floor(i / 2) * 130, { size: 34 })),
    stamp('자료 없이 확정 불가', 's04_028+1.0', 1170, 640, { size: 40, rot: -5 }),
  ] });
  panel({ at: 's04_029', w: 'narrow', bg: 'paper', col: '#F2E6CC', items: [
    pup('citizen', [960, 420], 's04_029', { s: .38, head: 'think', acts: [['s04_030', 'head', 'wow']] }),
    bub(['사형이 더', '비싸다면?'], 's04_030', 960, 110, { who: 'citizen', size: 40 }),
    card(['그래도 찬성이라면', '→ 곁들인 명분'], 's04_031', 960, 760, { size: 34 }),
  ] });
  panel({ at: 's04_031+2.2', w: 'wide', bg: 'map', cam: [['s04_031+2.2', 1.3, [520, 640]]], items: [
    pup('pro', [700, 470], 's04_031+2.2', { s: .28, head: 'fluster' }),
  ] });
  mapop({ k: 'tear', region: '비용 평야', t0: 's04_031+3.0' });

  // D · opinion
  panel({ at: 's04_032', w: 'wide', bg: 'stage', col: '#E3E3D6', items: [
    card('여론', 's04_032+0.2', 960, 230, { size: 56 }),
    txt('민주주의 = 다수결 + …', 's04_034', 960, 380, { size: 42 }),
    slip('기본권', 's04_034+2.0', 560, 520, { size: 38 }), slip('적법한 절차', 's04_034+2.8', 960, 540, { size: 38 }), slip('권력 분립', 's04_034+3.6', 1360, 520, { size: 38 }),
    card(['다수가 찬성 ≠', '언제나 정당'], 's04_035+0.5', 960, 750, { size: 40, bg: '#F3DFD9' }),
  ] });
  panel({ at: 's04_036', w: 'wide', bg: 'paper', col: '#ECE2CB', items: [
    pin('s04_036', 960, 80, { color: 'plum', s: .5 }),
    card(['"사형제 유지에', '찬성하십니까?"'], 's04_037', 560, 300, { size: 40, bg: '#E6EEF6' }),
    card(['"실제 집행 재개에', '찬성하십니까?"'], 's04_037+1.6', 1360, 300, { size: 40, bg: '#F1E2EC' }),
    stamp('다른 질문', 's04_037+3.2', 960, 330, { size: 44 }),
    ...['문구', '누구에게', '언제', '대안을 보여줬나'].map((s, i) => slip(s, at('s04_038', .4 + i * 1.0), 420 + i * 360, 560, { size: 34 })),
    slip(['사건 직후 치솟은 여론', '≠ 긴 시간의 여론'], 's04_039+0.4', 960, 760, { size: 34 }),
  ] });
  panel({ at: 's04_039$-0.6', w: 'narrow', bg: 'map', cam: [['s04_039$-0.6', 1.9, [400, 380]]], items: [
    stamp('묻는 법 따라 달라짐', 's04_039$', 400, 480, { size: 30, rot: -8 }),
  ] });
  mapop({ k: 'peel', region: '여론 평원', t0: 's04_039$-0.2' });

  // E · incapacitation: true, but life imprisonment does it too
  panel({ at: 's04_040', w: 'wide', bg: 'map', cam: [['s04_040', 1.0, [960, 540]], ['s04_040+1.5', 1.6, [330, 300], 'io']], items: [
    pin('s04_041', 205, 170, { color: 'navy', label: '확실한 사실', ly: 66, size: 26 }),
    card('영구 격리로도 가능', 's04_042+0.4', 420, 420, { size: 30 }),
    slip(['격리로 감당 못 할 위험?', '교정시설 안 범죄 · 탈옥'], 's04_043+1.2', 440, 520, { size: 24 }),
    slip('→ 대체 형벌이 얼마나 잘 격리하나', 's04_045', 420, 620, { size: 24 }),
  ] });

  // F · the bereaved: a quiet panel, no jokes
  panel({ at: 's04_046', w: 'wide', bg: 'paper', col: '#E4DFD3', items: [
    txt('유족을 위해서', 's04_046+0.2', 960, 110, { size: 46 }),
    card('책임이 실현됐다는 의미', 's04_047+0.5', 620, 280, { size: 36 }),
    card('피해의 공식 인정', 's04_048+0.4', 1300, 280, { size: 36 }),
    txt('가볍게 볼 수 없는 마음', 's04_049', 960, 430, { size: 36, color: '#5A4A3A' }),
    card('사형을 원하는 유족', 's04_051', 620, 560, { size: 34 }),
    card('원하지 않는 유족', 's04_051+1.4', 1300, 560, { size: 34 }),
    slip(['잠깐의 안도감', '≠ 오랜 회복의 보장'], 's04_052+1.0', 960, 760, { size: 34 }),
  ] });
  panel({ at: 's04_053', w: 'wide', bg: 'stage', col: '#E2DCD0', items: [
    card('형벌을 더 무겁게', 's04_054+0.4', 560, 260, { size: 40, bg: '#F2D9D2' }),
    txt('피해자에게 필요한 것', 's04_054+2.0', 1360, 170, { size: 34 }),
    slip('생계 지원', 's04_055+1.8', 1360, 280, { size: 32, bg: '#E8E4DA' }), slip('심리 치료', 's04_055+2.4', 1360, 380, { size: 32, bg: '#E8E4DA' }), slip('법률 지원', 's04_055+3.0', 1360, 480, { size: 32, bg: '#E8E4DA' }),
    pup('state', [560, 560], 's04_053', { s: .3, enter: 'pop', head: 'n', acts: [['s04_055', 'head', 'nervous'], ['s04_055', 'point', [560, 300]]] }),
    card('그것이 피해자를 위한 정의일까?', 's04_056', 960, 780, { size: 38 }),
  ] });

  // G · weighing the claims
  panel({ at: 's04_057', w: 'wide', bg: 'map', cam: [['s04_057', 1.15, [700, 520]]], items: [
    stamp('확실', 's04_058+0.8', 250, 250, { size: 36, rot: -8, color: '#2E5E9C' }),
    slip(['집행 → 법 신뢰 ↑', '가설'], 's04_059+0.5', 1150, 220, { size: 26 }),
    stamp('가설', 's04_060+0.8', 820, 390, { size: 36, rot: 8 }),
    stamp('미입증', 's04_061+0.5', 870, 710, { size: 36, rot: -10 }),
    pup('pro', [600, 470], 's04_062', { s: .28, enter: 'pop', head: 'fluster', acts: [['s04_063', 'head', 'angry'], ['s04_063', 'arms', 'hips'], ['s04_064', 'stomp'], ['s04_064', 'hatjump']] }),
    bub('아직 끝나지 않았어!', 's04_063+0.3', 640, 160, { who: 'pro', spiky: true, size: 36 }),
  ] });
  mapop({ k: 'peel', region: '유족 골짜기', t0: 's04_060+0.4' });

  // H · the heart
  panel({ at: 's04_065', w: 'wide', bg: 'map', cam: [['s04_065', 1.2, [610, 520]], ['s04_067$', 1.55, [610, 520], 'io']], items: [
    card(['극단적으로 중대한 범죄에는', '걸맞은 최고 수준의 책임을'], 's04_066+0.3', 610, 240, { size: 30 }),
    slip('응보적 정의', 's04_067+0.2', 610, 720, { size: 32, bg: '#E6EEF6' }),
  ] });
  mapop({ k: 'glow', region: '응보 고원', t0: 's04_066' });
  panel({ at: 's04_068', w: 'wide', bg: 'paper', col: '#E8E2D0', items: [
    card('개인의 복수', 's04_068+0.3', 520, 330, { size: 44, bg: '#EFE0DA' }),
    stamp('아님', 's04_068+1.6', 600, 380, { size: 40 }),
    card(['공동체가', '정당한 절차를 거쳐', '공적으로 책임을 묻는다'], 's04_069+0.6', 1300, 400, { size: 38, bg: '#E2EAF4' }),
  ] });
  panel({ at: 's04_070', w: 'wide', bg: 'stage', col: '#DDE3EA', items: [
    card('법에 형벌', 's04_071', 400, 220, { size: 38 }), card('판결 확정', 's04_071+1.2', 960, 220, { size: 38 }), card('실행 안 함', 's04_071+2.4', 1520, 220, { size: 38, bg: '#EFE0DA' }),
    fn('s04_072', (g, t, it) => { const u = Math.min(1, (t - it._t0) / .5); if (u <= 0) return; g.save(); g.strokeStyle = C.ink; g.lineWidth = 5; g.beginPath(); const P = [[1240, 120], [1270, 200], [1225, 260], [1265, 330]]; P.slice(0, 1 + Math.ceil(u * 3)).forEach((p, i) => i ? g.lineTo(...p) : g.moveTo(...p)); g.stroke(); g.restore(); }),
    slip('틈', 's04_072+0.3', 1240, 380, { size: 40, bg: '#F3DFD9' }),
    card('국가는 책임을 피하지 않는다', 's04_073+0.6', 680, 520, { size: 36, bg: '#E2EAF4' }),
    card('생명과 안전의 약속 = 사회계약', 's04_074+0.6', 1240, 640, { size: 36, bg: '#E2EAF4' }),
    stamp('신뢰 효과는 검증 필요', 's04_075+0.8', 960, 800, { size: 36, rot: -4 }),
  ] });
  panel({ at: 's04_076', w: 'narrow', bg: 'paper', col: '#E7EDF4', items: [
    pup('pro', [960, 380], 's04_076', { s: .36, head: 'n', acts: [['s04_078', 'arms', 'fist'], ['s04_079', 'head', 'angry']] }),
    slip('억지 효과 없어도 ○', 's04_076+0.4', 960, 640, { size: 30 }),
    slip('비용 더 들어도 ○', 's04_077+0.2', 960, 720, { size: 30 }),
    card('그게 정의이기 때문에', 's04_078+0.2', 960, 120, { size: 34, bg: '#E2EAF4' }),
  ] });
  panel({ at: 's04_080', w: 'wide', bg: 'map', cam: [['s04_080', 1.25, [610, 520]]], items: [
    txt('찬성론이 딛고 선 조건', 's04_080+0.3', 610, 140, { size: 36 }),
    ...[['적법한 절차', 470, 380], ['충분한 방어권', 760, 390], ['믿을 수 있는 사실 판단', 470, 640], ['오류를 바로잡을 구제 절차', 760, 650]].map(([l, x, y], i) => pin(at('s04_081', .3 + i * 1.1), x, y, { color: 'navy', s: .42, label: l, ly: 52, size: 22 })),
    stamp('오류 가능성 0 아님', 's04_082+1.5', 610, 820, { size: 30, rot: -6 }),
  ] });
  panel({ at: 's04_083', w: 'wide', bg: 'paper', col: '#E9E1CE', items: [
    card(['방화범의 집을', '불태우지 않는다'], 's04_084', 520, 300, { size: 38 }),
    card(['폭행범에게 같은 상처를', '입히지 않는다'], 's04_085', 1400, 300, { size: 38 }),
    card(['그런데 살인에는', '왜 같은 결과가 필요할까?'], 's04_086', 960, 640, { size: 42, bg: '#F3DFD9' }),
  ] });
  panel({ at: 's04_087', w: 'narrow', bg: 'paper', col: '#EFE6CF', items: [
    card('엄중한 처벌 필요 ○', 's04_087', 960, 180, { size: 34 }),
    txt('↓ ?', 's04_088', 960, 300, { size: 60 }),
    card('"그러니까 사형"', 's04_088+0.6', 960, 420, { size: 38 }),
    slip(['사형만이 유일한', '비례적 형벌이라는 논증'], 's04_088+2.4', 960, 570, { size: 28 }),
    stamp('가치의 영역', 's04_089+1.0', 960, 760, { size: 40 }),
  ] });
  panel({ at: 's04_090', w: 'wide', bg: 'stage', col: '#E4E0D2', items: [
    card(['정의 =', '저지른 만큼 고통받는 것?'], 's04_090', 480, 260, { size: 38 }),
    card(['정의 =', '정당한 한계 안에서 묻는 책임?'], 's04_091', 1440, 260, { size: 38 }),
    pup('citizen', [960, 470], 's04_090', { s: .4, head: 'think', acts: [['s04_090', 'point', [600, 320]], ['s04_091', 'point', [1340, 320]], ['s04_092', 'arms', 'shrug'], ['s04_092', 'head', 'n']] }),
    pup('con', [1600, 560], 's04_092+1.0', { s: .34, enter: 'hopR', head: 'n', acts: [['s04_092$-0.2', 'arms', 'wave']] }),
  ] });
};
