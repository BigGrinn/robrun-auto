import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.goto('http://localhost:8765/test/detect.html'); await p.waitForFunction('window.ready');
for (const f of process.argv.slice(2)) console.log(f, await p.evaluate(async (f) => {
  const N = await import('../js/vision.js'), O = await import('./vision_old.js'), { NODES } = await import('../js/data.js');
  const im = new Image(); im.src = 'caps/' + f; await im.decode();
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const img = x.getImageData(0, 0, c.width, c.height);
  const { nodes } = N.findNodes(img);
  let t = performance.now(); const a = O.fitTree(nodes, NODES); const ta = performance.now() - t;
  t = performance.now(); const bb = N.fitTree(nodes, NODES); const tb = performance.now() - t;
  const k = (r) => r ? JSON.stringify(r.matches.map((m) => [m.node, m.done])) + r.err.toFixed(6) : 'null';
  return `identique: ${k(a) === k(bb)} · ancien ${Math.round(ta)} ms → nouveau ${Math.round(tb)} ms`;
}, f));
await b.close();
