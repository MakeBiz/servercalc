import Link from 'next/link';
import { partnerBonus } from '@/lib/quality';
import { notFound } from 'next/navigation';
import PageHead from '@/components/PageHead';
import Toc from '@/components/Toc';
import OutLink from '@/components/OutLink';
import { withRef, refRel } from '@/lib/reflink';
import ProviderPromo from '@/components/ProviderPromo';
import { promoFor, promoPeriod } from '@/lib/promos';
import { PROMO_TEXTS } from '@/lib/promo-texts';
import JsonLd from '@/components/JsonLd';
import Freshness from '@/components/Freshness';
import TaskIcon from '@/components/TaskIcon';
import { ProviderArticle, ProviderFaqAlt, articleOf } from '@/components/ProviderArticle';
import {
  PROVIDERS,
  PAGE_PROVIDERS,
  getProvider,
  plansOf,
  allPlansOf,
  minPriceOf,
  TASKS,
  GEOS,
  REQUIREMENTS,
  providerMeets,
  STATS,
} from '@/lib/data';
import { CAMPAIGN } from '@/lib/utm';
import { PROMOS } from '@/lib/promos';
import { price, plural, ruDate, termShort, monthYear } from '@/lib/format';
import { absUrl, seoTitle } from '@/lib/site';
import { latest } from '@/lib/page-dates';
import { providerMeta, providerAnswer, providerFaq } from '@/lib/provider-meta';
import { pairsOf, pairTitle } from '@/lib/compare';
import { servicesOf, fromLabel } from '@/lib/provider-services';
import ProviderPicks, { REBUILT_PROVIDERS, providerTaskRows, providerMarketRows } from '@/components/ProviderPicks';

// Обрезка описания провайдера для description: по концу предложения, иначе по слову с многоточием.
// До 09.11.2026 резали slice(0, 140) посреди слова («…базовая защ Что провайдер…»)
function clipSentence(text, max) {
  const t = String(text || '').trim();
  if (t.length <= max) return /[.!?…]$/.test(t) ? t : `${t}.`;
  const cut = t.slice(0, max);
  const dot = Math.max(cut.lastIndexOf('. '), cut.lastIndexOf('! '), cut.lastIndexOf('? '));
  if (dot > 40) return cut.slice(0, dot + 1);
  const space = cut.lastIndexOf(' ');
  return `${(space > 40 ? cut.slice(0, space) : cut).replace(/[,;:\s]+$/, '')}…`;
}

export function generateStaticParams() {
  return PAGE_PROVIDERS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const provider = getProvider(slug);
  if (!provider) return {};
  const plans = plansOf(slug);
  const min = minPriceOf(slug);
  const count = plans.length;
  const priced = latest(plans.map((p) => p.verifiedAt));
  // 26.12.2026: «промокод» только там, где он есть; у VDSina и Fornex скидка по ссылке без кода
  const deals = PROMOS.filter((x) => x.provider && x.provider.slug === slug);
  const promo = deals.length ? (deals.some((x) => x.code) ? 'промокод' : 'скидка') : null;
  const tariffs = `${count} ${plural(count, 'тариф', 'тарифа', 'тарифов')}`;
  // Метод журнала, замер 07.11.2026: брендовые запросы на 4-10 месте и 0 кликов, поэтому цифра в title.
  // 28.11.2026: в title и description то, чего нет на сайте самого провайдера: месяц сверки цен,
  // промокод или с кем сравнить. Месяц берётся из даты последней сверки тарифов, а не из календаря
  const own = min ? providerMeta(slug, plans, priced) : null;
  if (own) {
    return { title: own.absolute ? { absolute: own.title } : seoTitle(own.title), description: own.description, alternates: { canonical: `/provajdery/${slug}` } };
  }
  return {
    title: min
      ? seoTitle(`${provider.name}: цены VPS на ${monthYear(priced)} от ${price(min)}/мес, ${promo || 'аналоги'} и обзор`)
      : `${provider.name}: обзор провайдера, тарифы и цены VPS (ВПС)`,
    description: min
      ? `${provider.name}: ${tariffs} VPS от ${price(min)} в месяц, цены сверены ${ruDate(priced)}. Таблица тарифов, плюсы и ограничения${promo === 'промокод' ? ', действующий промокод' : promo ? ', действующая скидка' : ''}, с кем сравнить`
      : clipSentence(`${provider.name}: ${provider.description}`, 155),
    alternates: { canonical: `/provajdery/${slug}` },
  };
}

