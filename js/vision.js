// Analyse d'image : fonctions pures sur des ImageData ({width, height, data}).
// Repère de référence : capture 1440x1080. L'interface du jeu est mise à
// l'échelle selon la hauteur de l'écran et collée au bord droit.

export const REF_W = 1440, REF_H = 1080;

// Zones de l'interface, en pixels de référence [x0, y0, x1, y1].
export const ZONES = {
  panelTitle:  [362, 218, 640, 250],   // titre du panneau de gauche (coffre, maison, voiture…)
  panelAmount: [590, 220, 748, 247],   // montant en haut à droite du panneau (coffres)
  launderTitle:[418, 214, 660, 244],   // « BUREAU DE BLANCHIMENT »
  launderCash: [500, 505, 670, 540],   // espèces stockées (onglet Stockage) / en cours (onglet Blanchiment)
  bank:        [640, 643, 727, 669],   // compte bancaire
  authTitle:   [20, 28, 200, 90],      // « AUTORITÉ »
  authValue:   [1310, 38, 1394, 64],   // peine totale « 234 # »
  bagHeader:   [775, 218, 900, 250],   // « SAC » (présent quand un inventaire est ouvert)
  treeBank:    [1176, 44, 1234, 70],   // écran Livraisons : argent blanchi (à gauche de la carte)
  treeCash:    [1306, 48, 1390, 67],   // écran Livraisons : argent liquide de la maison (fond vert)
};

// Emplacements 3 colonnes du panneau de gauche.
const SLOT_COLS = [[371, 490], [495, 614], [619, 738]];
// Lignes : sections « Structures de base » / « Structures supplémentaires » etc.
export const SLOT_ROWS = { first: [278, 398], second: [437, 556], third: [596, 715] };

