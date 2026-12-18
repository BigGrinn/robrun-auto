import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:8765/');
const state = () => p.evaluate(() => { const o = JSON.parse(localStorage.getItem('rrauto:v1')); return JSON.stringify({ car: o.slots.car, ctune: o.slots.ctune, items: o.items }); });
// ancienne saisie : voiture + améliorations dans la liste des biens
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', items: { royal_e: 1, ecu_2: 1, ecu_3: 1, trunk_1: 1 } })));
await p.reload(); await p.waitForTimeout(500);
console.log('migré', await state(), '| prix', await p.textContent('#sumAssets'));
await p.click('.gt-tog[data-ct]');
console.log('types :', await p.$$eval('.ct-name', (e) => e.map((x) => x.textContent).join(' | ')));
await p.click('[data-ctune="1:turbo_2"]');   // kit turbo III
await p.click('[data-ctune="0:ecu_1"]');     // calculateur : passe de II à I
await p.click('[data-ctune="5:trunk_1"]');   // re-clic : retire les sacs de coffre
console.log('après', await state(), '| prix', await p.textContent('#sumAssets'));
const plans = await p.$$('.plan'); await plans[1].screenshot({ path: process.argv[2] + '/tune.png' });
// retirer la voiture : les améliorations ne comptent plus
await p.click('[data-slot="car"][data-n="0"]'); await p.click('.picker [data-pick=""]');
console.log('sans voiture | prix', await p.textContent('#sumAssets'));
await b.close();
