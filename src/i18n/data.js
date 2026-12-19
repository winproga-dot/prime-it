// Данные сайта на текущем языке. Для русского возвращаются исходные данные без изменений,
// для казахского и английского поверх них накладываются переводы (src/i18n/kk.js, en.js).
// Адреса страниц, цены, картинки и ссылки — общие для всех языков.
import { splitPath } from './lang.js';
import { pack } from './packs.js';
import { brand } from '../data/brand.js';
import { servicePages, pageForPath } from '../data/services.js';
import { faq } from '../data/faq.js';
import { legalPages, legalPageForPath } from '../data/legal.js';
import { licenses } from '../data/licenses.js';
import { repairJourney } from '../data/repairJourney.js';
import { chapters } from '../hooks/useVideoScrub.js';

export { pack };

const pageFields = ['breadcrumb', 'h1', 'title', 'description', 'intro', 'body', 'includes', 'symptoms', 'noteTitle', 'note', 'imageAlt'];
function localizePage(page) {
  const p = pack();
  if (!p || !page) return page;
  const text = p.pages[page.slug];
  const result = { ...page, faq: [...text.faq, p.visitFaq] };
  for (const field of pageFields) if (text[field] !== undefined) result[field] = text[field];
  return result;
}
export const getServicePages = () => (pack() ? servicePages.map(localizePage) : servicePages);
// Путь может быть с языковым префиксом (/kk/...) или без него.
export const localizedPageForPath = pathname => localizePage(pageForPath(splitPath(pathname).path));

export function getFaq() {
  const p = pack();
  return p ? [p.visitFaq, ...p.faq] : faq;
}

function localizeLegal(page) {
  const p = pack();
  if (!p || !page) return page;
  const labels = p.legal.sellerLabels;
  const seller = [
    [labels.contractor, brand.legalName],
    [brand.taxIdLabel, brand.taxId],
    [labels.format, brand.serviceType + '. ' + brand.serviceArea + '.'],
    [labels.address, brand.address],
    [labels.phone, brand.phoneDisplay],
    [labels.email, brand.email],
    [labels.hours, brand.hours + '. ' + p.legal.hoursNote],
  ];
  const table = page.slug === 'privacy' ? [[labels.operator, brand.legalName], [brand.taxIdLabel, brand.taxId]] : seller;
  return { ...page, ...p.legal[page.slug], table };
}
export const getLegalPages = () => (pack() ? legalPages.map(localizeLegal) : legalPages);
export const localizedLegalForPath = pathname => localizeLegal(legalPageForPath(splitPath(pathname).path));

export function getLicenses() {
  const p = pack();
  return p ? licenses.map(item => (p.licenses[item.id] ? { ...item, name: p.licenses[item.id] } : item)) : licenses;
}

export function getJourney() {
  const p = pack();
  return p ? repairJourney.map((step, i) => ({ ...step, ...p.journey[i] })) : repairJourney;
}

export function getChapters() {
  const p = pack();
  return p ? chapters.map((item, i) => ({ ...item, ...p.chapters[i] })) : chapters;
}

export function getMeta() {
  return pack()?.meta || null;
}
