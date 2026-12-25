// partage simulé à la résolution de l'image donnée : calibrage, aperçu et lecture
import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const [W, H] = process.argv[2].split('x').map(Number), seq = process.argv.slice(3);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 1000 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(([W, H]) => {
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  window.__show = async (src) => { const im = new Image(); im.src = src; await im.decode(); c.getContext('2d').drawImage(im, 0, 0); };
  navigator.mediaDevices.getDisplayMedia = async () => { const s = c.captureStream(5); setInterval(() => { const x = c.getContext('2d'); x.putImageData(x.getImageData(0, 0, 1, 1), 0, 0); }, 200); return s; };
}, [W, H]);
await p.goto('http://localhost:8765/');
await p.evaluate(() => localStorage.clear()); await p.reload();
await p.evaluate((f) => __show('test/caps/' + f), seq[0]);
await p.click('#share'); await p.waitForTimeout(800);
console.log('au lancement :', await p.textContent('#calib'));
await p.evaluate(() => { const d = document.getElementById('previewBox'); d.parentElement.hidden = false; d.open = true; });
for (const f of seq) {
  await p.evaluate((f) => __show('test/caps/' + f), f); await p.waitForTimeout(4000);
  console.log(f, '|', await p.textContent('#screen'), '|', await p.textContent('#calib'));
}
await (await p.$('#previewBox')).screenshot({ path: process.env.OUT || '/tmp/claude-0/s/804756647568/scratchpad/preview.png' });
console.log('LOG:\n' + (await p.$$eval('#log li', (l) => l.map((x) => '  ' + x.textContent).reverse().join('\n'))));
await b.close();
