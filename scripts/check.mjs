/**
 * Проверка собранного сайта против ограничений брифа.
 * Запуск: npm run build && npm run start, затем node scripts/check.mjs http://localhost:3000
 *
 * Проверяется то, что легко нарушить незаметно при правке текстов:
 *  1. на русской версии нет темы VPN и обхода блокировок
 *  2. нигде не упоминаются способы оплаты картой и рублями
 *  3. нет превосходной степени без ссылки на методологию
 *  4. партнёрские ссылки собраны верно, метка стоит до якоря
 *  5. у партнёрских ссылок проставлен rel sponsored nofollow
 *  6. счётчик Метрики на месте
 */

import { readFileSync } from 'node:fs';

const BASE = process.argv[2] || 'http://localhost:3000';
const PROVIDERS = JSON.parse(readFileSync(new URL('../data/providers.json', import.meta.url), 'utf8'));
// провайдеры, скрытые в кабинете, на сайте не публикуются: их страницы не проверяем (21.10.2026)
let HIDDEN = new Set();
try { HIDDEN = new Set(JSON.parse(readFileSync(new URL('../data/catalog-publish.json', import.meta.url), 'utf8')).hidden || []); } catch { /* нет файла */ }
const shown = (path) => { const m = path.match(/^\/provajdery\/([^/]+)/); return !m || !HIDDEN.has(m[1]); };

const PAGES = [
  '/', '/catalog', '/provajdery', '/vps-dlya', '/vps', '/novosti', '/akcii',
  '/metodologiya', '/o-proekte',
  '/politika-konfidencialnosti', '/cookie',
  '/provajdery/timeweb', '/provajdery/regru', '/provajdery/vdsina',
  '/vps-dlya/1c-bitrix', '/vps-dlya/n8n', '/vps/rossiya', '/vps/evropa', '/vps/niderlandy',
  '/novosti/nvme-protiv-ssd-kogda-raznica-zametna',
  '/novosti/timeweb-cloud-vtoroe-mesto-reyting-partnerskih-programm',
  '/novosti/adminvps-desyat-let-i-tridcat-tysyach-klientov',
  '/kalkulyator', '/luchshie-vps-rossii',
].filter(shown);

const FORBIDDEN = [
  { re: /\bvpn\b/i, why: 'тема VPN закрыта на русской версии (раздел 3.1 брифа)' },
  { re: /впн/i, why: 'тема VPN закрыта на русской версии' },
  { re: /обход\w* блокиров/i, why: 'обход блокировок закрыт на русской версии' },
  // «Карта РФ» снова разрешена: кнопка оплаты в калькуляторе по просьбе владельца 30.10.2026
  { re: /оплат\w* рублями/i, why: 'ось способов оплаты убрана целиком' },
  { re: /российской картой/i, why: 'ось способов оплаты убрана целиком' },
  { re: /\bлучший хостинг\b/i, why: 'превосходная степень без критерия сравнения' },
  { re: /номер один/i, why: 'превосходная степень без критерия сравнения' },
];

let errors = 0;
let warnings = 0;
const fail = (msg) => { errors += 1; console.log(`  ОШИБКА  ${msg}`); };
const warn = (msg) => { warnings += 1; console.log(`  внимание ${msg}`); };

function strip(html) {
  return html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<[^>]+>/g, ' ');
}

console.log(`Проверка сборки на ${BASE}\n`);

const pages = new Map();
for (const path of PAGES) {
  const res = await fetch(BASE + path);
  if (!res.ok) { fail(`${path} отвечает ${res.status}`); continue; }
  pages.set(path, await res.text());
}
console.log(`1. Страницы отвечают: ${pages.size} из ${PAGES.length}`);

// 1-3. запрещённые формулировки в видимом тексте
console.log('\n2. Запрещённые темы и формулировки');
for (const [path, html] of pages) {
  const text = strip(html);
  for (const { re, why } of FORBIDDEN) {
    const hit = text.match(re);
    if (hit) fail(`${path}: «${hit[0]}» — ${why}`);
  }
}
if (errors === 0) console.log('  чисто');

// 4. партнёрские ссылки
console.log('\n3. Партнёрские ссылки и метки');

const allHtml = [...pages.values()].join('\n');
const outLinks = [...allHtml.matchAll(/<a[^>]+href="(https?:\/\/[^"]+)"[^>]*>/g)];
const external = outLinks.filter(([, href]) => !href.includes('localhost') && !href.includes('mc.yandex'));
const withSource = external.filter(([, href]) => href.includes('utm_source=servercalc'));
console.log(`  внешних ссылок: ${external.length}, из них с меткой servercalc: ${withSource.length}`);

const badRel = external.filter(([tag, href]) => href.includes('utm_source=') && !/rel="sponsored nofollow noopener"/.test(tag));
if (badRel.length) fail(`${badRel.length} партнёрских ссылок без rel="sponsored nofollow noopener"`);
else console.log('  у всех партнёрских ссылок проставлен rel sponsored nofollow noopener');

