import Link from 'next/link';
import { TASKS, VISIBLE_PLANS, plansOf, getProvider } from '@/lib/data';
import { taskContent } from '@/lib/task-content';
import { TASK_HUB } from '@/lib/task-extra';
import { price, ruDate, termShort } from '@/lib/format';

/**
 * Свой отбор на обзоре провайдера (18.12.2026, решение Антона после вылета обзоров из Яндекса
 * 14.12.2026 как малоценных): какой тариф этого провайдера брать под каждую задачу и сколько он
 * стоит против рынка на той же конфигурации. Всё считается из базы при сборке, поэтому у каждого
 * провайдера таблицы свои и цены всегда на дату сверки
 */
export const REBUILT_PROVIDERS = new Set(['adminvps', 'ethernetservers', 'fornex', 'fozzy', 'racknerd', 'regru', 'vdsina', 'vpsorg']);

const SKIP_TASKS = new Set(['gpu', 'windows']);
const MARKET_CONFIGS = [
  { cpu: 1, ram: 1 },
  { cpu: 1, ram: 2 },
  { cpu: 2, ram: 4 },
  { cpu: 4, ram: 8 },
  { cpu: 8, ram: 16 },
];

const byPrice = (a, b) => a.priceRub - b.priceRub;
const fits = (p, c) => p.cpu >= c.cpu && p.ram >= c.ram;

function median(nums) {
  const s = [...nums].sort((a, b) => a - b);
  if (!s.length) return null;
  const m = Math.floor(s.length / 2);
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
}

function where(p) {
  return p.location || { ru: 'Россия', eu: 'Европа', us: 'США', asia: 'Азия', kz: 'Казахстан', global: 'несколько регионов' }[p.geo] || p.geo;
}

/** Под каждую задачу провайдера: самый дешёвый его тариф на рабочем уровне задачи, иначе на минимальном */
export function providerTaskRows(slug) {
  const provider = getProvider(slug);
  const plans = plansOf(slug);
  const rows = [];
  for (const t of TASKS) {
    if (SKIP_TASKS.has(t.slug) || !(provider?.tasks || []).includes(t.slug)) continue;
    const sizing = taskContent(t.slug)?.sizing || [];
    const [min, work] = sizing;
    if (!min) continue;
    let level = 'рабочий';
    let p = work ? plans.filter((x) => fits(x, work)).sort(byPrice)[0] : null;
    if (!p) {
      level = 'минимальный';
      p = plans.filter((x) => fits(x, min)).sort(byPrice)[0];
    }
    if (!p) continue;
    const target = level === 'рабочий' ? work : min;
    const oversize = p.ram > target.ram * 2 || p.cpu > target.cpu * 2;
    rows.push({ task: t, plan: p, level, target, oversize, key: TASK_HUB[t.slug]?.key });
  }
  return rows;
}

/** Цена провайдера против рынка на одинаковых конфигурациях */
export function providerMarketRows(slug) {
  const plans = plansOf(slug);
  const rows = [];
  const used = new Set();
  // от старших конфигураций к младшим: один тариф провайдера сравниваем только в ближайшем к нему классе
  for (const c of [...MARKET_CONFIGS].reverse()) {
    const own = plans.filter((p) => fits(p, c) && p.cpu <= c.cpu * 2 && p.ram <= c.ram * 2).sort(byPrice)[0];
    if (!own || used.has(own.id)) continue;
    used.add(own.id);
    const market = VISIBLE_PLANS.filter((p) => p.providerSlug !== slug && fits(p, c) && p.cpu <= c.cpu * 2 && p.ram <= c.ram * 2);
    if (market.length < 3) continue;
    const med = median(market.map((p) => p.priceRub));
    const cheapest = [...market].sort(byPrice)[0];
    const diff = Math.round(((own.priceRub - med) / med) * 100);
    rows.push({ c, own, med, cheapest, diff, n: market.length });
  }
  return rows.reverse();
}

