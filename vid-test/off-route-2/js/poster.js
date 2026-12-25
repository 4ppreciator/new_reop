// The poster (not part of the film): a gantry over the road, the letters on it, two of them leaving the line. ?page=poster; tools/poster.mjs renders its brick layer first (?page=poster3d).
import { front, W, H } from './cam.js'; import { sheet, finish, mk, tx, K } from './type.js';
export const CAM = front({ x: 0, w: 66, fy: 800, d: 72, h: 13 });
export async function page() {
  await Promise.all(['GothicBk', 'GothicS'].map(f => document.fonts.load(`40px ${f}`, '한국은행₩0A'))); const cv = mk(); document.getElementById('stage').appendChild(cv); const g = cv.getContext('2d', { alpha: false });
  sheet(g, CAM); const f = await createImageBitmap(await (await fetch('out/poster3d.png')).blob()); g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(f, 0, 0);
  tx(g, '한국은행 세종 이전, 왜 문제일까요?', 96, 1004, 108, K); finish(g); window.render = () => {}; window.DUR = 1; window.READY = true;
}
if (new URLSearchParams(location.search).get('page') === 'poster') page().catch(e => { setTimeout(() => { throw e; }); });
