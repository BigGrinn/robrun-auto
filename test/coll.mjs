import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => {
  localStorage.setItem('rrauto:open-panels', '["*"]');
  const c = document.createElement('canvas'); c.width = 1728; c.height = 1440;
  window.__show = async (src) => { const im = new Image(); im.src = src; await im.decode(); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1728, 1440); x.drawImage(im, 0, 0); };
  navigator.mediaDevices.getDisplayMedia = async () => { const s = c.captureStream(5); setInterval(() => { const x = c.getContext('2d'); x.putImageData(x.getImageData(0, 0, 1, 1), 0, 0); }, 200); return s; };
});
await p.goto('http://localhost:8765/');
// ancienne sauvegarde : collection unique dans l'ancienne place unique de la table (meuble en place 1)
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', research: [], items: {}, containers: [], growV: 2, slots: { furn: ['cargo_workbench', 'collection_table'], fupg: [null, null, null, 'collection_3'] } })));
await p.reload();
const st = () => p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('rrauto:v1')).slots.fupg));
console.log('chargé  ', await st(), await p.textContent('#counted'));
console.log('panneau :', await p.$$eval('.plan', (l) => l.filter((x) => x.querySelector('.pl-title').textContent.trim() === 'Améliorations du mobilier').map((x) => [...x.querySelectorAll('.pl-sub')].map((s) => s.textContent.trim() + '=' + [...s.nextElementSibling.querySelectorAll('.sl')].map((c) => c.textContent.trim()).join('/')).join(' | '))[0]));
await p.evaluate(() => __show('test/caps/coll.webp')); await p.click('#share'); await p.waitForTimeout(3500);
console.log('détecté ', await st(), await p.textContent('#counted'));
await b.close();
