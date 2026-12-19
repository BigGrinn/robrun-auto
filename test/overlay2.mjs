import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const [f, out] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage();
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
await p.goto('http://localhost:8765/test/harness.html'); await p.waitForFunction('window.ready');
const [url, info] = await p.evaluate(async (f) => {
  const img = await loadImg('caps/' + f); const t = performance.now();
  const { nodes, size } = V.findNodes(img); const ms = performance.now() - t;
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d');
  x.putImageData(img, 0, 0); x.lineWidth = 2;
  for (const d of nodes) { x.strokeStyle = d.done ? '#0f0' : '#f0f'; x.strokeRect(d.cx - d.size/2, d.cy - d.size/2, d.size, d.size); }
  return [c.toDataURL('image/png'), { n: nodes.length, done: nodes.filter(d=>d.done).length, size, ms: Math.round(ms) }];
}, f);
console.log(f, JSON.stringify(info));
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close();
