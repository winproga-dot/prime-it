import { brand } from '../data/brand.js';
import { getServicePages, getLegalPages } from '../i18n/data.js';
import { localePath } from '../i18n/lang.js';
import { t } from '../i18n/ui.js';
import { consentRequired, openConsentSettings } from '../utils/analytics.js';
export default function Footer() {
  return <footer className="site-footer"><div className="container"><div className="footer-top"><div><a className="footer-brand" href={localePath('/')}>PRIME <span>IT</span></a><p>{t('footer.tagline', brand.serviceType)}</p>
    <p>{brand.serviceArea}<br />{brand.intake}<br />{brand.hours}<br /><a href={brand.telegramUrl} target="_blank" rel="noopener noreferrer">Telegram @{brand.telegram}</a></p></div><nav className="footer-nav" aria-label={t('footer.navAria')}>
      {getServicePages().map(page => <a key={page.path} href={localePath(page.path)}>{page.breadcrumb}</a>)}</nav></div>
    <div className="footer-bottom"><span>© {brand.legalName}</span><a href={localePath('/') + '#licenses'}>{t('footer.licenses')}</a><a href={localePath('/') + '#contact'}>{t('footer.contacts')}</a><a href="/photo-credits/">{t('footer.photos')}</a><span>{t('footer.free')}</span></div>
    <p className="footer-legal">{brand.legalName} · {brand.taxIdLabel} {brand.taxId} · {t('footer.legalAddress')}: {brand.address} · {brand.phoneDisplay} · {brand.email}<br />
      {getLegalPages().map(page => <span key={page.path}><a href={localePath(page.path)}>{page.breadcrumb}</a>{' · '}</span>)}
      {consentRequired ? <button type="button" onClick={openConsentSettings}>{t('footer.cookie')}</button> : <span>{t('footer.noCookie')}</span>}</p>
  </div><p className="footer-wordmark" aria-hidden="true">PRIME IT®</p></footer>;
}
