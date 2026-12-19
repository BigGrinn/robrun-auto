// Extrait l'icône de chaque livraison depuis les captures de l'arbre (meilleure version :
// la plus colorée puis la plus grande) et produit assets/icons.webp + assets/icons.json.
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const files = fs.readdirSync('test/caps').filter((f) => /^(t\d+|1[2-9])\./.test(f) && !f.startsWith('t36') && !f.startsWith('16'));
const b = await chromium.launch(); const p = await b.newPage();
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto('http://localhost:8765/test/harness.html'); await p.waitForFunction('window.ready');
const res = await p.evaluate(async (files) => {
  const CELL = 96, COLS = 16, best = new Map();
  for (const f of files) {
    const img = await loadImg('caps/' + f);
    const { nodes } = V.findNodes(img); const fit = V.fitTree(nodes, NODES);
    if (!fit) continue;
    const src = document.createElement('canvas'); src.width = img.width; src.height = img.height; src.getContext('2d').putImageData(img, 0, 0);
    const hud = img.height * 100 / 1080;
    const cls = V.classMap(img), W = img.width, H = img.height;
    const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H) ? 0 : cls[y * W + x];
    // recale une case : bord intérieur de la couleur de la case, bord extérieur = fond de l'arbre
    const refine = (cx, cy, side, c) => {
      let best = null;
      const r = Math.round(side * 0.15);
      for (let dy = -r; dy <= r; dy++) for (let dx = -r; dx <= r; dx++) {
        const x0 = Math.round(cx - side / 2 + dx), y0 = Math.round(cy - side / 2 + dy), s1 = Math.round(side) - 1;
        let sc = 0;
        for (let t = 2; t < s1 - 2; t += 2) {
          sc += (at(x0 + t, y0 + 2) === c) + (at(x0 + t, y0 + s1 - 2) === c) + (at(x0 + 2, y0 + t) === c) + (at(x0 + s1 - 2, y0 + t) === c);
          sc += (at(x0 + t, y0 - 2) === 3) + (at(x0 + t, y0 + s1 + 2) === 3) + (at(x0 - 2, y0 + t) === 3) + (at(x0 + s1 + 2, y0 + t) === 3);
        }
        if (!best || sc > best.sc) best = { sc, x0, y0 };
      }
      return best;
    };
    for (const m of fit.matches) {
      const n = NODES[m.node];
      const side = m.size;
      const rf = refine(m.cx, m.cy, side, m.done ? 1 : 2);
      const x0 = rf.x0, y0 = rf.y0;
      if (x0 < 2 || y0 < hud || x0 + side > img.width - 2 || y0 + side > img.height - 50) continue;
      const c = document.createElement('canvas'); c.width = c.height = CELL;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.imageSmoothingQuality = 'high';
      x.drawImage(src, x0 + side * 0.06, y0 + side * 0.06, side * 0.88, side * 0.88, 0, 0, CELL, CELL);
      const d = x.getImageData(0, 0, CELL, CELL);
      // couleur du fond de la case : coin bas-gauche
      const k0 = ((CELL - 6) * CELL + 6) * 4, br = d.data[k0], bgc = d.data[k0 + 1], bb = d.data[k0 + 2];
      let sat = 0;
      for (let i = 0; i < d.data.length; i += 4) {
        const r = d.data[i], g = d.data[i + 1], bl = d.data[i + 2];
        const s = Math.max(r, g, bl) - Math.min(r, g, bl);
        sat += s;
        // fond de case → transparent (fondu sur les bords de l'icône)
        const dist = Math.abs(r - br) + Math.abs(g - bgc) + Math.abs(bl - bb);
        if (dist < 14 && s < 10) d.data[i + 3] = 0; else if (dist < 28 && s < 14) d.data[i + 3] = Math.round(255 * (dist - 14) / 14);
        // efface le chiffre romain en haut à gauche
        const px = (i / 4) % CELL, py = Math.floor(i / 4 / CELL);
        if (px < CELL * 0.22 && py < CELL * 0.22 && r > 95 && s < 30) d.data[i + 3] = 0;
      }
      x.putImageData(d, 0, 0);
      // recadrage raté : le bord de la vignette doit être presque entièrement transparent
      let edge = 0, edgeN = 0;
      for (let t = 0; t < CELL; t++) for (const [ex, ey] of [[t, 1], [t, CELL - 2], [1, t], [CELL - 2, t]]) { edgeN++; if (d.data[(ey * CELL + ex) * 4 + 3] > 128) edge++; }
      const bad = edge / edgeN > 0.12;
      const score = sat / (CELL * CELL) * 4 + Math.min(side, 90) - (bad ? 1000 + edge / edgeN * 500 : 0);
      const prev = best.get(n.i);
      if (!prev || score > prev.score) best.set(n.i, { score, url: c.toDataURL('image/png'), f, side: Math.round(side), colored: sat / (CELL * CELL) > 18 });
    }
  }
  // planche
  const rows = Math.ceil(NODES.length / COLS);
  const sheet = document.createElement('canvas'); sheet.width = COLS * CELL; sheet.height = rows * CELL;
  const sx = sheet.getContext('2d');
  const index = {};
  for (const n of NODES) {
    const e = best.get(n.i); if (!e) continue;
    const im = new Image(); im.src = e.url; await im.decode();
    sx.drawImage(im, (n.i % COLS) * CELL, Math.floor(n.i / COLS) * CELL);
    index[n.i] = { f: e.f, side: e.side, colored: e.colored };
  }
  return { sheet: sheet.toDataURL('image/webp', 0.86), index, missing: NODES.filter((n) => !best.has(n.i)).map((n) => n.i + ':' + n.fr) };
}, files);
fs.writeFileSync('assets/icons.webp', Buffer.from(res.sheet.split(',')[1], 'base64'));
console.log('icônes:', Object.keys(res.index).length, '/ manquantes:', res.missing.length, res.missing.join(', '));
fs.writeFileSync('/tmp/claude-0/s/804756647568/scratchpad/icons_index.json', JSON.stringify(res.index)); console.log('en couleur:', Object.values(res.index).filter((e) => e.colored).length, '| petites (<45px):', Object.entries(res.index).filter(([, e]) => e.side < 45).map(([i]) => i).join(','));
await b.close();
