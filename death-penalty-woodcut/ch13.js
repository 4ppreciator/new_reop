// 13 다음 뉴스 — a carved newspaper and seven knife ticks
import { chapTitle, cut, rel, seal, label, fig, ln, arrow, hole, sweep, gouge, solid, glow } from './common.js';
import * as WC from './engine/index.js';

export default function ({ plate, ritual, chapter, PW, PH }) {
  chapter(13, '다음 뉴스', 's13_001');
  ritual({ at: 's13_001-5.0', title: chapTitle(13, '다음 뉴스') });
  const CK = ['존치인가, 집행인가', '질문 문구 · 조사 시점 · 대안 제시', '사건 직후의 숫자인가, 긴 흐름인가', '헌법재판 · 법 개정 · 법무부 방침', '대체 형벌과 가석방 심사', '피해자 지원 예산 · 교정시설 안전', '국제사회의 결의와 움직임'];
  plate({
    at: 's13_001', cam: { from: { x: 520, y: PH / 2, z: 1.15 }, to: { x: PW / 2, y: PH / 2, z: 1 }, t0: 's13_002', t1: 's13_002+1.5' },
    items: [
      { k: 'sheet', x: 90, y: 40, w: 640, h: 760, title: '뉴 스', rows: 13, t0: 's13_001', dur: 1.2, signLabel: '' },
      { k: 'ink', box: [150, 170, 670, 250], t0: 's13_001+1.2' },
      label('사형 집행, 다시 논란', 410, 228, 40, 's13_001+1.3', { color: '#fff', font: '"Song Myung"' }),
      ...CK.map((s, i) => {
        const y = 140 + i * 100, t = `s13_00${2 + i}`;
        return [
          ln([[810, y - 50], [870, y - 50], [870, y + 10], [810, y + 10], [810, y - 50]], null, { w: 3, kind: 'k' }),
          ln([[818, y - 22], [836, y], [866, y - 52]], t, { w: 9, kind: 'v', dur: .25, seed: 700 + i }),
          cut(s, 900, y, 38, t + '+0.2', { align: 'left' }),
        ];
      }).flat(),
    ],
  });
  plate({
    at: 's13_009', push: .04,
    items: [cut('같은 뉴스가, 다르게 읽힌다', PW / 2, 440, 90, 's13_009', { dur: 1.2 })],
  });
}
