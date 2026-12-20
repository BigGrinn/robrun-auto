import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ acceptDownloads: true });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => {
  const c = document.createElement('canvas'); c.width = 1439; c.height = 1079;
  window.__show = async (src) => { const im = new Image(); im.src = src; await im.decode(); c.getContext('2d').drawImage(im, 0, 0); };
  navigator.mediaDevices.getDisplayMedia = async () => { const s = c.captureStream(5); setInterval(() => { const x = c.getContext('2d'); x.putImageData(x.getImageData(0, 0, 1, 1), 0, 0); }, 200); return s; };
});
await p.goto('http://localhost:8765/');
await p.evaluate(() => __show('test/caps/sec_mesh.webp'));
await p.click('#share'); await p.waitForTimeout(5000);
console.log('écran:', await p.textContent('#screen'), await p.textContent('#frameSize'), '| bouton visible:', await p.isVisible('#snap'));
const [dl] = await Promise.all([p.waitForEvent('download'), p.click('#snap')]);
console.log('fichier:', dl.suggestedFilename());
await b.close();
