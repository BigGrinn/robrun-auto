import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
p.on('console', m => console.log('  ', m.text())); p.on('pageerror', e => console.log('ERR', e.message));
await p.goto('http://localhost:8765/test/detect.html'); await p.waitForFunction('window.ready');
const files = fs.readdirSync('test/caps').sort((a, b) => parseInt(a) - parseInt(b));
for (const f of files) { const t = Date.now(); const r = await p.evaluate((f) => run('caps/' + f), f); console.log(f.padEnd(8), (Date.now() - t + 'ms').padEnd(7), r.screen, JSON.stringify(r.findings)); }
await b.close();
