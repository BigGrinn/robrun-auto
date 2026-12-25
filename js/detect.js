// Reconnaît l'écran affiché dans le jeu et en extrait les informations utiles.
import { ZONES, toPx, slotBox, slotTier, looksLikeTree, findNodes, fitTree, cellState, cellIcon, sheetIcons, iconDistance, setTransform, panelTransform, modelTransform, recordBoxes, takeBoxes, cellPixels, placedDistance, PLACE_SCALES } from './vision.js?v=20261225000901';
import { read, parseNumber, norm } from './ocr.js?v=20261225000901';
import { BASE, NODES } from './data.js?v=20261225000901';
import { HOUSES, houseByTier, fenceByTier } from './calc.js?v=20261225000901';
import { CARGO } from './cargo.js?v=20261225000901';
import { RACK_CAP, CAR_SLOTS, HOUSE_SLOTS } from './houseview.js?v=20261225000901';

// ---------- cases d'inventaire ----------
const CELL_X = [371, 495, 619];
// icônes des cargaisons (robrun.info, mêmes images que le jeu), chargées une fois
let cargoRefs = null;
async function cargoIcons() {
  if (cargoRefs) return cargoRefs;
  const im = new Image();
  im.src = new URL('../assets/cargo.webp', import.meta.url).href;
  await im.decode();
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  cargoRefs = sheetIcons(x.getImageData(0, 0, c.width, c.height), 96, CARGO.length);
  return cargoRefs;
}
// case → null (vide), id reconnu, '?' (objet non reconnu) ou '~' (cachée par une bulle d'info)
async function readCargo(img, x, y, only = null) {
  const s = cellState(img, x, y);
  if (s.state === 'empty') return null;
  if (s.state !== 'filled') return '~';
  // 1) comparaison fine : l'icône glissée sur la case (dans le haut de la case, au-dessus du bouton « Prendre »)
  const placed = (cargoPlaced ||= await loadPlaced('../assets/cargo.webp', CARGO.length, CARGO_SCALES)), cell = cellPixels(img, x, y);
  const fine = CARGO.map((c, i) => [c, i]).filter(([c]) => c.t === s.tier && (!only || only(c)))
    .map(([c, i]) => [placedDistance(cell, placed[i], -14, 2), c.id]).sort((a, b) => a[0] - b[0]);
  if (globalThis.DEBUG_OCR) console.log('cargaison fine', x, y, fine.slice(0, 2).map((e) => e[1] + ' ' + e[0].toFixed(1)).join(' · '));
  if (fine.length && fine[0][0] < 70 && (fine.length === 1 || fine[1][0] - fine[0][0] >= 15)) return fine[0][1];
  // 2) sinon (buissons au feuillage fin) : comparaison d'ensemble, et les fleurs jaunes pour savoir s'il est mûr
  const refs = await cargoIcons(), sig = cellIcon(img, x, y);
  if (!sig) return '?';
  let best = '?', bd = Infinity, second = Infinity;
  CARGO.forEach((c, i) => {
    if (c.t !== s.tier || !refs[i] || (only && !only(c))) return;
    const d = iconDistance(sig, refs[i]);
    if (d < bd) { second = bd; bd = d; best = c.id; } else if (d < second) second = d;
  });
  if (globalThis.DEBUG_OCR) console.log('cargaison', x, y, s.tier, best, bd.toFixed(1), second.toFixed(1));
  if (/^bush_/.test(best) && bd < 50) return readBush(img, x, y);
  return bd < 35 && second - bd >= 4 ? best : '?';
}
let cargoPlaced = null;
const CARGO_SCALES = [0.62, 0.68, 0.74, 0.8, 0.86];
// buisson : niveau = couleur de la case ; mûr = fleurs jaune vif dans le feuillage (absentes quand il pousse)
function readBush(img, x, y) {
  const s = cellState(img, x, y);
  if (s.state === 'empty') return null;
  if (s.state !== 'filled' || s.tier > 3) return '~';
  const { x: px, y: py, w, h } = toPx(img.width, img.height, [x, y, x + 119, y + 119]);
  const d = img.data, W = img.width;
  let buds = 0, n = 0;
  for (let j = Math.round(h * 0.05); j < h * 0.55; j++) for (let i = Math.round(w * 0.2); i < w * 0.78; i++) {
    const k = ((py + j) * W + px + i) * 4, r = d[k], g = d[k + 1], b = d[k + 2];
    n++; if (r > 150 && g > 110 && b < 90 && r - b > 80 && r > g) buds++;
  }
  if (globalThis.DEBUG_OCR) console.log('buisson', x, y, s.tier, (100 * buds / n).toFixed(2) + ' % jaune');
  return `bush_${buds / n > 0.004 ? 'mature' : 'growing'}_${s.tier}`;
}
// pièce posée : celle du type donné au niveau lu (couleur du fond)
const tuneKey = (id) => id.replace(/_\d$/, '');
function readPart(img, x, y, key, list) {
  const s = cellState(img, x, y);
  if (s.state === 'empty') return null;
  if (s.state !== 'filled') return '~';
  return list.find((b) => tuneKey(b.id) === key && b.t === s.tier)?.id ?? '?';
}
const TUNE = BASE.filter((b) => b.s === 'tune');
const DEF = BASE.filter((b) => b.s === 'fuse' || b.s === 'alarm' || b.s === 'wire');
// capot : 2 rangées de 3 ; la 1re case (télécommande) n'est pas encore connue
const HOOD = [[null, 'police_radio', 'racing_rotor'], ['ecu', 'turbo', 'intercooler']];
// icônes en carton du mobilier (robrun.info, mêmes images que le plan de la maison), dans l'ordre de assets/furn.webp
const FURN_ICONS = ['safe_s', 'safe_m', 'safe_l', 'stand_s', 'stand_m', 'stand_l', 'rack_s', 'rack_m', 'rack_l', 'cage_s', 'cage_m', 'cage_l', 'cargo_workbench', 'collection_table', 'first_aid', 'contraband_workbench'];
const FURN_SCALES = [0.7, 0.76, 0.82, 0.88, 0.94];
let furnRefs = null;
const furnIcons = async () => (furnRefs ||= await loadPlaced('../assets/furn.webp', FURN_ICONS.length, FURN_SCALES));
// emplacements du plan : candidats possibles pour chaque type de place
const PLAN_KIND = {
  bench: ['cargo_workbench'], first_aid: ['first_aid'], collection: ['collection_table'],
  cont: ['safe_s', 'safe_m', 'safe_l', 'stand_s', 'stand_m', 'stand_l'],
  rack: ['rack_s', 'rack_m', 'rack_l', 'cage_s', 'cage_m', 'cage_l'],
};
// meubles du labo et table de culture (robrun.info), dans l'ordre de assets/labfurn.webp
const LAB_ICONS = ['reactor_1', 'reactor_2', 'reactor_3', 'freezer_1', 'freezer_2', 'freezer_3', 'lab_table', 'grow_table'];
let labRefs = null;
const labIcons = async () => (labRefs ||= await loadPlaced('../assets/labfurn.webp', LAB_ICONS.length, FURN_SCALES));
PLAN_KIND.labequip = ['reactor', 'freezer', 'lab_table'];
PLAN_KIND.table = ['grow_table'];
PLAN_KIND.wb = ['cargo_workbench', 'contraband_workbench'];
async function readBox(img, x, y, kind) {
  const cell = cellPixels(img, x, y);
  let d;
  if (kind === 'labequip' || kind === 'table') {
    // réacteur et congélateur : la forme donne le meuble, la couleur de la case son niveau
    const refs = await labIcons(), groups = kind === 'table' ? { grow_table: ['grow_table'] } : { reactor: ['reactor_1', 'reactor_2', 'reactor_3'], freezer: ['freezer_1', 'freezer_2', 'freezer_3'], lab_table: ['lab_table'] };
    d = Object.entries(groups).map(([g, ids]) => [Math.min(...ids.map((id) => placedDistance(cell, refs[LAB_ICONS.indexOf(id)]))), g]).sort((a, b) => a[0] - b[0]);
    if (globalThis.DEBUG_OCR) console.log('carton', kind, Math.round(x), Math.round(y), d.slice(0, 2).map((e) => e[1] + ' ' + e[0].toFixed(1)).join(' · '));
    if (d[0][0] > 100) return null;
    if (d[0][0] > 75 || (d.length > 1 && d[1][0] - d[0][0] < 4)) return '?';
    if (d[0][1] === 'grow_table' || d[0][1] === 'lab_table') return d[0][1];
    const s = cellState(img, x, y);
    return s.state === 'filled' && s.tier >= 1 && s.tier <= 3 ? `${d[0][1]}_${s.tier}` : '?';
  }
  const refs = await furnIcons();
  d = PLAN_KIND[kind].map((id) => [placedDistance(cell, refs[FURN_ICONS.indexOf(id)]), id]).sort((a, b) => a[0] - b[0]);
  if (globalThis.DEBUG_OCR) console.log('carton', kind, Math.round(x), Math.round(y), d.slice(0, 2).map((e) => e[1] + ' ' + e[0].toFixed(1)).join(' · '));
  if (d[0][0] > 100) return null;          // case vide (dessin gris)
  if (d[0][0] > 75) return '?';
  return d.length === 1 || d[1][0] - d[0][0] >= 4 ? d[0][1] : '?';
}
// Plan de la maison : sections Mobilier, Conteneurs, Rayonnages (rangées de 3, 34 px entre deux sections).
// La liste défile (petite maison) : on cherche le défilement qui fait tomber les cases sur des cases.
const PLAN_TOP = 278, PLAN_BOTTOM = 809.5, PLAN_VIEW = 250;
// barre de défilement fine à droite du panneau (x ≈ 748) : piste de y = 258 à 808 ; renvoie 0 (en haut) à 1 (en bas)
function scrollThumb(img) {
  const { width: W, data: d } = img;
  let bestCol = null;
  for (let rx = 742; rx <= 754; rx += 0.5) {
    const { x } = toPx(img.width, img.height, [rx, 0, rx + 1, 1]);
    let top = -1, bot = -1, n = 0;
    for (let ry = 250; ry <= 816; ry++) {
      const { y } = toPx(img.width, img.height, [rx, ry, rx + 1, ry + 1]), k = (y * W + x) * 4;
      if ((d[k] + d[k + 1] + d[k + 2]) / 3 > 110) { n++; if (top < 0) top = ry; bot = ry; }
    }
    if (n > 40 && (!bestCol || n > bestCol.n)) bestCol = { n, top, bot };
  }
  return bestCol ? { top: bestCol.top, len: bestCol.bot - bestCol.top } : null;
}
function scrollOf(img) {
  const t = scrollThumb(img);
  if (!t) return 0;
  const free = 550 - t.len;
  return free > 5 ? Math.min(1, Math.max(0, (t.top - 258) / free)) : 0;
}
// Système de sécurité qui défile : R rangées de fusibles, la rangée d'alarmes, et (clôture) la case de barbelé.
// La taille du curseur donne la hauteur de la liste, sa place le défilement : chaque case lue va à sa vraie place.
const VIEW_H = 567, TRACK = 550, VIEW_BOTTOM = 809.5;
const secBottom = (R, wire) => 278 + R * 124.5 + 34 + 119 + (wire ? 124.5 : 0);
const secMaxScroll = (R, wire) => Math.max(0, secBottom(R, wire) - VIEW_BOTTOM);
function secLayouts(thumb) {
  const out = [];
  for (let R = 1; R <= 9; R++) for (const wire of [0, 1]) {
    const m = secMaxScroll(R, wire);
    if (!m) continue;
    const len = TRACK * VIEW_H / (VIEW_H + m);
    if (Math.abs(len - thumb.len) <= 14) out.push({ R, wire, o: Math.min(1, Math.max(0, (thumb.top - 258) / (TRACK - thumb.len))) * m });
  }
  return out;
}
function planLayout(spec) {
  const out = [];
  let y = PLAN_TOP;
  const sections = [['furn', spec.furn.length], ['cont', spec.cont], ['rack', spec.rack]];
  sections.forEach(([sec, n], k) => {
    for (let i = 0; i < n; i++) out.push({ sec, i, kind: sec === 'furn' ? spec.furn[i] : sec, x: CELL_X[i % 3], y: y + Math.floor(i / 3) * 124.5 });
    y += Math.ceil(n / 3) * 124.5 + 34;
  });
  return out;
}
// Plan d'une structure : sections dans l'ordre du jeu (relevé sur tes captures du labo et de la salle de culture)
const STRUCT_PLAN_SECTIONS = {
  chem_lab: [['equip', ['labequip', 'labequip', 'labequip']], ['lfurn', ['first_aid']], ['lrack', ['rack']]],
  grow_room: [['gtable', Array(6).fill('table')], ['lfurn', ['first_aid']], ['xcont', ['cont']], ['lrack', ['rack', 'rack']]],
  // d'après les guides de joueurs (pas encore vu en jeu)
  workshop: [['wbench', Array(4).fill('wb')], ['xcont', ['cont', 'cont']], ['lrack', Array(4).fill('rack')]],
  car_garage: [['xcont', ['cont', 'cont']], ['lrack', ['rack']]],
  large_car_garage: [['xcont', ['cont', 'cont']], ['lrack', ['rack', 'rack']]],
};
async function readStructPlan(img, id) {
  const secs = STRUCT_PLAN_SECTIONS[id];
  if (!secs) return null;
  const cells = [];
  let y = PLAN_TOP;
  for (const [sec, kinds] of secs) {
    kinds.forEach((kind, i) => cells.push({ sec, i, kind, x: CELL_X[i % 3], y: y + Math.floor(i / 3) * 124.5 }));
    y += Math.ceil(kinds.length / 3) * 124.5 + 34;
  }
  const maxScroll = Math.max(0, Math.max(...cells.map((c) => c.y)) + 119 - PLAN_BOTTOM);
  const visible = (c, o) => c.y - o >= PLAN_VIEW - 6 && c.y - o + 119 <= PLAN_BOTTOM + 6;
  const o = maxScroll ? scrollOf(img) * maxScroll : 0;
  const out = {};
  for (const c of cells) (out[c.sec] ||= [])[c.i] = visible(c, o) ? await readBox(img, c.x, c.y - o, c.kind) : '~';
  return out;
}
async function readHousePlan(img, house) {
  const spec = HOUSE_SLOTS[house];
  if (!spec) return null;
  const cells = planLayout(spec), maxScroll = Math.max(0, Math.max(...cells.map((c) => c.y)) + 119 - PLAN_BOTTOM);
  const visible = (c, o) => c.y - o >= PLAN_VIEW - 6 && c.y - o + 119 <= PLAN_BOTTOM + 6;
  const best = maxScroll ? scrollOf(img) * maxScroll : 0;
  const out = { furn: [], cont: [], rack: [] };
  for (const c of cells) out[c.sec][c.i] = visible(c, best) ? await readBox(img, c.x, c.y - best, c.kind) : '~';
  return out;
}
// icônes des structures (robrun.info), dans l'ordre de assets/build.webp
const BUILD_ICONS = ['car_garage', 'large_car_garage', 'car_lift', 'workshop', 'warehouse', 'grow_room', 'chem_lab', 'helipad'];
let buildRefs = null;
async function loadPlaced(url, count, scales) {
  const im = new Image();
  im.src = new URL(url, import.meta.url).href;
  await im.decode();
  const c = document.createElement('canvas'); c.width = im.naturalWidth; c.height = im.naturalHeight;
  const x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(im, 0, 0);
  const all = x.getImageData(0, 0, c.width, c.height).data;
  return Array.from({ length: count }, (_, i) => {
    // cadre de l'icône (pixels opaques) dans sa case de 96 px (planche de 16 colonnes)
    const ox0 = (i % 16) * 96, oy0 = Math.floor(i / 16) * 96;
    let x0 = 96, y0 = 96, x1 = -1, y1 = -1;
    for (let v = 0; v < 96; v++) for (let u = 0; u < 96; u++) if (all[((oy0 + v) * c.width + ox0 + u) * 4 + 3] > 100) { x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v); }
    return scales.map((f) => {
      const w = Math.round(48 * f), h = Math.round(w * (y1 - y0 + 1) / (x1 - x0 + 1));
      const t = document.createElement('canvas'); t.width = w; t.height = h;
      const tx = t.getContext('2d', { willReadFrequently: true });
      tx.imageSmoothingQuality = 'high';
      tx.drawImage(im, ox0 + x0, oy0 + y0, x1 - x0 + 1, y1 - y0 + 1, 0, 0, w, h);
      return { w, h, data: tx.getImageData(0, 0, w, h).data };
    });
  });
}
const buildIcons = async () => (buildRefs ||= await loadPlaced('../assets/build.webp', BUILD_ICONS.length, PLACE_SCALES));
// structure posée dans une case de la parcelle : null (vide), id, '?' ou '~'
async function readStruct(img, x, y) {
  const s = cellState(img, x, y);
  if (s.state === 'empty') return null;
  if (s.state !== 'filled') return '~';
  const refs = await buildIcons(), cell = cellPixels(img, x, y);
  const d = refs.map((r, i) => [placedDistance(cell, r), BUILD_ICONS[i]]).sort((a, b) => a[0] - b[0]);
  if (globalThis.DEBUG_OCR) console.log('structure', x, y, d.slice(0, 3).map((e) => e[1] + ' ' + e[0].toFixed(1)).join(' · '));
  return d[0][0] < 90 && d[1][0] - d[0][0] > 20 ? d[0][1] : '?';
}
const BUILD_KEYS = BASE.filter((b) => b.s === 'build').map((b) => ({ id: b.id, key: norm(b.fr) }));

