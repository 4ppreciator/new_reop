// 06 되돌릴 수 없음 — the dark page: 4.1%, one in twenty-four, the paper that cannot be glued back. No jokes, no comic sounds.
import { pup, bub, slip, card, tag, stamp, pin, txt, fn } from './kit.js';
import * as E from './engine.js';
const DK = '#2E3340', INK2 = '#E9E1CF';
const dslip = (text, t0, x, y, o = {}) => slip(text, t0, x, y, { bg: '#D9D4C6', ...o });
// twenty-four pins in a grid; one of them turns pale
function pins24(t0, hiAfter, cx, cy) {
  return { k: 'fn', t0, draw: (g, t, it) => {
    const tq = E.twos(t);
    for (let i = 0; i < 24; i++) {
      const c = i % 8, r = Math.floor(i / 8), x = cx + (c - 3.5) * 120, y = cy + (r - 1) * 150, u = E.clamp((tq - it._t0 - i * .035) / .22, 0, 1);
      if (u <= 0) continue;
      const on = i === 21 && tq >= it._t0 + hiAfter, name = on ? 'pinCream' : 'pinNavy';
      g.save(); E.lift(g, 1 - u); E.put(g, 'props', E.PROP[name].id, [E.PROP[name].grip[0], 568], [x, y - 260 * (1 - E.EASE.i(u))], -.1, .42); g.restore();
      if (on) { g.save(); g.strokeStyle = 'rgba(233,225,207,.8)'; g.lineWidth = 3; g.beginPath(); g.arc(x, y - 40, 74, 0, Math.PI * 2); g.stroke(); g.restore(); }
    }
  } };
}
// a card torn in two: can't be glued back
function torn(t0, x, y, label) {
  return { k: 'fn', t0, draw: (g, t, it) => {
    const u = E.clamp((E.twos(t) - it._t0) / .6, 0, 1); if (u <= 0) return;
    const w = 520, h = 300, gap = 40 * E.EASE.o(u), r = E.rng(3), jag = []; for (let k = 0; k <= 12; k++) jag.push([(r() - .5) * 36, -h / 2 + k * h / 12]);
    for (const side of [-1, 1]) {
      g.save(); g.translate(x + side * gap, y + (side > 0 ? 16 * u : 0)); g.rotate(side * 3 * u * E.D2R);
      g.shadowColor = 'rgba(0,0,0,.45)'; g.shadowBlur = 12; g.shadowOffsetX = 6; g.shadowOffsetY = 9;
      g.beginPath(); g.moveTo(side * w / 2, -h / 2); jag.forEach(([jx, jy]) => g.lineTo(jx, jy)); g.lineTo(side * w / 2, h / 2); g.closePath();
      g.fillStyle = '#D9D4C6'; g.fill(); g.shadowColor = 'transparent';
      g.save(); g.clip(); g.fillStyle = E.C.ink; g.textBaseline = 'middle'; E.text(g, label, 0, 0, `800 44px ${E.FONT.name}`, 'center'); g.restore();
      g.restore();
    }
  } };
}
export default ({ chapter, panel, mapop, at, C }) => {
  chapter(6, '되돌릴 수 없음', 's06_001', { kicker: '제 6 장 · 오판' });

  panel({ at: 's06_001', w: 'wide', bg: 'stage', col: '#C9CBCF', floor: '#8E8576', dark: true, items: [
    pup('pro', [700, 470], 's06_001', { s: .42, head: 'n', acts: [['s06_002', 'arms', 'present']] }),
    bub(['명백하게 유죄인 사람만', '사형시키면 되잖아요'], 's06_002+0.2', 800, 120, { who: 'pro', size: 38, t1: 's06_003' }),
    card(['오판은', '틀린 줄 모르기 때문에 일어난다'], 's06_003+0.4', 1350, 330, { size: 36 }),
  ] });

  // 4.1%
  panel({ at: 's06_005', w: 'wide', bg: 'dark', col: DK, items: [
    tag('2014', '미국 · 그로스 연구팀', 's06_006+0.4', { x: 80, y: 60, size: 64 }),
    txt('4.1%', 's06_007+1.6', 960, 360, { font: `700 220px ${E.FONT.num}`, color: INK2 }),
    dslip(['사형 선고 상태로 남는다고 가정할 때', '결국 무죄로 인정될 추정치 (적어도)'], 's06_007+3.2', 960, 600, { size: 32 }),
    txt('백 명 중 네 명 남짓', 's06_008+0.2', 960, 790, { size: 40, color: INK2 }),
  ] });
  panel({ at: 's06_009', w: 'wide', bg: 'dark', col: DK, items: [
    pins24('s06_009+0.15', 1.1, 960, 470),
    txt('스물네 명 중 한 명꼴', 's06_009+1.0', 960, 110, { size: 46, color: INK2 }),
  ] });
  panel({ at: 's06_010', w: 'narrow', bg: 'dark', col: '#353A47', items: [
    txt('그대로 쓰면 안 된다', 's06_010+0.2', 960, 120, { size: 40, color: '#E6A69C' }),
    ...['미국 연구', '특정 가정 아래 추정치', '한국 오판율 아님', '실제 집행 비율 아님'].map((s, i) => dslip(s, at(i < 2 ? 's06_011' : 's06_012', .3 + (i % 2) * 1.4), 960, 270 + i * 120, { size: 30 })),
    card(['오류는', '0이 아니다'], 's06_014+1.2', 960, 790, { size: 40, bg: '#E9E1CF' }),
  ] });

  // certainty
  panel({ at: 's06_015', w: 'wide', bg: 'stage', col: '#C4C6CB', floor: '#8A8274', dark: true, items: [
    card('DNA', 's06_015+0.2', 520, 200, { size: 44 }), card('영상', 's06_015+1.0', 960, 200, { size: 44 }), card('자백', 's06_015+1.8', 1400, 200, { size: 44 }),
    ...['증거 해석', '책임 능력', '공범 관계'].map((s, i) => slip(s, at('s06_016', 1.4 + i * 1.6), 520 + i * 440, 400, { size: 34 })),
    card(['그때도 "확실하다"고 믿었다', '그리고 일부는 뒤집혔다'], 's06_017+0.4', 960, 610, { size: 38 }),
    txt('오늘의 "확실함"은 무엇이 다를까', 's06_018+0.3', 960, 800, { size: 38, color: '#3A3530' }),
  ] });
  panel({ at: 's06_019', w: 'wide', bg: 'stage', col: '#C8C3CA', floor: '#8A8274', dark: true, items: [
    pup('con', [420, 470], 's06_019', { s: .42, head: 'think', acts: [['s06_020', 'head', 'fluster']] }),
    bub(['오판이 문제라면,', '징역형도 마찬가지 아닌가?'], 's06_020', 560, 110, { size: 36, tail: [460, 330] }),
    card(['감옥에서 보낸 30년도', '돌려줄 수 없다'], 's06_021+0.4', 1250, 330, { size: 38 }),
    slip('같은 논리라면 무기징역 · 장기징역도 흔들린다', 's06_022+0.4', 1150, 580, { size: 32 }),
  ] });

  // the strongest form: can the harm be undone?
  panel({ at: 's06_023', w: 'wide', bg: 'dark', col: DK, items: [
    txt('"오판이 있다"가 아니라', 's06_023+0.3', 960, 150, { size: 42, color: '#B8B2A6' }),
    txt('발견했을 때 되돌릴 수 있는가', 's06_024+0.3', 960, 260, { size: 54, color: INK2 }),
    card(['30년 뒤에도', '살아서 걸어 나온다 · 이름을 되찾는다'], 's06_025+0.4', 960, 500, { size: 36, bg: '#E9E1CF' }),
    torn('s06_027+0.3', 960, 790, '그 기회 자체가 없다'),
  ] });
  // one error does not end with one person
  panel({ at: 's06_028', w: 'wide', bg: 'dark', col: '#323745', items: [
    fn('s06_028', (g, t, it) => { const u = E.clamp((t - it._t0) / 2.5, 0, 1); g.save(); g.strokeStyle = 'rgba(233,225,207,.55)'; g.lineWidth = 3; for (let k = 0; k < 4; k++) { const r = 80 + k * 140 * u; g.globalAlpha = Math.max(0, 1 - k * .22) * u; g.beginPath(); g.ellipse(960, 440, r * 1.3, r * .8, 0, 0, Math.PI * 2); g.stroke(); } g.restore(); }),
    dslip('한 번의 오판', 's06_028+0.2', 960, 440, { size: 38 }),
    loopLike('s06_029+0.3'),
  ] });
  panel({ at: 's06_030', w: 'wide', bg: 'stage', col: '#C9C7CC', floor: '#8A8274', dark: true, items: [
    card(['돈 · 자원 · 정보의 차이가', '결과를 바꾼다면'], 's06_031+0.3', 600, 260, { size: 38 }),
    slip('→ 불평등을 되돌릴 수 없게 굳힌다', 's06_031+3.0', 600, 440, { size: 32 }),
    card(['강한 권한은', '운영자가 바뀌면 다르게 쓰인다'], 's06_032+0.3', 1350, 260, { size: 38 }),
    stamp('한국의 정도는 검증 필요', 's06_033+1.0', 960, 680, { size: 40, tool: false, color: '#8E3A33' }),
  ] });

  // the heart of the case against
  panel({ at: 's06_034', w: 'wide', bg: 'map', dark: true, cam: [['s06_034', 1.5, [1110, 520]]], items: [
    card(['오류를 저지를 수 있는 국가에게', '되돌릴 수 없는 생명 박탈의 권한을 줘서는 안 된다'], 's06_035', 1110, 250, { size: 28, bg: '#EDE6D6' }),
    slip('실수를 발견하고 바로잡을 가능성을 남겨 둘 것', 's06_036+0.3', 1110, 760, { size: 26 }),
  ] });
  panel({ at: 's06_037', w: 'wide', bg: 'stage', col: '#CFCBD0', floor: '#8A8274', dark: true, items: [
    card('가해자 책임 부정 ✕', 's06_037+0.2', 560, 220, { size: 38 }), card('피해를 가볍게 봄 ✕', 's06_037+2.0', 1360, 220, { size: 38 }),
    card(['엄중하게 책임을 묻는 것', '≠', '국가에 생명을 빼앗을 권한이 있는가'], 's06_038+0.3', 960, 500, { size: 38 }),
    slip('오판 위험을 낮춰도 남는 질문', 's06_040+0.4', 960, 760, { size: 32 }),
  ] });
  panel({ at: 's06_041', w: 'narrow', bg: 'dark', col: DK, items: [
    pup('con', [960, 420], 's06_041', { s: .38, head: 'think' }),
    card(['국가는 어디까지의 위험을', '감수할 수 있는가'], 's06_042', 960, 760, { size: 30, bg: '#E9E1CF' }),
  ] });
};
// distrust → less cooperation → harder investigations → more errors
function loopLike(t0) {
  const L = ['제도 불신 ↑', '수사 협조 ↓', '수사 어려움', '오류 ↑'];
  return { k: 'fn', t0, draw: (g, t, it) => L.forEach((s, i) => { const a = -Math.PI / 2 + i / 4 * Math.PI * 2, k = E.popIn(E.twos(t), it._t0 + i * 1.3, .2); E.slip(g, s, 960 + Math.cos(a) * 560, 440 + Math.sin(a) * 300, i % 2 ? 2 : -2, k, { size: 32, bg: '#D9D4C6' }); }) };
}
