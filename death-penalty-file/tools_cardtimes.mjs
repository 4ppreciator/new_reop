const LIB = process.env.LIB || '/root/lemo-opuscar';
const { openDemo, closeServer } = await import(LIB + '/core/render/page.mjs');
const { browser, page } = await openDemo(process.argv[2], { w: 1920, h: 1080, gl: false });
const r = await page.evaluate(() => CARDS.map(c => [c.t0, c.t1, c.spec.chapter || 0]));
if (process.argv[3]) (await import("fs")).writeFileSync(process.argv[3], JSON.stringify(r)); else console.log(JSON.stringify(r));
await browser.close(); closeServer();
