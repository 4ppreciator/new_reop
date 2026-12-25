// Loads the script and the voice timings once and builds the one timeline that the brick layer and the type layer share.
import { build } from './timeline.js';
const [L, meta] = await Promise.all([fetch('lines.json').then(r => r.json()), fetch('voices/meta.json').then(r => r.ok ? r.json() : {}).catch(() => ({}))]);
export const TL = build(L.lines, meta), byName = Object.fromEntries(TL.scenes.map(s => [s.name, s]));
export const at = T => { let S = TL.scenes[0]; for (const s of TL.scenes) if (T >= s.t0 - 1e-4) S = s; return S; };
