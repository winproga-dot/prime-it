import { getContent } from '../data/content.js';
import SplitWords from './SplitWords.jsx';
import Icon from './Icon.jsx';
import ContactLink from './ContactLink.jsx';
import { messages } from '../utils/whatsapp.js';
import { t } from '../i18n/ui.js';
export default function FAQ({ items, title = getContent().faq.title, message = messages.question, context }) {
  return <section className="section container faq-section" id="faq" aria-labelledby="faq-title">
    <div className="faq-intro" data-reveal><p className="eyebrow">{t('faq.eyebrow')}</p><SplitWords as="h2" id="faq-title" text={title} /><p>{t('faq.text')}</p>
      <ContactLink className="text-link" location="faq" message={message} context={context}>{t('faq.ask')}</ContactLink></div>
    <div className="faq-list" data-reveal data-reveal-order="1">{items.map(item => <details key={item.q} className="faq-item"><summary><span>{item.q}</span><Icon name="ChevronDown" size={20} /></summary><p>{item.a}</p></details>)}</div>
  </section>;
}
