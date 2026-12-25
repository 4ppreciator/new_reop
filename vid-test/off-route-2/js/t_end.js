import { tx, rise, rule, snap, K, BEAT } from './type.js'; import { X } from './shots.js';
export function under(g, t, S, { wall }) { const m = S.m; wall(X.end); rise(g, '어디로 가느냐보다,', 102, 330, 132, t, m.l1); rise(g, '누가 운전하느냐', 94, 598, 208, t, m.l2); }
export function over(g, t, S) { const m = S.m; g.setTransform(1, 0, 0, 1, 0, 0); rule(g, 102, 922, 1716 * snap(t, m.src, .4), K, 4); rise(g, '자료: 한국은행 설명자료, 한국은행법 제7조, Alesina & Summers (1993)', 102, 972, 34, t, m.src + .2, { f: 'GothicS' }); rise(g, '캐릭터와 대사는 이해를 돕기 위한 각색이고, 투자자의 반응은 가정입니다.', 102, 1020, 34, t, m.src + .3, { f: 'GothicS' }); }
export const nobar = () => true;
export const texts = (t, S) => { const m = S.m, o = []; if (t > m.l1) o.push({ id: 't1', text: '어디로 가느냐보다,', x0: 102, y0: 210, x1: 1200, y1: 370 }); if (t > m.l2) o.push({ id: 't2', text: '누가 운전하느냐', x0: 92, y0: 400, x1: 1640, y1: 650 }); if (t > m.src + .3) o.push({ id: 'src', text: '자료 한국은행 각색 가정', x0: 102, y0: 936, x1: 1500, y1: 1034, pass: true }); return o; };
export const events = S => { const m = S.m; return [{ t: m.l1, type: 'tick' }, { t: m.l2, type: 'thud', i: 0 }, { t: m.dot, type: 'snapin', g: 1.3 }, { t: m.src, type: 'tick' }]; };
