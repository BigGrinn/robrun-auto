// Parcelle de terrain, plan de la maison, systèmes de sécurité et salle de culture,
// présentés comme dans le jeu : des emplacements à cliquer, remplis avec l'icône de l'objet
// sur la couleur de son niveau.
import { BASE, NODES } from './data.js?v=20261224234626';
import { CARGO } from './cargo.js?v=20261224234626';
import { BASE_BY_ID, HOUSES, FENCES, ASSET_RATE, FULL_VALUE, CARGO_IDS } from './calc.js?v=20261224234626';

const ROMAN = ['0', 'I', 'II', 'III', 'IV'];
const money = (n) => (Math.round(n || 0)).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ') + ' $';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// icône = case de l'arbre de Lenny correspondante (assets/icons.webp) ; sinon même nom dans l'arbre
const ICON_NODE = {
  trailer: 34, small_house: 38, mesh_fence: 33, metal_fence: 37, concrete_fence: 44,
  car_garage: 39, large_car_garage: 45, car_lift: 35, workshop: 40, warehouse: 46, grow_room: 121, chem_lab: 122, helipad: 49,
  cargo_workbench: 53, contraband_workbench: 52, collection_table: 56, first_aid: 50, grow_table: 123, lab_table: 124,
  reactor_1: 125, reactor_2: 128, reactor_3: 132,
  rack_s: 55, rack_m: 63, rack_l: 72, cage_s: 64, cage_m: 73, // cage_l : case cachée sur les captures, pas d'icône
  stand_s: 54, stand_m: 62, stand_l: 71, safe_s: 61, safe_m: 70, safe_l: 76,
  fuse_1: 36, fuse_2: 41, fuse_3: 47, alarm_location: 43, alarm_owner: 42, alarm_clan: 48,
  barbed_wire_1: 171, barbed_wire_2: 172, fan: 126, water_pump: 131, uv_lamp: 136,
};
const norm = (s) => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
for (const b of BASE) if (!(b.id in ICON_NODE)) {
  const n = NODES.find((x) => norm(x.fr) === norm(b.fr));
  if (n) ICON_NODE[b.id] = n.i;
}

