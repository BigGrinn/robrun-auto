// Parcelle de terrain et plan de la maison, présentés comme dans le jeu :
// des emplacements à cliquer, remplis avec l'icône de l'objet sur la couleur de son niveau.
import { BASE } from './data.js';
import { BASE_BY_ID, HOUSES, FENCES, ASSET_RATE } from './calc.js';

const ROMAN = ['0', 'I', 'II', 'III'];
const money = (n) => (Math.round(n || 0)).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ') + ' $';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// icône = case de l'arbre de Lenny correspondante (assets/icons.webp)
const ICON_NODE = {
  trailer: 34, small_house: 38, mesh_fence: 33, metal_fence: 37, concrete_fence: 44,
  car_garage: 39, large_car_garage: 45, car_lift: 35, workshop: 40, warehouse: 46, grow_room: 121, chem_lab: 122, helipad: 49,
  cargo_workbench: 53, contraband_workbench: 52, collection_table: 56, first_aid: 50, grow_table: 123, lab_table: 124,
  reactor_1: 125, reactor_2: 128, reactor_3: 132,
  rack_s: 55, rack_m: 63, rack_l: 72, cage_s: 64, cage_m: 73, // cage_l : pas encore d'icône (case cachée sur les captures)
  stand_s: 54, stand_m: 62, stand_l: 71, safe_s: 61, safe_m: 70, safe_l: 76,
};

// Catégories d'emplacements et ce qu'on peut y poser
export const SLOT_CATS = {
  furn: { label: 'Mobilier', accepts: (b) => b.s === 'work' },
  cont: { label: 'Conteneurs', accepts: (b) => /^(safe|cage|stand)_/.test(b.id) },
  rack: { label: 'Rayonnages', accepts: (b) => /^rack_/.test(b.id) },
  struct: { label: 'Structures supplémentaires', accepts: (b) => b.s === 'build' },
};
// Nombre d'emplacements par maison (relevé en jeu ; manoir à confirmer)
export const HOUSE_SLOTS = {
  trailer: { furn: 2, cont: 2, rack: 1 },
  small_house: { furn: 4, cont: 7, rack: 2 },
  mansion: { furn: 6, cont: 7, rack: 5, guess: true },
};
const STRUCT_MAX = 6;

export function slotCat(id) {
  const b = BASE_BY_ID.get(id);
  if (!b) return null;
  for (const [k, c] of Object.entries(SLOT_CATS)) if (c.accepts(b)) return k;
  return null;
}
export const emptySlots = () => ({ furn: [], cont: [], rack: [], struct: [] });
export function capacity(st, cat) {
  if (cat === 'struct') return Math.min(STRUCT_MAX, st.slots.struct.filter(Boolean).length + 1);
  return st.house ? HOUSE_SLOTS[st.house]?.[cat] ?? 0 : 0;
}
// objets comptés : ceux dans les emplacements disponibles
export function slotItems(st) {
  const out = [];
  for (const cat of Object.keys(SLOT_CATS)) {
    const cap = cat === 'struct' ? STRUCT_MAX : capacity(st, cat);
    st.slots[cat].slice(0, cap).forEach((id) => { if (id) out.push(id); });
  }
  return out;
}
// place un objet détecté dans le premier emplacement libre (s'il n'y est pas déjà)
export function placeDetected(st, id) {
  const cat = slotCat(id);
  if (!cat) return false;
  const arr = st.slots[cat], cap = cat === 'struct' ? STRUCT_MAX : capacity(st, cat) || arr.length + 1;
  if (arr.slice(0, cap).includes(id)) return false;
  for (let i = 0; i < cap; i++) if (!arr[i]) { arr[i] = id; return true; }
  return false;
}

function icon(id, big) {
  const n = ICON_NODE[id];
  if (n == null) {
    const b = BASE_BY_ID.get(id);
    return `<span class="sl-txt${big ? ' big' : ''}">${esc((b?.fr || '?').split(' ').map((w) => w[0]).join('').slice(0, 3))}</span>`;
  }
  return `<i class="sl-ic" style="--c:${n % 16};--r:${Math.floor(n / 16)}"></i>`;
}
// silhouettes des emplacements vides
const EMPTY = { house: 'Maison', fence: 'Clôture', furn: 'Meuble', cont: 'Conteneur', rack: 'Rayonnage', struct: 'Structure' };

