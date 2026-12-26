import Link from 'next/link';
import Landing from '@/components/Landing';
import OutLink from '@/components/OutLink';
import CheapOwn from '@/components/CheapOwn';
import { getProvider } from '@/lib/data';
import { checkedLine, planName, priceText, yearOf } from '@/lib/answer-first';
import { price, plural, termShort } from '@/lib/format';

/* Свой отбор под задачу с причиной и кнопкой провайдера (25.12.2026, Цикл, план 384):
   включается полем picks у посадочной в lib/cheap-pages.js */
function Picks({ c }) {
  if (!c.picks?.length) return null;
  return (
    <div style={{ marginTop: 36 }}>
      <div className="eyebrow">
        <span className="label">Наш отбор</span>
      </div>
      <h2 id="s-otbor">{c.picksH2 || 'Какой тариф брать под задачу'}</h2>
      <div className="tbl-wrap mt">
        <div className="tbl-scroll">
          <table className="tbl">
            <thead>
              <tr>
                <th>Зачем этот тариф</th>
                <th>Провайдер и тариф</th>
                <th>Конфигурация</th>
                <th style={{ textAlign: 'right' }}>В месяц</th>
                <th style={{ textAlign: 'right' }}>За год</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {c.picks.map(({ label, why, plan: p }) => {
                const pr = getProvider(p.providerSlug);
                return (
                  <tr key={p.id}>
                    <td>
                      <strong>{label}</strong>
                      <div className="faint" style={{ fontSize: '0.85rem' }}>{why}</div>
                    </td>
                    <td>
                      <Link href={`/provajdery/${p.providerSlug}/`} style={{ textDecoration: 'none', fontWeight: 600 }}>{pr?.name || p.providerSlug}</Link> {p.name}
                    </td>
                    <td className="td-num">{p.cpu} × {p.ram} ГБ, {p.disk} ГБ {p.diskType}</td>
                    <td className="td-price" style={{ textAlign: 'right' }}>
                      {price(p.priceRub)}
                      {termShort(p) && <div className="faint" style={{ fontSize: '0.75rem', fontWeight: 400 }}>{termShort(p)}</div>}
                    </td>
                    <td className="td-num" style={{ textAlign: 'right' }}>{price(p.priceRub * 12)}</td>
                    <td style={{ textAlign: 'right' }}>
                      {pr && (
                        <OutLink provider={pr} campaign={c.campaign} content="picks" className="btn btn-ghost btn-sm">
                          Открыть
                        </OutLink>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
      <p className="faint mt">Цены из каталога ServerCalc, проверены по сайтам провайдеров. Год считается как 12 месячных платежей без скидок за предоплату</p>
    </div>
  );
}

const norm = (x) => (x && typeof x === 'object' && x.label ? { href: x.href, text: x.label } : x);
const normPara = (p) => (Array.isArray(p) ? p.map(norm) : p);

export function cheapMeta(c, path) {
  const from = c.first ? `: от ${price(c.first.priceRub)}/мес` : '';
  return {
    title: { absolute: `${c.h1} в ${yearOf(c.checked)}${from}` },
    description: c.first
      ? `${c.plans.length} ${plural(c.plans.length, 'тариф', 'тарифа', 'тарифов')}, сначала самые дешёвые. Самый доступный: ${planName(c.first)} за ${priceText(c.first)}. Цены проверены по сайтам провайдеров`
      : `${c.h1}: тарифы с проверенной ценой`,
    alternates: { canonical: path },
  };
}

export default function CheapLanding({ c, path }) {
  if (c.own && c.first) return <CheapOwn c={c} path={path} />;
  const crumbs = [{ href: '/deshevye-vps', label: 'Дешёвые VPS' }];
  if (c.crumb) crumbs.push({ href: path, label: c.crumb });
  return (
    <Landing
      path={path}
      crumbs={crumbs}
      eyebrow={checkedLine(c.checked)}
      title={`${c.h1} в ${yearOf(c.checked)}`}
      lead={c.lead}
      badges={[
        c.first ? `от ${price(c.first.priceRub)} в месяц` : 'нет свежих цен',
        `${c.plans.length} ${plural(c.plans.length, 'тариф', 'тарифа', 'тарифов')}`,
        `${c.provCount} ${plural(c.provCount, 'провайдер', 'провайдера', 'провайдеров')}`,
      ]}
      table={{
        h2: c.name,
        lead: 'Каждая цена сверена со страницей тарифов провайдера. Если низкая месячная цена действует только при оплате за год или дольше, это написано под ценой',
        plans: c.plans,
        checked: c.checked,
        campaign: c.campaign,
        highlight: c.highlight,
      }}
      sections={c.sections.map((s) => ({ h2: s.h2, paras: s.paras.map(normPara) }))}
      midAfter={0}
      midCta={{ title: 'Подберите под свою задачу.', text: 'Калькулятор фильтрует по задаче, региону, бюджету и способу оплаты и показывает только тарифы, которые подходят под все условия.', href: '/#podbor', label: 'Открыть подбор', second: { href: '/catalog/', label: 'Весь каталог' } }}
      afterTable={<Picks c={c} />}
      faq={c.faq}
      related={c.related}
      readAlso={c.read}
    />
  );
}