// Meubles et véhicules identifiables par le titre de leur panneau.
const TITLED = BASE.filter((b) => b.g === 'furn' || b.s === 'cars').map((b) => ({ id: b.id, key: norm(b.fr) }));
const HOUSE_KEYS = HOUSES.map((h) => ({ id: h.id, key: norm(h.fr) }));

export function similarity(a, b) {
  if (!a || !b) return 0;
  // la police du jeu fait confondre E et F à la lecture : on les traite pareil
  a = a.replace(/F/g, 'E'); b = b.replace(/F/g, 'E');
  const m = a.length, n = b.length, d = Array.from({ length: m + 1 }, (_, i) => [i]);
  for (let j = 1; j <= n; j++) d[0][j] = j;
  for (let i = 1; i <= m; i++) for (let j = 1; j <= n; j++) {
    d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
  }
  return 1 - d[m][n] / Math.max(m, n);
}

// Meilleure correspondance ; null si deux noms sont aussi proches (ex. Royal E / Royal J).
function bestMatch(text, list, min = 0.75) {
  let best = null, bs = -1, second = -1;
  for (const e of list) {
    const s = similarity(text, e.key);
    if (s > bs) { second = bs; bs = s; best = e; } else if (s > second) second = s;
  }
  return bs >= min && bs > second ? best : null;
}

