import Link from 'next/link';
import PageHead from '@/components/PageHead';
import Toc from '@/components/Toc';
import JsonLd from '@/components/JsonLd';
import FaqBlock from '@/components/FaqBlock';
import OutLink from '@/components/OutLink';
import PromoCode from '@/components/PromoCode';
import Facts from '@/components/Facts';
import { checkedLine, dmy } from '@/lib/answer-first';
import { price } from '@/lib/format';
import { absUrl } from '@/lib/site';

/**
 * Страница сравнения со своим разбором (26.12.2026): одна таблица шагов памяти вместо пяти
 * повторяющихся разделов и полного списка тарифов. Тексты пары в lib/pair-own.js
 */
const Para = ({ p }) => (
  <p className="dim">
    {(Array.isArray(p) ? p : [p]).map((s, i) => (typeof s === 'string' ? <span key={i}>{s}</span> : <Link key={i} href={s.href} className="link-brass">{s.text}</Link>))}
  </p>
);
const cell = (p) => (p ? <><strong style={{ whiteSpace: 'nowrap' }}>{price(p.priceRub)}</strong><div className="faint" style={{ fontSize: '0.8rem' }}>{p.cpu} × {p.ram} ГБ, {p.disk} {p.diskType}{p.term > 1 ? `, за ${p.term} мес.` : ''}</div></> : 'нет');

export default function PairOwn({ w }) {
  const { A, B, own } = w;
  const path = `/sravnenie/${w.slug}`;
  const title = `${A.name} или ${B.name}`;
  const diffText = ({ diff }) => (diff === null ? 'сравнить не с чем' : Math.abs(diff) < 15 ? 'поровну' : `${diff > 0 ? B.name : A.name}, на ${price(Math.abs(diff))}`);
  return (
    <>
      <JsonLd
        data={{
          '@context': 'https://schema.org', '@type': 'WebPage', inLanguage: 'ru-RU', name: title, url: absUrl(`${path}/`), dateModified: w.modified,
          mainEntity: { '@type': 'ItemList', name: title, itemListElement: [A, B].map((s, i) => ({ '@type': 'ListItem', position: i + 1, name: s.name, url: absUrl(`/provajdery/${s.slug}/`) })) },
        }}
      />
      <PageHead
        eyebrow={checkedLine(w.checked)}
        title={w.title}
        lead={w.lead}
        crumbs={[{ href: '/sravnenie', label: 'Сравнение' }, { href: path, label: title }]}
      >
        <div className="row mt">
          <OutLink provider={A.provider} campaign={w.campaign} className="btn btn-brass">{`Сайт ${A.name}`}</OutLink>
          <OutLink provider={B.provider} campaign={w.campaign} className="btn btn-ghost">{`Сайт ${B.name}`}</OutLink>
        </div>
      </PageHead>
      <Toc items={[{ id: 's-ceny', label: 'Цены по шагам памяти' }, { id: 's-komu', label: 'Кому что' }, ...own.sections.map((s, i) => ({ id: `s-${i + 1}`, label: s.h2 })), { id: 's-faq', label: 'Вопросы' }]} />

      <section className="section paper">
        <div className="wrap" style={{ maxWidth: 960 }}>
          <h2 id="s-ceny">Сколько стоит одинаковая память у {A.name} и {B.name}</h2>
          <Facts
            cols={['Память от', A.name, B.name, 'Дешевле']}
            rows={w.steps.map((s) => [`${s.ram} ГБ`, cell(s.a), cell(s.b), diffText(s)])}
            note={`В строке самый дешёвый тариф с памятью не меньше указанной, в любой стране, на ${dmy(w.checked)}`}
          />
        </div>
      </section>

      <section className="section paper-alt">
        <div className="wrap">
          <h2 id="s-komu" style={{ marginBottom: 18 }}>Кому {A.name}, а кому {B.name}</h2>
          <div className="grid-2">
            {[[A, own.forA], [B, own.forB]].map(([s, why]) => (
              <div key={s.slug}>
                <h3>{s.name} берут, когда</h3>
                <ul className="list-check">{why.map((t) => <li key={t}>{t}</li>)}</ul>
                {s.promos.map((p) => (
                  <p key={p.id || p.title} className="dim mt">{p.title}{p.code && <> <PromoCode code={p.code} provider={s.slug} /></>}</p>
                ))}
                <div className="row mt">
                  <OutLink provider={s.provider} campaign={w.campaign} content="verdict" className="btn btn-brass btn-sm">{`Тарифы ${s.name}`}</OutLink>
                  <Link href={`/provajdery/${s.slug}/`} className="btn btn-ghost btn-sm">{`Обзор ${s.name}`}</Link>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {own.sections.map((s, i) => (
        <section className={`section ${i % 2 ? 'paper-alt' : 'paper'}`} key={s.h2}>
          <div className="wrap" style={{ maxWidth: 860 }}>
            <h2 id={`s-${i + 1}`} style={{ marginBottom: 14 }}>{s.h2}</h2>
            <div className="stack">{s.paras.map((p, j) => <Para key={j} p={p} />)}</div>
          </div>
        </section>
      ))}

      <div id="s-faq"><FaqBlock title={`${A.name} и ${B.name}: что ещё спрашивают`} faq={w.faq} /></div>

      <section className="section-tight paper-alt">
        <div className="wrap">
          <div className="chips">
            {w.related.map((r) => <Link key={r.href} href={r.href} className="chip chip-light">{r.label || r.text}</Link>)}
            <Link href="/kalkulyator" className="chip chip-light">Подобрать в калькуляторе</Link>
          </div>
        </div>
      </section>
    </>
  );
}