// Catégories d'emplacements : ce qu'on peut y poser
export const SLOT_CATS = {
  furn: { label: 'Mobilier', empty: 'Meuble', accepts: (b) => b.s === 'work' },
  cont: { label: 'Conteneurs', empty: 'Conteneur', accepts: (b) => /^(safe|stand)_/.test(b.id) },
  rack: { label: 'Rayonnages', empty: 'Rayonnage', accepts: (b) => /^(rack|cage)_/.test(b.id) },
  struct: { label: 'Structures supplémentaires', empty: 'Structure', accepts: (b) => b.s === 'build' },
  hfuse: { label: 'Amélioration de la défense', empty: 'Fusible', accepts: (b) => b.s === 'fuse' },
  hmod: { label: 'Modules spéciaux', empty: 'Alarme', accepts: (b) => b.s === 'alarm' },
  ffuse: { label: 'Amélioration de la défense', empty: 'Fusible', accepts: (b) => b.s === 'fuse' },
  fmod: { label: 'Modules spéciaux', empty: 'Alarme', accepts: (b) => b.s === 'alarm' },
  fwire: { label: 'Fil barbelé', empty: 'Barbelé', accepts: (b) => b.s === 'wire' },
  gtable: { label: 'Tables de culture', empty: 'Table', accepts: (b) => b.id === 'grow_table' },
  gupg: { label: 'Améliorations', empty: 'Amélioration', accepts: (b) => b.s === 'grow' },
  gbush: { label: 'Buissons', empty: 'Buisson', accepts: (b) => b.s === 'bush' },
  sfuse: { label: 'Amélioration de la défense', empty: 'Fusible', accepts: (b) => b.s === 'fuse', manual: true },
  smod: { label: 'Modules spéciaux', empty: 'Alarme', accepts: (b) => b.s === 'alarm', manual: true },
  // place de la voiture personnelle ; les autres voitures (garages) restent dans « Autres biens »
  car: { label: 'Véhicule', empty: 'Voiture', accepts: (b) => b.s === 'cars' && b.id in CAR_SLOTS, manual: true },
  lreact: { label: 'Réacteur chimique', empty: 'Réacteur', accepts: (b) => /^reactor_/.test(b.id), manual: true },
  lfreez: { label: 'Congélateur industriel', empty: 'Congélateur', accepts: (b) => /^freezer_/.test(b.id), manual: true },
  ltable: { label: 'Table de laboratoire', empty: 'Table de labo', accepts: (b) => b.id === 'lab_table', manual: true },
  lrupg: { label: 'Améliorations du réacteur', empty: 'Amélioration', accepts: (b) => ['engine', 'thermometer', 'converter'].includes(b.id), manual: true },
  lfupg: { label: 'Améliorations du congélateur', empty: 'Amélioration', accepts: (b) => ['evaporator', 'coolant'].includes(b.id), manual: true },
  ltupg: { label: 'Amélioration de la table', empty: 'Amélioration', accepts: (b) => b.id === 'lab_scales', manual: true },
  lfurn: { label: 'Mobilier', empty: 'Premiers secours', accepts: (b) => b.id === 'first_aid', manual: true },
  lrack: { label: 'Rayonnages', empty: 'Rayonnage', accepts: (b) => /^(rack|cage)_/.test(b.id), manual: true },
  lcargo: { label: 'Cargaisons', empty: 'Cargaison', accepts: (b) => CARGO_IDS.has(b.id), manual: true },
  fupg: { label: 'Améliorations', empty: 'Amélioration', accepts: (b) => FUPG_ALL.has(b.id), manual: true },
  wbench: { label: 'Établis', empty: 'Établi', accepts: (b) => b.id === 'cargo_workbench' || b.id === 'contraband_workbench', manual: true },
  xcont: { label: 'Conteneurs', empty: 'Conteneur', accepts: (b) => /^(safe|stand)_/.test(b.id), manual: true },
  rcargo: { label: 'Contenu', empty: 'Vide', accepts: (b) => CARGO_IDS.has(b.id), manual: true },
  crow: { label: 'Sacs de coffre', empty: 'Sacs de coffre', accepts: (b) => /^trunk_/.test(b.id), manual: true },
  ccargo: { label: 'Porte-bagages', empty: 'Porte-bagages', accepts: (b) => /^cargo_rack_/.test(b.id), manual: true },
  ctune: { label: 'Améliorations de la voiture', empty: 'Amélioration', accepts: (b) => b.s === 'tune', manual: true },
};
// laboratoire de chimie : un meuble de chaque (à confirmer), chacun avec ses places d'amélioration
export const LAB = [
  { kind: 'lreact', label: 'Réacteur chimique', accepts: (b) => /^reactor_/.test(b.id), upg: 'lrupg', types: ['engine', 'thermometer', 'converter'] },
  { kind: 'lfreez', label: 'Congélateur industriel', accepts: (b) => /^freezer_/.test(b.id), upg: 'lfupg', types: ['evaporator', 'coolant'] },
  { kind: 'ltable', label: 'Table de laboratoire', accepts: (b) => b.id === 'lab_table', upg: 'ltupg', types: ['lab_scales'] },
];
const LAB_UPG = Object.fromEntries(LAB.map((m) => [m.upg, m]));
const LAB_FURN = Object.fromEntries(LAB.map((m) => [m.kind, m]));
// places de cargaison de chaque rayonnage (robrun.info) ; chaque rayonnage a un bloc de 12 places
export const RACK_CAP = { rack_s: 6, rack_m: 9, rack_l: 12, cage_s: 6, cage_m: 9, cage_l: 12 };
const RACK_BLOCK = 12;
// rayonnages posés : ceux de la maison (blocs 0 et 1), puis celui de chaque laboratoire (bloc 2 + place de la structure)
const HOUSE_RACKS = 2;
// places des structures qui ont un plan (relevées en jeu) : meuble de premiers secours, conteneurs, rayonnages
// places de chaque structure (labo, salle de culture : relevés en jeu ; atelier et garages : guides de joueurs)
// blocs : 1 meuble, 4 établis, 2 conteneurs, 4 rayonnages par structure
export const STRUCT_RACKS = 4;
const STRUCT_PLAN = {
  chem_lab: { lfurn: 1, lrack: 1 }, grow_room: { lfurn: 1, xcont: 1, lrack: 2 },
  workshop: { wbench: 4, xcont: 2, lrack: 4 }, car_garage: { xcont: 2, lrack: 1 }, large_car_garage: { xcont: 2, lrack: 2 },
};
export const PER_STRUCT = { lfurn: 1, wbench: 4, xcont: 2, lrack: STRUCT_RACKS };
// anciennes sauvegardes : 1 conteneur et 2 rayonnages par structure
export const OLD_PER_STRUCT = { xcont: 1, lrack: 2 };
function structSpotOk(st, kind, i) {
  const k = Math.floor(i / PER_STRUCT[kind]);
  return i % PER_STRUCT[kind] < (STRUCT_PLAN[st.slots.struct[k]]?.[kind] || 0);
}
export function allRacks(st) {
  const out = [];
  st.slots.rack.slice(0, capacity(st, 'rack')).forEach((id, j) => { if (RACK_CAP[id]) out.push({ id, j, where: 'maison' }); });
  st.slots.lrack.slice(0, STRUCT_SLOTS * STRUCT_RACKS).forEach((id, i) => { if (RACK_CAP[id] && structSpotOk(st, 'lrack', i)) out.push({ id, j: HOUSE_RACKS + i, where: BASE_BY_ID.get(st.slots.struct[Math.floor(i / STRUCT_RACKS)]).fr.toLowerCase() }); });
  return out;
}
export const RACK_SLOTS = RACK_BLOCK;
// coffre de chaque voiture (robrun.info) : places pour les sacs de coffre (rangées) et les porte-bagages (cargaison)
// voitures (partie Biens) : chaque voiture n a ses places à partir de n × TUNE_TYPES.length (améliorations)
// et de n × CAR_BLOCK (sacs de coffre, porte-bagages)
export const MAX_CARS = 8, CAR_BLOCK = 3;
// améliorations du mobilier : un bloc de 3 places par meuble de la maison (places 0 à 3), puis le bureau de blanchiment (bloc 4)
const FUPG_BLOCK = 3, FUPG_BUREAU = 4, LCARGO_MAX = 40;
const FUPG_TYPE = {
  locksmith: { fr: 'Outils de serrurerie', ids: ['locksmith'] }, cargo_saw: { fr: 'Scie à cargaison', ids: ['cargo_saw'] }, vise: { fr: 'Étau d\'établi', ids: ['vise'] },
  printer: { fr: 'Imprimante d\'étiquettes', ids: ['printer_1', 'printer_3'] }, toolbox: { fr: 'Caisse à outils', ids: ['toolbox_2', 'toolbox_3'] },
  counter: { fr: 'Compteuse de billets', ids: ['counter_1', 'counter_2', 'counter_3'] },
  // table de collections : 3 places, une par collection (relevé en jeu)
  col1: { fr: 'Collection supplémentaire', ids: ['collection_1'] }, col2: { fr: 'Collection spéciale', ids: ['collection_2'] }, col3: { fr: 'Collection unique', ids: ['collection_3'] },
};
const FUPG_FOR = { cargo_workbench: ['locksmith', 'cargo_saw', 'vise'], contraband_workbench: ['printer', 'toolbox'], collection_table: ['col1', 'col2', 'col3'], bureau: ['counter'] };
const FUPG_ALL = new Set(Object.values(FUPG_TYPE).flatMap((t) => t.ids));
// place une amélioration de meuble dans la première place libre qui l'accepte (false si aucune)
// ancienne place unique de la table de collections : la collection va à la place de son niveau
export function fixCollections(st) {
  const arr = st.slots.fupg || [];
  for (let b = 0; b < FUPG_BUREAU; b++) {
    if (st.slots.furn[b] !== 'collection_table') continue;
    const id = arr[b * FUPG_BLOCK], m = /^collection_(\d)$/.exec(id || '');
    if (m && m[1] !== '1') { arr[b * FUPG_BLOCK] = null; while (arr.length <= b * FUPG_BLOCK + 2) arr.push(null); arr[b * FUPG_BLOCK + (+m[1] - 1)] = id; }
  }
}
// bloc de places d'amélioration d'un meuble de la maison (−1 s'il n'est pas posé)
export const furnUpgradeBlock = (st, id) => { const b = st.slots.furn.indexOf(id); return b < 0 ? -1 : b * FUPG_BLOCK; };
export function placeFurnUpgrade(st, id) {
  if (!FUPG_ALL.has(id)) return false;
  const arr = st.slots.fupg || (st.slots.fupg = []);
  for (let i = 0; i < (FUPG_BUREAU + 1) * FUPG_BLOCK; i++) if (!arr[i] && fupgType(st, i)?.ids.includes(id)) { while (arr.length <= i) arr.push(null); arr[i] = id; return true; }
  return false;
}
const fupgOwner = (st, b) => (b === FUPG_BUREAU ? (st.house ? 'bureau' : null) : st.slots.furn[b] || null);
const fupgType = (st, i) => FUPG_TYPE[FUPG_FOR[fupgOwner(st, Math.floor(i / FUPG_BLOCK))]?.[i % FUPG_BLOCK]];
export const CAR_SLOTS = {
  longhorn_van: { crow: 2, ccargo: 3 }, fukurou_tensa: { crow: 1, ccargo: 1 }, royal_e: { crow: 1, ccargo: 1 },
  longhorn_titan: { crow: 2, ccargo: 1 }, royal_j: { crow: 3, ccargo: 2 }, longhorn_wild: { crow: 1, ccargo: 1 },
  buletti: { crow: 1, ccargo: 0 },
  // hélicoptère : pas d'améliorations
  romanov_r8: { crow: 0, ccargo: 0, heli: true },
};
// Emplacements par maison et par clôture (relevés en jeu ; « guess » = à confirmer)
export const HOUSE_SLOTS = {
  // mobilier : chaque emplacement n'accepte qu'un type de meuble (silhouette dans le jeu)
  trailer: { furn: ['bench', 'collection'], cont: 2, rack: 1, hfuse: 9, hmod: 3 },
  small_house: { furn: ['bench', 'bench', 'first_aid', 'collection'], cont: 7, rack: 2, hfuse: 27, hmod: 3 },
};
export const FENCE_SLOTS = {
  farm_fence: { ffuse: 0, fmod: 0, fwire: 0, none: true },
  mesh_fence: { ffuse: 3, fmod: 3, fwire: 1 },
  metal_fence: { ffuse: 6, fmod: 3, fwire: 1 },
  concrete_fence: { ffuse: 9, fmod: 3, fwire: 1 },
};
// système de sécurité des structures supplémentaires (fusibles d'après robrun.info, 3 alarmes chacune)
export const STRUCT_FUSES = { car_garage: 6, large_car_garage: 12, warehouse: 15, workshop: 9, grow_room: 9, chem_lab: 6 };
const SFUSE_BLOCK = 15, SMOD_BLOCK = 3;
// listes libres : toujours un emplacement vide de plus, jusqu'à ce maximum
// par salle de culture : 6 tables ; sur chaque table, 1 amélioration de chaque type et 6 buissons
const TBL_UPG = 3, TBL_BUSH = 6;
const PER_ROOM = { gtable: 6, gupg: 6 * TBL_UPG, gbush: 6 * TBL_BUSH };
// améliorations, dans l'ordre des places sur une table : ventilateur, pompe à eau, lampe UV
const UPGRADES = BASE.filter((b) => b.s === 'grow');
// table qui porte la place i d'une amélioration ou d'un buisson
const tableOf = (kind, i) => kind === 'gupg' ? Math.floor(i / TBL_UPG) : kind === 'gbush' ? Math.floor(i / TBL_BUSH) : null;
const tableHas = (st, t) => st.slots.gtable[t] === 'grow_table';
const STRUCT_SLOTS = 2; // structures supplémentaires sur la parcelle
const FURN_TYPES = {
  bench: { empty: 'Établi de cargaison', accepts: (b) => b.id === 'cargo_workbench' },
  first_aid: { empty: 'Premiers secours', accepts: (b) => b.id === 'first_aid' },
  collection: { empty: 'Table de collections', accepts: (b) => b.id === 'collection_table' },
};
// type d'un emplacement précis (le mobilier dépend de la maison et de la place)
function slotType(st, kind, n) {
  if (kind === 'ctune') return TUNE_SLOT[n % TUNE_TYPES.length];
  if (kind === 'fupg') { const t = fupgType(curSt, n); return t ? { empty: t.fr, accepts: (b) => t.ids.includes(b.id) } : SLOT_CATS.fupg; }
  if (LAB_UPG[kind]) { const id = LAB_UPG[kind].types[n % LAB_UPG[kind].types.length], b = BASE_BY_ID.get(id); return { empty: b.fr, accepts: (x) => x.id === id }; }
  const spec = kind === 'furn' && st.house ? HOUSE_SLOTS[st.house]?.furn : null;
  return Array.isArray(spec) && FURN_TYPES[spec[n]] ? FURN_TYPES[spec[n]] : SLOT_CATS[kind];
}
const FENCE_KINDS = new Set(['ffuse', 'fmod', 'fwire']);
const GROW_KINDS = new Set(['gtable', 'gupg', 'gbush']);
const COMPACT = new Set(['hfuse', 'ffuse', 'hmod', 'fmod', 'sfuse', 'smod']);
const DEFAULT_KIND = { fuse: 'hfuse', alarm: 'hmod' };
const growRooms = (st) => st.slots.struct.slice(0, STRUCT_SLOTS).filter((id) => id === 'grow_room').length;
const hasGrowRoom = (st) => growRooms(st) > 0;

