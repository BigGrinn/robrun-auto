import { NODES, BASE, BRANCHES } from './data.js?v=20261229173436';
import { compute, BASE_BY_ID, HOUSES, CARGO_IDS } from './calc.js?v=20261229173436';
const HOUSE_OK = new Set(HOUSES.map((h) => h.id));
import { analyze, resetCalibration, calibInfo } from './detect.js?v=20261229173436';
import { initOcr } from './ocr.js?v=20261229173436';
import { mountTree, updateTree } from './treeview.js?v=20261229173436';
import { renderHouse, initPicker, openPicker, emptySlots, slotCat, placeDetected, icon, fixSlots, migrateGrow, toggleTable, toggleUpgrade, togglePanel, clearPanel, isUpgrade, fixCollections, furnUpgradeBlock, PER_STRUCT, OLD_PER_STRUCT, STRUCT_RACKS, placeFurnUpgrade, FENCE_SLOTS, renderVehicles, clearCar, MAX_CARS, CAR_BLOCK, setTune, tuneType, TUNE_MULTI, CAR_SLOTS, TUNE_TYPES, allRacks, RACK_SLOTS, RACK_CAP, securityTargets, STRUCT_MAX } from './houseview.js?v=20261229173436';

const $ = (id) => document.getElementById(id);
const KEY = 'rrauto:v1';
const ROMAN = ['0', 'I', 'II', 'III'];
const money = (n) => (Math.round(n || 0)).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ') + ' $';
const parseInput = (s) => { const n = parseInt(String(s).replace(/[^\d]/g, ''), 10); return Number.isFinite(n) ? n : 0; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- état ----------
function blank() {
  return { containers: [], houseCash: null, bank: 0, launderStock: 0, extraMoney: 0, extraGoods: 0, house: null, fence: null,
    items: {}, slots: emptySlots(), growV: 2, structV: 2, extraAssets: 0, authority: null, lenny: false, research: new Set() };
}
let st = load();
function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY));
    if (o) {
      o.extraGoods = 0;
      const s = { ...blank(), ...o, research: new Set(o.research || []), growV: o.growV, structV: o.structV, slots: { ...emptySlots(), ...(o.slots || {}) } };
      // anciennes versions : meubles et structures rangés dans la liste des biens → emplacements
      // (les améliorations de tables de culture ajoutées dans Biens y restent)
      for (const [id, q] of Object.entries(s.items)) if (slotCat(id) && !isUpgrade(BASE_BY_ID.get(id))) { for (let k = 0; k < q; k++) { s.slots[slotCat(id)].push(null); placeDetected(s, id, true); } delete s.items[id]; for (const c of Object.values(s.slots)) while (c.length && !c[c.length - 1]) c.pop(); }
      // les armoires grillagées vont dans les rayonnages (pas dans les conteneurs)
      s.slots.cont = s.slots.cont.map((id) => { if (id && /^cage_/.test(id)) { s.slots.rack.push(id); return null; } return id; });
      if (s.house && !HOUSE_OK.has(s.house)) s.house = null; // le manoir n'est pas en jeu
      if (!s.slots.car[0]) { const car = Object.keys(s.items).find((id) => id in CAR_SLOTS); if (car) { s.slots.car[0] = car; if (--s.items[car] <= 0) delete s.items[car]; } }
      // les autres voitures des biens ont aussi leur place, avec leurs améliorations
      for (const id of Object.keys(s.items)) while (id in CAR_SLOTS && s.items[id] > 0 && s.slots.car.filter(Boolean).length < MAX_CARS) {
        const i = s.slots.car.findIndex((x) => !x); s.slots.car[i < 0 ? s.slots.car.length : i] = id; if (--s.items[id] <= 0) delete s.items[id];
      }
      if (s.slots.car[0]) for (const id of Object.keys(s.items)) { const k = tuneType(id); if (k >= 0 && !s.slots.ctune[k]) { while (s.slots.ctune.length <= k) s.slots.ctune.push(null); s.slots.ctune[k] = id; if (--s.items[id] <= 0) delete s.items[id]; } }
      if (s.structV !== 2) {
        for (const kind of ['xcont', 'lrack']) {
          const old = s.slots[kind] || [], neu = [];
          old.forEach((id, i) => { if (id) neu[Math.floor(i / OLD_PER_STRUCT[kind]) * PER_STRUCT[kind] + (i % OLD_PER_STRUCT[kind])] = id; });
          s.slots[kind] = Array.from(neu, (x) => x ?? null);
        }
        const rc = s.slots.rcargo || [], nrc = rc.slice(0, 2 * RACK_SLOTS);
        for (let i = 0; i < 2 * OLD_PER_STRUCT.lrack; i++) {
          const from = (2 + i) * RACK_SLOTS, to = (2 + Math.floor(i / 2) * STRUCT_RACKS + (i % 2)) * RACK_SLOTS;
          for (let c = 0; c < RACK_SLOTS; c++) nrc[to + c] = rc[from + c] ?? null;
        }
        s.slots.rcargo = Array.from(nrc, (x) => x ?? null);
        s.structV = 2;
      }
      fixCollections(s);
      // ancien panneau « Autres cargaisons » (supprimé) : ses cargaisons vont dans une place libre d'un rayonnage posé,
      // sinon dans la liste de Biens (elles restent visibles et comptées)
      for (const id of s.slots.lcargo || []) {
        if (!id) continue;
        const free = allRacks(s).flatMap((r) => Array.from({ length: RACK_CAP[r.id] }, (_, c) => r.j * RACK_SLOTS + c)).find((i) => !s.slots.rcargo[i]);
        if (free != null) { while (s.slots.rcargo.length <= free) s.slots.rcargo.push(null); s.slots.rcargo[free] = id; } else s.items[id] = (s.items[id] || 0) + 1;
      }
      s.slots.lcargo = [];
      // améliorations du mobilier ajoutées dans Biens → leurs places du panneau « Améliorations du mobilier »
      for (const [id, q] of Object.entries(s.items)) for (let c = 0; c < q; c++) if (placeFurnUpgrade(s, id)) { if (--s.items[id] <= 0) delete s.items[id]; }
      for (const k of TUNE_MULTI) { const id = s.slots.ctune[k]; if (id) { s.slots[/^trunk_/.test(id) ? 'crow' : 'ccargo'].push(id); s.slots.ctune[k] = null; } }
      migrateGrow(s);
      return s;
    }
  } catch { /* état vide */ }
  return blank();
}
function save() { localStorage.setItem(KEY, JSON.stringify({ ...st, research: [...st.research] })); }

