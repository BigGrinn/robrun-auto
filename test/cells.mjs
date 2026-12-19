import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:8765/test/detect.html'); await p.waitForFunction('window.ready');
const out = await p.evaluate(async ([f, cells, zones]) => {
  const v = await import('../js/vision.js'); const o = await import('../js/ocr.js');
  const im = new Image(); im.src = 'caps/' + f; await im.decode();
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const img = x.getImageData(0, 0, c.width, c.height);
  const r = cells.map(([cx, cy]) => [cx, cy, JSON.stringify(v.cellState(img, cx, cy))]);
  for (const z of zones) r.push([z.join(','), (await o.read(c, c.width, c.height, z.slice(0,4), z[4]||'sub')).text]);
  return r;
}, [process.argv[2], JSON.parse(process.argv[3]), JSON.parse(process.argv[4] || '[]')]);
for (const l of out) console.log(l.join(' | '));
await b.close();