// Position de l'interface : la taille de l'interface du jeu dépend de la taille de l'écran (et pas seulement
// de sa hauteur), et l'image partagée peut être décalée. Sur les écrans à panneaux, on la mesure
// (panelTransform) : x = ox + x_réf × s, y = oy + y_réf × s. Sinon : collée à droite, échelle = hauteur / 1080.
let T = null;
export function setTransform(t) { T = t || null; }
// cadres lus (pour l'aperçu « ce que le site lit »)
let BOXES = null;
export function recordBoxes() { BOXES = []; }
export function takeBoxes() { const b = BOXES || []; BOXES = null; return b; }
export function toPx(W, H, z) {
  const r = toPx0(W, H, z);
  if (BOXES && BOXES.length < 400) BOXES.push(r);
  return r;
}
function toPx0(W, H, [x0, y0, x1, y1]) {
  if (T) return { x: Math.round(T.ox + x0 * T.s), y: Math.round(T.oy + y0 * T.s), w: Math.max(1, Math.round((x1 - x0) * T.s)), h: Math.max(1, Math.round((y1 - y0) * T.s)) };
  const s = H / REF_H;
  return {
    x: Math.round(W - (REF_W - x0) * s),
    y: Math.round(y0 * s),
    w: Math.max(1, Math.round((x1 - x0) * s)),
    h: Math.max(1, Math.round((y1 - y0) * s)),
  };
}
// Repères : le titre blanc du panneau de gauche commence à x = 370 et le titre « SAC » à x = 782,
// sur la même ligne (dernière rangée lue à y = 235,5) dans une capture de référence 1440×1080.
const REF_A = 372, REF_GAP = 412, REF_Y = 235.5;
// sans repère lisible (bulle d'info sur « SAC »…) : panneaux collés à droite et centrés en hauteur
export function modelTransform(W, H) {
  const s = Math.min(H / 1080, W / 1394.6);
  return { s, ox: W - REF_W * s, oy: H / 2 - 540 * s };
}
export function panelTransform(img) {
  const W = img.width, H = img.height, d = img.data;
  // échelle attendue d'après la taille de l'image (relevée sur des écrans 1440×1080 et 1728×1440)
  const sm = Math.min(H / 1080, W / 1394.6), bPred = W - (REF_W - REF_A - REF_GAP) * sm;
  // lettres d'un même mot regroupées (le « ? » du bouclier, à 18 px de « SAC », reste à part)
  const X0 = Math.round(W * 0.1), X1 = Math.round(W * 0.85), gap = Math.round(12 * sm);
  let band = null, last = null, as = [], bs = [];
  const bands = [];
  for (let y = Math.round(H * 0.12); y < H * 0.42; y++) {
    const runs = [];
    let st = -1;
    for (let x = X0; x <= X1; x++) {
      const k = (y * W + x) * 4, on = x < X1 && Math.min(d[k], d[k + 1], d[k + 2]) > 200;
      if (on && st < 0) st = x;
      if (!on && st >= 0) { const r = runs[runs.length - 1]; if (r && st - r[1] < gap) r[1] = x - 1; else runs.push([st, x - 1]); st = -1; }
    }
    // « SAC » : près de sa place attendue (interface collée à droite) ; titre du panneau : à la bonne distance à gauche
    let hit = null;
    for (const b of runs) {
      if (Math.abs(b[0] - bPred) > 100 * sm || b[1] - b[0] < 10 * sm || b[1] - b[0] > 45 * sm) continue;
      for (const a of runs) {
        const dist = b[0] - a[0];
        if (a[1] - a[0] >= 30 * sm && dist >= 0.85 * REF_GAP * sm && dist <= 1.15 * REF_GAP * sm && (!hit || a[0] < hit.a)) hit = { a: a[0], b: b[0], y };
      }
      if (!hit) hit = { a: null, b: b[0], y };
    }
    // une ligne de texte : au moins 6 rangées de suite où « SAC » commence au même endroit
    if (hit && band && Math.abs(hit.b - last.b) <= 2 && hit.y === last.y + 1) { last = hit; as.push(hit.a); bs.push(hit.b); continue; }
    if (band && last.y - band.y >= 5) bands.push({ band, last, as, bs });
    band = hit; last = hit; as = hit ? [hit.a] : []; bs = hit ? [hit.b] : [];
  }
  if (band && last.y - band.y >= 5) bands.push({ band, last, as, bs });
  // la ligne des titres la plus proche de sa hauteur attendue (une icône ou une bulle d'info peut faire une autre ligne claire)
  const yPred = H / 2 + (REF_Y - 540) * sm;
  bands.sort((p, q) => Math.abs(p.last.y - yPred) - Math.abs(q.last.y - yPred));
  if (!bands.length || Math.abs(bands[0].last.y - yPred) > 100 * sm) return null;
  ({ last, as, bs } = bands[0]);
  // médianes (texte penché, points du décor collés au titre sur quelques rangées)
  const med = (v) => v.slice().sort((x, y) => x - y)[v.length >> 1];
  const ok = as.filter((v) => v != null), b = med(bs);
  let s = ok.length > as.length / 2 ? (b - med(ok)) / REF_GAP : sm;
  // si le titre est mal lu (décor clair derrière), on garde l'échelle attendue et on se cale sur « SAC », toujours sur fond sombre
  if (Math.abs(s - sm) / sm > 0.04) s = sm;
  return { s, ox: b - (REF_A + REF_GAP) * s, oy: last.y - REF_Y * s };
}

export function slotBox(col, row) {
  const [x0, x1] = SLOT_COLS[col];
  const [y0, y1] = SLOT_ROWS[row];
  return [x0, y0, x1, y1];
}

// Niveau d'un emplacement d'après la couleur du fond.
// -1 = vide, 0 = gris (niveau 0), 1 = vert, 2 = violet, 3 = jaune.
export function slotTier(img, refBox) {
  const { x, y, w, h } = toPx(img.width, img.height, refBox);
  const d = img.data, W = img.width;
  let rr = 0, gg = 0, bb = 0, n = 0, sat = 0, m = 0;
  const step = Math.max(1, Math.round(w / 60));
  for (let j = 0; j < h; j += step) {
    for (let i = 0; i < w; i += step) {
      const fx = i / w, fy = j / h;
      const k = ((y + j) * W + (x + i)) * 4;
      const r = d[k], g = d[k + 1], b = d[k + 2];
      if (fx > 0.03 && fx < 0.97 && fy > 0.03 && fy < 0.97 && (fx < 0.12 || fx > 0.88 || fy < 0.12 || fy > 0.88)) {
        rr += r; gg += g; bb += b; n++;
      } else if (fx > 0.25 && fx < 0.75 && fy > 0.25 && fy < 0.75) {
        sat += Math.max(r, g, b) - Math.min(r, g, b); m++;
      }
    }
  }
  if (!n) return -1;
  const r = rr / n, g = gg / n, b = bb / n;
  const s = m ? sat / m : 0;
  if (r - b > 20 && g - b > 15) return 3;
  if (r - g > 12 && b - g > 12) return 2;
  if (g - Math.max(r, b) > 8) return 1;
  return s > 15 ? 0 : -1;
}

