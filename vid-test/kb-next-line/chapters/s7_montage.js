// S7 · thirty-two beats at 180: 2008 brick, 2019 glass, 2022 neon, and the page that has to write it all down.
import { K, SEC } from '../timeline.js';
const PARTS = [[K.brick, 's7a_brick'], [K.glass, 's7b_glass'], [K.neon, 's7c_neon'], [K.page, 's7d_page']], M = {};
const part = async f => M[f] ??= await (async () => { const m = await import(`./${f}.js`); if (m.init) await m.init(); return m; })();
const which = t => { let k = 0; PARTS.forEach(([a], i) => { if (t >= a - 1e-6) k = i; }); return PARTS[k][1]; };
export const file = which;
export async function draw(g, t) { const m = await part(which(t)); await m.draw(g, t); }
export const strip = t => { const m = M[which(t)]; return m && m.strip ? m.strip(t) : {}; };
