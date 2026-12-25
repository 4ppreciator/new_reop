// Cold open on the desk: the bank is picked up like a toy.
import { frame, pill } from './toy.js';
export async function draw(g, t, S) { await frame(g, Math.min(Math.round(S.len * 24) - 1, Math.floor(t * 24 + 1e-6))); pill(g, S, t); }
export const texts = (t, S) => t > S.m.a4 + .05 && t < S.m.cutE ? [{ id: 'phone', text: '경로를 이탈했습니다', x0: 700, y0: 300, x1: 1500, y1: 470, pass: true }] : [];
export const events = S => { const { m } = S; return [{ t: .02, type: 'dingdong' }, { t: m.shadow, type: 'servo', len: m.grab - m.shadow }, { t: m.grab, type: 'grab' }, { t: m.pop, type: 'brickpop' }, ...[0, 1, 2, 3, 4, 5].map(i => ({ t: m.pop + .34 + i * .07, type: 'chip', n: i })), { t: m.swing, type: 'swish' }, { t: m.drop, type: 'brickdrop' }, { t: m.go, type: 'gearup' }, { t: m.a4 - .28, type: 'offroute' }, { t: m.a5, type: 'shrug' }, { t: m.launch, type: 'peel', len: S.len - m.launch }]; };