// ---------- Arbre des livraisons de Lenny ----------

const LAYOUT_PITCH_X = 64;   // écart horizontal entre deux livraisons (unités carte)
const LAYOUT_NODE = 50.6;      // côté d'une case (unités carte), mesuré sur les captures du jeu

// Classe de pixel : 1 = case recherchée (gris clair), 2 = case sombre, 0 = autre.
function pixClass(r, g, b) {
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
  if (mx - mn > 14) return 0;
  if (mx >= 138 && mx <= 172) return 1;
  if (mx >= 36 && mx <= 50) return 2;
  return 0;
}

// L'écran de l'arbre est un grand fond gris neutre.
export function looksLikeTree(img) {
  const d = img.data, W = img.width, H = img.height;
  let grey = 0, tot = 0;
  for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) {
    const k = (y * W + x) * 4, r = d[k], g = d[k + 1], b = d[k + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx - mn <= 6 && mx >= 50 && mx <= 90) grey++;
    tot++;
  }
  return grey / tot > 0.55;
}

// Trouve les cases carrées (claires ou sombres) dans l'image.
export function detectNodes(img) {
  const W = img.width, H = img.height, d = img.data;
  const cls = new Uint8Array(W * H);
  for (let i = 0, k = 0; i < W * H; i++, k += 4) cls[i] = pixClass(d[k], d[k + 1], d[k + 2]);
  // Érosion 1 px : supprime les traits fins éventuels entre les cases.
  const er = erode(cls, W, H);
  const seen = new Uint8Array(W * H);
  const out = [];
  const stack = [];
  for (let i = 0; i < W * H; i++) {
    const c = er[i];
    if (!c || seen[i]) continue;
    let x0 = W, y0 = H, x1 = 0, y1 = 0, n = 0;
    stack.push(i); seen[i] = 1;
    while (stack.length) {
      const p = stack.pop(), px = p % W, py = (p / W) | 0;
      n++;
      if (px < x0) x0 = px; if (px > x1) x1 = px; if (py < y0) y0 = py; if (py > y1) y1 = py;
      if (px > 0 && er[p - 1] === c && !seen[p - 1]) { seen[p - 1] = 1; stack.push(p - 1); }
      if (px < W - 1 && er[p + 1] === c && !seen[p + 1]) { seen[p + 1] = 1; stack.push(p + 1); }
      if (py > 0 && er[p - W] === c && !seen[p - W]) { seen[p - W] = 1; stack.push(p - W); }
      if (py < H - 1 && er[p + W] === c && !seen[p + W]) { seen[p + W] = 1; stack.push(p + W); }
    }
    const bw = x1 - x0 + 3, bh = y1 - y0 + 3; // +érosion
    if (bw < 14 || bh < 14 || bw > 140 || bh > 140) continue;
    if (Math.abs(bw - bh) > 0.18 * Math.max(bw, bh)) continue;
    // une case = un cadre plein sur les bords (l'icône occupe le centre)
    if (n < 0.25 * (x1 - x0 + 1) * (y1 - y0 + 1)) continue;
    out.push({ cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, size: (bw + bh) / 2, done: c === 1 });
  }
  return out;
}

function erode(src, W, H) {
  const dst = new Uint8Array(W * H);
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
    const i = y * W + x, c = src[i];
    if (c && src[i - 1] === c && src[i + 1] === c && src[i - W] === c && src[i + W] === c) dst[i] = c;
  }
  return dst;
}

