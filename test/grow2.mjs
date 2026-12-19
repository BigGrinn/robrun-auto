import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 900 } });
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:8765/');
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', slots: { struct: ['grow_room', 'grow_room'], gtable: ['grow_table', 'grow_table'], gupg: ['fan'] } })));
await p.reload(); await p.waitForTimeout(400);
const show = async (t) => console.log(t, await p.$$eval('.plan', (ps) => ps.filter((x) => /culture/i.test(x.querySelector('h3').textContent)).map((x) => x.querySelector('h3').textContent + ': tables ' + x.querySelectorAll('[data-slot="gtable"]').length + ' (' + x.querySelectorAll('[data-slot="gtable"]:not(.empty)').length + ' posées), amél. ' + x.querySelectorAll('[data-slot="gupg"]').length + ', buissons ' + x.querySelectorAll('[data-slot="gbush"]').length).join(' || ')), '| prix', await p.textContent('#sumAssets'));
await show('avant :');
// table dans la 2e salle, puis buisson dans la 2e salle
const rooms = await p.$$('.plan');
await p.click('.plan:has(h3:text("Salle de culture 2")) [data-slot="gtable"] >> nth=0'); await p.click('dialog.picker [data-pick="grow_table"]');
await p.click('.plan:has(h3:text("Salle de culture 2")) [data-slot="gbush"] >> nth=0'); await p.click('dialog.picker [data-pick="bush_mature_3"]');
await show('après :');
console.log(await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('rrauto:v1')).slots, ['gtable', 'gupg', 'gbush'])), '| valeur comptée', await p.textContent('#counted'));
const pl = await p.$('.plan:has(h3:text("Salle de culture 2"))'); await pl.scrollIntoViewIfNeeded();
await p.screenshot({ path: process.argv[2] + '/grow2.png' });
await b.close();
