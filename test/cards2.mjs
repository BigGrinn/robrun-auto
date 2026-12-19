import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const files = ['t22.webp','t23.webp','t24.webp','t25.webp','t30.webp','t31.webp','t32.webp','t33.webp','t34.webp','t35.webp'];
const b = await chromium.launch(); const p = await b.newPage();
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
await p.goto('http://localhost:8765/test/harness.html'); await p.waitForFunction('window.ready');
const out = await p.evaluate(async (files) => {
  const r = {};
  for (const f of files) { const img = await loadImg('caps/' + f); const { nodes } = V.findNodes(img); const fit = V.fitTree(nodes, NODES); if (fit) r[f] = [fit.scale, fit.ox, fit.oy, img.width, img.height]; }
  return r;
}, files);
console.log(JSON.stringify(out));
fs.writeFileSync('/tmp/claude-0/s/804756647568/fits.json', JSON.stringify(out));
await b.close();
