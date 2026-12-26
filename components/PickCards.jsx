import Link from 'next/link';
import OutLink from '@/components/OutLink';
import { getProvider } from '@/lib/data';
import { price, termShort } from '@/lib/format';
import { placeOf, specs } from '@/lib/answer-first';

/**
 * Свой отбор тарифов карточками (26.12.2026): зачем тариф, конфигурация, цена за месяц и год.
 * Не таблица: у .tbl минимальная ширина, на телефоне цена и кнопка уезжали за край
 */
export default function PickCards({ picks, campaign, geo }) {
  return (
    <div style={{ display: 'grid', gap: 12 }}>
      {picks.map(({ slots, plan: p }) => {
        const provider = getProvider(p.providerSlug);
        const term = termShort(p);
        return (
          <div className="card" key={p.id} style={{ display: 'flex', flexDirection: 'row', flexWrap: 'wrap', gap: '14px 28px', alignItems: 'center' }}>
            <div style={{ flex: '2 1 280px' }}>
              {slots.map((s, i) => (
                <div key={s.label} style={i ? { marginTop: 10 } : undefined}>
                  <strong>{s.label}</strong>
                  <div className="dim" style={{ fontSize: '0.9rem' }}>{s.why}</div>
                </div>
              ))}
            </div>
            <div style={{ flex: '1 1 220px' }}>
              <Link href={`/provajdery/${p.providerSlug}/`} style={{ textDecoration: 'none', fontWeight: 600 }}>{provider?.name || p.providerSlug}</Link>{' '}
              <span className="dim">{p.name}</span>
              <div style={{ fontSize: '0.9rem' }}>{specs(p)}</div>
              <div className="faint" style={{ fontSize: '0.82rem' }}>{placeOf(p, geo)}</div>
            </div>
            <div style={{ flex: '0 1 210px', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 14 }}>
              <div>
                <div className="mono" style={{ fontWeight: 600, fontSize: '1.1rem' }}>{price(p.priceRub)}</div>
                <div className="faint" style={{ fontSize: '0.78rem' }}>{term || 'в месяц'}</div>
                <div className="faint" style={{ fontSize: '0.78rem' }}>{price(Math.round(p.priceRub) * 12)} в год</div>
              </div>
              {provider && (
                <OutLink provider={provider} campaign={campaign} content="picks" className="btn btn-ghost btn-sm">Открыть</OutLink>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
