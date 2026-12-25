// Back on the desk: it hops down by itself and presses home.
import { frame, pill } from './toy.js';
export async function draw(g, t, S, api) { const a = Math.round(api.scene('brick').len * 24), n = Math.round(S.len * 24); await frame(g, a + Math.min(n - 1, Math.floor(t * 24 + 1e-6))); pill(g, S, t); }
export const texts = (t, S) => t > S.m.k6 && t < S.m.wide + .4 ? [{ id: 'phone', text: '목적지: 독립', x0: 1100, y0: 240, x1: 1700, y1: 420, pass: true }] : [];
export const events = S => { const { m } = S; return [{ t: 0, type: 'reversebeep', len: m.stop }, { t: m.stop, type: 'stopclunk' }, { t: m.hop, type: 'hop' }, { t: m.land, type: 'bricksnap' }, { t: m.k5 + .1, type: 'raise' }, { t: m.k6 - .3, type: 'dingdong' }, { t: m.off, type: 'screenoff' }]; };
