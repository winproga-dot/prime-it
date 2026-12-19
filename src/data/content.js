import generated from './content.generated.json';
import { services as baseServices } from './services.js';
import { mergeContent } from './contentSchema.js';
import { pack } from '../i18n/data.js';
export { defaults, schema, fields, getPath, validateContent, mergeContent } from './contentSchema.js';

let current = mergeContent(generated);
// Тексты на казахском и английском — из переводов; цены, картинки и отзывы — общие
// (правятся в админке один раз для всех языков).
export function getContent() {
  const p = pack();
  if (!p) return current;
  const text = p.content;
  return { ...current, ...text,
    showcase: { ...text.showcase, items: text.showcase.items.map((item, i) => ({ ...item, image: current.showcase.items[i]?.image })) },
    reviews: { ...current.reviews, title: text.reviews.title, subtitle: text.reviews.subtitle },
  };
}
export function setContent(overrides) { current = mergeContent(overrides); }

// Адрес изображения: встроенное фото (ключ) или полный адрес загруженного файла.
export function imageUrl(value, width = 960) {
  return /^(https:|\/)/.test(value) ? value : '/media/' + value + '-' + width + '.webp';
}
export function imageSrcSet(value) {
  return /^(https:|\/)/.test(value) ? undefined : '/media/' + value + '-640.webp 640w, /media/' + value + '-960.webp 960w';
}

// Услуги с учётом правок (название, описание, цена, примечание, изображение).
export function getServices() {
  const overrides = current.services;
  const p = pack();
  if (p) return baseServices.map(service => ({ ...service, price: overrides[service.id].price, image: overrides[service.id].image,
    ...p.services[service.id], priceNote: p.services[service.id].priceNote || '' }));
  return baseServices.map(service => ({ ...service, ...overrides[service.id], priceNote: overrides[service.id]?.priceNote || service.priceNote }));
}
