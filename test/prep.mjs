import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
await p.goto('http://localhost:8765/test/ocr.html'); await p.waitForFunction('window.ready');
for (const [f,z,k] of process.argv.slice(2).map(a=>a.split(':'))) {
  const u = await p.evaluate(async ([f,z,k]) => { const im = await loadEl('caps/'+f); return O.prepare(im, im.naturalWidth, im.naturalHeight, ZONES[z], k).toDataURL(); }, [f,z,k]);
  fs.writeFileSync(`/tmp/claude-0/s/804756647568/scratchpad/prep_${f}_${z}.png`, Buffer.from(u.split(',')[1],'base64'));
}
await b.close();
