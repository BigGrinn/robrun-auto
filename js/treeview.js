// Arbre de Lenny dessiné comme dans le jeu : polaroïds des branches, cases avec icônes, liaisons.
// Les coordonnées sont celles de l'arbre du jeu (unités de data.js), affichées 1:1 puis zoomées.
import { NODES, BRANCHES } from './data.js?v=20261224232624';

const ROMAN = ['', 'I', 'II', 'III'];
const SIDE = 50.6, HALF = SIDE / 2;
const SPINE = 676, UP_BUS = 586, DOWN_BUS = 806;
const VIEW = { x0: 70, y0: 70, x1: 2560, y1: 1390 };
// cadres des polaroïds (unités), relevés sur les captures
const CARDS = {
  docs: [197, 609, 277, 721], trans: [390, 672, 470, 784], build: [616, 609, 696, 721],
  lenny: [820, 596, 965, 801], furn: [1128, 608, 1208, 720], weap: [1414, 676, 1495, 785],
  prod: [1768, 610, 1848, 722], equip: [2055, 671, 2135, 783], gadg: [2345, 612, 2425, 723],
};
const ICON = 46, COLS = 16;
const money = (n) => n.toLocaleString('fr-FR') + ' $';
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

let root, inner, svg, tip, nodeEls = [], edgeEls = [];
let view = { s: 1, x: 0, y: 0 }, last = null;

function edges() {
  const out = [];
  const byParent = new Map();
  for (const n of NODES) {
    if (n.p >= 0) { if (!byParent.has(n.p)) byParent.set(n.p, []); byParent.get(n.p).push(n); }
  }
  for (const [pi, kids] of byParent) {
    const p = NODES[pi];
    for (const c of kids) {
      const up = c.y < p.y, bus = up ? p.y - 48 : p.y + 48;
      const y0 = up ? p.y - HALF : p.y + HALF, y1 = up ? c.y + HALF : c.y - HALF;
      out.push({ c: c.i, d: `M${p.x} ${y0}V${bus}H${c.x}V${y1}` });
    }
  }
  // racines → bus → polaroïd de la branche
  BRANCHES.forEach((br, b) => {
    const roots = NODES.filter((n) => n.b === b && n.p < 0), card = CARDS[br.k];
    if (!roots.length || !card) return;
    const up = roots[0].y < SPINE, cx = (card[0] + card[2]) / 2;
    const bus = up ? UP_BUS : DOWN_BUS;
    const xs = [cx, ...roots.map((n) => n.x)];
    out.push({ c: -1, d: `M${Math.min(...xs)} ${bus}H${Math.max(...xs)}M${cx} ${bus}V${up ? card[1] : card[3]}` });
    for (const n of roots) out.push({ c: n.i, d: `M${n.x} ${bus}V${up ? n.y + HALF : n.y - HALF}` });
  });
  return out;
}

export function mountTree(el, onToggle) {
  root = el;
  root.classList.add('tv');
  root.innerHTML = `<div class="tv-in"></div>
    <div class="tv-tools"><button type="button" data-z="in" title="Zoomer">+</button><button type="button" data-z="out" title="Dézoomer">−</button><button type="button" data-z="fit" title="Tout voir">⤢</button></div>
    <div class="tv-tip" hidden></div>`;
  inner = root.querySelector('.tv-in');
  tip = root.querySelector('.tv-tip');
  inner.style.width = VIEW.x1 + 'px'; inner.style.height = VIEW.y1 + 'px';

  const NS = 'http://www.w3.org/2000/svg';
  svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('width', VIEW.x1); svg.setAttribute('height', VIEW.y1);
  svg.classList.add('tv-lines');
  const spine = document.createElementNS(NS, 'path');
  spine.setAttribute('d', `M0 ${SPINE}H${VIEW.x1}`); spine.setAttribute('class', 'spine');
  svg.appendChild(spine);
  edgeEls = edges().map((e) => {
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', e.d); p.dataset.c = e.c; svg.appendChild(p); return p;
  });
  inner.appendChild(svg);

  // polaroïds
  for (const [k, [x0, y0, x1, y1]] of Object.entries(CARDS)) {
    const br = BRANCHES.find((b) => b.k === k);
    const img = document.createElement('img');
    img.className = 'tv-card' + (k === 'lenny' ? ' lenny' : '');
    img.src = `assets/cards/${k}.webp?v=20261224232624`; img.alt = br ? br.fr : 'Lenny';
    img.draggable = false;
    Object.assign(img.style, { left: x0 + 'px', top: y0 + 'px', width: (x1 - x0) + 'px', height: (y1 - y0) + 'px' });
    inner.appendChild(img);
  }

  // cases
  nodeEls = NODES.map((n) => {
    const d = document.createElement('button');
    d.type = 'button'; d.className = 'tn'; d.dataset.i = n.i;
    Object.assign(d.style, { left: (n.x - HALF) + 'px', top: (n.y - HALF) + 'px' });
    const col = n.i % COLS, row = Math.floor(n.i / COLS);
    d.innerHTML = `<i class="ic" style="background-position:${-col * ICON}px ${-row * ICON}px"></i>${n.t ? `<b class="rn">${ROMAN[n.t]}</b>` : ''}<span class="q">?</span>`;
    d.setAttribute('aria-label', n.fr);
    inner.appendChild(d);
    return d;
  });

  bindView(onToggle);
  fit();
  new ResizeObserver(() => { if (view.auto) fit(); }).observe(root);
}

