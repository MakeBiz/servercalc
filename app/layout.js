// Шрифты подключаются локально пакетами fontsource, а не с серверов Google.
// Так у сайта нет внешних запросов при загрузке: это и скорость, и отсутствие
// зависимости от доступности fonts.googleapis.com для читателей из России
// Шрифты подключаются локально пакетами fontsource, без запросов к Google.
// Дизайн-система Claude Design: Manrope для заголовков, Inter для текста.
// Моноширинный (цифры, даты, надзаголовки) берём системный — см. --font-mono
// в globals.css: это минус 52 КБ загрузки на каждом первом визите
import '@fontsource-variable/manrope';
import '@fontsource-variable/inter';
import './globals.css';
import Header from '@/components/Header';
import Footer from '@/components/Footer';
import CookieBanner from '@/components/CookieBanner';
import Metrika from '@/components/Metrika';
import DemoStrip from '@/components/DemoStrip';
import { SITE, SITE_URL, SITE_NAME } from '@/lib/site';
import { HAS_PROMOS } from '@/lib/promos';

export const metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME}, ${SITE.tagline}`,
    template: `%s | ${SITE_NAME}`,
  },
  description:
    'Справочный каталог виртуальных серверов: подбор под задачу, сравнение тарифов по цене за ресурс и дата проверки цены у каждого тарифа',
  applicationName: SITE_NAME,
  robots: { index: true, follow: true },
  // Подтверждение прав в Яндекс Вебмастере. Код привязан к домену и лежит
  // в data/site.json: при смене домена меняется там же, а не в разметке
  // regru-verification: подтверждение сайта в партнёрской программе Рег.ру (Антон 11.12.2026)
  verification: {
    ...(SITE.yandexVerification
      ? { yandex: [SITE.yandexVerification, SITE.yandexVerification2].filter(Boolean) }
      : {}),
    other: {
      'regru-verification': '916528e50c255695f9722aaa9c0ca8470ec62d9f6f56c51641c76f8f350eec12',
    },
  },
  alternates: { canonical: '/' },
  openGraph: {
    type: 'website',
    locale: 'ru_RU',
    siteName: SITE_NAME,
    url: SITE_URL,
  },
  formatDetection: { telephone: false, address: false },
};

export const viewport = {
  themeColor: '#ffffff',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({ children }) {
  return (
    <html lang="ru">
      <head>
        {/* RSS-лента материалов (17.12.2026, аудит SEO и GEO): как на servercalc.com */}
        <link rel="alternate" type="application/rss+xml" title="ServerCalc: новости и разборы" href="/feed.xml" />
      </head>
      <body>
        <script
          dangerouslySetInnerHTML={{
            __html:
              "(function(){try{if(sessionStorage.getItem('sc-theme')==='dark'){document.documentElement.setAttribute('data-theme','dark');}}catch(e){}})();",
          }}
        />
        <DemoStrip />
        <Header showPromos={HAS_PROMOS} />
        <main>{children}</main>
        <Footer />
        <CookieBanner />
        <Metrika />
      </body>
    </html>
  );
}
