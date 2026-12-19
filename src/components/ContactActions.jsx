import ContactLink from './ContactLink.jsx';
import { t } from '../i18n/ui.js';
export default function ContactActions({ message, context, location = 'hero' }) {
  return <div className="hero-actions">
    <ContactLink className="button button-primary" message={message} context={context} location={location}>{t('actions.price')}</ContactLink>
    <ContactLink type="phone" className="button button-secondary" location={location} context={context}>{t('actions.call')}</ContactLink>
  </div>;
}
