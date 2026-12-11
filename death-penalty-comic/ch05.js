// 05 반대론 — the same scissors on the land of 반대; one card is left unplayed: 오판
import { pup, bub, slip, card, tag, stamp, pin, txt, fn, SPOT } from './kit.js';
export default ({ chapter, panel, mapop, at, C }) => {
  chapter(5, '반대론', 's05_001', { kicker: '제 5 장 · 반대국의 땅' });

  panel({ at: 's05_001', w: 'wide', bg: 'map', cam: [['s05_001', 1.0, [960, 540]], ['s05_001+2.0', 1.32, [1330, 520], 'io']], items: [
    pup('con', [1330, 470], 's05_001', { s: .3, enter: 'hopR', head: 'n', acts: [
      ['s05_002', 'point', SPOT['무효 곶']], ['s05_003', 'point', SPOT['추세 반도']], ['s05_004', 'point', SPOT['등식 고개']], ['s05_005', 'point', SPOT['교화 들판']], ['s05_006', 'point', SPOT['존엄 산맥']], ['s05_007', 'arms', 'cross'], ['s05_007', 'head', 'fluster']] }),
    slip('예방 효과 없다', 's05_002', 1230, 850, { size: 26 }),
    slip('세계적 추세다', 's05_003', 1600, 250, { size: 26 }),
    slip('국가의 살인이다', 's05_004', 1290, 200, { size: 26 }),
    slip('누구나 교화될 수 있다', 's05_005', 1600, 740, { size: 26 }),
    slip('생명은 절대적으로 존엄', 's05_006', 1370, 600, { size: 26 }),
    pup('pro', [720, 520], 's05_007', { s: .28, enter: 'hopL', head: 'think', hold: 'scissors', acts: [['s05_007+0.6', 'point', [1000, 520]]] }),
    bub('같은 가위로!', 's05_007+0.4', 640, 260, { who: 'pro', size: 34 }),
  ] });

  // A · "no deterrent effect" is also an overstatement
  panel({ at: 's05_008', w: 'wide', bg: 'stage', col: '#EBE0EA', items: [
    pup('con', [1500, 470], 's05_008', { s: .44, head: 'n', acts: [['s05_009', 'head', 'think'], ['s05_012', 'head', 'fluster']] }),
    bub('효과 없음!', 's05_008+0.4', 1560, 120, { who: 'con', size: 40, t1: 's05_009' }),
    tag('2012', '같은 검토', 's05_009+0.2', { x: 80, y: 60, size: 66 }),
    card(['입증되지 않았다', '(효과가 있다고)'], 's05_011', 520, 330, { size: 36, bg: '#E2EAF4' }),
    txt('≠', 's05_011+1.2', 860, 330, { size: 80 }),
    card(['없다고 입증됐다', '(효과가 없다고)'], 's05_011+1.6', 1180, 330, { size: 36, bg: '#F1E2EC' }),
    slip(['"있다" 단정 = 과장', '"전혀 없다" 단정 = 과장'], 's05_012+0.6', 840, 600, { size: 36 }),
    card(['무기징역보다 더 막는지는', '아직 입증되지 않았다'], 's05_013+1.6', 840, 800, { size: 34 }),
  ] });
  panel({ at: 's05_014', w: 'narrow', bg: 'paper', col: '#EEE4D6', items: [
    pup('citizen', [960, 400], 's05_014', { s: .38, head: 'think', acts: [['s05_015', 'head', 'wow'], ['s05_016', 'head', 'n']] }),
    bub(['효과가 확인되면', '찬성할 건가요?'], 's05_015', 960, 100, { who: 'citizen', size: 34 }),
    card(['아니라면', '진짜 이유가 아니다'], 's05_016', 960, 760, { size: 32 }),
  ] });
  panel({ at: 's05_017', w: 'wide', bg: 'map', cam: [['s05_017', 1.35, [1150, 650]]], items: [
    card(['효과가 불확실한데 되돌릴 수 없는 수단이라면', '→ 더 높은 입증 기준'], 's05_018', 1150, 360, { size: 28, bg: '#F1E2EC' }),
    stamp('과장', 's05_012+1', 1230, 760, { size: 40, tool: false }),
  ] });
  mapop({ k: 'cut', region: '무효 곶', t0: 's05_017+0.4', d: 1.6 });

  // B · the world trend
  panel({ at: 's05_019', w: 'wide', bg: 'paper', col: '#E8E3D2', items: [
    ...['폐지한 나라', '계속 집행하는 나라', '오래 멈춘 나라'].map((s, i) => card(s, at('s05_020', .5 + i * 1.6), 420 + i * 540, 260, { size: 36, bg: ['#EBDDEA', '#DCE4F2', '#ECE4D2'][i] })),
    card(['많은 나라의 선택', '≠ 도덕적으로 옳다는 증명'], 's05_021+0.4', 960, 480, { size: 40 }),
    ...['사법 신뢰도', '범죄 구조', '교정시설', '정치 체제'].map((s, i) => slip(s, at('s05_022', .8 + i * .9), 420 + i * 360, 690, { size: 32 })),
  ] });
  panel({ at: 's05_023', w: 'wide', bg: 'map', cam: [['s05_023', 1.3, [1450, 420]]], items: [
    pup('citizen', [1250, 360], 's05_023', { s: .26, enter: 'pop', head: 'think' }),
    bub(['세계가 다시 도입하면', '찬성?'], 's05_023+0.3', 1250, 150, { who: 'citizen', size: 28 }),
    stamp('보조 근거', 's05_024+1.2', 1600, 520, { size: 34, tool: false }),
  ] });
  mapop({ k: 'tear', region: '추세 반도', t0: 's05_024+0.4' });

  // C · "the State killing is murder"
  panel({ at: 's05_025', w: 'wide', bg: 'stage', col: '#E6E1D8', items: [
    pup('con', [300, 470], 's05_025', { s: .4, head: 'angry', acts: [['s05_025', 'arms', 'fist'], ['s05_026', 'head', 'fluster'], ['s05_026', 'arms', 'rest']] }),
    card('국가가 죽이면 = 살인', 's05_025+0.4', 960, 120, { size: 40 }),
    card(['징역형', '→ 불법 감금?'], 's05_026+0.6', 760, 330, { size: 36 }), stamp('아니다', 's05_026+2.0', 820, 380, { size: 34 }),
    card(['세금', '→ 절도?'], 's05_027+0.3', 1300, 330, { size: 36 }), stamp('아니다', 's05_027+1.6', 1360, 380, { size: 34 }),
    ...['법적 권한', '공적인 목적', '적법한 절차'].map((s, i) => slip(s, at('s05_028', 1.2 + i * .9), 640 + i * 340, 570, { size: 32 })),
    slip('그래도 자동으로 정당해지진 않는다', 's05_029+0.4', 980, 700, { size: 30 }),
  ] });
  panel({ at: 's05_030', w: 'wide', bg: 'map', cam: [['s05_030', 1.4, [1330, 380]]], items: [
    card(['강제력 그 자체가 문제인가,', '생명을 빼앗는 강제력만 문제인가'], 's05_031', 1330, 200, { size: 26 }),
  ] });
  mapop({ k: 'peel', region: '등식 고개', t0: 's05_030+0.8' });

  // D · rehabilitation
  panel({ at: 's05_032', w: 'wide', bg: 'stage', col: '#E3E5DA', items: [
    card(['교화될', '가능성'], 's05_032+0.3', 380, 280, { size: 44, bg: '#F1E2EC' }),
    txt('있다 ≠ 충분히 높다', 's05_033+0.3', 960, 220, { size: 40 }),
    txt('반성했다 ≠ 재범 위험 0', 's05_034+0.2', 960, 320, { size: 40 }),
    ...['교화됐나?', '돌아와도 되나?', '과거의 책임은?'].map((s, i) => slip(s, at('s05_035', .8 + i * 1.1), 560 + i * 400, 470, { size: 34 })),
    card(['실패하면 위험은 누가?', '앞으로의 피해자 · 교정시설 직원'], 's05_037', 960, 680, { size: 34, bg: '#F3DFD9' }),
    pup('con', [1650, 520], 's05_036', { s: .34, enter: 'pop', head: 'think' }),
  ] });
  panel({ at: 's05_038', w: 'narrow', bg: 'map', cam: [['s05_038', 1.8, [1560, 640]]], items: [
    stamp('답해야 할 숙제', 's05_038+1.4', 1560, 720, { size: 28, tool: false }),
  ] });
  mapop({ k: 'peel', region: '교화 들판', t0: 's05_038+0.8' });

  // E · the absolute dignity of life
  panel({ at: 's05_039', w: 'wide', bg: 'paper', col: '#ECE4D4', items: [
    card('생명은 절대적으로 존엄하다', 's05_039+0.3', 960, 140, { size: 44, bg: '#F1E2EC' }),
    txt('분명 중요하다. 다만 "언제나 모든 가치보다 앞선다"는 또 하나의 철학적 주장', 's05_041', 960, 280, { size: 30 }),
    slip(['국가가 제한적으로 허용하는 경우', '정당방위 · 전쟁'], 's05_042+0.4', 520, 440, { size: 32 }),
    pup('con', [1500, 560], 's05_043', { s: .36, enter: 'pop', head: 'angry', acts: [['s05_044', 'arms', 'present'], ['s05_045', 'head', 'n']] }),
    bub(['눈앞의 위협을 멈추는 것 ≠', '갇힌 사람을 처벌로 죽이는 것'], 's05_044+0.3', 1240, 450, { who: 'con', size: 30 }),
    card(['왜 처벌을 목적으로 생명을 빼앗는 일만은', '특별히 허용될 수 없는가'], 's05_046', 820, 760, { size: 34 }),
  ] });
  mapop({ k: 'peel', region: '존엄 산맥', t0: 's05_046+0.6', dx: -40, dy: 30 });

  // F · many pieces gone; one card left
  panel({ at: 's05_047', w: 'wide', bg: 'map', cam: [['s05_047', 1.0, [960, 540]], ['s05_049-0.3', 1.0, [960, 540]], ['s05_049+0.6', 1.7, [1110, 520], 'io']], items: [
    pup('con', [1430, 470], 's05_047', { s: .28, enter: 'pop', head: 'fluster', acts: [['s05_048', 'head', 'think'], ['s05_048+1.4', 'head', 'n']] }),
    pup('pro', [560, 520], 's05_047', { s: .28, enter: 'pop', head: 'fluster', acts: [['s05_048', 'head', 'think']] }),
    slip('아직 꺼내지 않은 카드', 's05_048+0.4', 1430, 180, { size: 30 }),
  ] });
  mapop({ k: 'glow', region: '오판 해안', t0: 's05_049' });
};
