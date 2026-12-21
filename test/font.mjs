import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
await p.addInitScript(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', bank: 157160, research: [], items: {}, containers: [], slots: { car: ['royal_e'] }, growV: 2 })));
await p.goto('http://localhost:8765/'); await p.evaluate(() => document.fonts.ready);
console.log('Inter chargée :', await p.evaluate(() => document.fonts.check('16px Inter')), '| corps :', await p.$eval('body', (e) => getComputedStyle(e).fontFamily.split(',')[0]), '| titres :', await p.$eval('h2', (e) => getComputedStyle(e).fontFamily.split(',')[0]));
await p.screenshot({ path: '/tmp/claude-0/s/804756647568/scratchpad/font.png' });
await b.close();