export function updateTree(st) {
  last = st;
  const has = (i) => st.research.has(i);
  const auth = st.authority;
  for (const n of NODES) {
    const el = nodeEls[n.i];
    const learned = has(n.i);
    const hidden = !learned && n.j && auth != null && auth < n.j;
    const avail = !learned && !hidden && (n.p < 0 || has(n.p)) && (n.r || []).every(has);
    el.className = 'tn ' + (learned ? 'learned' : hidden ? 'hidden' : avail ? 'avail' : 'locked');
  }
  // liaisons allumées dessinées par-dessus les autres
  for (const p of edgeEls) {
    const on = +p.dataset.c >= 0 && has(+p.dataset.c);
    p.classList.toggle('on', on);
    if (on) svg.appendChild(p);
  }
}

function state(i) {
  const el = nodeEls[i];
  return el.classList.contains('learned') ? 'Apprise' : el.classList.contains('avail') ? 'Disponible' : el.classList.contains('hidden') ? 'Cachée' : 'Verrouillée';
}

function showTip(el, ev) {
  const n = NODES[+el.dataset.i];
  const need = [];
  if (n.t) need.push(`Logement de niveau ${ROMAN[n.t]}`);
  if (n.j) need.push(`${n.j} ans de peine`);
  for (const j of n.r || []) need.push(esc(NODES[j].fr));
  tip.innerHTML = `<strong>${esc(n.fr)}</strong>
    <span class="tp-br">${esc(BRANCHES[n.b].fr)} · ${state(n.i)}</span>
    <span>Recherche : <b>${n.c ? money(n.c) : 'prix inconnu'}</b></span>
    ${need.length ? `<span class="tp-need">Demande : ${need.join(', ')}</span>` : ''}
    <span class="tp-hint">Clic : ${last && last.research.has(n.i) ? 'décocher (et celles d\'après)' : 'cocher (et celles d\'avant)'}</span>`;
  tip.hidden = false;
  moveTip(ev);
}
function moveTip(ev) {
  const r = root.getBoundingClientRect();
  let x = ev.clientX - r.left + 14, y = ev.clientY - r.top + 14;
  if (x + tip.offsetWidth > r.width - 6) x = ev.clientX - r.left - tip.offsetWidth - 14;
  if (y + tip.offsetHeight > r.height - 6) y = ev.clientY - r.top - tip.offsetHeight - 14;
  tip.style.left = x + 'px'; tip.style.top = y + 'px';
}

