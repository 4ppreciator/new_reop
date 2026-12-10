// Export the burned-in caption chunks as cues for srt.py: node tools_capcues.mjs <project> <out.json>
import fs from 'fs';
const LIB = process.env.LIB || '/root/lemo-opuscar';
const { openDemo, closeServer } = await import(LIB + '/core/render/page.mjs');
const { browser, page } = await openDemo(process.argv[2], { w: 1920, h: 1080, gl: false });
const cues = await page.evaluate(() => CAPS.flatMap(c => c.chunks.map(k => ({ t0: k.t0, t1: k.t1, text: k.text }))));
fs.writeFileSync(process.argv[3], JSON.stringify(cues, null, 0));
console.log('cues', cues.length);
await browser.close(); closeServer();
