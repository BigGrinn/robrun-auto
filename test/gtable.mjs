import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:8765/');
// ancienne saisie : améliorations et buissons par salle
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', slots: { struct: ['grow_room', 'grow_room'], gtable: ['grow_table', 'grow_table', null, null, null, null, 'grow_table'], gupg: ['fan', 'fan', 'uv_lamp'], gbush: ['bush_mature_3', 'bush_mature_3'] } })));
await p.reload(); await p.waitForTimeout(500);
const slots = () => p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('rrauto:v1')).slots, ['gtable', 'gupg', 'gbush']));
console.log('migré', await slots(), await p.textContent('#sumAssets'));
await p.click('.gt-tog[data-gt="6"]');               // ouvre la table 1 de la salle 2
await p.click('[data-gup="6:1"]');                   // pompe à eau
await p.click('[data-slot="gbush"][data-n="36"]');   // 1er buisson de cette table
await p.click('.picker [data-pick="bush_growing_1"]');
await p.click('[data-gup="6:1"]'); await p.click('[data-gup="6:1"]'); // retire puis remet
console.log('après', await slots(), await p.textContent('#sumAssets'));
await p.click('.gt-tog[data-gt="0"]');
const el = await p.$$('.plan'); await el[el.length - 2].screenshot({ path: process.argv[2] + '/gt1.png' });
// retirer la table 1 : ses objets partent
await p.click('[data-slot="gtable"][data-n="0"]'); await p.click('.picker [data-pick=""]');
console.log('table 1 retirée', await slots(), await p.textContent('#sumAssets'));
await b.close();
