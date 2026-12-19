import { LANGS, LANG_META, getLang, localePath } from '../i18n/lang.js';
import { t } from '../i18n/ui.js';
import { track } from '../utils/analytics.js';
// Переключатель языка: обычные ссылки на ту же страницу на другом языке
// (работают без JavaScript, их видят поисковики). Раздел страницы (#hash) сохраняется.
export default function LangSwitch({ path = '/', className = '' }) {
  const current = getLang();
  return <nav className={className ? 'lang-switch ' + className : 'lang-switch'} aria-label={t('lang.aria')}>
    {LANGS.map(lang => <a key={lang} href={localePath(path, lang)} hrefLang={LANG_META[lang].hreflang} lang={LANG_META[lang].html}
      title={LANG_META[lang].name} aria-current={lang === current ? 'true' : undefined} className={lang === current ? 'is-active' : undefined}
      onClick={event => {
        if (lang === current) { event.preventDefault(); return; }
        track('language_switch', { from: current, to: lang });
        if (window.location.hash) event.currentTarget.href = localePath(path, lang) + window.location.hash;
      }}>{LANG_META[lang].label}</a>)}
  </nav>;
}
