import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
await p.goto('http://localhost:8765/test/harness.html'); await p.waitForFunction('window.ready');
const out = {};
for (const f of process.argv.slice(2)) out[f] = await p.evaluate(async (f) => { const img = await loadImg('caps/' + f); return V.findNodes(img); }, f);
fs.writeFileSync('/tmp/claude-0/s/804756647568/scratchpad/dets.json', JSON.stringify(out)); await b.close();
