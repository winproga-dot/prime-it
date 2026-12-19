import { messages } from '../utils/whatsapp.js';
import { track } from '../utils/analytics.js';
import ContactLink from './ContactLink.jsx';
import Icon from './Icon.jsx';
import { priceFrom } from '../i18n/lang.js';
import { t } from '../i18n/ui.js';
export function priceLabel(service) {
  return service.price ? priceFrom(service.price) : t('price.after');
}
export default function ServiceCard({ service, revealOrder = 0 }) {
  const image = '/media/' + service.image + '-640.webp';
  return <article id={'service-' + service.id} className="service-card" data-reveal data-reveal-order={revealOrder}>
    <div className="service-image"><img src={image}
      srcSet={'/media/' + service.image + '-640.webp 640w, /media/' + service.image + '-960.webp 960w'} sizes="(max-width: 600px) 100vw, (max-width: 900px) 50vw, 400px"
      width="640" height="400" loading="lazy" decoding="async" alt={service.imageAlt || service.title} />
      {service.tag && <span className="service-tag">{service.tag}</span>}
    </div>
    <div className="service-content"><div className="service-title"><Icon name={service.icon} />
      <h3>{service.path ? <a href={service.path} onClick={() => track('service_click', { service: service.id, location: 'service_details' })}>{service.title}</a> : service.title}</h3></div>
      <p>{service.description}</p>
      {service.links && <a className="service-sub-link" href={service.links[0]}>Ремонт стационарных компьютеров <Icon name="ArrowUpRight" size={14} /></a>}
      <div className="service-price"><strong>{priceLabel(service)}</strong>
        <small>{service.priceNote || (service.price ? 'Точная стоимость после бесплатной диагностики.' : 'Диагностика — бесплатно.')}</small></div>
      <div className="service-actions"><ContactLink className="button button-service" message={messages.service(service.title)}
        context={{ service: service.id }} location="service_card">Узнать стоимость</ContactLink>
        {service.path && <a className="service-details" href={service.path} aria-label={'Подробнее: ' + service.title}
          onClick={() => track('service_click', { service: service.id, location: 'service_details' })}><Icon name="ArrowUpRight" /></a>}
      </div>
    </div>
  </article>;
}
