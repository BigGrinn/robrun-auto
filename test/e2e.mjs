// Simule un partage d'écran : un canvas affiche les captures l'une après l'autre.
import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const seq = process.argv.length > 2 ? process.argv.slice(2) : ['5.webp', '1.webp', '16.webp', '9.webp', '20.webp', '4.webp', '8.webp'];
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1280, height: 900 } });
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => {
  const c = document.createElement('canvas'); c.width = 1439; c.height = 1079;
  window.__show = async (src) => { const im = new Image(); im.src = src; await im.decode(); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, c.width, c.height); x.drawImage(im, 0, 0); };
  navigator.mediaDevices.getDisplayMedia = async () => { const s = c.captureStream(5); setInterval(() => { const x = c.getContext('2d'); const d = x.getImageData(0, 0, 1, 1); x.putImageData(d, 0, 0); }, 200); return s; };
});
await p.goto('http://localhost:8765/');
await p.evaluate(() => localStorage.clear()); await p.reload();
await p.evaluate(() => __show('test/caps/5.webp'));
await p.click('#share');
for (const f of seq) {
  await p.evaluate((f) => __show('test/caps/' + f), f);
  await p.waitForTimeout(3500);
  console.log(f.padEnd(8), '| écran:', await p.textContent('#screen'), '| peine:', await p.textContent('#years'), '| compté:', await p.textContent('#counted'));
}
console.log('LOG:\n' + (await p.$$eval('#log li', (l) => l.map((x) => '  ' + x.textContent).reverse().join('\n'))));
console.log('SLOTS', JSON.stringify(await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('rrauto:v1')); return { house: o.house, fence: o.fence, s: Object.fromEntries(Object.entries(o.slots).filter(([k, v]) => v.some(Boolean))) }; })));
await p.screenshot({ path: '/tmp/claude-0/s/804756647568/scratchpad/e2e.png', fullPage: true });
await b.close();
