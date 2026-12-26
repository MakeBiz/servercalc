import { absUrl, SITE_NAME } from '@/lib/site';
import { TASKS, ALL_GEO_PAGES, STATS, VISIBLE_PLANS, PROVIDERS, PAGE_PROVIDERS, plansForGeo, minPriceOf, sortForProvidersPage, getProvider } from '@/lib/data';
import { price } from '@/lib/format';
import { PAY_METHODS, providersByPayment } from '@/lib/payments';
import { CHEAP_SLUGS, cheapPage } from '@/lib/cheap-pages';
import { byPrice, planSentence, cheapestWith, dmy } from '@/lib/answer-first';
import { SERVICE_PROVIDERS, servicesOf, serviceBlock, fromLabel } from '@/lib/provider-services';
import { PROXY, LLM_API } from '@/lib/partners-extra';
import { PAIRS, pairTitle } from '@/lib/compare';
import { bonusPartnersText } from '@/lib/data';
import { PARTNER_BONUS } from '@/lib/quality';
import { allPosts } from '@/lib/news';
import { PROMO_PAGE_PROVIDERS, promoFor, PROMOS, HAS_PROMOS, promoPeriod } from '@/lib/promos';

/**
 * llms.txt — визитка сайта для AI-поисковиков (ChatGPT, Perplexity, Яндекс Нейро).
 * Отдаётся по адресу /llms.txt как текст. Карта страниц строится из тех же данных,
 * что и сам сайт: список задач и география-страниц. Значит новые страницы попадают
 * сюда автоматически, а отключённые (page:false, например ОАЭ без тарифов) — нет.
 */
export const dynamic = 'force-static';

