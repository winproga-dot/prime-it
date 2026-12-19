import { brand } from '../data/brand.js';
import { servicePages } from '../data/services.js';
import { legalPages } from '../data/legal.js';
import { LANGS, LANG_META, setLang, splitPath, localePath } from '../i18n/lang.js';
import { t } from '../i18n/ui.js';
import { getFaq, getMeta, localizedPageForPath, localizedLegalForPath } from '../i18n/data.js';
const ruHome = {
  title: 'Выездной ремонт компьютеров и ноутбуков в Алматы | PRIME IT',
  description: 'Выездной сервисный центр PRIME IT: ремонт компьютеров и ноутбуков в Алматы, мастер приедет домой или в офис. Бесплатная диагностика, без выходных.',
};
export const homeMeta = ruHome;
const ruExtra = {
  notFoundTitle: 'Страница не найдена | PRIME IT',
  notFoundDescription: 'Перейдите на главную страницу PRIME IT — компьютерного сервиса в Алматы.',
  ogAlt: 'PRIME IT: выездной ремонт компьютеров и ноутбуков в Алматы, бесплатная диагностика',
  priceRange: 'от 5 000 ₸; диагностика бесплатно',
};
const meta = () => getMeta() || { homeTitle: ruHome.title, homeDescription: ruHome.description, ...ruExtra };
const absolute = (path, lang) => new URL(localePath(path, lang), brand.url).href;
// Все языковые версии страницы — для hreflang.
export function alternates(path) {
  const { path: base } = splitPath(path);
  return LANGS.map(lang => ({ lang, hreflang: LANG_META[lang].hreflang, href: absolute(base, lang) }));
}
export function pageMeta(path) {
  const { lang, path: base } = splitPath(path);
  setLang(lang);
  const m = meta();
  const common = { lang, html: LANG_META[lang].html, og: LANG_META[lang].og, ogAlt: m.ogAlt, image: brand.url + 'og-image.jpg' };
  if (base === '/') return { ...common, title: m.homeTitle, description: m.homeDescription, canonical: absolute('/', lang), index: true, alternates: alternates(path) };
  const legal = localizedLegalForPath(path);
  if (legal) return { ...common, title: legal.title, description: legal.description, canonical: absolute(legal.path, lang), index: false, alternates: alternates(path) };
  const page = localizedPageForPath(path);
  if (page) return { ...common, title: page.title, description: page.description, canonical: absolute(page.path, lang), index: true, alternates: alternates(path) };
  return { ...common, title: m.notFoundTitle, description: m.notFoundDescription, index: false };
}
export function structuredData(path) {
  const metaData = pageMeta(path);
  const { path: base } = splitPath(path);
  const page = localizedPageForPath(path);
  const businessId = brand.url + '#business';
  const business = {
    '@type': 'LocalBusiness', '@id': businessId, name: brand.name, url: brand.url,
    description: meta().homeDescription, telephone: brand.phoneTel, email: brand.email,
    image: brand.url + 'hero.webp', priceRange: meta().priceRange,
    address: { '@type': 'PostalAddress', streetAddress: brand.street, addressLocality: brand.city, addressCountry: 'KZ' },
    areaServed: { '@type': 'City', name: brand.city },
    openingHoursSpecification: [{ '@type': 'OpeningHoursSpecification',
      dayOfWeek: ['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'].map(day => 'https://schema.org/' + day), opens:brand.opens, closes:brand.closes }],
    legalName: brand.legalName,
    sameAs: [brand.twoGisUrl, brand.telegramUrl].filter(Boolean),
  };
  const displayedFaq = base === '/' ? getFaq() : page?.faq;
  const graph = [business];
  if (metaData.index) graph.push({ '@type':'WebPage', '@id':metaData.canonical + '#webpage', url:metaData.canonical, name:metaData.title, description:metaData.description, inLanguage:metaData.html, about:{ '@id':businessId } });
  if (displayedFaq) graph.push({ '@type':'FAQPage', '@id':metaData.canonical + '#faq', mainEntity:displayedFaq.map(item => ({ '@type':'Question', name:item.q, acceptedAnswer:{ '@type':'Answer', text:item.a } })) });
  if (page) graph.push(
    { '@type':'BreadcrumbList', itemListElement:[{ '@type':'ListItem', position:1, name:t('crumbs.home'), item:absolute('/', metaData.lang) },{ '@type':'ListItem', position:2, name:page.breadcrumb, item:metaData.canonical }] },
    { '@type':'Service', name:page.h1, serviceType:page.breadcrumb, provider:{ '@id':businessId }, areaServed:{ '@type':'City', name:brand.city }, url:metaData.canonical,
      // Repair prices are estimates, so do not imply a fixed Offer price.
      description:page.description }
  );
  return { '@context':'https://schema.org', '@graph':graph };
}
// routes — русские адреса (основная версия); allRoutes — все языки.
export const routes = ['/', ...servicePages.map(page => page.path)];
export const allRoutes = LANGS.flatMap(lang => routes.map(path => localePath(path, lang)));
// Правовые страницы пререндерятся, но не попадают в sitemap (noindex, follow).
export const legalRoutes = legalPages.map(page => page.path);
export const allLegalRoutes = LANGS.flatMap(lang => legalRoutes.map(path => localePath(path, lang)));
