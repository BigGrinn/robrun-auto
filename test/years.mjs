import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1200, height: 400 } });
await p.goto('http://localhost:8765/');
await (await p.$('.verdict')).screenshot({ path: '/tmp/claude-0/s/804756647568/scratchpad/years.png' });
console.log(await p.$eval('#years', (e) => getComputedStyle(e).fontFamily + ' | ' + getComputedStyle(e).fontWeight), '==', await p.$eval('#counted', (e) => getComputedStyle(e).fontFamily + ' | ' + getComputedStyle(e).fontWeight));
await b.close();
