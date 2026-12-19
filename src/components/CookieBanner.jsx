import { useEffect, useState } from 'react';
import { consentRequired, getConsent, setConsent } from '../utils/analytics.js';
import { localePath } from '../i18n/lang.js';
import { t } from '../i18n/ui.js';
// Показывается только если подключены Метрика/GA4 и посетитель ещё не выбрал.
// Рендерится после монтирования, чтобы не ломать гидрацию пререндеренного HTML.
export default function CookieBanner() {
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!consentRequired) return;
    if (!getConsent()) setOpen(true);
    const reopen = () => setOpen(true);
    window.addEventListener('primeit:consent-open', reopen);
    return () => window.removeEventListener('primeit:consent-open', reopen);
  }, []);
  if (!open) return null;
  const choose = value => { setConsent(value); setOpen(false); };
  return <div className="cookie-banner" role="dialog" aria-live="polite" aria-label={t('cookie.aria')}>
    <p>{t('cookie.text')} <a href={localePath('/politika-konfidencialnosti/')}>{t('cookie.link')}</a>.</p>
    <div><button type="button" className="button button-secondary" onClick={() => choose('denied')}>{t('cookie.deny')}</button>
      <button type="button" className="button button-primary" onClick={() => choose('granted')}>{t('cookie.accept')}</button></div>
  </div>;
}
