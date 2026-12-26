/**
 * Посадочные «дешёвые VPS» для servercalc.ru (29.10.2026), пары к /cheap-vps/* на servercalc.com.
 * Все цифры собираются из базы при сборке: после сверки цен текст обновляется сам.
 * Текст абзаца: строка или массив кусков, кусок строка или { href, text }
 */
import { CHEAP_OWN, REWRITTEN } from './cheap-own';
import { pickPlans } from './pick-engine';
import { VISIBLE_PLANS, STATS, getProvider } from './data';
import { PAYMENTS } from './payments';
import { price, plural } from './format';
import { byPrice, checkedAt, planName, priceText, planSentence, cheapestWith, dmy, placeOf } from './answer-first';
import { promoFor } from './promos';

export const ALL = [...VISIBLE_PLANS].sort(byPrice);
const prepaid = (p) => Boolean(p.term && p.term > 1);
const hourly = (p) => Boolean(getProvider(p.providerSlug)?.features?.hourly);
const uniq = (plans) => [...new Set(plans.map((p) => p.providerSlug))];
const median = (nums) => {
  if (!nums.length) return 0;
  const s = [...nums].sort((a, b) => a - b);
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
};
const tarifov = (n) => `${n} ${plural(n, 'тариф', 'тарифа', 'тарифов')}`;
const provs = (n) => `${n} ${plural(n, 'провайдера', 'провайдеров', 'провайдеров')}`;
const inRu = (p) => p.geo === 'ru';
const withTest = (p) => Boolean(getProvider(p.providerSlug)?.features?.testPeriod);
const DE_RE = /Германи|Франкфурт|Нюрнберг|Фалькенштейн/;
const inGermany = (p) => DE_RE.test(p.location || '') || Object.values(p.cityByRu || {}).some((t) => DE_RE.test(t));
const provNames = (plans) => [...new Set(plans.map((p) => getProvider(p.providerSlug)?.name || p.providerSlug))];
const provSlugByName = (plans, name) => plans.find((p) => (getProvider(p.providerSlug)?.name || p.providerSlug) === name)?.providerSlug;
const bestPerGb = (plans) => [...plans].filter((p) => p.ram > 0).sort((a, b) => a.priceRub / a.ram - b.priceRub / b.ram)[0] || null;

export const LINKS = {
  hub: { href: '/deshevye-vps/', label: 'Самые дешёвые VPS' },
  r300: { href: '/deshevye-vps/do-300-rublej/', label: 'VPS до 300 ₽' },
  r500: { href: '/deshevye-vps/do-500-rublej/', label: 'VPS до 500 ₽' },
  gb1: { href: '/deshevye-vps/1-gb/', label: 'VPS с 1 ГБ памяти' },
  gb2: { href: '/deshevye-vps/2-gb/', label: 'VPS с 2 ГБ памяти' },
  gb4: { href: '/deshevye-vps/4-gb/', label: 'VPS с 4 ГБ памяти' },
  gb8: { href: '/deshevye-vps/8-gb/', label: 'VPS с 8 ГБ памяти' },
  nvme: { href: '/deshevye-vps/nvme/', label: 'Дешёвые VPS на NVMe' },
  hourly: { href: '/deshevye-vps/pochasovaya-oplata/', label: 'VPS с почасовой оплатой' },
  monthly: { href: '/deshevye-vps/bez-predoplaty/', label: 'VPS без предоплаты за год' },
  r1000: { href: '/deshevye-vps/do-1000-rublej/', label: 'VPS до 1 000 ₽' },
  gb16: { href: '/deshevye-vps/16-gb/', label: 'VPS с 16 ГБ памяти' },
  test: { href: '/deshevye-vps/s-testovym-periodom/', label: 'VPS с тестовым периодом' },
  cpu2: { href: '/deshevye-vps/2-yadra/', label: 'VPS с 2 ядрами' },
  de: { href: '/deshevye-vps/v-germanii/', label: 'VPS в Германии' },
  cpu4: { href: '/deshevye-vps/4-yadra/', label: 'VPS с 4 ядрами' },
  ddos: { href: '/deshevye-vps/s-zashchitoj-ot-ddos/', label: 'VPS с защитой от DDoS' },
  msk: { href: '/deshevye-vps/v-moskve/', label: 'VPS в Москве' },
  spb: { href: '/deshevye-vps/v-sankt-peterburge/', label: 'VPS в Санкт-Петербурге' },
  fi: { href: '/deshevye-vps/v-finlyandii/', label: 'VPS в Финляндии' },
  pl: { href: '/deshevye-vps/v-polshe/', label: 'VPS в Польше' },
  rubAbroad: { href: '/deshevye-vps/za-rubezhom-v-rublyah/', label: 'Зарубежный VPS в рублях' },
  disk: { href: '/deshevye-vps/s-bolshim-diskom/', label: 'VPS с большим диском' },
  n8n: { href: '/vps-dlya/n8n/', label: 'VPS для n8n' },
  game: { href: '/vps-dlya/game/', label: 'VPS для игрового сервера' },
  dev: { href: '/vps-dlya/dev/', label: 'VPS для разработки' },
  compare: { href: '/sravnenie/', label: 'Сравнение провайдеров' },
  bot: { href: '/vps-dlya/telegram-bot/', label: 'VPS для Telegram-бота' },
  site: { href: '/vps-dlya/sajt/', label: 'VPS для сайта' },
  shop: { href: '/vps-dlya/magazin/', label: 'VPS для интернет-магазина' },
  db: { href: '/vps-dlya/baza-dannyh/', label: 'VPS для базы данных' },
  bitrix: { href: '/vps-dlya/1c-bitrix/', label: 'VPS для 1С и Битрикс' },
  ru: { href: '/vps/rossiya/', label: 'VPS в России' },
  eu: { href: '/vps/evropa/', label: 'VPS в Европе' },
  nl: { href: '/vps/niderlandy/', label: 'VPS в Нидерландах' },
  catalog: { href: '/catalog/', label: 'Весь каталог' },
};
const READ = {
  choose: { href: '/novosti/kak-vybrat-vps-hosting/', label: 'Как выбрать VPS-хостинг: чек-лист' },
  nvme: { href: '/novosti/nvme-protiv-ssd-kogda-raznica-zametna/', label: 'NVMe против SSD: когда разница заметна' },
  cost: { href: '/novosti/skolko-na-samom-dele-stoit-server/', label: 'Сколько на самом деле стоит сервер' },
  stale: { href: '/novosti/pochemu-my-skryvaem-ustarevshie-tarify/', label: 'Почему мы скрываем устаревшие тарифы' },
  bitrix: { href: '/novosti/skolko-resursov-nuzhno-1c-i-bitriks/', label: 'Сколько ресурсов нужно 1С и Битриксу' },
  rate: { href: '/novosti/kurs-rublya-i-cena-zarubezhnogo-servera-v-rublyah/', label: 'Курс рубля и цена зарубежного сервера' },
  pd: { href: '/novosti/hranenie-personalnyh-dannyh-152fz-i-vybor-servera/', label: 'Хранение персональных данных по 152-ФЗ и выбор сервера' },
  fornex: { href: '/novosti/fornex-vps-v-evrope-cena-v-rublyah-byudzhet-na-god/', label: 'Fornex: VPS в Европе в рублях и бюджет на год' },
  ram: { href: '/novosti/defitsit-operativnoj-pamyati-2030-byudzhet-na-servery/', label: 'Дефицит оперативной памяти и бюджет на серверы' },
  ramHow: { href: '/novosti/skolko-operativnoj-pamyati-nuzhno-vps/', label: 'Сколько оперативной памяти нужно VPS' },
  onec: { href: '/novosti/skolko-stoit-server-dlya-1s/', label: 'Сколько стоит сервер для 1С на 10 пользователей' },
  save: { href: '/novosti/kak-sekonomit-na-vps/', label: 'Как сэкономить на VPS: 6 способов' },
  wp: { href: '/novosti/kakoj-vps-nuzhen-dlya-wordpress/', label: 'Какой VPS нужен для WordPress' },
  twCost: { href: '/novosti/skolko-stoit-vps-timeweb-cloud-noyabr-2026/', label: 'Сколько стоит VPS в Timeweb Cloud' },
};
const MSK_RE = /Москв/;
const inMoscow = (p) => MSK_RE.test(p.location || '') || Object.values(p.cityByRu || {}).some((t) => MSK_RE.test(t));
const withDdos = (p) => Boolean(getProvider(p.providerSlug)?.features?.ddos);
/* волна посадочных 09.12.2026 */
const placeRe = (re) => (p) => re.test(p.location || '') || Object.values(p.cityByRu || {}).some((t) => re.test(t));
const inSpb = placeRe(/Петербург/);
const inFinland = placeRe(/Финлянд|Хельсинк/);
const inPoland = placeRe(/Польш|Варшав/);
const isRub = (p) => !p.currency || p.currency === 'RUB';
const mirOf = (plans) => provNames(plans.filter((p) => PAYMENTS[p.providerSlug]?.mir));
const provLinks = (plans, names) => names.flatMap((n, i) => { const s = provSlugByName(plans, n); return [i ? ', ' : '', { href: `/provajdery/${s}/`, text: n }]; });
const fxNote = (c) => {
  const fx = c.plans.filter((p) => !isRub(p));
  const rub = c.plans.filter(isRub);
  if (!fx.length) return 'Все тарифы в таблице считаются в рублях: сумма в счёте не зависит от курса, бюджет на год считается простым умножением.';
  return `${fx.length === 1 ? 'Один тариф' : tarifov(fx.length)} от ${provNames(fx).join(', ')} ${fx.length === 1 ? 'считается' : 'считаются'} в валюте, в таблице цена пересчитана в рубли по курсу ЦБ на дату сверки.${rub.length ? ` Остальные ${tarifov(rub.length)} от ${provNames(rub).join(', ')} считаются в рублях, курс на них не влияет.` : ''}`;
};

function base({ slug, plans, highlight, name, h1, campaign, crumb }) {
  const checked = checkedAt(plans, STATS.verifiedAt);
  const first = plans[0];
  const monthly = plans.find((p) => !prepaid(p));
  return { slug, plans, highlight, name, h1, campaign, crumb, checked, first, monthly, provCount: uniq(plans).length };
}

function leadOf(c, what) {
  if (!c.first) return `${what}: сейчас нет тарифов со свежей проверенной ценой, список заполнится после сверки.`;
  return (
    `${what} сейчас: ${planSentence(c.first)}, цена проверена ${dmy(c.checked)}. ` +
    (c.monthly && c.monthly !== c.first ? `Без предоплаты: ${planName(c.monthly)} за ${priceText(c.monthly)}. ` : '') +
    `Ниже ${tarifov(c.plans.length)} от ${provs(c.provCount)}, сначала самые дешёвые.`
  );
}

function prepayPara(c) {
  return c.first && prepaid(c.first)
    ? `Первая строка, ${planName(c.first)}, оплачивается сразу за весь срок. Это выгодно, если проект проживёт год, но при переезде через два месяца деньги не вернутся. Смотрите подпись под ценой: там указано, за какой срок нужно платить.`
    : 'Смотрите подпись под ценой: у части тарифов низкая месячная цена действует только при оплате за год или больше.';
}