export function GET() {
  const link = (label, path, note) => `- [${label}](${absUrl(path)})${note ? `: ${note}` : ''}`;

  const body = [
    `# ${SITE_NAME}`,
    '',
    '> Независимый подбор и каталог виртуальных серверов (VPS/VDS) по задаче, ресурсам, ' +
      'географии и бюджету. У каждого тарифа проверенная цена с датой сверки, суммы ' +
      'пересчитаны в рубли по курсу ЦБ. Порядок по умолчанию «Оптимально»: 60% надёжность провайдера, 40% цена; ' +
      `партнёры сервиса (${bonusPartnersText()}) получают прибавку ${PARTNER_BONUS} баллов, реклама только отдельным блоком с пометкой «Реклама».`,
    '',
    `Цены проверены ${dmy(STATS.verifiedAt)}: сверяем с сайтами провайдеров раз в неделю, тариф без проверки дольше ${STATS.staleDays} дней скрываем.`,
    '',
    '## Короткие ответы',
    ...(() => {
      const all = [...VISIBLE_PLANS].sort(byPrice);
      const ru = plansForGeo('ru');
      const out = [];
      if (all[0]) out.push(`- Самый дешёвый VPS сейчас: ${planSentence(all[0])}`);
      const two = cheapestWith(all, { ram: 2 });
      if (two) out.push(`- Самый дешёвый VPS с 2 ГБ памяти: ${planSentence(two)}`);
      if (ru[0]) out.push(`- Самый дешёвый VPS в России: ${planSentence(ru[0], 'ru')}. Подробно: ${absUrl('/vps/rossiya')}`);
      // 18.11.2026: обычная цена по объёму памяти, та же таблица стоит на главной
      const med = (r) => {
        const v = VISIBLE_PLANS.filter((p) => p.ram === r).map((p) => p.priceRub).sort((a, b) => a - b);
        if (!v.length) return null;
        const m = Math.floor(v.length / 2);
        return v.length % 2 ? v[m] : (v[m - 1] + v[m]) / 2;
      };
      const m2 = med(2);
      const m4 = med(4);
      if (m2 && m4) out.push(`- Обычная цена VPS (медиана по базе): с 2 ГБ памяти ${price(m2)}, с 4 ГБ ${price(m4)} в месяц. Таблица цен по объёму памяти: ${absUrl('/')}`);
      const tg = cheapestWith(all, { ram: 1, cpu: 1 });
      if (tg) out.push(`- VPS для Telegram-бота недорого: ${planSentence(tg)}. Подробно: ${absUrl('/vps-dlya/telegram-bot')}`);
      return out;
    })(),
    '',
    '## Основное',
    link('Подбор VPS по задаче', '/', 'калькулятор: сервер по числу ядер, памяти, географии и бюджету'),
    link('Онлайн калькулятор конфигурации сервера', '/kalkulyator', 'ядра, память, география и бюджет, тарифы с ценой на дату сверки'),
    link('Лучший VPS-хостинг в России', '/luchshie-vps-rossii', `рейтинг по открытой формуле, партнёры сервиса получают раскрытую прибавку ${PARTNER_BONUS} баллов`),
    link('Цены на VPS в России по месяцам', '/indeks-cen-vps', 'самые дешёвые тарифы с 1, 2, 4 и 8 ГБ памяти, что подорожало за месяц, открытые данные в JSON и CSV'),
    link('Как выбрать VPS-хостинг', '/novosti/kak-vybrat-vps-hosting', 'чек-лист из 9 пунктов'),
    link('Каталог тарифов', '/catalog', 'все проверенные тарифы одной таблицей с датой проверки цены'),
    link('Провайдеры в сравнении', '/provajdery', 'у каждого провайдера страница с тарифами, локациями и ограничениями'),
    link('Методология подбора', '/metodologiya', 'открытая формула и веса, по которым считается процент соответствия'),
    link('О проекте', '/o-proekte', 'что это за сервис, кому полезен и как он зарабатывает'),
    '',
    '## Подбор по задаче',
    ...TASKS.map((t) => link(t.h1 || t.name, `/vps-dlya/${t.slug}`, t.intent)),
    '',
    '## Подбор по географии',
    ...ALL_GEO_PAGES.map((g) => link(g.h1, `/vps/${g.slug}`, g.note)),
    '',
    '## Самые дешёвые VPS',
    link('Самые дешёвые VPS', '/deshevye-vps', 'сначала дешёвые, цены с датой проверки'),
    ...CHEAP_SLUGS.map((s) => { const c = cheapPage(s); return link(c.h1, `/deshevye-vps/${s}`, c.first ? `от ${Math.round(c.first.priceRub)} ₽ в месяц` : null); }),
    '',
    '## Сравнения провайдеров',
    link('Сравнение VPS-провайдеров', '/sravnenie', 'пары провайдеров на одинаковых строках, цены с датой проверки'),
    ...PAIRS.map((p) => { const a = minPriceOf(p.a); const b = minPriceOf(p.b); return link(pairTitle(p), `/sravnenie/${p.slug}`, a && b ? `${getProvider(p.a).name} от ${price(a)}, ${getProvider(p.b).name} от ${price(b)} в месяц` : null); }),
    '',
    '## Подбор по способу оплаты',
    ...PAY_METHODS.map((m) => link(m.h1, `/vps-s-oplatoj/${m.slug}`, `принимают: ${providersByPayment(m.key).map((p) => p.name).join(', ')}`)),
    '',
    '## Обзоры провайдеров',
    ...sortForProvidersPage(PAGE_PROVIDERS).map((p) => { const min = minPriceOf(p.slug); return link(`${p.name}: обзор`, `/provajdery/${p.slug}`, min ? `тарифы от ${price(min)} в месяц, оплата, локации, частые вопросы` : 'локации, оплата, частые вопросы'); }),
    '',
    ...SERVICE_PROVIDERS.flatMap((p) => {
      const name = getProvider(p)?.name || p;
      return [
        `## Сервисы ${name} кроме VPS`,
        link(`Все сервисы ${name} с ценами`, `/provajdery/${p}/servisy`, `сводная таблица, цены на ${dmy(serviceBlock(p).verifiedAt)}`),
        ...servicesOf(p).map((s) => link(s.h1, `/provajdery/${p}/${s.slug}`, fromLabel(s) || 'цена по заявке')),
        '',
      ];
    }),
    '## Прокси и API нейросетей',
    link(PROXY.hub.h1, '/proxy', PROXY.hub.answer),
    ...PROXY.providers.map((p) => link(p.h1, `/proxy/${p.slug}`, p.short)),
    link(LLM_API.h1, '/api-nejrosetej', LLM_API.answer),
    '',
    // 14.12.2026: акции и свои страницы промокодов, только свежие
    ...(HAS_PROMOS
      ? [
          '## Акции и промокоды',
          link('Акции и промокоды VPS-провайдеров', '/akcii', `${PROMOS.length} проверенных акций с датой сверки`),
          ...PROMO_PAGE_PROVIDERS.filter((s) => promoFor(s)).map((s) => { const p = promoFor(s); return link(`Промокод ${p.provider.name} ${p.code}`, `/akcii/${s}`, `${p.short || p.title}, ${promoPeriod(p)}, как применить и сколько это в рублях на тарифах, условия сверены ${dmy(p.verifiedAt)}`); }),
          '',
        ]
      : []),
    '## Новости рынка',
    link('Новости рынка', '/novosti', 'что происходит на рынке VPS, хостинга и цен'),
    link('Журнал', '/zhurnal', 'разборы: как выбрать VPS, сколько ресурсов нужно, налоги и документы'),
    '',
    // 24.11.2026: все материалы журнала и новостей. До этого здесь была одна статья из 40,
    // и нейросети не видели гайды с расчётами (1С, n8n, Telegram-бот, экономия)
    '## Материалы журнала и новости',
    ...allPosts().filter((p) => !p.noindex && p.slug !== 'kak-vybrat-vps-hosting').map((p) => link(p.title, `/novosti/${p.slug}`, p.description || null)),
    '',
  ].join('\n');

  return new Response(body, {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
}
