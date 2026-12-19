import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { render, ready, pageMeta, structuredData, allRoutes, allLegalRoutes, alternates } from '../.ssr/entry-server.js';
await ready;
const template = await readFile('dist/index.html','utf8');
// Перевод страницы грузится отдельным файлом — подсказываем браузеру скачать его сразу, вместе с основным кодом.
const assets = await readdir('dist/assets');
const langChunk = lang => assets.find(file => new RegExp('^' + lang + '-[A-Za-z0-9_-]+\\.js$').test(file));
for (const lang of ['kk','en']) if (!langChunk(lang)) throw new Error('Missing language chunk: ' + lang);
const escape = value => String(value).replace(/[&<>"']/g, character => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[character]));
function head(path) {
  const meta = pageMeta(path);
  const schema = JSON.stringify(structuredData(path)).replace(/</g,'\\u003c');
  return [
    '<title>' + escape(meta.title) + '</title>',
    '<meta name="description" content="' + escape(meta.description) + '" />',
    '<meta name="robots" content="' + (meta.index ? 'index, follow, max-image-preview:large' : 'noindex, follow') + '" />',
    ...(meta.canonical ? ['<link rel="canonical" href="' + meta.canonical + '" />'] : []),
    // Языковые версии страницы: ru — основная (x-default), kk и en — переводы.
    ...(meta.alternates ? [...meta.alternates.map(item => '<link rel="alternate" hreflang="' + item.hreflang + '" href="' + item.href + '" />'),
      '<link rel="alternate" hreflang="x-default" href="' + meta.alternates[0].href + '" />'] : []),
    '<meta property="og:type" content="website" />',
    '<meta property="og:locale" content="' + meta.og + '" />',
    ...(meta.alternates || []).filter(item => item.lang !== meta.lang).map(item => '<meta property="og:locale:alternate" content="' + ({ ru: 'ru_RU', kk: 'kk_KZ', en: 'en_US' })[item.lang] + '" />'),
    '<meta property="og:site_name" content="PRIME IT" />',
    '<meta property="og:title" content="' + escape(meta.title) + '" />',
    '<meta property="og:description" content="' + escape(meta.description) + '" />',
    ...(meta.canonical ? ['<meta property="og:url" content="' + meta.canonical + '" />'] : []),
    '<meta property="og:image" content="' + meta.image + '" />',
    '<meta property="og:image:width" content="1200" />',
    '<meta property="og:image:height" content="630" />',
    '<meta property="og:image:alt" content="' + escape(meta.ogAlt) + '" />',
    '<meta name="twitter:card" content="summary_large_image" />',
    '<meta name="twitter:title" content="' + escape(meta.title) + '" />',
    '<meta name="twitter:description" content="' + escape(meta.description) + '" />',
    '<meta name="twitter:image" content="' + meta.image + '" />',
    '<script type="application/ld+json">' + schema + '</script>',
    ...(meta.lang !== 'ru' ? ['<link rel="modulepreload" crossorigin href="/assets/' + langChunk(meta.lang) + '" />'] : []),
  ].join('\n    ');
}
for (const path of [...allRoutes, ...allLegalRoutes, '/404.html']) {
  const headHtml = head(path);
  const meta = pageMeta(path);
  const body = render(path);
  const html = template.replace(/<!--SEO_HEAD_START-->[\s\S]*?<!--SEO_HEAD_END-->/,headHtml)
    .replace('<html lang="ru">', '<html lang="' + meta.html + '">')
    .replace('<div id="root"></div>', '<div id="root" data-prerendered="true" data-lang="' + meta.lang + '">' + body + '</div>');
  if (!html.includes('<html lang="' + meta.html + '">')) throw new Error('HTML lang replacement failed: ' + path);
  if (html === template || !html.includes('data-prerendered="true"') || html.includes('SEO_HEAD_START')) throw new Error('HTML template replacement failed: ' + path);
  const directory = path === '/404.html' ? 'dist' : join('dist',path.slice(1));
  await mkdir(directory,{recursive:true});
  await writeFile(join(directory,path === '/404.html' ? '404.html' : 'index.html'),html);
  console.log('PRERENDER',path,'HTML bytes:',Buffer.byteLength(html));
}
// Sitemap со всеми языками; у каждой страницы — ссылки на её языковые версии.
const sitemap = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">\n' +
  allRoutes.map(path => '  <url><loc>https://www.prime-it.kz' + path + '</loc>' +
    alternates(path).map(item => '<xhtml:link rel="alternate" hreflang="' + item.hreflang + '" href="' + item.href + '"/>').join('') +
    '<xhtml:link rel="alternate" hreflang="x-default" href="' + alternates(path)[0].href + '"/></url>').join('\n') + '\n</urlset>\n';
const publicSitemap = await readFile('public/sitemap.xml','utf8');
if (process.env.WRITE_SITEMAP) await writeFile('public/sitemap.xml', sitemap);
else if (sitemap !== publicSitemap) throw new Error('public/sitemap.xml must match all generated routes');
await writeFile('dist/sitemap.xml',sitemap);
