import { renderToString } from 'react-dom/server';
import App from './App.jsx';
import { loadPack } from './i18n/packs.js';
export { pageMeta, structuredData, routes, legalRoutes, allRoutes, allLegalRoutes, alternates } from './utils/seo.js';
export { LANG_META, splitPath } from './i18n/lang.js';
// Пререндер: оба перевода загружаются заранее, страницы рисуются синхронно.
export const ready = Promise.all([loadPack('kk'), loadPack('en')]);
export function render(pathname) { return renderToString(<App pathname={pathname} />); }
