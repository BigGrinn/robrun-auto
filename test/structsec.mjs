import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 1000 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
await p.goto('http://localhost:8765/');
for (const pair of [['car_garage', 'workshop'], ['large_car_garage', 'warehouse'], ['workshop', 'workshop']]) {
  await p.evaluate((pair) => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', research: [], items: {}, containers: [], growV: 2, slots: { struct: pair } })), pair);
  await p.reload();
  console.log(pair.join(' + '), '→', await p.$$eval('.plan', (l) => l.map((x) => x.querySelector('.pl-title').textContent.trim()).filter((t) => !/Parcelle|Plan de la maison|Caravane\]|Système de sécurité \[Caravane/.test(t)).map((t) => t).join(' / ')),
    '|', await p.$$eval('.plan', (l) => l.filter((x) => /Garage|Atelier|Entrepôt/.test(x.querySelector('.pl-title').textContent)).map((x) => [...x.querySelectorAll('.pl-sub')].map((s) => s.textContent.trim() + '=' + s.nextElementSibling.querySelectorAll('.sl').length).join(', ')).join(' ; ')));
}
await b.close();
