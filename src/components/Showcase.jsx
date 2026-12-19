import { getContent, imageUrl, imageSrcSet } from '../data/content.js';
import { messages } from '../utils/whatsapp.js';
import ContactLink from './ContactLink.jsx';
import Icon from './Icon.jsx';
import SplitWords from './SplitWords.jsx';
import { localePath } from '../i18n/lang.js';
import { t } from '../i18n/ui.js';
// Витрина главных услуг: крупная фраза + фото + цена + «подробнее» (как продукты у Work Louder).
// Выбраны самые частые запросы: ремонт, перегрев, медленная работа, сборка ПК.
const base = [
  { id: 'repair', label: '01 / Ремонт', title: 'Не включается? Разберёмся и починим.', text: 'Ноутбуки и ПК: питание, плата, экран, клавиатура, петли. Мастер приедет домой или в офис.', price: 'Диагностика — бесплатно', path: '/remont-noutbukov-almaty/', image: 'repair', service: 'Ремонт компьютеров и ноутбуков' },
  { id: 'clean', label: '02 / Чистка', title: 'Греется и шумит? Остынет за 2 часа.', text: 'Чистка от пыли, замена термопасты и термопрокладок, проверка температур под нагрузкой.', price: 'от 10 000 ₸', path: '/chistka-noutbuka-almaty/', image: 'clean', service: 'Чистка и замена термопасты' },
  { id: 'speedup', label: '03 / Апгрейд', title: 'Тормозит? Поставим SSD — и полетит.', text: 'Подберём совместимые SSD и оперативную память, перенесём систему и файлы.', price: 'от 12 000 ₸', path: '/upgrade-noutbuka-kompyutera-almaty/', image: 'speedup', service: 'Ускорение ПК/ноутбука (SSD + ОЗУ)' },
  { id: 'build', label: '04 / Сборка', title: 'Игровой ПК мечты. С подсветкой.', text: 'Подбор комплектующих под задачи и бюджет, сборка, кабель-менеджмент, тесты.', price: 'от 16 000 ₸', path: '/sborka-kompyutera-almaty/', image: 'build', service: 'Сборка компьютера' },
];
export default function Showcase() {
  const content = getContent().showcase;
  // Тексты и картинки — из админки, ссылки и услуга для WhatsApp — постоянные.
  const items = base.map((item, i) => ({ ...item, ...content.items[i] }));
  return <section className="section container showcase" id="services" aria-labelledby="showcase-title">
    <div className="section-heading"><div><p className="eyebrow">{content.eyebrow}</p>
      <SplitWords as="h2" id="showcase-title" text={content.title} /></div></div>
    <div className="showcase-grid">{items.map((item, index) => <article key={item.id} className={'showcase-card' + (index % 3 === 0 ? ' is-wide' : '')} data-reveal data-reveal-order={index % 2}>
      <div className="showcase-media"><img src={imageUrl(item.image)} srcSet={imageSrcSet(item.image)}
        sizes="(max-width: 767px) 100vw, 60vw" width="960" height="600" alt="" loading="lazy" decoding="async" /></div>
      <div className="showcase-copy">
        <span className="mono">{item.label}</span>
        <SplitWords as="h3" text={item.title} />
        <p>{item.text}</p>
        <div className="showcase-foot"><strong>{item.price}</strong>
          <div className="showcase-actions">
            <ContactLink className="button button-primary" message={messages.service(item.service)} context={{ service: item.id }} location="showcase">{t('showcase.price')}</ContactLink>
            <a className="button button-ghost" href={localePath(item.path)}>{t('common.more')} <Icon name="ArrowUpRight" size={16} /></a>
          </div></div>
      </div>
    </article>)}</div>
  </section>;
}
