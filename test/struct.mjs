import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:8765/');
for (const struct of [[], ['workshop'], ['workshop', 'car_garage', 'grow_room']]) {
  await p.evaluate((st) => localStorage.setItem('rrauto:v1', JSON.stringify({ slots: { struct: st } })), struct);
  await p.reload(); await p.waitForTimeout(300);
  console.log(struct.join('+') || 'aucune', '→ emplacements:', await p.$$eval('#plans [data-slot="struct"]', (e) => e.length), '| prix:', await p.textContent('#sumAssets'), '| salle de culture affichée:', await p.$$eval('.pl-title', (e) => e.some((x) => /culture/i.test(x.textContent))));
}
await b.close();