export default async function ProviderPage({ params }) {
  const { slug } = await params;
  const provider = getProvider(slug);
  const promo = PROMOS.find((x) => x.provider && x.provider.slug === slug);
  if (!provider) notFound();

  const plans = plansOf(slug);
  const hidden = allPlansOf(slug).length - plans.length;
  const min = minPriceOf(slug);
  const tasks = TASKS.filter((t) => (provider.tasks || []).includes(t.slug));
  const geos = GEOS.filter((g) => (provider.geos || []).includes(g.code));
  const isPartner = provider.affiliateStatus === 'active';
  // 28.11.2026: дата сверки цен именно этого провайдера, а не всей базы
  const pricedAt = latest(plans.map((p) => p.verifiedAt));

  // 14.12.2026 (Антон 13.12, только Timeweb): вопросы «есть ли промокод» и «сколько стоит в месяц»
  // считаются из акции и каталога при сборке, поэтому не стареют. Включаются вместе с блоком промокода
  const livePromo = promoFor(slug);
  const pt = PROMO_TEXTS[slug];
  // 18.12.2026, цикл 12.12 (Aéza, AdminVPS): абзац-ответ с ценой под H1 и вопросы о цене и промокоде из каталога
  const answer = min ? providerAnswer(slug, plans, pricedAt) : null;
  const extraFaq = min ? [...providerFaq(slug, plans, pricedAt)] : [];
  const firstTable = slug === 'aeza' && plans.length > 0;
  if (livePromo && pt) {
    extraFaq.push({
      q: `Есть ли промокод ${provider.name}?`,
      a: `Да, ${livePromo.code}: ${provider.name} добавляет к первому пополнению баланса столько же${livePromo.bonusCap ? `, но не больше ${price(livePromo.bonusCap)}` : ''}. Код активируется один раз, до первой оплаты, ${promoPeriod(livePromo)}. Условия сверены ${ruDate(livePromo.verifiedAt)}. Как применить и сколько это в рублях на тарифах, разобрали на странице промокода ${provider.name}.`,
    });
    const sorted = [...plans].filter((p) => p.billing !== 'hour').sort((x, y) => x.priceRub - y.priceRub);
    const msk = sorted.find((p) => p.location === 'Москва');
    if (sorted[0]) {
      const c = sorted[0];
      extraFaq.push({
        q: `Сколько стоит ${provider.name} в месяц?`,
        a: `Самый доступный облачный сервер ${provider.name} в нашем каталоге стоит ${price(c.priceRub)} в месяц: ${c.name}, ${c.cpu} ядро, ${c.ram} ГБ памяти, ${c.disk} ГБ ${c.diskType}, ${c.location}.${msk && msk.id !== c.id ? ` В Москве вход от ${price(msk.priceRub)} (${msk.name}).` : ''} Цены сверены ${ruDate(pricedAt)}. Деньги списываются с баланса почасово, минимальный платёж ${price(pt.minPayment)}, при оплате вперёд скидка: ${pt.periodDiscounts} (справка ${provider.name}, ${ruDate(pt.docsCheckedAt)}).`,
      });
    }
  }

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Organization',
          name: provider.name,
          url: provider.site,
          description: provider.description,
        }}
      />
      {plans.length > 0 && (
        <JsonLd
          data={{
            '@context': 'https://schema.org',
            '@type': 'ItemList',
            name: `Тарифы ${provider.name}`,
            numberOfItems: plans.length,
            itemListElement: plans.map((p, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              item: {
                '@type': 'Product',
                name: `${provider.name} ${p.name}`,
                description: `${p.cpu} × ${p.ram} ГБ, диск ${p.disk} ГБ ${p.diskType}`,
                offers: {
                  '@type': 'Offer',
                  price: p.priceRub,
                  priceCurrency: 'RUB',
                  availability: 'https://schema.org/InStock',
                  url: absUrl(`/provajdery/${slug}`),
                },
              },
            })),
          }}
        />
      )}

      <PageHead
        eyebrow="Обзор провайдера"
        title={provider.name}
        lead={answer || provider.description}
        crumbs={[
          { href: '/provajdery', label: 'Провайдеры' },
          { href: `/provajdery/${slug}`, label: provider.name },
        ]}
        badges={
          <>
            {min && <span className="badge badge-brass">тарифы от {price(min)}</span>}
            {pricedAt && <span className="badge">цены сверены {ruDate(pricedAt)}</span>}
            <span className="badge">
              {provider.country === 'RU' ? 'российский провайдер' : 'зарубежный провайдер'}
            </span>
            {geos.map((g) => (
              <span className="badge" key={g.code}>{g.name}</span>
            ))}
          </>
        }
      >
        <div className="row mt">
          <OutLink provider={provider} campaign={CAMPAIGN.providerPage} className="btn btn-brass">
            {isPartner ? `Перейти на сайт ${provider.name}` : `Открыть сайт ${provider.name}`}
          </OutLink>
          <Link href="#sravnit" className="btn btn-ghost">
            Сравнить с другими
          </Link>
        </div>
        {/* 14.12.2026: у провайдеров со своей страницей акции (сейчас только Timeweb) вместо строки
            «Акция» заметный блок с промокодом, кнопкой и ссылкой «как применить» */}
        {promoFor(slug) ? (
          <ProviderPromo provider={provider} campaign={`${CAMPAIGN.providerPage}_promo`} />
        ) : promo && (
          <p className="mt" style={{ maxWidth: 640, margin: '12px 0 0' }}>
            <span className="badge badge-brass">Акция</span> {promo.title}. <Link href={`/akcii/#${promo.id}`}>Условия</Link>
          </p>
        )}
        <p className="disclosure" style={{ maxWidth: 640 }}>
          {isPartner
            ? (partnerBonus(provider.slug)
              ? `Переход партнёрский: если вы оформите услугу, мы получим вознаграждение. Цена для вас при этом не меняется. ${provider.name} партнёр сервиса: в подборе «Оптимально» он получает прибавку ${partnerBonus(provider.slug)} баллов, это описано в методологии`
              : 'Переход партнёрский: если вы оформите услугу, мы получим вознаграждение. Цена для вас при этом не меняется, а на позицию провайдера в подборе это не влияет')
            : 'С этим провайдером у нас нет партнёрских отношений. Ссылка обычная, мы не получаем вознаграждения за переход'}
        </p>
      </PageHead>

      {/* 18.12.2026: у Aéza тарифов в базе мало, поэтому таблица с ценой в евро и рублях сразу под шапкой */}
      {firstTable && (
        <section className="section-tight paper" id="tarify-aeza">
          <div className="wrap">
            <div className="between mb">
              <h2>Тарифы {provider.name} в евро и рублях</h2>
              <Freshness date={pricedAt} />
            </div>
            <div className="tbl-wrap">
              <div className="tbl-scroll">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Тариф</th>
                      <th>Конфигурация</th>
                      <th>Локация</th>
                      <th style={{ textAlign: 'right' }}>Цена в евро</th>
                      <th style={{ textAlign: 'right' }}>В рублях</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {[...plans].sort((x, y) => x.priceRub - y.priceRub).map((p) => (
                      <tr key={p.id}>
                        <td style={{ fontWeight: 600 }}>{p.name.replace(/\s*\(.*\)$/, '')}</td>
                        <td>{p.cpu} vCPU, {p.ram} ГБ, {p.disk} ГБ {p.diskType}</td>
                        <td>{p.location || GEOS.find((g) => g.code === p.geo)?.name || p.geo}</td>
                        <td className="td-num" style={{ textAlign: 'right' }}>{p.currency === 'EUR' ? `${Number(p.price).toLocaleString('ru-RU', { minimumFractionDigits: 2 })} €` : '—'}</td>
                        <td className="td-price" style={{ textAlign: 'right' }}>{price(p.priceRub)}</td>
                        <td style={{ textAlign: 'right' }}>
                          <OutLink provider={provider} campaign={CAMPAIGN.providerPage} content={`${p.id}_top`} className="btn btn-ghost btn-sm">
                            Открыть
                          </OutLink>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
            <p className="faint mt">
              Рубли пересчитаны по курсу каталога, при оплате из России {provider.name} списывает сумму по своему курсу.{' '}
              <Link href="/kalkulyator/">Сравнить с другими в калькуляторе</Link>
            </p>
          </div>
        </section>
      )}

      <Toc
        items={[
          articleOf(slug) && { id: 'obzor', label: 'Обзор' },
          (articleOf(slug)?.faq?.length > 0 || extraFaq.length > 0) && { id: 'faq', label: 'Частые вопросы' },
          REBUILT_PROVIDERS.has(slug) && providerTaskRows(slug).length > 0 && { id: 'pod-zadachu', label: 'Тариф под задачу' },
          REBUILT_PROVIDERS.has(slug) && providerMarketRows(slug).length > 0 && { id: 'protiv-rynka', label: 'Цена против рынка' },
          servicesOf(slug).length > 0 && { id: 'servisy', label: 'Сервисы и цены' },
          { id: 's-tarify', label: 'Тарифы в базе' },
        ]}
      />

      <section className="section paper">
        <div className="wrap">
          <div className="grid-2">
            <div>
              <div className="eyebrow">
                <span className="label">Сильные стороны</span>
              </div>
              <ul className="list-check">
                {provider.pros.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </div>
            <div>
              <div className="eyebrow">
                <span className="label">Ограничения</span>
              </div>
              <ul className="list-check list-minus">
                {provider.cons.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
              <p className="faint mt">
                Раздел с ограничениями есть в каждом обзоре. Обзор без него был бы рекламной
                публикацией, а не справочным материалом
              </p>
            </div>
          </div>
        </div>
      </section>

      <ProviderArticle provider={provider} />

      <ProviderPicks slug={slug} />

      {servicesOf(slug).length > 0 && (
        <section className="section paper" id="servisy">
          <div className="wrap">
            <div className="between mb">
              <div>
                <div className="eyebrow">
                  <span className="label">Кроме VPS</span>
                </div>
                <h2>Все сервисы {provider.name} с ценами</h2>
                <p className="lead">
                  Разобрали {servicesOf(slug).length} сервисов из личного кабинета: серверы, базы, хранилище, сети, ИИ и почту
                </p>
              </div>
              <Link href={`/provajdery/${slug}/servisy`} className="btn btn-ghost">
                Сводная таблица
              </Link>
            </div>
            <div className="chips">
              {servicesOf(slug).map((x) => (
                <Link key={x.slug} href={`/provajdery/${slug}/${x.slug}`} className="chip chip-light" title={fromLabel(x) || ''}>
                  {x.menu}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <section className="section paper-alt">
        <div className="wrap">
          <div className="between mb">
            <div>
              <div className="eyebrow">
                <span className="label">Тарифы</span>
              </div>
              <h2 id="s-tarify">Что есть в базе</h2>
            </div>
            <Freshness date={pricedAt || STATS.verifiedAt} />
          </div>

          {plans.length === 0 ? (
            <div className="notice notice-warn">
              {allPlansOf(slug).length === 0 ? (
                <>
                  <strong>Цены ещё не сверены.</strong> Прайс этого провайдера мы пока не проверили,
                  поэтому цен здесь нет вообще. Придумывать их мы не станем: смысл каталога в том,
                  что показанной цене можно верить. Провайдер остаётся в сравнении, характеристики
                  ниже актуальны
                </>
              ) : (
                <>
                  <strong>Цены на проверке.</strong> Тарифы этого провайдера не проверялись дольше{' '}
                  {STATS.staleDays} дней, поэтому мы их скрыли. Показывать устаревшую цену хуже, чем
                  не показывать никакой
                </>
              )}
            </div>
          ) : (
            <div className="tbl-wrap">
              <div className="tbl-scroll">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Тариф</th>
                      <th>CPU</th>
                      <th>Память</th>
                      <th>Диск</th>
                      <th>Локация</th>
                      <th>IPv4</th>
                      <th>Проверено</th>
                      <th style={{ textAlign: 'right' }}>Цена</th>
                      <th />
                    </tr>
                  </thead>
                  <tbody>
                    {plans.map((p) => (
                      <tr key={p.id}>
                        <td style={{ fontWeight: 600 }}>{p.name}</td>
                        <td className="td-num">{p.cpu}</td>
                        <td className="td-num">{p.ram} ГБ</td>
                        <td className="td-num">
                          {p.disk} ГБ <span className="faint">{p.diskType}</span>
                        </td>
                        <td>{GEOS.find((g) => g.code === p.geo)?.name || p.geo}</td>
                        {/* null означает «провайдер не пишет об этом на странице тарифа»,
                            и это не то же самое, что «адреса нет» */}
                        <td className="td-num">
                          {p.ipv4 === true ? 'есть' : p.ipv4 === false ? 'нет' : <span className="faint">уточняется</span>}
                        </td>
                        <td className="td-num faint">
                          {ruDate(p.verifiedAt)}
                          {p.source && (
                            <>
                              {' '}
                              <a
                                href={withRef(provider, p.source).href}
                                target="_blank"
                                rel={refRel(withRef(provider, p.source).ref)}
                                className="link-brass"
                                title="Страница прайса, с которой сверялась цена"
                              >
                                прайс
                              </a>
                            </>
                          )}
                        </td>
                        <td className="td-price" style={{ textAlign: 'right' }}>{price(p.priceRub)}{termShort(p) && <div className="faint" style={{ fontSize: '0.75rem', fontWeight: 400 }}>{termShort(p)}</div>}</td>
                        <td style={{ textAlign: 'right' }}>
                          <OutLink
                            provider={provider}
                            campaign={CAMPAIGN.providerPage}
                            content={p.id}
                            className="btn btn-ghost btn-sm"
                          >
                            Открыть
                          </OutLink>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {hidden > 0 && (
            <p className="faint mt">
              Ещё {hidden} {plural(hidden, 'тариф скрыт', 'тарифа скрыты', 'тарифов скрыто')}, потому
              что цена не проверялась дольше {STATS.staleDays} дней
            </p>
          )}
        </div>
      </section>

      <section className="section paper">
        <div className="wrap">
          <div className="grid-2">
            <div>
              <div className="eyebrow">
                <span className="label">Характеристики</span>
              </div>
              <dl className="specs">
                <div className="spec">
                  <dt>Виртуализация</dt>
                  <dd>{(provider.virtualization || []).join(', ') || '—'}</dd>
                </div>
                <div className="spec">
                  <dt>Локации</dt>
                  <dd>{geos.map((g) => g.name).join(', ') || '—'}</dd>
                </div>
                {REQUIREMENTS.map((r) => (
                  <div className="spec" key={r.code}>
                    <dt>{r.name}</dt>
                    <dd style={{ color: providerMeets(provider, r.code) ? 'var(--ok)' : 'var(--text-faint)' }}>
                      {providerMeets(provider, r.code) ? 'есть' : 'нет'}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>

            <div>
              <div className="eyebrow">
                <span className="label">Под какие задачи подходит</span>
              </div>
              {tasks.length === 0 ? (
                <p className="dim">Провайдер не заявляет специализацию под конкретные сценарии</p>
              ) : (
                <div className="chips">
                  {tasks.map((t) => (
                    <Link key={t.slug} href={`/vps-dlya/${t.slug}`} className="chip chip-light">
                      <TaskIcon slug={t.slug} size={16} />
                      {t.name}
                    </Link>
                  ))}
                </div>
              )}
              <div className="notice mt">
                <strong>Как мы это определяем.</strong> Задача попадает в список, если провайдер
                заявляет её сам или если у него есть тарифы с подходящей конфигурацией. Это влияет
                на подбор: соответствие задаче даёт +25 баллов,{' '}
                <Link href="/metodologiya">формула целиком</Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {pairsOf(slug).length > 0 && (
        <section className="section-tight paper">
          <div className="wrap">
            <div className="eyebrow">
              <span className="label">Сравнения</span>
            </div>
            <div className="chips">
              {pairsOf(slug).map((p) => (
                <Link key={p.slug} href={`/sravnenie/${p.slug}`} className="chip chip-light">
                  {pairTitle(p)}
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <ProviderFaqAlt provider={provider} extraFaq={extraFaq} />

      <section className="section-tight paper-alt">
        <div className="wrap">
          <div className="notice">
            <strong>Раскрытие.</strong>{' '}
            {isPartner
              ? `С ${provider.name} у нас партнёрские отношения: за оформленную по нашей ссылке услугу мы получаем вознаграждение. ${partnerBonus(provider.slug) ? `В подборе «Оптимально» партнёры сервиса получают прибавку ${partnerBonus(provider.slug)} баллов, это описано в методологии. На содержание обзора это не влияет: раздел с ограничениями есть у всех.` : 'Это не влияет ни на позицию провайдера в подборе, ни на содержание обзора: раздел с ограничениями есть у всех.'}`
              : `С ${provider.name} у нас нет партнёрских отношений, за переходы мы не получаем ничего. Провайдер включён в каталог, потому что без него сравнение было бы неполным.`}{' '}
            <Link href="/metodologiya">Формула подбора открыта целиком</Link>
          </div>
        </div>
      </section>
    </>
  );
}