function apply() {
  inner.style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.s})`;
}
function clamp() {
  const w = root.clientWidth, h = root.clientHeight;
  const cw = (VIEW.x1 - VIEW.x0) * view.s, ch = (VIEW.y1 - VIEW.y0) * view.s;
  const minX = Math.min(w - cw, (w - cw) / 2) - VIEW.x0 * view.s, maxX = Math.max(0, (w - cw) / 2) - VIEW.x0 * view.s;
  const minY = Math.min(h - ch, (h - ch) / 2) - VIEW.y0 * view.s, maxY = Math.max(0, (h - ch) / 2) - VIEW.y0 * view.s;
  view.x = Math.min(maxX, Math.max(minX, view.x));
  view.y = Math.min(maxY, Math.max(minY, view.y));
}
function fit() {
  const w = root.clientWidth, h = root.clientHeight;
  if (!w || !h) return;
  view.s = Math.min(w / (VIEW.x1 - VIEW.x0), h / (VIEW.y1 - VIEW.y0));
  view.x = -VIEW.x0 * view.s; view.y = -VIEW.y0 * view.s;
  view.auto = true;
  clamp(); apply();
}
function zoomAt(f, cx, cy) {
  const s = Math.min(2.5, Math.max(fitScale() * 0.9, view.s * f));
  view.x = cx - (cx - view.x) * s / view.s; view.y = cy - (cy - view.y) * s / view.s; view.s = s;
  view.auto = false;
  clamp(); apply();
}
const fitScale = () => Math.min(root.clientWidth / (VIEW.x1 - VIEW.x0), root.clientHeight / (VIEW.y1 - VIEW.y0));

function bindView(onToggle) {
  let drag = null, active = false, hintTimer = null;
  // la molette ne zoome qu'après un clic dans l'arbre (sinon elle fait défiler la page) ; un clic ailleurs la rend à la page
  const hint = document.createElement('div');
  hint.className = 'tv-hint'; hint.hidden = true; hint.textContent = 'Clique sur l\'arbre pour zoomer avec la molette';
  root.appendChild(hint);
  document.addEventListener('pointerdown', (e) => { active = root.contains(e.target); root.classList.toggle('active', active); if (active) hint.hidden = true; });
  root.addEventListener('wheel', (e) => {
    if (!active) { hint.hidden = false; clearTimeout(hintTimer); hintTimer = setTimeout(() => { hint.hidden = true; }, 1500); return; }
    e.preventDefault();
    const r = root.getBoundingClientRect();
    zoomAt(Math.exp(-e.deltaY * 0.0015), e.clientX - r.left, e.clientY - r.top);
  }, { passive: false });
  root.addEventListener('pointerdown', (e) => {
    if (e.target.closest('.tv-tools')) return;
    drag = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false, id: e.pointerId };
  });
  root.addEventListener('pointermove', (e) => {
    const n = e.target.closest('.tn');
    if (n && !drag?.moved) showTip(n, e); else if (!n) tip.hidden = true;
    if (!drag) return;
    const dx = e.clientX - drag.x, dy = e.clientY - drag.y;
    if (!drag.moved && Math.hypot(dx, dy) > 5) { drag.moved = true; root.setPointerCapture(drag.id); root.classList.add('grabbing'); tip.hidden = true; }
    if (drag.moved) { view.x = drag.vx + dx; view.y = drag.vy + dy; view.auto = false; clamp(); apply(); }
  });
  const end = (e) => {
    if (!drag) return;
    const moved = drag.moved; drag = null; root.classList.remove('grabbing');
    if (moved) return;
    const n = e.target.closest('.tn');
    if (n && e.type === 'pointerup') { onToggle(+n.dataset.i); showTip(n, e); }
  };
  root.addEventListener('pointerup', end);
  root.addEventListener('pointercancel', end);
  root.addEventListener('pointerleave', () => { tip.hidden = true; });
  root.querySelector('.tv-tools').addEventListener('click', (e) => {
    const z = e.target.closest('[data-z]')?.dataset.z;
    if (z === 'fit') fit();
    else if (z) zoomAt(z === 'in' ? 1.3 : 1 / 1.3, root.clientWidth / 2, root.clientHeight / 2);
  });
  // clavier : Entrée / espace sur une case
  root.addEventListener('keydown', (e) => {
    const n = e.target.closest('.tn');
    if (n && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); onToggle(+n.dataset.i); }
  });
  root.addEventListener('focusin', (e) => {
    const n = e.target.closest('.tn'); if (!n) return;
    const r = n.getBoundingClientRect(); showTip(n, { clientX: r.right, clientY: r.bottom });
  });
}
