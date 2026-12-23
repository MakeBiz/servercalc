import FeaturedPartner from '@/components/FeaturedPartner';
import Link from 'next/link';
import PageHead from '@/components/PageHead';
import JsonLd from '@/components/JsonLd';
import OutLink from '@/components/OutLink';
import { STATS } from '@/lib/data';
import { price, ruDate } from '@/lib/format';
import { absUrl } from '@/lib/site';
import { checkedLine, yearOf, planName, priceText, dmy } from '@/lib/answer-first';
import { fitDescription } from '@/lib/seo';
import { providerRows, scoreRows, FEATURE_NAMES } from '@/lib/provider-stats';

/**
 * «Лучший VPS-хостинг в России 2026» (21.10.2026): рейтинг по открытой формуле на ценах,
 * сверенных с сайтами провайдеров. Нейросети на этот вопрос цитируют habr, vc и рейтинги
 * с методикой, поэтому сначала ответ, потом формула и таблица с датой
 */
const PATH = '/luchshie-vps-rossii';
const ROWS = scoreRows(providerRows('ru'));
const CHECKED = ROWS.reduce((m, r) => (r.verifiedAt > m ? r.verifiedAt : m), STATS.verifiedAt);
const TOP = ROWS.slice(0, 3);
const YEAR = yearOf(CHECKED);
// 23.12.2026, цикл 14.12 «не в поиске Яндекса»: первый экран отвечает рейтингом из семи мест,
// ценой «от» среди тарифов с 2 ГБ и датой сверки; всё считается из каталога при сборке
const TOP7 = ROWS.slice(0, 7);
const CHEAP2 = ROWS.length ? [...ROWS].sort((a, b) => a.twoGb.priceRub - b.twoGb.priceRub)[0] : null;

export const metadata = {
  title: { absolute: `Рейтинг VPS в России ${YEAR}: лучшие VPS-хостинги, цены на ${dmy(CHECKED)}` },
  description: TOP.length
    ? fitDescription(`Рейтинг VPS в России: ${ROWS.length} провайдеров по открытой формуле, 60 баллов надёжность и 40 цена тарифа с 2 ГБ${CHEAP2 ? ` (от ${price(CHEAP2.twoGb.priceRub)} в месяц)` : ''}. Первые три: ${TOP.map((r) => r.name).join(', ')}`, [`Цены проверены ${dmy(CHECKED)}`])
    : 'Рейтинг VPS-хостинга в России по открытой формуле',
  alternates: { canonical: `${PATH}/` },
};

