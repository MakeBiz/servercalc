import { allPosts, rubricName } from '@/lib/news';
import { absUrl } from '@/lib/site';

// Статический экспорт: маршрут отдаётся файлом /feed.xml (17.12.2026, аудит SEO и GEO).
// Лента помогает поисковикам и агрегаторам быстрее находить новые материалы
export const dynamic = 'force-static';

function esc(s) {
  return String(s || '').replace(/[&<>"']/g, (c) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;',
  }[c]));
}

export async function GET() {
  const posts = [...allPosts()]
    .sort((a, b) => (String(b.date) > String(a.date) ? 1 : String(b.date) < String(a.date) ? -1 : 0))
    .slice(0, 30);
  const latest = posts[0] ? new Date(posts[0].updated || posts[0].date) : new Date(0);
  const items = posts
    .map((p) => {
      const url = absUrl(`/novosti/${p.slug}/`);
      return `    <item>
      <title>${esc(p.title)}</title>
      <link>${esc(url)}</link>
      <guid isPermaLink="true">${esc(url)}</guid>
      <pubDate>${new Date(p.date).toUTCString()}</pubDate>
      <category>${esc(rubricName(p.rubric))}</category>
      <description>${esc(p.description || '')}</description>
    </item>`;
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>ServerCalc: новости и разборы</title>
    <link>${absUrl('/novosti/')}</link>
    <atom:link href="${absUrl('/feed.xml')}" rel="self" type="application/rss+xml"/>
    <description>Цены на VPS, новости провайдеров и разборы выбора сервера с ценами на дату проверки</description>
    <language>ru-RU</language>
    <lastBuildDate>${latest.toUTCString()}</lastBuildDate>
${items}
  </channel>
</rss>`;

  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
}
