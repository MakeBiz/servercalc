import Link from 'next/link';
import { notFound } from 'next/navigation';
import PageHead from '@/components/PageHead';
import Toc from '@/components/Toc';
import JsonLd from '@/components/JsonLd';
import OutLink from '@/components/OutLink';
import PromoCode from '@/components/PromoCode';
import SimpleTable from '@/components/SimpleTable';
import { getProvider, plansOf, minPriceOf } from '@/lib/data';
import { PROMO_PAGE_PROVIDERS, promoFor, promoRawFor } from '@/lib/promos';
import { partnerBonus } from '@/lib/quality';
import { pairsOf, pairTitle } from '@/lib/compare';
import { withRef, refRel } from '@/lib/reflink';
import { price, ruDate } from '@/lib/format';
import { absUrl, seoTitle } from '@/lib/site';
import { promoPageDate } from '@/lib/page-dates';
import { PROMO_TEXTS } from '@/lib/promo-texts';

/**
 * Своя страница акции провайдера /akcii/<провайдер>/ (паспорт ru-001, 14.12.2026).
 * Маршрут общий, но страницы строятся только для провайдеров из PROMO_PAGE_PROVIDERS
 * (lib/promos.js) и только при тексте в TEXTS ниже. Сейчас это Timeweb Cloud.
 * Цены в таблице берутся из каталога при сборке, поэтому не стареют.
 * Если акция не пересверена дольше staleAfterDays, страница остаётся (чтобы ссылки
 * на неё не вели в 404), но код с неё убирается, она закрывается от индекса
 * и уходит из карты сайта
 */
export const dynamicParams = false;

const TEXTS = PROMO_TEXTS;

export function generateStaticParams() {
  return PROMO_PAGE_PROVIDERS.filter((slug) => TEXTS[slug] && getProvider(slug) && promoRawFor(slug)).map((slug) => ({ slug }));
}

function rowsFor(slug, t) {
  const plans = [...plansOf(slug)].filter((p) => p.billing !== 'hour').sort((a, b) => a.priceRub - b.priceRub);
  const pick = new Map();
  for (const p of plans) {
    const loc = p.location || p.geo;
    if (!pick.has(`loc:${loc}`)) pick.set(`loc:${loc}`, p);
  }
  for (const ram of t.moscowRam || []) {
    const p = plans.find((x) => x.location === 'Москва' && x.ram === ram);
    if (p) pick.set(`ram:${ram}`, p);
  }
  return [...new Set(pick.values())].sort((a, b) => a.priceRub - b.priceRub);
}

const res = (p) => `${p.cpu} ${p.cpu === 1 ? 'ядро' : p.cpu < 5 ? 'ядра' : 'ядер'}, ${p.ram} ГБ, ${p.disk} ГБ ${p.diskType || ''}`.trim();
const dmy = (iso) => (iso ? iso.split('-').reverse().join('.') : '');

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const t = TEXTS[slug];
  const provider = getProvider(slug);
  const promo = promoFor(slug);
  if (!t || !provider) return {};
  const raw = promo || promoRawFor(slug);
  const min = minPriceOf(slug);
  return {
    title: seoTitle(`Промокод ${t.name} ${raw.code}: ${raw.short || 'действующая акция'}`),
    description: `Промокод ${raw.code} удваивает первое пополнение ${t.name}. Сколько это в рублях на тарифах от ${price(min)}, как применить, ограничения. Сверено ${dmy(raw.verifiedAt)}`,
    alternates: { canonical: `/akcii/${slug}` },
    robots: promo ? { index: true, follow: true } : { index: false, follow: true },
  };
}