// Fait correspondre les cases détectées aux livraisons connues (positions de la carte).
// Retourne { matches: [{node, done}], scale, inliers } ou null.
export function fitTree(dets, NODES) {
  if (dets.length < 6) return null;
  const sizes = dets.map((d) => d.size).sort((a, b) => a - b);
  const s0 = sizes[sizes.length >> 1] / LAYOUT_NODE;
  let best = null;
  for (let f = 0.8; f <= 1.25; f += 0.025) {
    const sc = s0 * f;
    const tol = 0.22 * LAYOUT_PITCH_X * sc;
    const bin = Math.max(2, tol / 2);
    const votes = new Map();
    for (const d of dets) for (const n of NODES) {
      const ox = Math.round((d.cx - n.x * sc) / bin), oy = Math.round((d.cy - n.y * sc) / bin);
      const key = ox * 100003 + oy;
      votes.set(key, (votes.get(key) || 0) + 1);
    }
    // meilleurs décalages candidats
    const cands = [...votes.entries()].sort((a, b) => b[1] - a[1]).slice(0, 25);
    const grid = nodeGrid(NODES, sc, tol);
    for (const [key] of cands) {
      let oy = ((key % 100003) + 100003) % 100003; if (oy > 50000) oy -= 100003;
      const ox = Math.round((key - oy) / 100003);
      const r = scoreFit(dets, grid, ox * bin, oy * bin, tol);
      if (!best || r.inliers > best.inliers || (r.inliers === best.inliers && r.err < best.err)) best = { ...r, scale: sc };
    }
  }
  if (!best || best.inliers < 8 || best.inliers < 0.55 * dets.length) return null;
  return best;
}

// Grille des cases de l'arbre à une échelle donnée : la case la plus proche ne se cherche que dans
// les carreaux voisins (même résultat que de parcourir toutes les cases, beaucoup plus vite).
function nodeGrid(NODES, sc, tol) {
  const cell = Math.max(tol, 1), map = new Map();
  for (const n of NODES) {
    const key = Math.floor(n.x * sc / cell) * 65536 + Math.floor(n.y * sc / cell);
    if (!map.has(key)) map.set(key, []);
    map.get(key).push(n);
  }
  return { cell, map, sc, NODES };
}

function scoreFit(dets, grid, ox, oy, tol) {
  const sc = grid.sc;
  // affinage : recalcule le décalage moyen sur les correspondances
  for (let it = 0; it < 2; it++) {
    let sx = 0, sy = 0, k = 0;
    for (const d of dets) {
      const m = nearest(d, grid, ox, oy, tol);
      if (m) { sx += d.cx - m.x * sc; sy += d.cy - m.y * sc; k++; }
    }
    if (k) { ox = sx / k; oy = sy / k; }
  }
  const matches = [];
  const used = new Set();
  let err = 0;
  for (const d of dets) {
    const m = nearest(d, grid, ox, oy, tol);
    if (m && !used.has(m.i)) { used.add(m.i); matches.push({ node: m.i, done: d.done, cx: d.cx, cy: d.cy, size: d.size }); err += m.dist; }
  }
  return { matches, inliers: matches.length, err, ox, oy };
}

function nearest(d, grid, ox, oy, tol) {
  const { cell, map, sc } = grid;
  const gx = Math.floor((d.cx - ox) / cell), gy = Math.floor((d.cy - oy) / cell);
  const cand = [];
  for (let i = gx - 1; i <= gx + 1; i++) for (let j = gy - 1; j <= gy + 1; j++) { const l = map.get(i * 65536 + j); if (l) cand.push(...l); }
  if (cand.length > 1) cand.sort((a, b) => a.i - b.i); // même ordre que la liste complète (égalités)
  let best = null, bd = tol;
  for (const n of cand) {
    const dist = Math.hypot(d.cx - (n.x * sc + ox), d.cy - (n.y * sc + oy));
    if (dist < bd) { bd = dist; best = n; }
  }
  return best ? { ...best, dist: bd } : null;
}

// ---------- Détecteur de cases par coins (plus fiable) ----------
// Classes : 1 = fond de case clair (appris), 2 = fond de case sombre, 3 = fond de l'arbre.
export function classMap(img) {
  const W = img.width, H = img.height, d = img.data, cls = new Uint8Array(W * H);
  for (let i = 0, k = 0; i < W * H; i++, k += 4) {
    const r = d[k], g = d[k + 1], b = d[k + 2];
    const mx = Math.max(r, g, b), mn = Math.min(r, g, b);
    if (mx - mn > 12) continue;
    if (mx >= 136 && mx <= 174) cls[i] = 1;
    else if (mx >= 30 && mx <= 52) cls[i] = 2;
    else if (mx >= 54 && mx <= 92) cls[i] = 3;
  }
  return cls;
}

