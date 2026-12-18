import { NODES, BASE, BRANCHES } from './data.js';
import { compute, BASE_BY_ID, HOUSES, FENCES } from './calc.js';
import { analyze } from './detect.js';
import { initOcr } from './ocr.js';

const $ = (id) => document.getElementById(id);
const KEY = 'rrauto:v1';
const ROMAN = ['0', 'I', 'II', 'III'];
const money = (n) => (Math.round(n || 0)).toLocaleString('fr-FR').replace(/\u202f|\u00a0/g, ' ') + ' $';
const parseInput = (s) => { const n = parseInt(String(s).replace(/[^\d]/g, ''), 10); return Number.isFinite(n) ? n : 0; };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// ---------- état ----------
function blank() {
  return { containers: [], houseCash: null, bank: 0, launderStock: 0, extraMoney: 0, extraGoods: 0, house: null, fence: null,
    items: {}, extraAssets: 0, authority: null, lenny: false, research: new Set() };
}
let st = load();
function load() {
  try {
    const o = JSON.parse(localStorage.getItem(KEY));
    if (o) return { ...blank(), ...o, research: new Set(o.research || []) };
  } catch { /* état vide */ }
  return blank();
}
function save() { localStorage.setItem(KEY, JSON.stringify({ ...st, research: [...st.research] })); }

// ---------- rendu ----------
function render() {
  const r = compute(st);
  $('years').textContent = r.years;
  $('counted').textContent = money(r.counted);
  $('toNext').textContent = r.years >= 40 ? 'plafond atteint' : money(r.toNext);
  $('toCap').textContent = money(r.toCap);
  $('total').textContent = r.total == null ? 'ouvre l\'écran Autorité' : r.total + ' ans';
  $('sumMoney').textContent = money(r.money + r.goods);
  $('sumAssets').textContent = money(r.assets);
  $('sumAssetsCounted').textContent = money(r.assetsCounted);
  $('sumResearch').textContent = money(r.research);

  for (const id of ['bank', 'launderStock', 'extraMoney', 'extraGoods', 'extraAssets']) {
    if (document.activeElement !== $(id)) $(id).value = st[id] ? money(st[id]).replace(' $', '') : '';
  }
  if (document.activeElement !== $('authority')) $('authority').value = st.authority ?? '';
  if (document.activeElement !== $('houseCash')) $('houseCash').value = st.houseCash == null ? '' : money(st.houseCash).replace(' $', '');
  $('containersNote').hidden = st.houseCash == null || !st.containers.length;
  $('containers').classList.toggle('dim', st.houseCash != null);
  $('lenny').checked = st.lenny;
  $('house').value = st.house || '';
  $('fence').value = st.fence || '';

  $('containers').tBodies[0].innerHTML = st.containers.length
    ? st.containers.map((c, i) => `<tr><td>${esc(c.title)}</td><td class="num">${money(c.amount)}</td><td><button class="x" data-del="${i}" title="Retirer">✕</button></td></tr>`).join('')
    : '<tr><td class="muted small" colspan="3">Ouvre un coffre en jeu : son contenu s\'ajoute ici.</td></tr>';

  $('items').innerHTML = Object.entries(st.items).map(([id, q]) => {
    const b = BASE_BY_ID.get(id);
    return b ? `<div class="item"><span>${esc(b.fr)} <small class="muted">${ROMAN[b.t]} · ${money(b.p)}</small></span>
      <span class="qty"><button data-q="${id}" data-d="-1">−</button><b>${q}</b><button data-q="${id}" data-d="1">+</button></span></div>` : '';
  }).join('');

  for (const el of document.querySelectorAll('.node')) el.classList.toggle('on', st.research.has(+el.dataset.i));
  save();
}

function fillSelects() {
  const opt = (b) => `<option value="${b.id}">${esc(b.fr)} (${money(b.p)})</option>`;
  $('house').innerHTML = '<option value="">Aucune</option>' + HOUSES.map(opt).join('');
  $('fence').innerHTML = '<option value="">Aucune</option>' + FENCES.map(opt).join('');
  const groups = { furn: 'Meubles', car: 'Véhicules et améliorations', upg: 'Améliorations', def: 'Sécurité', home: 'Bâtiments et terrains' };
  $('addItem').innerHTML = Object.entries(groups).map(([g, label]) =>
    `<optgroup label="${label}">${BASE.filter((b) => b.g === g && b.s !== 'house' && b.s !== 'fence' && b.p).map(opt).join('')}</optgroup>`).join('');
}

