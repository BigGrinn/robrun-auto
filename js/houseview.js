// Parcelle de terrain, plan de la maison, systèmes de sécurité et salle de culture,
// présentés comme dans le jeu : des emplacements à cliquer, remplis avec l'icône de l'objet
// sur la couleur de son niveau.
import { BASE, NODES } from './data.js?v=20261218232613';
import { BASE_BY_ID, HOUSES, FENCES, ASSET_RATE } from './calc.js?v=20261218232613';

const ROMAN = ['0', 'I', 'II', 'III'];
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
};
// Emplacements par maison et par clôture (relevés en jeu ; « guess » = à confirmer)
export const HOUSE_SLOTS = {
  // mobilier : chaque emplacement n'accepte qu'un type de meuble (silhouette dans le jeu)
  trailer: { furn: ['bench', 'collection'], cont: 2, rack: 1, hfuse: 9, hmod: 3 },
  small_house: { furn: ['bench', 'bench', 'first_aid', 'collection'], cont: 7, rack: 2, hfuse: 27, hmod: 3 },
  mansion: { furn: 6, cont: 7, rack: 5, hfuse: 42, hmod: 3, guess: true },
};
export const FENCE_SLOTS = {
  farm_fence: { ffuse: 1, fmod: 3, fwire: 1, guess: true },
  mesh_fence: { ffuse: 3, fmod: 3, fwire: 1 },
  metal_fence: { ffuse: 6, fmod: 3, fwire: 1, guess: true },
  concrete_fence: { ffuse: 9, fmod: 3, fwire: 1, guess: true },
};
// listes libres : toujours un emplacement vide de plus, jusqu'à ce maximum
// par salle de culture : 6 tables ; améliorations et buissons en liste libre (un emplacement vide de plus)
const PER_ROOM = { gtable: 6, gupg: 18, gbush: 30 };
const STRUCT_SLOTS = 2; // structures supplémentaires sur la parcelle
const FURN_TYPES = {
  bench: { empty: 'Établi de cargaison', accepts: (b) => b.id === 'cargo_workbench' || b.id === 'contraband_workbench' },
  first_aid: { empty: 'Premiers secours', accepts: (b) => b.id === 'first_aid' },
  collection: { empty: 'Table de collections', accepts: (b) => b.id === 'collection_table' },
};
// type d'un emplacement précis (le mobilier dépend de la maison et de la place)
function slotType(st, kind, n) {
  const spec = kind === 'furn' && st.house ? HOUSE_SLOTS[st.house]?.furn : null;
  return Array.isArray(spec) && FURN_TYPES[spec[n]] ? FURN_TYPES[spec[n]] : SLOT_CATS[kind];
}
const FENCE_KINDS = new Set(['ffuse', 'fmod', 'fwire']);
const GROW_KINDS = new Set(['gtable', 'gupg', 'gbush']);
const COMPACT = new Set(['hfuse', 'ffuse', 'hmod', 'fmod']);
const DEFAULT_KIND = { fuse: 'hfuse', alarm: 'hmod' };
const growRooms = (st) => st.slots.struct.slice(0, STRUCT_SLOTS).filter((id) => id === 'grow_room').length;
const hasGrowRoom = (st) => growRooms(st) > 0;

export function slotCat(id) {
  const b = BASE_BY_ID.get(id);
  if (!b) return null;
  if (DEFAULT_KIND[b.s]) return DEFAULT_KIND[b.s];
  for (const [k, c] of Object.entries(SLOT_CATS)) if (c.accepts(b)) return k;
  return null;
}
export const emptySlots = () => Object.fromEntries(Object.keys(SLOT_CATS).map((k) => [k, []]));