// frame : canvas contenant l'image du jeu ; img : son ImageData.
// Retourne { screen, findings: [...] }.
export async function analyze(frame, img) {
  const W = frame.width, H = frame.height;
  const findings = [];

  setTransform(null);
  recordBoxes();
  const res = await analyzeAll(frame, img, W, H, findings);
  return { ...res, boxes: takeBoxes(), calib: calibInfo(W, H) };
}

// Calibrage : dès le début du partage, la position de l'interface est prévue d'après la résolution ;
// dès qu'un panneau est vu, elle est mesurée sur ses titres (recherche à ±100 px) et gardée pour la suite.
let calib = null, lastKind = 'prévue', panelSeen = false;
export function resetCalibration() { calib = null; lastKind = 'prévue'; }
export function calibInfo(W, H) {
  const t = calib && calib.W === W && calib.H === H ? calib.t : modelTransform(W, H);
  return { W, H, s: t.s, ox: Math.round(t.ox), oy: Math.round(t.oy), kind: calib && calib.W === W && calib.H === H ? 'mesurée' : 'prévue', used: lastKind };
}
function panelTf(img, W, H) {
  const m = panelTransform(img);
  panelSeen = !!m;
  if (m) { calib = { W, H, t: m }; lastKind = 'mesurée sur cette image'; return m; }
  if (calib && calib.W === W && calib.H === H) { lastKind = 'calibrage gardé'; return calib.t; }
  lastKind = 'prévue d\'après la résolution';
  return modelTransform(W, H);
}

