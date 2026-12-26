import Link from 'next/link';
import PageHead from '@/components/PageHead';
import Toc from '@/components/Toc';
import JsonLd from '@/components/JsonLd';
import FaqBlock from '@/components/FaqBlock';
import AnswerTable from '@/components/AnswerTable';
import PickCards from '@/components/PickCards';
import Facts from '@/components/Facts';
import { checkedLine, dmy, planName, planSentence, yearOf } from '@/lib/answer-first';
import { price, plural } from '@/lib/format';
import { absUrl } from '@/lib/site';

/** Страница «дешёвые VPS» со своим отбором, таблицей и ошибками (26.12.2026). Тексты в lib/cheap-own.js */
const Para = ({ p }) => (
  <p className="dim">
    {(Array.isArray(p) ? p : [p]).map((s, i) => (typeof s === 'string' ? <span key={i}>{s}</span> : <Link key={i} href={s.href} className="link-brass">{s.text || s.label}</Link>))}
  </p>
);
const LIMIT = 10;

export default function CheapOwn({ c, path }) {
  const { own } = c;
  const title = `${c.h1} в ${yearOf(c.checked)}`;
  const crumbs = [{ href: '/deshevye-vps', label: 'Дешёвые VPS' }];
  if (c.crumb) crumbs.push({ href: path, label: c.crumb });
  const top = c.plans.slice(0, LIMIT);
  const faq = [{ q: own.firstQ, a: `${planSentence(c.first)}. Цена проверена ${dmy(c.checked)}` }, ...own.faq];
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org', '@type': 'WebPage', inLanguage: 'ru-RU', name: title, url: absUrl(path), dateModified: own.modified,
          mainEntity: {
            '@type': 'ItemList', name: c.name,
            itemListElement: own.picks.map(({ plan: p }, i) => ({ '@type': 'ListItem', position: i + 1, item: { '@type': 'Product', name: planName(p), category: 'VPS', offers: { '@type': 'Offer', priceCurrency: 'RUB', price: Math.round(p.priceRub) } } })),
          },
        }}
      />
      <PageHead
        eyebrow={checkedLine(c.checked)}
        title={title}
        lead={own.lead}
        crumbs={crumbs}
        badges={<><span className="badge badge-brass">от {price(c.first.priceRub)} в месяц</span><span className="badge">{c.plans.length} {plural(c.plans.length, 'тариф', 'тарифа', 'тарифов')}</span></>}
      />
      <Toc
        items={[
          { id: 's-otbor', label: own.picksH2 },
          own.next && { id: 's-next', label: own.next.h2 },
          own.facts && { id: 's-raschet', label: own.facts.h2 },
          ...own.sections.map((s, i) => ({ id: `s-${i + 1}`, label: s.h2 })),
          !own.next && { id: 's-tablica', label: c.name },
          { id: 's-faq', label: 'Частые вопросы' },
        ]}
      />

      <section className="section paper">
        <div className="wrap">
          <h2 id="s-otbor" style={{ marginBottom: 18 }}>{own.picksH2}</h2>
          <PickCards picks={own.picks} campaign={c.campaign} />
          <div className="row mt">
            <Link href="/#podbor" className="btn btn-brass">Подобрать под свои условия</Link>
          </div>
        </div>
      </section>

      {own.next?.plans.length > 0 && (
        <section className="section-tight paper">
          <div className="wrap">
            <h2 id="s-next" style={{ marginBottom: 12 }}>{own.next.h2}</h2>
            <p className="dim mb">{own.next.lead}</p>
            <AnswerTable plans={own.next.plans} campaign={c.campaign} />
          </div>
        </section>
      )}

      {own.facts && (
        <section className="section paper-alt">
          <div className="wrap" style={{ maxWidth: 900 }}>
            <h2 id="s-raschet" style={{ marginBottom: 12 }}>{own.facts.h2}</h2>
            {own.facts.lead && <p className="dim">{own.facts.lead}</p>}
            <Facts cols={own.facts.cols} rows={own.facts.rows} note={own.facts.note} />
          </div>
        </section>
      )}

      {own.sections.map((s, i) => (
        <section className={`section ${i % 2 ? 'paper-alt' : 'paper'}`} key={s.h2}>
          <div className="wrap" style={{ maxWidth: 860 }}>
            <h2 id={`s-${i + 1}`} style={{ marginBottom: 14 }}>{s.h2}</h2>
            <div className="stack">{s.paras.map((p, j) => <Para key={j} p={p} />)}</div>
          </div>
        </section>
      ))}

      <section className="section paper">
        <div className="wrap" style={{ maxWidth: 860 }}>
          <h2 id="s-oshibki" style={{ marginBottom: 14 }}>На чём здесь теряют деньги</h2>
          <ul className="list-check list-minus">{own.mistakes.map((m) => <li key={m}>{m}</li>)}</ul>
        </div>
      </section>

      {!own.next && (
        <section className="section paper-alt">
          <div className="wrap">
            <h2 id="s-tablica" style={{ marginBottom: 18 }}>{c.name}: {top.length < c.plans.length ? `первые ${top.length} по цене` : 'все тарифы по цене'}</h2>
            <AnswerTable plans={top} campaign={c.campaign} highlight={c.highlight} />
            <div className="row mt">
              <Link href="/catalog/" className="btn btn-ghost">Весь каталог с сортировкой</Link>
            </div>
          </div>
        </section>
      )}

      <div id="s-faq"><FaqBlock title="Частые вопросы" faq={faq} /></div>

      <section className="section-tight paper-alt">
        <div className="wrap">
          <div className="chips">
            {[...c.related, ...c.read].slice(0, 9).map((r) => <Link key={r.href} href={r.href} className="chip chip-light">{r.label}</Link>)}
          </div>
        </div>
      </section>
    </>
  );
}
