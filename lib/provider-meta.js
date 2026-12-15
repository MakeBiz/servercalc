import { ruDate, price, plural, termShort } from './format';
import { dmy } from './answer-first';

/**
 * Свои title и description обзора провайдера (15.12.2026, цикл «показы без кликов»).
 *
 * У RackNerd и Hostman были показы на 6-8 месте по названию бренда и 0 кликов за 28 дней.
 * Общий шаблон не говорил того, что решает клик: цена в валюте счёта и чем платить из России
 * у RackNerd, русское написание имени и стартовая конфигурация у Hostman. Цены, число тарифов
 * и дата сверки считаются из каталога при сборке. Остальные провайдеры живут по общему шаблону
 */
const usd = (n) => `$${Number(n).toLocaleString('ru-RU', { maximumFractionDigits: 2 })}`;

export function providerMeta(slug, plans, priced) {
  const c = [...plans].sort((a, b) => a.priceRub - b.priceRub)[0];
  if (!c || c.currency !== 'USD') return null;
  const tariffs = `${plans.length} ${plural(plans.length, 'тариф', 'тарифа', 'тарифов')}`;

  if (slug === 'racknerd' && c.term === 12 && c.termPrice) {
    return {
      title: `RackNerd: VPS от ${price(c.priceRub)}/мес (${usd(c.termPrice)} в год), оплата из России`,
      description: `VPS RackNerd от ${price(c.priceRub)} в месяц ${termShort(c)}, цены сверены ${ruDate(priced)}. Карты РФ обычно отклоняют, из России платят криптовалютой. Тарифы и аналоги`,
    };
  }
  if (slug === 'hostman') {
    return {
      title: `Hostman (Хостман): ${tariffs} VPS от ${price(c.priceRub)}/мес, цены на ${dmy(priced)}`,
      description: `VPS Hostman от ${price(c.priceRub)} (${usd(c.price)}) в месяц: ${c.cpu} ядра, ${c.ram} ГБ памяти, ${c.disk} ГБ ${c.diskType}. Цены сверены ${dmy(priced)}. Локации, оплата, ограничения и с кем сравнить`,
    };
  }
  return null;
}