// nombre d'emplacements affichés ; maxCap = nombre qui compte dans le calcul
export function capacity(st, kind, maxCap = false) {
  if (kind === 'struct') return STRUCT_SLOTS;
  if (kind in PER_ROOM) return PER_ROOM[kind] * growRooms(st);
  if (FENCE_KINDS.has(kind)) return st.fence ? FENCE_SLOTS[st.fence]?.[kind] ?? 0 : 0;
  const v = st.house ? HOUSE_SLOTS[st.house]?.[kind] ?? 0 : 0;
  return Array.isArray(v) ? v.length : v;
}
// objets posés et comptés : ceux dans les emplacements qui existent
export function slotItems(st) {
  const out = [];
  for (const kind of Object.keys(SLOT_CATS)) (st.slots[kind] || []).slice(0, capacity(st, kind, true)).forEach((id) => { if (id) out.push(id); });
  return out;
}
// place un objet détecté dans le premier emplacement libre (s'il n'y est pas déjà)
export function placeDetected(st, id, allowSame = false) {
  const kind = slotCat(id);
  if (!kind) return false;
  const arr = st.slots[kind], cap = capacity(st, kind, true) || arr.length + 1;
  if (!allowSame && arr.slice(0, cap).includes(id)) return false;
  const b = BASE_BY_ID.get(id);
  for (let i = 0; i < cap; i++) if (!arr[i] && slotType(st, kind, i).accepts(b)) { arr[i] = id; return true; }
  return false;
}
// remet chaque meuble dans un emplacement qui l'accepte (après un changement de maison, ou anciennes saisies)
export function fixSlots(st) {
  const arr = st.slots.furn, cap = capacity(st, 'furn');
  const wrong = [];
  arr.forEach((id, i) => { if (id && (i >= cap || !slotType(st, 'furn', i).accepts(BASE_BY_ID.get(id)))) { wrong.push(id); arr[i] = null; } });
  for (const id of wrong) placeDetected(st, id, true);
  while (arr.length && !arr[arr.length - 1]) arr.pop();
}

