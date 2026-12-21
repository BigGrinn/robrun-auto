import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.goto('http://localhost:8765/test/detect.html'); await p.waitForFunction('window.ready');
await p.evaluate(() => { window.DEBUG_OCR = false; });
for (const f of process.argv.slice(2)) {
  const r = await p.evaluate(async (f) => {
    const im = new Image(); im.src = 'caps/' + f; await im.decode();
    const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
    const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
    const { analyze } = await import('../js/detect.js');
    const t = [];
    for (let k = 0; k < 3; k++) { const t0 = performance.now(); const img = x.getImageData(0, 0, c.width, c.height); const res = await analyze(c, img); t.push(Math.round(performance.now() - t0)); if (k === 2) t.push(res.screen); }
    return t;
  }, f);
  console.log(f.padEnd(16), r.join(' | '));
}
await b.close();
