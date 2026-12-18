import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 1000 } });
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => m.type() === 'error' && console.log('CONSOLE', m.text()));
await p.goto('http://localhost:8765/');
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ authority: 234, research: [0,1,2,3,4,33,34,35,36,38,39,40,171,172,79,82,90,91,102,103,113,50,51,52,53,59,60,121,122,140,141,142,160,9,10,11,12,13] })));
await p.reload(); await p.waitForTimeout(800);
const t = await p.$('#tree'); await t.scrollIntoViewIfNeeded();
await t.screenshot({ path: process.argv[2] + '/tv1.png' });
// zoom + survol
const bx = await t.boundingBox();
await p.mouse.move(bx.x + bx.width * 0.3, bx.y + bx.height * 0.3);
for (let k = 0; k < 2; k++) await p.mouse.wheel(0, -200);
await p.waitForTimeout(200);
const n = await p.$('.tn[data-i="36"]'); const nb = await n.boundingBox();
if (nb) await p.mouse.move(nb.x + 20, nb.y + 20);
await p.waitForTimeout(200);
await t.screenshot({ path: process.argv[2] + '/tv2.png' });
await b.close();
