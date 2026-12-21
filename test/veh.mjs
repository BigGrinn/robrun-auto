import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 1300 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:8765/');
// ancienne sauvegarde : une voiture dans la maison avec 2 améliorations + une 2e voiture dans les biens
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', items: { royal_j: 1, plot_1: 1 }, research: [], containers: [], slots: { car: ['royal_e'], ctune: ['ecu_1', 'turbo_1'], crow: ['trunk_1'] }, growV: 2 })));
await p.reload();
const state = () => p.evaluate(() => { const o = JSON.parse(localStorage.getItem('rrauto:v1')); return JSON.stringify({ items: o.items, car: o.slots.car, ctune: o.slots.ctune, crow: o.slots.crow, ccargo: o.slots.ccargo }); });
console.log('chargé  ', await state(), '| compté', await p.textContent('#counted'));
console.log('voitures affichées :', await p.$$eval('#vehicles .veh-car', (l) => l.map((x) => x.querySelector('b')?.textContent || 'vide').join(' / ')));
// améliorations de la 2e voiture : calculateur moteur
const T = await p.evaluate(async () => (await import('./js/houseview.js')).TUNE_TYPES.length);
await p.click(`#vehicles [data-slot="ctune"][data-n="${T}"]`);
await p.click('.picker [data-pick="ecu_3"]');
// 3e voiture
await p.click('#vehicles .veh-car.empty [data-slot="car"]');
await p.click('.picker [data-pick="buletti"]');
console.log('après   ', await state(), '| compté', await p.textContent('#counted'));
// retirer la 1re voiture : ses améliorations partent
await p.click('#vehicles [data-slot="car"][data-n="0"]');
await p.click('.picker .pk-clear');
console.log('retirée ', await state(), '| compté', await p.textContent('#counted'));
console.log('panneau Véhicule dans la base :', await p.$$eval('.plan .pl-title', (l) => l.some((x) => /Véhicule/.test(x.textContent))));
await (await p.$('#vehicles')).screenshot({ path: '/tmp/claude-0/s/804756647568/scratchpad/veh.png' });
await b.close();
