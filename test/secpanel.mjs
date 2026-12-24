import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 1200 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => {
  if (!sessionStorage.getItem('x')) localStorage.setItem('rrauto:open-panels', '["*"]');
  const c = document.createElement('canvas'); c.width = 1439; c.height = 1079;
  window.__show = async (src) => { const im = new Image(); im.src = src; await im.decode(); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1439, 1079); x.drawImage(im, 0, 0); };
  navigator.mediaDevices.getDisplayMedia = async () => { const s = c.captureStream(5); setInterval(() => { const x = c.getContext('2d'); x.putImageData(x.getImageData(0, 0, 1, 1), 0, 0); }, 200); return s; };
});
await p.goto('http://localhost:8765/');
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'small_house', fence: 'mesh_fence', research: [], items: {}, containers: [], growV: 2, slots: { struct: ['grow_room', 'workshop'] } })));
await p.reload();
console.log('panneaux :', (await p.$$eval('.plan .pl-title', (l) => l.map((x) => x.textContent.trim()))).join(' / '));
console.log('sécurité :', await p.$$eval('.plan', (l) => l.filter((x) => x.querySelector('.pl-title').textContent.trim() === 'Sécurité').map((x) => [...x.querySelectorAll('.sec-h, .pl-sub')].map((s) => s.classList.contains('sec-h') ? '[' + s.textContent + ']' : s.textContent.trim() + '=' + s.nextElementSibling.querySelectorAll('.sl').length).join(' '))[0]));
await p.evaluate(() => __show('test/caps/sec_small.webp')); await p.click('#share'); await p.waitForTimeout(3500);
await p.evaluate(() => __show('test/caps/sec_mesh.webp')); await p.waitForTimeout(3500);
console.log('détecté :', await p.evaluate(() => { const o = JSON.parse(localStorage.getItem('rrauto:v1')).slots; return JSON.stringify({ hfuse: o.hfuse.filter(Boolean).length, ffuse: o.ffuse, fwire: o.fwire }); }), await p.textContent('#counted'));
await b.close();