export default function BestRuPage() {
  const lead = TOP7.length
    ? `Рейтинг VPS в России на ${dmy(CHECKED)}: ${TOP7.map((r, i) => `${i + 1}. ${r.name} (${r.score} из 100, 2 ГБ за ${price(r.twoGb.priceRub)})`).join(', ')}.${CHEAP2 ? ` Самый дешёвый тариф с 2 ГБ среди ${ROWS.length} провайдеров стоит ${priceText(CHEAP2.twoGb)} у ${CHEAP2.name}.` : ''} Баллы считаются по открытой формуле из цен, сверенных с сайтами провайдеров ${dmy(CHECKED)}.`
    : '';

  const faq = [
    {
      q: `Какой VPS-хостинг лучший в России в ${YEAR} году`,
      a: TOP.length ? `По нашей формуле на ${dmy(CHECKED)}: ${TOP.map((r) => `${r.name} (${r.score} из 100)`).join(', ')}. Лучший выбор всё равно зависит от задачи: боту важнее цена, магазину и 1С возможности и надёжность` : '',
    },
    {
      q: 'Как считается рейтинг',
      a: '60 баллов за надёжность провайдера (почасовая оплата, страны с серверами, опыт на рынке, защита от DDoS и бэкапы, российская компания с документами, NVMe, сервисы кроме VPS, канал, панель, тест) и 40 за цену самого дешёвого тарифа с 2 ГБ памяти, минус 5, если цена в месяц только при предоплате. Партнёры сервиса получают прибавку 10 баллов, подробно на странице методологии',
    },
    {
      q: 'Чем рейтинг отличается от индекса цен VPS',
      a: `Рейтинг сравнивает провайдеров между собой: кому сколько баллов за надёжность и цену тарифа с 2 ГБ на ${dmy(CHECKED)}. Индекс цен VPS сравнивает месяцы: какие тарифы подорожали или подешевели и где сейчас самые дешёвые конфигурации. Выбирать провайдера удобнее по рейтингу, следить за ценами по индексу`,
    },
    ...(CHEAP2
      ? [{
          q: 'Сколько стоит самый дешёвый VPS с 2 ГБ в рейтинге',
          a: `${priceText(CHEAP2.twoGb)}: ${planName(CHEAP2.twoGb)}, ${CHEAP2.twoGb.cpu} × ${CHEAP2.twoGb.ram} ГБ, у ${CHEAP2.name}. Цена сверена ${dmy(CHEAP2.verifiedAt)}. Если нужен тариф дешевле и хватит 1 ГБ, смотрите подборку дешёвых VPS`,
        }]
      : []),
    {
      q: 'Насколько свежие цены',
      a: `Каждый тариф сверен с сайтом провайдера, последняя сверка ${dmy(CHECKED)}. Сверяем раз в неделю, тариф без проверки дольше ${STATS.staleDays} дней скрываем`,
    },
  ];

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: faq.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
        }}
      />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'WebPage',
          inLanguage: 'ru-RU',
          name: `Лучший VPS-хостинг в России ${YEAR}`,
          url: absUrl(PATH),
          dateModified: CHECKED,
          mainEntity: {
            '@type': 'ItemList',
            name: `Рейтинг VPS-хостинга в России, ${YEAR}`,
            itemListOrder: 'https://schema.org/ItemListOrderDescending',
            itemListElement: ROWS.map((r, i) => ({
              '@type': 'ListItem',
              position: i + 1,
              name: `${r.name}, ${r.score} из 100`,
              item: {
                '@type': 'Product',
                name: planName(r.twoGb),
                brand: { '@type': 'Brand', name: r.name },
                category: 'VPS',
                offers: { '@type': 'Offer', price: Math.round(r.twoGb.priceRub), priceCurrency: 'RUB', availability: 'https://schema.org/InStock' },
              },
            })),
          },
        }}
      />

      <PageHead
        eyebrow={checkedLine(CHECKED)}
        title={`Рейтинг VPS в России ${YEAR}: лучшие VPS-хостинги`}
        lead={lead}
        crumbs={[{ href: '/vps/rossiya', label: 'VPS в России' }, { href: PATH, label: 'Рейтинг' }]}
        badges={
          <>
            <span className="badge badge-brass">{ROWS.length} провайдеров</span>
            <span className="badge">открытая формула</span>
            <span className="badge">партнёрам сервиса +10 баллов, раскрыто в методологии</span>
          </>
        }
      />

      <section className="section paper">
        <div className="wrap">
          <FeaturedPartner place="best" />
          <h2>Рейтинг по баллам</h2>
          <div className="tbl-wrap mt">
            <div className="tbl-scroll">
              <table className="tbl">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Провайдер</th>
                    <th>Баллы</th>
                    <th>Надёжность, из 60</th>
                    <th>Цена, из 40</th>
                    <th>Тариф с 2 ГБ</th>
                    <th>Возможности</th>
                    <th>Проверено</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {ROWS.map((r, i) => (
                    <tr key={r.slug}>
                      <td className="td-num faint">{String(i + 1).padStart(2, '0')}</td>
                      <td><Link href={`/provajdery/${r.slug}`} style={{ textDecoration: 'none', fontWeight: 600 }}>{r.name}</Link></td>
                      <td className="td-num" title={`надёжность ${r.parts.quality} из 60, цена ${r.parts.price} из 40${r.parts.penalty ? `, предоплата -${r.parts.penalty}` : ''}${r.parts.bonus ? `, партнёр сервиса +${r.parts.bonus}` : ''}`}><strong>{r.score}</strong></td>
                      <td className="td-num">{r.parts.quality}</td>
                      <td className="td-num">{r.parts.price}{r.parts.penalty ? <span className="faint"> −{r.parts.penalty}</span> : null}{r.parts.bonus ? <span className="faint"> +{r.parts.bonus}</span> : null}</td>
                      <td>{r.twoGb.name}, {r.twoGb.cpu} × {r.twoGb.ram} ГБ<div className="faint" style={{ fontSize: '0.8rem' }}>{priceText(r.twoGb)}</div></td>
                      <td className="faint">{r.features.map((k) => FEATURE_NAMES[k]).join(', ') || 'нет данных'}</td>
                      <td className="td-num faint">{ruDate(r.verifiedAt)}</td>
                      <td style={{ textAlign: 'right' }}><OutLink provider={r.provider} campaign="luchshie_vps_rossii" content={r.slug}>Перейти</OutLink></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
          <p className="faint mt">В колонке цены минус означает штраф за предоплату дольше месяца, плюс раскрытую прибавку партнёрам сервиса. Изменения цен по месяцам смотрите в <Link href="/indeks-cen-vps">индексе цен VPS</Link>, все тарифы с серверами в России на странице <Link href="/vps/rossiya">VPS в России</Link>, самые дешёвые в подборке <Link href="/deshevye-vps">дешёвых VPS</Link></p>
          <div className="row mt">
            <Link href="/kalkulyator" className="btn btn-brass">Подобрать сервер под задачу</Link>
          </div>
        </div>
      </section>

      <section className="section paper-alt">
        <div className="wrap">
          <h2>Как считаются баллы</h2>
          <ul className="list-check">
            <li>60 баллов: надёжность провайдера. Опыт на рынке до 14, российская компания с договором и документами 8, защита от DDoS и бэкапы по 5, почасовая оплата 4, тест 2, панель 2, сервисы кроме VPS до 10; сумма из 50 пересчитывается в 60</li>
            <li>40 баллов: цена самого дешёвого тарифа с 2 ГБ памяти в России, самый дешёвый получает 40, остальные по корню из отношения цен</li>
            <li>минус 5: цена в месяц доступна только при предоплате дольше месяца</li>
            <li>Та же формула «Оптимально» стоит по умолчанию в калькуляторе подбора, подробно на странице методологии</li>
          </ul>
          <div className="row mt-lg">
            <Link href="/vps/rossiya" className="btn btn-ghost">Все тарифы в России</Link>
            <Link href="/kalkulyator" className="btn btn-ghost">Калькулятор конфигурации</Link>
            <Link href="/metodologiya" className="btn btn-ghost">Методология подбора</Link>
          </div>
        </div>
      </section>

      <section className="section paper">
        <div className="wrap">
          <h2 style={{ marginBottom: 26 }}>Вопросы о рейтинге</h2>
          <div className="stack-lg">
            {faq.map((f) => (
              <div key={f.q}><h3>{f.q}</h3><p className="dim">{f.a}</p></div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