// ---------- rendu ----------
function render() {
  fixSlots(st);
  const r = compute(st);
  $('years').textContent = r.years;
  $('counted').textContent = money(r.counted);
  $('toNext').textContent = r.years >= 40 ? 'plafond atteint' : money(r.toNext);
  $('toCap').textContent = money(r.toCap);
  // affiché seulement quand la peine actuelle du personnage est connue (Personnage ou écran Autorité)
  $('totalBox').hidden = r.total == null;
  if (r.total != null) $('total').textContent = r.total + ' ans';
  $('sumMoney').textContent = money(r.money + r.goods);
  $('sumAssets').textContent = money(r.assets);
  $('sumAssetsCounted').textContent = money(r.assetsCounted);
  $('sumResearch').textContent = money(r.research);

  for (const id of ['bank', 'launderStock', 'extraMoney', 'extraAssets']) {
    if (document.activeElement !== $(id)) $(id).value = st[id] ? money(st[id]).replace(' $', '') : '';
  }
  if (document.activeElement !== $('authority')) $('authority').value = st.authority ?? '';
  if (document.activeElement !== $('houseCash')) $('houseCash').value = st.houseCash == null ? '' : money(st.houseCash).replace(' $', '');
  $('containersNote').hidden = st.houseCash == null || !st.containers.length;
  $('containers').classList.toggle('dim', st.houseCash != null);
  $('lenny').checked = st.lenny;
  renderHouse(st);
  renderVehicles(st);

  $('containers').tBodies[0].innerHTML = st.containers.length
    ? st.containers.map((c, i) => `<tr><td>${esc(c.title)}</td><td class="num">${money(c.amount)}</td><td><button class="x" data-del="${i}" title="Retirer">✕</button></td></tr>`).join('')
    : '<tr><td class="muted small" colspan="3">Ouvre un coffre en jeu : son contenu s\'ajoute ici.</td></tr>';

  const itemRow = ([id, q]) => {
    const b = BASE_BY_ID.get(id);
    return b ? `<div class="item"><span class="it-main"><span class="sl mini t${b.t}">${icon(id)}</span><span>${esc(b.fr)} <small class="muted">${ROMAN[b.t]} · ${money(b.p)}</small></span></span>
      <span class="qty"><button data-q="${id}" data-d="-1">−</button><b>${q}</b><button data-q="${id}" data-d="1">+</button></span></div>` : '';
  };
  const entries = Object.entries(st.items);
  // titres de terrain (et anciennes améliorations ajoutées ici, pour qu'elles restent visibles tant qu'elles comptent)
  $('items').innerHTML = entries.map(itemRow).join('');

  updateTree(st);
  save();
}


function toggleResearch(i) {
  if (st.research.has(i)) for (const j of descendants(i)) st.research.delete(j);
  else { st.research.add(i); for (const j of ancestors(i)) st.research.add(j); }
  render();
}
const ancestors = (i, out = new Set()) => { const n = NODES[i]; for (const j of [n.p, ...(n.r || [])]) if (j >= 0 && !out.has(j)) { out.add(j); ancestors(j, out); } return out; };
const descendants = (i) => { const out = new Set([i]); let grew = true; while (grew) { grew = false; for (const n of NODES) if (!out.has(n.i) && (out.has(n.p) || (n.r || []).some((j) => out.has(j)))) { out.add(n.i); grew = true; } } return out; };