export function slotCat(id) {
  const b = BASE_BY_ID.get(id);
  if (!b) return null;
  if (DEFAULT_KIND[b.s]) return DEFAULT_KIND[b.s];
  for (const [k, c] of Object.entries(SLOT_CATS)) if (!c.manual && c.accepts(b)) return k;
  return null;
}
export const emptySlots = () => Object.fromEntries(Object.keys(SLOT_CATS).map((k) => [k, []]));

// nombre d'emplacements affichés ; maxCap = nombre qui compte dans le calcul
export function capacity(st, kind, maxCap = false) {
  if (kind === 'sfuse') return STRUCT_SLOTS * SFUSE_BLOCK;
  if (kind === 'smod') return STRUCT_SLOTS * SMOD_BLOCK;
  if (kind === 'car') return MAX_CARS;
  if (kind === 'lcargo') return LCARGO_MAX;
  if (kind === 'fupg') return (FUPG_BUREAU + 1) * FUPG_BLOCK;
  if (kind === 'ctune') return MAX_CARS * TUNE_TYPES.length;
  if (LAB_FURN[kind]) return STRUCT_SLOTS;
  if (PER_STRUCT[kind]) return STRUCT_SLOTS * PER_STRUCT[kind];
  if (kind === 'rcargo') return (HOUSE_RACKS + STRUCT_SLOTS * STRUCT_RACKS) * RACK_BLOCK;
  if (LAB_UPG[kind]) return STRUCT_SLOTS * LAB_UPG[kind].types.length;
  if (kind === 'crow' || kind === 'ccargo') return MAX_CARS * CAR_BLOCK;
  if (kind === 'struct') return STRUCT_SLOTS;
  if (kind in PER_ROOM) return PER_ROOM[kind] * growRooms(st);
  if (FENCE_KINDS.has(kind)) return st.fence ? FENCE_SLOTS[st.fence]?.[kind] ?? 0 : 0;
  const v = st.house ? HOUSE_SLOTS[st.house]?.[kind] ?? 0 : 0;
  return Array.isArray(v) ? v.length : v;
}
// objets posés et comptés : ceux dans les emplacements qui existent
export function slotItems(st) {
  const out = [];
  for (const kind of Object.keys(SLOT_CATS)) (st.slots[kind] || []).slice(0, capacity(st, kind, true)).forEach((id, i) => {
    if (id && (tableOf(kind, i) == null || tableHas(st, tableOf(kind, i))) && carSlotOk(st, kind, i) && (kind !== 'fupg' || !!fupgType(st, i)) && structSlotOk(st, kind, i) && labSlotOk(st, kind, i) && rackSlotOk(st, kind, i)) out.push(id);
  });
  return out;
}
// place un objet détecté dans le premier emplacement libre (s'il n'y est pas déjà)
export function placeDetected(st, id, allowSame = false) {
  const kind = slotCat(id);
  if (!kind) return false;
  const arr = st.slots[kind], cap = capacity(st, kind, true) || arr.length + 1;
  if (!allowSame && arr.slice(0, cap).includes(id)) return false;
  const b = BASE_BY_ID.get(id);
  for (let i = 0; i < cap; i++) {
    if (arr[i] || !slotType(st, kind, i).accepts(b)) continue;
    const t = tableOf(kind, i);
    if (t != null && (!tableHas(st, t) || (kind === 'gupg' && UPGRADES[i % TBL_UPG].id !== id))) continue;
    arr[i] = id; return true;
  }
  return false;
}
// remet chaque meuble dans un emplacement qui l'accepte (après un changement de maison, ou anciennes saisies)
export function fixSlots(st) {
  const arr = st.slots.furn, cap = capacity(st, 'furn');
  const wrong = [];
  arr.forEach((id, i) => { if (id && (i >= cap || !slotType(st, 'furn', i).accepts(BASE_BY_ID.get(id)))) { wrong.push(id); arr[i] = null; } });
  for (const id of wrong) placeDetected(st, id, true);
  while (arr.length && !arr[arr.length - 1]) arr.pop();
  // une table retirée emporte ses améliorations et ses buissons
  for (const kind of ['gupg', 'gbush']) {
    const a = st.slots[kind];
    a.forEach((id, i) => { if (id && !tableHas(st, tableOf(kind, i))) a[i] = null; });
    while (a.length && !a[a.length - 1]) a.pop();
  }
}
// anciennes saisies (améliorations et buissons par salle) → répartis sur les tables posées
export function migrateGrow(st) {
  if (st.growV === 2) return;
  const old = [...st.slots.gupg, ...st.slots.gbush].filter(Boolean);
  st.slots.gupg = []; st.slots.gbush = [];
  for (const id of old) placeDetected(st, id, true);
  st.growV = 2;
}

