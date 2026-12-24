// 다음 한 줄 · director: which chapter is on, how one becomes the next, the ledger strip on top
import { clamp, seg, ss, eo, eio, ei, back } from '/core/lib.js';
import { loadFonts } from './dot.js';
import { SEC, ORDER, DUR, K, at, secOf, SUBS } from './timeline.js';
import { drawStrip, SY } from './strip.js';
import { EV } from './cues.js';
const cv = document.getElementById('c'), g = cv.getContext('2d'), Q = new URLSearchParams(location.search);
const FILES = { S0: 's0_cover', S1: 's1_woodcut', S2: 's2_crayon', S3: 's3_cel', S4: 's4_blueprint', S5: 's5_bauhaus', S6: 's6_pixel', S7: 's7_montage', S8: 's8_drawer', S9: 's9_firefly', S10: 's10_next' };
const CH = {}, buf = {};
const load = async id => CH[id] ??= await (async () => { const m = await import(`./chapters/${FILES[id]}.js`); if (m.init) await m.init(); return m; })();
const layer = id => buf[id] ??= (() => { const c = document.createElement('canvas'); c.width = 1920; c.height = 1080; return c.getContext('2d'); })();
await loadFonts();

// transitions that are a line feed: the page moves up one row, landing on the downbeat
const FEED = new Set(['S2', 'S4']), FD = 8 / 24;
async function pic(id, t, G) { const m = await load(id); G.save(); G.setTransform(1, 0, 0, 1, 0, 0); G.globalAlpha = 1; G.globalCompositeOperation = 'source-over'; await m.draw(G, t); G.restore(); }

window.DUR = DUR;
window.render = async t => {
  t = Math.round(t * 24) / 24; const id = secOf(t), next = ORDER[ORDER.indexOf(id) + 1];
  if (next && FEED.has(next) && t >= SEC[next].t0 - FD + 1e-6) {
    const u = eio(seg(t, SEC[next].t0 - FD, SEC[next].t0)), A = layer('A'), B = layer('B'), gap = 46, d = u * (SY + gap);
    await pic(id, t, A); await pic(next, SEC[next].t0, B);
    g.fillStyle = '#EFE8D8'; g.fillRect(0, 0, 1920, 1080); g.drawImage(A.canvas, 0, 0, 1920, SY, 0, -d, 1920, SY); g.drawImage(B.canvas, 0, 0, 1920, SY, 0, SY + gap - d, 1920, SY);
    g.fillStyle = 'rgba(94,154,140,.8)'; g.fillRect(0, SY + 14 - d, 1920, 2.5); g.fillRect(0, SY + 30 - d, 1920, 2.5);
  } else await pic(id, t, g);
  const m = CH[id], st = m.strip ? m.strip(t) : {};
  if (st !== false) drawStrip(g, t, { y: t < 1.4 ? (1 - eo(seg(t, .78, 1.12))) * 190 : 0, ...st });
};
window.TEXTS = t => { const m = CH[secOf(t)]; return m && m.texts ? m.texts(t) : []; };
window.EV = EV;
if (Q.get('textonly')) window.render = () => {};
window.READY = true;
