import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.goto('http://localhost:8765/test/detect.html'); await p.waitForFunction('window.ready');
for (const f of process.argv.slice(2)) console.log(f, JSON.stringify(await p.evaluate(async (f) => {
  const v = await import('../js/vision.js'); const im = new Image(); im.src = 'caps/' + f; await im.decode();
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d'); x.drawImage(im, 0, 0); return v.panelTransform(x.getImageData(0, 0, c.width, c.height));
}, f)));
await b.close();