// icônes des biens : assets/base.webp (robruncalc.com), dans l'ordre de BASE ; le fil barbelé vient de l'arbre
const CARGO_SPRITE = new Map(CARGO.map((c, i) => [c.id, i]));
const BASE_SPRITE = new Map(BASE.slice(0, 129).map((b, i) => [b.id, i]));
export function icon(id) {
  const k = BASE_SPRITE.get(id);
  if (k != null) return `<i class="sl-ic base" style="--c:${k % 16};--r:${Math.floor(k / 16)}"></i>`;
  const c = CARGO_SPRITE.get(id);
  if (c != null) return `<i class="sl-ic cargo" style="--c:${c % 16};--r:${Math.floor(c / 16)}"></i>`;
  const n = ICON_NODE[id];
  if (n == null) {
    const b = BASE_BY_ID.get(id);
    return `<span class="sl-txt">${esc((b?.fr || '?').split(' ').filter((w) => w.length > 2 || /^[A-Z]/.test(w)).map((w) => w[0].toUpperCase()).join('').slice(0, 3))}</span>`;
  }
  return `<i class="sl-ic" style="--c:${n % 16};--r:${Math.floor(n / 16)}"></i>`;
}
// nom court sous l'icône : « Fusible électronique (protection 3) » → « Protection 3 »
const short = (b) => { const m = b.fr.match(/\(([^)]+)\)/); return m ? m[1][0].toUpperCase() + m[1].slice(1) : b.fr; };
const EMPTY = { house: 'Maison', fence: 'Clôture' };

let curSt = null;
function slot(kind, index, id) {
  const b = id ? BASE_BY_ID.get(id) : null;
  if (!b) return `<button type="button" class="sl empty" data-slot="${kind}" data-n="${index}" title="Emplacement libre : clique pour choisir">
      <span class="sl-box"></span><span class="sl-lbl">${EMPTY[kind] || slotType(curSt, kind, index).empty}</span></button>`;
  const full = FULL_VALUE(b) ? 'compté à 100 %' : 'compté ' + money(b.p * ASSET_RATE);
  return `<button type="button" class="sl t${b.t}" data-v="${Math.round(FULL_VALUE(b) ? b.p || 0 : (b.p || 0) * ASSET_RATE)}" data-slot="${kind}" data-n="${index}" title="${esc(b.fr)} · ${money(b.p)} (${full})">
      ${icon(id)}<b class="sl-rn">${ROMAN[b.t]}</b><span class="sl-name">${esc(short(b))}</span></button>`;
}
// room : numéro de la salle de culture (ses emplacements sont un bloc à part dans la liste)
const section = (st, kind, label, room) => {
  let start = 0, n = capacity(st, kind);
  if (room != null) {
    start = room * PER_ROOM[kind];
    const used = st.slots[kind].slice(start, start + PER_ROOM[kind]);
    n = kind === 'gtable' ? PER_ROOM[kind] : Math.min(PER_ROOM[kind], used.reduce((m, id, i) => (id ? i + 1 : m), 0) + 1);
  }
  return n ? `<p class="pl-sub">${label || SLOT_CATS[kind].label}</p>
    <div class="sl-grid${COMPACT.has(kind) ? ' compact' : ''}">${Array.from({ length: n }, (_, i) => slot(kind, start + i, st.slots[kind][start + i])).join('')}</div>` : '';
};
// tables de culture : chaque table a son menu déroulant (améliorations + 6 buissons)
const openTables = new Set();
export function toggleTable(t, open) { if (open ?? !openTables.has(t)) openTables.add(t); else openTables.delete(t); }
export function toggleUpgrade(st, t, k) {
  const i = t * TBL_UPG + k, arr = st.slots.gupg;
  if (!tableHas(st, t)) return;
  while (arr.length <= i) arr.push(null);
  arr[i] = arr[i] ? null : UPGRADES[k].id;
  while (arr.length && !arr[arr.length - 1]) arr.pop();
}
function growTable(st, t, num) {
  const id = st.slots.gtable[t], open = id && openTables.has(t);
  const upg = UPGRADES.map((b, k) => st.slots.gupg[t * TBL_UPG + k] ? b : null);
  const bushes = Array.from({ length: TBL_BUSH }, (_, j) => st.slots.gbush[t * TBL_BUSH + j]);
  const nb = bushes.filter(Boolean).length, on = upg.filter(Boolean);
  const sum = id ? `<b>Table ${num}</b><small>${on.length ? on.map((b) => esc(b.fr)).join(' · ') : 'Aucune amélioration'} — ${nb}/${TBL_BUSH} buissons</small>`
    : `<b>Table ${num}</b><small>Libre</small>`;
  const body = open ? `<div class="gt-body">
      <p class="pl-sub">Améliorations <small>(1 de chaque au plus)</small></p>
      <div class="gt-upgs">${UPGRADES.map((b, k) => `<button type="button" class="gt-upg${upg[k] ? ' on' : ''}" data-gup="${t}:${k}" title="${esc(b.fr)} · ${money(b.p)} (compté ${money(b.p * ASSET_RATE)})">
        <span class="sl t${b.t} mini">${icon(b.id)}</span><span>${esc(b.fr)}<small>${upg[k] ? 'Posée · ' + money(b.p) : 'Non posée'}</small></span></button>`).join('')}</div>
      <p class="pl-sub">Buissons <small>(comptés à 100 %)</small></p>
      <div class="sl-grid">${bushes.map((bid, j) => slot('gbush', t * TBL_BUSH + j, bid)).join('')}</div></div>` : '';
  return `<div class="gt${open ? ' open' : ''}${id ? '' : ' free'}"><div class="gt-head">${slot('gtable', t, id)}
      <button type="button" class="gt-sum"${id ? ` data-gt="${t}"` : ' disabled'}>${sum}</button>
      ${id ? `<button type="button" class="gt-tog" data-gt="${t}" aria-label="Ouvrir ou fermer">${open ? '▴' : '▾'}</button>` : ''}</div>${body}</div>`;
}
// améliorations de voiture, groupées par type (calculateur moteur I à III, kit turbo II et III…)
const tuneKey = (b) => b.id.replace(/_\d$/, '');
export const TUNE_TYPES = [...new Set(BASE.filter((b) => b.s === 'tune').map(tuneKey))]
  .map((k) => BASE.filter((b) => b.s === 'tune' && tuneKey(b) === k).sort((a, b) => a.t - b.t));
