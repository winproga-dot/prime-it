// Переводы казахской и английской версий подключаются по требованию:
// браузер скачивает только язык открытой страницы (русский встроен в исходные данные).
// На сервере при пререндере регистрируются оба перевода сразу.
import { getLang } from './lang.js';
const packs = {};
export function registerPack(lang, data) { packs[lang] = data; }
export const pack = () => packs[getLang()] || null;
export const loaders = { kk: () => import('./kk.js'), en: () => import('./en.js') };
export async function loadPack(lang) {
  if (packs[lang] || !loaders[lang]) return;
  registerPack(lang, (await loaders[lang]()).default);
}
