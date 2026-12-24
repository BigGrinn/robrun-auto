// salle de culture : 9 fusibles + 3 alarmes dans son panneau, et l'écran de sécurité rangé au bon endroit
import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 1000 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => {
  localStorage.setItem('rrauto:open-panels', '["*"]');
  const c = document.createElement('canvas'); c.width = 1439; c.height = 1079;
  window.__show = async (src) => { const im = new Image(); im.src = src; await im.decode(); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1439, 1079); x.drawImage(im, 0, 0); };
  navigator.mediaDevices.getDisplayMedia = async () => { const s = c.captureStream(5); setInterval(() => { const x = c.getContext('2d'); x.putImageData(x.getImageData(0, 0, 1, 1), 0, 0); }, 200); return s; };
});
await p.goto('http://localhost:8765/');
const nine = Array(9).fill('fuse_1'), sfuse = [...Array(15).fill(null), ...nine];
await p.evaluate(([nine, sfuse]) => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', research: [], items: {}, containers: [], growV: 2, slots: { struct: ['chem_lab', 'grow_room'], hfuse: nine, sfuse } })), [nine, sfuse]);
await p.reload();
const panel = await p.$$eval('.plan', (l) => l.filter((x) => /Salle de culture/.test(x.querySelector('.pl-title').textContent)).map((x) => [...x.querySelectorAll('.pl-sub')].map((s) => s.textContent + ' = ' + s.nextElementSibling.querySelectorAll('.sl').length).join(' | ')));
console.log('panneau salle de culture :', panel[0]);
console.log('panneau sécurité séparé :', await p.$$eval('.pl-title', (l) => l.filter((x) => /Système de sécurité \[Salle/.test(x.textContent)).length));
const st = () => p.evaluate(() => { const o = JSON.parse(localStorage.getItem('rrauto:v1')); return 'caravane ' + o.slots.hfuse.filter(Boolean).length + ' fusibles · salle de culture ' + o.slots.sfuse.slice(15, 24).filter(Boolean).length + ' fusibles'; });
await p.evaluate(() => __show('test/caps/grow_plan.webp'));
await p.click('#share');
await p.waitForTimeout(3500); console.log('plan de la salle ouvert :', await st());
await p.evaluate(() => __show('test/caps/sec_house.webp')); await p.waitForTimeout(3500);
console.log('écran de sécurité (9 cases vides) :', await st());
await b.close();
