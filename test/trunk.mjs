import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:8765/');
const st = () => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('rrauto:v1')).slots; return JSON.stringify({ car: s.car, ctune: s.ctune, crow: s.crow, ccargo: s.ccargo }); });
const counts = () => p.$$eval('[data-slot]', (e) => ['ctune', 'crow', 'ccargo'].map((k) => k + ' ' + e.filter((x) => x.dataset.slot === k).length).join(', '));
// ancienne saisie : sacs de coffre et porte-bagages dans l'ancienne place unique
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', slots: { car: ['royal_j'], ctune: ['ecu_1', null, null, null, null, 'trunk_2', 'cargo_rack_1'] } })));
await p.reload(); await p.waitForTimeout(400);
console.log('Royal J migré', await st(), '|', await counts(), '| prix', await p.textContent('#sumAssets'));
await p.click('[data-slot="crow"][data-n="1"]'); await p.click('.picker [data-pick="trunk_3"]');
await p.click('[data-slot="crow"][data-n="2"]'); await p.click('.picker [data-pick="trunk_1"]');
await p.click('[data-slot="ccargo"][data-n="1"]');
console.log('choix porte-bagages :', await p.$$eval('.picker [data-pick]', (e) => e.map((x) => x.dataset.pick).filter(Boolean).join(',')));
await p.click('.picker [data-pick="cargo_rack_2"]');
console.log('Royal J rempli', await st(), '| prix', await p.textContent('#sumAssets'));
const plans = await p.$$('.plan'); await plans[2].screenshot({ path: process.argv[2] + '/trunk.png' });
// on change pour la Buletti : 1 sac de coffre, pas de porte-bagages
await p.click('[data-slot="car"][data-n="0"]');
console.log('voitures proposées :', await p.$$eval('.picker [data-pick]', (e) => e.map((x) => x.dataset.pick).filter(Boolean).join(',')));
await p.click('.picker [data-pick="buletti"]');
console.log('Buletti |', await counts(), '| prix', await p.textContent('#sumAssets'), '|', await p.$$eval('.pl-sub', (e) => e.map((x) => x.textContent).filter((t) => /coffre|bagages/.test(t)).join(' / ')));
await b.close();
