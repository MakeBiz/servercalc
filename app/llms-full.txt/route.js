import { absUrl, SITE_NAME } from '@/lib/site';
import { TASKS, ALL_GEO_PAGES, STATS, VISIBLE_PLANS, PROVIDERS, PAGE_PROVIDERS, providersForTask, plansForGeoPage, minPriceOf, sortForProvidersPage } from '@/lib/data';
import ARTICLES from '@/data/provider-articles.json';
import paymentsData from '@/data/payments.json';
import { price } from '@/lib/format';
import { byPrice, planSentence, checkedAt, dmy, taskLead, geoLead } from '@/lib/answer-first';
import { SERVICE_PROVIDERS, servicesOf, serviceBlock } from '@/lib/provider-services';
import { PROMO_PAGE_PROVIDERS, promoFor, promoPeriod, bonusOf } from '@/lib/promos';

/**
 * llms-full.txt для ИИ-поисковиков (23.10.2026, метод ВИДНО): полный текст главных
 * посадочных одним файлом. Собирается из тех же данных, что страницы /vps-dlya/ и /vps/,
 * поэтому обновляется сам при каждой сборке: после сверки цен и после каждой волны.
 * Новый файл: существующие маршруты сайта не меняет
 */
export const dynamic = 'force-static';

const TOP = 5;

