import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => {
  const c = document.createElement('canvas'); c.width = 1728; c.height = 1440;
  window.__show = async (src) => { const im = new Image(); im.src = src; await im.decode(); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1728, 1440); x.drawImage(im, 0, 0); };
  navigator.mediaDevices.getDisplayMedia = async () => { const s = c.captureStream(5); setInterval(() => { const x = c.getContext('2d'); x.putImageData(x.getImageData(0, 0, 1, 1), 0, 0); }, 200); return s; };
});
await p.goto('http://localhost:8765/');
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', research: [], items: {}, containers: [], growV: 2, slots: { struct: ['grow_room'] } })));
await p.reload();
const st = () => p.evaluate(() => { const o = JSON.parse(localStorage.getItem('rrauto:v1')); return JSON.stringify({ gtable: o.slots.gtable, gbush: o.slots.gbush, gupg: o.slots.gupg }); });
await p.evaluate(() => __show('test/caps/gt_bush.webp')); await p.click('#share');
for (const f of (process.env.SEQ || 'gt_bush.webp,gt_upg.webp').split(',')) { await p.evaluate((f) => __show('test/caps/' + f), f); await p.waitForTimeout(3500); console.log(f, await st(), await p.textContent('#counted'), '|', await p.textContent('#status')); }
await b.close();
