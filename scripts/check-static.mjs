import assert from 'node:assert/strict';
import { readFile, access, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { routes, allRoutes, allLegalRoutes, pageMeta } from '../src/utils/seo.js';
import { setLang, splitPath, localePath } from '../src/i18n/lang.js';
import { uiStrings } from '../src/i18n/ui.js';
import { getFaq, getServicePages } from '../src/i18n/data.js';
import { registerPack } from '../src/i18n/packs.js';
import en from '../src/i18n/en.js';
import kk from '../src/i18n/kk.js';
registerPack('en', en);
registerPack('kk', kk);
import { faq } from '../src/data/faq.js';
import { servicePages } from '../src/data/services.js';
import { brand } from '../src/data/brand.js';
import { detectAdSource } from '../src/utils/adSource.js';
const titles = new Set(), descriptions = new Set();
for (const route of routes) {
  const html = await readFile(join('dist',route.slice(1),'index.html'),'utf8');
  const meta = pageMeta(route);
  assert.equal((html.match(/<h1\b/g) || []).length,1,route + ': one H1');
  assert(html.includes('data-prerendered="true"'),route + ': server HTML');
  assert(!/<video\b|video-control|hero-video-shell|data-video-state/.test(html),route + ': retired video and its control removed');
  assert(html.includes('<title>' + meta.title + '</title>'),route + ': static title');
  assert(!titles.has(meta.title),route + ': unique title'); titles.add(meta.title);
  assert(!descriptions.has(meta.description),route + ': unique description'); descriptions.add(meta.description);
  assert(meta.description.length >= 90 && meta.description.length <= 170,route + ': description length');
  assert(html.includes('rel="canonical" href="' + meta.canonical + '"'),route + ': canonical');
  assert(html.includes('name="robots" content="index, follow'),route + ': indexable');
  assert(html.includes('property="og:image"') && html.includes('name="twitter:card"'),route + ': social metadata');
  const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
  const business = schema['@graph'].find(item => item['@type'] === 'LocalBusiness');
  assert.equal(business.telephone,brand.phoneTel);
  assert(business.description.includes('Выездной сервисный центр'),route + ': outcall service in LocalBusiness');
  assert(html.includes(brand.visitNotice) || html.includes(brand.serviceType),route + ': outcall service stated in crawlable HTML');
  assert(/выезд/i.test(meta.description),route + ': outcall service in metadata');
  assert(!html.includes('просто привезите') && !html.includes('Приезжайте — разберёмся'),route + ': no walk-in promises');
  assert.equal(business.address.streetAddress,brand.street);
  assert.equal(business.openingHoursSpecification[0].dayOfWeek.length,7);
  assert(!('geo' in business) && !('aggregateRating' in business),route + ': no invented location or rating');
  const expectedFaq = route === '/' ? faq : servicePages.find(page => page.path === route).faq;
  const actualFaq = schema['@graph'].find(item => item['@type'] === 'FAQPage');
  assert.deepEqual(actualFaq.mainEntity.map(item => ({q:item.name,a:item.acceptedAnswer.text})),expectedFaq);
  if (route !== '/') assert(schema['@graph'].some(item => item['@type'] === 'BreadcrumbList'));
  for (const match of html.matchAll(/(?:src|href)="(\/[^"#?]*)(?:[^"]*)"/g)) {
    const path = match[1];
    if (path === '/') continue;
    const destination = path.endsWith('/') ? join('dist',path.slice(1),'index.html') : join('dist',path.slice(1));
    await access(destination);
  }
  assert(html.includes('https://wa.me/77076840625?text=') && html.includes('tel:+77076840625'),route + ': contact links');
}
// Казахская и английская версии: свой язык, свои метаданные, hreflang и никаких русских остатков.
for (const lang of ['kk','en']) {
  for (const route of routes.map(path => localePath(path, lang))) {
    const html = await readFile(join('dist',route.slice(1),'index.html'),'utf8');
    const meta = pageMeta(route);
    assert(html.includes('<html lang="' + lang + '">'),route + ': html lang');
    assert(html.includes('data-lang="' + lang + '"'),route + ': root language marker');
    assert.equal((html.match(/<h1\b/g) || []).length,1,route + ': one H1');
    assert(html.includes('<title>' + meta.title + '</title>'),route + ': static title');
    assert(!titles.has(meta.title),route + ': unique title'); titles.add(meta.title);
    assert(!descriptions.has(meta.description),route + ': unique description'); descriptions.add(meta.description);
    assert(meta.description.length >= 90 && meta.description.length <= 170,route + ': description length ' + meta.description.length);
    assert(html.includes('rel="canonical" href="' + brand.url.slice(0,-1) + route + '"'),route + ': canonical');
    assert(html.includes('name="robots" content="index, follow'),route + ': indexable');
    const base = splitPath(route).path;
    for (const [code, prefix] of [['ru',''],['kk','/kk'],['en','/en'],['x-default','']])
      assert(html.includes('hreflang="' + code + '" href="' + brand.url.slice(0,-1) + prefix + base + '"'),route + ': hreflang ' + code);
    const schema = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert(schema['@graph'].some(item => item.inLanguage === lang),route + ': WebPage inLanguage');
    setLang(lang);
    const expectedFaq = base === '/' ? getFaq() : getServicePages().find(page => page.path === base).faq;
    const actualFaq = schema['@graph'].find(item => item['@type'] === 'FAQPage');
    assert.deepEqual(actualFaq.mainEntity.map(item => ({q:item.name,a:item.acceptedAnswer.text})),expectedFaq);
    // Внутренние ссылки ведут на страницы того же языка (кроме переключателя языка и общих файлов).
    const body = html.slice(html.indexOf('<div id="root"')).replace(/<nav class="lang-switch"[\s\S]*?<\/nav>/,'');
    for (const match of body.matchAll(/href="(\/[^"#?]*)/g)) {
      const path = match[1];
      if (/^\/(photo-credits|media|assets|fonts|logo)/.test(path)) continue;
      assert(path.startsWith('/' + lang + '/'),route + ': link stays in ' + lang + ': ' + path);
      await access(join('dist',path.slice(1),'index.html'));
    }
    const text = body.replace(/<script[\s\S]*?<\/script>/g,'').replace(/<blockquote>[\s\S]*?<\/blockquote>/g,'').replace(/<[^>]+>/g,'\n')
      .split('\n').map(line => line.trim()).filter(Boolean)
      // Имена авторов отзывов из 2GIS остаются как есть.
      .filter(line => !/^[А-ЯЁ][а-яё]+( [А-ЯЁ]\.)?$|^[А-ЯЁ]{2}$/.test(line));
    if (lang === 'en') assert.deepEqual(text.filter(line => /[А-Яа-яЁё]/.test(line)),[],route + ': no Cyrillic in English page');
    else assert.deepEqual(text.filter(line => /(^|[\s(«])(и|в|на|для|от|по|что|это|или|бесплатно|мастер)(?=[\s,.»)]|$)/i.test(line) || /[ёъЁЪ]/.test(line)),[],route + ': no Russian phrases in Kazakh page');
    assert(html.includes('https://wa.me/77076840625?text=') && html.includes('tel:+77076840625'),route + ': contact links');
  }
  for (const route of allLegalRoutes.filter(path => path.startsWith('/' + lang + '/'))) {
    const html = await readFile(join('dist',route.slice(1),'index.html'),'utf8');
    assert(html.includes('<html lang="' + lang + '">') && html.includes('noindex, follow'),route + ': legal page language and noindex');
  }
}
setLang('ru');
// Все языки — одинаковый набор подписей интерфейса.
for (const [lang, data] of [['kk', kk], ['en', en]]) assert.deepEqual(Object.keys(data.ui).sort(),Object.keys(uiStrings.ru).sort(),lang + ': UI strings complete');
const sitemap = await readFile('public/sitemap.xml','utf8');
assert.equal((sitemap.match(/<loc>/g)||[]).length,allRoutes.length);
for (const route of allRoutes) assert(sitemap.includes('<loc>' + brand.url.slice(0,-1) + route + '</loc>'));
assert.equal(await readFile('dist/sitemap.xml','utf8'),sitemap);
assert((await readFile('dist/robots.txt','utf8')).includes('Sitemap: ' + brand.url + 'sitemap.xml'));
assert((await readFile('dist/404.html','utf8')).includes('noindex, follow'));
assert(!(await readdir('dist')).includes('services'),'Original PNGs are not deployed');
const pattern = ['Ади' + '\\s+' + 'Шарипова','Шарипова' + '\\s+' + '100'].join('|');
const oldAddress = spawnSync('rg',['-n',pattern,'src','public','scripts','docs'],{encoding:'utf8'});
if (oldAddress.error?.code === 'ENOENT') {
  const visit = async directory => { for(const entry of await readdir(directory,{withFileTypes:true})) {
    const file = join(directory,entry.name);
    if (entry.isDirectory()) await visit(file);
    else if (/\.(js|jsx|mjs|html|xml|txt|md|css)$/.test(file)) assert(!new RegExp(pattern,'i').test(await readFile(file,'utf8')),file + ': obsolete address');
  }};
  for(const directory of ['src','public','scripts','docs']) await visit(directory);
} else assert.equal(oldAddress.status,1,'No obsolete address: ' + oldAddress.stdout);
const diagnosisPattern = 'диагност.{0,60}3[[:space:]]*000|' + 'бесплатно' + ' при ремонте';
const paidDiagnosis = spawnSync('rg',['-ni',diagnosisPattern,'src','public','docs'],{encoding:'utf8'});
if (!paidDiagnosis.error) assert.equal(paidDiagnosis.status,1,'No paid diagnosis contradiction: ' + paidDiagnosis.stdout);
console.log('STATIC_QA_PASS',JSON.stringify({pages:routes.length,localizedPages:allRoutes.length,uniqueTitles:titles.size,uniqueDescriptions:descriptions.size,faqMatches:true,address:brand.address}));

const creditsHtml = await readFile('dist/photo-credits/index.html','utf8');
assert(creditsHtml.includes('noindex, follow') && creditsHtml.includes('creativecommons.org'),'Photo attribution is deployed');
assert(!(await readdir('dist/media')).includes('hero.mp4'),'Retired video is not deployed');
console.log('MEDIA_QA_PASS',JSON.stringify({legacyVideoRemoved:true,photoCredits:true}));
// Источник рекламы для пометки «Откуда узнали» в WhatsApp.
assert.equal(detectAdSource('?gclid=x')?.label,'Google');
assert.equal(detectAdSource('?yclid=1')?.label,'Яндекс');
assert.equal(detectAdSource('?utm_source=2gis&utm_medium=maps')?.label,'2ГИС');
assert.equal(detectAdSource('?utm_source=%3Cscript%3E'),null,'Unsafe utm_source is ignored');
assert.equal(detectAdSource('?utm_medium=cpc'),null);
assert.equal(spawnSync(process.execPath,['scripts/ads/build-ads.mjs'],{encoding:'utf8'}).status,0,'Ad texts fit platform limits');
console.log('ADS_QA_PASS');
// Отзывы: новые из админки встают первыми, на сайте — 5 последних, неверная дата/оценка отклоняются.
{
  const { mergeContent, latestReviews, validateContent } = await import('../src/data/contentSchema.js');
  const items = [];
  for (let i = 3; i < 9; i++) items[i] = { author: 'Тест ' + i + '.', text: 'Отзыв ' + i, date: '2027-01-0' + (i - 2), rating: 5 };
  const shown = latestReviews(mergeContent({ reviews: { items } }));
  assert.equal(shown.length, 5, 'Показываются 5 отзывов');
  assert.equal(shown[0].author, 'Тест 8.', 'Самый свежий отзыв первым');
  const bad = validateContent({ reviews: { items: [{ date: '31.12.2026', rating: 9 }] } });
  assert.equal(bad.errors.length, 2, 'Неверная дата и оценка отклоняются');
  console.log('REVIEWS_QA_PASS');
}
