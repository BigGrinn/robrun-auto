import { createRequire } from 'module';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1300, height: 1000 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
p.on('dialog', (d) => d.accept());
await p.addInitScript(() => { localStorage.setItem('rrauto:open-panels', '["*"]'); });
await p.goto('http://localhost:8765/');
await p.evaluate(() => localStorage.setItem('rrauto:v1', JSON.stringify({ house: 'trailer', fence: 'mesh_fence', bank: 5000, items: { royal_e: 1 }, research: [0, 1, 2],
  containers: [], slots: { struct: ['chem_lab', 'grow_room'], furn: ['cargo_workbench'], rack: ['rack_s'], rcargo: ['bush_growing_1'], hfuse: ['fuse_1'], ffuse: ['fuse_2'], fwire: ['barbed_wire_1'], gtable: ['grow_table'], lreact: ['reactor_1'], sfuse: [null, null, null, null, null, null, null, null, null, null, null, null, null, null, null, 'fuse_1'] } })));
await p.reload();
const state = () => p.evaluate(() => { const o = JSON.parse(localStorage.getItem('rrauto:v1')); return JSON.stringify({ h: o.house, f: o.fence, bank: o.bank, items: o.items, r: o.research.length, s: Object.fromEntries(Object.entries(o.slots).filter(([, v]) => v.some(Boolean))) }); });
console.log('poubelles :', await p.$$eval('[data-clear]', (l) => l.map((x) => x.dataset.clear).join(' ')));
console.log('avant      ', await state(), await p.textContent('#counted'));
for (const k of ['racks', 'fence', 'ssec:1', 'lab:0', 'grow:1:0', 'plan', 'research', 'money']) {
  await p.click(`[data-clear="${k}"]`); console.log(k.padEnd(10), await state(), await p.textContent('#counted'));
}
await p.screenshot({ path: '/tmp/claude-0/s/804756647568/scratchpad/trash.png', clip: { x: 0, y: 0, width: 1300, height: 1000 } });
await b.close();
