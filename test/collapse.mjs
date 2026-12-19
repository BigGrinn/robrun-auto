import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:8765/');
await p.evaluate(() => { localStorage.removeItem('rrauto:open-panels'); localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', slots: { car: ['royal_e'], ctune: ['ecu_1'] } })); });
await p.reload(); await p.waitForTimeout(400);
const veh = () => p.$$eval('.plan', (pl) => pl.filter((x) => /^Véhicule/.test(x.querySelector('.pl-title').textContent)).map((x) =>
  (x.classList.contains('collapsed') ? 'réduit' : 'ouvert') + ' · ' + x.querySelector('.pl-tog').textContent + ' · cases visibles ' + [...x.querySelectorAll('.sl')].filter((s) => s.offsetParent).length + ' · « ' + x.querySelector('.pl-sum').textContent + ' »')[0]);
console.log('départ   :', await veh());
await p.click('.plan:has(.pl-title:text-matches("^Véhicule")) .pl-tog');
console.log('ouvert   :', await veh());
await p.click('[data-slot="car"][data-n="0"]'); await p.click('.picker [data-pick="royal_j"]');
console.log('Royal J  :', await veh());
await p.reload(); await p.waitForTimeout(400);
console.log('rechargé :', await veh());
await p.click('.plan:has(.pl-title:text-matches("^Véhicule")) .pl-tog');
console.log('refermé  :', await veh());
await b.close();
