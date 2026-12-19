import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('http://localhost:8765/test/harness.html'); await p.waitForFunction('window.ready');
for (const f of process.argv.slice(2)) {
  const r = await p.evaluate(async (f) => {
    const img = await loadImg('caps/' + f); const t = performance.now();
    const { nodes, size } = V.findNodes(img); const fit = V.fitTree(nodes, NODES);
    return { ms: Math.round(performance.now() - t), size, n: nodes.length, fit: fit && { inl: fit.inliers, sc: +fit.scale.toFixed(3),
      done: fit.matches.filter(m => m.done).map(m => m.node + ':' + NODES[m.node].fr), todo: fit.matches.filter(m => !m.done).length } };
  }, f);
  console.log('==', f, r.ms + 'ms', 'taille', r.size, 'cases', r.n, r.fit ? `ajustées ${r.fit.inl} échelle ${r.fit.sc} non-apprises ${r.fit.todo}` : 'PAS D\'AJUSTEMENT');
  if (r.fit) console.log('   appris:', r.fit.done.join(' | '));
}
await b.close();