export const tuneType = (id) => TUNE_TYPES.findIndex((list) => list.some((b) => b.id === id));
const tuneName = (list) => (list.length > 1 ? list[0].fr.replace(/\s+(amélioré|haute performance|renforcée?|spacieux)$/i, '') : list[0].fr).replace(/ \(voiture\)$/, '');
// sacs de coffre et porte-bagages ont leurs propres places, selon la voiture
export const TUNE_MULTI = new Set(TUNE_TYPES.map((l, k) => (/^(trunk|cargo_rack)_/.test(l[0].id) ? k : -1)).filter((k) => k >= 0));
const TUNE_SLOT = TUNE_TYPES.map((list) => ({ empty: tuneName(list), accepts: (b) => list.includes(b) }));
export function setTune(st, k, id) {
  const arr = st.slots.ctune;
  while (arr.length <= k) arr.push(null);
  arr[k] = arr[k] === id ? null : id || null;
  while (arr.length && !arr[arr.length - 1]) arr.pop();
}
// meuble de labo : compté si la structure à cette place est un laboratoire ; amélioration : si son meuble est posé
// une cargaison compte si son rayonnage est posé et a cette place
// amélioration, sac de coffre, porte-bagages : comptés si leur voiture est là et a cette place
function carSlotOk(st, kind, i) {
  if (kind === 'ctune') { const id = st.slots.car[Math.floor(i / TUNE_TYPES.length)]; return !!id && !CAR_SLOTS[id]?.heli && !TUNE_MULTI.has(i % TUNE_TYPES.length); }
  if (kind === 'crow' || kind === 'ccargo') return i % CAR_BLOCK < (CAR_SLOTS[st.slots.car[Math.floor(i / CAR_BLOCK)]]?.[kind] ?? 0);
  return true;
}
// une voiture retirée emporte ses améliorations
export function clearCar(st, n) {
  const T = TUNE_TYPES.length;
  for (let i = n * T; i < (n + 1) * T; i++) st.slots.ctune[i] = null;
  for (const k of ['crow', 'ccargo']) for (let i = n * CAR_BLOCK; i < (n + 1) * CAR_BLOCK; i++) st.slots[k][i] = null;
}
// partie Véhicules de Biens : chaque voiture avec ses places, puis une place libre pour en ajouter une
export function renderVehicles(st) {
  curSt = st;
  const el = document.getElementById('vehicles');
  if (!el) return;
  const T = TUNE_TYPES.length, cars = st.slots.car;
  const n = Math.min(MAX_CARS, cars.reduce((m, id, i) => (id ? i + 1 : m), 0) + 1);
  el.innerHTML = Array.from({ length: n }, (_, i) => {
    const id = cars[i], b = id ? BASE_BY_ID.get(id) : null;
    if (!b) return `<div class="veh-car empty">${slot('car', i, null)}<p class="muted small">Clique pour ajouter un véhicule.</p></div>`;
    const cap = CAR_SLOTS[id];
    const head = `<div class="veh-head">${slot('car', i, id)}<div><b>${esc(b.fr)}</b><small>${money(b.p)} · compté ${money(b.p * ASSET_RATE)}</small></div></div>`;
    if (cap.heli) return `<div class="veh-car">${head}<p class="muted small">Hélicoptère : pas d'améliorations.</p></div>`;
    const tune = TUNE_TYPES.map((_, k) => (TUNE_MULTI.has(k) ? '' : slot('ctune', i * T + k, st.slots.ctune[i * T + k]))).join('');
    const row = (kind, label) => cap[kind] ? `<p class="pl-sub">${label} <small>(${cap[kind]} place${cap[kind] > 1 ? 's' : ''})</small></p>
      <div class="sl-grid">${Array.from({ length: cap[kind] }, (_, j) => slot(kind, i * CAR_BLOCK + j, st.slots[kind][i * CAR_BLOCK + j])).join('')}</div>`
      : `<p class="pl-sub">${label} <small>(pas de place sur cette voiture)</small></p>`;
    return `<div class="veh-car">${head}
      <p class="pl-sub">Améliorations <small>(une de chaque type)</small></p><div class="sl-grid">${tune}</div>
      ${row('crow', 'Sacs de coffre')}${row('ccargo', 'Porte-bagages')}</div>`;
  }).join('');
}
function rackSlotOk(st, kind, i) {
  if (kind !== 'rcargo') return true;
  const r = allRacks(st).find((x) => x.j === Math.floor(i / RACK_BLOCK));
  return !!r && i % RACK_BLOCK < RACK_CAP[r.id];
}
function labSlotOk(st, kind, i) {
  if (LAB_FURN[kind]) return st.slots.struct[i] === 'chem_lab';
  if (PER_STRUCT[kind]) return structSpotOk(st, kind, i);
  const m = LAB_UPG[kind];
  if (!m) return true;
  const k = Math.floor(i / m.types.length);
  return st.slots.struct[k] === 'chem_lab' && !!st.slots[m.kind][k];
}
function structSlotOk(st, kind, i) {
  if (kind !== 'sfuse' && kind !== 'smod') return true;
  const block = kind === 'sfuse' ? SFUSE_BLOCK : SMOD_BLOCK, k = Math.floor(i / block), id = st.slots.struct[k];
  const n = kind === 'sfuse' ? STRUCT_FUSES[id] || 0 : STRUCT_FUSES[id] ? SMOD_BLOCK : 0;
  return i % block < n;
}
// systèmes de sécurité de la base : maison, clôture, structures (pour placer un écran lu en jeu)
export function securityTargets(st) {
  const out = [], name = (id) => BASE_BY_ID.get(id)?.fr || id;
  if (st.house && HOUSE_SLOTS[st.house]) out.push({ id: st.house, name: name(st.house), fk: 'hfuse', mk: 'hmod', fs: 0, ms: 0, n: HOUSE_SLOTS[st.house].hfuse });
  if (st.fence && FENCE_SLOTS[st.fence] && !FENCE_SLOTS[st.fence].none) out.push({ id: st.fence, name: name(st.fence), fk: 'ffuse', mk: 'fmod', fs: 0, ms: 0, n: FENCE_SLOTS[st.fence].ffuse });
  st.slots.struct.slice(0, STRUCT_SLOTS).forEach((id, k) => { if (STRUCT_FUSES[id]) out.push({ id, name: name(id), fk: 'sfuse', mk: 'smod', fs: k * SFUSE_BLOCK, ms: k * SMOD_BLOCK, n: STRUCT_FUSES[id] }); });
  return out;
}
export const STRUCT_MAX = STRUCT_SLOTS;
// emplacements start .. start+n-1 d'une liste
const block = (st, kind, label, start, n) => n ? `<p class="pl-sub">${label || SLOT_CATS[kind].label}</p>
    <div class="sl-grid${COMPACT.has(kind) ? ' compact' : ''}">${Array.from({ length: n }, (_, i) => slot(kind, start + i, st.slots[kind][start + i])).join('')}</div>` : '';