export default async function PromoProviderPage({ params }) {
  const { slug } = await params;
  const t = TEXTS[slug];
  const provider = getProvider(slug);
  if (!t || !provider) notFound();
  const promo = promoFor(slug);
  const raw = promo || promoRawFor(slug);
  if (!raw) notFound();

  const rows = rowsFor(slug, t);
  const min = minPriceOf(slug);
  const cheapest = rows[0];
  const pricedAt = rows.reduce((m, p) => (p.verifiedAt > m ? p.verifiedAt : m), '');
  const modified = promoPageDate(slug);
  // пример для бюджета: самый дешёвый московский тариф с 2 ГБ памяти, иначе первая строка
  const ex = rows.find((p) => p.location === 'Москва' && p.ram === 2) || cheapest;
  const exYear = ex.priceRub * 12;
  const docs = withRef(provider, t.docs);
  const isPartner = provider.affiliateStatus === 'active';
  const campaign = `akcii_${slug}`;
  const pairs = pairsOf(slug);

  const faq = [
    {
      q: `Какой промокод есть у ${t.name}?`,
      a: `${raw.code}: ${t.name} добавляет к первому пополнению баланса столько же, то есть плюс 100%. Код активируется один раз. Условия мы сверили ${ruDate(raw.verifiedAt)}.`,
    },
    {
      q: `Где вводить промокод ${t.name}?`,
      a: `По условиям акции код вводится в кабинете при первом пополнении баланса. Пополнение по справке ${t.name} делается в разделе «Баланс и платежи», пункт «Оплата». Точного места поля для промокода справка не описывает: если не нашли его, напишите в поддержку из панели до оплаты.`,
    },
    {
      q: 'Сколько можно получить по промокоду?',
      a: `Столько же, сколько вы внесёте первым платежом. Минимальный платёж по справке ${t.name} ${price(t.minPayment)}, значит минимум на балансе окажется ${price(t.minPayment * 2)}. Потолок бонуса в условиях акции не назван.`,
    },
    {
      q: 'Работает ли промокод, если аккаунт уже есть?',
      a: 'Бонус привязан к первому пополнению баланса. Если аккаунт уже пополняли, удвоения на нём не будет.',
    },
    {
      q: 'Сочетается ли промокод со скидкой за оплату на несколько месяцев?',
      a: `В справке ${t.name} есть скидки за период: ${t.periodDiscounts}. Складываются ли они с бонусом по промокоду, ни справка, ни условия акции не говорят, поэтому в расчётах на этой странице мы их не складываем.`,
    },
  ];

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          inLanguage: 'ru-RU',
          mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          inLanguage: 'ru-RU',
          name: `Промокод ${t.name}`,
          url: absUrl(`/akcii/${slug}`),
          dateModified: modified,
          about: { '@type': 'Organization', name: provider.name, url: provider.site },
          mainEntity: {
            '@type': 'ItemList',
            name: `Тарифы ${t.name} с удвоением первого пополнения`,
            itemListElement: rows.map((p, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              item: {
                '@type': 'Product',
                name: `${provider.name} ${p.name}`,
                category: 'VPS',
                offers: { '@type': 'Offer', priceCurrency: 'RUB', price: Math.round(p.priceRub) },
              },
            })),
          },
        }}
      />

      <PageHead
        eyebrow="Акции и промокоды"
        title={`Промокод ${t.name}: ${raw.code} удваивает первое пополнение`}
        lead={
          promo
            ? `Промокод ${raw.code} добавляет к первому пополнению баланса ${t.name} столько же: положили 3 000 ₽, на счёте 6 000 ₽. Самый доступный сервер ${t.name} в нашем каталоге стоит ${price(min)} в месяц (${cheapest.name}, ${cheapest.location}), с бонусом первые месяцы выходят вдвое дешевле. Условия акции сверены ${ruDate(raw.verifiedAt)}, цены тарифов ${ruDate(pricedAt)}`
            : `Акция ${t.name} с промокодом ${raw.code} на пересверке: условия проверялись ${ruDate(raw.verifiedAt)}, это дольше нашего срока. Код вернётся на страницу после новой проверки`
        }
        crumbs={[
          { href: '/akcii', label: 'Акции и промокоды' },
          { href: `/akcii/${slug}`, label: t.name },
        ]}
        badges={
          <>
            <span className="badge badge-brass">+100% к первому пополнению</span>
            <span className="badge">условия сверены {ruDate(raw.verifiedAt)}</span>
            <span className="badge">цены на {ruDate(pricedAt)}</span>
          </>
        }
      >
        {promo ? (
          <>
            <div className="row mt">
              <PromoCode code={promo.code} provider={slug} />
              <OutLink provider={provider} campaign={campaign} content={promo.id} goalName="promo_click" className="btn btn-brass">
                Перейти в {t.name}
              </OutLink>
            </div>
            <p className="disclosure" style={{ maxWidth: 640 }}>
              {isPartner
                ? 'Переход партнёрский: если вы оформите услугу, мы получим вознаграждение. Цена для вас при этом не меняется'
                : 'Обычная ссылка, партнёрских отношений с этим провайдером нет'}
            </p>
          </>
        ) : (
          <div className="notice notice-warn mt" style={{ maxWidth: 640 }}>
            <strong>Код временно убран.</strong> Мы показываем промокод, только пока условия свежие. Цены {t.name} смотрите
            в <Link href={`/provajdery/${slug}`}>обзоре провайдера</Link>
          </div>
        )}
      </PageHead>

      <Toc
        items={[
          { id: 's-chto', label: 'Что даёт промокод' },
          { id: 's-kak', label: 'Как применить' },
          { id: 's-tablica', label: 'Сколько даёт на тарифах' },
          { id: 's-byudzhet', label: 'Бюджет' },
          { id: 's-ogranicheniya', label: 'Ограничения' },
          { id: 's-faq', label: 'Частые вопросы' },
        ]}
      />

      <section className="section paper">
        <div className="wrap prose" style={{ maxWidth: 860 }}>
          <h2 id="s-chto">{raw.code} добавляет к первому пополнению столько же</h2>
          <p>
            Механика простая: сколько вы внесли на баланс первым платежом, столько же {t.name} начисляет сверху. Деньги
            лежат на общем балансе и списываются за серверы по обычной цене, почасово. Поэтому выгода считается не
            в процентах от тарифа, а в рублях от суммы первого пополнения: чем больше первый платёж, тем больше бонус.
          </p>
          <p>
            Код работает один раз, на первом пополнении. Срок окончания акции не объявлен, мы пересверяем условия
            не реже раза в 30 дней и убираем код, если проверка устарела. Все тарифы и локации провайдера с датой сверки
            цен есть в <Link href={`/provajdery/${slug}`}>обзоре {t.name}</Link>, остальные сервисы с ценами
            на странице <Link href={`/provajdery/${slug}/servisy`}>всех сервисов {t.name}</Link>.
          </p>

          <h2 id="s-kak">Промокод применяется в 5 шагов</h2>
          <ol>
            <li>Перейдите в {t.name} по кнопке на этой странице и создайте аккаунт</li>
            <li>Скопируйте код {raw.code}: кнопка с кодом копирует его в буфер</li>
            <li>
              Перед первым пополнением введите код в кабинете. Так сказано в условиях акции; где именно поле для кода,
              справка {t.name} не описывает, поэтому пункт меню мы не называем
            </li>
            <li>
              Пополните баланс: по справке {t.name} это раздел «Баланс и платежи», пункт «Оплата», минимальный платёж{' '}
              {price(t.minPayment)} (
              <a href={docs.href} target="_blank" rel={refRel(docs.ref)}>
                справка
              </a>{' '}
              проверена {ruDate(t.docsCheckedAt)})
            </li>
            <li>Проверьте баланс после зачисления: сумма должна удвоиться. Если этого не произошло, напишите в поддержку из панели</li>
          </ol>
        </div>
      </section>

      <section className="section paper-alt">
        <div className="wrap">
          <div className="eyebrow">
            <span className="label">Расчёт на тарифах</span>
          </div>
          <h2 id="s-tablica">Пополнение на 3 месяца с кодом даёт 6 месяцев работы</h2>
          <p className="lead">
            Самый дешёвый тариф каждой локации и московские тарифы на 2, 4 и 8 ГБ памяти. Цены из нашего каталога,
            сверены с сайтом {t.name} {ruDate(pricedAt)}, публичный IPv4 в цене
          </p>
          <div className="mt">
            <SimpleTable
              cols={['Тариф', 'Ресурсы', 'Локация', 'Цена в месяц', 'Платите за 3 месяца', 'На балансе с бонусом', 'Выходит в месяц за полгода']}
              rows={rows.map((p) => [
                p.name,
                res(p),
                p.location || p.geo,
                price(p.priceRub),
                price(p.priceRub * 3),
                price(p.priceRub * 6),
                price(p.priceRub / 2),
              ])}
            />
          </div>
          <p className="faint mt">
            Скидку за оплату периода ({t.periodDiscounts}) в таблицу не включали: складывается ли она с бонусом, условия
            не говорят. Остальные тарифы {t.name} в <Link href={`/provajdery/${slug}`}>обзоре провайдера</Link>
          </p>
        </div>
      </section>

      <section className="section paper">
        <div className="wrap prose" style={{ maxWidth: 860 }}>
          <h2 id="s-byudzhet">Что это значит для бюджета</h2>
          <p>
            Возьмём {ex.name} ({res(ex)}, {ex.location}) за {price(ex.priceRub)} в месяц. Год работы без промокода
            стоит {price(exYear)}. Если первым платежом положить {price(ex.priceRub * 3)}, на балансе окажется{' '}
            {price(ex.priceRub * 6)}: первые полгода оплачены, а за год вы заплатите {price(ex.priceRub * 9)},
            на {price(ex.priceRub * 3)} меньше.
          </p>
          <p>
            Если положить сразу за полгода, {price(ex.priceRub * 6)}, бонус закроет вторую половину года, и год обойдётся
            в {price(ex.priceRub * 6)} вместо {price(exYear)}. Больше первый платёж, больше бонус, но и больше денег
            заморожено на балансе одного провайдера. Разумная сумма та, которую вы и так потратите на {t.name} за
            ближайшие месяцы.
          </p>
          <p>
            Удвоение заметнее всего на старте и на тестах: можно поднять сервер в Москве и Амстердаме, сравнить задержки
            и окружение и потратить на это вдвое меньше своих денег. Прикинуть, нужен ли вам именно этот размер, поможет{' '}
            <Link href="/kalkulyator">калькулятор конфигурации</Link>, а подробный разбор удвоения в рублях есть в
            материале <Link href="/novosti/timeweb-udvoenie-pervogo-popolneniya-byudzhet">что удвоение даёт бюджету на серверы</Link>.
          </p>

          <div className="notice mt">
            <strong>Не уверены, что нужен {t.name}?</strong> Подбор покажет тарифы всех провайдеров каталога под ваши ядра,
            память и регион, с датой проверки цены.
            <div className="row mt">
              <Link href="/kalkulyator" className="btn btn-brass btn-sm">
                Открыть калькулятор
              </Link>
              <Link href="/akcii" className="btn btn-ghost btn-sm">
                Все акции и промокоды
              </Link>
            </div>
          </div>

          <h2 id="s-ogranicheniya" style={{ marginTop: 44 }}>Ограничения: один раз и только первое пополнение</h2>
          <ul className="list-check list-minus">
            {(raw.conditions || []).slice(0, 2).map((c) => (
              <li key={c}>{c.charAt(0).toUpperCase() + c.slice(1)}</li>
            ))}
            <li>Если аккаунт уже пополняли, удвоения на нём не будет</li>
            <li>Потолок бонуса и правила возврата бонусной части в условиях не названы: перед крупным платежом уточните у поддержки</li>
            <li>Срок окончания не объявлен: мы пересверяем условия раз в 30 дней, дата проверки вверху страницы</li>
            <li>Бонус не меняет цену тарифов: после того как баланс израсходован, списания идут по обычному прайсу</li>
          </ul>
        </div>
      </section>

      <section className="section paper-alt">
        <div className="wrap" style={{ maxWidth: 860 }}>
          <div className="eyebrow">
            <span className="label">Вопросы</span>
          </div>
          <h2 id="s-faq" style={{ marginBottom: 26 }}>Частые вопросы о промокоде {t.name}</h2>
          <div className="stack-lg">
            {faq.map((f) => (
              <div key={f.q}>
                <h3>{f.q}</h3>
                <p className="dim">{f.a}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {promo && (
        <section className="section-tight paper">
          <div className="wrap" style={{ maxWidth: 860 }}>
            <div className="notice">
              <strong>Код {promo.code}, +100% к первому пополнению.</strong> Скопируйте код и введите его до первой оплаты.
              <div className="row mt">
                <PromoCode code={promo.code} provider={slug} />
                <OutLink provider={provider} campaign={campaign} content={`${promo.id}_end`} goalName="promo_click" className="btn btn-brass btn-sm">
                  Перейти в {t.name}
                </OutLink>
              </div>
            </div>
          </div>
        </section>
      )}

      <section className="section paper">
        <div className="wrap">
          <div className="eyebrow">
            <span className="label">Читайте также</span>
          </div>
          <ul className="list-check">
            <li><Link href={`/provajdery/${slug}`}>{t.name}: обзор, тарифы и ограничения</Link></li>
            <li><Link href={`/provajdery/${slug}/servisy`}>Все сервисы {t.name} с ценами</Link></li>
            <li><Link href="/novosti/timeweb-udvoenie-pervogo-popolneniya-byudzhet">Удвоение первого пополнения: что это даёт бюджету</Link></li>
            <li><Link href="/akcii">Все акции и промокоды провайдеров</Link></li>
          </ul>
          {pairs.length > 0 && (
            <div className="chips mt">
              {pairs.map((p) => (
                <Link key={p.slug} href={`/sravnenie/${p.slug}`} className="chip chip-light">
                  {pairTitle(p)}
                </Link>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section-tight paper-alt">
        <div className="wrap">
          <div className="notice">
            <strong>Раскрытие.</strong>{' '}
            {isPartner
              ? `С ${provider.name} у нас партнёрские отношения: за оформленную по нашей ссылке услугу мы получаем вознаграждение, цена для вас не меняется. ${partnerBonus(slug) ? `В подборе «Оптимально» партнёры сервиса получают прибавку ${partnerBonus(slug)} баллов, это описано в методологии.` : ''}`
              : `С ${provider.name} у нас нет партнёрских отношений.`}{' '}
            Откуда данные: условия акции из партнёрской программы {t.name} (сверены {ruDate(raw.verifiedAt)}), справка
            {' '}{t.name} о пополнении баланса (проверена {ruDate(t.docsCheckedAt)}), цены тарифов из каталога ServerCalc
            ({ruDate(pricedAt)}). <Link href="/metodologiya">Формула подбора открыта целиком</Link>
          </div>
        </div>
      </section>
    </>
  );
}
