// The type layer: paper, grid, one typeface, one signal colour, cubic-bezier(.7,0,.2,1) snaps. No fades anywhere.
import { proj, W, H } from './cam.js'; import { bez, snap } from './shots.js'; import { mulberry, clamp, lerp } from '/core/lib.js';
export const PG = '#EAE9E5', K = '#111111', SIG = '#E30613', L1 = '#D9D7D1', L2 = '#BEBBB4', PP = '#FFFFFF', BLUE = '#0b6fe0', GOLD = '#efb021', NAVY = '#1d3f8f', BEAT = 10 / 24;
export { bez, snap, clamp, lerp, W, H }; export const WALL = -15, PITCH = 95 / 17;
export const mk = (w = W, h = H) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
export function tx(g, s, x, y, px, c = K, o = {}) { g.font = `${px}px ${o.f || 'GothicBk'}`; g.letterSpacing = (o.ls ?? (px >= 90 ? -.03 : -.01)) * px + 'px'; g.textAlign = o.al || 'left'; g.textBaseline = 'alphabetic'; g.fillStyle = c; g.fillText(s, x, y); g.letterSpacing = '0px'; }
export const width = (g, s, px, f = 'GothicBk', ls = px >= 90 ? -.03 : -.01) => { g.font = `${px}px ${f}`; g.letterSpacing = ls * px + 'px'; const w = g.measureText(s).width; g.letterSpacing = '0px'; return w; };
// a line of type slides up out of a slit and lands on the beat; `out` cuts it away upwards the same way
export function rise(g, s, x, y, px, t, land, o = {}) { const u = snap(t, land, o.d || .26), v = o.out ? bez((t - o.out) / .2) : 0; if (u <= 0 || v >= 1) return; const w = width(g, s, px, o.f), l = o.al === 'right' ? x - w : o.al === 'center' ? x - w / 2 : x; g.save(); g.beginPath(); g.rect(l - px * .08, y - px * .98, w + px * .16, px * 1.24); g.clip(); tx(g, s, x, y + (1 - u) * px * 1.22 - v * px * 1.3, px, o.c || K, o); g.restore(); }
export const rule = (g, x, y, w, c = K, h = 4) => { if (w > .5) { g.fillStyle = c; g.fillRect(x, y, w, h); } };
// a big figure that is swapped whole: the new one pushes the old one out of the slot
export function slot(g, list, x, y, px, t, o = {}) { let i = -1; list.forEach(([a], k) => { if (t >= a - .22) i = k; }); if (i < 0) return; const [a, s, c] = list[i], u = snap(t, a, .22), w = o.w || px * .7; g.save(); g.beginPath(); g.rect(x - px * .06, y - px * .86, w, px * 1.0); g.clip(); if (i && u < 1) tx(g, list[i - 1][1], x, y - u * px * .98, px, list[i - 1][2] || K, o); if (s) tx(g, s, x, y + (1 - u) * px * .98, px, c || K, o); g.restore(); }

let gr = null; const grain = () => { if (gr) return gr; gr = mk(); const g = gr.getContext('2d'), R = mulberry(7), n = mk(960, 540), m = n.getContext('2d'), J = m.createImageData(960, 540); for (let i = 0; i < 960 * 540; i++) { const v = 255 - R() * 7; J.data.set([v, v, v, 255], i * 4); } m.putImageData(J, 0, 0); g.imageSmoothingQuality = 'high'; g.drawImage(n, 0, 0, W, H); g.globalCompositeOperation = 'multiply'; const q = g.createRadialGradient(620, 260, 200, 900, 520, 1350); q.addColorStop(0, '#ffffff'); q.addColorStop(.55, '#fbfaf7'); q.addColorStop(1, '#e6e4de'); g.fillStyle = q; g.fillRect(0, 0, W, H); return gr; };
// the stage is one sheet of graph paper, bent up at the back: the grid runs down the wall and out over the floor
export function sheet(g, cam) {
  g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = PG; g.fillRect(0, 0, W, H); const P = proj(cam), cx = cam.p[0], i0 = Math.round(cx / PITCH); g.strokeStyle = L1; g.lineWidth = 1.5; g.beginPath(); const ln = (a, b) => { const q = P.line(a, b, 4); if (q) { g.moveTo(...q[0]); g.lineTo(...q[1]); } };
  for (let i = i0 - 17; i <= i0 + 17; i++) { const x = i * PITCH; ln([x, 60, WALL], [x, 0, WALL]); ln([x, 0, WALL], [x, 0, 60]); } g.stroke();
  g.strokeStyle = '#E2E0DB'; g.beginPath(); for (let z = 0; z <= 13; z++) ln([cx - 110, 0, WALL + z * PITCH], [cx + 110, 0, WALL + z * PITCH]); for (let y = 1; y <= 8; y++) ln([cx - 110, y * PITCH, WALL], [cx + 110, y * PITCH, WALL]); g.stroke();
}
export const finish = (g, k = 1) => { if (k <= 0) return; g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalAlpha = k; g.globalCompositeOperation = 'multiply'; g.drawImage(grain(), 0, 0); g.restore(); };
// put the canvas into the plane z of a station: type is laid out in the px of the station's home view and then moves with the wall
export function plane(g, home, cam, z = WALL + .2) { const k0 = home.f / (home.p[2] - z), k1 = cam.f / (cam.p[2] - z), s = k1 / k0; g.setTransform(s, 0, 0, s, cam.cx + (home.p[0] - cam.p[0]) * k1 - home.cx * s, cam.cy - (home.p[1] - cam.p[1]) * k1 - home.cy * s); return s; }
