// Языки сайта. Русский — основной (адреса без префикса), казахский и английский —
// с префиксами /kk/ и /en/. Язык определяется по адресу страницы и задаётся один раз
// перед отрисовкой (на сервере при пререндере и в браузере перед гидрацией).
export const LANGS = ['ru', 'kk', 'en'];
export const DEFAULT_LANG = 'ru';
export const LANG_META = {
  ru: { label: 'RU', name: 'Русский', html: 'ru', og: 'ru_RU', intl: 'ru-RU', hreflang: 'ru' },
  kk: { label: 'KZ', name: 'Қазақша', html: 'kk', og: 'kk_KZ', intl: 'kk-KZ', hreflang: 'kk' },
  en: { label: 'EN', name: 'English', html: 'en', og: 'en_US', intl: 'en-US', hreflang: 'en' },
};

let current = DEFAULT_LANG;
export function setLang(lang) { current = LANGS.includes(lang) ? lang : DEFAULT_LANG; return current; }
export function getLang() { return current; }

// '/kk/chistka-noutbuka-almaty/' → { lang: 'kk', path: '/chistka-noutbuka-almaty/' }
export function splitPath(pathname = '/') {
  const match = String(pathname).match(/^\/(kk|en)(?=\/|$)(.*)$/);
  if (!match) return { lang: DEFAULT_LANG, path: pathname || '/' };
  return { lang: match[1], path: match[2] || '/' };
}

// Адрес страницы на нужном языке: localePath('/#faq', 'en') → '/en/#faq'.
export function localePath(path = '/', lang = current) {
  if (lang === DEFAULT_LANG || /^(https?:|mailto:|tel:)/.test(path)) return path;
  return '/' + lang + (path.startsWith('/') ? path : '/' + path);
}

// Форматирование чисел и цен по языку: 10 000 ₸ / 10,000 ₸.
export function formatNumber(value, lang = current) {
  return new Intl.NumberFormat(lang === 'en' ? 'en-US' : 'ru-RU').format(value);
}
export function priceFrom(value, lang = current) {
  const amount = formatNumber(value, lang) + ' ₸';
  if (lang === 'kk') return amount + ' бастап';
  if (lang === 'en') return 'from ' + amount;
  return 'от ' + amount;
}
