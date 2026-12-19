import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1400, height: 1000 } });
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:8765/');
const fuses = async () => p.$$eval('.plan', (pl) => pl.filter((x) => /sécurité/i.test(x.textContent)).map((x) =>
  x.querySelector('.pl-title').textContent + ' : ' + x.querySelectorAll('[data-slot$="fuse"]').length + ' fusibles, ' + x.querySelectorAll('[data-slot$="mod"]').length + ' alarmes, '
  + x.querySelectorAll('[data-slot="fwire"]').length + ' barbelé' + (x.querySelector('.pl-empty') ? ' | ' + x.querySelector('.pl-empty').textContent : '')).join('\n  '));
for (const fence of ['farm_fence', 'mesh_fence', 'metal_fence', 'concrete_fence']) {
  await p.evaluate((f) => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', fence: f, slots: { ffuse: ['fuse_1'] } })), fence);
  await p.reload(); await p.waitForTimeout(300);
  console.log(fence, '| prix', await p.textContent('#sumAssets'), '\n ', await fuses());
}
// structures : atelier + garage, un fusible et une alarme sur chacun
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'small_house', slots: { struct: ['workshop', 'car_garage'] } })));
await p.reload(); await p.waitForTimeout(300);
console.log('structures\n ', await fuses());
await p.click('[data-slot="sfuse"][data-n="0"]'); await p.click('.picker [data-pick="fuse_1"]');
await p.click('[data-slot="sfuse"][data-n="15"]'); await p.click('.picker [data-pick="fuse_1"]');
await p.click('[data-slot="smod"][data-n="3"]'); await p.click('.picker [data-pick="alarm_location"]');
console.log('après ajout | prix', await p.textContent('#sumAssets'));
const st = await p.evaluate(() => JSON.parse(localStorage.getItem('rrauto:v1')).slots);
console.log('sfuse', JSON.stringify(st.sfuse), 'smod', JSON.stringify(st.smod));
const plans = await p.$$('.plan'); await plans[plans.length - 1].screenshot({ path: process.argv[2] + '/sec.png' });
// garage remplacé par un pont élévateur (pas de système de sécurité) : son fusible et son alarme ne comptent plus
await p.click('[data-slot="struct"][data-n="1"]'); await p.click('.picker [data-pick="car_lift"]');
console.log('garage → pont élévateur | prix', await p.textContent('#sumAssets'));
await b.close();
