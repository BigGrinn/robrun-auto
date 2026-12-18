import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const cases = [['5.webp','panelTitle','text'],['5.webp','panelAmount','money'],['3.webp','panelTitle','text'],['9.webp','panelTitle','text'],['6.webp','panelTitle','text'],['8.webp','panelTitle','text'],['4.webp','panelTitle','text'],['11.webp','panelTitle','text'],['2.webp','launderTitle','text'],['2.webp','bank','money'],['1.webp','launderCash','money'],['2.webp','launderCash','money'],['16.webp','authTitle','text'],['16.webp','authValue','money'],['5.webp','authTitle','text']];
const b = await chromium.launch(); const p = await b.newPage();
p.on('console', m => console.log('[page]', m.text())); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('http://localhost:8765/test/ocr.html'); await p.waitForFunction('window.ready');
for (const [f, z, k] of cases) {
  const t0 = Date.now();
  const r = await p.evaluate(async ([f, z, k]) => { const im = await loadEl('caps/' + f); return O.read(im, im.naturalWidth, im.naturalHeight, ZONES[z], k); }, [f, z, k]);
  console.log(f.padEnd(8), z.padEnd(12), JSON.stringify(r.text), Math.round(r.conf), (Date.now()-t0)+'ms');
}
await b.close();
