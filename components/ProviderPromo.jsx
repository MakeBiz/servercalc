import Link from 'next/link';
import OutLink from '@/components/OutLink';
import PromoCode from '@/components/PromoCode';
import { promoFor } from '@/lib/promos';
import { ruDate } from '@/lib/format';

/**
 * Блок промокода провайдера на его страницах (с 14.12.2026, Антон одобрил 13.12 для Timeweb):
 * код с копированием, кнопка перехода через OutLink и ссылка на страницу «как применить».
 * Включается только для провайдеров из PROMO_PAGE_PROVIDERS (lib/promos.js) и только
 * пока акция свежая: просроченная акция скрывается сама, как на /akcii
 */
export default function ProviderPromo({ provider, campaign, content, style }) {
  const promo = provider ? promoFor(provider.slug) : null;
  if (!promo) return null;
  return (
    <div className="notice mt" style={{ maxWidth: 640, ...style }}>
      <strong>
        Промокод {promo.code}: {promo.short || promo.title}.
      </strong>
      {promo.mechanics && <> {promo.mechanics.charAt(0).toUpperCase() + promo.mechanics.slice(1)}</>}
      <div className="row" style={{ marginTop: 14 }}>
        <PromoCode code={promo.code} provider={provider.slug} />
        <OutLink provider={provider} campaign={campaign} content={content || promo.id} goalName="promo_click" className="btn btn-brass btn-sm">
          Перейти в {provider.name}
        </OutLink>
        <Link href={`/akcii/${provider.slug}`} className="link-brass">
          Как применить
        </Link>
      </div>
      <p className="disclosure" style={{ margin: '10px 0 0' }}>
        Условия сверены {ruDate(promo.verifiedAt)}, {promo.validUntil ? `действует до ${ruDate(promo.validUntil)}` : 'срок окончания не объявлен'}
      </p>
    </div>
  );
}
