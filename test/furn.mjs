import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 900 } });
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:8765/');
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'small_house', slots: { furn: ['first_aid', 'lab_table', 'collection_table'] } })));
await p.reload(); await p.waitForTimeout(400);
const furn = () => p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('rrauto:v1')).slots.furn));
console.log('petite maison :', await furn(), await p.$$eval('#plans [data-slot="furn"]', (e) => e.map((x) => x.textContent.trim().replace(/\s+/g, ' ')).join(' | ')));
for (const n of [0, 1, 2, 3]) {
  await p.click(`#plans [data-slot="furn"][data-n="${n}"]`); await p.waitForTimeout(150);
  console.log(' emplacement', n, await p.textContent('dialog.picker h3'), '→', await p.$$eval('dialog.picker [data-pick]', (e) => e.map((x) => x.dataset.pick).join(',')));
  await p.keyboard.press('Escape');
}
await p.screenshot({ path: process.argv[2] + '/furn.png', clip: { x: 0, y: 0, width: 1300, height: 900 } });
await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('rrauto:v1')); s.house = 'trailer'; s.slots.furn = ['cargo_workbench', 'first_aid', 'collection_table', 'contraband_workbench']; localStorage.setItem('rrauto:v1', JSON.stringify(s)); });
await p.reload(); await p.waitForTimeout(400);
console.log('caravane :', await furn(), '| prix:', await p.textContent('#sumAssets'));
await b.close();
