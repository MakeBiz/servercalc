import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
import { SITE } from './site';

/**
 * Раздел публикаций. Никакой админки: чтобы выпустить материал,
 * достаточно положить файл в content/news с фронтматтером
 *
 * ---
 * title: Заголовок
 * date: 2026-08-02
 * rubric: novosti | obzory | ceny
 * description: Одно предложение для выдачи и для превью
 * author: Редакция ServerCalc
 * ---
 */

export const RUBRICS = [
  { slug: 'novosti', name: 'Новости', note: 'Что происходит на рынке и у провайдеров' },
  { slug: 'obzory', name: 'Разборы', note: 'Как выбирать и на что смотреть' },
  { slug: 'ceny', name: 'Изменения цен', note: 'Что подорожало и подешевело в базе' },
];

const DIR = path.join(process.cwd(), 'content', 'news');

marked.setOptions({ mangle: false, headerIds: false });

/**
 * Дата из фронтматтера. YAML разбирает 2026-08-05 в объект Date, и наивное
 * приведение к строке даёт «Wed Aug 05», из которого потом получается 2001 год.
 * Поэтому объект Date приводим к ISO явно
 */
function toIso(value) {
  if (!value) return '';
  if (value instanceof Date) return value.toISOString().slice(0, 10);
  return String(value).slice(0, 10);
}

function readAll() {
  if (!fs.existsSync(DIR)) return [];
  return fs
    .readdirSync(DIR)
    // README и файлы с подчёркиванием в начале имени публикацией не считаются:
    // так в папке можно держать инструкцию и черновики
    .filter((f) => f.endsWith('.md') && !f.startsWith('_') && f.toLowerCase() !== 'readme.md')
    .map((file) => {
      const raw = fs.readFileSync(path.join(DIR, file), 'utf8');
      let data = {};
      let content = raw;
      try {
        const parsed = matter(raw);
        data = parsed.data;
        content = parsed.content;
      } catch (e) {
        // Сломанный фронтматтер не должен ронять сборку всего сайта.
        // Чаще всего причина в двоеточии внутри заголовка: его надо взять в кавычки
        console.warn(`[news] не удалось разобрать фронтматтер в ${file}: ${e.message}`);
        return null;
      }
      const words = content.split(/\s+/).filter(Boolean).length;
      return {
        slug: file.replace(/\.md$/, ''),
        title: data.title || file,
        // короткий заголовок вкладки, если основной длиннее 75 знаков (28.11.2026)
        seoTitle: data.seoTitle || null,
        // описание для выдачи до 160 знаков, если description длиннее: description остаётся лидом на странице
        seoDescription: data.seoDescription ? String(data.seoDescription) : null,
        date: toIso(data.date),
        updated: data.updated ? toIso(data.updated) : null,
        rubric: data.rubric || 'novosti',
        // Материал может быть привязан к провайдеру из каталога: тогда внизу
        // появляется кнопка перехода на его сайт. Поле необязательное,
        // у обзорных материалов провайдера нет
        provider: data.provider || null,
        // Материал может относиться к одной или нескольким задачам из каталога:
        // тогда он появляется на соответствующей странице /vps-dlya/<задача>.
        // Это лечит статьи, на которые больше ниоткуда не ведут ссылки
        tasks: Array.isArray(data.tasks) ? data.tasks : [],
        // Блок с тарифами провайдера, промокодом и подбором под первым абзацем (с 22.12.2026):
        // leadCta: true, leadRam: объёмы памяти для строк таблицы, leadBudgets: бюджеты для ссылок в подбор
        leadCta: data.leadCta === true,
        leadRam: Array.isArray(data.leadRam) ? data.leadRam.map(Number).filter(Boolean) : null,
        leadBudgets: Array.isArray(data.leadBudgets) ? data.leadBudgets.map(Number).filter(Boolean) : [],
        // Блок «чем заменить» под первым абзацем (с 25.12.2026, Цикл, план 385) для материалов
        // не про одного провайдера: leadAlt: список slug провайдеров, в таблице самый дешёвый
        // тариф каждого в России из каталога с кнопкой OutLink. leadBudgets работает и здесь
        leadAlt: Array.isArray(data.leadAlt) ? data.leadAlt.map(String).filter(Boolean) : [],
        description: data.description || '',
        author: data.author || 'Редакция ServerCalc',
        // noindex: true (26.12.2026, Антон): материал остаётся на сайте, но закрыт от поиска и не идёт в карту и llms.txt
        noindex: data.noindex === true,
        minutes: Math.max(1, Math.round(words / 160)),
        body: content,
      };
    })
    .filter(Boolean)
    .sort((a, b) => (a.date < b.date ? 1 : -1));
}