// Cherche les carrés de côté s : 3 coins intérieurs de même classe (claire ou sombre ;
// le coin haut-gauche porte le chiffre romain) et le fond de l'arbre juste à l'extérieur.
export function scanSquares(cls, W, H, s) {
  const ins = Math.max(3, Math.round(s * 0.12)), out = 2;
  const hits = [];
  const at = (x, y) => cls[y * W + x];
  for (let y = out; y + s + out < H; y++) {
    for (let x = out; x + s + out < W; x++) {
      // points intérieurs : coins haut-droit, bas-droit, bas-gauche, et milieux des bords.
      // Une icône (ex. un fusil en diagonale) peut en couvrir quelques-uns : il en faut 5 sur 7.
      const h = s >> 1;
      const pts = [at(x + s - ins, y + ins), at(x + s - ins, y + s - ins), at(x + ins, y + s - ins),
        at(x + s - ins, y + h), at(x + h, y + s - ins), at(x + h, y + ins), at(x + ins, y + h)];
      let n1 = 0, n2 = 0;
      for (const v of pts) { if (v === 1) n1++; else if (v === 2) n2++; }
      const c = n1 >= 5 ? 1 : n2 >= 5 ? 2 : 0;
      if (!c) continue;
      let bg = 0;
      if (at(x - out, y - out) === 3) bg++;
      if (at(x + s + out, y - out) === 3) bg++;
      if (at(x - out, y + s + out) === 3) bg++;
      if (at(x + s + out, y + s + out) === 3) bg++;
      if (bg < 3) continue;
      // à gauche et à droite du carré, on doit sortir de la case (sinon on est à cheval sur deux cases)
      const my = y + (s >> 1);
      if (at(x - out, my) === c || at(x + s + out, my) === c) continue;
      if (at(x - out, y + ins) === c || at(x + s + out, y + s - ins) === c) continue;
      // le bord de la case doit être net : juste à l'intérieur des coins extérieurs
      if (at(x + s - 1, y + s - 1) === 3 || at(x + 1, y + s - 1) === 3) continue;
      hits.push({ x, y, c });
    }
  }
  // regroupe les détections voisines (une case = un groupe)
  const groups = [];
  for (const h of hits) {
    let g = groups.find((g) => Math.abs(g.x - h.x) <= s / 3 && Math.abs(g.y - h.y) <= s / 3 && g.c === h.c);
    if (!g) groups.push(g = { x: h.x, y: h.y, c: h.c, sx: 0, sy: 0, n: 0 });
    g.sx += h.x; g.sy += h.y; g.n++;
  }
  // deux cases ne peuvent pas se chevaucher : on garde la détection la plus franche
  const res = groups.map((g) => ({ cx: g.sx / g.n + s / 2, cy: g.sy / g.n + s / 2, size: s, done: g.c === 1, n: g.n }))
    .sort((a, b) => b.n - a.n);
  const kept = [];
  for (const r of res) if (!kept.some((k) => Math.abs(k.cx - r.cx) < 0.8 * s && Math.abs(k.cy - r.cy) < 0.8 * s)) kept.push(r);
  return kept;
}

// Taille des cases inconnue (zoom) : on part d'une estimation puis on garde celle
// qui trouve le plus de cases.
export function findNodes(img, sizeHint) {
  const W = img.width, H = img.height, cls = classMap(img);
  let est = sizeHint;
  if (!est) {
    const rough = detectNodes(img).map((d) => d.size).filter((s) => s >= 18).sort((a, b) => a - b);
    if (rough.length < 4) return { nodes: [], size: 0 };
    est = rough[Math.floor(rough.length * 0.7)];
  }
  let best = { nodes: [], size: 0 };
  // avec la taille de l'image précédente, on ne cherche qu'autour (plus rapide)
  for (const f of sizeHint ? [0.97, 1, 1.03] : [0.88, 0.92, 0.96, 1, 1.04, 1.08, 1.12]) {
    const s = Math.round(est * f);
    const nodes = scanSquares(cls, W, H, s);
    if (nodes.length > best.nodes.length) best = { nodes, size: s };
  }
  return best;
}

