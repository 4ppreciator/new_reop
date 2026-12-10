// 07 종신형의 함정 — Vinter 2013; a net thrown wider
import { chapTitle, cut, rel, seal, label, fig, ln, arrow, hole, sweep, gouge, solid, glow, crowd } from './common.js';
import * as WC from './engine/index.js';

function net(cx, top, spread, y1, n, t0, seed) {
  const out = [];
  for (let i = 0; i <= n; i++) { const u = i / n - .5; out.push(ln([[cx + u * 40, top], [cx + u * spread * .55, (top + y1) / 2], [cx + u * spread, y1]], `${t0}+${(i * .05).toFixed(2)}`, { w: 3, kind: 'k', spline: 1, dur: .5, seed: seed + i, gap: [0, 2] })); }
  for (let k = 1; k <= 5; k++) { const yy = top + (y1 - top) * k / 5, half = 20 + (spread / 2 - 20) * (k / 5) ** 1.2, P = []; for (let j = 0; j <= 20; j++) { const u = j / 20 - .5; P.push([cx + u * 2 * half, yy + 22 * Math.cos(u * Math.PI) * (k / 5)]); } out.push(ln(P, `${t0}+${(.5 + k * .12).toFixed(2)}`, { w: 3, kind: 'k', dur: .5, seed: seed + 50 + k, gap: [0, 2] })); }
  return out;
}

export default function ({ plate, ritual, chapter, PW, PH }) {
  chapter(7, '종신형의 함정', 's07_001');
  ritual({ at: 's07_001-5.0', title: chapTitle(7, '종신형의 함정') });
  plate({
    at: 's07_002', push: .04,
    items: [
      rel('“사형 대신 종신형을 선고하면 되잖아요.\n안전도 지키고, 생명도 지키고.”', PW / 2, 280, 56, 's07_002', { dur: 1.4 }),
      cut('여기에도 함정이 있다', PW / 2, 640, 52, 's07_003+1.0'),
    ],
  });
  plate({
    at: 's07_004', push: .03,
    items: [
      cut('2013', PW / 2, 230, 150, 's07_004', { dur: .9 }),
      label('유럽인권재판소 · 빈터 사건', PW / 2, 320, 36, 's07_004+1.0', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
      rel('다시 심사받을 기회가 전혀 없는 종신형은\n인권의 관점에서 문제가 된다', PW / 2, 530, 50, 's07_005', { dur: 1.4 }),
      seal('한국에 직접\n적용 아님', 1600, 720, 's07_006+0.6', 120),
    ],
  });
  plate({
    at: 's07_007', push: .04,
    items: [
      rel('인간은 변할 수 있다', 470, 280, 56, 's07_007'),
      rel('아무리 변해도 돌아올 수 없다', 1322, 280, 52, 's07_008'),
      cut('일관된 걸까요?', PW / 2, 580, 90, 's07_009', { dur: .8 }),
    ],
  });
  // net widening: the new penalty spreads past the people it was meant for
  const people = []; for (let i = 0; i < 17; i++) people.push({ k: 'figcut', x: 150 + i * 93, y: 790, s: 150, t0: `s07_011+${(i * .04).toFixed(2)}`, dur: .3, seed: 260 + i, flip: i % 2 ? 1 : -1 });
  plate({
    at: 's07_010', cam: { from: { x: PW / 2, y: 520, z: 1.25 }, to: { x: PW / 2, y: PH / 2, z: 1 }, t0: 's07_014', t1: 's07_015$' },
    items: [
      rel('가석방 없는 무기징역', PW / 2, 110, 44, 's07_011'),
      ...people,
      ...net(PW / 2, 170, 300, 800, 8, 's07_012', 600).map(it => ({ ...it, until: 's07_014+0.2' })),
      ...net(PW / 2, 170, 1640, 810, 22, 's07_014+0.2', 700),
    ],
  });
  plate({
    at: 's07_015', push: .03,
    items: [
      cut('형벌의 순확대', PW / 2, 330, 130, 's07_015', { dur: 1 }),
      label('더 촘촘한 그물이, 더 넓게 던져진다', PW / 2, 440, 36, 's07_015+1.2', { color: '#fff', font: '"Nanum Myeongjo"', weight: 700 }),
      rel('소수의 사형 위험 대신, 많은 사람의 사회 복귀 가능성', PW / 2, 640, 42, 's07_016'),
    ],
  });
  plate({
    at: 's07_017', push: .04,
    items: [
      glow('s07_017', { cx: 500, cy: 560, r: 480, sp: 16 }),
      fig(500, 790, 330, 's07_017', { pose: 'bow' }),
      ...['늙어가는 수용자', '시설 내부의 안전', '의료 비용'].map((s, i) => cut(s, 1300, 220 + i * 120, 50, `s07_017+${(.6 + i * .9).toFixed(1)}`)),
      cut('나갈 희망이 없는 사람이, 왜 교정에 참여하나', 1200, 680, 38, 's07_018'),
    ],
  });
  plate({
    at: 's07_019', push: .05,
    items: [
      rel('형벌 체계 전체가 더 가혹해진다면,\n그걸 인권의 발전이라고 부를 수 있을까요?', PW / 2, 330, 58, 's07_019', { dur: 1.6 }),
      rel('재검토의 기회', 520, 640, 50, 's07_021+1.0'), cut('≠', PW / 2, 650, 90, 's07_021+1.6'), rel('석방', 1272, 640, 50, 's07_021+1.9'),
    ],
  });
}