function slot(kind, index, id) {
  const b = id ? BASE_BY_ID.get(id) : null;
  if (!b) return `<button type="button" class="sl empty" data-slot="${kind}" data-n="${index}" title="Emplacement libre : clique pour choisir">
      <span class="sl-box"></span><span class="sl-lbl">${EMPTY[kind]}</span></button>`;
  return `<button type="button" class="sl t${b.t}" data-slot="${kind}" data-n="${index}" title="${esc(b.fr)} · ${money(b.p)} (compté ${money(b.p * ASSET_RATE)})">
      ${icon(id)}<b class="sl-rn">${ROMAN[b.t]}</b><span class="sl-name">${esc(b.fr)}</span></button>`;
}

export function renderHouse(st) {
  const plot = document.getElementById('plot'), plan = document.getElementById('housePlan');
  plot.innerHTML = `<h3 class="pl-title">Parcelle de terrain</h3>
    <p class="pl-sub">Structures de base</p>
    <div class="sl-grid">${slot('house', 0, st.house)}${slot('fence', 0, st.fence)}</div>
    <p class="pl-sub">Structures supplémentaires</p>
    <div class="sl-grid">${Array.from({ length: capacity(st, 'struct') }, (_, i) => slot('struct', i, st.slots.struct[i])).join('')}</div>`;

  const house = st.house ? BASE_BY_ID.get(st.house) : null;
  if (!house) {
    plan.innerHTML = `<h3 class="pl-title">Plan de la maison</h3><p class="pl-empty">Choisis d'abord ta maison dans la parcelle.</p>`;
    return;
  }
  const info = HOUSE_SLOTS[st.house];
  plan.innerHTML = `<h3 class="pl-title">Plan de la maison [${esc(house.fr)}]</h3>
    ${['furn', 'cont', 'rack'].map((cat) => `<p class="pl-sub">${SLOT_CATS[cat].label}</p>
      <div class="sl-grid">${Array.from({ length: info[cat] }, (_, i) => slot(cat, i, st.slots[cat][i])).join('')}</div>`).join('')}
    ${info.guess ? '<p class="pl-empty">Nombre d\'emplacements du manoir à confirmer.</p>' : ''}`;
}

// ---------- fenêtre de choix ----------
let dlg, onPick;
export function initPicker(cb) {
  onPick = cb;
  dlg = document.createElement('dialog');
  dlg.className = 'picker';
  document.body.appendChild(dlg);
  dlg.addEventListener('click', (e) => {
    if (e.target === dlg) { dlg.close(); return; }
    const opt = e.target.closest('[data-pick]');
    if (opt) { onPick(dlg.dataset.kind, +dlg.dataset.n, opt.dataset.pick || null); dlg.close(); }
    if (e.target.closest('.pk-close')) dlg.close();
  });
}
export function openPicker(kind, n, current) {
  const list = kind === 'house' ? HOUSES : kind === 'fence' ? FENCES : BASE.filter((b) => SLOT_CATS[kind].accepts(b));
  const title = kind === 'house' ? 'Maison' : kind === 'fence' ? 'Clôture' : SLOT_CATS[kind].label;
  dlg.dataset.kind = kind; dlg.dataset.n = n;
  dlg.innerHTML = `<div class="pk-head"><h3>${title}</h3><button type="button" class="pk-close" aria-label="Fermer">✕</button></div>
    <div class="pk-grid">${list.map((b) => `<button type="button" class="pk-opt${b.id === current ? ' cur' : ''}" data-pick="${b.id}">
        <span class="sl t${b.t}">${icon(b.id, true)}<b class="sl-rn">${ROMAN[b.t]}</b></span>
        <span class="pk-txt"><strong>${esc(b.fr)}</strong><small>Prix d'achat ${b.p ? money(b.p) : 'inconnu'}</small><small>Compté : ${b.p ? money(b.p * ASSET_RATE) : '—'}</small></span>
      </button>`).join('')}</div>
    ${current ? '<button type="button" class="btn ghost pk-clear" data-pick="">Vider l\'emplacement</button>' : ''}`;
  dlg.showModal();
}
