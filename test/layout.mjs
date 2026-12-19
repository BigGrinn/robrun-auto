import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch();
for (const w of [1400, 1000]) {
  const p = await b.newPage({ viewport: { width: w, height: 1000 } });
  p.on('pageerror', (e) => console.log('ERR', e.message));
  await p.goto('http://localhost:8765/');
  await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'small_house', fence: 'metal_fence',
    slots: { struct: ['grow_room', 'chem_lab'], rack: ['rack_s', 'cage_l'], car: ['royal_j'], gtable: ['grow_table', 'grow_table'], lreact: [null, 'reactor_1'] } })));
  await p.reload(); await p.waitForTimeout(500);
  const el = await p.$('#plans');
  console.log(w, 'hauteur', await el.evaluate((e) => e.offsetHeight), 'colonnes', await el.evaluate((e) => e.dataset.cols + ' largeur ' + e.clientWidth));
  await el.screenshot({ path: `${process.argv[2]}/layout-${w}.png` });
  await p.close();
}
await b.close();
