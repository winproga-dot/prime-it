import { pack } from '../i18n/packs.js';

const base = {
  name: 'PRIME IT',
  // Реквизиты продавца (Закон РК «О защите прав потребителей», ст. 7 и 24).
  // У ИП идентификатор — ИИН; БИН выдаётся юрлицам. Проверьте по свидетельству/уведомлению.
  legalName: 'ИП PRIME IT',
  taxIdLabel: 'ИИН',
  taxId: '980718300908',
  city: 'Алматы',
  street: 'ул. Сатпаева, 105А',
  address: 'Алматы, ул. Сатпаева, 105А',
  phoneDisplay: '8 (707) 684-06-25',
  phoneTel: '+77076840625',
  whatsapp: '77076840625',
  telegram: 'compmasterkz',
  telegramUrl: 'https://t.me/compmasterkz',
  email: 'prime.it.08@gmail.com',
  hours: 'Без выходных, 10:00–22:00',
  opens: '10:00',
  closes: '22:00',
  // PRIME IT — выездной сервисный центр: мастер приезжает к клиенту.
  // 2GIS используется только для отзывов и доверия, не для маршрута.
  serviceType: 'Выездной сервисный центр',
  serviceArea: 'Выезд мастера по Алматы — домой или в офис',
  // Кроме выезда, технику можно привезти мастеру по адресу из карточки 2GIS (по договорённости).
  intake: 'Можно привезти технику: Алматы, ул. Сатпаева, 105А — время согласуем по телефону.',
  visitNotice: 'Выездной сервис: мастер приедет к вам.',
  visitDetails: 'Позвоните или напишите — согласуем удобное время и адрес выезда по Алматы. Можно и привезти технику мастеру.',
  url: 'https://www.prime-it.kz/',
  warranty: 'До 1 года — срок зависит от вида работ, программ и запчастей. Точный срок называем до начала ремонта.',
  // Owner supplied /geo/70000001078609004; public card checked on 2026-10-01.
  // Canonical URL, address, phone, review tab and route matched the current listing.
  twoGisUrl: 'https://2gis.kz/almaty/firm/70000001078609004',
  twoGisReviewsUrl: 'https://2gis.kz/almaty/firm/70000001078609004/tab/reviews',
  // Exact destination link exposed by the verified 2GIS card; no inferred coordinates.
  routeUrl: 'https://2gis.kz/almaty/directions/points/%7C76.884087%2C43.234996%3B70000001078609004',
};

// Поля, которые зависят от языка страницы: на казахской и английской версиях
// берутся из переводов, остальные (телефон, ИИН, ссылки) — общие.
const localized = ['legalName', 'taxIdLabel', 'city', 'street', 'address', 'hours', 'serviceType', 'serviceArea',
  'intake', 'visitNotice', 'visitDetails', 'warranty'];
const shared = Object.fromEntries(Object.entries(base).filter(([key]) => !localized.includes(key)));
export const brand = Object.freeze(Object.defineProperties(shared, Object.fromEntries(localized.map(key => [key, {
  enumerable: true, get: () => pack()?.brand[key] ?? base[key],
}]))));
