import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:8765/');
for (const struct of [['grow_room'], ['grow_room', 'workshop', 'grow_room'], []]) {
  await p.evaluate((st) => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', slots: { struct: st, gtable: Array(8).fill('grow_table') } })), struct);
  await p.reload(); await p.waitForTimeout(300);
  console.log(struct.join('+') || 'aucune', '→ emplacements tables:', await p.$$eval('#plans [data-slot="gtable"]', (e) => e.length), '| prix d\'achat:', await p.textContent('#sumAssets'));
}
await b.close();