async function analyzeAll(frame, img, W, H, findings) {
  if (looksLikeTree(img)) return analyzeTree(frame, img);
  // panneaux : position et taille de l'interface mesurées sur les titres (panneau de gauche et « SAC »)
  const tf = panelTf(img, W, H);
  setTransform(tf);
  const r = await analyzePanel(frame, img, W, H, findings);
  if (r) { setTransform(null); return r; }
  // bureau de blanchiment (panneau plus étroit, mais le « SAC » est là) : même position d'interface
  if (!panelSeen) setTransform(null);
  const o = await analyzeOther(frame, img, W, H, findings);
  setTransform(null);
  return o;
}

async function analyzePanel(frame, img, W, H, findings) {

  // 1) Panneau de gauche (coffre, meuble, maison, terrain, voiture…)
  // titre : relu un peu plus haut puis plus bas si la lecture ne donne aucun écran connu (« ROYAL » sans le « E »…)
  const known = (s) => ['SYSTEME DE SECURITE', 'PLAN DE STRUCTURE', 'PLAN DE LA MAISON', 'TABLE DE CULTURE'].some((k) => similarity(s.slice(0, k.length), k) > 0.75)
    || similarity(s, 'PARCELLE DE TERRAIN') > 0.75 || !!bestMatch(s, TITLED);
  let t = '';
  for (const [dx, dy] of panelSeen ? [[0, 0], [2, 0], [0, 1], [-2, 0], [0, -2], [2, 2]] : [[0, 0]]) {
    const [x0, y0, x1, y1] = ZONES.panelTitle, s = norm((await read(frame, W, H, [x0 + dx, y0 + dy, x1 + dx, y1 + dy], 'text')).text);
    if (!t) t = s;
    if (known(s)) { t = s; break; }
  }
  if (globalThis.DEBUG_OCR) console.log('titre', t);
  if (t.length >= 4) {
    // système de sécurité : fusibles (rangées de 3), puis « Modules spéciaux » et 3 alarmes
    if (similarity(t.slice(0, 19), 'SYSTEME DE SECURITE') > 0.75) {
      let rows = 0;
      for (let k = 1; k <= 4 && !rows; k++) {
        const y = 278 + k * 124.5;
        if (similarity(norm((await read(frame, W, H, [368, y + 6, 600, y + 31], 'sub')).text), 'MODULES SPECIAUX') > 0.7) rows = k;
      }
      const kind = (s, b) => (s.state === 'empty' ? null : s.state !== 'filled' ? '~' : DEF.find((x) => x.s === b && x.t === s.tier)?.id ?? '?');
      const thumb = scrollThumb(img);
      if (thumb && thumb.len < TRACK - 5) {
        // la liste défile : une lecture par disposition possible (l'appli garde celle qui correspond à un bâtiment)
        const seen = (y) => y >= PLAN_VIEW - 6 && y + 119 <= PLAN_BOTTOM + 6;
        const options = [];
        for (const L of secLayouts(thumb)) {
          const lab = 278 + L.R * 124.5 - L.o;
          if (lab + 31 <= PLAN_BOTTOM && lab + 6 >= PLAN_VIEW && similarity(norm((await read(frame, W, H, [368, lab + 6, 600, lab + 31], 'sub')).text), 'MODULES SPECIAUX') < 0.7) continue;
          const fuses = [];
          for (let r = 0; r < L.R; r++) { const y = 278 + r * 124.5 - L.o; for (const x of CELL_X) fuses.push(seen(y) ? kind(cellState(img, x, y), 'fuse') : '~'); }
          const ya = lab + 34, yw = ya + 124.5;
          const alarms = CELL_X.map((x) => (seen(ya) ? kind(cellState(img, x, ya), 'alarm') : '~'));
          options.push({ fuses, alarms, wire: L.wire ? [seen(yw) ? kind(cellState(img, CELL_X[0], yw), 'wire') : '~'] : null, fence: !!L.wire });
        }
        if (!options.length) return { screen: 'Système de sécurité (liste qui défile non reconnue)', findings };
        findings.push({ type: 'security', options });
        return { screen: `Système de sécurité (${options.map((o) => o.fuses.length + ' fusibles').join(' ou ')}, liste qui défile)`, findings };
      }
      if (!rows) return { screen: 'Système de sécurité (non reconnu)', findings };
      const fuses = [];
      for (let r = 0; r < rows; r++) for (const x of CELL_X) fuses.push(kind(cellState(img, x, 278 + r * 124.5), 'fuse'));
      const alarms = CELL_X.map((x) => kind(cellState(img, x, 278 + rows * 124.5 + 34), 'alarm'));
      const wire = [kind(cellState(img, CELL_X[0], 278 + rows * 124.5 + 34 + 124.5), 'wire')];
      // sans défilement : barbelé lu sous les alarmes (seules les clôtures en ont un)
      findings.push({ type: 'security', options: [{ fuses, alarms, wire, fence: wire[0] !== '~' }] });
      return { screen: `Système de sécurité (${fuses.length} fusibles)`, findings };
    }
    // table de culture : onglet des buissons (6 cases) ou « Accélération du processus » (3 améliorations)
    if (similarity(t.slice(0, 16), 'TABLE DE CULTURE') > 0.75) {
      const sub = norm((await read(frame, W, H, [368, 254, 620, 274], 'sub')).text);
      // onglet des améliorations : sous-titre lu, ou forme de l'écran (rangée de 3 cases sous un sous-titre, rien en dessous)
      const row2 = cellState(img, CELL_X[0], 382).state, up = cellState(img, CELL_X[0], 278).state;
      if (similarity(sub.slice(0, 25), 'ACCELERATION DU PROCESSUS') > 0.7 || (row2 === 'hidden' && up !== 'hidden' && cellState(img, CELL_X[1], 402).state === 'hidden')) {
        // une amélioration de chaque : ventilateur (vert), pompe à eau (violet), lampe UV (jaune) ; la couleur suffit
        const BY_TIER = { 1: 'fan', 2: 'water_pump', 3: 'uv_lamp' }, upg = {}, places = ['uv_lamp', 'water_pump', 'fan'];
        CELL_X.forEach((x, i) => {
          const c = cellState(img, x, 278);
          if (c.state === 'empty') upg[places[i]] = null;
          else if (c.state === 'filled' && BY_TIER[c.tier]) upg[BY_TIER[c.tier]] = BY_TIER[c.tier];
        });
        findings.push({ type: 'growTable', upg });
        return { screen: 'Table de culture : améliorations', findings };
      }
      const bushes = [];
      for (let r = 0; r < 2; r++) for (const x of CELL_X) bushes.push(readBush(img, x, 258 + r * 124));
      findings.push({ type: 'growTable', bushes });
      return { screen: 'Table de culture : buissons', findings };
    }
    // plan d'une structure : « PLAN DE STRUCTURE [LABORATOIRE DE CHIMIE] »
    if (similarity(t.slice(0, 17), 'PLAN DE STRUCTURE') > 0.75) {
      const inside = norm(((t.match(/\[(.*)\]?/) || [])[1] || t.slice(18)).replace(/\]/g, ''));
      const s = bestMatch(inside, BUILD_KEYS, 0.6);
      if (s) findings.push({ type: 'struct', id: s.id });
      const plan = s ? await readStructPlan(img, s.id) : null;
      if (plan) findings.push({ type: 'structPlan', id: s.id, ...plan });
      return { screen: 'Plan de structure' + (s ? ' : ' + BASE.find((b) => b.id === s.id).fr : ''), findings };
    }
    if (similarity(t.slice(0, 17), 'PLAN DE LA MAISON') > 0.75) {
      const inside = (t.match(/\[(.*)\]?/) || [])[1] || t.slice(18);
      const h = bestMatch(norm(inside.replace(/\]/g, '')), HOUSE_KEYS, 0.6);
      if (h) findings.push({ type: 'house', id: h.id });
      const plan = h ? await readHousePlan(img, h.id) : null;
      if (plan) findings.push({ type: 'housePlan', house: h.id, ...plan });
      return { screen: 'Plan de la maison' + (h ? ' : ' + BASE.find((b) => b.id === h.id).fr : ''), findings };
    }
    if (similarity(t, 'PARCELLE DE TERRAIN') > 0.75) {
      const ht = slotTier(img, slotBox(0, 'first')), ft = slotTier(img, slotBox(1, 'first'));
      const h = ht >= 1 ? houseByTier(ht) : null, f = ft >= 0 ? fenceByTier(ft) : null;
      if (h) findings.push({ type: 'house', id: h.id });
      if (f) findings.push({ type: 'fence', id: f.id });
      findings.push({ type: 'structs', cells: [await readStruct(img, 371, 437), await readStruct(img, 495, 437)] });
      return { screen: 'Parcelle de terrain', findings };
    }
    const amountTxt = (await read(frame, W, H, ZONES.panelAmount, 'money')).text;
    const amount = /^\$\d/.test(amountTxt) ? parseNumber(amountTxt) : null;
    const named = bestMatch(t, TITLED);
    if (named) findings.push({ type: 'item', id: named.id });
    // table de collections : 3 places (collection supplémentaire, spéciale, unique), reconnues à la couleur de la case
    if (named && named.id === 'collection_table') {
      const cells = CELL_X.map((x, i) => { const c = cellState(img, x, 278); return c.state === 'empty' ? null : c.state === 'filled' && c.tier === i + 1 ? `collection_${i + 1}` : '~'; });
      findings.push({ type: 'furnUpg', owner: 'collection_table', cells });
    }
    // rayonnage ouvert : ses cargaisons (3 par rangée)
    if (named && RACK_CAP[named.id]) {
      const cells = [];
      for (let r = 0; r < RACK_CAP[named.id] / 3; r++) for (const x of CELL_X) cells.push(await readCargo(img, x, 258 + r * 124));
      findings.push({ type: 'rackContent', id: named.id, cells });
    }
    // voiture : capot (améliorations) ou coffre (sacs de coffre, porte-bagages)
    if (named && CAR_SLOTS[named.id]) {
      const sub = norm((await read(frame, W, H, [368, 254, 620, 274], 'sub')).text);
      if (similarity(sub.slice(0, 13), 'POUR LE CAPOT') > 0.7) {
        const parts = [];
        HOOD.forEach((row, r) => row.forEach((key, c) => { if (key) parts.push({ key, id: readPart(img, CELL_X[c], 284 + r * 124, key, TUNE) }); }));
        findings.push({ type: 'carHood', car: named.id, parts });
      } else if (similarity(sub.slice(0, 6), 'COFFRE') > 0.7) {
        const cap = CAR_SLOTS[named.id];
        findings.push({ type: 'carTrunk', car: named.id,
          crow: CELL_X.slice(0, cap.crow).map((x) => readPart(img, x, 284, 'trunk', TUNE)),
          ccargo: CELL_X.slice(0, cap.ccargo).map((x) => readPart(img, x, 444, 'cargo_rack', TUNE)) });
      }
    }
    if (amount != null) {
      const title = named ? BASE.find((b) => b.id === named.id).fr : t.charAt(0) + t.slice(1).toLowerCase();
      findings.push({ type: 'container', title, amount });
    }
    if (named || amount != null) return { screen: named ? BASE.find((b) => b.id === named.id).fr : t, findings };
    // écrans reconnus mais pas encore lus automatiquement
    for (const k of ['CLES DE VOITURES']) {
      if (similarity(t, k) > 0.75) return { screen: k[0] + k.slice(1).toLowerCase() + ' (à saisir à la main pour l\'instant)', findings };
    }
  }

  return null;
}

