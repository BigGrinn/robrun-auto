// Calcul de la peine après la descente des fédéraux.
// 500 000 $ comptés = 1 an (le reste en dessous ne compte pas).
// Argent, recherches, buissons et cargaisons : 100 %. Biens achetés : 40 % du prix d'achat.
// Plafond : 40 ans par État (+10 ans si la dette de Lenny est payée), 1 200 ans par personnage.
import { NODES, BASE } from './data.js?v=20261218234557';
import { slotItems } from './houseview.js?v=20261218234557';

export const YEAR_COST = 500000, STATE_CAP = 40, LENNY_YEARS = 10, LIFETIME_CAP = 1200, ASSET_RATE = 0.4;
export const BASE_BY_ID = new Map(BASE.map((b) => [b.id, b]));

export const HOUSES = BASE.filter((b) => b.s === 'house' && !b.leak); // Caravane, Petite maison (le manoir n'est qu'une fuite, pas encore en jeu)
export const FENCES = BASE.filter((b) => b.s === 'fence');           // t0..t3
export const houseByTier = (t) => HOUSES.find((h) => h.t === t) || null;
export const fenceByTier = (t) => FENCES.find((f) => f.t === t) || null;

export function compute(st) {
  // L'écran Livraisons donne l'argent liquide de toute la maison : il remplace la somme des coffres.
  const containers = st.containers.reduce((a, c) => a + (c.amount || 0), 0);
  const money = (st.houseCash != null ? st.houseCash : containers)
    + (st.bank || 0) + (st.launderStock || 0) + (st.extraMoney || 0);
  const research = [...st.research].reduce((a, i) => a + (NODES[i]?.c || 0), 0);

  let assets = 0; // prix d'achat
  const add = (id, q = 1) => { const b = BASE_BY_ID.get(id); if (b && b.p) assets += b.p * q; };
  if (st.house) add(st.house);
  if (st.fence) add(st.fence);
  for (const [id, q] of Object.entries(st.items)) add(id, q);
  let bushes = 0; // buissons posés : comptés à 100 %
  if (st.slots) for (const id of slotItems(st)) { const b = BASE_BY_ID.get(id); if (b?.s === 'bush') bushes += b.p || 0; else add(id); }
  assets += st.extraAssets || 0;
  const goods = (st.extraGoods || 0) + bushes; // buissons, cargaisons (100 %)

  const counted = money + research + goods + Math.floor(assets * ASSET_RATE);
  const raw = Math.floor(counted / YEAR_COST);
  const years = Math.min(STATE_CAP, raw) + (st.lenny ? LENNY_YEARS : 0);
  const capCounted = STATE_CAP * YEAR_COST;
  return {
    money, research, goods, assets, assetsCounted: Math.floor(assets * ASSET_RATE), counted, years,
    toNext: raw >= STATE_CAP ? 0 : YEAR_COST - (counted % YEAR_COST),
    toCap: Math.max(0, capCounted - counted),
    total: st.authority != null ? Math.min(LIFETIME_CAP, st.authority + years) : null,
  };
}
