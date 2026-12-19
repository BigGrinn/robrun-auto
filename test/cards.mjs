// Repère les cartes polaroïd des branches (et Lenny) sur les captures, en unités de l'arbre.
import { createRequire } from 'module'; import fs from 'fs';
const { chromium } = createRequire(process.env.GROOT + '/')('playwright');
const files = fs.readdirSync('test/caps').filter((f) => /^t(2\d|3[0-5])\./.test(f));
const b = await chromium.launch(); const p = await b.newPage();
await p.addInitScript(() => localStorage.setItem('rrauto:open-panels', '["*"]'));
await p.goto('http://localhost:8765/test/harness.html'); await p.waitForFunction('window.ready');
const out = await p.evaluate(async (files) => {
  const res = [];
  for (const f of files) {
    const img = await loadImg('caps/' + f);
    const { nodes } = V.findNodes(img); const fit = V.fitTree(nodes, NODES);
    if (!fit) continue;
    const { scale: s, ox, oy } = fit;
    // composantes de pixels très clairs (cadre blanc des polaroïds) dans la bande y 560..800 unités
    const W = img.width, H = img.height, d = img.data;
    const y0 = Math.max(0, Math.round(560 * s + oy)), y1 = Math.min(H - 40, Math.round(820 * s + oy));
    const seen = new Uint8Array(W * H);
    for (let y = y0; y < y1; y++) for (let x = 0; x < W; x++) {
      const k = y * W + x; if (seen[k]) continue;
      const q = k * 4; if (!(d[q] > 205 && d[q + 1] > 200 && d[q + 2] > 190)) continue;
      let st = [k], n = 0, minx = x, maxx = x, miny = y, maxy = y; seen[k] = 1;
      while (st.length) { const c = st.pop(); n++; const cx = c % W, cy = (c / W) | 0;
        if (cx < minx) minx = cx; if (cx > maxx) maxx = cx; if (cy < miny) miny = cy; if (cy > maxy) maxy = cy;
        for (const nb of [c - 1, c + 1, c - W, c + W]) { if (nb < 0 || nb >= W * H || seen[nb]) continue; const qq = nb * 4;
          if (d[qq] > 205 && d[qq + 1] > 200 && d[qq + 2] > 190) { seen[nb] = 1; st.push(nb); } } }
      const w = maxx - minx, h = maxy - miny;
      if (w > 30 * s && h > 30 * s && n > 200 * s * s) res.push({ f, s: +s.toFixed(3), ux: Math.round(((minx + maxx) / 2 - ox) / s), uy0: Math.round((miny - oy) / s), uy1: Math.round((maxy - oy) / s), uw: Math.round(w / s), uh: Math.round(h / s), box: [minx, miny, maxx, maxy] });
    }
  }
  return res;
}, files);
for (const r of out) console.log(r.f, r.s, 'x', r.ux, 'y', r.uy0, '-', r.uy1, 'w', r.uw, 'h', r.uh);
fs.writeFileSync('/tmp/claude-0/s/804756647568/cards.json', JSON.stringify(out));
await b.close();
