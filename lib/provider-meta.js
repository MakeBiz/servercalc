import { ruDate, price, plural, termShort } from './format';
import { dmy } from './answer-first';
import { PROMOS } from './promos';

/**
 * Свои title и description обзора провайдера (15.12.2026, цикл «показы без кликов»).
 *
 * У RackNerd и Hostman были показы на 6-8 месте по названию бренда и 0 кликов за 28 дней.
 * Общий шаблон не говорил того, что решает клик: цена в валюте счёта и чем платить из России
 * у RackNerd, русское написание имени и стартовая конфигурация у Hostman. Цены, число тарифов
 * и дата сверки считаются из каталога при сборке. Остальные провайдеры живут по общему шаблону
 *
 * 18.12.2026, цикл 12.12 «место 11-30»: Aéza (175 показов, место 12,8, 0 кликов) и AdminVPS
 * («админ впс», место 10,8): title с ценой, абзац-ответ под H1 и вопросы FAQ по хвостам запросов.
 * Цена, курс, дата сверки и промокоды берутся из каталога и data/promos.json, поэтому не стареют
 */
const usd = (n) => `$${Number(n).toLocaleString('ru-RU', { maximumFractionDigits: 2 })}`;
const eur = (n) => `${Number(n).toLocaleString('ru-RU', { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
const monthly = (plans) => [...plans].filter((p) => p.billing !== 'hour').sort((a, b) => a.priceRub - b.priceRub);
const promo = (slug, code) => PROMOS.find((p) => p.provider && p.provider.slug === slug && p.code === code) || null;
const conf = (p) => `${p.cpu} ${plural(p.cpu, 'ядро', 'ядра', 'ядер')}, ${p.ram} ГБ памяти, ${p.disk} ГБ ${p.diskType}`;
const CITY_IN = { Москва: 'Москве', Варшава: 'Варшаве' };
const placeIn = (p) => (p.location ? `в ${CITY_IN[p.location] || p.location}` : p.geo === 'ru' ? 'в России' : '');
const short = (p) => p.name.replace(/\s*\(.*\)$/, '');

function aezaData(plans) {
  const s = monthly(plans).filter((p) => p.currency === 'EUR');
  const c = s[0];
  if (!c) return null;
  const same = s.filter((p) => p.id !== c.id && p.price === c.price);
  const sameText = same.map((p) => `${short(p)} ${placeIn(p)}`).join(' и ');
  return { c, same, sameText };
}

function adminvpsData(plans) {
  const s = monthly(plans);
  const c = s[0];
  const m30 = promo('adminvps', 'MakeBiz30');
  const y5 = promo('adminvps', 'MakeBizYear');
  if (!c || c.currency !== 'RUB' || !m30) return null;
  const eu = s.find((p) => p.geo === 'eu');
  return { c, eu, m30, y5, first: Math.round(c.priceRub * 0.7) };
}

// 25.12.2026, цикл 21.12 «показы без кликов» (Hostes: 464 показа, место 6,5, 7 кликов за 28 дней):
// цена в рублях и долларах, вход в России, оплата СБП. Всё считается из каталога при сборке
const IN_COUNTRY = { Германия: 'в Германии', Нидерланды: 'в Нидерландах', Польша: 'в Польше', Россия: 'в России' };
function hostesData(plans) {
  const s = monthly(plans).filter((p) => p.currency === 'USD');
  const c = s[0];
  if (!c) return null;
  const ru = s.find((p) => p.geo === 'ru');
  const port = (p) => (String(p.name).match(/(\d+)\s*Гбит/) || [])[1];
  return { c, ru, port, where: (p) => IN_COUNTRY[p.location] || (p.location ? `(${p.location})` : '') };
}

export function providerMeta(slug, plans, priced) {
  const c = [...plans].sort((a, b) => a.priceRub - b.priceRub)[0];
  if (!c) return null;
  const tariffs = `${plans.length} ${plural(plans.length, 'тариф', 'тарифа', 'тарифов')}`;

  if (slug === 'aeza') {
    const a = aezaData(plans);
    if (!a) return null;
    return {
      title: `Aéza (Аеза): VPS от ${price(a.c.priceRub)} (${eur(a.c.price)}) в месяц, цены на ${dmy(priced)}`,
      description: `VPS Aéza от ${eur(a.c.price)} в месяц: ${a.c.cpu} ${plural(a.c.cpu, 'ядро', 'ядра', 'ядер')}, ${a.c.ram} ГБ, ${a.c.disk} ГБ ${a.c.diskType}. Почасовая оплата, из России СБП, карта Мир или криптовалюта. Сверено ${dmy(priced)}`,
    };
  }
  if (slug === 'adminvps') {
    const a = adminvpsData(plans);
    if (!a) return null;
    return {
      title: `AdminVPS (Админ ВПС): VPS от ${price(a.c.priceRub)}/мес и промокод ${a.m30.code} на 30%`,
      description: `VPS AdminVPS от ${price(a.c.priceRub)} в месяц, тариф ${a.c.name}. Промокод ${a.m30.code} даёт 30% на первый месяц${a.y5 ? `, ${a.y5.code} 5% на первый год` : ''}. Цены сверены ${dmy(priced)}`,
    };
  }

  if (slug === 'hostes') {
    const a = hostesData(plans);
    if (!a) return null;
    return {
      title: `Hostes (hostes.io): VPS от ${price(a.c.priceRub)}, оплата СБП, цены на ${dmy(priced)}`,
      description: `VPS Hostes от ${usd(a.c.price)} (${price(a.c.priceRub)}) в месяц: ${short(a.c)} ${a.where(a.c)}, ${a.c.ram} ГБ, ${a.c.disk} ГБ ${a.c.diskType}.${a.ru ? ` В России от ${usd(a.ru.price)}.` : ''} Оплата СБП или криптовалютой. Сверено ${dmy(priced)}`,
    };
  }

  // 26.12.2026, пункт 316 (SpaceWeb: 67 показов, место 7,7, 0 кликов за 28 дней): цена, промокод и цена с ним.
  // Код живёт в data/promos.json: акция скрыта, и страница возвращается к общему шаблону
  if (slug === 'spaceweb') {
    const m = promo('spaceweb', 'edufahib');
    if (!m || c.currency !== 'RUB') return null;
    // 28.12.2026, пункт 472 (обход 28.12: title 75 знаков, 68 показов, место 8,3, 0 кликов):
    // без хвоста «| ServerCalc», чтобы цена и промокод уместились в 65 знаков
    return {
      absolute: true,
      title: `SpaceWeb (sweb.ru): VPS от ${price(c.priceRub)}/мес, промокод ${m.code} на 15%`,
      description: `VPS SpaceWeb от ${price(c.priceRub)} в месяц: ${conf(c)}. С промокодом ${m.code} скидка 15%, выходит около ${price(Math.round(c.priceRub * 0.85))}. Цены сверены ${dmy(priced)}, ${tariffs}`,
    };
  }

  if (c.currency !== 'USD') return null;
  if (slug === 'racknerd' && c.term === 12 && c.termPrice) {
    return {
      title: `RackNerd: VPS от ${price(c.priceRub)}/мес (${usd(c.termPrice)} в год), оплата из России`,
      description: `VPS RackNerd от ${price(c.priceRub)} в месяц ${termShort(c)}, цены сверены ${ruDate(priced)}. Карты РФ обычно отклоняют, из России платят криптовалютой. Тарифы и аналоги`,
    };
  }
  // 23.12.2026, цикл 12.12 «показы без кликов» (is*hosting: 152 показа, место 7,9, 3 клика):
  // цена в рублях и долларах, число стран и города из каталога, дата сверки
  if (slug === 'ishosting') {
    const where = String(c.location || '');
    const n = (where.match(/(\d+)\s+стран/) || [])[1];
    const cities = where.includes('в том числе') ? where.split('в том числе')[1].trim() : '';
    return {
      title: `is*hosting: VPS от ${price(c.priceRub)} (${usd(c.price)}) в месяц${n ? ` в ${n} странах` : ''}, цены на ${dmy(priced)}`,
      description: `VPS is*hosting от ${usd(c.price)} (${price(c.priceRub)}) в месяц: ${c.cpu} ${plural(c.cpu, 'ядро', 'ядра', 'ядер')}, ${c.ram} ГБ, ${c.disk} ГБ ${c.diskType}.${n ? ` ${n} стран${cities ? `: ${cities}` : ''}.` : ''} Сверено ${dmy(priced)}`,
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

/** Абзац-ответ под H1 вместо общего описания провайдера (18.12.2026, Aéza и AdminVPS) */
export function providerAnswer(slug, plans, priced) {
  if (slug === 'hostes') {
    const a = hostesData(plans);
    if (!a) return null;
    const pc = a.port(a.c);
    return `VPS в Hostes стоит от ${usd(a.c.price)} в месяц, это около ${price(a.c.priceRub)} по курсу каталога: тариф ${short(a.c)} (${conf(a.c)}) ${a.where(a.c)}${pc ? ` с каналом ${pc} Гбит/с` : ''}.${a.ru ? ` В России вход от ${usd(a.ru.price)}, около ${price(a.ru.priceRub)} (${short(a.ru)}).` : ''} Цены в долларах, из России платят через СБП или криптовалютой. В каталоге ${plans.length} ${plural(plans.length, 'тариф', 'тарифа', 'тарифов')}, цены сверены ${dmy(priced)}`;
  }
  if (slug === 'aeza') {
    const a = aezaData(plans);
    if (!a) return null;
    return `VPS в Aéza стоит от ${eur(a.c.price)} в месяц, это около ${price(a.c.priceRub)} по курсу каталога: тариф ${short(a.c)} (${conf(a.c)}) ${placeIn(a.c)}${a.same.length ? `, по той же цене ${a.sameText}` : ''}. Оплата почасовая или помесячная, из России платят через СБП, картой Мир или криптовалютой, рубли пересчитываются в евро по курсу провайдера. Цены сверены ${dmy(priced)}`;
  }
  if (slug === 'adminvps') {
    const a = adminvpsData(plans);
    if (!a) return null;
    return `VPS в AdminVPS стоит от ${price(a.c.priceRub)} в месяц: тариф ${a.c.name} (${conf(a.c)}) в России${a.eu ? `, в Европе вход от ${price(a.eu.priceRub)}` : ''}. Промокод ${a.m30.code} снимает 30% с первого месяца, ${a.c.name} выйдет около ${price(a.first)}${a.y5 ? `, а ${a.y5.code} даёт 5% на первый год при оплате за 12 месяцев` : ''}. В каталоге ${plans.length} ${plural(plans.length, 'тариф', 'тарифа', 'тарифов')}, цены сверены ${dmy(priced)}`;
  }
  return null;
}

/** Вопросы FAQ, посчитанные из каталога и промокодов (18.12.2026, Aéza и AdminVPS) */
export function providerFaq(slug, plans, priced) {
  if (slug === 'hostes') {
    const a = hostesData(plans);
    if (!a) return [];
    return [{
      q: 'Сколько стоит VPS Hostes в месяц?',
      a: `От ${usd(a.c.price)}, около ${price(a.c.priceRub)} по курсу каталога: ${short(a.c)} (${conf(a.c)}) ${a.where(a.c)}.${a.ru ? ` В России от ${usd(a.ru.price)} (${short(a.ru)}, около ${price(a.ru.priceRub)}).` : ''} Сумма в рублях меняется вместе с курсом доллара. Цены сверены ${dmy(priced)}.`,
    }];
  }
  if (slug === 'aeza') {
    const a = aezaData(plans);
    if (!a) return [];
    return [{
      q: 'Сколько стоит VPS Aéza в месяц?',
      a: `От ${eur(a.c.price)}, около ${price(a.c.priceRub)} по курсу каталога: ${short(a.c)} (${conf(a.c)}) ${placeIn(a.c)}${a.same.length ? `, столько же стоит ${a.sameText}` : ''}. При оплате от 3, 6 и 12 месяцев скидка применяется автоматически. Цены сверены ${dmy(priced)}.`,
    }];
  }
  if (slug === 'adminvps') {
    const a = adminvpsData(plans);
    if (!a) return [];
    return [
      {
        q: 'Есть ли промокод AdminVPS?',
        a: `Да. ${a.m30.code} даёт скидку 30% на первый месяц при оплате за 1 месяц и действует на VPS и виртуальный хостинг${a.y5 ? `, ${a.y5.code} даёт 5% на первый год при оплате за 12 месяцев` : ''}. Код вводится при оформлении заказа и активируется один раз, работа кодов проверена ${dmy(a.m30.verifiedAt)}.`,
      },
      {
        q: 'Сколько стоит AdminVPS в месяц?',
        a: `От ${price(a.c.priceRub)}: тариф ${a.c.name} (${conf(a.c)}) в России${a.eu ? `, в Европе от ${price(a.eu.priceRub)} (${a.eu.name})` : ''}. С промокодом ${a.m30.code} первый месяц ${a.c.name} обойдётся около ${price(a.first)}. Цены сверены ${dmy(priced)}.`,
      },
    ];
  }
  return [];
}