const PAGES = {
  'do-300-rublej': () => {
    const c = base({ slug: 'do-300-rublej', plans: ALL.filter((p) => p.priceRub <= 300), name: 'VPS до 300 ₽', h1: 'VPS до 300 рублей в месяц', campaign: 'cheap_300', crumb: 'До 300 ₽' });
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS до 300 ₽'),
      sections: [
        { h2: 'За 300 ₽ берут сервер под бота, VPN-шлюз для команды или тестовый стенд', paras: [
          'В этом бюджете почти всегда 1 ядро и 1 ГБ памяти, реже 2 ГБ. Этого хватает Telegram-боту на Python или Node, небольшому лендингу на статике, cron-задачам и учебному стенду. Под WordPress с плагинами или магазин такой сервер уже тесен.',
          ['Если задача понятна заранее, начните со страницы задачи: ', LINKS.bot, ' или ', LINKS.site, '. Там рекомендуемая конфигурация подобрана под нагрузку.']] },
        { h2: 'Самые низкие цены требуют предоплату', paras: [prepayPara(c), ['Тарифы, которые можно оплачивать помесячно, собраны отдельно: ', LINKS.monthly, '.']] },
        { h2: 'Дешёвый тариф в рублях часто стоит за рубежом', paras: [
          'Часть самых дешёвых серверов расположена в США и Европе, цена пересчитана в рубли по курсу ЦБ. Для аудитории в России это лишние 50-150 мс задержки, а оплата картой российского банка у зарубежных провайдеров обычно не проходит.',
          ['Если нужна площадка в России, смотрите ', LINKS.ru, ', если в Европе, ', LINKS.nl, '. Чем оплатить зарубежный сервер, разобрано на страницах ', { href: '/vps-s-oplatoj/kriptovalyutoj/', text: 'оплаты криптовалютой' }, ' и ', { href: '/vps-s-oplatoj/sbp/', text: 'по СБП' }, '.']] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS до 300 рублей', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет тарифа до 300 ₽ со свежей ценой' },
        { q: 'Что можно запустить на VPS за 300 рублей', a: 'Telegram-бота, статический сайт или лендинг, cron-задачи, небольшой прокси или тестовый стенд. Для WordPress с плагинами, магазина или 1С нужен сервер дороже, от 2 ГБ памяти' },
        { q: 'Почему у тарифов до 300 ₽ пишут «при оплате за год»', a: 'Провайдеры дают минимальную цену за длинный срок оплаты. Помесячная цена того же тарифа выше. Если сомневаетесь в проекте, берите тариф без предоплаты' },
      ],
      related: [LINKS.r500, LINKS.gb1, LINKS.monthly, LINKS.bot, LINKS.hub],
      read: [READ.choose, READ.rate, READ.stale],
    };
  },
  'do-500-rublej': () => {
    const c = base({ slug: 'do-500-rublej', plans: ALL.filter((p) => p.priceRub <= 500), name: 'VPS до 500 ₽', h1: 'VPS до 500 рублей в месяц', campaign: 'cheap_500', crumb: 'До 500 ₽', highlight: (p) => p.ram >= 2 });
    const two = cheapestWith(c.plans, { ram: 2 });
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS до 500 ₽'),
      sections: [
        { h2: 'До 500 ₽ уже реально взять 2 ГБ памяти', paras: [
          two ? `Самый дешёвый тариф с 2 ГБ в этом бюджете: ${planName(two)} за ${priceText(two)}. Жирным в таблице выделены тарифы от 2 ГБ: на них спокойно работает сайт на WordPress, бот с базой и небольшой Docker-стек.` : 'Жирным в таблице выделены тарифы от 2 ГБ памяти: на них спокойно работает сайт на WordPress, бот с базой и небольшой Docker-стек.',
          ['Под интернет-магазин и 1С этого обычно мало, там смотрите ', LINKS.gb4, ' и ', LINKS.bitrix, '.']] },
        { h2: 'Как сравнивать тарифы в одном бюджете', paras: [
          'При одинаковой цене решают три вещи: объём памяти, тип диска (NVMe быстрее SSD на базах данных) и где стоит сервер. Цена за гигабайт памяти в каталоге помогает увидеть, где вы переплачиваете за бренд.',
          ['Таблицу можно отсортировать по любому столбцу в ', LINKS.catalog, '. ', prepayPara(c)]] },
      ],
      faq: [
        { q: 'Какой VPS взять до 500 рублей', a: c.first ? `Самый дешёвый на ${dmy(c.checked)}: ${planSentence(c.first)}.${two ? ` С 2 ГБ памяти: ${planName(two)} за ${priceText(two)}.` : ''}` : 'Сейчас нет тарифа до 500 ₽ со свежей ценой' },
        { q: 'Хватит ли VPS за 500 рублей для сайта', a: 'Для сайта на WordPress или другой CMS с посещаемостью до нескольких тысяч человек в день хватит тарифа с 2 ГБ памяти и NVMe. Для магазина с каталогом в тысячи товаров берите от 4 ГБ' },
        { q: 'Есть ли VPS до 500 рублей в России', a: 'Да, у российских провайдеров есть тарифы в этом бюджете, в таблице у них в столбце «Где» указана Россия или город. Полный список российских площадок на странице «VPS в России»' },
      ],
      related: [LINKS.r300, LINKS.r1000, LINKS.gb2, LINKS.nvme, LINKS.site, LINKS.hub],
      read: [READ.choose, READ.nvme, READ.cost],
    };
  },
  '1-gb': () => {
    const c = base({ slug: '1-gb', plans: ALL.filter((p) => p.ram === 1), name: 'VPS с 1 ГБ', h1: 'Самый дешёвый VPS с 1 ГБ памяти', campaign: 'cheap_1gb', crumb: '1 ГБ' });
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS с 1 ГБ памяти'),
      sections: [
        { h2: 'Одного гигабайта хватает боту, прокси и статике', paras: [
          'Бот на Python с вебхуками занимает 100-200 МБ, Nginx со статическим сайтом ещё меньше. Гигабайт начинает заканчиваться, когда рядом появляется база данных, WordPress с плагинами или Docker с несколькими контейнерами.',
          ['Под бота рекомендованная конфигурация разобрана на странице ', LINKS.bot, '.']] },
        { h2: 'Когда переходить на 2 ГБ', paras: [
          'Признаки: сервер уходит в swap, база данных падает по нехватке памяти, сборка проекта не проходит. Разница в цене между 1 и 2 ГБ обычно 100-200 ₽ в месяц, это дешевле, чем разбираться с падениями.',
          ['Тарифы с 2 ГБ: ', LINKS.gb2, '. ', prepayPara(c)]] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS с 1 ГБ RAM', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет тарифа с 1 ГБ со свежей ценой' },
        { q: 'Хватит ли 1 ГБ для WordPress', a: 'Для пустого сайта хватит, для сайта с плагинами, кэшем и посещаемостью уже нет: PHP-FPM и MySQL вместе быстро съедают гигабайт. Для WordPress берите от 2 ГБ' },
        { q: 'Можно ли запустить Docker на 1 ГБ', a: 'Один-два лёгких контейнера да, полноценный docker-compose со стеком сервисов нет. Для Docker разумный минимум 2 ГБ' },
      ],
      related: [LINKS.r300, LINKS.gb2, LINKS.bot, LINKS.hub],
      read: [READ.choose, READ.stale],
    };
  },
  '2-gb': () => {
    const c = base({ slug: '2-gb', plans: ALL.filter((p) => p.ram >= 2 && p.priceRub <= 1500), highlight: (p) => p.ram === 2, name: 'VPS с 2 ГБ', h1: 'Самый дешёвый VPS с 2 ГБ памяти', campaign: 'cheap_2gb', crumb: '2 ГБ' });
    const exact = c.plans.filter((p) => p.ram === 2);
    const med = median(exact.map((p) => p.priceRub));
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS с 2 ГБ памяти'),
      sections: [
        { h2: '2 ГБ это рабочий минимум для сайта с базой данных', paras: [
          'На двух гигабайтах помещаются Nginx, PHP-FPM, MySQL и кэш для сайта на WordPress или Bitrix «Старт», бот с PostgreSQL, n8n с десятком сценариев. Жирным выделены тарифы ровно с 2 ГБ, ниже тарифы с большим объёмом в том же бюджете до 1 500 ₽.',
          ['Под конкретную задачу: ', LINKS.site, ', ', LINKS.bot, '.']] },
        { h2: 'Сколько обычно стоят 2 ГБ', paras: [
          med ? `Медианная цена тарифа ровно с 2 ГБ в нашей базе ${price(med)} в месяц. Если тариф заметно дешевле, проверьте подпись под ценой (предоплата) и тип диска.` : 'Если тариф заметно дешевле остальных, проверьте подпись под ценой (предоплата) и тип диска.',
          ['Чем NVMe лучше SSD на базе данных, разобрано в статье ', { href: READ.nvme.href, text: 'NVMe против SSD' }, '.']] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS с 2 ГБ RAM', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.${c.monthly && c.monthly !== c.first ? ` Без предоплаты: ${planName(c.monthly)} за ${priceText(c.monthly)}.` : ''}` : 'Сейчас нет тарифа с 2 ГБ со свежей ценой' },
        { q: 'Хватит ли 2 ГБ для интернет-магазина', a: 'Для небольшого магазина на сотни товаров да, для каталога в тысячи товаров с фильтрами и 1С-обменом нет, там нужно от 4 ГБ' },
        { q: 'Сколько ядер нужно к 2 ГБ памяти', a: 'Обычно одно-два. Второе ядро помогает, когда сайт обслуживает много запросов одновременно или идёт сборка проекта' },
      ],
      related: [LINKS.gb1, LINKS.gb4, LINKS.r500, LINKS.site, LINKS.hub],
      read: [READ.nvme, READ.choose, READ.cost],
    };
  },
  '4-gb': () => {
    const c = base({ slug: '4-gb', plans: ALL.filter((p) => p.ram >= 4 && p.priceRub <= 2500), highlight: (p) => p.ram === 4, name: 'VPS с 4 ГБ', h1: 'Самый дешёвый VPS с 4 ГБ памяти', campaign: 'cheap_4gb', crumb: '4 ГБ' });
    const two = cheapestWith(c.plans.filter((p) => !prepaid(p)), { ram: 4, cpu: 2 });
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS с 4 ГБ памяти'),
      sections: [
        { h2: '4 ГБ тянут интернет-магазин вместе с базой на одном сервере', paras: [
          'Магазин на 3 000 товаров держит MySQL с индексами примерно в 1 ГБ, PHP-FPM ещё 1-1,5 ГБ, Redis под кэш 200 МБ, и остаётся запас на распродажу. Тот же объём подходит 1С с небольшой базой, n8n с десятками сценариев и стеку из 4-6 контейнеров.',
          ['Подробнее: ', LINKS.shop, ', ', LINKS.bitrix, '.']] },
        { h2: 'Два ядра нормальная пара к 4 ГБ', paras: [
          two ? `Самый дешёвый тариф с 4 ГБ и двумя ядрами без предоплаты: ${planName(two)} за ${priceText(two)}. Одно ядро с 4 ГБ подходит кэшу или одной базе, всё, что обслуживает много запросов сразу, просит два.` : 'Одно ядро с 4 ГБ подходит кэшу или одной базе, всё, что обслуживает много запросов сразу, просит два.',
          prepayPara(c)] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS с 4 ГБ RAM', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.${c.monthly && c.monthly !== c.first ? ` Без предоплаты: ${planName(c.monthly)} за ${priceText(c.monthly)}.` : ''}` : 'Сейчас нет тарифа с 4 ГБ со свежей ценой' },
        { q: 'Хватит ли 4 ГБ для 1С', a: 'Для файловой базы на 1-3 пользователя да. Для клиент-серверной 1С с PostgreSQL и несколькими пользователями закладывайте от 8 ГБ' },
        { q: 'Что лучше: один сервер на 4 ГБ или два по 2 ГБ', a: 'Для одного приложения один сервер: проще бэкап и мониторинг, приложение и база делят общую память. Два сервера нужны, когда важна изоляция или резерв' },
      ],
      related: [LINKS.gb2, LINKS.gb8, LINKS.shop, LINKS.bitrix, LINKS.hub],
      read: [READ.bitrix, READ.nvme, READ.cost],
    };
  },
  '8-gb': () => {
    const c = base({ slug: '8-gb', plans: ALL.filter((p) => p.ram >= 8 && p.priceRub <= 5000), highlight: (p) => p.ram === 8, name: 'VPS с 8 ГБ', h1: 'Самый дешёвый VPS с 8 ГБ памяти', campaign: 'cheap_8gb', crumb: '8 ГБ' });
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS с 8 ГБ памяти'),
      sections: [
        { h2: '8 ГБ нужны базе данных под нагрузкой и клиент-серверной 1С', paras: [
          'Восемь гигабайт берут, когда рабочий набор базы перестаёт помещаться в память: PostgreSQL под 1С на 5-10 пользователей, Bitrix «Бизнес» с большим каталогом, несколько проектов на одном сервере, GitLab.',
          ['Подробнее: ', LINKS.db, ', ', LINKS.bitrix, '.']] },
        { h2: 'На 8 ГБ важнее диск и ядра, чем цена', paras: [
          'При таком объёме памяти узким местом становится диск: на базе NVMe отвечает в разы быстрее SATA SSD. Смотрите и на число ядер: 8 ГБ с одним ядром будут простаивать на любой серьёзной нагрузке.',
          prepayPara(c)] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS с 8 ГБ RAM', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет тарифа с 8 ГБ со свежей ценой' },
        { q: 'Когда переходить с 4 на 8 ГБ', a: 'Когда база данных перестаёт помещаться в память и страницы, которые открывались мгновенно, начинают думать секунду, а сервер уходит в swap. Это сигнал добавить память, а не ядра' },
        { q: 'Сколько ядер брать к 8 ГБ', a: 'От двух, для 1С и нагруженных баз лучше четыре' },
      ],
      related: [LINKS.gb4, LINKS.gb16, LINKS.db, LINKS.bitrix, LINKS.nvme, LINKS.disk, LINKS.hub],
      read: [READ.bitrix, READ.nvme, READ.cost],
    };
  },
  nvme: () => {
    const c = base({ slug: 'nvme', plans: ALL.filter((p) => p.diskType === 'NVMe' && p.priceRub <= 1500), name: 'VPS на NVMe', h1: 'Дешёвые VPS на NVMe-дисках', campaign: 'cheap_nvme', crumb: 'NVMe' });
    const ru = c.plans.find((p) => p.geo === 'ru');
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS на NVMe'),
      sections: [
        { h2: 'NVMe заметен на базе данных и магазине, а не на статическом сайте', paras: [
          'NVMe отвечает на тысячи мелких операций чтения в разы быстрее SATA SSD. На сайте с базой данных, 1С и магазине с фильтрами это видно по времени ответа. Статический сайт из кэша разницы почти не почувствует.',
          ['Подробно: ', { href: READ.nvme.href, text: 'NVMe против SSD, когда разница заметна' }, '.']] },
        { h2: 'NVMe в России', paras: [
          ru ? `Самый дешёвый NVMe-тариф с размещением в России: ${planName(ru)} за ${priceText(ru)}.` : 'Российские NVMe-тарифы смотрите на странице «VPS в России».',
          ['Все российские площадки: ', LINKS.ru, '. ', prepayPara(c)]] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS с NVMe', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет NVMe-тарифа со свежей ценой' },
        { q: 'Стоит ли переплачивать за NVMe', a: 'Если на сервере база данных, магазин или 1С, да: разница в цене обычно меньше 100 ₽, а время ответа заметно лучше. Для бота и статики можно взять обычный SSD' },
        { q: 'Как проверить, что диск действительно NVMe', a: 'В описании тарифа ищите NVMe явно, а на сервере запустите fio или посмотрите lsblk: у NVMe устройство называется nvme0n1. Часть провайдеров пишет просто «SSD», даже когда диск быстрый, поэтому смотрите описание' },
      ],
      related: [LINKS.gb2, LINKS.gb4, LINKS.db, LINKS.ru, LINKS.disk, LINKS.hub],
      read: [READ.nvme, READ.choose],
    };
  },
  'pochasovaya-oplata': () => {
    const c = base({ slug: 'pochasovaya-oplata', plans: ALL.filter((p) => hourly(p) && p.priceRub <= 3000), name: 'VPS с почасовой оплатой', h1: 'VPS с почасовой оплатой', campaign: 'cheap_hourly', crumb: 'Почасовая оплата' });
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS у провайдера с почасовой оплатой'),
      sections: [
        { h2: 'Почасовая оплата нужна для тестов и временных серверов', paras: [
          'Сервер списывает деньги за каждый час работы, удалили его и платить перестали. Удобно для тестового стенда на выходные, разового расчёта, временного зеркала или проверки провайдера перед переездом.',
          'В таблице провайдеры, у которых почасовая тарификация есть в панели. Цена указана за месяц работы без перерыва, за час выйдет примерно эта сумма, делённая на 720.'] },
        { h2: 'Почасовая оплата не всегда дешевле', paras: [
          'Если сервер работает круглые сутки весь месяц, почасовая тарификация обычно выходит дороже или равна помесячной. Выгода появляется только у серверов, которые живут дни или недели.',
          ['Тарифы с самой низкой ценой при длинной предоплате собраны на странице ', LINKS.hub, ', без предоплаты: ', LINKS.monthly, '.']] },
      ],
      faq: [
        { q: 'Какие VPS-провайдеры берут оплату по часам', a: c.provCount ? `В нашей базе это ${[...new Set(c.plans.map((p) => getProvider(p.providerSlug)?.name))].join(', ')}.` : 'Сейчас в базе нет таких провайдеров со свежими ценами' },
        { q: 'Списывают ли деньги за выключенный сервер', a: 'У большинства да: выключенный сервер продолжает занимать диск и IP-адрес. Чтобы платить перестали, сервер нужно удалить. Иногда остаётся плата за снапшоты' },
        { q: 'Сколько стоит час работы VPS', a: 'Примерно месячная цена, делённая на 720. Например, тариф за 720 ₽ в месяц стоит около рубля в час' },
      ],
      related: [LINKS.monthly, LINKS.test, LINKS.hub, LINKS.nvme, LINKS.catalog],
      read: [READ.choose, READ.cost],
    };
  },
  'bez-predoplaty': () => {
    const c = base({ slug: 'bez-predoplaty', plans: ALL.filter((p) => !prepaid(p) && p.priceRub <= 1000), name: 'VPS без предоплаты', h1: 'Дешёвые VPS без предоплаты за год', campaign: 'cheap_monthly', crumb: 'Без предоплаты' });
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS с помесячной оплатой'),
      sections: [
        { h2: 'Помесячная оплата бережёт деньги, если проект может переехать', paras: [
          'Здесь только тарифы, которые можно оплачивать месяц за месяцем, без обязательной оплаты за год вперёд. Цена чуть выше самых дешёвых предложений с предоплатой, зато при переезде вы не теряете оплаченные месяцы.',
          ['Тарифы с самой низкой ценой при оплате за год: ', LINKS.hub, '.']] },
        { h2: 'Как не переплатить на помесячной оплате', paras: [
          'Сравнивайте цену за гигабайт памяти и тип диска, а не только итоговую сумму. Проверьте, входит ли в цену IPv4-адрес и бэкапы: у части провайдеров это отдельные строки счёта.',
          ['Полная таблица с сортировкой по любому столбцу: ', LINKS.catalog, '.']] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS без предоплаты за год', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Насколько дороже помесячная оплата', a: 'Обычно на 10-30% по сравнению с оплатой за год у того же провайдера. Если проект точно проживёт год, предоплата выгоднее' },
        { q: 'Можно ли потом перейти на оплату за год', a: 'У большинства провайдеров да: срок оплаты меняют в панели, иногда со скидкой за длинный период' },
      ],
      related: [LINKS.hub, LINKS.hourly, LINKS.r500, LINKS.catalog],
      read: [READ.cost, READ.choose],
    };
  },
  // ---------- волна посадочных 04.11.2026 ----------
  'do-1000-rublej': () => {
    const c = base({ slug: 'do-1000-rublej', plans: ALL.filter((p) => p.priceRub <= 1000), name: 'VPS до 1 000 ₽', h1: 'VPS до 1000 рублей в месяц', campaign: 'cheap_1000', crumb: 'До 1 000 ₽', highlight: (p) => p.ram >= 4 });
    const four = cheapestWith(c.plans, { ram: 4 });
    const two = cheapestWith(c.plans, { ram: 2 });
    const ruFirst = c.plans.find(inRu);
    const monthlyProvs = uniq(c.plans.filter((p) => !prepaid(p))).length;
    const gb = bestPerGb(c.plans);
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS до 1 000 ₽'),
      sections: [
        { h2: four ? 'До 1 000 ₽ в месяц уже есть тарифы с 4 ГБ памяти' : 'До 1 000 ₽ в месяц основной выбор это 2 ГБ памяти', paras: [
          four ? `Самый дешёвый тариф с 4 ГБ в этом бюджете: ${planName(four)} (${four.cpu} vCPU, ${four.disk} ГБ ${four.diskType || 'диск'}) за ${priceText(four)}. Жирным в таблице выделены тарифы от 4 ГБ: на них помещается интернет-магазин вместе с базой, n8n с десятками сценариев или стек из нескольких Docker-контейнеров.` : 'Жирным в таблице выделены тарифы от 4 ГБ, если они появятся после очередной сверки цен.',
          two ? `С 2 ГБ памяти бюджет начинается с ${price(two.priceRub)}: ${planName(two)}.${four && four.priceRub > two.priceRub ? ` Шаг от самого дешёвого тарифа с 2 ГБ до самого дешёвого с 4 ГБ: ${price(four.priceRub - two.priceRub)} в месяц.` : ''}` : '',
          ['Подробнее о том, сколько памяти нужно под задачу: ', LINKS.gb2, ' и ', LINKS.gb4, '.']].filter(Boolean) },
        { h2: 'Тысяча рублей закрывает сайт на CMS, бота с базой и сервер автоматизаций', paras: [
          'Сайт на WordPress или Битрикс «Старт» с посещаемостью до нескольких тысяч человек в день, Telegram-бот с PostgreSQL, n8n или небольшой сервер для разработки укладываются в 2-4 ГБ памяти. Для 1С с несколькими пользователями и магазина с тысячами товаров этот бюджет уже тесен.',
          ['Конфигурации под задачу: ', LINKS.site, ', ', LINKS.bot, ', ', LINKS.n8n, ', ', LINKS.bitrix, '.']] },
        { h2: ruFirst ? `Сервер в России в этом бюджете стоит от ${price(ruFirst.priceRub)}` : 'Российские площадки в этом бюджете смотрите отдельно', paras: [
          ruFirst ? `Самый дешёвый тариф с размещением в России: ${planSentence(ruFirst, 'ru')}. Российский дата-центр даёт низкую задержку для аудитории в России, оплату картой МИР или по СБП и закрывающие документы для юрлиц.` : 'Российские тарифы до 1 000 ₽ появятся здесь после сверки цен.',
          ['Все российские тарифы: ', LINKS.ru, '. Европейские: ', LINKS.eu, '.']] },
        { h2: `Помесячная оплата в этом бюджете есть у ${provs(monthlyProvs)}`, paras: [
          prepayPara(c),
          ['Тарифы без обязательной оплаты за год: ', LINKS.monthly, '.']] },
        { h2: 'Цена за гигабайт памяти честнее итоговой суммы', paras: [
          gb ? `При одном бюджете тарифы отличаются объёмом. Самый дешёвый гигабайт памяти в этой выборке у ${planName(gb)}: ${price(gb.priceRub / gb.ram)} за 1 ГБ в месяц. Тариф с 4 ГБ за немного большие деньги выгоднее тарифа с 1 ГБ, если памяти действительно не хватает.` : 'При одном бюджете тарифы отличаются объёмом, поэтому сравнивайте цену за гигабайт памяти.',
          ['Сортировка по цене за гигабайт есть в ', LINKS.catalog, '.']] },
        { h2: two ? `Год сервера с 2 ГБ обойдётся от ${price(two.priceRub * 12)}` : 'Годовой бюджет считайте по помесячной цене', paras: [
          two ? `${planName(two)}: ${price(two.priceRub)} × 12 = ${price(two.priceRub * 12)} за год${prepaid(two) ? ', и эту сумму нужно внести сразу' : ', с оплатой по месяцам'}.${four ? ` С 4 ГБ: ${planName(four)}, ${price(four.priceRub * 12)} за год.` : ''} У зарубежных провайдеров сумма в рублях меняется вместе с курсом.` : 'Умножьте месячную цену на 12 и добавьте запас на рост курса для зарубежных провайдеров.',
          ['Как курс влияет на зарубежный тариф: ', { href: READ.rate.href, text: READ.rate.label }, '.']] },
      ],
      faq: [
        { q: 'Какой VPS взять до 1000 рублей', a: c.first ? `Самый дешёвый на ${dmy(c.checked)}: ${planSentence(c.first)}.${four ? ` С 4 ГБ памяти: ${planName(four)} за ${priceText(four)}.` : ''}` : 'Сейчас нет тарифа до 1 000 ₽ со свежей ценой' },
        { q: 'Хватит ли VPS за 1000 рублей для интернет-магазина', a: four ? `Для магазина на несколько тысяч товаров нужен тариф от 4 ГБ, в этом бюджете он есть: ${planName(four)} за ${priceText(four)}. Для большого каталога с обменом с 1С берите от 8 ГБ` : 'Для магазина на несколько тысяч товаров нужен тариф от 4 ГБ, для большого каталога с обменом с 1С от 8 ГБ' },
        { q: 'Есть ли VPS до 1000 рублей в России', a: ruFirst ? `Да, от ${price(ruFirst.priceRub)} в месяц: ${planName(ruFirst)}. Все российские тарифы в таблице отмечены городом или страной в столбце «Где»` : 'Сейчас в базе нет российского тарифа до 1 000 ₽ со свежей ценой' },
        { q: 'Можно ли платить за такой VPS помесячно', a: `Да, помесячную оплату в этом бюджете дают ${provs(monthlyProvs)}. У тарифов с подписью «при оплате за год» низкая цена действует только при предоплате` },
        { q: 'Сколько стоит год VPS до 1000 рублей', a: two ? `Тариф с 2 ГБ памяти: от ${price(two.priceRub * 12)} за год. Тариф за 1 000 ₽ в месяц: 12 000 ₽ за год` : 'Тариф за 1 000 ₽ в месяц стоит 12 000 ₽ за год' },
      ],
      related: [LINKS.r500, LINKS.gb2, LINKS.gb4, LINKS.cpu2, LINKS.monthly, LINKS.ru, LINKS.hub],
      read: [READ.choose, READ.rate, READ.cost],
    };
  },
  '16-gb': () => {
    const c = base({ slug: '16-gb', plans: ALL.filter((p) => p.ram >= 16), highlight: (p) => p.ram === 16, name: 'VPS с 16 ГБ', h1: 'Самый дешёвый VPS с 16 ГБ памяти', campaign: 'cheap_16gb', crumb: '16 ГБ' });
    const exact = c.plans.filter((p) => p.ram === 16);
    const lo = exact[0];
    const hi = exact[exact.length - 1];
    const ruFirst = c.plans.find(inRu);
    const cores = c.plans.length ? Math.max(...c.plans.map((p) => p.cpu)) : 0;
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS с 16 ГБ памяти'),
      sections: [
        { h2: '16 ГБ берут под 1С на 10-20 пользователей, крупную базу и несколько проектов', paras: [
          'Шестнадцать гигабайт нужны, когда сервер держит клиент-серверную 1С с PostgreSQL на 10-20 одновременных пользователей, базу данных с рабочим набором больше 8 ГБ, Bitrix с большим каталогом и поиском или несколько проектов с отдельными базами на одной машине.',
          ['Расчёт ресурсов под 1С и Битрикс: ', { href: READ.bitrix.href, text: READ.bitrix.label }, '. Подбор под задачу: ', LINKS.bitrix, ', ', LINKS.db, '.']] },
        { h2: lo && hi && lo !== hi ? `Разброс цены на 16 ГБ: от ${price(lo.priceRub)} до ${price(hi.priceRub)} в месяц` : 'Цена на 16 ГБ зависит от ядер и диска', paras: [
          lo && hi && lo !== hi ? `Ровно с 16 ГБ в базе ${tarifov(exact.length)}. Дешевле всех ${planName(lo)} (${lo.cpu} vCPU, ${lo.disk} ГБ ${lo.diskType || 'диск'}), дороже всех ${planName(hi)} (${hi.cpu} vCPU, ${hi.disk} ГБ). Разница объясняется числом ядер, объёмом и типом диска и тем, где стоит сервер.` : 'Сравнивайте не только цену, но и число ядер, объём и тип диска.',
          prepayPara(c)] },
        { h2: ruFirst ? `В России 16 ГБ стоят от ${price(ruFirst.priceRub)} в месяц` : 'Российские тарифы с 16 ГБ появятся после сверки', paras: [
          ruFirst ? `Самый дешёвый тариф с 16 ГБ и размещением в России: ${planSentence(ruFirst, 'ru')}. Для 1С и баз с персональными данными россиян российская площадка обязательна по 152-ФЗ, плюс закрывающие документы для бухгалтерии.` : 'Для 1С и баз с персональными данными россиян нужна российская площадка по 152-ФЗ.',
          ['Подробнее о требованиях: ', { href: READ.pd.href, text: READ.pd.label }, '.']] },
        { h2: 'На 16 ГБ узким местом становятся ядра и диск', paras: [
          `Память перестаёт быть ограничением, и скорость упирается в процессор и диск. Берите от четырёх ядер${cores ? ` (в этой выборке до ${cores} vCPU)` : ''} и NVMe: база данных на быстром диске отвечает в разы быстрее, чем на SATA SSD.`,
          ['Чем NVMe лучше обычного SSD: ', { href: READ.nvme.href, text: READ.nvme.label }, '.']] },
        { h2: lo ? `Год сервера на 16 ГБ: от ${price(lo.priceRub * 12)}` : 'Годовой бюджет на 16 ГБ', paras: [
          lo ? `${planName(lo)}: ${price(lo.priceRub)} × 12 = ${price(lo.priceRub * 12)} в год.${ruFirst && ruFirst !== lo ? ` В России: ${planName(ruFirst)}, ${price(ruFirst.priceRub * 12)} в год.` : ''} Память в 2026 году дорожает быстрее остального железа, поэтому провайдеры чаще всего пересматривают именно старшие тарифы.` : 'Память в 2026 году дорожает быстрее остального железа, поэтому провайдеры чаще всего пересматривают именно старшие тарифы.',
          ['Почему дорожает память: ', { href: READ.ram.href, text: READ.ram.label }, '.']] },
        { h2: 'Два сервера по 8 ГБ надёжнее одного на 16 ГБ, если нужен резерв', paras: [
          'Один сервер проще: общая память, один бэкап, один мониторинг. Два сервера по 8 ГБ нужны, когда приложение и база должны жить отдельно или когда важен резерв на случай сбоя одной машины.',
          ['Тарифы с 8 ГБ: ', LINKS.gb8, '.']] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS с 16 ГБ RAM', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет тарифа с 16 ГБ со свежей ценой' },
        { q: 'Сколько стоит VPS с 16 ГБ в России', a: ruFirst ? `От ${price(ruFirst.priceRub)} в месяц: ${planName(ruFirst)}, ${ruFirst.cpu} vCPU и ${ruFirst.disk} ГБ ${ruFirst.diskType || 'диска'}` : 'Сейчас в базе нет российского тарифа с 16 ГБ со свежей ценой' },
        { q: 'Хватит ли 16 ГБ для 1С', a: 'Для клиент-серверной 1С с PostgreSQL на 10-20 пользователей обычно да, при условии 4-8 ядер и NVMe. Для 30 и более пользователей или нескольких баз закладывайте 32 ГБ или отдельный сервер под СУБД' },
        { q: 'Сколько ядер брать к 16 ГБ', a: 'От четырёх. Под 1С и нагруженную базу лучше шесть-восемь: на 16 ГБ с двумя ядрами память будет простаивать' },
        { q: 'Что выгоднее: VPS на 16 ГБ или выделенный сервер', a: 'На 16 ГБ VPS обычно дешевле и гибче: его можно увеличить или уменьшить в панели. Выделенный сервер обычно имеет смысл на объёмах от 32-64 ГБ и при постоянной высокой нагрузке на диск' },
      ],
      related: [LINKS.gb8, LINKS.cpu4, LINKS.bitrix, LINKS.db, LINKS.nvme, LINKS.disk, LINKS.ru, LINKS.hub],
      read: [READ.bitrix, READ.ram, READ.pd],
    };
  },
  's-testovym-periodom': () => {
    const c = base({ slug: 's-testovym-periodom', plans: ALL.filter((p) => withTest(p) && p.priceRub <= 3000), name: 'VPS с тестовым периодом', h1: 'VPS с тестовым периодом', campaign: 'cheap_test', crumb: 'Тестовый период' });
    const names = provNames(c.plans);
    const two = cheapestWith(c.plans, { ram: 2 });
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS у провайдера с тестовым периодом'),
      sections: [
        { h2: names.length ? `Тестовый период в нашем каталоге дают ${names.join(', ')}` : 'Провайдеры с тестовым периодом появятся после сверки', paras: [
          'В таблице только провайдеры, у которых в профиле каталога отмечен тестовый период: сервер можно поднять и проверить до полной оплаты. Срок теста и условия (иногда подтверждение телефона или небольшой платёж с возвратом) у каждого свои, их указывают на сайте провайдера.',
          ['Профили провайдеров: ', ...names.flatMap((n, i) => { const s = provSlugByName(c.plans, n); return [i ? ', ' : '', { href: `/provajdery/${s}/`, text: n }]; }), '.']] },
        { h2: 'Тест нужен, чтобы проверить задержку, диск и панель до оплаты', paras: [
          'Цена в таблице одинакова для всех покупателей, а скорость ответа зависит от того, где вы и ваши клиенты. За тестовый период видно то, чего нет в прайсе: задержку до вашего города, реальную скорость диска, удобство панели и время ответа поддержки.',
          ['Задержку до регионов можно замерить прямо из браузера в ', LINKS.catalog, '.']] },
        { h2: 'Пять проверок за время теста', paras: [
          '1. Задержка: ping и traceroute из офиса и с телефона клиента. 2. Диск: fio или dd, у NVMe случайное чтение в разы быстрее SATA SSD. 3. Сеть: скачивание большого файла с сервера и на сервер. 4. Панель: снапшот, переустановка системы, консоль при недоступном SSH. 5. Поддержка: короткий вопрос в тикет и время ответа.',
          ['Что ещё проверить перед выбором, в чек-листе: ', { href: READ.choose.href, text: READ.choose.label }, '.']] },
        { h2: two ? `После теста сервер с 2 ГБ стоит от ${price(two.priceRub)} в месяц` : 'После теста считайте месячную цену', paras: [
          two ? `Самый дешёвый тариф с 2 ГБ у провайдеров с тестом: ${planName(two)} за ${priceText(two)}. Год такого сервера: ${price(two.priceRub * 12)}.` : 'Умножьте месячную цену выбранного тарифа на 12, чтобы увидеть годовой бюджет.',
          prepayPara(c)] },
        { h2: 'Без тестового периода подстрахует почасовая оплата', paras: [
          'Если нужный провайдер теста не даёт, но берёт оплату по часам, проверка обойдётся в несколько рублей: подняли сервер на вечер, проверили и удалили. Списание идёт только за часы работы.',
          ['Провайдеры с почасовой оплатой: ', LINKS.hourly, '. Помесячная оплата без предоплаты за год: ', LINKS.monthly, '.']] },
      ],
      faq: [
        { q: 'Какие VPS-хостинги дают тестовый период', a: names.length ? `В нашем каталоге со свежими ценами: ${names.join(', ')}. Условия теста смотрите на сайте провайдера` : 'Сейчас в каталоге нет таких провайдеров со свежими ценами' },
        { q: 'Сколько длится тестовый период VPS', a: 'Зависит от провайдера: обычно от нескольких часов до нескольких дней. Точный срок и условия, например подтверждение номера телефона, указаны на сайте провайдера и могут меняться' },
        { q: 'Есть ли бесплатный VPS навсегда', a: 'У провайдеров нашего каталога бесплатных постоянных тарифов нет, у всех тарифов в таблице есть цена. Бесплатно можно только проверить сервер в рамках тестового периода' },
        { q: 'Сохранится ли сервер после окончания теста', a: 'Обычно да, если пополнить баланс до конца теста: сервер продолжает работать на выбранном тарифе. Если не оплатить, его останавливают и через некоторое время удаляют вместе с данными' },
        { q: 'Что выгоднее для проверки: тест или почасовая оплата', a: 'Тест бесплатен, но доступен не у всех. Почасовая оплата стоит рубли за вечер проверки и есть у части провайдеров, у которых нет теста' },
      ],
      related: [LINKS.hourly, LINKS.monthly, LINKS.r500, LINKS.ddos, LINKS.ru, LINKS.compare, LINKS.hub],
      read: [READ.choose, READ.cost, READ.stale],
    };
  },
  '2-yadra': () => {
    const c = base({ slug: '2-yadra', plans: ALL.filter((p) => p.cpu >= 2 && p.priceRub <= 1500), highlight: (p) => p.cpu >= 2 && p.ram >= 4, name: 'VPS с 2 ядрами', h1: 'Дешёвый VPS с 2 ядрами', campaign: 'cheap_2cpu', crumb: '2 ядра' });
    const pair = cheapestWith(c.plans, { ram: 4, cpu: 2 });
    const pairMonthly = cheapestWith(c.plans.filter((p) => !prepaid(p)), { ram: 4, cpu: 2 });
    const ruFirst = c.plans.find(inRu);
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS с двумя ядрами'),
      sections: [
        { h2: 'Второе ядро нужно, когда сервер обслуживает много запросов одновременно', paras: [
          'Одного ядра хватает боту и статическому сайту. Второе нужно, когда параллельно работают веб-сервер и база данных, идёт сборка проекта или Docker держит несколько контейнеров: на одном ядре они встают в очередь, и сайт отвечает с задержкой.',
          ['Под задачу: ', LINKS.site, ', ', LINKS.dev, ', ', LINKS.n8n, '.']] },
        { h2: c.first ? `Самые дешёвые 2 ядра идут с ${c.first.ram} ГБ памяти` : 'Самые дешёвые 2 ядра идут с малым объёмом памяти', paras: [
          c.first ? `Первая строка таблицы: ${planSentence(c.first)}. Для сайта с базой данных к двум ядрам нужно хотя бы 2 ГБ памяти, для магазина и 1С 4 ГБ.` : 'Для сайта с базой данных к двум ядрам нужно хотя бы 2 ГБ памяти, для магазина и 1С 4 ГБ.',
          prepayPara(c)] },
        { h2: pair ? `Пара 2 ядра и 4 ГБ стоит от ${price(pair.priceRub)} в месяц` : 'Пара 2 ядра и 4 ГБ универсальна для бизнеса', paras: [
          pair ? `${planSentence(pair)}.${pairMonthly && pairMonthly !== pair ? ` Без предоплаты: ${planName(pairMonthly)} за ${priceText(pairMonthly)}.` : ''} Жирным в таблице выделены тарифы с 4 ГБ и больше: на них работают интернет-магазин с базой, 1С на 1-3 пользователя и n8n с десятками сценариев.` : 'На двух ядрах и 4 ГБ работают интернет-магазин с базой, 1С на 1-3 пользователя и n8n с десятками сценариев.',
          ['Тарифы с 4 ГБ: ', LINKS.gb4, '.']] },
        { h2: ruFirst ? `В России 2 ядра стоят от ${price(ruFirst.priceRub)} в месяц` : 'Российские тарифы с 2 ядрами смотрите отдельно', paras: [
          ruFirst ? `Самый дешёвый тариф с двумя ядрами и размещением в России: ${planSentence(ruFirst, 'ru')}.` : 'Российские тарифы с двумя ядрами появятся после сверки цен.',
          ['Все российские площадки: ', LINKS.ru, '.']] },
        { h2: 'vCPU у разных провайдеров неравноценны', paras: [
          'Виртуальное ядро это доля физического процессора. У дешёвых тарифов ядро чаще делится с соседями, и под нагрузкой его производительность плавает. Если важна стабильная скорость, ищите в описании тарифа выделенные ядра и проверяйте сервер тестом производительности в первый день.',
          ['Как проверить сервер до оплаты: ', LINKS.test, '.']] },
        { h2: pair ? `Год на 2 ядрах и 4 ГБ: от ${price(pair.priceRub * 12)}` : 'Годовой бюджет на 2 ядра', paras: [
          pair ? `${planName(pair)}: ${price(pair.priceRub)} × 12 = ${price(pair.priceRub * 12)}${prepaid(pair) ? ', внести нужно сразу' : ''}.${pairMonthly && pairMonthly !== pair ? ` С помесячной оплатой: ${planName(pairMonthly)}, ${price(pairMonthly.priceRub * 12)} за год.` : ''}` : 'Умножьте месячную цену на 12 и сравните с предоплатой за год.',
          ['Бюджет до 1 000 ₽: ', LINKS.r1000, '.']] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS с 2 ядрами', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Сколько стоит VPS 2 ядра 4 ГБ', a: pair ? `От ${priceText(pair)}: ${planName(pair)}.${pairMonthly && pairMonthly !== pair ? ` Без предоплаты от ${priceText(pairMonthly)}.` : ''}` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Нужно ли 2 ядра для сайта на WordPress', a: 'Для сайта с посещаемостью до тысячи человек в день хватит одного ядра. Второе нужно при росте трафика, интернет-магазине на WooCommerce и при включённом поиске по каталогу' },
        { q: 'Что важнее для VPS: ядра или память', a: 'Для базы данных и 1С сначала память, затем ядра. Для сборки проектов, обработки изображений и большого числа одновременных запросов сначала ядра' },
      ],
      related: [LINKS.gb2, LINKS.gb4, LINKS.cpu4, LINKS.r1000, LINKS.site, LINKS.dev, LINKS.hub],
      read: [READ.choose, READ.bitrix, READ.nvme],
    };
  },
  'v-germanii': () => {
    const c = base({ slug: 'v-germanii', plans: ALL.filter((p) => inGermany(p) && p.priceRub <= 3000), name: 'VPS в Германии', h1: 'Дешёвый VPS в Германии', campaign: 'cheap_de', crumb: 'Германия' });
    const foreign = c.plans.filter((p) => p.currency && p.currency !== 'RUB');
    const rubPlans = c.plans.filter((p) => p.currency === 'RUB');
    const mirProvs = provNames(c.plans.filter((p) => PAYMENTS[p.providerSlug]?.mir));
    const two = cheapestWith(c.plans, { ram: 2 });
    const twoMonthly = cheapestWith(c.plans.filter((p) => !prepaid(p)), { ram: 2 });
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS с размещением в Германии'),
      sections: [
        { h2: 'Франкфурт выбирают ради связности с остальной Европой', paras: [
          'Во Франкфурте работает одна из крупнейших в мире точек обмена трафиком, поэтому сервер там одинаково быстро отвечает пользователям по всей Европе. В таблице тарифы, у которых Германия или Франкфурт есть в списке локаций; у части провайдеров город выбирают при заказе из нескольких.',
          ['Все европейские тарифы: ', LINKS.eu, '.']] },
        { h2: foreign.length ? `${foreign.length} из ${c.plans.length} тарифов в таблице оплачиваются в валюте` : 'Цена в Германии считается в рублях', paras: [
          foreign.length ? `${foreign.length === 1 ? 'Его цена' : 'Цена у них'} пересчитана в рубли по курсу ЦБ на дату сверки, поэтому сумма к оплате в рублях меняется вместе с курсом евро или доллара.${rubPlans.length ? ` В рублях считаются ${tarifov(rubPlans.length)} от ${provNames(rubPlans).join(', ')}: их цена от курса не зависит.` : ''}` : 'Все тарифы в таблице считаются в рублях, курс на них не влияет.',
          ['Как курс меняет бюджет: ', { href: READ.rate.href, text: READ.rate.label }, '.']] },
        { h2: mirProvs.length ? `Картой МИР здесь можно оплатить ${mirProvs.join(', ')}` : 'Способ оплаты проверьте до заказа', paras: [
          'Зарубежные провайдеры карты российских банков обычно не принимают. Российские провайдеры с площадкой во Франкфурте и провайдеры с русскоязычной поддержкой принимают карту МИР и СБП, это указано на их официальных страницах оплаты.',
          ['Подробнее: ', { href: '/vps-s-oplatoj/kartoj-mir/', text: 'VPS с оплатой картой МИР' }, ', ', { href: '/vps-s-oplatoj/sbp/', text: 'VPS с оплатой по СБП' }, '.']] },
        { h2: 'Сервер в Германии берут под европейскую аудиторию и доступ к зарубежным сервисам', paras: [
          'Типичные задачи: сайт или API для клиентов в Европе, резервная копия данных вне основной площадки, бот или интеграция, которой нужен стабильный доступ к зарубежным API, тестовый стенд для проверки работы сервиса из ЕС.',
          ['Под задачу: ', LINKS.bot, ', ', LINKS.site, ', ', LINKS.dev, '.']] },
        { h2: 'Персональные данные россиян храните в России', paras: [
          'По 152-ФЗ первичная запись и хранение персональных данных граждан России должны идти в базе на территории России. Сервер в Германии подходит для сайта, кэша и вычислений, а базу клиентов держите на российской площадке.',
          ['Разбор требований: ', { href: READ.pd.href, text: READ.pd.label }, '. Российские тарифы: ', LINKS.ru, '.']] },
        { h2: two ? `Год сервера с 2 ГБ в Германии: от ${price(two.priceRub * 12)}, при росте курса на 10% от ${price(two.priceRub * 12 * (two.currency && two.currency !== 'RUB' ? 1.1 : 1))}` : 'Годовой бюджет считайте с запасом на курс', paras: [
          two ? `${planName(two)}: ${price(two.priceRub)} в месяц сегодня.${two.currency && two.currency !== 'RUB' ? ` Цена в ${two.currency}, поэтому при росте курса на 10% год обойдётся в ${price(two.priceRub * 12 * 1.1)} вместо ${price(two.priceRub * 12)}.` : ' Цена в рублях, курс на неё не влияет.'}${twoMonthly && twoMonthly !== two ? ` С помесячной оплатой: ${planName(twoMonthly)}, ${price(twoMonthly.priceRub * 12)} за год.` : ''}` : 'Умножьте месячную цену на 12 и добавьте 10% запаса на курс для тарифов в валюте.',
          ['Пример расчёта для европейского провайдера: ', { href: READ.fornex.href, text: READ.fornex.label }, '.']] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS в Германии', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Можно ли оплатить VPS в Германии картой МИР', a: mirProvs.length ? `Да, картой МИР в этой таблице можно оплатить ${mirProvs.join(', ')}. Зарубежные провайдеры российские карты обычно не принимают` : 'Зарубежные провайдеры российские карты обычно не принимают, смотрите российских провайдеров с площадкой во Франкфурте' },
        { q: 'Какая задержка до Франкфурта из Москвы', a: 'Обычно около 40-60 мс в зависимости от провайдера и маршрута, это заметно больше, чем до сервера в Москве, но не мешает сайту и боту. Замерить задержку из своего браузера можно в каталоге, кнопкой замера по регионам' },
        { q: 'Можно ли хранить персональные данные на сервере в Германии', a: 'Данные граждан России по 152-ФЗ нужно первично записывать и хранить в базе в России. Сервер в Германии используйте для сайта, кэша и вычислений, а базу клиентов держите в России' },
        { q: 'Сколько стоит VPS в Германии в рублях', a: two ? `С 2 ГБ памяти от ${price(two.priceRub)} в месяц: ${planName(two)}. Для тарифов в валюте сумма в рублях меняется вместе с курсом` : 'Цена зависит от курса для тарифов в валюте, смотрите таблицу выше' },
      ],
      related: [LINKS.eu, LINKS.fi, LINKS.pl, LINKS.rubAbroad, LINKS.r1000, LINKS.gb2, LINKS.nvme, LINKS.ru, LINKS.hub],
      read: [READ.rate, READ.pd, READ.fornex],
    };
  },
  /* ---------- волна посадочных 25.11.2026 ---------- */
  '4-yadra': () => {
    const c = base({ slug: '4-yadra', plans: ALL.filter((p) => p.cpu >= 4 && p.priceRub <= 4000), highlight: (p) => p.cpu >= 4 && p.ram >= 8, name: 'VPS с 4 ядрами', h1: 'Дешёвый VPS с 4 ядрами', campaign: 'cheap_4cpu', crumb: '4 ядра' });
    const four8 = cheapestWith(c.plans, { ram: 8, cpu: 4 });
    const four8Monthly = cheapestWith(c.plans.filter((p) => !prepaid(p)), { ram: 8, cpu: 4 });
    const ruFirst = c.plans.find(inRu);
    const perCore = c.first ? Math.round(c.first.priceRub / c.first.cpu) : 0;
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS с четырьмя ядрами'),
      sections: [
        { h2: 'Четыре ядра берут под 1С, базу данных и сборку проектов', paras: [
          'Четыре ядра нужны, когда сервер одновременно обслуживает много запросов: клиент-серверная 1С на 5-10 пользователей, PostgreSQL или MySQL с активной записью, интернет-магазин с поиском по каталогу, сборка проектов и несколько Docker-контейнеров. На двух ядрах такие задачи встают в очередь, и время ответа растёт.',
          ['Подбор под задачу: ', LINKS.bitrix, ', ', LINKS.db, ', ', LINKS.shop, '.']] },
        { h2: c.first ? `Самые дешёвые 4 ядра стоят ${price(c.first.priceRub)} в месяц, это ${price(perCore)} за ядро` : 'Цена четырёх ядер зависит от памяти и диска', paras: [
          c.first ? `Первая строка таблицы: ${planSentence(c.first)}. Жирным выделены тарифы, где к четырём ядрам идёт от 8 ГБ памяти: на них ядра не простаивают из-за нехватки памяти.` : 'Сравнивайте не только число ядер, но и память и тип диска.',
          prepayPara(c)] },
        { h2: four8 ? `Пара 4 ядра и 8 ГБ стоит от ${price(four8.priceRub)} в месяц` : 'К четырём ядрам берите от 8 ГБ памяти', paras: [
          four8 ? `${planSentence(four8)}.${four8Monthly && four8Monthly !== four8 ? ` Без предоплаты: ${planName(four8Monthly)} за ${priceText(four8Monthly)}.` : ''} Это рабочая конфигурация под 1С на 5-10 пользователей и базу данных до нескольких гигабайт.` : 'Это рабочая конфигурация под 1С на 5-10 пользователей и базу данных до нескольких гигабайт.',
          ['Сколько памяти нужно под задачу: ', { href: READ.ramHow.href, text: READ.ramHow.label }, '. Тарифы с 8 ГБ: ', LINKS.gb8, '.']] },
        { h2: ruFirst ? `В России 4 ядра стоят от ${price(ruFirst.priceRub)} в месяц` : 'Российские тарифы с 4 ядрами смотрите отдельно', paras: [
          ruFirst ? `Самый дешёвый тариф с четырьмя ядрами и размещением в России: ${planSentence(ruFirst, 'ru')}. Для 1С и баз с персональными данными россиян российская площадка нужна по 152-ФЗ.` : 'Российские тарифы с четырьмя ядрами появятся после сверки цен.',
          ['Все российские площадки: ', LINKS.ru, '.']] },
        { h2: 'Выделенные ядра стабильнее общих под постоянной нагрузкой', paras: [
          'vCPU в дешёвых тарифах обычно делится с соседями по физическому серверу: в пиковые часы производительность плавает. Для 1С и базы данных, которые нагружают процессор весь рабочий день, ищите в описании тарифа выделенные ядра и проверяйте сервер тестом производительности в первый день.',
          ['Проверить сервер до оплаты можно у провайдеров из подборки ', LINKS.test, '.']] },
        { h2: four8 ? `Год на 4 ядрах и 8 ГБ: от ${price(four8.priceRub * 12)}` : 'Годовой бюджет на 4 ядра', paras: [
          four8 ? `${planName(four8)}: ${price(four8.priceRub)} × 12 = ${price(four8.priceRub * 12)}${prepaid(four8) ? ', внести нужно сразу' : ''}.${four8Monthly && four8Monthly !== four8 ? ` С помесячной оплатой: ${planName(four8Monthly)}, ${price(four8Monthly.priceRub * 12)} за год.` : ''}` : 'Умножьте месячную цену на 12 и сравните с предоплатой за год.',
          ['Расчёт сервера под 1С на год: ', { href: READ.onec.href, text: READ.onec.label }, '.']] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS с 4 ядрами', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Сколько стоит VPS 4 ядра 8 ГБ', a: four8 ? `От ${priceText(four8)}: ${planName(four8)}.${four8Monthly && four8Monthly !== four8 ? ` Без предоплаты от ${priceText(four8Monthly)}.` : ''}` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Хватит ли 4 ядер для 1С', a: 'Для клиент-серверной 1С на 5-10 пользователей обычно да, если к ним 8 ГБ памяти и NVMe-диск. Для 10-20 пользователей закладывайте 6-8 ядер и 16 ГБ' },
        { q: 'Что выбрать: 4 ядра или больше памяти', a: 'Для базы данных и 1С сначала память, затем ядра. Для сборки проектов, обработки изображений и большого числа одновременных запросов сначала ядра' },
        { q: 'Есть ли VPS с 4 ядрами в России', a: ruFirst ? `Да, от ${price(ruFirst.priceRub)} в месяц: ${planName(ruFirst)}, ${ruFirst.ram} ГБ памяти и ${ruFirst.disk} ГБ ${ruFirst.diskType || 'диска'}` : 'Сейчас в базе нет российского тарифа с 4 ядрами со свежей ценой' },
      ],
      related: [LINKS.cpu2, LINKS.gb8, LINKS.gb16, LINKS.bitrix, LINKS.db, LINKS.hub],
      read: [READ.onec, READ.ramHow, READ.bitrix],
    };
  },
  's-zashchitoj-ot-ddos': () => {
    const c = base({ slug: 's-zashchitoj-ot-ddos', plans: ALL.filter((p) => withDdos(p) && p.priceRub <= 1500), highlight: (p) => p.ram >= 2, name: 'VPS с защитой от DDoS', h1: 'Дешёвый VPS с защитой от DDoS', campaign: 'cheap_ddos', crumb: 'Защита от DDoS' });
    const names = provNames(c.plans);
    const two = cheapestWith(c.plans, { ram: 2 });
    const ruFirst = c.plans.find(inRu);
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS с защитой от DDoS'),
      sections: [
        { h2: names.length ? `Защиту от DDoS в нашем каталоге отмечают ${names.length} ${plural(names.length, 'провайдер', 'провайдера', 'провайдеров')}` : 'Провайдеры с защитой от DDoS появятся после сверки', paras: [
          names.length ? `В таблице только тарифы провайдеров, у которых в профиле каталога отмечена защита от DDoS: ${names.join(', ')}. Объём фильтрации и что входит в цену, каждый провайдер описывает на своём сайте.` : 'В таблице только провайдеры, у которых в профиле каталога отмечена защита от DDoS.',
          ['Профили провайдеров: ', ...names.flatMap((n, i) => { const s = provSlugByName(c.plans, n); return [i ? ', ' : '', { href: `/provajdery/${s}/`, text: n }]; }), '.']] },
        { h2: 'Базовая защита отсекает сетевые атаки, но не атаки на сайт', paras: [
          'Включённая в тариф защита обычно фильтрует атаки на сетевом уровне: флуд пакетами, который забивает канал сервера. Атаки на уровне приложения, когда боты массово открывают страницы сайта или формы, она часто не ловит. Против них помогают CDN с веб-фильтром, ограничение частоты запросов на веб-сервере и капча на формах.',
          'Если проект уже атакуют, спросите у провайдера, какой объём атаки фильтруется в базовом тарифе и сколько стоит расширенная защита.'] },
        { h2: two ? `С 2 ГБ и защитой от DDoS сервер стоит от ${price(two.priceRub)} в месяц` : 'Сервер с 2 ГБ и защитой считайте по таблице', paras: [
          two ? `${planSentence(two)}. Двух гигабайт хватает сайту на WordPress, боту с базой данных и игровому серверу на несколько игроков: это задачи, которые атакуют чаще всего.` : 'Двух гигабайт хватает сайту на WordPress, боту с базой данных и небольшому игровому серверу.',
          ['Под задачу: ', LINKS.site, ', ', LINKS.game, ', ', LINKS.bot, '.']] },
        { h2: ruFirst ? `В России VPS с защитой от DDoS стоит от ${price(ruFirst.priceRub)} в месяц` : 'Российские тарифы с защитой смотрите отдельно', paras: [
          ruFirst ? `Самый дешёвый тариф с защитой и размещением в России: ${planSentence(ruFirst, 'ru')}.` : 'Российские тарифы с защитой появятся после сверки цен.',
          ['Все российские площадки: ', LINKS.ru, '.']] },
        { h2: 'Защита от DDoS не заменяет резервную копию', paras: [
          'Атака на канал останавливает сервер на время, а данные теряются при взломе, ошибке или аварии в дата-центре. Держите копию важных данных у второго провайдера или в отдельном хранилище: это стоит дешевле, чем сутки простоя без бэкапа.',
          ['Как сократить расходы на сервер без потери надёжности: ', { href: READ.save.href, text: READ.save.label }, '.']] },
        { h2: two ? `Год сервера с защитой: от ${price(two.priceRub * 12)}` : 'Годовой бюджет с защитой', paras: [
          two ? `${planName(two)}: ${price(two.priceRub)} × 12 = ${price(two.priceRub * 12)}${prepaid(two) ? ', внести нужно сразу' : ''}. Какой объём фильтрации входит в цену тарифа и сколько стоит расширенная защита, уточните на сайте провайдера.` : 'Умножьте месячную цену на 12 и добавьте стоимость расширенной защиты, если она нужна.',
          prepayPara(c)] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS с защитой от DDoS', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'У каких провайдеров защита от DDoS входит в цену VPS', a: names.length ? `В нашем каталоге со свежими ценами защиту отмечают: ${names.join(', ')}. Объём фильтрации смотрите на сайте провайдера` : 'Сейчас в каталоге нет таких провайдеров со свежими ценами' },
        { q: 'Защитит ли базовая защита от DDoS сайт', a: 'От сетевого флуда да, от атаки на уровне приложения не всегда. Для сайта добавьте CDN с веб-фильтром и ограничение частоты запросов на веб-сервере' },
        { q: 'Сколько стоит VPS с защитой от DDoS в России', a: ruFirst ? `От ${price(ruFirst.priceRub)} в месяц: ${planName(ruFirst)}, ${ruFirst.ram} ГБ памяти` : 'Сейчас в базе нет российского тарифа с защитой со свежей ценой' },
        { q: 'Нужна ли защита от DDoS игровому серверу', a: 'Да, игровые серверы атакуют чаще сайтов: соперники и недовольные игроки. Берите тариф, где защита включена в цену, и уточняйте у провайдера, фильтрует ли он игровой трафик по UDP' },
      ],
      related: [LINKS.game, LINKS.site, LINKS.gb2, LINKS.ru, LINKS.test, LINKS.hub],
      read: [READ.save, READ.choose, READ.stale],
    };
  },
  'v-moskve': () => {
    const c = base({ slug: 'v-moskve', plans: ALL.filter((p) => inMoscow(p) && p.priceRub <= 5000), highlight: (p) => p.ram >= 2, name: 'VPS в Москве', h1: 'Дешёвый VPS в Москве', campaign: 'cheap_msk', crumb: 'Москва' });
    const names = provNames(c.plans);
    const foreign = c.plans.filter((p) => p.currency && p.currency !== 'RUB');
    const two = cheapestWith(c.plans, { ram: 2 });
    const twoMonthly = cheapestWith(c.plans.filter((p) => !prepaid(p)), { ram: 2 });
    const four = cheapestWith(c.plans, { ram: 4, cpu: 2 });
    // Цикл 21.12.2026, план 384 (25.12): свой отбор под задачу с причиной и кнопкой провайдера,
    // абзац-ответ под «самый дешёвый vps в россии». Места считаются из каталога при сборке
    const ruFirst = ALL.find(inRu);
    const used = new Set();
    const pick = (label, why, test) => {
      const cands = c.plans.filter((p) => !used.has(p.id) && test(p));
      if (!cands.length) return null;
      const fresh = cands.find((p) => ![...used].some((id) => c.plans.find((x) => x.id === id)?.providerSlug === p.providerSlug));
      const plan = fresh && fresh.priceRub <= cands[0].priceRub * 1.5 ? fresh : cands[0];
      used.add(plan.id);
      return { label, why: typeof why === 'function' ? why(plan) : why, plan };
    };
    const twPromo = promoFor('timeweb');
    const picks = [
      pick('Дешевле всех в Москве', 'Самый низкий счёт за сервер с московской площадкой: бот, лендинг или тестовый стенд на 1-2 ГБ памяти', () => true),
      pick('Сайт на CMS, оплата в рублях', 'Сайт на WordPress или Битрикс с кэшем: 2 ГБ памяти, цена в рублях не зависит от курса', (p) => p.ram >= 2 && isRub(p)),
      pick('1С и Битрикс на 1-3 пользователя', 'Файловая база или небольшой Битрикс24: 2 ядра и 4 ГБ памяти, данные остаются в России', (p) => p.cpu >= 2 && p.ram >= 4 && isRub(p)),
      pick('Персональные данные, город указан в тарифе', 'База с персональными данными по 152-ФЗ: площадка именно в Москве записана в тарифе, счёт в рублях', (p) => p.location === 'Москва' && p.ram >= 2 && isRub(p)),
      twPromo ? pick(`С промокодом ${twPromo.code}`, `Почасовая оплата и ${twPromo.short} по промокоду ${twPromo.code}, срок до ${dmy(twPromo.validUntil)}`, (p) => p.providerSlug === 'timeweb') : null,
    ].filter(Boolean);
    const leadText = c.first
      ? `Самый дешёвый VPS в России сейчас ${planName(ruFirst)} за ${priceText(ruFirst)}, а с площадкой именно в Москве ${planSentence(c.first)}, цены проверены ${dmy(c.checked)}. ` +
        `Ниже ${tarifov(c.plans.length)} от ${provs(c.provCount)} в Москве, сначала самые дешёвые, и наш отбор под сайт, 1С и персональные данные с ценой за год.`
      : leadOf(c, 'Самый дешёвый VPS с размещением в Москве');
    return {
      ...c,
      picks,
      picksH2: 'Какой московский тариф брать под задачу',
      lead: leadText,
      sections: [
        { h2: 'Сервер в Москве даёт самую низкую задержку для аудитории в центре России', paras: [
          'Через московские точки обмена трафиком проходит большая часть российского интернета, поэтому сервер в Москве быстро отвечает пользователям по всей европейской части страны. Для сайта, магазина, 1С и бота с клиентами в России это площадка с минимальной задержкой.',
          ['Все российские площадки, включая Санкт-Петербург и Новосибирск: ', LINKS.ru, '.']] },
        { h2: names.length ? `Тарифы с площадкой в Москве в нашем каталоге у ${names.join(', ')}` : 'Московские тарифы появятся после сверки', paras: [
          'В таблице тарифы, у которых Москва указана в локации. У части провайдеров город выбирают при заказе: Москва или Санкт-Петербург, цена от этого не меняется. Провайдеры, у которых город дата-центра не указан в тарифе, сюда не попали.',
          ['Профили провайдеров: ', ...names.flatMap((n, i) => { const s = provSlugByName(c.plans, n); return [i ? ', ' : '', { href: `/provajdery/${s}/`, text: n }]; }), '.']] },
        { h2: two ? `С 2 ГБ памяти в Москве сервер стоит от ${price(two.priceRub)} в месяц` : 'Сервер с 2 ГБ в Москве считайте по таблице', paras: [
          two ? `${planSentence(two)}.${twoMonthly && twoMonthly !== two ? ` Без предоплаты: ${planName(twoMonthly)} за ${priceText(twoMonthly)}.` : ''} Двух гигабайт хватает сайту на WordPress и боту с базой данных.` : 'Двух гигабайт хватает сайту на WordPress и боту с базой данных.',
          four ? `Под 1С или интернет-магазин (2 ядра, 4 ГБ): ${planName(four)} за ${priceText(four)}.` : 'Под 1С или интернет-магазин нужны 2 ядра и 4 ГБ памяти.',
          ['Под задачу: ', LINKS.site, ', ', LINKS.bitrix, ', ', LINKS.shop, '.']] },
        { h2: 'Персональные данные россиян можно хранить на московском сервере', paras: [
          'По 152-ФЗ первичная запись и хранение персональных данных граждан России должны идти в базе на территории России. Сервер в Москве закрывает это требование, а российский провайдер выставит юрлицу счёт и закрывающие документы.',
          ['Разбор требований: ', { href: READ.pd.href, text: READ.pd.label }, '.']] },
        { h2: foreign.length ? `${foreign.length} из ${tarifov(c.plans.length)} в таблице ${foreign.length % 10 === 1 && foreign.length % 100 !== 11 ? 'считается' : 'считаются'} в валюте` : 'Все московские тарифы в таблице считаются в рублях', paras: [
          foreign.length ? `${foreign.length === 1 ? 'Его цена' : 'Цена у них'} пересчитана в рубли по курсу ЦБ на дату сверки, поэтому сумма к оплате меняется вместе с курсом. Остальные ${tarifov(c.plans.length - foreign.length)} считаются в рублях, курс на них не влияет.` : 'Курс на сумму в счёте не влияет, бюджет на год считается простым умножением.',
          ['Как курс меняет бюджет: ', { href: READ.rate.href, text: READ.rate.label }, '.']] },
        { h2: two ? `Год сервера с 2 ГБ в Москве: от ${price(two.priceRub * 12)}` : 'Годовой бюджет на сервер в Москве', paras: [
          two ? `${planName(two)}: ${price(two.priceRub)} × 12 = ${price(two.priceRub * 12)}${prepaid(two) ? ', внести нужно сразу' : ''}.${four ? ` Сервер под 1С: ${planName(four)}, ${price(four.priceRub * 12)} за год.` : ''}` : 'Умножьте месячную цену на 12 и сравните с предоплатой за год.',
          prepayPara(c)] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS в Москве', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Какой самый дешёвый VPS в России', a: ruFirst ? `На ${dmy(c.checked)}: ${planSentence(ruFirst)}. В Москве от ${c.first ? priceText(c.first) : 'цены по таблице'}${c.first ? `, ${planName(c.first)}` : ''}` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Какие провайдеры дают VPS в Москве', a: names.length ? `В нашем каталоге со свежими ценами: ${names.join(', ')}` : 'Сейчас в каталоге нет таких тарифов со свежими ценами' },
        { q: 'Сколько стоит VPS в Москве с 2 ГБ памяти', a: two ? `От ${priceText(two)}: ${planName(two)}` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Москва или Санкт-Петербург: где брать сервер', a: 'Для аудитории в центральной России разница в задержке минимальна, обе площадки подходят. Выбирайте по цене и набору услуг провайдера, а не по городу' },
        { q: 'Подходит ли сервер в Москве для 1С', a: four ? `Да. Под 1С на 1-3 пользователя нужны 2 ядра и 4 ГБ: в Москве от ${priceText(four)}, ${planName(four)}` : 'Да, под 1С на 1-3 пользователя нужны 2 ядра и 4 ГБ памяти' },
      ],
      related: [LINKS.ru, LINKS.spb, LINKS.gb2, LINKS.gb4, LINKS.bitrix, LINKS.site, LINKS.hub],
      read: [READ.pd, READ.onec, READ.wp],
    };
  },
  /* ---------- волна посадочных 09.12.2026 ---------- */
  'v-sankt-peterburge': () => {
    const c = base({ slug: 'v-sankt-peterburge', plans: ALL.filter((p) => inSpb(p) && p.priceRub <= 5000), highlight: (p) => p.ram >= 2, name: 'VPS в Санкт-Петербурге', h1: 'Дешёвый VPS в Санкт-Петербурге', campaign: 'cheap_spb', crumb: 'Санкт-Петербург' });
    const names = provNames(c.plans);
    const two = cheapestWith(c.plans, { ram: 2 });
    const four = cheapestWith(c.plans, { ram: 4, cpu: 2 });
    const choice = c.plans.filter((p) => /Москва или/.test(p.location || ''));
    const testProvs = provNames(c.plans.filter(withTest));
    const hourlyProvs = provNames(c.plans.filter(hourly));
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS с площадкой в Санкт-Петербурге'),
      sections: [
        { h2: 'Сервер в Петербурге даёт низкую задержку для северо-запада и всей европейской части России', paras: [
          'Петербург связан с Москвой и Европой короткими магистралями, поэтому сервер здесь отвечает пользователям по всей европейской части страны почти так же быстро, как московский. Для сайта, интернет-магазина, 1С и бота с аудиторией в России это равноценная площадка, а для северо-запада ближайшая.',
          ['Все российские площадки: ', LINKS.ru, '. Москва отдельно: ', LINKS.msk, '.']] },
        { h2: names.length ? `Тарифы с площадкой в Петербурге в нашем каталоге у ${names.join(', ')}` : 'Петербургские тарифы появятся после сверки', paras: [
          `В таблице тарифы, у которых Санкт-Петербург указан в локации.${choice.length ? ` У ${provNames(choice).join(', ')} город выбирают при заказе: Москва или Петербург, цена от этого не меняется.` : ''} Провайдеры, у которых город дата-центра не указан в тарифе, сюда не попали.`,
          ['Профили провайдеров: ', ...provLinks(c.plans, names), '.']] },
        { h2: two ? `С 2 ГБ памяти в Петербурге сервер стоит от ${price(two.priceRub)} в месяц` : 'Сервер с 2 ГБ в Петербурге считайте по таблице', paras: [
          two ? `${planSentence(two)}. Двух гигабайт хватает сайту на WordPress и боту с базой данных.` : 'Двух гигабайт хватает сайту на WordPress и боту с базой данных.',
          four ? `Под 1С или интернет-магазин (2 ядра, 4 ГБ): ${planName(four)} за ${priceText(four)}.` : 'Под 1С или интернет-магазин нужны 2 ядра и 4 ГБ памяти.',
          ['Под задачу: ', LINKS.site, ', ', LINKS.bitrix, ', ', LINKS.bot, '.']] },
        { h2: hourlyProvs.length ? `Оплату по часам здесь берут ${hourlyProvs.join(', ')}` : 'Оплата в Петербурге помесячная', paras: [
          hourlyProvs.length ? `У ${hourlyProvs.join(', ')} деньги списываются за часы работы сервера: его можно поднять на вечер под тест и удалить, заплатив только за это время.${testProvs.length ? ` Бесплатный тестовый период в профиле отмечен у ${testProvs.join(', ')}.` : ''}` : 'Сравнивайте месячную цену и срок оплаты в подписи под ценой.',
          ['Все провайдеры с почасовой оплатой: ', LINKS.hourly, '. С тестом: ', LINKS.test, '.']] },
        { h2: 'Персональные данные россиян можно хранить на петербургском сервере', paras: [
          'По 152-ФЗ первичная запись и хранение персональных данных граждан России должны идти в базе на территории России. Сервер в Петербурге закрывает это требование, а российский провайдер выставит юрлицу счёт и закрывающие документы.',
          ['Разбор требований: ', { href: READ.pd.href, text: READ.pd.label }, '.']] },
        { h2: two ? `Год сервера с 2 ГБ в Петербурге: от ${price(two.priceRub * 12)}` : 'Годовой бюджет на сервер в Петербурге', paras: [
          two ? `${planName(two)}: ${price(two.priceRub)} × 12 = ${price(two.priceRub * 12)}${prepaid(two) ? ', внести нужно сразу' : ''}.${four && four !== two ? ` Сервер под 1С: ${planName(four)}, ${price(four.priceRub * 12)} за год.` : ''} ${fxNote(c)}` : 'Умножьте месячную цену на 12 и сравните с предоплатой за год.',
          ['Как снизить счёт без потери надёжности: ', { href: READ.save.href, text: READ.save.label }, '.']] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS в Санкт-Петербурге', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Какие провайдеры дают VPS в Санкт-Петербурге', a: names.length ? `В нашем каталоге со свежими ценами: ${names.join(', ')}` : 'Сейчас в каталоге нет таких тарифов со свежими ценами' },
        { q: 'Сколько стоит VPS в Петербурге с 2 ГБ памяти', a: two ? `От ${priceText(two)}: ${planName(two)}` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Петербург или Москва: где брать сервер', a: 'Для аудитории в европейской части России разница в задержке минимальна, обе площадки подходят. Для северо-запада и Финляндии ближе Петербург. Выбирайте по цене и набору услуг провайдера' },
        { q: 'Подходит ли сервер в Петербурге для 1С', a: four ? `Да. Под 1С на 1-3 пользователя нужны 2 ядра и 4 ГБ: в Петербурге от ${priceText(four)}, ${planName(four)}` : 'Да, под 1С на 1-3 пользователя нужны 2 ядра и 4 ГБ памяти' },
      ],
      related: [LINKS.msk, LINKS.ru, LINKS.gb2, LINKS.gb4, LINKS.hourly, LINKS.fi, LINKS.hub],
      read: [READ.pd, READ.onec, READ.wp],
    };
  },
  'v-finlyandii': () => {
    const c = base({ slug: 'v-finlyandii', plans: ALL.filter((p) => inFinland(p) && p.priceRub <= 4000), highlight: (p) => p.ram >= 2, name: 'VPS в Финляндии', h1: 'Дешёвый VPS в Финляндии', campaign: 'cheap_fi', crumb: 'Финляндия' });
    const names = provNames(c.plans);
    const mir = mirOf(c.plans);
    const two = cheapestWith(c.plans, { ram: 2 });
    const four = cheapestWith(c.plans, { ram: 4, cpu: 2 });
    const choice = provNames(c.plans.filter((p) => /,|или/.test(p.location || '')));
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS с размещением в Финляндии'),
      sections: [
        { h2: 'Финляндия ближайшая к России европейская площадка', paras: [
          'Хельсинки находится в нескольких сотнях километров от Петербурга, поэтому из северо-запада и Москвы задержка до финского сервера ниже, чем до Франкфурта или Амстердама. Его берут под сайт и API для клиентов в Европе и России одновременно, под резервную копию вне России и под доступ к зарубежным сервисам.',
          ['Все европейские тарифы: ', LINKS.eu, '. Германия отдельно: ', LINKS.de, '.']] },
        { h2: names.length ? `Финляндию в нашем каталоге дают ${names.join(', ')}` : 'Финские тарифы появятся после сверки', paras: [
          `В таблице тарифы, у которых Финляндия или Хельсинки есть в списке локаций.${choice.length ? ` У ${choice.join(', ')} страну выбирают при заказе из нескольких, цена тарифа от выбора не меняется.` : ''}`,
          ['Профили провайдеров: ', ...provLinks(c.plans, names), '.']] },
        { h2: two ? `С 2 ГБ памяти в Финляндии сервер стоит от ${price(two.priceRub)} в месяц` : 'Сервер с 2 ГБ в Финляндии считайте по таблице', paras: [
          two ? `${planSentence(two)}. Двух гигабайт хватает сайту, боту и VPN-шлюзу для команды.` : 'Двух гигабайт хватает сайту, боту и VPN-шлюзу для команды.',
          four ? `С 2 ядрами и 4 ГБ: ${planName(four)} за ${priceText(four)}.` : 'Под магазин или базу данных берите 2 ядра и 4 ГБ памяти.',
          ['Под задачу: ', LINKS.bot, ', ', LINKS.site, ', ', LINKS.dev, '.']] },
        { h2: mir.length ? `Картой МИР здесь можно оплатить ${mir.join(', ')}` : 'Способ оплаты проверьте до заказа', paras: [
          `${fxNote(c)} Зарубежные провайдеры карты российских банков обычно не принимают, российские провайдеры с европейскими площадками принимают карту МИР и СБП.`,
          ['Подробнее: ', { href: '/vps-s-oplatoj/kartoj-mir/', text: 'VPS с оплатой картой МИР' }, ', ', LINKS.rubAbroad, '.']] },
        { h2: 'Персональные данные россиян держите в России', paras: [
          'По 152-ФЗ первичная запись и хранение персональных данных граждан России должны идти в базе на территории России. Финский сервер подходит для сайта, кэша, VPN и вычислений, а базу клиентов держите на российской площадке.',
          ['Разбор требований: ', { href: READ.pd.href, text: READ.pd.label }, '. Петербург рядом: ', LINKS.spb, '.']] },
        { h2: two ? `Год сервера с 2 ГБ в Финляндии: от ${price(two.priceRub * 12)}` : 'Годовой бюджет считайте с запасом на курс', paras: [
          two ? `${planName(two)}: ${price(two.priceRub)} × 12 = ${price(two.priceRub * 12)}${prepaid(two) ? ', внести нужно сразу' : ''}.${!isRub(two) ? ` Цена в ${two.currency}: при росте курса на 10% год обойдётся в ${price(two.priceRub * 12 * 1.1)}.` : ' Цена в рублях, курс на неё не влияет.'}` : 'Умножьте месячную цену на 12 и добавьте 10% запаса на курс для тарифов в валюте.',
          ['Как курс меняет бюджет: ', { href: READ.rate.href, text: READ.rate.label }, '.']] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS в Финляндии', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Какие провайдеры дают VPS в Финляндии', a: names.length ? `В нашем каталоге со свежими ценами: ${names.join(', ')}` : 'Сейчас в каталоге нет таких тарифов со свежими ценами' },
        { q: 'Можно ли оплатить VPS в Финляндии картой МИР', a: mir.length ? `Да, в этой таблице картой МИР можно оплатить ${mir.join(', ')}` : 'Зарубежные провайдеры российские карты обычно не принимают' },
        { q: 'Сколько стоит VPS в Финляндии с 2 ГБ памяти', a: two ? `От ${priceText(two)}: ${planName(two)}` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Финляндия или Германия: где брать сервер', a: 'Для аудитории в России и на северо-западе ближе Финляндия. Для клиентов по всей Европе удобнее Франкфурт с крупной точкой обмена трафиком. Сравните цены обеих стран в таблицах' },
      ],
      related: [LINKS.de, LINKS.pl, LINKS.eu, LINKS.spb, LINKS.rubAbroad, LINKS.hub],
      read: [READ.rate, READ.pd, READ.fornex],
    };
  },
  'v-polshe': () => {
    const c = base({ slug: 'v-polshe', plans: ALL.filter((p) => inPoland(p) && p.priceRub <= 6000), highlight: (p) => p.ram >= 2, name: 'VPS в Польше', h1: 'Дешёвый VPS в Польше', campaign: 'cheap_pl', crumb: 'Польша' });
    const names = provNames(c.plans);
    const mir = mirOf(c.plans);
    const two = cheapestWith(c.plans, { ram: 2 });
    const four = cheapestWith(c.plans, { ram: 4, cpu: 2 });
    const eight = cheapestWith(c.plans, { ram: 8 });
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS с размещением в Польше'),
      sections: [
        { h2: 'Варшава даёт короткий путь и в Россию, и в Центральную Европу', paras: [
          'Польская площадка находится между Россией и Германией: из Москвы задержка до Варшавы обычно ниже, чем до Франкфурта, а клиенты в Польше, Чехии и Прибалтике получают ответ почти как от локального сервера. Его берут под сайт и магазин с аудиторией в Восточной Европе, VPN-шлюз и зеркало проекта вне России.',
          ['Все европейские тарифы: ', LINKS.eu, '. Соседние страны: ', LINKS.de, ', ', LINKS.fi, '.']] },
        { h2: names.length ? `Польшу в нашем каталоге дают ${names.join(', ')}` : 'Польские тарифы появятся после сверки', paras: [
          'В таблице тарифы, у которых Польша или Варшава есть в списке локаций. У части провайдеров страну выбирают при заказе из нескольких европейских, цена тарифа от выбора не меняется.',
          ['Профили провайдеров: ', ...provLinks(c.plans, names), '.']] },
        { h2: two ? `С 2 ГБ памяти в Польше сервер стоит от ${price(two.priceRub)} в месяц` : 'Сервер с 2 ГБ в Польше считайте по таблице', paras: [
          two ? `${planSentence(two)}. Двух гигабайт хватает сайту, боту и VPN для небольшой команды.` : 'Двух гигабайт хватает сайту, боту и VPN для небольшой команды.',
          four ? `С 2 ядрами и 4 ГБ: ${planName(four)} за ${priceText(four)}.${eight && eight !== four ? ` С 8 ГБ: ${planName(eight)} за ${priceText(eight)}.` : ''}` : 'Под магазин или базу данных берите 2 ядра и 4 ГБ памяти.',
          ['Под задачу: ', LINKS.site, ', ', LINKS.shop, ', ', LINKS.bot, '.']] },
        { h2: mir.length ? `Картой МИР здесь можно оплатить ${mir.join(', ')}` : 'Способ оплаты проверьте до заказа', paras: [
          `${fxNote(c)}`,
          ['Подробнее: ', { href: '/vps-s-oplatoj/kartoj-mir/', text: 'VPS с оплатой картой МИР' }, ', ', { href: '/vps-s-oplatoj/kriptovalyutoj/', text: 'VPS с оплатой криптовалютой' }, '.']] },
        { h2: 'Персональные данные россиян держите в России', paras: [
          'По 152-ФЗ первичная запись и хранение персональных данных граждан России должны идти в базе на территории России. Польский сервер подходит для сайта, кэша, VPN и вычислений, а базу клиентов держите на российской площадке.',
          ['Разбор требований: ', { href: READ.pd.href, text: READ.pd.label }, '. Российские тарифы: ', LINKS.ru, '.']] },
        { h2: two ? `Год сервера с 2 ГБ в Польше: от ${price(two.priceRub * 12)}` : 'Годовой бюджет считайте с запасом на курс', paras: [
          two ? `${planName(two)}: ${price(two.priceRub)} × 12 = ${price(two.priceRub * 12)}${prepaid(two) ? ', внести нужно сразу' : ''}.${!isRub(two) ? ` Цена в ${two.currency}: при росте курса на 10% год обойдётся в ${price(two.priceRub * 12 * 1.1)}.` : ' Цена в рублях, курс на неё не влияет.'}` : 'Умножьте месячную цену на 12 и добавьте 10% запаса на курс для тарифов в валюте.',
          prepayPara(c)] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS в Польше', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Какие провайдеры дают VPS в Польше', a: names.length ? `В нашем каталоге со свежими ценами: ${names.join(', ')}` : 'Сейчас в каталоге нет таких тарифов со свежими ценами' },
        { q: 'Можно ли оплатить VPS в Польше картой МИР', a: mir.length ? `Да, в этой таблице картой МИР можно оплатить ${mir.join(', ')}` : 'Зарубежные провайдеры российские карты обычно не принимают' },
        { q: 'Сколько стоит VPS в Польше с 4 ГБ памяти', a: four ? `От ${priceText(four)}: ${planName(four)}` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Польша или Германия: где брать сервер', a: 'Для аудитории в России и Восточной Европе ближе Польша. Для клиентов по всей Европе удобнее Франкфурт. Сравните цены обеих стран в таблицах' },
      ],
      related: [LINKS.de, LINKS.fi, LINKS.eu, LINKS.rubAbroad, LINKS.gb2, LINKS.hub],
      read: [READ.rate, READ.pd, READ.choose],
    };
  },
  'za-rubezhom-v-rublyah': () => {
    const c = base({ slug: 'za-rubezhom-v-rublyah', plans: ALL.filter((p) => p.geo !== 'ru' && isRub(p) && p.priceRub <= 6000), highlight: (p) => p.ram >= 2, name: 'Зарубежный VPS в рублях', h1: 'Дешёвый зарубежный VPS с оплатой в рублях', campaign: 'cheap_abroad_rub', crumb: 'За рубежом в рублях' });
    const names = provNames(c.plans);
    const mir = mirOf(c.plans);
    const places = [...new Set(c.plans.map((p) => placeOf(p)).filter(Boolean))];
    const two = cheapestWith(c.plans, { ram: 2 });
    const four = cheapestWith(c.plans, { ram: 4, cpu: 2 });
    const fxAll = ALL.filter((p) => p.geo !== 'ru' && !isRub(p));
    const fxTwo = cheapestWith(fxAll, { ram: 2 });
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый зарубежный VPS с ценой в рублях'),
      sections: [
        { h2: 'Цена в рублях не меняется вместе с курсом', paras: [
          'У зарубежных провайдеров цена в долларах или евро, и сумма к оплате в рублях растёт вместе с курсом. Российские провайдеры с площадками в Европе, США и Казахстане выставляют за такой сервер счёт в рублях: бюджет на год известен заранее, юрлицу выдают закрывающие документы.',
          ['Как курс меняет бюджет на зарубежный сервер: ', { href: READ.rate.href, text: READ.rate.label }, '.']] },
        { h2: names.length ? `Зарубежные серверы в рублях в нашем каталоге продают ${names.join(', ')}` : 'Рублёвые зарубежные тарифы появятся после сверки', paras: [
          places.length ? `Площадки в таблице: ${places.slice(0, 8).join('; ')}. Где страну выбирают при заказе из нескольких, цена от выбора не меняется.` : 'Площадку выбирают при заказе.',
          ['Профили провайдеров: ', ...provLinks(c.plans, names), '.']] },
        { h2: mir.length ? `Картой МИР и по СБП здесь платят у ${mir.join(', ')}` : 'Способ оплаты проверьте до заказа', paras: [
          'Зарубежные провайдеры карты российских банков обычно не принимают, приходится платить криптовалютой или через посредников с комиссией. У провайдеров из этой таблицы оплата идёт российской картой, по СБП или счётом для юрлица.',
          ['Подробнее: ', { href: '/vps-s-oplatoj/kartoj-mir/', text: 'VPS с оплатой картой МИР' }, ', ', { href: '/vps-s-oplatoj/sbp/', text: 'VPS с оплатой по СБП' }, '.']] },
        { h2: two ? `С 2 ГБ памяти за рубежом в рублях от ${price(two.priceRub)} в месяц` : 'Сервер с 2 ГБ считайте по таблице', paras: [
          two ? `${planSentence(two)}.${four && four !== two ? ` С 2 ядрами и 4 ГБ: ${planName(four)} за ${priceText(four)}.` : ''}` : 'Двух гигабайт хватает сайту, боту и VPN для команды.',
          fxTwo ? `Для сравнения, самый дешёвый зарубежный тариф с 2 ГБ в валюте: ${planName(fxTwo)} за ${priceText(fxTwo)} по курсу на дату сверки. Он может быть дешевле, но сумма будет меняться каждый месяц.` : '',
          ['Все европейские тарифы: ', LINKS.eu, '.']].filter(Boolean) },
        { h2: 'Зарубежный сервер в рублях берут под VPN, зарубежные API и европейских клиентов', paras: [
          'Типичные задачи: VPN-шлюз для команды, бот или интеграция с зарубежными API, сайт для клиентов в Европе, резервная копия проекта вне России. Персональные данные россиян по 152-ФЗ при этом храните в базе на российской площадке.',
          ['По странам: ', LINKS.de, ', ', LINKS.fi, ', ', LINKS.pl, '.']] },
        { h2: two ? `Год зарубежного сервера с 2 ГБ: ${price(two.priceRub * 12)} без поправки на курс` : 'Годовой бюджет в рублях считается умножением', paras: [
          two ? `${planName(two)}: ${price(two.priceRub)} × 12 = ${price(two.priceRub * 12)}${prepaid(two) ? ', внести нужно сразу' : ''}.${fxTwo ? ` У тарифа в валюте ${planName(fxTwo)} год сегодня стоит ${price(fxTwo.priceRub * 12)}, при росте курса на 10% выйдет ${price(fxTwo.priceRub * 12 * 1.1)}.` : ''}` : 'Умножьте месячную цену на 12: курс на рублёвый тариф не влияет.',
          ['Что с НДС для юрлица: ', { href: '/novosti/nds-na-arendu-servera-chto-platit-yurlico/', text: 'НДС на аренду сервера' }, '.']] },
      ],
      faq: [
        { q: 'Какой самый дешёвый зарубежный VPS с оплатой в рублях', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Какие провайдеры продают зарубежный VPS в рублях', a: names.length ? `В нашем каталоге со свежими ценами: ${names.join(', ')}` : 'Сейчас в каталоге нет таких тарифов со свежими ценами' },
        { q: 'Можно ли оплатить зарубежный VPS картой МИР', a: mir.length ? `Да, у ${mir.join(', ')}: это российские провайдеры с площадками за рубежом, цена в рублях` : 'Зарубежные провайдеры российские карты обычно не принимают' },
        { q: 'Что дешевле: зарубежный VPS в рублях или в валюте', a: two && fxTwo ? `На 2 ГБ: ${planName(two)} за ${priceText(two)} в рублях против ${planName(fxTwo)} за ${priceText(fxTwo)} в валюте по курсу на дату сверки. Валютная цена меняется с курсом` : 'Сравните тарифы в таблице и добавьте 10% запаса на курс к валютной цене' },
        { q: 'Можно ли хранить персональные данные на зарубежном сервере', a: 'Данные граждан России по 152-ФЗ нужно первично записывать и хранить в базе в России. Зарубежный сервер используйте для сайта, кэша, VPN и вычислений' },
      ],
      related: [LINKS.eu, LINKS.de, LINKS.fi, LINKS.pl, LINKS.r1000, LINKS.hub],
      read: [READ.rate, READ.pd, READ.choose],
    };
  },
  's-bolshim-diskom': () => {
    const c = base({ slug: 's-bolshim-diskom', plans: ALL.filter((p) => p.disk >= 100 && p.priceRub <= 7000), highlight: (p) => p.disk >= 200, name: 'VPS с большим диском', h1: 'Дешёвый VPS с большим диском', campaign: 'cheap_disk', crumb: 'Большой диск' });
    const perGb = [...c.plans].sort((a, b) => a.priceRub / a.disk - b.priceRub / b.disk)[0] || null;
    const big = cheapestWith(c.plans.filter((p) => p.disk >= 200));
    const ruFirst = c.plans.find(inRu);
    const nvmeFirst = c.plans.find((p) => p.diskType === 'NVMe');
    const rubGb = (p) => (p.priceRub / p.disk).toFixed(1).replace('.', ',');
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS с диском от 100 ГБ'),
      sections: [
        { h2: 'Диск от 100 ГБ нужен под файлы, бэкапы, медиа и базы с историей', paras: [
          'Базовые тарифы дают 10-40 ГБ, этого хватает системе и сайту. Больше нужно, когда на сервере лежат загрузки пользователей, фото и видео, резервные копии других серверов, логи за год, база данных с историей заказов или облако для команды. В таблице тарифы с диском от 100 ГБ, жирным выделены тарифы от 200 ГБ.',
          ['Под задачу: ', LINKS.db, ', ', LINKS.shop, ', ', LINKS.dev, '.']] },
        { h2: perGb ? `Гигабайт диска дешевле всего у ${planName(perGb)}: ${rubGb(perGb)} ₽ в месяц` : 'Цену гигабайта считайте по таблице', paras: [
          perGb ? `${planSentence(perGb)}, это ${rubGb(perGb)} ₽ за гигабайт диска в месяц. Сравнивайте цену гигабайта, а не тарифа целиком: к большому диску часто идут лишние ядра и память, за которые вы тоже платите.` : 'Делите цену тарифа на объём диска и сравнивайте цену гигабайта.',
          prepayPara(c)] },
        { h2: big ? `Диск от 200 ГБ стоит от ${price(big.priceRub)} в месяц` : 'Тарифы с диском от 200 ГБ появятся после сверки', paras: [
          big ? `${planSentence(big)}. Такого объёма хватает архиву фото небольшого магазина, бэкапам нескольких серверов и файловому хранилищу команды.` : 'Сравнивайте объём, тип диска и цену в таблице.',
          'Если нужен только объём под файлы без вычислений, S3-хранилище обычно выходит дешевле за гигабайт, чем VPS с большим диском: сервер оставьте небольшим, а файлы держите в хранилище.'] },
        { h2: nvmeFirst ? `NVMe-диск от 100 ГБ стоит от ${price(nvmeFirst.priceRub)} в месяц` : 'NVMe быстрее SSD на базе данных', paras: [
          nvmeFirst ? `${planSentence(nvmeFirst)}. NVMe заметно быстрее SATA SSD на базе данных и при большом числе мелких файлов, для архива и бэкапов разница почти не ощущается.` : 'NVMe заметно быстрее SATA SSD на базе данных, для архива и бэкапов разница почти не ощущается.',
          ['Когда разница заметна: ', { href: READ.nvme.href, text: READ.nvme.label }, '. Все NVMe-тарифы: ', LINKS.nvme, '.']] },
        { h2: ruFirst ? `В России диск от 100 ГБ стоит от ${price(ruFirst.priceRub)} в месяц` : 'Российские тарифы с большим диском смотрите отдельно', paras: [
          ruFirst ? `Самый дешёвый тариф с размещением в России: ${planSentence(ruFirst, 'ru')}. Файлы с персональными данными россиян по 152-ФЗ храните на российской площадке.` : 'Российские тарифы с большим диском появятся после сверки цен.',
          ['Все российские площадки: ', LINKS.ru, '.']] },
        { h2: big ? `Год сервера с диском от 200 ГБ: от ${price(big.priceRub * 12)}` : 'Годовой бюджет на сервер с большим диском', paras: [
          big ? `${planName(big)}: ${price(big.priceRub)} × 12 = ${price(big.priceRub * 12)}${prepaid(big) ? ', внести нужно сразу' : ''}. Заложите и копию у второго провайдера: потеря диска без бэкапа обходится дороже года аренды.` : 'Умножьте месячную цену на 12 и добавьте копию у второго провайдера.',
          ['Как сократить расходы на сервер: ', { href: READ.save.href, text: READ.save.label }, '.']] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS с большим диском', a: c.first ? `На ${dmy(c.checked)} с диском от 100 ГБ: ${planSentence(c.first)}.` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Сколько стоит VPS с диском 200 ГБ', a: big ? `От ${priceText(big)}: ${planName(big)}, ${big.disk} ГБ ${big.diskType || 'диска'}` : 'Сейчас нет такого тарифа со свежей ценой' },
        { q: 'Где дешевле гигабайт диска на VPS', a: perGb ? `У ${planName(perGb)}: ${rubGb(perGb)} ₽ за гигабайт в месяц при диске ${perGb.disk} ГБ` : 'Делите цену тарифа на объём диска и сравнивайте' },
        { q: 'Что выгоднее для файлов: VPS с большим диском или S3', a: 'Для хранения файлов без вычислений обычно выгоднее S3-хранилище: гигабайт там дешевле. VPS с большим диском нужен, когда файлы обрабатываются на сервере, например база данных или медиа, которое сервер сжимает' },
        { q: 'Можно ли увеличить диск VPS позже', a: 'У большинства облачных провайдеров да: диск расширяют в панели, иногда с перезагрузкой. Уменьшить диск обычно нельзя, поэтому начинайте с нужного объёма плюс запас' },
      ],
      related: [LINKS.nvme, LINKS.gb8, LINKS.gb16, LINKS.db, LINKS.ru, LINKS.hub],
      read: [READ.nvme, READ.save, READ.cost],
    };
  },
  obzor: () => {
    const c = base({ slug: '', plans: ALL.slice(0, 30), name: 'Самые дешёвые VPS', h1: 'Самые дешёвые VPS', campaign: 'cheap_hub', crumb: null });
    return {
      ...c,
      lead: leadOf(c, 'Самый дешёвый VPS в базе'),
      sections: [
        { h2: 'Выберите бюджет или объём памяти', paras: [
          ['По бюджету: ', LINKS.r300, ', ', LINKS.r500, ', ', LINKS.r1000, '. По памяти: ', LINKS.gb1, ', ', LINKS.gb2, ', ', LINKS.gb4, ', ', LINKS.gb8, ', ', LINKS.gb16, '. По ядрам: ', LINKS.cpu2, ', ', LINKS.cpu4, '.'],
          ['По условиям: ', LINKS.nvme, ', ', LINKS.hourly, ', ', LINKS.monthly, ', ', LINKS.test, ', ', LINKS.ddos, '. По городу и стране: ', LINKS.msk, ', ', LINKS.spb, ', ', LINKS.de, ', ', LINKS.fi, ', ', LINKS.pl, ', ', LINKS.rubAbroad, '. По диску: ', LINKS.disk, '.'],
          ['Если аудитория в России, а данные должны храниться в стране, начните с подборки ', { href: LINKS.msk.href, text: 'дешёвый VPS в Москве' }, ': там отбор тарифов под сайт, 1С и персональные данные с ценой за год.']] },
        { h2: 'Самая низкая цена не всегда самая выгодная', paras: [
          prepayPara(c),
          ['Перед выбором проверьте, где стоит сервер и чем его можно оплатить: зарубежные провайдеры обычно не принимают карты российских банков. Подробнее: ', { href: '/vps-s-oplatoj/kartoj-mir/', text: 'VPS с оплатой картой МИР' }, '.']] },
      ],
      faq: [
        { q: 'Какой самый дешёвый VPS сейчас', a: c.first ? `На ${dmy(c.checked)}: ${planSentence(c.first)}.${c.monthly && c.monthly !== c.first ? ` Без предоплаты: ${planName(c.monthly)} за ${priceText(c.monthly)}.` : ''}` : 'Сейчас нет тарифов со свежей ценой' },
        { q: 'Как часто обновляются цены', a: 'Раз в неделю мы сверяем цены с сайтами провайдеров. Тариф без проверки дольше 35 дней скрывается, а не показывается со старой ценой' },
      ],
      related: [LINKS.r300, LINKS.r500, LINKS.r1000, LINKS.gb2, LINKS.gb4, LINKS.gb16, LINKS.cpu2, LINKS.cpu4, LINKS.nvme, LINKS.monthly, LINKS.test, LINKS.ddos, LINKS.msk, LINKS.spb, LINKS.de, LINKS.fi, LINKS.pl, LINKS.rubAbroad, LINKS.disk, LINKS.compare, LINKS.catalog],
      read: [READ.choose, READ.stale, READ.cost],
    };
  },
};

