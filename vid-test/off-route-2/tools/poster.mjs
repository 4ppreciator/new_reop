// Renders the poster: LIB=<library> node tools/poster.mjs out.jpg
import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const P = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), { openDemo, closeServer } = await import(path.join(process.env.LIB, 'core/render/page.mjs')), out = path.resolve(process.argv[2] || path.join(P, 'out/poster.jpg')); fs.mkdirSync(path.join(P, 'out'), { recursive: true });
for (const [q, file, o] of [['page=poster3d', path.join(P, 'out/poster3d.png'), { type: 'png', omitBackground: true }], ['page=poster', out, { type: 'jpeg', quality: 93 }]]) { const { browser, page } = await openDemo(P, { q }); await page.waitForFunction(() => window.READY === true, null, { timeout: 120000 }); await page.evaluate(() => window.render(0)); await page.waitForTimeout(200); fs.writeFileSync(file, await page.screenshot(o)); await browser.close(); }
closeServer(); console.log('poster:', out); process.exit(0);