// ---------- événements de la page ----------
function bindUi() {
  for (const id of ['bank', 'launderStock', 'extraMoney', 'extraAssets']) {
    $(id).addEventListener('input', () => { st[id] = parseInput($(id).value); render(); });
    $(id).addEventListener('blur', render);
  }
  $('houseCash').addEventListener('input', () => { const v = $('houseCash').value.trim(); st.houseCash = v === '' ? null : parseInput(v); render(); });
  $('authority').addEventListener('input', () => { const v = $('authority').value.trim(); st.authority = v === '' ? null : parseInput(v); render(); });
  $('lenny').addEventListener('change', () => { st.lenny = $('lenny').checked; render(); });
  $('addBtn').addEventListener('click', () => openPicker('other', 0, null));
  document.addEventListener('click', (e) => {
    // poubelle : vide un panneau ou une partie de la page (après confirmation)
    const tr = e.target.closest('[data-clear]');
    if (tr) {
      const k = tr.dataset.clear;
      const what = { money: 'l\'argent', items: 'les biens et les véhicules', base: 'toute la base', research: 'toutes les recherches cochées' }[k] || 'ce panneau';
      const before = JSON.stringify({ ...st, research: [...st.research] });
      if (k === 'money') Object.assign(st, { containers: [], houseCash: null, bank: 0, launderStock: 0, extraMoney: 0, extraGoods: 0 });
      else if (k === 'items') { Object.assign(st, { items: {}, extraAssets: 0 }); for (const x of ['car', 'ctune', 'crow', 'ccargo']) st.slots[x] = []; }
      else if (k === 'base') Object.assign(st, { house: null, fence: null, slots: emptySlots() });
      else if (k === 'research') st.research.clear();
      else clearPanel(st, k);
      render(); undoToast(`Effacé : ${what}`, before); return;
    }
    const del = e.target.closest('[data-del]');
    if (del) { st.containers.splice(+del.dataset.del, 1); render(); return; }
    const sl = e.target.closest('.plan [data-slot], #vehicles [data-slot]');
    if (sl) {
      const k = sl.dataset.slot, n = +sl.dataset.n;
      openPicker(k, n, k === 'house' || k === 'fence' ? st[k] : st.slots[k][n]);
      return;
    }
    const pl = e.target.closest('[data-pl]');
    if (pl) { togglePanel(pl.dataset.pl); render(); return; }
    const g = e.target.closest('[data-gt]');
    if (g) { toggleTable(+g.dataset.gt); render(); return; }
    const u = e.target.closest('[data-gup]');
    if (u) { const [t, k] = u.dataset.gup.split(':').map(Number); toggleUpgrade(st, t, k); render(); return; }
    const q = e.target.closest('[data-q]');
    if (q) { const id = q.dataset.q; st.items[id] = (st.items[id] || 0) + +q.dataset.d; if (st.items[id] <= 0) delete st.items[id]; render(); return; }
  });
  // « Tout effacer » : un 1er clic arme le bouton (« Cliquer encore pour confirmer »), le 2e efface ; sans 2e clic, il revient au bout de 4 s
  let resetTimer = null;
  $('reset').addEventListener('click', () => {
    const btn = $('reset');
    if (!btn.classList.contains('armed')) {
      btn.classList.add('armed'); btn.dataset.label = btn.textContent; btn.textContent = 'Cliquer encore pour confirmer';
      resetTimer = setTimeout(() => { btn.classList.remove('armed'); btn.textContent = btn.dataset.label; }, 4000);
      return;
    }
    clearTimeout(resetTimer); btn.classList.remove('armed'); btn.textContent = btn.dataset.label;
    const before = JSON.stringify({ ...st, research: [...st.research] });
    st = blank(); render(); undoToast('Effacé : tout le site', before);
  });
  $('share').addEventListener('click', toggleShare);
}

// bandeau « Annuler » après une poubelle (pas de fenêtre de confirmation)
let toastTimer = null;
function undoToast(msg, before) {
  let t = document.getElementById('toast');
  if (!t) { t = document.createElement('div'); t.id = 'toast'; t.className = 'toast'; document.body.appendChild(t); }
  t.innerHTML = `<span>${esc(msg)}</span><button type="button">Annuler</button>`;
  t.hidden = false;
  t.querySelector('button').onclick = () => { localStorage.setItem(KEY, before); st = load(); render(); t.hidden = true; };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 8000);
}

// ---------- lecture de l'écran ----------
let stream = null, timer = null, busy = false;
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });
const seen = new Map();      // clé → dernière valeur lue (on applique quand deux lectures concordent)
let lastContainer = null;    // { title, index, at } : coffre resté ouvert

function setStatus(text, on) { $('status').textContent = text; $('dot').classList.toggle('on', !!on); }
function log(msg) {
  const li = document.createElement('li');
  li.textContent = new Date().toLocaleTimeString('fr-FR') + ' · ' + msg;
  $('log').prepend(li);
  while ($('log').children.length > 8) $('log').lastChild.remove();
}

