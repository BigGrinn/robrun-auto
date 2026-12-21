import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.goto('http://localhost:8765/');
await p.click('#addBtn');
console.log(await p.textContent('.picker h3'), '|', await p.$$eval('.picker [data-pick]', (l) => l.map((x) => x.dataset.pick).join(',')));
await b.close();
