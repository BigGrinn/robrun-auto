// arbre : état enregistré faux (tout appris), puis partage de captures de l'arbre → corrections
import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const seq = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => {
  const c = document.createElement('canvas'); c.width = 1439; c.height = 1079;
  window.__show = async (src) => { const im = new Image(); im.src = src; await im.decode(); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0, c.width, c.height); };
  navigator.mediaDevices.getDisplayMedia = async () => { const s = c.captureStream(5); setInterval(() => { const x = c.getContext('2d'); x.putImageData(x.getImageData(0, 0, 1, 1), 0, 0); }, 200); return s; };
});
await p.goto('http://localhost:8765/');
const all = await p.evaluate(async () => (await import('./js/data.js')).NODES.map((n) => n.i));
await p.evaluate((all) => localStorage.setItem('rrauto:v1', JSON.stringify({ research: all, items: {}, containers: [], slots: {} })), all);
await p.reload();
console.log('avant :', await p.textContent('#sumResearch'));
await p.evaluate((f) => __show('test/caps/' + f), seq[0]);
await p.click('#share');
for (const f of seq) { await p.evaluate((f) => __show('test/caps/' + f), f); await p.waitForTimeout(6000); console.log(f, '|', await p.textContent('#screen'), '| recherches', await p.textContent('#sumResearch')); }
console.log('LOG:\n' + (await p.$$eval('#log li', (l) => l.map((x) => '  ' + x.textContent).reverse().join('\n'))));
await b.close();