// meuble, conteneurs et rayonnages d'une structure (k = sa place sur la parcelle)
const structPlan = (st, k) => Object.keys(PER_STRUCT).map((kind) => block(st, kind, null, k * PER_STRUCT[kind], STRUCT_PLAN[st.slots.struct[k]]?.[kind] || 0)).join('');
// système de sécurité d'une structure (fusibles et alarmes), affiché dans le panneau de la salle de culture et du labo
const structSec = (st, k) => block(st, 'sfuse', `Fusibles <small>(${STRUCT_FUSES[st.slots.struct[k]]})</small>`, k * SFUSE_BLOCK, STRUCT_FUSES[st.slots.struct[k]] || 0)
  + block(st, 'smod', 'Alarmes', k * SMOD_BLOCK, SMOD_BLOCK);
// Améliorations du mobilier : les places de chaque meuble posé dans la maison, et du bureau de blanchiment
function furnUpgradesPanel(st) {
  const parts = [];
  for (let b = 0; b <= FUPG_BUREAU; b++) {
    const owner = fupgOwner(st, b), types = FUPG_FOR[owner];
    if (!types) continue;
    const label = owner === 'bureau' ? 'Bureau de blanchiment' : BASE_BY_ID.get(owner).fr;
    const same = owner !== 'bureau' && st.slots.furn.filter((x) => x === owner).length > 1;
    parts.push(block(st, 'fupg', `${esc(label)}${same ? ' ' + (st.slots.furn.slice(0, b + 1).filter((x) => x === owner).length) : ''}`, b * FUPG_BLOCK, types.length));
  }
  return panel('Améliorations du mobilier', parts.join(''), 'Pose d\'abord tes établis et ta table de collections dans le plan de la maison : leurs places d\'amélioration apparaissent ici.', 'fupg');
}
// Sécurité : un bloc par bâtiment de la parcelle (maison, clôture, structures), fusibles et alarmes (+ barbelé de la clôture)
function securityPanel(st, house, fence) {
  const parts = [];
  if (house) parts.push(`<p class="sec-h">${esc(house.fr)}</p>` + section(st, 'hfuse', `Fusibles <small>(${capacity(st, 'hfuse')})</small>`) + section(st, 'hmod', 'Alarmes'));
  if (fence) parts.push(`<p class="sec-h">${esc(fence.fr)}</p>` + (FENCE_SLOTS[st.fence]?.none ? '<p class="muted small">Pas de système de sécurité sur cette clôture.</p>'
    : section(st, 'ffuse', `Fusibles <small>(${capacity(st, 'ffuse')})</small>`) + section(st, 'fmod', 'Alarmes') + section(st, 'fwire', 'Fil barbelé')));
  st.slots.struct.slice(0, STRUCT_SLOTS).forEach((id, k) => {
    if (!STRUCT_FUSES[id]) return;
    const same = st.slots.struct.slice(0, STRUCT_SLOTS).filter((x) => x === id).length > 1;
    parts.push(`<p class="sec-h">${esc(BASE_BY_ID.get(id).fr)}${same ? ' ' + (k + 1) : ''}</p>` + structSec(st, k));
  });
  return panel('Sécurité', parts.join(''), parts.length ? '' : 'Choisis ta maison, ta clôture et tes structures dans la parcelle : leurs systèmes de sécurité apparaissent ici.', 'security');
}
const growK = (st, r) => st.slots.struct.slice(0, STRUCT_SLOTS).map((id, k) => (id === 'grow_room' ? k : -1)).filter((k) => k >= 0)[r];
const growTables = (st, room) => `<p class="pl-sub">Tables de culture</p><div class="gt-list">${Array.from({ length: PER_ROOM.gtable }, (_, k) => growTable(st, room * PER_ROOM.gtable + k, k + 1)).join('')}</div>`;
const OPEN_KEY = 'rrauto:open-panels';
const openPanels = new Set((() => { try { return JSON.parse(localStorage.getItem(OPEN_KEY)) || []; } catch { return []; } })());
export function togglePanel(key) {
  if (openPanels.has(key)) openPanels.delete(key); else openPanels.add(key);
  try { localStorage.setItem(OPEN_KEY, JSON.stringify([...openPanels])); } catch { /* stockage indisponible */ }
}
const TRASH = '<svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true"><path fill="currentColor" d="M9 3h6l1 2h4v2H4V5h4l1-2zm-3 6h12l-1 12H7L6 9zm4 2v8h2v-8h-2zm4 0v8h-2v-8h2z"/></svg>';
// vider un panneau : clé → emplacements à effacer
export function clearPanel(st, key) {
  const [what, a, b] = key.split(':'), k = +a;
  const wipe = (kind, start = 0, n = Infinity) => { const arr = st.slots[kind]; for (let i = start; i < Math.min(arr.length, start + n); i++) arr[i] = null; };
  if (what === 'parcel') { st.house = null; st.fence = null; wipe('struct'); }
  else if (what === 'plan') ['furn', 'cont', 'rack'].forEach((x) => wipe(x));
  else if (what === 'fupg') wipe('fupg');
  else if (what === 'lcargo') wipe('lcargo');
  else if (what === 'security') ['hfuse', 'hmod', 'ffuse', 'fmod', 'fwire', 'sfuse', 'smod'].forEach((x) => wipe(x));
  else if (what === 'racks') wipe('rcargo');
  else if (what === 'house') ['hfuse', 'hmod'].forEach((x) => wipe(x));
  else if (what === 'fence') ['ffuse', 'fmod', 'fwire'].forEach((x) => wipe(x));
  else if (what === 'ssec') { wipe('sfuse', k * SFUSE_BLOCK, SFUSE_BLOCK); wipe('smod', k * SMOD_BLOCK, SMOD_BLOCK); }
  else if (what === 'splan') for (const x of Object.keys(PER_STRUCT)) wipe(x, k * PER_STRUCT[x], PER_STRUCT[x]);
  else if (what === 'lab' || what === 'grow') {
    for (const m of LAB) { wipe(m.kind, k, 1); wipe(m.upg, k * m.types.length, m.types.length); }
    for (const x of Object.keys(PER_STRUCT)) wipe(x, k * PER_STRUCT[x], PER_STRUCT[x]);
    if (what === 'grow') { const r = +b; wipe('gtable', r * PER_ROOM.gtable, PER_ROOM.gtable); wipe('gupg', r * PER_ROOM.gupg, PER_ROOM.gupg); wipe('gbush', r * PER_ROOM.gbush, PER_ROOM.gbush); }
  }
  for (const arr of Object.values(st.slots)) while (arr.length && !arr[arr.length - 1]) arr.pop();
}
const panel = (title, body, note, clear) => {
  const text = title.replace(/<[^>]+>/g, ''), key = /^Système de sécurité/.test(text) ? text : text.replace(/\s*\[.*\]$/, '');
  const open = openPanels.has(key) || openPanels.has('*');
  return `<div class="plan${open ? '' : ' collapsed'}"><div class="pl-head"><h3 class="pl-title">${title}</h3>
    ${clear ? `<button type="button" class="trash" data-clear="${clear}" title="Vider ce panneau" aria-label="Vider ce panneau">${TRASH}</button>` : ''}
    <button type="button" class="pl-tog" data-pl="${esc(key)}" aria-expanded="${open}">${open ? 'Réduire ▴' : 'Tout afficher ▾'}</button></div>
    <p class="pl-sum"></p>${body}${note ? `<p class="pl-empty">${note}</p>` : ''}</div>`;
};
// résumé des panneaux réduits : nombre d'objets posés et valeur comptée
function summarize(el) {
  for (const p of el.querySelectorAll('.plan.collapsed')) {
    // parties sans rien de posé : titre et cases cachés
    for (const sub of p.querySelectorAll('.pl-sub')) {
      const next = sub.nextElementSibling;
      if (next && !next.querySelector('.sl[data-v]')) { sub.classList.add('none'); next.classList.add('none'); }
    }
    // bâtiments sans rien de posé (catégorie Sécurité) : leur nom est caché aussi
    for (const h of p.querySelectorAll('.sec-h')) {
      let n = h.nextElementSibling, any = false;
      while (n && !n.classList.contains('sec-h')) { if (n.querySelector?.('.sl[data-v]')) any = true; n = n.nextElementSibling; }
      if (!any) h.classList.add('none');
    }
    const filled = [...p.querySelectorAll('.sl[data-v]')];
    const v = filled.reduce((a, s) => a + +s.dataset.v, 0);
    p.querySelector('.pl-sum').textContent = filled.length
      ? `${filled.length} objet${filled.length > 1 ? 's' : ''} posé${filled.length > 1 ? 's' : ''} · ${money(v)} comptés`
      : 'Rien de posé : clique sur « Tout afficher » pour remplir.';
  }
}