// ---------- Cases d'inventaire (rayonnages, voiture, sécurité) ----------
// État d'une case de 119 px de référence posée en (x0, y0) : on lit les bandes gauche et droite
// de la moitié haute (le bas peut porter le bouton « Prendre », le coin haut droit un badge).
// { state: 'empty' } · { state: 'filled', tier: 1..4 } · { state: 'hidden' } (bulle d'info par-dessus)
export function cellState(img, x0, y0, size = 119) {
  const { x, y, w, h } = toPx(img.width, img.height, [x0, y0, x0 + size, y0 + size]);
  const d = img.data, W = img.width;
  // bande gauche et bande droite (sous le badge du coin), de 22 % à 60 % de la hauteur
  const strip = (fxs) => {
    const px = [];
    for (let j = Math.round(h * 0.22); j < h * 0.6; j++) for (const fx of fxs) { const k = ((y + j) * W + x + Math.round(w * fx)) * 4; px.push([d[k], d[k + 1], d[k + 2]]); }
    const m = [0, 1, 2].map((c) => px.reduce((a, p) => a + p[c], 0) / px.length);
    const sd = Math.max(...[0, 1, 2].map((c) => Math.sqrt(px.reduce((a, p) => a + (p[c] - m[c]) ** 2, 0) / px.length)));
    return { m, sd };
  };
  const L = strip([0.04, 0.06, 0.08]), R = strip([0.95, 0.97]);
  if (L.sd > 25 || R.sd > 25 || [0, 1, 2].some((c) => Math.abs(L.m[c] - R.m[c]) > 18)) return { state: 'hidden' };
  const mean = [0, 1, 2].map((c) => (L.m[c] + R.m[c]) / 2);
  const [r, g, b] = mean;
  if (Math.max(r, g, b) - Math.min(r, g, b) < 6) return Math.abs(r - 38) < 8 ? { state: 'empty' } : { state: 'hidden' };
  if (r - b > 20 && g - b > 15) return { state: 'filled', tier: 3 };
  if (r - g > 12 && b - g > 12) return { state: 'filled', tier: 2 };
  if (g - Math.max(r, b) > 8) return { state: 'filled', tier: 1 };
  if (r - g > 20 && r - b > 20) return { state: 'filled', tier: 4 };
  return { state: 'hidden' };
}

// Signature d'une icône : son cadre réduit à 16×16 (couleurs), et sa forme (largeur / hauteur).
const SIG = 16;
function shrink(get, bx0, by0, bw, bh) {
  const out = new Float32Array(SIG * SIG * 4);
  for (let v = 0; v < SIG; v++) for (let u = 0; u < SIG; u++) {
    const xa = bx0 + Math.floor(u * bw / SIG), xb = bx0 + Math.max(Math.floor((u + 1) * bw / SIG), Math.floor(u * bw / SIG) + 1);
    const ya = by0 + Math.floor(v * bh / SIG), yb = by0 + Math.max(Math.floor((v + 1) * bh / SIG), Math.floor(v * bh / SIG) + 1);
    const acc = [0, 0, 0, 0]; let n = 0;
    for (let yy = ya; yy < yb; yy++) for (let xx = xa; xx < xb; xx++) { const p = get(xx, yy); for (let c = 0; c < 4; c++) acc[c] += p[c]; n++; }
    for (let c = 0; c < 4; c++) out[(v * SIG + u) * 4 + c] = acc[c] / n;
  }
  return out;
}
// icône dans une case du jeu (partie haute, sans le badge du coin)
export function cellIcon(img, x0, y0, size = 119) {
  const { x, y, w, h } = toPx(img.width, img.height, [x0, y0, x0 + size, y0 + size]);
  const d = img.data, W = img.width;
  const at = (i, j) => { const k = ((y + j) * W + x + i) * 4; return [d[k], d[k + 1], d[k + 2], 255]; };
  const ring = [];
  for (let j = Math.round(h * 0.06); j < h * 0.6; j += 2) for (const fx of [0.05, 0.95]) ring.push(at(Math.round(w * fx), j));
  const bg = [0, 1, 2].map((c) => ring.map((p) => p[c]).sort((a, b) => a - b)[ring.length >> 1]);
  const hMax = Math.round(h * 0.66), inside = (i, j) => i > 4 && i < w - 4 && j > 4 && j < hMax && !(i > w * 0.78 && j < h * 0.2);
  let bx0 = w, by0 = h, bx1 = -1, by1 = -1, n = 0;
  for (let j = 0; j < hMax; j++) for (let i = 0; i < w; i++) {
    if (!inside(i, j)) continue;
    const p = at(i, j);
    if (Math.abs(p[0] - bg[0]) + Math.abs(p[1] - bg[1]) + Math.abs(p[2] - bg[2]) > 45) {
      n++; if (i < bx0) bx0 = i; if (i > bx1) bx1 = i; if (j < by0) by0 = j; if (j > by1) by1 = j;
    }
  }
  if (n < 30) return null;
  const get = (i, j) => (inside(i, j) ? at(i, j) : [...bg, 255]);
  return { bg, sig: shrink(get, bx0, by0, bx1 - bx0 + 1, by1 - by0 + 1), ar: (bx1 - bx0 + 1) / (by1 - by0 + 1) };
}
// icônes de référence : planche de cases carrées (cell px), avec transparence
export function sheetIcons(sheet, cell, count) {
  const d = sheet.data, W = sheet.width, out = [];
  for (let i = 0; i < count; i++) {
    const ox = (i % 16) * cell, oy = Math.floor(i / 16) * cell;
    const at = (u, v) => { const k = ((oy + v) * W + ox + u) * 4, al = d[k + 3] / 255; return [d[k] * al, d[k + 1] * al, d[k + 2] * al, d[k + 3]]; }; // couleurs prémultipliées
    let bx0 = cell, by0 = cell, bx1 = -1, by1 = -1;
    for (let v = 0; v < cell; v++) for (let u = 0; u < cell; u++) if (at(u, v)[3] > 100) { if (u < bx0) bx0 = u; if (u > bx1) bx1 = u; if (v < by0) by0 = v; if (v > by1) by1 = v; }
    out.push(bx1 < 0 ? null : { sig: shrink(at, bx0, by0, bx1 - bx0 + 1, by1 - by0 + 1), ar: (bx1 - bx0 + 1) / (by1 - by0 + 1) });
  }
  return out;
}
// écart entre une icône du jeu et une icône de référence (posée sur le même fond) ; petit = ressemblant
export function iconDistance(cellSig, ref) {
  const { bg, sig } = cellSig;
  let s = 0;
  for (let i = 0; i < SIG * SIG; i++) {
    const a = ref.sig[i * 4 + 3] / 255;
    for (let c = 0; c < 3; c++) s += Math.abs(ref.sig[i * 4 + c] + bg[c] * (1 - a) - sig[i * 4 + c]);
  }
  return s / (SIG * SIG * 3) + 40 * Math.abs(Math.log(cellSig.ar / ref.ar));
}

