// Reconnaît l'écran affiché dans le jeu et en extrait les informations utiles.
import { ZONES, slotBox, slotTier, looksLikeTree, findNodes, fitTree } from './vision.js?v=20261218220819';
import { read, parseNumber, norm } from './ocr.js?v=20261218220819';
import { BASE, NODES } from './data.js?v=20261218220819';
import { HOUSES, houseByTier, fenceByTier } from './calc.js?v=20261218220819';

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

  if (looksLikeTree(img)) return analyzeTree(frame, img);

  // 1) Panneau de gauche (coffre, meuble, maison, terrain, voiture…)
  const t = norm((await read(frame, W, H, ZONES.panelTitle, 'text')).text);
  if (globalThis.DEBUG_OCR) console.log('titre', t);
  if (t.length >= 4) {
    if (similarity(t.slice(0, 17), 'PLAN DE LA MAISON') > 0.75) {
      const inside = (t.match(/\[(.*)\]?/) || [])[1] || t.slice(18);
      const h = bestMatch(norm(inside.replace(/\]/g, '')), HOUSE_KEYS, 0.6);
      if (h) findings.push({ type: 'house', id: h.id });
      return { screen: 'Plan de la maison', findings };
    }
    if (similarity(t, 'PARCELLE DE TERRAIN') > 0.75) {
      const ht = slotTier(img, slotBox(0, 'first')), ft = slotTier(img, slotBox(1, 'first'));
      const h = ht >= 1 ? houseByTier(ht) : null, f = ft >= 0 ? fenceByTier(ft) : null;
      if (h) findings.push({ type: 'house', id: h.id });
      if (f) findings.push({ type: 'fence', id: f.id });
      return { screen: 'Parcelle de terrain', findings };
    }
    const amountTxt = (await read(frame, W, H, ZONES.panelAmount, 'money')).text;
    const amount = /^\$\d/.test(amountTxt) ? parseNumber(amountTxt) : null;
    const named = bestMatch(t, TITLED);
    if (named) findings.push({ type: 'item', id: named.id });
    if (amount != null) {
      const title = named ? BASE.find((b) => b.id === named.id).fr : t.charAt(0) + t.slice(1).toLowerCase();
      findings.push({ type: 'container', title, amount });
    }
    if (named || amount != null) return { screen: named ? BASE.find((b) => b.id === named.id).fr : t, findings };
    // écrans reconnus mais pas encore lus automatiquement
    for (const k of ['CLES DE VOITURES', 'SYSTEME DE SECURITE']) {
      if (similarity(t, k) > 0.75) return { screen: k[0] + k.slice(1).toLowerCase() + ' (à saisir à la main pour l\'instant)', findings };
    }
  }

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