export const CHEAP_SLUGS = Object.keys(PAGES).filter((s) => s !== 'obzor');
/** Свои тексты и отбор страницы из lib/cheap-own.js (26.12.2026) */
function ownOf(slug, c) {
  const t = CHEAP_OWN[slug]();
  const ctx = { plans: c.plans, all: ALL };
  const picks = pickPlans(slug === 'obzor' ? ALL : c.plans, t.slots);
  const taken = new Set(picks.map((x) => x.plan.id));
  const next = t.next && {
    ...t.next,
    plans: ALL.filter((p) => p.ram >= t.next.ram && p.ram <= t.next.maxRam && !taken.has(p.id)).slice(0, t.next.n),
  };
  const first = t.leadFirst ? t.leadFirst(ctx) : c.lead.replace(/ Ниже \d.*$/, '');
  return {
    ...t,
    picks,
    next,
    lead: `${first} ${t.tail}`,
    facts: t.facts ? t.facts(ctx) : null,
    sections: t.sections(ctx),
    faq: t.faq(ctx),
    firstQ: c.faq[0].q,
    modified: c.checked > REWRITTEN ? c.checked : REWRITTEN,
  };
}

export function cheapPage(slug) {
  const f = PAGES[slug];
  if (!f) return null;
  const c = f();
  return CHEAP_OWN[slug] && c.first ? { ...c, own: ownOf(slug, c) } : c;
}
