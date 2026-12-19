// Teste le site en ligne avec un faux partage d'écran (images envoyées en data URL).
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const URL_ = process.env.SITE || 'https://biggrinn.github.io/robrun-auto/';
const seq = process.argv.slice(2);
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
p.on('pageerror', (e) => console.log('ERR', e.message)); p.on('console', (m) => { if (m.type() === 'error') console.log('console.error', m.text()); });
await p.addInitScript(() => {
  const c = document.createElement('canvas'); c.width = 1439; c.height = 1079;
  window.__show = async (src) => { const im = new Image(); im.src = src; await im.decode(); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); };
  navigator.mediaDevices.getDisplayMedia = async () => { const s = c.captureStream(5); setInterval(() => { const x = c.getContext('2d'); x.putImageData(x.getImageData(0, 0, 1, 1), 0, 0); }, 200); return s; };
});
await p.goto(URL_); await p.evaluate(() => localStorage.clear()); await p.reload();
const data = (f) => 'data:image/' + (f.endsWith('png') ? 'png' : 'webp') + ';base64,' + fs.readFileSync('test/caps/' + f).toString('base64');
await p.evaluate((d) => __show(d), data(seq[0]));
await p.click('#share');
for (const f of seq) {
  await p.evaluate((d) => __show(d), data(f));
  await p.waitForTimeout(4000);
  console.log(f.padEnd(8), '| écran:', await p.textContent('#screen'), '| peine:', await p.textContent('#years'), '| compté:', await p.textContent('#counted'), '|', await p.textContent('#status'));
}
console.log('LOG:\n' + (await p.$$eval('#log li', (l) => l.map((x) => '  ' + x.textContent).reverse().join('\n'))));
await b.close();
