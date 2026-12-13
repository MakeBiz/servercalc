/**
 * Реф-код на ссылках «прайс» и «Источники» (Антон 23.11.2026).
 * Кнопки перехода и так ведут на реф-ссылку, а мелкие ссылки на страницу прайса
 * и источники уходили на сайт провайдера без кода. Если партнёрка активна, реф-ссылка
 * в данных держит код в одном из параметров ниже и ссылка ведёт на тот же сайт
 * (www не важен), добавляем этот параметр к ссылке.
 *
 * ref: проверено 23.11.2026, Hostes, Aéza и VPS.org ставят cookie с кодом с любой страницы сайта.
 * i: Timeweb Cloud (Антон 13.12.2026). Параметр i остаётся в адресе, ставится кука wmid,
 * глубокие ссылки засчитываются (регистрация 25.08.2026 пришла с /services/vds-vps).
 * Остальные программы (from, partner_id, aff и другие) не трогаем: не проверены
 */
const host = (u) => u.hostname.replace(/^www\./, '');
const REF_PARAMS = ['ref', 'i'];

export function withRef(provider, href) {
  if (!provider || provider.affiliateStatus !== 'active' || !provider.url || !href) return { href, ref: false };
  try {
    const aff = new URL(provider.url);
    const link = new URL(href);
    if (host(aff) !== host(link)) return { href, ref: false };
    const params = REF_PARAMS.filter((k) => aff.searchParams.get(k));
    if (!params.length) return { href, ref: false };
    for (const k of params) link.searchParams.set(k, aff.searchParams.get(k));
    return { href: link.toString(), ref: true };
  } catch {
    return { href, ref: false };
  }
}

export const refRel = (ref) => (ref ? 'sponsored nofollow noopener' : 'nofollow noopener');
