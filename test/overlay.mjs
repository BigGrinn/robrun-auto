import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const [f, out] = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage();
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
await p.goto('http://localhost:8765/test/harness.html'); await p.waitForFunction('window.ready');
const url = await p.evaluate(async (f) => {
  const img = await loadImg('caps/' + f);
  const dets = V.detectNodes(img); const fit = V.fitTree(dets, NODES);
  const c = document.createElement('canvas'); c.width = img.width; c.height = img.height; const x = c.getContext('2d');
  x.putImageData(img, 0, 0); x.lineWidth = 2;
  for (const d of dets) { x.strokeStyle = d.done ? '#0f0' : '#f0f'; x.strokeRect(d.cx - d.size/2, d.cy - d.size/2, d.size, d.size); }
  if (fit) { x.fillStyle = '#ff0'; x.font = '10px sans-serif'; for (const n of NODES) { const px = n.x*fit.scale+fit.ox, py = n.y*fit.scale+fit.oy; x.fillRect(px-2,py-2,4,4); } }
  return c.toDataURL('image/png');
}, f);
fs.writeFileSync(out, Buffer.from(url.split(',')[1], 'base64')); await b.close();