function buildTree() {
  const depth = (i) => { let d = 0; while (NODES[i].p >= 0) { i = NODES[i].p; d++; } return d; };
  $('tree').innerHTML = BRANCHES.map((br, b) => {
    const list = NODES.filter((n) => n.b === b).sort((a, c) => depth(a.i) - depth(c.i) || a.x - c.x);
    return `<div class="branch"><h3>${esc(br.fr)}</h3><div class="nodes">${list.map((n) =>
      `<button class="node" data-i="${n.i}" title="${esc(n.fr)}${n.j ? ' · demande ' + n.j + ' ans de peine' : ''}">
        <span class="tier">${ROMAN[n.t]}</span><span class="nm">${esc(n.fr)}</span><span class="pr">${n.c ? money(n.c) : 'prix ?'}</span></button>`).join('')}</div></div>`;
  }).join('');
}
const ancestors = (i, out = new Set()) => { const n = NODES[i]; for (const j of [n.p, ...(n.r || [])]) if (j >= 0 && !out.has(j)) { out.add(j); ancestors(j, out); } return out; };
const descendants = (i) => { const out = new Set([i]); let grew = true; while (grew) { grew = false; for (const n of NODES) if (!out.has(n.i) && (out.has(n.p) || (n.r || []).some((j) => out.has(j)))) { out.add(n.i); grew = true; } } return out; };

// ---------- événements de la page ----------
function bindUi() {
  for (const id of ['bank', 'launderStock', 'extraMoney', 'extraGoods', 'extraAssets']) {
    $(id).addEventListener('input', () => { st[id] = parseInput($(id).value); render(); });
    $(id).addEventListener('blur', render);
  }
  $('houseCash').addEventListener('input', () => { const v = $('houseCash').value.trim(); st.houseCash = v === '' ? null : parseInput(v); render(); });
  $('authority').addEventListener('input', () => { const v = $('authority').value.trim(); st.authority = v === '' ? null : parseInput(v); render(); });
  $('lenny').addEventListener('change', () => { st.lenny = $('lenny').checked; render(); });
  $('house').addEventListener('change', () => { st.house = $('house').value || null; render(); });
  $('fence').addEventListener('change', () => { st.fence = $('fence').value || null; render(); });
  $('addBtn').addEventListener('click', () => { const id = $('addItem').value; st.items[id] = (st.items[id] || 0) + 1; render(); });
  document.addEventListener('click', (e) => {
    const del = e.target.closest('[data-del]');
    if (del) { st.containers.splice(+del.dataset.del, 1); render(); return; }
    const q = e.target.closest('[data-q]');
    if (q) { const id = q.dataset.q; st.items[id] = (st.items[id] || 0) + +q.dataset.d; if (st.items[id] <= 0) delete st.items[id]; render(); return; }
    const node = e.target.closest('.node');
    if (node) {
      const i = +node.dataset.i;
      if (st.research.has(i)) for (const j of descendants(i)) st.research.delete(j);
      else { st.research.add(i); for (const j of ancestors(i)) st.research.add(j); }
      render();
    }
  });
  $('reset').addEventListener('click', () => { if (confirm('Tout effacer ?')) { st = blank(); render(); } });
  $('share').addEventListener('click', toggleShare);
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
    stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 5 }, audio: false });
  } catch {
    setStatus('Partage annulé.'); return;
  }
  const v = $('video');
  v.srcObject = stream; await v.play();
  stream.getVideoTracks()[0].addEventListener('ended', stopShare);
  $('share').textContent = 'Arrêter le partage';
  setStatus('Chargement de la lecture de texte…', true);
  await initOcr();
  setStatus('Partage en cours : ouvre tes coffres, ta maison, ta parcelle…', true);
  timer = setInterval(tick, 700);
}

function stopShare() {
  clearInterval(timer); timer = null;
  if (stream) stream.getTracks().forEach((t) => t.stop());
  stream = null;
  $('share').textContent = 'Partager ma fenêtre';
  setStatus('Pas de partage en cours.');
  $('screen').textContent = '—';
}

async function tick() {
  const v = $('video');
  if (busy || !v.videoWidth) return;
  busy = true;
  try {
    canvas.width = v.videoWidth; canvas.height = v.videoHeight;
    ctx.drawImage(v, 0, 0);
    const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const { screen, findings } = await analyze(canvas, img);
    $('screen').textContent = screen || '—';
    if (!findings.some((f) => f.type === 'container')) lastContainer = null;
    let changed = false;
    for (const f of findings) changed = apply(f) || changed;
    if (changed) render();
  } catch (e) {
    console.error(e);
  } finally { busy = false; }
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
      const learned = new Set(f.learned);
      let added = 0, removed = 0;
      for (const i of f.seen) {
        const v = learned.has(i);
        if (!confirmed('n' + i, v)) continue;
        if (v && !st.research.has(i)) { st.research.add(i); added++; }
        if (!v && st.research.has(i)) { st.research.delete(i); removed++; }
      }
      if (added || removed) log(`Arbre de Lenny : ${added ? '+' + added + ' recherche' + (added > 1 ? 's' : '') : ''}${added && removed ? ', ' : ''}${removed ? '−' + removed : ''}`);
      return added + removed > 0;
    }
    case 'item': {
      if (!confirmed('i', f.id) || st.items[f.id]) return false;
      st.items[f.id] = 1; log(name(f.id) + ' ajouté (ajuste la quantité si tu en as plusieurs)'); return true;
    }
  }
  return false;
}

// ---------- démarrage ----------
fillSelects();
buildTree();
bindUi();
render();
if (!navigator.mediaDevices?.getDisplayMedia) {
  $('share').disabled = true;
  setStatus('Ton navigateur ne permet pas le partage d\'écran. Utilise Chrome, Edge ou Firefox sur ordinateur.');
}
