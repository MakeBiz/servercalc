import raw from '@/data/promos.json';
import { SITE } from './site';
import { getProvider } from './data';
import { ruDate } from './format';

/**
 * Акции и промокоды. Живут по тем же правилам, что цены в каталоге:
 * показываем только то, что сверено недавно. Просроченная акция хуже,
 * чем её отсутствие: человек вводит промокод, код не работает,
 * и виноваты в его глазах мы, а не провайдер
 */

const TODAY = new Date().toISOString().slice(0, 10);

function freshEnough(verifiedAt) {
  if (!verifiedAt) return false;
  const age = (new Date(TODAY) - new Date(verifiedAt)) / 86400000;
  return age <= SITE.staleAfterDays;
}

export const PROMOS_ALL = (raw.promos || []).map((p) => ({
  ...p,
  provider: getProvider(p.provider) || null,
}));

export const PROMOS = PROMOS_ALL.filter(
  (p) =>
    p.provider &&
    (p.permanent || freshEnough(p.verifiedAt)) &&
    (!p.validUntil || p.validUntil >= TODAY)
);

export const PROMOS_HIDDEN = PROMOS_ALL.length - PROMOS.length;
export const HAS_PROMOS = PROMOS.length > 0;

/**
 * Свои страницы акций /akcii/<провайдер> (с 14.12.2026, Антон одобрил 13.12 для Timeweb).
 * Включаются явным списком: страница и блок промокода на страницах провайдера
 * появляются только у провайдеров отсюда. Другого провайдера добавлять сюда
 * только по отдельному слову Антона
 */
export const PROMO_PAGE_PROVIDERS = ['timeweb'];

/** Свежая акция провайдера с промокодом, если для него включены страница и блок */
export function promoFor(slug) {
  if (!PROMO_PAGE_PROVIDERS.includes(slug)) return null;
  return PROMOS.find((p) => p.provider.slug === slug && p.code) || null;
}

/** Запись акции из data/promos.json без проверки свежести: для текста «акция на пересверке» */
export function promoRawFor(slug) {
  if (!PROMO_PAGE_PROVIDERS.includes(slug)) return null;
  return PROMOS_ALL.find((p) => p.provider && p.provider.slug === slug && p.code) || null;
}

/** Срок действия словами: «действует с 25 декабря 2026 по 10 января 2027» */
export function promoPeriod(p, none = 'срок окончания не объявлен') {
  if (p.validFrom && p.validUntil) return `действует с ${ruDate(p.validFrom)} по ${ruDate(p.validUntil)}`;
  if (p.permanent) return 'действует постоянно';
  if (p.validUntil) return `действует до ${ruDate(p.validUntil)}`;
  return none;
}

/** Бонус в рублях с учётом потолка bonusCap */
export const bonusOf = (p, sum) => (p.bonusCap ? Math.min(sum, p.bonusCap) : sum);
