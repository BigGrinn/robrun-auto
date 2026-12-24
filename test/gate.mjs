// écran du portail (sécurité de la clôture) : clôture, fusibles et barbelé remplis tout seuls
import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const [W, H] = (process.env.SIZE || '1439x1079').split('x').map(Number);
const b = await chromium.launch(); const p = await b.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(([W, H]) => {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  window.__show = async (src) => { const im = new Image(); im.src = src; await im.decode(); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, W, H); x.drawImage(im, 0, 0); };
  navigator.mediaDevices.getDisplayMedia = async () => { const s = c.captureStream(5); setInterval(() => { const x = c.getContext('2d'); x.putImageData(x.getImageData(0, 0, 1, 1), 0, 0); }, 200); return s; };
}, [W, H]);
await p.goto('http://localhost:8765/');
// clôture pas encore choisie sur le site, maison = caravane (9 fusibles, comme une clôture en béton)
await p.evaluate(([h, f]) => localStorage.setItem('rrauto:v1', JSON.stringify({ house: h, fence: f, research: [], items: {}, containers: [], slots: {}, growV: 2 })), [process.env.HOUSE || 'trailer', process.env.FENCE || null]);
await p.reload();
const seq = process.argv.slice(2);
await p.evaluate((f) => __show('test/caps/' + f), seq[0]);
await p.click('#share');
for (const f of seq) {
  await p.evaluate((f) => __show('test/caps/' + f), f); await p.waitForTimeout(3500);
  console.log(f, '|', await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('rrauto:v1')); return JSON.stringify({ fence: o.fence, ffuse: o.slots.ffuse, fwire: o.slots.fwire, hfuse: o.slots.hfuse }); }), '|', await p.textContent('#counted'));
}
await b.close();