async function toggleShare() {
  if (stream) return stopShare();
  try {
    // Le navigateur demande toujours à la personne ce qu'elle partage (sécurité, impossible à sauter).
    // On ouvre directement l'onglet « Fenêtre » et on cache les onglets du navigateur (Chrome, Edge).
    stream = await navigator.mediaDevices.getDisplayMedia({
      video: { frameRate: 5, displaySurface: 'window' }, audio: false,
      selfBrowserSurface: 'exclude', surfaceSwitching: 'include', monitorTypeSurfaces: 'include', preferCurrentTab: false,
    });
  } catch {
    setStatus('Partage annulé.'); return;
  }
  const v = $('video');
  v.srcObject = stream; await v.play();
  stream.getVideoTracks()[0].addEventListener('ended', stopShare);
  $('share').textContent = 'Arrêter le partage';
  $('previewBox').hidden = false;
  // calibrage dès l'ouverture du partage, d'après la résolution reçue
  resetCalibration(); lastThumb = null; lastResult = null; tableOpen = null; lastTable = null; rackOpen = null; racksSeen.clear();
  showCalib(calibInfo(v.videoWidth, v.videoHeight));
  setStatus('Chargement de la lecture de texte…', true);
  await initOcr();
  setStatus(SHARE_MSG, true);
  timer = true; loop();
}

function stopShare() {
  timer = null;
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  $('share').textContent = 'Partager ma fenêtre';
  $('frameSize').textContent = ''; $('previewBox').hidden = true; $('calib').hidden = true;
  setStatus('Pas de partage en cours.');
  $('screen').textContent = '—';
}

// lecture en continu : une image dès que la précédente est lue (au plus toutes les 0,25 s)
async function loop() {
  while (timer) {
    const t0 = performance.now();
    await tick();
    await new Promise((r) => setTimeout(r, Math.max(30, 250 - (performance.now() - t0))));
  }
}
// image presque identique à la précédente : on réutilise sa lecture (la confirmation est alors immédiate)
const thumb = document.createElement('canvas'); thumb.width = 64; thumb.height = 48;
const thumbCtx = thumb.getContext('2d', { willReadFrequently: true });
let lastThumb = null, lastResult = null;
function sameAsLast(v) {
  thumbCtx.drawImage(v, 0, 0, 64, 48);
  const d = thumbCtx.getImageData(0, 0, 64, 48).data;
  let diff = 0;
  if (lastThumb && lastThumb.length === d.length) for (let i = 0; i < d.length; i += 4) diff += Math.abs(d[i] - lastThumb[i]) + Math.abs(d[i + 1] - lastThumb[i + 1]) + Math.abs(d[i + 2] - lastThumb[i + 2]);
  const same = !!lastThumb && diff / (64 * 48 * 3) < 1.5 && lastResult;
  if (!same) lastThumb = d;
  return same;
}

async function tick() {
  const v = $('video');
  if (busy || !v.videoWidth) return;
  busy = true;
  try {
    let res;
    if (sameAsLast(v) && canvas.width === v.videoWidth && canvas.height === v.videoHeight) res = lastResult;
    else {
      canvas.width = v.videoWidth; canvas.height = v.videoHeight;
      ctx.drawImage(v, 0, 0);
      const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
      res = lastResult = await analyze(canvas, img);
    }
    const { screen, findings, boxes, calib } = res;
    showCalib(calib);
    drawPreview(boxes || []);
    $('screen').textContent = screen || '—';
    $('frameSize').textContent = `· image ${canvas.width}×${canvas.height}`;
    if (!findings.some((f) => f.type === 'container')) lastContainer = null;
    let changed = false;
    for (const f of findings) changed = apply(f) || changed;
    trackTable(findings);
    trackRack(findings);
    if (changed) render();
  } catch (e) {
    console.error(e);
  } finally { busy = false; }
}

function showCalib(c) {
  const el = $('calib');
  el.hidden = false;
  el.textContent = `Réglage : image ${c.W}×${c.H}, interface ×${c.s.toFixed(2)} (décalage ${c.ox}, ${c.oy}) · ${c.kind === 'mesurée' ? 'mesuré sur un panneau du jeu' : 'prévu d\'après la résolution, ouvre un panneau du jeu pour l\'affiner'}`;
}
// aperçu : image reçue en petit, avec les cadres lus en rouge
function drawPreview(boxes) {
  if (!$('previewBox').open) return;
  const pv = $('preview'), k = pv.width / canvas.width;
  pv.height = Math.round(canvas.height * k);
  const x = pv.getContext('2d');
  x.drawImage(canvas, 0, 0, pv.width, pv.height);
  x.strokeStyle = '#ff3b3b'; x.lineWidth = 1;
  for (const b of boxes) x.strokeRect(b.x * k + 0.5, b.y * k + 0.5, b.w * k, b.h * k);
}