const campaigns = new Set(
  external.map(([, href]) => (href.match(/utm_campaign=([^&#]+)/) || [])[1]).filter(Boolean)
);
console.log(`  разрезы utm_campaign: ${[...campaigns].join(', ') || 'нет'}`);

// 5. непартнёрские провайдеры не должны получать метку.
// Список берём из данных, а не хардкодом: как только провайдер становится
// партнёром, проверка сама снимает его с контроля
const nonPartners = PROVIDERS.filter((p) => p.affiliateStatus !== 'active' && !HIDDEN.has(p.slug));
if (nonPartners.length === 0) {
  console.log('  все провайдеры сейчас партнёрские — контроль непартнёрской ссылки не требуется');
} else {
  let leak = null;
  for (const p of nonPartners) {
    const path = `/provajdery/${p.slug}`;
    const html = pages.get(path) || (await fetch(BASE + path).then((r) => (r.ok ? r.text() : '')));
    if (new RegExp(`${p.slug}[^"']*utm_source=servercalc`).test(html)) { leak = p.slug; break; }
  }
  if (leak) fail(`${leak} без партнёрства, а ссылка помечена как партнёрская`);
  else console.log(`  провайдеры без партнёрства (${nonPartners.map((p) => p.slug).join(', ')}) отдают обычную ссылку без метки`);
}
// и обратная проверка: у подтверждённой партнёрки метка обязана быть
// Reg.ru возвращён 09.12.2026 (Антон: снова тестируем)
const regru = pages.get('/provajdery/regru') || '';
if (HIDDEN.has('regru')) {
  console.log('  Reg.ru скрыт в кабинете, проверка метки пропущена');
} else if (/reg\.(ru|cloud)[^"']*utm_source=servercalc/.test(regru)) {
  console.log('  Reg.ru: партнёрская ссылка с меткой на месте');
} else {
  fail('Reg.ru: партнёрка подтверждена, а метки на ссылке нет');
}

// 6. счётчик
console.log('\n4. Аналитика и техника');
const home = pages.get('/') || '';
if (home.includes('mc.yandex.ru/metrika/tag.js?id=111249191')) console.log('  счётчик Метрики 111249191 на месте');
else fail('счётчик Метрики не найден на главной');
if (home.includes('mc.yandex.ru/watch/111249191')) console.log('  noscript-пиксель на месте');
else warn('noscript-пиксель Метрики не найден');

// 7. SEO-обвязка
const sitemap = await (await fetch(BASE + '/sitemap.xml')).text();
const urls = (sitemap.match(/<loc>/g) || []).length;
console.log(`  sitemap.xml: ${urls} адресов`);
if (urls < 40) warn('в карте сайта меньше сорока адресов, проверить генерацию');

const robots = await (await fetch(BASE + '/robots.txt')).text();
if (robots.includes('Sitemap:')) console.log('  robots.txt ссылается на карту сайта');
else fail('robots.txt без ссылки на sitemap');

let noCanonical = 0;
for (const [path, html] of pages) {
  if (!/rel="canonical"/.test(html)) { noCanonical += 1; warn(`${path}: нет канонического адреса`); }
}
if (!noCanonical) console.log('  канонические адреса проставлены на всех проверенных страницах');

const ld = (allHtml.match(/application\/ld\+json/g) || []).length;
console.log(`  блоков микроразметки на проверенных страницах: ${ld}`);

// 8. свежесть
console.log('\n5. Свежесть данных');
// В демо-режиме на сайте обязана висеть плашка, в боевом её быть не должно
const isDemo = home.includes('Демонстрационные данные');
if (isDemo) {
  console.log('  режим демо: плашка на месте, цены выдавать за реальные нельзя');
} else {
  console.log('  режим боевой: плашки нет, значит все показанные цены обязаны быть проверенными');
  const demoWords = [...pages.values()].filter((h) => /демонстрационн/i.test(strip(h))).length;
  if (demoWords) fail(`в боевом режиме на ${demoWords} страницах осталось слово «демонстрационные»`);
  else console.log('  упоминаний демо-данных в текстах не осталось');
}
if ((pages.get('/catalog') || '').includes('Проверено')) console.log('  в каталоге есть колонка с датой проверки');
else fail('в каталоге нет колонки с датой проверки');

// 9. битые внутренние ссылки
// Проверка появилась после удаления раздела «Как мы зарабатываем»: страницу снесли,
// а ссылки на неё могли остаться в футере, в калькуляторе и в текстах материалов
console.log('\n6. Внутренние ссылки');
const internal = new Set();
for (const html of pages.values()) {
  for (const [, href] of html.matchAll(/href="(\/[^"#?]*)"/g)) {
    if (!href.startsWith('/_next/') && !/\.(css|js|png|svg|ico|xml|txt|webmanifest)$/.test(href)) {
      internal.add(href === '' ? '/' : href);
    }
  }
}
let dead = 0;
for (const href of internal) {
  const res = await fetch(BASE + href, { redirect: 'follow' });
  if (!res.ok) { dead += 1; fail(`битая внутренняя ссылка ${href}: ${res.status}`); }
}
if (!dead) console.log(`  проверено адресов: ${internal.size}, все отвечают`);

// Метод журнала (с 09.11.2026): JSON-LD, дубли title и ведущих запросов, длинное тире,
// цены против каталога, механика новых материалов. Работает по папке out/
{
  const { runContentCheck } = await import('./check-content.mjs');
  const r = await runContentCheck();
  errors += r.errors;
  warnings += r.warnings;
}

console.log(`\nИтог: ошибок ${errors}, предупреждений ${warnings}`);
process.exit(errors ? 1 : 0);
