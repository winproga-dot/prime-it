import ContactLink from '../components/ContactLink.jsx';
import { localePath } from '../i18n/lang.js';
import { t } from '../i18n/ui.js';
export default function NotFound() {
  return <main id="main" className="container not-found"><p className="eyebrow">PRIME IT · 404</p><h1>{t('notFound.title')}</h1>
    <p>{t('notFound.text')}</p>
    <div className="hero-actions"><a href={localePath('/')} className="button button-secondary">{t('notFound.home')}</a><ContactLink className="button button-primary" location="404">{t('notFound.ask')}</ContactLink></div></main>;
}
