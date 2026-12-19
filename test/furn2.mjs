import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:8765/');
for (const house of ['trailer', 'small_house']) {
  await p.evaluate((h) => localStorage.setItem('rrauto:v1', JSON.stringify({ house: h, slots: { furn: ['collection_table', 'cargo_workbench', 'first_aid', 'cargo_workbench'] } })), house);
  await p.reload(); await p.waitForTimeout(300);
  console.log(house, await p.$$eval('#plans [data-slot="furn"]', (e) => e.map((x) => x.textContent.trim().replace(/\s+/g, ' ')).join(' | ')), '| prix', await p.textContent('#sumAssets'));
}
await b.close();
