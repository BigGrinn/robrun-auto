import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 1100 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
await p.goto('http://localhost:8765/');
// ancienne sauvegarde : salle de culture en place 0 (conteneur + 2 rayonnages avec contenu), labo en place 1 (1 rayonnage)
const rc = Array(72).fill(null); rc[2 * 12] = 'hard_crystal_2'; rc[3 * 12] = 'bush_growing_1'; rc[4 * 12] = 'cargo_safe';
await p.evaluate((rc) => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', research: [], items: {}, containers: [], growV: 2, slots: { struct: ['grow_room', 'chem_lab'], xcont: ['safe_s'], lrack: ['rack_s', 'rack_s', 'rack_m'], rcargo: rc } })), rc);
await p.reload();
console.log('compté après migration :', await p.textContent('#counted'));
console.log(await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('rrauto:v1')).slots; return 'xcont ' + JSON.stringify(s.xcont) + ' · lrack ' + JSON.stringify(s.lrack) + ' · cargaisons aux blocs ' + s.rcargo.map((x, i) => (x ? Math.floor(i / 12) + ':' + x : '')).filter(Boolean).join(' '); }));
console.log('rayonnages affichés :', await p.$$eval('.plan', (l) => l.filter((x) => /Contenu des rayonnages/.test(x.querySelector('.pl-title').textContent)).map((x) => [...x.querySelectorAll('.pl-sub')].map((s) => s.textContent.replace(/\s+/g, ' ').trim()).join(' | '))[0]));
// atelier + grand garage
await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('rrauto:v1')); o.slots.struct = ['workshop', 'large_car_garage']; localStorage.setItem('rrauto:v1', JSON.stringify(o)); });
await p.reload();
for (const t of ['Atelier', 'Grand garage automobile']) console.log(t, ':', await p.$$eval('.plan', (l, t) => l.filter((x) => x.querySelector('.pl-title').textContent.trim() === t).map((x) => [...x.querySelectorAll('.pl-sub')].map((s) => s.textContent.trim() + '=' + s.nextElementSibling.querySelectorAll('.sl').length).join(', '))[0], t));
await p.click('.plan [data-slot="wbench"][data-n="0"]');
console.log('choix établi :', await p.$$eval('.picker [data-pick]', (l) => l.map((x) => x.dataset.pick).join(',')));
await b.close();
