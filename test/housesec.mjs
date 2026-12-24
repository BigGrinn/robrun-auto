import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => {
  localStorage.setItem('rrauto:open-panels', '["*"]');
  const c = document.createElement('canvas'); c.width = 1439; c.height = 1079;
  window.__show = async (src) => { const im = new Image(); im.src = src; await im.decode(); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1439, 1079); x.drawImage(im, 0, 0); };
  navigator.mediaDevices.getDisplayMedia = async () => { const s = c.captureStream(5); setInterval(() => { const x = c.getContext('2d'); x.putImageData(x.getImageData(0, 0, 1, 1), 0, 0); }, 200); return s; };
});
await p.goto('http://localhost:8765/');
// petite maison + salle de culture ; la maison avait déjà un fusible enregistré à la place 1
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'small_house', research: [], items: {}, containers: [], growV: 2, slots: { struct: ['grow_room'], hfuse: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'fuse_3'] } })));
await p.reload();
const titles = await p.$$eval('.plan .pl-title', (l) => l.map((x) => x.textContent.trim()));
console.log('panneaux :', titles.join(' / '));
console.log('plan de la maison :', await p.$$eval('.plan', (l) => l.filter((x) => /Plan de la maison/.test(x.querySelector('.pl-title').textContent)).map((x) => [...x.querySelectorAll('.pl-sub')].map((s) => s.textContent.trim() + '=' + s.nextElementSibling.querySelectorAll('.sl').length).join(', '))[0]));
await p.evaluate(() => __show('test/caps/sec_small.webp')); await p.click('#share'); await p.waitForTimeout(4000);
console.log('après l\'écran de sécurité :', await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('rrauto:v1')).slots.hfuse)), await p.textContent('#counted'));
await b.close();