/**
 * Провайдеры, которые владелец держит в приоритете: их свежий материал
 * всегда стоит наверху ленты, даже если после него вышли другие публикации.
 * Наверх поднимается ТОЛЬКО последний материал каждого из них, по одному,
 * иначе десяток статей про Timeweb вытеснит с первого экрана всё остальное
 */
export const PRIORITY_PROVIDERS = ['timeweb', 'adminvps', 'hostman'];

/**
 * Порядок ленты: сверху свежий материал каждого приоритетного провайдера,
 * ниже всё остальное по дате. Даты на сайте не показываем, поэтому свежесть
 * читается меткой «Новое» — её получает самый новый материал по дате
 */
function ordered(posts) {
  const pinned = [];
  for (const slug of PRIORITY_PROVIDERS) {
    const latest = posts.find((p) => p.provider === slug);
    if (latest) pinned.push(latest.slug);
  }
  const newest = posts[0]?.slug;
  const mark = (p) => ({ ...p, pinned: pinned.includes(p.slug), fresh: p.slug === newest });
  return [
    ...posts.filter((p) => pinned.includes(p.slug)).map(mark),
    ...posts.filter((p) => !pinned.includes(p.slug)).map(mark),
  ];
}

export function allPosts() {
  return ordered(readAll());
}

export function postsByRubric(rubric) {
  return readAll().filter((p) => p.rubric === rubric);
}

/** Материалы, привязанные к задаче из каталога */
export function postsForTask(slug) {
  return readAll().filter((p) => (p.tasks || []).includes(slug));
}

/**
 * Внешние ссылки в тексте материала: открываем в новой вкладке и закрываем
 * от передачи веса. Источники мы указываем честно, но среди них попадаются
 * конкурирующие каталоги, и отдавать им ссылочный вес незачем.
 * Внутренние ссылки трогать нельзя: они должны открываться в той же вкладке
 */
function markExternalLinks(html) {
  // Свой домен берём из конфига, чтобы при смене адреса ссылка на самих себя
  // не начала считаться внешней. Абсолютных ссылок на себя в статьях нет
  // (используем относительные /novosti/...), но проверка должна пережить переезд
  return html.replace(/<a href="(https?:\/\/[^"]+)"/g, (m, href) =>
    href.includes(SITE.domain)
      ? m
      : `<a href="${href}" target="_blank" rel="nofollow noopener"`
  );
}

/**
 * Внутренние ссылки в тексте материала ведём сразу на адрес со слешем на конце,
 * как живут страницы сайта (trailingSlash в next.config, 17.10.2026): иначе
 * каждая ссылка из статьи проходит через переадресацию. С 21.10.2026 у
 * калькулятора своя страница /kalkulyator/, поэтому ссылки на неё больше не
 * переписываются на подбор на главной (02.11.2026)
 */
function fixInternalLinks(html) {
  return html.replace(/<a href="(\/[^"]*)"/g, (m, href) => {
    if (href.startsWith('//')) return m;
    const [path, tail = ''] = href.split(/(?=[?#])/);
    const last = path.split('/').pop();
    if (path === '/' || path.endsWith('/') || /\.[a-z0-9]+$/i.test(last)) return m;
    return `<a href="${path}/${tail}"`;
  });
}

export function getPost(slug) {
  // берём из allPosts, а не из readAll: иначе на странице материала
  // не будет признаков pinned/fresh и метка «Новое» не отрисуется
  const post = allPosts().find((p) => p.slug === slug);
  if (!post) return null;
  const { html, toc } = withAnchors(fixInternalLinks(markExternalLinks(marked.parse(post.body))));
  return { ...post, html, toc };
}

/**
 * Якоря у заголовков второго уровня и список для оглавления (28.11.2026).
 * id вида r1, r2: от текста заголовка не зависят, поэтому ссылки не ломаются
 * при правке формулировки
 */
function withAnchors(html) {
  const toc = [];
  const out = html.replace(/<h2>([\s\S]*?)<\/h2>/g, (m, inner) => {
    const label = inner.replace(/<[^>]+>/g, '').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'").trim();
    if (!label) return m;
    const id = `r${toc.length + 1}`;
    toc.push({ id, label });
    return `<h2 id="${id}">${inner}</h2>`;
  });
  return { html: out, toc };
}

export function rubricName(slug) {
  return RUBRICS.find((r) => r.slug === slug)?.name || 'Материалы';
}
