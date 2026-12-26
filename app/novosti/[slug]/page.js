import Link from 'next/link';
import { partnerBonus } from '@/lib/quality';
import { notFound } from 'next/navigation';
import PageHead from '@/components/PageHead';
import JsonLd from '@/components/JsonLd';
import OutLink from '@/components/OutLink';
import ProviderPromo from '@/components/ProviderPromo';
import { promoFor } from '@/lib/promos';
import { allPosts, getPost, rubricName } from '@/lib/news';
import { getProvider, minPriceOf, plansOf } from '@/lib/data';
import { price, ruDate } from '@/lib/format';
import Toc from '@/components/Toc';
import { absUrl, SITE_NAME, ORG_ID, SITE_ID, seoTitle } from '@/lib/site';

export function generateStaticParams() {
  return allPosts().map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) return {};
  return {
    title: seoTitle(post.seoTitle || post.title),
    // seoDescription (28.11.2026): короткое описание для выдачи, если лид длиннее 160 знаков
    description: post.seoDescription || post.description,
    alternates: { canonical: `/novosti/${slug}` },
    ...(post.noindex ? { robots: { index: false, follow: true } } : {}),
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.description,
      publishedTime: post.date,
      modifiedTime: post.updated || post.date,
      // 24.11.2026: свой openGraph страницы затирает картинку из app/opengraph-image.png,
      // поэтому у 40 статей не было og:image. Ставим общую картинку сайта явно
      images: [{ url: '/opengraph-image.png', width: 1200, height: 630, alt: post.title }],
    },
  };
}

