import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
p.on('console', (m) => { if (/cargaison|structure|titre/.test(m.text())) console.log('  ', m.text()); }); p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:8765/test/detect.html'); await p.waitForFunction('window.ready');
for (const f of process.argv.slice(2)) { const r = await p.evaluate((f) => run('caps/' + f), f); console.log(f.padEnd(16), r.screen, JSON.stringify(r.findings)); }
await b.close();