// Icône centrée dans une case (structures de la parcelle) : on fait glisser l'icône de référence,
// à plusieurs tailles, sur la case réduite à 48×48, et on garde l'écart le plus petit.
const PS = 48;
export const PLACE_SCALES = [0.78, 0.84, 0.9, 0.96];
export function cellPixels(img, x0, y0, size = 119) {
  const { x, y, w, h } = toPx(img.width, img.height, [x0, y0, x0 + size, y0 + size]);
  const d = img.data, W = img.width, out = new Float32Array(PS * PS * 3);
  for (let v = 0; v < PS; v++) for (let u = 0; u < PS; u++) {
    const xa = x + Math.floor(u * w / PS), xb = x + Math.max(Math.floor((u + 1) * w / PS), Math.floor(u * w / PS) + 1);
    const ya = y + Math.floor(v * h / PS), yb = y + Math.max(Math.floor((v + 1) * h / PS), Math.floor(v * h / PS) + 1);
    let r = 0, g = 0, b = 0, n = 0;
    for (let yy = ya; yy < yb; yy++) for (let xx = xa; xx < xb; xx++) { const k = (yy * W + xx) * 4; r += d[k]; g += d[k + 1]; b += d[k + 2]; n++; }
    const o = (v * PS + u) * 3; out[o] = r / n; out[o + 1] = g / n; out[o + 2] = b / n;
  }
  return out;
}
// tpl : [{ w, h, data }] (une image RGBA par taille de PLACE_SCALES, largeur = taille × 48)
export function placedDistance(cell, tpl, dyMin = -3, dyMax = 3) {
  let best = Infinity;
  for (const t of tpl) {
    for (let dy = dyMin; dy <= dyMax; dy++) for (let dx = -3; dx <= 3; dx++) {
      const ox = ((PS - t.w) >> 1) + dx, oy = ((PS - t.h) >> 1) + dy;
      if (ox < 0 || oy < 0 || ox + t.w > PS || oy + t.h > PS) continue;
      let s = 0, n = 0;
      for (let j = 0; j < t.h; j++) for (let i = 0; i < t.w; i++) {
        const k = (j * t.w + i) * 4, a = t.data[k + 3] / 255;
        if (a <= 0.5) continue;
        const o = ((oy + j) * PS + ox + i) * 3;
        for (let c = 0; c < 3; c++) s += Math.abs(a * (t.data[k + c] - cell[o + c]));
        n++;
      }
      if (n && s / n < best) best = s / n;
    }
  }
  return best;
}