// icônes des biens : assets/base.webp (robruncalc.com), dans l'ordre de BASE ; le fil barbelé vient de l'arbre
const BASE_SPRITE = new Map(BASE.slice(0, 129).map((b, i) => [b.id, i]));
export function icon(id) {
  const k = BASE_SPRITE.get(id);
  if (k != null) return `<i class="sl-ic base" style="--c:${k % 16};--r:${Math.floor(k / 16)}"></i>`;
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
  const full = b.s === 'bush' ? 'compté à 100 %' : 'compté ' + money(b.p * ASSET_RATE);
  return `<button type="button" class="sl t${b.t}" data-slot="${kind}" data-n="${index}" title="${esc(b.fr)} · ${money(b.p)} (${full})">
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
// améliorations de la salle de culture : un compteur par type plutôt qu'un emplacement par objet
const UPGRADES = BASE.filter((b) => SLOT_CATS.gupg.accepts(b));
const upgCount = (st, room, id) => st.slots.gupg.slice(room * PER_ROOM.gupg, (room + 1) * PER_ROOM.gupg).filter((x) => x === id).length;
const upgCounters = (st, room) => `<p class="pl-sub">Améliorations</p><div class="upg-list">${UPGRADES.map((b) => {
  const q = upgCount(st, room, b.id);
  return `<div class="upg${q ? '' : ' none'}"><span class="sl t${b.t} mini">${icon(b.id)}</span>
    <span class="upg-name">${esc(b.fr)} <small>${money(b.p)} · compté ${money(b.p * ASSET_RATE)}</small></span>
    <span class="qty"><button type="button" data-upg="${b.id}" data-room="${room}" data-d="-1"${q ? '' : ' disabled'}>−</button><b>${q}</b><button type="button" data-upg="${b.id}" data-room="${room}" data-d="1">+</button></span></div>`;
}).join('')}</div>`;
export function changeUpgrade(st, room, id, d) {
  const per = PER_ROOM.gupg, start = room * per, arr = st.slots.gupg;
  const counts = Object.fromEntries(UPGRADES.map((b) => [b.id, upgCount(st, room, b.id)]));
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  if (d > 0 && total >= per) return;
  counts[id] = Math.max(0, counts[id] + d);
  const block = UPGRADES.flatMap((b) => Array(counts[b.id]).fill(b.id));
  while (arr.length < start + per) arr.push(null);
  arr.splice(start, per, ...block, ...Array(per - block.length).fill(null));
  while (arr.length && arr[arr.length - 1] == null) arr.pop();
}
const panel = (title, body, note) => `<div class="plan"><h3 class="pl-title">${title}</h3>${body}${note ? `<p class="pl-empty">${note}</p>` : ''}</div>`;

export function renderHouse(st) {
  curSt = st;
  fixSlots(st);
  const house = st.house ? BASE_BY_ID.get(st.house) : null, fence = st.fence ? BASE_BY_ID.get(st.fence) : null;
  const out = [];
  out.push(panel('Parcelle de terrain', `<p class="pl-sub">Structures de base</p>
    <div class="sl-grid">${slot('house', 0, st.house)}${slot('fence', 0, st.fence)}</div>${section(st, 'struct')}`));
  if (house) {
    const g = HOUSE_SLOTS[st.house].guess ? 'Nombre d\'emplacements du manoir à confirmer.' : '';
    out.push(panel(`Plan de la maison [${esc(house.fr)}]`, section(st, 'furn') + section(st, 'cont') + section(st, 'rack'), g));
    out.push(panel(`Système de sécurité [${esc(house.fr)}]`, section(st, 'hfuse') + section(st, 'hmod'), g));
  } else out.push(panel('Plan de la maison', '', 'Choisis d\'abord ta maison dans la parcelle.'));
  if (fence) {
    out.push(panel(`Système de sécurité [${esc(fence.fr)}]`, section(st, 'ffuse') + section(st, 'fmod') + section(st, 'fwire'),
      FENCE_SLOTS[st.fence]?.guess ? 'Nombre d\'emplacements de cette clôture à confirmer.' : ''));
  }
  const rooms = growRooms(st);
  for (let r = 0; r < rooms; r++) {
    out.push(panel('Salle de culture' + (rooms > 1 ? ' ' + (r + 1) : ''),
      section(st, 'gtable', null, r) + upgCounters(st, r) + section(st, 'gbush', 'Buissons <small>(comptés à 100 %)</small>', r),
      `${PER_ROOM.gtable} tables de culture au plus. Améliorations : choisis le nombre avec − et +. Buissons : un nouvel emplacement apparaît à chaque buisson ajouté.`));
  }
  document.getElementById('plans').innerHTML = out.join('');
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
  ['Véhicules', (b) => b.s === 'cars'],
  ['Améliorations de voiture', (b) => b.s === 'tune'],
  ['Améliorations de meubles', (b) => b.g === 'upg'],
  ['Titres de terrain', (b) => b.s === 'docs'],
];
export function openPicker(kind, n, current) {
  const groups = kind === 'other' ? OTHER_GROUPS.map(([label, f]) => [label, BASE.filter((b) => b.p && !slotCat(b.id) && b.s !== 'house' && b.s !== 'fence' && f(b))])
    : [['', kind === 'house' ? HOUSES : kind === 'fence' ? FENCES : BASE.filter((b) => slotType(curSt, kind, n).accepts(b))]];
  const title = kind === 'house' ? 'Maison' : kind === 'fence' ? 'Clôture' : kind === 'other' ? 'Ajouter un bien' : kind === 'furn' ? 'Mobilier : ' + slotType(curSt, kind, n).empty.toLowerCase() : SLOT_CATS[kind].label;
  dlg.dataset.kind = kind; dlg.dataset.n = n;
  dlg.innerHTML = `<div class="pk-head"><h3>${title}</h3><button type="button" class="pk-close" aria-label="Fermer">✕</button></div>
    ${groups.map(([label, list]) => `${label ? `<p class="pk-group">${label}</p>` : ''}<div class="pk-grid">${list.map((b) => `<button type="button" class="pk-opt${b.id === current ? ' cur' : ''}" data-pick="${b.id}">
        <span class="sl t${b.t}">${icon(b.id)}<b class="sl-rn">${ROMAN[b.t]}</b></span>
        <span class="pk-txt"><strong>${esc(b.fr)}${b.s === 'bush' ? ' ' + ROMAN[b.t] : ''}</strong>
          <small>${b.s === 'bush' ? 'Valeur' : 'Prix d\'achat'} ${b.p ? money(b.p) : 'inconnu'}</small>
          <small>Compté : ${!b.p ? '—' : b.s === 'bush' ? money(b.p) + ' (100 %)' : money(b.p * ASSET_RATE)}</small></span>
      </button>`).join('')}</div>`).join('')}
    ${current ? '<button type="button" class="btn ghost pk-clear" data-pick="">Vider l\'emplacement</button>' : ''}`;
  dlg.showModal();
}
