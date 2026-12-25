import { rise, BEAT } from './type.js'; import { cue } from './subs.js'; // the heading stays on screen for the whole scene, so the remarks are never seen without "an assumption"
export function over(g, t, S) { if (t < 0) return; g.setTransform(1, 0, 0, 1, 0, 0); const o = S.len - .3; rise(g, '바깥에서 본다면', 102, 238, 100, t, .62, { out: o }); rise(g, '가정한 상황입니다', 104, 296, 42, t, .62 + BEAT / 2, { f: 'GothicS', out: o }); }
export const texts = (t, S) => t > .85 && t < S.len - .3 ? [{ id: 'h', text: '바깥에서 본다면', x0: 102, y0: 136, x1: 860, y1: 262 }, { id: 'a', text: '가정한 상황입니다', x0: 104, y0: 258, x1: 460, y1: 306 }] : [];
// dark bricks tumble right behind this line, so it sits on a printed tile like the ones on the desk
export const tile = (t, S) => cue(S, t)?.id === 'i3';
export const events = S => { const m = S.m; return [{ t: .1, type: 'skid', g: .5 }, { t: .62, type: 'tick' }, { t: m.a - .1, type: 'turnall', g: .4 }, { t: m.b - .1, type: 'turnall', g: .4 }, ...[0, 1, 2, 3, 4, 5].map(i => ({ t: m.press + i * .11, type: 'press', i })), { t: m.c + .1, type: 'turnall', g: .7 }, { t: m.coin - .1, type: 'coins', len: 1.3 }]; };
