import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'small_house', items: { plot_2: 1, royal_e: 1 }, research: [], containers: [], slots: {} })));
await p.goto('http://localhost:8765/');
console.log('compté', await p.textContent('#counted'), '| biens', await p.textContent('#sumAssets'), '→', await p.textContent('#sumAssetsCounted'), '| peine', await p.textContent('#years'));
await b.close();