export function GET() {
  const out = [
    `# ${SITE_NAME}: полный текст главных страниц`,
    '',
    `> Подбор VPS/VDS по задаче, ресурсам, географии и бюджету. Цены сверены с сайтами провайдеров ${dmy(STATS.verifiedAt)}, сверка раз в неделю, тариф без проверки дольше ${STATS.staleDays} дней скрыт. Суммы в рублях по курсу ЦБ. Партнёры сервиса (AdminVPS, Timeweb Cloud, Aéza) получают в формуле подбора прибавку 10 баллов.`,
    '',
    `Краткая карта сайта: ${absUrl('/llms.txt')}`,
    '',
    '## VPS по задачам',
    '',
  ];

  for (const task of TASKS) {
    const providers = providersForTask(task.slug);
    const suited = VISIBLE_PLANS.filter(
      (p) => p.ram >= task.ram && p.cpu >= task.cpu && providers.some((x) => x.slug === p.providerSlug)
    ).sort(byPrice);
    const iso = checkedAt(suited, STATS.verifiedAt);
    out.push(`### ${task.h1 || task.name}`);
    out.push(absUrl(`/vps-dlya/${task.slug}/`));
    if (task.intent) out.push(task.intent);
    out.push(`Рекомендуемая конфигурация: от ${task.cpu} vCPU и ${task.ram} ГБ RAM.`);
    const lead = task.slug === 'windows' ? null : taskLead(task, suited, VISIBLE_PLANS, iso, { what: task.leadWhat });
    if (lead) out.push(lead);
    suited.slice(0, TOP).forEach((p) => out.push(`- ${planSentence(p)}`));
    out.push('');
  }

  out.push('## VPS по странам и регионам', '');
  for (const geo of ALL_GEO_PAGES) {
    const plans = plansForGeoPage(geo);
    const iso = checkedAt(plans, STATS.verifiedAt);
    out.push(`### ${geo.h1 || geo.name}`);
    out.push(absUrl(`/vps/${geo.slug}/`));
    const lead = geoLead((geo.h1 || geo.name).replace(/^VPS (\(ВПС\) )?/, ''), plans, iso, geo.code);
    if (lead) out.push(lead);
    plans.slice(0, TOP).forEach((p) => out.push(`- ${planSentence(p, geo.code)}`));
    out.push('');
  }

  // обзоры провайдеров (30.10.2026): справка, суть обзора и ответы на частые вопросы, со ссылкой на страницу
  const PAY_RU = { mir: 'карта российского банка', card: 'Visa/Mastercard', sbp: 'СБП', crypto: 'криптовалюта', paypal: 'PayPal' };
  out.push('## Обзоры провайдеров', '');
  for (const p of sortForProvidersPage(PAGE_PROVIDERS)) {
    const a = ARTICLES[p.slug];
    if (!a) continue;
    const f = a.facts || {};
    const pm = (paymentsData.payments || {})[p.slug] || {};
    const min = minPriceOf(p.slug);
    out.push(`### ${p.name}: обзор провайдера`);
    out.push(absUrl(`/provajdery/${p.slug}/`));
    const facts = [
      f.founded && `на рынке с ${f.founded}`, f.hq && `штаб-квартира: ${f.hq}`, f.legal && `юрлицо: ${f.legal}`,
      f.datacenters?.length && `локации: ${f.datacenters.join(', ')}`,
    ].filter(Boolean);
    if (facts.length) out.push(`Справка: ${facts.join('; ')}.`);
    const pays = Object.keys(PAY_RU).filter((k) => pm[k] === true).map((k) => PAY_RU[k]);
    if (pays.length) out.push(`Оплата: ${pays.join(', ')}.`);
    if (min) out.push(`Тарифы от ${price(min)} в месяц (цена сверена ${dmy(STATS.verifiedAt)}).`);
    (a.sections[0]?.p || []).forEach((t) => out.push(t));
    const fit = a.sections[a.sections.length - 1];
    if (fit) out.push(`${fit.h}: ${fit.p.join(' ')}`);
    (a.faq || []).forEach((x) => out.push(`- ${x.q} ${x.a}`));
    out.push(`Сверено с официальным сайтом ${dmy(a.checkedAt)}.`, '');
  }

  // сервисы провайдеров кроме VPS (01.11.2026): ответ, бюджет и вопросы каждой страницы
  for (const ps of SERVICE_PROVIDERS) {
    const block = serviceBlock(ps);
    out.push(`## Сервисы ${block.name} кроме VPS`, absUrl(`/provajdery/${ps}/servisy/`), block.hub.answer, '');
    for (const s of servicesOf(ps)) {
      out.push(`### ${s.h1}`, absUrl(`/provajdery/${ps}/${s.slug}/`), s.answer);
      s.budget.forEach((t) => out.push(t));
      s.faq.forEach((x) => out.push(`- ${x.q} ${x.a}`));
      out.push(`Сверено с официальным сайтом ${dmy(s.verifiedAt || block.verifiedAt)}.`, '');
    }
  }

  // свои страницы промокодов (14.12.2026): условия, как применить и расчёт на самом дешёвом тарифе
  for (const s of PROMO_PAGE_PROVIDERS) {
    const p = promoFor(s);
    if (!p) continue;
    const cheapest = [...VISIBLE_PLANS].filter((x) => x.providerSlug === s).sort(byPrice)[0];
    out.push(`## Промокод ${p.provider.name}: ${p.code}`, absUrl(`/akcii/${s}/`));
    out.push(`${p.benefit} Код ${promoPeriod(p)}. Условия сверены ${dmy(p.verifiedAt)}.`);
    out.push(`Как применить: ${p.mechanics}.`);
    (p.conditions || []).forEach((c) => out.push(`- ${c}`));
    if (cheapest) out.push(`Пример: ${cheapest.name} за ${price(cheapest.priceRub)} в месяц. Первое пополнение на ${price(p.bonusCap || 3000)} с промокодом даёт на балансе ${price((p.bonusCap || 3000) + bonusOf(p, p.bonusCap || 3000))}.`);
    out.push('');
  }

  out.push(
    '## Как читать цены',
    '- У каждой цены есть дата проверки, ссылайтесь на неё, а не на цену как на вечную.',
    '- Если месячная цена действует только при оплате за год или дольше, это написано рядом с ценой.',
    `- Методология подбора и веса: ${absUrl('/metodologiya/')}`,
    ''
  );

  return new Response(out.join('\n'), { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
