/**
 * Отбор тарифов по местам (26.12.2026). Место это условие и причина. На место встаёт
 * самый дешёвый подходящий тариф; другой провайдер ради разнообразия берётся, только если
 * он дороже лучшего не больше чем на 15%, а место с пометкой best или со своей сортировкой
 * отдаётся только лучшему. Когда лучший тариф уже стоит в отборе,
 * места объединяются в одну карточку, а не советуют тариф хуже
 */
import { getProvider } from './data';
import { PAYMENTS } from './payments';

const ok = (p, r) => {
  const f = getProvider(p.providerSlug)?.features || {};
  const pay = PAYMENTS[p.providerSlug] || {};
  if (r.cpu && p.cpu < r.cpu) return false;
  if (r.ram && p.ram < r.ram) return false;
  if (r.maxRam && p.ram > r.maxRam) return false;
  if (r.maxPrice && p.priceRub > r.maxPrice) return false;
  if (r.disk && p.disk < r.disk) return false;
  if (r.geo && p.geo !== r.geo && !(p.alsoIn || []).includes(r.geo)) return false;
  if (r.nvme && p.diskType !== 'NVMe') return false;
  if (r.feature && !f[r.feature]) return false;
  if (r.monthly && p.term > 1) return false;
  if (r.rub && p.currency && p.currency !== 'RUB') return false;
  if (r.pay && !r.pay.some((k) => pay[k])) return false;
  if (r.place && !(r.place.test(p.location || '') || Object.values(p.cityByRu || {}).some((t) => r.place.test(t)))) return false;
  if (r.provider && !r.provider.includes(p.providerSlug)) return false;
  return true;
};
const SORT = {
  price: (p) => p.priceRub,
  ram: (p) => p.priceRub / p.ram,
  disk: (p) => p.priceRub / p.disk,
  cpu: (p) => p.priceRub / p.cpu,
};

export function pickPlans(pool, slots) {
  const out = [];
  for (const s of slots) {
    const val = SORT[s.rule?.sort || 'price'];
    const cands = pool.filter((p) => ok(p, s.rule || {})).sort((a, b) => val(a) - val(b) || a.priceRub - b.priceRub);
    if (!cands.length) continue;
    const limit = val(cands[0]) * (s.rule?.sort || s.best ? 1 : 1.15);
    const usedProv = new Set(out.map((x) => x.plan.providerSlug));
    const near = cands.filter((p) => val(p) <= limit);
    const strict = s.rule?.sort || s.best;
    const plan = (!strict && (near.find((p) => !usedProv.has(p.providerSlug)) || near.find((p) => !out.some((x) => x.plan.id === p.id)))) || cands[0];
    const row = out.find((x) => x.plan.id === plan.id);
    if (row) row.slots.push(s);
    else out.push({ plan, slots: [s] });
  }
  return out;
}
