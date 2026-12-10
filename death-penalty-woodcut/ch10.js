// 10 그 서명은 누구의 몫인가 — everyone around one signature; a vessel whose main exit is shut
import { chapTitle, cut, rel, seal, label, fig, ln, arrow, hole, sweep, gouge, solid, glow } from './common.js';
import * as WC from './engine/index.js';
import { clamp, eio } from '/core/lib.js';

export default function ({ plate, ritual, chapter, R, PW, PH }) {
  chapter(10, '그 서명은 누구의 몫인가', 's10_001');
  ritual({ at: 's10_001-5.0', title: chapTitle(10, '그 서명은 누구의 몫인가', { size: 100 }) });
  // a ring of people around the sheet; the camera pulls back as they are named
  const cx = PW / 2, cy = 400, who = [
    ['대통령과 정부', 's10_003'], ['교정시설 직원', 's10_004'], ['확정된 사람과 가족', 's10_005'], ['유족', 's10_006'],
    ['변호인', 's10_007'], ['수사기관과 법원', 's10_008'], ['시민 · 언론 · 국제기구', 's10_009'], ['국제 인권 규범', 's10_010'],
  ];
  const ring = who.flatMap(([s, t], i) => { const a = -Math.PI / 2 + i * Math.PI * 2 / who.length, x = cx + Math.cos(a) * 660, y = cy + Math.sin(a) * 300;
    return [fig(x, y + 70, 120, t, { seed: 150 + i, flip: x < cx ? 1 : -1 }), rel(s, x, y + 120, 28, t + '+0.3', { pad: 12, seed: 150 + i }), ln([[x + (cx - x) * .22, y + (cy - y) * .22 + 10], [x + (cx - x) * .72, y + (cy - y) * .72]], t + '+0.5', { w: 3, kind: 'k', dur: .4, seed: 170 + i })]; });
  plate({
    at: 's10_001', cam: { from: { x: cx, y: cy, z: 2.4 }, to: { x: cx, y: cy + 20, z: .98 }, t0: 's10_002', t1: 's10_009$' },
    items: [
      glow('s10_001', { cx, cy, r: 300, sp: 10 }),
      { k: 'sheet', x: cx - 90, y: cy - 120, w: 180, h: 240, rows: 6, title: '명령서', plate: 1, signGlow: 1, plateAt: -1e9 },
      ...ring,
      seal('근거\n부족', 1600, 120, 's10_011+2.0', 100),
      label('수출 영향?', 1600, 210, 28, 's10_011+0.6', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
    ],
  });
  plate({
    at: 's10_012', push: .04,
    items: [
      rel('결정하는 사람', 470, 360, 70, 's10_013'), cut('≠', PW / 2, 370, 120, 's10_013+1.0'), rel('위험을 짊어지는 사람', 1322, 360, 60, 's10_013+1.4'),
      cut('집행하지 않는 쪽에도 무게가 있다', PW / 2, 640, 46, 's10_014'),
    ],
  });
  // the vessel: in from the top, three ways out; the first is shut, so the level rises
  const V = [620, 230, 560, 470];  // x, y, w, h of the inside
  const level = t => { const a = R('s10_019'), b = R('s10_024$'); return .28 + .55 * eio(clamp((t - a) / (b - a))); };
  plate({
    at: 's10_015', push: .02,
    items: [
      cut('사형 확정자의 수', V[0] + V[2] / 2, 120, 44, 's10_016'),
      { k: 'hole', box: [V[0], V[1], V[0] + V[2], V[1] + V[3]], t0: 's10_016', dur: .7, angle: Math.PI / 2, clean: true },
      { k: 'fn', t0: 's10_016', fn: (m, c, t) => {     // the contents: uncut wood rising, with a carved wave line on top
        if (t < R('s10_016') + .7) return;
        const h = V[3] * level(t), y = V[1] + V[3] - h;
        m.fillStyle = '#000'; m.fillRect(V[0] + 10, y, V[2] - 20, h - 8);
        m.strokeStyle = '#fff'; m.lineWidth = 4; m.beginPath(); for (let x = V[0] + 14; x < V[0] + V[2] - 14; x += 8) m.lineTo(x, y + 14 + 4 * Math.sin(x * .05 + t * 3)); m.stroke();
      } },
      arrow([[V[0] + V[2] / 2, 150], [V[0] + V[2] / 2, 260]], 's10_017', { w: 14, head: 30, dur: .4 }),
      cut('새로 확정', V[0] + V[2] / 2 - 200, 200, 36, 's10_017+0.3'),
      ...[['집행', 330], ['감형 · 사면', 500], ['수용 중 사망', 650]].map(([s, y], i) => [
        arrow([[V[0] + V[2], y], [V[0] + V[2] + 200, y]], `s10_018+${(i * .8).toFixed(1)}`, { w: 14, head: 30, dur: .4, seed: 330 + i }),
        cut(s, V[0] + V[2] + 380, y + 14, 40, `s10_018+${(i * .8 + .2).toFixed(1)}`),
      ]).flat(),
      { k: 'ink', box: [V[0] + V[2] - 4, 300, V[0] + V[2] + 260, 360], t0: 's10_019+0.4' },
      seal('닫힘', V[0] + V[2] + 120, 330, 's10_019+0.6', 90),
      ...['교정 인력', '시설', '의료', '내부 안전'].map((s, i) => rel(s, 310, 280 + i * 120, 38, `s10_022+${(i * .6).toFixed(1)}`, { pad: 16 })),
    ],
  });
  plate({
    at: 's10_024', push: .05,
    items: [
      { k: 'tally', x: 560, y: 220, n: 20, h: 120, t0: 's10_024', dur: 3 },
      rel('멈춰 있는 것도, 공짜가 아닙니다', PW / 2, 600, 66, 's10_025', { dur: 1.2 }),
    ],
  });
}
