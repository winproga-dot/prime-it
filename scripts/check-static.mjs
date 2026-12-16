import assert from 'node:assert/strict';
import { readFile, access, readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { routes, pageMeta } from '../src/utils/seo.js';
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
const sitemap = await readFile('public/sitemap.xml','utf8');
assert.equal((sitemap.match(/<loc>/g)||[]).length,routes.length);
for (const route of routes) assert(sitemap.includes(brand.url.slice(0,-1) + route));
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
console.log('STATIC_QA_PASS',JSON.stringify({pages:routes.length,uniqueTitles:titles.size,uniqueDescriptions:descriptions.size,faqMatches:true,address:brand.address}));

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
