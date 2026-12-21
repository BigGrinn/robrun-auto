// Lecture de texte (Tesseract.js, exécuté dans le navigateur, fichiers locaux).
import { toPx } from './vision.js?v=20261221131906';

let worker = null, busy = Promise.resolve();

export async function initOcr() {
  if (worker) return worker;
  const base = new URL('../vendor/tesseract/', import.meta.url).href;
  worker = await window.Tesseract.createWorker('eng', 1, {
    workerPath: base + 'worker.min.js',
    corePath: base + 'core/',
    langPath: base + 'lang/',
    gzip: true,
  });
  await worker.setParameters({ tessedit_pageseg_mode: '7' }); // une seule ligne
  return worker;
}

// Découpe une zone de l'image, l'agrandit et la met en noir sur blanc.
export function prepare(source, W, H, zone, kind = 'text') {
  const { x, y, w, h } = toPx(W, H, zone);
  const scaleUp = Math.max(3, 110 / h); // texte d'environ 60-80 px de haut
  const pad = 16;
  const c = document.createElement('canvas');
  c.width = w * scaleUp + 2 * pad; c.height = h * scaleUp + 2 * pad;
  const ctx = c.getContext('2d', { willReadFrequently: true });
  ctx.fillStyle = kind === 'darkmoney' ? '#fff' : '#000'; ctx.fillRect(0, 0, c.width, c.height);
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, x, y, w, h, pad, pad, w * scaleUp, h * scaleUp);
  const im = ctx.getImageData(0, 0, c.width, c.height), d = im.data;
  for (let i = 0; i < d.length; i += 4) {
    // Titres : texte blanc (même sur fond clair). Montants : blanc ou jaune sur fond sombre.
    let o;
    if (kind === 'darkmoney') {
      // texte sombre sur fond vert clair
      const v = Math.max(d[i], d[i + 1], d[i + 2]);
      o = v <= 130 ? 0 : v >= 175 ? 255 : Math.round(255 * (v - 130) / 45);
    } else {
      // 'sub' : petits sous-titres gris clair (« Pour le capot », « Modules spéciaux »)
      const v = kind === 'money' ? Math.max(d[i], d[i + 1], d[i + 2]) : Math.min(d[i], d[i + 1], d[i + 2]);
      const lo = kind === 'money' ? 110 : kind === 'sub' ? 95 : 160, hi = kind === 'money' ? 150 : kind === 'sub' ? 135 : 195;
      o = v >= hi ? 0 : v <= lo ? 255 : Math.round(255 * (hi - v) / (hi - lo));
    }
    d[i] = d[i + 1] = d[i + 2] = o;
  }
  ctx.putImageData(im, 0, 0);
  return c;
}

// Lit une zone. kind : 'text' (titres) ou 'money' (chiffres).
export function read(source, W, H, zone, kind = 'text') {
  const job = busy.then(async () => {
    const w = await initOcr();
    let c = trim(prepare(source, W, H, zone, kind));
    if (!c) return { text: '', conf: 0 };
    // même image de texte (pixel pour pixel, après passage en noir et blanc) : même lecture, sans relancer Tesseract
    const key = kind + ':' + imageKey(c), hit = CACHE.get(key);
    if (hit) { CACHE.delete(key); CACHE.set(key, hit); return hit; }
    // Tesseract lit mal un caractère isolé (« 0 ») : on le répète 3 fois puis on garde le premier.
    const single = c.width < c.height * 0.8;
    if (single) c = triple(c);
    await w.setParameters({
      tessedit_pageseg_mode: '7',
      tessedit_char_whitelist: kind === 'sub' ? 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyzéèêàâôûîç-\' ' : kind !== 'text' ? '$0123456789.,#' : 'ABCDEFGHIJKLMNOPQRSTUVWXYZÉÈÊÀÂÔÛÎÇ-[]\' 0123456789',
    });
    const { data } = await w.recognize(c);
    let text = data.text.trim();
    if (single) text = /^(.)\1\1$/.test(text.replace(/\s/g, '')) ? text[0] : '';
    const res = { text, conf: data.confidence };
    CACHE.set(key, res);
    if (CACHE.size > 300) CACHE.delete(CACHE.keys().next().value);
    return res;
  });
  busy = job.catch(() => {});
  return job;
}

const CACHE = new Map();
// empreinte d'une image noir et blanc : taille + pixels (noir / blanc), hachage FNV-1a
function imageKey(c) {
  const d = c.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, c.width, c.height).data;
  let h = 2166136261, bits = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) {
    bits = (bits << 1) | (d[i] < 128 ? 1 : 0);
    if (++n === 8) { h = Math.imul(h ^ bits, 16777619); bits = 0; n = 0; }
  }
  h = Math.imul(h ^ bits, 16777619);
  return c.width + 'x' + c.height + ':' + (h >>> 0).toString(36);
}

// Recadre sur l'encre (pixels sombres) avec une marge blanche. null si vide.
export function trim(c) {
  const ctx = c.getContext('2d', { willReadFrequently: true });
  const d = ctx.getImageData(0, 0, c.width, c.height).data;
  let x0 = c.width, y0 = c.height, x1 = -1, y1 = -1;
  for (let y = 0; y < c.height; y++) for (let x = 0; x < c.width; x++) {
    if (d[(y * c.width + x) * 4] < 128) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  }
  if (x1 < 0 || (x1 - x0) * (y1 - y0) < 40) return null;
  const pad = Math.round((y1 - y0) * 0.6), o = document.createElement('canvas');
  o.width = x1 - x0 + 1 + 2 * pad; o.height = y1 - y0 + 1 + 2 * pad;
  const ox = o.getContext('2d');
  ox.fillStyle = '#fff'; ox.fillRect(0, 0, o.width, o.height);
  ox.drawImage(c, x0, y0, x1 - x0 + 1, y1 - y0 + 1, pad, pad, x1 - x0 + 1, y1 - y0 + 1);
  return o;
}

export function triple(c) {
  const o = document.createElement('canvas');
  o.width = c.width * 3; o.height = c.height;
  const x = o.getContext('2d');
  for (let i = 0; i < 3; i++) x.drawImage(c, i * c.width, 0);
  return o;
}

// « $2.440.000 » → 2440000 ; « 234 # » → 234
export function parseNumber(t) {
  const m = (t || '').replace(/[\s,]/g, '.').match(/\d[\d.]*/);
  if (!m) return null;
  const n = parseInt(m[0].replace(/\./g, ''), 10);
  return Number.isFinite(n) ? n : null;
}

// Comparaison souple d'un titre lu avec un nom connu (sans accents ni casse).
export function norm(s) {
  return (s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9\[\] ]/g, ' ').replace(/\s+/g, ' ').trim();
}
