// 2 petits rayonnages : le 1er ouvert garde son contenu ; un contenu différent va dans l'autre ; rouvrir le 1er ne mélange rien
import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => {
  const c = document.createElement('canvas'); c.width = 1439; c.height = 1079;
  window.__show = async (src) => { const x = c.getContext('2d'); x.fillStyle = '#334'; x.fillRect(0, 0, 1439, 1079); if (src) { const im = new Image(); im.src = src; await im.decode(); x.drawImage(im, 0, 0); } };
  navigator.mediaDevices.getDisplayMedia = async () => { const s = c.captureStream(5); setInterval(() => { const x = c.getContext('2d'); x.putImageData(x.getImageData(0, 0, 1, 1), 0, 0); }, 200); return s; };
});
await p.goto('http://localhost:8765/');
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'small_house', research: [], items: {}, containers: [], growV: 2, slots: { rack: ['rack_s', 'rack_s'] } })));
await p.reload();
const st = () => p.evaluate(() => { const r = JSON.parse(localStorage.getItem('rrauto:v1')).slots.rcargo; return 'rayonnage 1 : ' + JSON.stringify(r.slice(0, 6).filter(Boolean)) + ' · rayonnage 2 : ' + JSON.stringify(r.slice(12, 18).filter(Boolean)); });
await p.evaluate(() => __show(null)); await p.click('#share'); await p.waitForTimeout(1200);
for (const f of ['rack1.webp', '4.webp', 'rack1.webp']) {
  await p.evaluate((f) => __show('test/caps/' + f), f); await p.waitForTimeout(3000);
  console.log('ouvert', f.padEnd(11), '→', await st());
  await p.evaluate(() => __show(null)); await p.waitForTimeout(1200);
}
await b.close();