export default function ProviderPicks({ slug }) {
  const provider = getProvider(slug);
  if (!provider || !REBUILT_PROVIDERS.has(slug)) return null;
  const taskRows = providerTaskRows(slug);
  const marketRows = providerMarketRows(slug);
  if (!taskRows.length && !marketRows.length) return null;
  const checked = plansOf(slug).map((p) => p.verifiedAt).sort().pop();
  const name = provider.name;
  const cheaper = marketRows.filter((r) => r.diff < 0).length;

  return (
    <>
      {taskRows.length > 0 && (
        <section className="section paper" id="pod-zadachu">
          <div className="wrap">
            <div className="eyebrow">
              <span className="label">Наш отбор</span>
            </div>
            <h2>Какой тариф {name} брать под задачу</h2>
            <p className="lead mb">
              Для каждой задачи, которую заявляет {name}, мы взяли из его линейки самый дешёвый тариф,
              который закрывает рабочую конфигурацию этой задачи. Если рабочей нет, показываем
              минимальную и пишем об этом. Цены из нашей базы, проверены {ruDate(checked)}
            </p>
            <div className="tbl-wrap">
              <div className="tbl-scroll">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Задача</th>
                      <th>Тариф {name}</th>
                      <th>Почему он</th>
                      <th style={{ textAlign: 'right' }}>В месяц</th>
                    </tr>
                  </thead>
                  <tbody>
                    {taskRows.map(({ task, plan: p, level, target, oversize, key }) => (
                      <tr key={task.slug}>
                        <td>
                          <Link href={`/vps-dlya/${task.slug}`} style={{ fontWeight: 600 }}>{task.name}</Link>
                          {key && <div className="faint" style={{ fontSize: '0.85rem' }}>решает {key}</div>}
                        </td>
                        <td>
                          {p.name}
                          <div className="faint" style={{ fontSize: '0.85rem' }}>{p.cpu} × {p.ram} ГБ, {p.disk} ГБ {p.diskType}, {where(p)}</div>
                        </td>
                        <td className="dim" style={{ fontSize: '0.92rem' }}>
                          {oversize
                            ? `Задаче хватает ${target.cpu} × ${target.ram} ГБ, но тарифа ближе к этому у ${name} в нашей базе нет: ближайший с большим запасом`
                            : level === 'рабочий'
                            ? `Рабочий уровень задачи ${target.cpu} × ${target.ram} ГБ, это самый дешёвый тариф ${name}, который его закрывает`
                            : `Рабочего уровня ${name} в базе не закрывает, этот тариф тянет только минимум ${target.cpu} × ${target.ram} ГБ`}
                        </td>
                        <td className="td-price" style={{ textAlign: 'right' }}>
                          {price(p.priceRub)}
                          {termShort(p) && <div className="faint" style={{ fontSize: '0.75rem', fontWeight: 400 }}>{termShort(p)}</div>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}

      {marketRows.length > 0 && (
        <section className="section paper-alt" id="protiv-rynka">
          <div className="wrap">
            <div className="eyebrow">
              <span className="label">Цена против рынка</span>
            </div>
            <h2>{name} против других провайдеров на тех же конфигурациях</h2>
            <p className="lead mb">
              Сравнили самый дешёвый тариф {name} на каждой конфигурации с медианой по остальным
              провайдерам базы. В сравнение идут тарифы не больше чем вдвое мощнее, чтобы не ставить
              рядом 1 ГБ и 8 ГБ.{' '}
              {cheaper === marketRows.length
                ? `На всех ${marketRows.length} конфигурациях ${name} дешевле медианы`
                : cheaper === 0
                  ? `На всех ${marketRows.length} конфигурациях ${name} дороже медианы: платите за то, что перечислено в сильных сторонах`
                  : `Дешевле медианы на ${cheaper} из ${marketRows.length} конфигураций`}
            </p>
            <div className="tbl-wrap">
              <div className="tbl-scroll">
                <table className="tbl">
                  <thead>
                    <tr>
                      <th>Конфигурация</th>
                      <th>{name}</th>
                      <th style={{ textAlign: 'right' }}>Медиана рынка</th>
                      <th style={{ textAlign: 'right' }}>Разница</th>
                      <th>Дешевле всех у других</th>
                    </tr>
                  </thead>
                  <tbody>
                    {marketRows.map(({ c, own, med, cheapest, diff, n }) => (
                      <tr key={`${c.cpu}-${c.ram}`}>
                        <td className="td-num">от {c.cpu} × {c.ram} ГБ</td>
                        <td>
                          {own.name}, {price(own.priceRub)}
                          {termShort(own) && <span className="faint"> {termShort(own)}</span>}
                        </td>
                        <td className="td-num" style={{ textAlign: 'right' }}>
                          {price(med)}
                          <div className="faint" style={{ fontSize: '0.75rem' }}>по {n} тарифам</div>
                        </td>
                        <td className="td-num" style={{ textAlign: 'right', fontWeight: 600 }}>
                          {diff > 0 ? `+${diff}%` : `${diff}%`}
                        </td>
                        <td>
                          <Link href={`/provajdery/${cheapest.providerSlug}`}>{getProvider(cheapest.providerSlug)?.name}</Link>{' '}
                          {cheapest.name}, {price(cheapest.priceRub)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </section>
      )}
    </>
  );
}