export default async function PostPage({ params }) {
  const { slug } = await params;
  const post = getPost(slug);
  if (!post) notFound();

  const others = allPosts().filter((p) => p.slug !== slug).slice(0, 2);

  // Материал может быть привязан к провайдеру полем provider во фронтматтере.
  // Тогда внизу появляется переход на его сайт: партнёрский с меткой, если
  // партнёрка подключена, и обычный, если у нас с провайдером ничего нет
  const provider = post.provider ? getProvider(post.provider) : null;
  const providerMin = provider ? minPriceOf(provider.slug) : null;

  // Блок под первым абзацем (Цикл 14.12.2026, план 329): поле leadCta во фронтматтере.
  // Таблица берёт самый дешёвый тариф провайдера в России на каждый объём памяти из
  // leadRam, кнопки и промокод идут через OutLink и ProviderPromo, ссылки в подбор
  // «сайт на VPS до N ₽» из leadBudgets. Текст материала не меняется
  let lead = null;
  if (post.leadCta && provider) {
    const cut = post.html.indexOf('</p>');
    const own = plansOf(provider.slug).filter((p) => p.geo === 'ru');
    const plans = (post.leadRam || [1, 2, 4])
      .map((r) => own.filter((p) => p.ram === r).sort((a, b) => a.priceRub - b.priceRub)[0])
      .filter(Boolean);
    if (cut > 0 && plans.length) lead = { head: post.html.slice(0, cut + 4), rest: post.html.slice(cut + 4), plans };
  }

  // Блок «чем заменить» (25.12.2026, план 385): поле leadAlt во фронтматтере, когда материал
  // не про одного провайдера (например, повышение цен у провайдера без партнёрки).
  // По каждому провайдеру из списка самый дешёвый тариф в России из каталога, кнопка через
  // OutLink, промокод через ProviderPromo (сам скрывается, если акции нет). Текст не меняется
  let alt = null;
  if (!lead && post.leadAlt.length) {
    const cut = post.html.indexOf('</p>');
    const rows = post.leadAlt
      .map((s) => {
        const pr = getProvider(s);
        const plan = pr ? plansOf(pr.slug).filter((p) => p.geo === 'ru')[0] : null;
        return pr && plan ? { provider: pr, plan } : null;
      })
      .filter(Boolean);
    if (cut > 0 && rows.length) alt = { head: post.html.slice(0, cut + 4), rest: post.html.slice(cut + 4), rows };
  }
  const altPromo = alt ? alt.rows.find((r) => promoFor(r.provider.slug)) : null;

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'Article',
          headline: post.title,
          description: post.description,
          datePublished: post.date,
          dateModified: post.updated || post.date,
          author: { '@type': 'Organization', name: post.author, url: absUrl('/o-proekte'), parentOrganization: { '@id': ORG_ID } },
          publisher: { '@type': 'Organization', '@id': ORG_ID, name: SITE_NAME, url: absUrl('/') },
          isPartOf: { '@id': SITE_ID },
          image: absUrl('/opengraph-image.png'),
          mainEntityOfPage: absUrl(`/novosti/${slug}`),
          inLanguage: 'ru-RU',
        }}
      />

      <PageHead
        eyebrow={rubricName(post.rubric)}
        title={post.title}
        lead={post.description}
        crumbs={[
          post.rubric === 'obzory' ? { href: '/zhurnal', label: 'Журнал' } : { href: '/novosti', label: 'Новости' },
          { href: `/novosti/${slug}`, label: post.title },
        ]}
        badges={
          <>
            <span className="badge badge-brass">{ruDate(post.date)}</span>
            {post.updated && post.updated !== post.date && <span className="badge">обновлено {ruDate(post.updated)}</span>}
            {post.fresh && <span className="badge badge-brass">Новое</span>}
            <span className="badge">{post.author}</span>
            <span className="badge">{post.minutes} мин чтения</span>
          </>
        }
      />

      <Toc items={post.toc} narrow />

      <section className="section paper">
        <div className="wrap-narrow">
          {lead ? (
            <article>
              <div className="prose" dangerouslySetInnerHTML={{ __html: lead.head }} />
              <div style={{ margin: '28px 0' }}>
                <div className="eyebrow">
                  <span className="label label-brass">{provider.name}: тарифы и промокод</span>
                </div>
                <div className="tbl-wrap">
                  <div className="tbl-scroll">
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Тариф</th>
                          <th>CPU × RAM</th>
                          <th>Диск</th>
                          <th style={{ textAlign: 'right' }}>Цена в месяц</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {lead.plans.map((p) => (
                          <tr key={p.id}>
                            <td style={{ fontWeight: 600 }}>{p.name}{p.location && <div className="faint" style={{ fontSize: '0.75rem', fontWeight: 400 }}>{p.location}</div>}</td>
                            <td className="td-num">{p.cpu} × {p.ram} ГБ</td>
                            <td className="td-num">{p.disk} ГБ <span className="faint">{p.diskType}</span></td>
                            <td className="td-price" style={{ textAlign: 'right' }}>{price(p.priceRub)}</td>
                            <td style={{ textAlign: 'right' }}>
                              <OutLink provider={provider} campaign={`news_${provider.slug}`} content={slug} goalName="news_click" className="btn btn-ghost btn-sm">
                                Открыть
                              </OutLink>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <p className="faint" style={{ fontSize: '0.8125rem', margin: '8px 0 0' }}>
                  Цены из каталога ServerCalc, проверены {ruDate(lead.plans.map((p) => p.verifiedAt).sort()[0])}. <Link href={`/provajdery/${provider.slug}/`} className="link-brass">Все тарифы {provider.name}</Link>
                </p>
                <ProviderPromo provider={provider} campaign={`news_${provider.slug}_lead`} content={slug} />
                <div className="row mt">
                  {(post.leadBudgets || []).map((b) => (
                    <Link key={b} href={`/kalkulyator/?task=sajt&budget=${b}`} className="btn btn-ghost">
                      Сайт на VPS до {price(b)}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="prose" dangerouslySetInnerHTML={{ __html: lead.rest }} />
            </article>
          ) : alt ? (
            <article>
              <div className="prose" dangerouslySetInnerHTML={{ __html: alt.head }} />
              <div style={{ margin: '28px 0' }}>
                <div className="eyebrow">
                  <span className="label label-brass">Чем заменить: тарифы в России из каталога</span>
                </div>
                <div className="tbl-wrap">
                  <div className="tbl-scroll">
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Провайдер и тариф</th>
                          <th>CPU × RAM</th>
                          <th>Диск</th>
                          <th style={{ textAlign: 'right' }}>Цена в месяц</th>
                          <th />
                        </tr>
                      </thead>
                      <tbody>
                        {alt.rows.map(({ provider: pr, plan: p }) => (
                          <tr key={p.id}>
                            <td style={{ fontWeight: 600 }}>
                              {pr.name}, {p.name}
                              {p.location && <div className="faint" style={{ fontSize: '0.75rem', fontWeight: 400 }}>{p.location}</div>}
                            </td>
                            <td className="td-num">{p.cpu} × {p.ram} ГБ</td>
                            <td className="td-num">{p.disk} ГБ <span className="faint">{p.diskType}</span></td>
                            <td className="td-price" style={{ textAlign: 'right' }}>{price(p.priceRub)}</td>
                            <td style={{ textAlign: 'right' }}>
                              <OutLink provider={pr} campaign={`news_${pr.slug}`} content={slug} goalName="news_click" className="btn btn-ghost btn-sm">
                                Открыть
                              </OutLink>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
                <p className="faint" style={{ fontSize: '0.8125rem', margin: '8px 0 0' }}>
                  Самый дешёвый тариф каждого провайдера в России, цены из каталога ServerCalc, проверены {ruDate(alt.rows.map((r) => r.plan.verifiedAt).sort()[0])}. <Link href="/vps/rossiya/" className="link-brass">Все VPS в России</Link>
                </p>
                {altPromo && <ProviderPromo provider={altPromo.provider} campaign={`news_${altPromo.provider.slug}_lead`} content={slug} />}
                <div className="row mt">
                  <Link href="/kalkulyator/" className="btn btn-ghost">
                    Подобрать замену в калькуляторе
                  </Link>
                  {(post.leadBudgets || []).map((b) => (
                    <Link key={b} href={`/kalkulyator/?task=sajt&budget=${b}`} className="btn btn-ghost">
                      Сайт на VPS до {price(b)}
                    </Link>
                  ))}
                </div>
              </div>
              <div className="prose" dangerouslySetInnerHTML={{ __html: alt.rest }} />
            </article>
          ) : (
            <article className="prose" dangerouslySetInnerHTML={{ __html: post.html }} />
          )}

          {provider ? (
            <div className="cta-provider ink">
              <div className="eyebrow">
                <span className="label label-brass">Провайдер из этого материала</span>
              </div>
              <div className="between mb">
                <div>
                  <h3 style={{ margin: 0 }}>{provider.name}</h3>
                  {providerMin && (
                    <p className="faint" style={{ margin: '6px 0 0' }}>
                      тарифы в нашей базе от {price(providerMin)} в месяц
                    </p>
                  )}
                </div>
              </div>
              <div className="row">
                <OutLink
                  provider={provider}
                  // формат метки принят владельцем: раздел_провайдер, например news_timeweb.
                  // Дополнительно передаём адрес материала в utm_content, чтобы в кабинете
                  // партнёрки было видно, какая именно статья привела переход
                  campaign={`news_${provider.slug}`}
                  content={slug}
                  goalName="news_click"
                  className="btn btn-brass"
                >
                  Перейти на сайт {provider.name}
                </OutLink>
                <Link href={`/provajdery/${provider.slug}`} className="btn btn-ghost">
                  Обзор и тарифы
                </Link>
                <Link href="/#podbor" className="btn btn-ghost">
                  Подобрать сервер
                </Link>
              </div>
              <ProviderPromo provider={provider} campaign={`news_${provider.slug}_promo`} content={slug} />
              <p className="disclosure">
                {provider.affiliateStatus === 'active'
                  ? (partnerBonus(provider.slug)
              ? `Переход партнёрский: если вы оформите услугу, мы получим вознаграждение. Цена для вас при этом не меняется. ${provider.name} партнёр сервиса: в подборе «Оптимально» он получает прибавку ${partnerBonus(provider.slug)} баллов, это описано в методологии`
              : 'Переход партнёрский: если вы оформите услугу, мы получим вознаграждение. Цена для вас при этом не меняется, а на позицию провайдера в подборе это не влияет')
                  : 'Обычная ссылка на сайт провайдера, партнёрских отношений с ним у нас нет'}
              </p>
            </div>
          ) : (
            <div className="row" style={{ marginTop: 40 }}>
              <Link href="/#podbor" className="btn btn-brass">
                Подобрать сервер
              </Link>
              <Link href="/catalog" className="btn btn-ghost">
                Каталог тарифов
              </Link>
            </div>
          )}
        </div>
      </section>

      {others.length > 0 && (
        <section className="section-tight paper-alt">
          <div className="wrap">
            <div className="eyebrow">
              <span className="label">Читать дальше</span>
            </div>
            <div className="cards cards-2">
              {others.map((p) => (
                <Link key={p.slug} href={`/novosti/${p.slug}`} className="card">
                  <div className="card-top">
                    <span className="badge">{rubricName(p.rubric)}</span>
                    {p.fresh && <span className="badge badge-brass">Новое</span>}
                  </div>
                  <h3 style={{ fontSize: '1.1rem' }}>{p.title}</h3>
                  <p className="faint" style={{ margin: 0 }}>{p.description}</p>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}
    </>
  );
}
