import FeaturedPartner from '@/components/FeaturedPartner';
import PageHead from '@/components/PageHead';
import Link from 'next/link';
import OutLink from '@/components/OutLink';
import { WHY_PROVIDER } from '@/lib/provider-why';
import { paymentList } from '@/lib/payments';
import JsonLd from '@/components/JsonLd';
import FaqBlock from '@/components/FaqBlock';
import Facts from '@/components/Facts';
import { PROVIDERS, PAGE_PROVIDERS, STATS, isPageOnly, plansOf, sortForProvidersPage } from '@/lib/data';
import { CAMPAIGN } from '@/lib/utm';
import { plural, price, ruDate } from '@/lib/format';
import { byPrice } from '@/lib/answer-first';
import { absUrl } from '@/lib/site';

export const metadata = {
  title: 'Провайдеры VPS (ВПС): сравнение и рейтинг',
  description:
    'Сравнение и рейтинг VPS-провайдеров (ВПС): российские и зарубежные, с партнёрством и без. У каждого своя страница с тарифами, ценами и ограничениями',
  alternates: { canonical: '/provajdery' },
};

const at = (slug, ram) => plansOf(slug).filter((p) => p.ram >= ram).sort(byPrice)[0] || null;

/** 26.12.2026: одинаковые столбцы вместо карточек с описанием из обзора. Порядок прежний */
function CompareTable({ list }) {
  return (
    <div className="tbl-wrap">
      <div className="tbl-scroll">
        <table className="tbl">
          <thead>
            <tr>
              <th>Провайдер</th>
              <th>За чем к нему идут</th>
              <th>От 2 ГБ</th>
              <th>От 8 ГБ</th>
              <th>Оплата</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {list.map((p) => {
              const [two, eight] = [at(p.slug, 2), at(p.slug, 8)];
              return (
                <tr key={p.slug}>
                  <td><Link href={`/provajdery/${p.slug}/`} style={{ textDecoration: 'none', fontWeight: 600 }}>{p.name}</Link></td>
                  <td className="dim" style={{ minWidth: 240 }}>{WHY_PROVIDER[p.slug] || p.pros?.[0]}</td>
                  <td className="td-price">{two ? price(two.priceRub) : 'уточняется'}</td>
                  <td className="td-price">{eight ? price(eight.priceRub) : 'нет'}</td>
                  <td className="faint">{paymentList(p.slug).join(', ') || 'на сайте'}</td>
                  <td style={{ textAlign: 'right' }}>
                    <OutLink provider={p} campaign={CAMPAIGN.providers} content={p.slug} className="btn btn-brass btn-sm">Тарифы</OutLink>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export default function ProvidersPage() {
  // Провайдеры «только страница» (pageOnly) в подборе и списках не стоят, но обзор у них есть.
  // Без ссылки отсюда страница остаётся сиротой: на /provajdery/racknerd/ не вела ни одна ссылка (аудит 17.12.2026)
  const pageOnly = PAGE_PROVIDERS.filter((p) => isPageOnly(p.slug));
  const ru = PROVIDERS.filter((p) => p.country === 'RU');
  const intl = PROVIDERS.filter((p) => p.country !== 'RU');
  const provs = `${PROVIDERS.length} ${plural(PROVIDERS.length, 'провайдер', 'провайдера', 'провайдеров')}`;
  const plans = `${STATS.plans} ${plural(STATS.plans, 'тариф', 'тарифа', 'тарифов')}`;
  // 08.11.2026: вопрос «Где сравнить цены VPS разных провайдеров?» из опроса нейросетей
  const faq = [
    {
      q: 'Где сравнить цены VPS разных провайдеров',
      a: `На этой странице и в каталоге ServerCalc: ${provs} и ${plans} с ценой, проверенной ${ruDate(STATS.verifiedAt)}. В каталоге все тарифы одной таблицей с ценой за гигабайт памяти и датой проверки, калькулятор на главной подбирает тариф под задачу, ресурсы и бюджет. Цены сверяем с сайтами провайдеров раз в неделю, тариф без проверки дольше ${STATS.staleDays} дней скрываем`,
    },
    {
      q: 'Чем российские провайдеры отличаются от зарубежных',
      a: 'Российские дают договор и закрывающие документы для юрлиц и хранят данные внутри страны, это важно для 1С и персональных данных. Зарубежные нужны, когда аудитория проекта за пределами России или нужна конкретная страна размещения. Цены зарубежных пересчитаны в рубли по курсу ЦБ',
    },
    {
      q: 'Почему в списке есть провайдеры без партнёрства',
      a: 'Без них сравнение было бы неполным. Провайдер попадает в каталог, если у него есть публичный прайс, который можно проверить, и линейка виртуальных серверов. В подборе партнёры сервиса получают прибавку 10 баллов, это описано в методологии, рекламное место стоит отдельно с пометкой «Реклама»',
    },
  ];

  // Абзац-ответ (план Редакции 373): по две опоры, цена и условие, считаются из каталога
  const cheap = (list, ram, f = () => true) => list.filter((p) => f(p) && at(p.slug, ram)).map((p) => ({ p, plan: at(p.slug, ram) })).sort((a, b) => a.plan.priceRub - b.plan.priceRub)[0];
  const ru2 = cheap(ru, 2);
  const ru8 = cheap(ru, 8);
  const in2 = cheap(intl, 2);
  const rows = [
    ['Сервер в России и рубли', ru2, 'младший тариф с 2 ГБ'],
    ['1С, база, магазин в России', ru8, 'от 8 ГБ памяти'],
    ['Платить только за часы', cheap(PROVIDERS, 2, (p) => p.features?.hourly), 'временные стенды'],
    ['Проверить до оплаты', cheap(PROVIDERS, 4, (p) => p.features?.testPeriod), 'есть тестовый период, 4 ГБ'],
    ['Зарубежный сервер и карта МИР', cheap(intl, 2, (p) => paymentList(p.slug).includes('карта МИР')), 'от 2 ГБ'],
    ['Минимум за рубежом', in2, 'от 2 ГБ, зарубежная карта'],
  ].filter((r) => r[1]);

  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Провайдеры виртуальных серверов',
          numberOfItems: PROVIDERS.length,
          itemListElement: PROVIDERS.map((p, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            name: p.name,
            url: absUrl(`/provajdery/${p.slug}`),
          })),
        }}
      />

      <PageHead
        eyebrow="Провайдеры"
        title="Провайдеры в сравнении"
        lead={`Сравнение VPS-провайдеров: ${provs} и ${plans} с ценой, проверенной ${ruDate(STATS.verifiedAt)}. Каталог намеренно включает провайдеров, с которыми у нас нет партнёрских отношений: без них сравнение было бы неполным, а подбор нечестным`}
        crumbs={[{ href: '/provajdery', label: 'Провайдеры' }]}
        badges={
          <>
            <span className="badge badge-brass">{STATS.plans} {plural(STATS.plans, 'тариф с проверенной ценой', 'тарифа с проверенной ценой', 'тарифов с проверенной ценой')}</span>
            <span className="badge">проверено {ruDate(STATS.verifiedAt)}</span>
          </>
        }
      />

      <section className="section paper">
        <div className="wrap" style={{ maxWidth: 960 }}>
          <h2 style={{ marginBottom: 12 }}>С кого начать: ответ по ситуации</h2>
          <p className="dim">
            {ru2 && ru8 && in2 ? `Для сервера в России по цене впереди ${ru2.p.name}: от ${price(ru2.plan.priceRub)} за 2 ГБ${ru8.p.slug === ru2.p.slug ? ` и от ${price(ru8.plan.priceRub)} за 8 ГБ` : `, а за 8 ГБ ${ru8.p.name}: от ${price(ru8.plan.priceRub)}`}. За рубежом дешевле всего ${in2.p.name}, от ${price(in2.plan.priceRub)}. Цена не единственный довод, поэтому ниже провайдеры разложены по задачам.` : ''}
          </p>
          <Facts cols={['Что важно', 'Кто', 'Цена в месяц']} rows={rows.map(([k, r, note]) => [k, <Link key={k} href={`/provajdery/${r.p.slug}/`} className="link-brass">{r.p.name}</Link>, <span key="p">{price(r.plan.priceRub)}<span className="faint" style={{ display: 'block', fontSize: '0.8rem' }}>{note}</span></span>])} note="Берём самый дешёвый подходящий тариф каталога. Удобство панели и поддержку таблица не измеряет" />
        </div>
      </section>

      <section className="section-tight paper">
        <div className="wrap" style={{ maxWidth: 860 }}>
          <h2 style={{ marginBottom: 14 }}>Как сузить двадцать провайдеров до двух</h2>
          <ol className="dim" style={{ paddingLeft: 20, display: 'grid', gap: 10 }}>
            <li>Уберите тех, кому не сможете заплатить. Российская карта сразу отсекает больше половины зарубежных компаний</li>
            <li>Уберите тех, у кого нет нужной страны. Для персональных данных россиян остаются только российские площадки</li>
            <li>Сравните цену на том объёме памяти, который понадобится через полгода, а не сегодня. Колонка «От 8 ГБ» часто меняет порядок</li>
            <li>Двух оставшихся проверьте делом: закажите сервер на день, скопируйте проект и напишите в поддержку вечером в пятницу</li>
          </ol>
          <p className="mt">
            Уже выбираете между двумя? <Link href="/sravnenie/" className="link-brass">Готовые сравнения</Link> показывают цену по шагам памяти
          </p>
        </div>
      </section>

      <section className="section paper">
        <div className="wrap">
          <div className="eyebrow">
            <span className="label">Российские провайдеры</span>
          </div>
          <p className="lead mb">
            Дата-центры в России, договор и закрывающие документы для юрлиц, размещение данных
            внутри страны
          </p>
          <FeaturedPartner place="providers" />
          <CompareTable list={sortForProvidersPage(ru)} />
        </div>
      </section>

      <section className="section paper-alt">
        <div className="wrap">
          <div className="eyebrow">
            <span className="label">Зарубежные провайдеры</span>
          </div>
          <p className="lead mb">
            Локации в Европе, США, ОАЭ и по миру. Подходят, когда аудитория проекта за пределами
            России или нужна конкретная страна размещения
          </p>
          <CompareTable list={sortForProvidersPage(intl)} />
        </div>
      </section>

      <section className="section-tight paper">
        <div className="wrap">
          <div className="notice">
            <strong>Как формируется этот список.</strong> Провайдер попадает в каталог, если у него
            есть публичный прайс, который можно проверить, и линейка виртуальных серверов. Первыми
            стоят провайдеры, с которыми мы работаем напрямую, остальные идут по минимальной цене в
            базе. В подборе на главной порядок задают только условия запроса и цена. Всего в
            базе {PROVIDERS.reduce((n, p) => n + plansOf(p.slug).length, 0)} проверенных тарифов
          </div>
          {pageOnly.length > 0 && (
            <p className="mt">
              Отдельные обзоры провайдеров, которые не участвуют в подборе:{' '}
              {pageOnly.map((p, i) => (
                <span key={p.slug}>
                  {i > 0 && ', '}
                  <a href={`/provajdery/${p.slug}/`}>{p.name}</a>
                </span>
              ))}
            </p>
          )}
        </div>
      </section>

      <FaqBlock title="Частые вопросы о сравнении провайдеров" faq={faq} alt />
    </>
  );
}
