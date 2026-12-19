import { getLicenses } from '../i18n/data.js';
import { t } from '../i18n/ui.js';
import { messages } from '../utils/whatsapp.js';
import ContactLink from './ContactLink.jsx';
import Icon from './Icon.jsx';
export default function Licenses() {
  return <section className="container licenses-section" id="licenses" aria-label={t('licenses.aria')}>
    <details className="licenses-disclosure"><summary><Icon name="Layers3" size={24} /><span><strong>{t('licenses.title')}</strong><small>{t('licenses.sub')}</small></span><Icon name="ChevronDown" /></summary>
      <div className="licenses-content"><p className="muted">{t('licenses.note')}</p>
        <div className="license-grid">{getLicenses().map(license => <article id={'license-' + license.id} className="license-card" key={license.id}>
          <h3>{license.name}</h3><strong>{t('licenses.price')}</strong>
          <ContactLink message={messages.license(license.name)} location="licenses" className="text-link">{t('licenses.ask')}</ContactLink></article>)}</div>
      </div>
    </details>
  </section>;
}