export function renderHouse(st) {
  curSt = st;
  fixSlots(st);
  const house = st.house ? BASE_BY_ID.get(st.house) : null, fence = st.fence ? BASE_BY_ID.get(st.fence) : null;
  const out = [];
  out.push(panel('Parcelle de terrain', `<p class="pl-sub">Structures de base</p>
    <div class="sl-grid">${slot('house', 0, st.house)}${slot('fence', 0, st.fence)}</div>${section(st, 'struct')}`, '', 'parcel'));
  out.push(securityPanel(st, house, fence));
  if (house) out.push(furnUpgradesPanel(st));
  // cargaisons posées ailleurs que dans un rayonnage (au sol, dans un établi…) : liste libre, une place vide de plus
  const nl = Math.min(LCARGO_MAX, st.slots.lcargo.reduce((m, id, i) => (id ? i + 1 : m), 0) + 1);
  out.push(panel('Autres cargaisons', block(st, 'lcargo', 'Cargaisons hors rayonnage', 0, nl), 'Comptées à 100 % de leur valeur. Celles des rayonnages se remplissent pendant le partage.', 'lcargo'));
  if (house) {
    const g = '';
    // plan de la maison (ou de la caravane) avec son système de sécurité
    out.push(panel(`Plan de la maison [${esc(house.fr)}]`, section(st, 'furn') + section(st, 'cont') + section(st, 'rack'), g, 'plan'));
    const racks = allRacks(st);
    if (racks.length) {
      out.push(panel('Contenu des rayonnages', racks.map(({ id, j, where }) => block(st, 'rcargo',
        `${esc(BASE_BY_ID.get(id).fr)}${racks.some((r) => r.where !== where) ? ' (' + where + ')' : ''} <small>(${RACK_CAP[id]} places · ${money(st.slots.rcargo.slice(j * RACK_BLOCK, j * RACK_BLOCK + RACK_CAP[id]).reduce((a, x) => a + (x ? BASE_BY_ID.get(x)?.p || 0 : 0), 0))})</small>`,
        j * RACK_BLOCK, RACK_CAP[id])).join(''), 'Les cargaisons comptent à 100 % de leur valeur.', 'racks'));
    }
  } else out.push(panel('Plan de la maison', '', 'Choisis d\'abord ta maison dans la parcelle.'));
  const labs = st.slots.struct.slice(0, STRUCT_SLOTS).map((id, k) => (id === 'chem_lab' ? k : -1)).filter((k) => k >= 0);
  labs.forEach((k, j) => {
    out.push(panel('Laboratoire de chimie' + (labs.length > 1 ? ' ' + (j + 1) : ''), LAB.map((m) => {
      const n = m.types.length, has = st.slots[m.kind][k];
      return block(st, m.kind, m.label, k, 1) + (has ? block(st, m.upg, SLOT_CATS[m.upg].label, k * n, n) : '');
    }).join('') + structPlan(st, k), 'Les améliorations apparaissent une fois le meuble posé.', 'lab:' + k));
  });
  st.slots.struct.slice(0, STRUCT_SLOTS).forEach((id, k) => {
    if (!STRUCT_PLAN[id] || id === 'chem_lab' || id === 'grow_room') return;
    const same = st.slots.struct.slice(0, STRUCT_SLOTS).filter((x) => x === id).length > 1;
    out.push(panel(esc(BASE_BY_ID.get(id).fr) + (same ? ' ' + (k + 1) : ''), structPlan(st, k), 'Places relevées dans les guides de joueurs (à confirmer en jeu).', 'splan:' + k));
  });
  const rooms = growRooms(st);
  for (let r = 0; r < rooms; r++) {
    out.push(panel('Salle de culture' + (rooms > 1 ? ' ' + (r + 1) : ''),
      growTables(st, r) + structPlan(st, growK(st, r)),
      `${PER_ROOM.gtable} tables au plus. Ouvre une table (▾) pour choisir ses améliorations et ses ${TBL_BUSH} buissons.`, `grow:${growK(st, r)}:${r}`));
  }
  const el = document.getElementById('plans');
  el.innerHTML = out.join('');
  summarize(el);
  layoutPlans(el);
}
// disposition en colonnes serrées : chaque panneau va dans la colonne la moins haute, dans l'ordre
const PLAN_MIN = 340, PLAN_GAP = 12;
function layoutPlans(el) {
  const panels = [...el.querySelectorAll('.plan')];
  panels.forEach((p, i) => { if (p.dataset.i == null) p.dataset.i = i; });
  panels.sort((a, b) => a.dataset.i - b.dataset.i);
  const n = colsFor(el);
  el.dataset.cols = n;
  watchPlans(el);
  const cols = Array.from({ length: n }, () => { const c = document.createElement('div'); c.className = 'plan-col'; el.appendChild(c); return c; });
  const old = [...el.querySelectorAll(':scope > .plan-col')].filter((c) => !cols.includes(c));
  for (const p of panels) cols.reduce((a, c) => (c.offsetHeight < a.offsetHeight ? c : a)).appendChild(p);
  old.forEach((c) => c.remove());
}
// la largeur réelle n'est connue qu'une fois la page en place : on refait les colonnes quand elle change
const colsFor = (el) => Math.max(1, Math.floor((el.clientWidth + PLAN_GAP) / (PLAN_MIN + PLAN_GAP)));
let watched = null;
function watchPlans(el) {
  if (watched === el || typeof ResizeObserver === 'undefined') return;
  watched = el;
  new ResizeObserver(() => { if (+el.dataset.cols !== colsFor(el)) layoutPlans(el); }).observe(el);
}