async function analyzeOther(frame, img, W, H, findings) {
  // 2) Bureau de blanchiment : espèces stockées + compte bancaire
  const lt = norm((await read(frame, W, H, ZONES.launderTitle, 'text')).text);
  if (similarity(lt, 'BUREAU DE BLANCHIMENT') > 0.7) {
    const cash = (await read(frame, W, H, ZONES.launderCash, 'money')).text;
    if (/^\$\d/.test(cash)) findings.push({ type: 'launderStock', value: parseNumber(cash) });
    const bank = parseNumber((await read(frame, W, H, ZONES.bank, 'money')).text);
    if (bank != null) findings.push({ type: 'bank', value: bank });
    return { screen: 'Bureau de blanchiment', findings };
  }

  // 3) Écran Autorité : peine totale du personnage
  const at = norm((await read(frame, W, H, ZONES.authTitle, 'text')).text);
  if (similarity(at, 'AUTORITE') > 0.7) {
    const v = parseNumber((await read(frame, W, H, ZONES.authValue, 'money')).text);
    if (v != null) findings.push({ type: 'authority', value: v });
    return { screen: 'Autorité', findings };
  }

  return { screen: null, findings };
}

// Arbre de Lenny : on repère les cases, on cale le plan de l'arbre dessus,
// puis chaque case vue est notée apprise (fond gris clair) ou non.
let treeSize = 0;
async function analyzeTree(frame, img) {
  // en haut à droite : argent blanchi (avec la carte) et argent liquide de toute la maison
  const money = [];
  const bank = parseNumber((await read(frame, frame.width, frame.height, ZONES.treeBank, 'money')).text);
  if (bank != null) money.push({ type: 'bank', value: bank });
  const cashTxt = (await read(frame, frame.width, frame.height, ZONES.treeCash, 'darkmoney')).text;
  const cash = parseNumber(cashTxt.replace(/^[$5S]/, '')); // le « $ » est parfois lu « 5 »
  if (cash != null && /^[$5S]\d/.test(cashTxt)) money.push({ type: 'houseCash', value: cash });
  let { nodes, size } = findNodes(img, treeSize || undefined);
  let fit = fitTree(nodes, NODES);
  if (!fit && treeSize) { ({ nodes, size } = findNodes(img)); fit = fitTree(nodes, NODES); }
  treeSize = fit ? size : 0;
  if (!fit) return { screen: 'Arbre de Lenny (position non reconnue, dézoome un peu)', findings: money };
  return {
    screen: `Arbre de Lenny (${fit.inliers} livraisons visibles)`,
    findings: [...money, { type: 'tree', learned: fit.matches.filter((m) => m.done).map((m) => m.node), seen: fit.matches.map((m) => m.node) }],
  };
}
