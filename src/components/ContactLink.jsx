import { brand } from '../data/brand.js';
import { messages, whatsappUrl } from '../utils/whatsapp.js';
import { track } from '../utils/analytics.js';
import { getAdSource } from '../utils/adSource.js';
import Icon from './Icon.jsx';
import { t } from '../i18n/ui.js';
export default function ContactLink({ type = 'whatsapp', message = messages.hero,
  children, className = '', location = 'content', context, showIcon = true, ...props }) {
  const links = {
    whatsapp: { href: whatsappUrl(message), event: 'whatsapp_click', icon: 'MessageCircle', label: t('contact.whatsapp') },
    phone: { href: 'tel:' + brand.phoneTel, event: 'phone_click', icon: 'Phone', label: t('contact.phone') },
    route: { href: brand.routeUrl, event: 'route_click', icon: 'MapPin', label: t('contact.route') },
    telegram: { href: brand.telegramUrl, event: 'telegram_click', icon: 'Send', label: t('contact.telegram') },
    reviews: { href: brand.twoGisReviewsUrl || brand.twoGisUrl,
      event: 'review_2gis_click', icon: 'ArrowUpRight',
      label: t('contact.reviews') },
  };
  const link = links[type];
  return <a href={link.href} className={className}
    {...((type === 'route' || type === 'reviews' || type === 'telegram') ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
    onClick={event => {
      const ad = getAdSource();
      // Пришёл с рекламы — подписываем в сообщении, откуда клиент узнал о PRIME IT.
      if (ad && type === 'whatsapp') event.currentTarget.href = whatsappUrl(message + '\n\n' + t('contact.source') + ': ' + ad.label);
      const source = ad ? { ad_source: ad.source } : {};
      if (context?.service) track('service_click', { service: context.service, location, ...source });
      track(link.event, { location, ...context, ...source });
    }} {...props}>{showIcon && <Icon name={link.icon} />}{typeof children === 'string' || !children ? <span>{children || link.label}</span> : children}</a>;
}