// ---------- fenêtre de choix ----------
let dlg, onPick;
export function initPicker(cb) {
  onPick = cb;
  dlg = document.createElement('dialog');
  dlg.className = 'picker';
  document.body.appendChild(dlg);
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg || e.target.closest('.pk-close')) { dlg.close(); return; }
    const opt = e.target.closest('[data-pick]');
    if (opt) { onPick(dlg.dataset.kind, +dlg.dataset.n, opt.dataset.pick || null); dlg.close(); }
  });
}
const OTHER_GROUPS = [
  ['Titres de terrain', (b) => b.s === 'docs'],
];
// améliorations de tout le mobilier, rangées par meuble
export const UPG_GROUPS = [
  ['Établi de cargaison', (b) => b.s === 'open'],
  ['Établi de contrebande', (b) => b.s === 'exch'],
  ['Bureau de blanchiment', (b) => b.s === 'cash'],
  ['Table de collections', (b) => b.s === 'coll'],
  ['Tables de culture', (b) => b.s === 'grow'],
  ['Laboratoire de chimie', (b) => b.s === 'lab' && !/^freezer_/.test(b.id)],
];
export const isUpgrade = (b) => !!b && UPG_GROUPS.some(([, f]) => f(b));
export function openPicker(kind, n, current) {
  const ALL = [...BASE_BY_ID.values()];
  if (kind === 'rcargo' || kind === 'cargo' || kind === 'lcargo') {
    const by = (t) => CARGO.map((c) => ({ ...BASE_BY_ID.get(c.id), fr: c.fr, t: c.t })).filter((b) => b.t === t).sort((a, b) => b.p - a.p || a.fr.localeCompare(b.fr));
    return showPicker(kind, n, current, kind === 'cargo' ? 'Ajouter une cargaison' : 'Cargaison', [['Exotique', by(4)], ['Légendaire', by(3)], ['Épique', by(2)], ['Peu commun', by(1)]]);
  }
  const groups = kind === 'upg' ? UPG_GROUPS.map(([label, f]) => [label, BASE.filter((b) => b.p && f(b))])
    : kind === 'other' ? OTHER_GROUPS.map(([label, f]) => [label, BASE.filter((b) => b.p && f(b))])
    : [['', kind === 'house' ? BASE.filter((b) => b.s === 'house') : kind === 'fence' ? FENCES : BASE.filter((b) => !b.leak && slotType(curSt, kind, n).accepts(b))]];
  const title = kind === 'house' ? 'Maison' : kind === 'fence' ? 'Clôture' : kind === 'upg' ? 'Ajouter une amélioration' : kind === 'other' ? 'Ajouter un titre de terrain' : kind === 'furn' ? 'Mobilier : ' + slotType(curSt, kind, n).empty.toLowerCase() : kind === 'ctune' || kind === 'fupg' || LAB_UPG[kind] ? 'Amélioration : ' + slotType(curSt, kind, n).empty.toLowerCase() : SLOT_CATS[kind].label;
  showPicker(kind, n, current, title, groups);
}
function showPicker(kind, n, current, title, groups) {
  dlg.dataset.kind = kind; dlg.dataset.n = n;
  dlg.innerHTML = `<div class="pk-head"><h3>${title}</h3><button type="button" class="pk-close" aria-label="Fermer">✕</button></div>
    ${groups.map(([label, list]) => `${label ? `<p class="pk-group">${label}</p>` : ''}<div class="pk-grid">${list.map((b) => `<button type="button" class="pk-opt${b.id === current ? ' cur' : ''}${b.leak ? ' soon' : ''}"${b.leak ? ' disabled title="Pas encore dans le jeu"' : ` data-pick="${b.id}"`}>${b.leak ? '<span class="pk-soon">SOON</span>' : ''}
        <span class="sl t${b.t}">${icon(b.id)}<b class="sl-rn">${ROMAN[b.t]}</b></span>
        <span class="pk-txt"><strong>${esc(b.fr)}${b.s === 'bush' ? ' ' + ROMAN[b.t] : ''}</strong>
          <small>${FULL_VALUE(b) ? 'Valeur' : 'Prix d\'achat'} ${b.p ? money(b.p) : 'inconnu'}</small>
          <small>Compté : ${!b.p ? '—' : FULL_VALUE(b) ? money(b.p) + ' (100 %)' : money(b.p * ASSET_RATE)}</small></span>
      </button>`).join('')}</div>`).join('')}
    ${current ? '<button type="button" class="btn ghost pk-clear" data-pick="">Vider l\'emplacement</button>' : ''}`;
  dlg.showModal();
}