// Applique une lecture si elle est confirmée par la lecture précédente.
function confirmed(key, value) {
  const prev = seen.get(key);
  seen.set(key, value);
  return prev === value;
}

function apply(f) {
  const name = (id) => BASE_BY_ID.get(id)?.fr || id;
  switch (f.type) {
    case 'container': {
      if (!confirmed('c:' + f.title, f.amount)) return false;
      // même coffre encore ouvert : on met à jour son montant
      if (lastContainer && lastContainer.title === f.title && st.containers[lastContainer.index]) {
        const c = st.containers[lastContainer.index];
        if (c.amount === f.amount) return false;
        c.amount = f.amount; log(`${f.title} : ${money(f.amount)}`); return true;
      }
      const i = st.containers.findIndex((c) => c.title === f.title && c.amount === f.amount);
      if (i >= 0) { lastContainer = { title: f.title, index: i }; return false; }
      st.containers.push({ title: f.title, amount: f.amount });
      lastContainer = { title: f.title, index: st.containers.length - 1 };
      log(`${f.title} ajouté : ${money(f.amount)}`); return true;
    }
    case 'bank': case 'launderStock': case 'authority': case 'houseCash': {
      if (!confirmed(f.type, f.value) || st[f.type] === f.value) return false;
      st[f.type] = f.value;
      log({ bank: 'Argent blanchi', launderStock: 'Espèces stockées', authority: 'Peine actuelle', houseCash: 'Argent liquide de la maison' }[f.type] + ' : ' + (f.type === 'authority' ? f.value + ' ans' : money(f.value)));
      return true;
    }
    case 'house': case 'fence': {
      if (!confirmed(f.type, f.id) || st[f.type] === f.id) return false;
      st[f.type] = f.id; log((f.type === 'house' ? 'Maison : ' : 'Clôture : ') + name(f.id)); return true;
    }
    case 'tree': {
      // une case change d'état quand deux images de suite sont d'accord
      const learned = new Set(f.learned), on = [], off = [];
      for (const i of f.seen) { const v = learned.has(i); if (confirmed('n' + i, v)) (v ? on : off).push(i); }
      // règles de l'arbre : une recherche apprise suppose toutes celles d'avant ;
      // une recherche non apprise exclut toutes celles qui en dépendent (même hors de l'écran).
      // En cas de contradiction (case d'avant lue non apprise), la case apprise l'emporte.
      const need = new Set(on);
      for (const i of on) for (const j of ancestors(i)) need.add(j);
      const drop = new Set();
      for (const i of off) if (!need.has(i)) for (const j of descendants(i)) if (!need.has(j)) drop.add(j);
      let added = 0, removed = 0;
      for (const i of need) if (!st.research.has(i)) { st.research.add(i); added++; }
      for (const i of drop) if (st.research.has(i)) { st.research.delete(i); removed++; }
      if (added || removed) log(`Arbre de Lenny : ${added ? '+' + added + ' recherche' + (added > 1 ? 's' : '') : ''}${added && removed ? ', ' : ''}${removed ? '−' + removed + ' (corrigé d\'après l\'arbre)' : ''}`);
      return added + removed > 0;
    }
    case 'item': {
      if (!confirmed('i', f.id)) return false;
      if (slotCat(f.id)) { if (!placeDetected(st, f.id)) return false; log(name(f.id) + ' posé dans le plan'); return true; }
      if (f.id in CAR_SLOTS) { if (st.slots.car.includes(f.id)) return false; placeCar(f.id); log(name(f.id) + ' ajoutée aux véhicules'); return true; }
      if (st.items[f.id] || st.slots.car.includes(f.id)) return false;
      st.items[f.id] = 1; log(name(f.id) + ' ajouté (ajuste la quantité si tu en as plusieurs)'); return true;
    }
    case 'rackContent': {
      if (!confirmed('rc:' + f.id, JSON.stringify(f.cells))) return false;
      const r = pickRack(f);
      if (!r) return false;
      const n = setCells(st.slots.rcargo, r.j * RACK_SLOTS, f.cells);
      if (f.cells.includes('?')) warn('Rayonnage : une cargaison n\'est pas reconnue, ajoute-la à la main');
      if (n) log(`${name(f.id)} : contenu mis à jour`);
      return n > 0;
    }
    case 'carHood': case 'carTrunk': {
      if (!confirmed(f.type, JSON.stringify(f))) return false;
      let changed = false;
      let ci = st.slots.car.indexOf(f.car);
      if (ci < 0) { ci = placeCar(f.car); if (ci < 0) return false; changed = true; log(name(f.car) + ' ajoutée aux véhicules'); }
      let n = 0;
      if (f.type === 'carHood') {
        for (const p of f.parts) {
          const k = TUNE_TYPES.findIndex((l) => l[0].id.replace(/_\d$/, '') === p.key);
          if (k >= 0) n += setCells(st.slots.ctune, ci * TUNE_TYPES.length + k, [p.id]);
        }
      } else n = setCells(st.slots.crow, ci * CAR_BLOCK, f.crow) + setCells(st.slots.ccargo, ci * CAR_BLOCK, f.ccargo);
      if (n) log(`${name(f.car)} : ${f.type === 'carHood' ? 'améliorations du capot' : 'coffre'} mis à jour`);
      return changed || n > 0;
    }
    case 'security': {
      if (!confirmed('sec', JSON.stringify(f))) return false;
      // une ou plusieurs lectures possibles (liste qui défile) ; on garde la première qui correspond à un bâtiment de la base.
      // La clôture est celle de la parcelle : elle n'est jamais changée ici (seulement choisie si la parcelle n'en a pas).
      for (const o of f.options) {
        const n = o.fuses.length;
        if (o.fence) {
          let changed = false;
          if (!st.fence) { if (!FENCE_BY_FUSES[n]) continue; st.fence = FENCE_BY_FUSES[n]; changed = true; log('Clôture : ' + name(st.fence)); }
          if ((FENCE_SLOTS[st.fence]?.ffuse ?? -1) !== n) continue;
          const k = setCells(st.slots.ffuse, 0, o.fuses) + setCells(st.slots.fmod, 0, o.alarms) + (o.wire ? setCells(st.slots.fwire, 0, o.wire) : 0);
          if (k) log(`Système de sécurité (${name(st.fence)}) mis à jour`);
          return changed || k > 0;
        }
        // pas de case de barbelé : maison ou structure, jamais la clôture
        const all = securityTargets(st).filter((t) => t.fk !== 'ffuse' && t.n === n);
        if (!all.length) continue;
        const score = (t) => o.fuses.reduce((a, v, i) => a + (v === (st.slots[t.fk][t.fs + i] ?? null) ? 1 : 0), 0) + o.alarms.reduce((a, v, i) => a + (v === (st.slots[t.mk][t.ms + i] ?? null) ? 1 : 0), 0);
        let best = Math.max(...all.map(score)), top = all.filter((t) => score(t) === best);
        // même nombre de fusibles (caravane et salle de culture : 9) : le dernier bâtiment ouvert en jeu (moins de 5 min)
        if (top.length > 1 && lastPlace && Date.now() - lastPlace.at < 300000) { const m = top.filter((t) => t.id === lastPlace.id); if (m.length === 1) top = m; }
        // toujours à égalité (aucun plan ouvert récemment) : la maison
        if (top.length > 1 && top.some((t) => t.fk === 'hfuse')) top = top.filter((t) => t.fk === 'hfuse');
        if (top.length > 1) { warn(`Système de sécurité : ${top.map((t) => t.name).join(' et ')} ont ${n} fusibles, remplis-le à la main`); return false; }
        const t = top[0], k = setCells(st.slots[t.fk], t.fs, o.fuses) + setCells(st.slots[t.mk], t.ms, o.alarms);
        if (k) log(`Système de sécurité (${t.name}) mis à jour`);
        return k > 0;
      }
      warn('Système de sécurité : aucun bâtiment de ta base ne correspond (vérifie ta parcelle)');
      return false;
    }
    case 'housePlan': {
      lastPlace = { id: f.house, at: Date.now() };
      // plan de la maison : meubles, conteneurs et rayonnages visibles (les cases hors de l'écran ne changent pas)
      if (!confirmed('hp', JSON.stringify(f)) || st.house !== f.house) return false;
      const n = setCells(st.slots.furn, 0, f.furn) + setCells(st.slots.cont, 0, f.cont) + setCells(st.slots.rack, 0, f.rack);
      if (n) log('Plan de la maison mis à jour (' + [...f.furn, ...f.cont, ...f.rack].filter((v) => v && v !== '~' && v !== '?').map(name).join(', ') + ')');
      if ([...f.furn, ...f.cont, ...f.rack].includes('?')) warn('Plan de la maison : un objet n\'est pas reconnu, choisis-le à la main');
      return n > 0;
    }
    case 'growTable': {
      // une table de culture ouverte : ses buissons ou ses améliorations (deux onglets de la même table)
      if (!confirmed('gtb', JSON.stringify(f))) return false;
      const rooms = st.slots.struct.slice(0, STRUCT_MAX).filter((id) => id === 'grow_room').length;
      if (!rooms) { warn('Table de culture : ajoute d\'abord ta salle de culture dans la parcelle'); return false; }
      const t = pickTable(f, rooms * 6);
      if (t < 0) return false;
      let n = 0;
      if (st.slots.gtable[t] !== 'grow_table') { while (st.slots.gtable.length <= t) st.slots.gtable.push(null); st.slots.gtable[t] = 'grow_table'; n++; }
      if (f.bushes) n += setCells(st.slots.gbush, t * 6, f.bushes);
      if (f.upg) n += setCells(st.slots.gupg, t * 3, GROW_UPG.map((id) => (id in f.upg ? f.upg[id] : '~')));
      if (n) log(`Table de culture ${t % 6 + 1} mise à jour`);
      return n > 0;
    }
    case 'structPlan': {
      // plan d'une structure (labo, salle de culture) : meubles, conteneur, rayonnages, tables
      lastPlace = { id: f.id, at: Date.now() };
      if (!confirmed('sp', JSON.stringify(f))) return false;
      const ks = st.slots.struct.slice(0, STRUCT_MAX).map((id, k) => (id === f.id ? k : -1)).filter((k) => k >= 0);
      if (!ks.length) return false;
      const k = ks[0];
      let n = 0;
      if (f.lfurn) n += setCells(st.slots.lfurn, k, f.lfurn);
      if (f.wbench) n += setCells(st.slots.wbench, k * PER_STRUCT.wbench, f.wbench);
      if (f.xcont) n += setCells(st.slots.xcont, k * PER_STRUCT.xcont, f.xcont);
      if (f.lrack) n += setCells(st.slots.lrack, k * PER_STRUCT.lrack, f.lrack);
      if (f.gtable) {
        const r = st.slots.struct.slice(0, k).filter((id) => id === 'grow_room').length;
        n += setCells(st.slots.gtable, r * 6, f.gtable);
      }
      if (f.equip) {
        // labo : réacteur, congélateur, table de labo (la place de chacun dans la rangée importe peu)
        const KIND = (id) => (/^reactor_/.test(id) ? 'lreact' : /^freezer_/.test(id) ? 'lfreez' : id === 'lab_table' ? 'ltable' : null);
        const found = new Set();
        for (const id of f.equip) { const kind = id && KIND(id); if (kind) { found.add(kind); n += setCells(st.slots[kind], k, [id]); } }
        // toutes les cases lues (aucune cachée ni inconnue) : les meubles absents sont retirés
        if (f.equip.every((v) => v !== '~' && v !== '?')) for (const kind of ['lreact', 'lfreez', 'ltable']) if (!found.has(kind)) n += setCells(st.slots[kind], k, [null]);
      }
      if (n) log(`Plan de structure (${name(f.id)}) mis à jour`);
      return n > 0;
    }
    case 'furnUpg': {
      // améliorations d'un meuble (table de collections) : une place par niveau
      if (!confirmed('fu:' + f.owner, JSON.stringify(f.cells))) return false;
      const start = furnUpgradeBlock(st, f.owner);
      if (start < 0) { warn(`${name(f.owner)} : pose-la d'abord dans le plan de ta maison`); return false; }
      const n = setCells(st.slots.fupg, start, f.cells);
      if (n) log(`${name(f.owner)} : améliorations mises à jour`);
      return n > 0;
    }
    case 'structs': {
      // parcelle : les 2 places de structures supplémentaires telles qu'elles sont dans le jeu
      if (!confirmed('sts', JSON.stringify(f.cells))) return false;
      const n = setCells(st.slots.struct, 0, f.cells);
      if (n) log('Structures de la parcelle : ' + (st.slots.struct.slice(0, STRUCT_MAX).filter(Boolean).map(name).join(', ') || 'aucune'));
      if (f.cells.includes('?')) warn('Parcelle : une structure n\'est pas reconnue, choisis-la à la main');
      return n > 0;
    }
    case 'growTables': {
      const rooms = st.slots.struct.slice(0, STRUCT_MAX).filter((id) => id === 'grow_room').length;
      if (!confirmed('gt', JSON.stringify(f.cells)) || rooms !== 1) return false;
      const n = setCells(st.slots.gtable, 0, f.cells);
      if (n) log('Salle de culture : tables mises à jour');
      return n > 0;
    }
    case 'struct': {
      lastPlace = { id: f.id, at: Date.now() };
      if (!confirmed('st', f.id) || st.slots.struct.slice(0, STRUCT_MAX).includes(f.id)) return false;
      for (let k = 0; k < STRUCT_MAX; k++) if (!st.slots.struct[k]) { st.slots.struct[k] = f.id; log(name(f.id) + ' ajouté à la parcelle'); return true; }
      return false;
    }
  }
  return false;
}
// clôture d'après le nombre de fusibles de son système de sécurité (robrun.info)
const FENCE_BY_FUSES = { 3: 'mesh_fence', 6: 'metal_fence', 9: 'concrete_fence' };
// Rayonnage ouvert : celui dont le contenu enregistré est le même que l'écran ; si le contenu a changé, c'est un
// autre rayonnage du même type (pas encore ouvert pendant ce partage, de préférence vide). Une ouverture dure tant
// que l'écran du rayonnage reste affiché.
let rackOpen = null, rackMisses = 0;
const racksSeen = new Set();
function trackRack(findings) {
  if (findings.some((f) => f.type === 'rackContent')) { rackMisses = 0; return; }
  if (rackOpen && ++rackMisses >= 2) rackOpen = null;
}
function pickRack(f) {
  const racks = allRacks(st).filter((x) => x.id === f.id);
  if (!racks.length) return null;
  if (rackOpen && rackOpen.id === f.id) { const r = racks.find((x) => x.j === rackOpen.j); if (r) return r; }
  const saved = (r) => st.slots.rcargo.slice(r.j * RACK_SLOTS, r.j * RACK_SLOTS + f.cells.length);
  const same = (r) => { const c = saved(r); return f.cells.every((v, i) => v === '~' || v === '?' || v === (c[i] ?? null)); };
  const empty = (r) => !saved(r).some(Boolean);
  const fresh = racks.filter((r) => !racksSeen.has(r.j));
  const r = racks.find((x) => same(x) && !empty(x))           // même contenu que la dernière fois
    || fresh.find(empty) || fresh[0]                              // contenu différent : un autre rayonnage pas encore ouvert
    || racks.find(same);                                         // tous déjà ouverts : celui qui correspond (ex. vide)
  if (!r) { warn(`${BASE_BY_ID.get(f.id)?.fr || f.id} : tous tes rayonnages de ce type sont déjà lus, ajoute un rayonnage dans ta base`); return null; }
  rackOpen = { id: f.id, j: r.j }; racksSeen.add(r.j);
  return r;
}
// table de culture concernée : une « ouverture » de table dure tant que l'écran de la table reste affiché (les deux
// onglets vont à la même table). Quand on la ferme puis qu'on ouvre une table, c'est la table suivante.
const GROW_UPG = ['fan', 'water_pump', 'uv_lamp'];
let tableOpen = null, tableMisses = 0, lastTable = null;
function trackTable(findings) {
  if (findings.some((f) => f.type === 'growTable')) { tableMisses = 0; return; }
  if (tableOpen && ++tableMisses >= 4) { lastTable = { ...tableOpen, at: Date.now() }; tableOpen = null; }
}
function pickTable(f, count) {
  const kind = f.bushes ? 'bushes' : 'upg';
  if (tableOpen) { tableOpen.kinds.add(kind); return tableOpen.t < count ? tableOpen.t : -1; }
  let t;
  // l'autre onglet de la table qu'on vient de quitter (moins de 20 s) : même table, pas la suivante
  if (lastTable && Date.now() - lastTable.at < 20000 && !lastTable.kinds.has(kind)) { tableOpen = { t: lastTable.t, kinds: new Set([...lastTable.kinds, kind]) }; return tableOpen.t; }
  t = lastTable ? lastTable.t + 1 : 0;                       // la table d'après (1re table au début du partage)
  if (t >= count) { warn('Tables de culture : toutes les tables de ta salle sont déjà lues (6 par salle)'); return -1; }
  tableOpen = { t, kinds: new Set([kind]) };
  return t;
}
// voiture détectée : première place libre de la partie Véhicules (−1 si plein)
function placeCar(id) {
  let i = st.slots.car.findIndex((x) => !x);
  if (i < 0) i = st.slots.car.length;
  if (i >= MAX_CARS) return -1;
  st.slots.car[i] = id;
  return i;
}
// écrit les cases lues à partir de start ; '~' (cachée) et '?' (non reconnue) ne changent rien. Renvoie le nombre de changements.
function setCells(arr, start, cells) {
  let n = 0;
  cells.forEach((v, i) => {
    if (v === '~' || v === '?' || v === undefined) return;
    if ((arr[start + i] ?? null) === v) return;
    while (arr.length <= start + i) arr.push(null);
    arr[start + i] = v; n++;
  });
  return n;
}
let lastWarn = '';
const SHARE_MSG = 'Partage en cours : ouvre tes coffres, ta maison, ta parcelle… pour calculer tes années';
let lastPlace = null; // dernier plan ouvert en jeu (maison ou structure) : départage deux systèmes de sécurité semblables
// message de blocage : affiché quelques secondes à la place de « Partage en cours » (la liste des lectures est cachée)
let warnTimer = null;
function warn(msg) {
  if (msg !== lastWarn) { lastWarn = msg; log(msg); }
  if (!stream) return;
  setStatus('⚠ ' + msg, true);
  clearTimeout(warnTimer);
  warnTimer = setTimeout(() => { if (stream) setStatus(SHARE_MSG, true); }, 6000);
}

// ---------- démarrage ----------
mountTree($('tree'), toggleResearch);
initPicker((kind, n, id) => {
  if (kind === 'other' || kind === 'upg' || kind === 'cargo') { if (id) st.items[id] = (st.items[id] || 0) + 1; }
  else if (kind === 'house' || kind === 'fence') st[kind] = id;
  else { if (kind === 'gtable') toggleTable(n, !!id); if (kind === 'car' && !id) clearCar(st, n); st.slots[kind][n] = id; for (let i = st.slots[kind].length - 1; i >= 0 && !st.slots[kind][i]; i--) st.slots[kind].length = i; }
  render();
});
bindUi();
render();
if (!navigator.mediaDevices?.getDisplayMedia) {
  $('share').disabled = true;
  setStatus('Ton navigateur ne permet pas le partage d\'écran. Utilise Chrome, Edge ou Firefox sur ordinateur.');
}
