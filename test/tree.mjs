import { createRequire } from 'module'; const { chromium } = createRequire('/opt/node22/lib/node_modules/')('playwright');
const files = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage();
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
p.on('console', m => console.log('[page]', m.text()));
await p.goto('http://localhost:8765/test/harness.html'); await p.waitForFunction('window.ready');
for (const f of files) {
  const r = await p.evaluate(async (f) => {
    const img = await loadImg('caps/' + f);
    const dets = V.detectNodes(img); const fit = V.fitTree(dets, NODES);
    return { tree: V.looksLikeTree(img), n: dets.length, done: dets.filter(d=>d.done).length, sizes: dets.slice(0,5).map(d=>d.size), fit: fit && { inl: fit.inliers, sc: fit.scale.toFixed(3), m: fit.matches.map(m => (m.done ? '✔ ' : '· ') + NODES[m.node].fr) } };
  }, f);
  console.log('==', f, JSON.stringify({tree:r.tree,n:r.n,done:r.done,sizes:r.sizes,inl:r.fit?.inl,sc:r.fit?.sc}));
  if (r.fit) console.log(r.fit.m.filter(x=>x.startsWith('✔')).join(' | '));
}
await b.close();
