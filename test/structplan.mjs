import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage();
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.addInitScript(() => {
  const c = document.createElement('canvas'); c.width = 1439; c.height = 1079;
  window.__show = async (src) => { const im = new Image(); im.src = src; await im.decode(); const x = c.getContext('2d'); x.fillStyle = '#000'; x.fillRect(0, 0, 1439, 1079); x.drawImage(im, 0, 0); };
  navigator.mediaDevices.getDisplayMedia = async () => { const s = c.captureStream(5); setInterval(() => { const x = c.getContext('2d'); x.putImageData(x.getImageData(0, 0, 1, 1), 0, 0); }, 200); return s; };
});
await p.goto('http://localhost:8765/');
// labo et salle de culture avec des meubles enregistrés à tort : le plan vide en jeu doit les retirer
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', research: [], items: {}, containers: [], growV: 2, slots: { struct: ['chem_lab', 'grow_room'], lreact: ['reactor_2'], lfurn: [null, 'first_aid'], lrack: [null, null, 'rack_s'], gtable: ['grow_table'] } })));
await p.reload();
const st = () => p.evaluate(() => { const s = JSON.parse(localStorage.getItem('rrauto:v1')).slots; return JSON.stringify({ lreact: s.lreact, lfurn: s.lfurn, lrack: s.lrack, gtable: s.gtable }); });
console.log('avant      ', await st(), await p.textContent('#counted'));
await p.evaluate(() => __show('test/caps/lab_plan.webp')); await p.click('#share');
for (const f of ['lab_plan.webp', 'grow_plan.webp', 'grow_plan2.webp']) { await p.evaluate((f) => __show('test/caps/' + f), f); await p.waitForTimeout(3500); console.log(f.padEnd(15), await st(), await p.textContent('#counted')); }
await b.close();
