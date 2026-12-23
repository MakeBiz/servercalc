import raw from '@/data/promos.json';
import site from '@/data/site.json';

/**
 * Жив ли промокод на дату сборки (23.12.2026): сверен не дольше staleAfterDays назад и срок не вышел.
 * Отдельно от lib/promos.js, чтобы lib/data.js мог спросить без кругового импорта.
 * Рекламный блок и бейдж «Лучший промокод» держатся, только пока код жив
 */
export function codeIsLive(provider, code) {
  const today = new Date().toISOString().slice(0, 10);
  return (raw.promos || []).some(
    (p) =>
      p.provider === provider &&
      p.code === code &&
      (p.permanent || (p.verifiedAt && (new Date(today) - new Date(p.verifiedAt)) / 86400000 <= site.staleAfterDays)) &&
      (!p.validUntil || p.validUntil >= today)
  );
}

/** Данные рекламного блока: без живого кода уходят промокод, бейдж и его критерий */
export function withLivePromo(f) {
  if (!f || (f.promo && codeIsLive(f.provider, f.promo.code))) return f;
  return { ...f, promo: null, label: null, labelWhy: null };
}
