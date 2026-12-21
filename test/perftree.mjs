import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.goto('http://localhost:8765/test/detect.html'); await p.waitForFunction('window.ready');
console.log(await p.evaluate(async () => {
  const V = await import('../js/vision.js'); const { NODES } = await import('../js/data.js');
  const im = new Image(); im.src = 'caps/t20.webp'; await im.decode();
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const T = (f) => { const t = performance.now(); const r = f(); return [Math.round(performance.now() - t), r]; };
  const [a, img] = T(() => x.getImageData(0, 0, c.width, c.height));
  const [b1] = T(() => V.looksLikeTree(img));
  const [b2, fn] = T(() => V.findNodes(img));
  const [b3, cm] = T(() => V.classMap(img));
  const [b4] = T(() => V.fitTree(fn.nodes, NODES));
  const [b5] = T(() => V.findNodes(img, fn.size));
  return { getImageData: a, looksLikeTree: b1, findNodes: b2, classMap: b3, fitTree: b4, findNodesWithSize: b5, size: fn.size, n: fn.nodes.length };
}));
await b.close();
