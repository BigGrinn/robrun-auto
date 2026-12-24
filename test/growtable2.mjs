// 3 tables ouvertes l'une après l'autre (fermées entre deux) : tables 1, 2 et 3 remplies
import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => {
  const c = document.createElement('canvas'); c.width = 1728; c.height = 1440;
  window.__show = async (src) => { const x = c.getContext('2d'); x.fillStyle = '#334'; x.fillRect(0, 0, 1728, 1440); if (src) { const im = new Image(); im.src = src; await im.decode(); x.drawImage(im, 0, 0); } };
  navigator.mediaDevices.getDisplayMedia = async () => { const s = c.captureStream(5); setInterval(() => { const x = c.getContext('2d'); x.putImageData(x.getImageData(0, 0, 1, 1), 0, 0); }, 200); return s; };
});
await p.goto('http://localhost:8765/');
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', research: [], items: {}, containers: [], growV: 2, slots: { struct: ['grow_room'] } })));
await p.reload();
const st = () => p.evaluate(() => { const o = JSON.parse(localStorage.getItem('rrauto:v1')); return 'tables ' + o.slots.gtable.map((x) => (x ? 'X' : '·')).join('') + ' · buissons ' + o.slots.gbush.filter(Boolean).length + ' · améliorations ' + o.slots.gupg.map((x) => x || '·').join(','); });
await p.evaluate(() => __show(null)); await p.click('#share'); await p.waitForTimeout(1500);
for (let k = 1; k <= 3; k++) {
  await p.evaluate(() => __show('test/caps/gt_bush.webp')); await p.waitForTimeout(2500);
  await p.evaluate(() => __show('test/caps/gt_upg.webp')); await p.waitForTimeout(2500);
  console.log('table ouverte n°' + k, '→', await st());
  await p.evaluate(() => __show(null)); await p.waitForTimeout(1500); // fermée
}
await b.close();
