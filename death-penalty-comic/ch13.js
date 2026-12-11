// 13 다음 뉴스 — a printed newspaper and the citizen's checklist
import { pup, bub, slip, card, tag, stamp, pin, txt, fn } from './kit.js';
import * as E from './engine.js';
// a folded newspaper with grey column lines and a blank headline bar
function paper(t0, x, y) {
  return { k: 'fn', t0, draw: (g, t, it) => {
    const u = E.clamp((E.twos(t) - it._t0) / .35, 0, 1); if (u <= 0) return;
    const w = 760, h = 880;
    g.save(); g.translate(x, y - 140 * (1 - E.EASE.back(u))); g.rotate(-3 * E.D2R); E.lift(g, 1 - u);
    g.fillStyle = '#EEE9DC'; g.fillRect(-w / 2, -h / 2, w, h); E.SH(g, false);
    g.fillStyle = E.C.ink; g.textBaseline = 'middle'; E.text(g, '오 늘 의  신 문', 0, -h / 2 + 60, `800 50px ${E.FONT.name}`, 'center');
    g.fillRect(-w / 2 + 30, -h / 2 + 100, w - 60, 4);
    E.text(g, '사형 집행, 다시 논란', 0, -h / 2 + 170, `64px ${E.FONT.bub}`, 'center');
    const r = E.rng(4); g.fillStyle = 'rgba(43,34,25,.35)';
    for (let c = 0; c < 3; c++) for (let k = 0; k < 16; k++) g.fillRect(-w / 2 + 40 + c * 235, -h / 2 + 250 + k * 34, 200 * (k === 15 ? .5 : .85 + r() * .15), 10);
    g.fillStyle = 'rgba(100,80,60,.18)'; g.fillRect(-w / 2 + 40, -h / 2 + 250, 200, 200);
    g.restore();
  } };
}
export default ({ chapter, panel, at, C }) => {
  chapter(13, '다음 뉴스', 's13_001', { kicker: '제 13 장 · 체크리스트' });
  const items = [
    ['존치 이야기? 집행 이야기?', 's13_002'],
    ['여론조사: 질문 · 시기 · 대안 제시', 's13_003'],
    ['사건 직후의 숫자? 긴 흐름?', 's13_004'],
    ['헌법재판 · 법 개정 · 법무부 방침', 's13_005'],
    ['대체 형벌 · 가석방 심사', 's13_006'],
    ['피해자 지원 예산 · 교정시설 안전', 's13_007'],
    ['국제사회의 결의와 움직임', 's13_008'],
  ];
  panel({ at: 's13_001', w: 'wide', bg: 'desk', items: [
    paper('s13_001', 560, 520),
    pup('citizen', [1600, 470], 's13_001+0.8', { s: .36, enter: 'hopR', head: 'think', hold: 'pen', acts: [['s13_009', 'head', 'resolve'], ['s13_009', 'arms', 'hips']] }),
    ...items.map(([s, t], i) => slip(`☐ ${s}`, t, 1180, 150 + i * 105, { size: 28, rot: 0 })),
    ...items.map(([s, t], i) => stamp('✓', at(t, 1.5), 970, 150 + i * 105, { size: 30, tool: false, rot: 0 })),
    card('같은 뉴스가 다르게 읽힌다', 's13_009+0.3', 1180, 900 - 60, { size: 32 }),
  ] });
};
