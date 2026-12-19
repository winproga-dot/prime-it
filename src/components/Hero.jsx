import { getContent } from '../data/content.js';
import ContactActions from './ContactActions.jsx';
import Icon from './Icon.jsx';
import SplitWords from './SplitWords.jsx';
import { brand } from '../data/brand.js';
import useVideoScrub, { frameUrl } from '../hooks/useVideoScrub.js';
import { getChapters } from '../i18n/data.js';
import { localePath } from '../i18n/lang.js';
import { t } from '../i18n/ui.js';

export default function Hero({ message, context }) {
  const ref = useVideoScrub();
  const hero = getContent().hero;
  const chapters = getChapters();
  return <section ref={ref} id="hero" className="hero-v" aria-labelledby="hero-title">
    <div className="hv-copy container">
      <p className="mono hero-label load-in">{hero.label}</p>
      <SplitWords as="h1" id="hero-title" load delay={120} text={[hero.titleStart, { text: hero.titleAccent, className: 'accent' }, hero.titleEnd]} />
      <div className="hv-bottom load-in" style={{ '--d': '700ms' }}>
        <p className="hv-lead"><strong>{hero.leadAccent}</strong> {hero.lead}</p>
        <div><ContactActions message={message} context={context} location="hero" />
          <p className="visit-notice hero-appointment"><Icon name="Clock3" size={15} /><span><strong>{brand.hours}.</strong> <span className="visit-detail">{t('hero.warranty')}</span></span></p></div>
      </div>
    </div>
    <div className="hv-media-track">
      <figure className="hv-media container" data-reveal>
        <div className="hv-frame">
          <img className="hv-poster" src={frameUrl('d', 0)} srcSet={frameUrl('m', 0) + ' 640w, ' + frameUrl('d', 0) + ' 1280w'}
            sizes="(max-width: 899px) 100vw, 1200px" width="1280" height="720" alt={t('hero.posterAlt')} fetchpriority="high" decoding="async" />
          <canvas aria-hidden="true" />
        </div>
        <div className="hv-caption" aria-hidden="true">
          <div className="hv-chapters">{chapters.map((item, i) => <p key={item.label} data-chapter={i} className={i === 0 ? 'is-active' : ''}><span className="mono">{String(i + 1).padStart(2, '0')} / {item.label}</span><strong>{item.title}</strong></p>)}</div>
          <span className="hv-counter mono">{String(1).padStart(2, '0')} / {String(chapters.length).padStart(2, '0')}</span>
        </div>
        <div className="hv-progress" aria-hidden="true"><i /></div>
        <figcaption className="mono"><span><Icon name="ChevronDown" size={15} /> {t('hero.scroll')}</span>
          <a href={localePath('/sborka-kompyutera-almaty/')}>{t('hero.build')} <Icon name="ArrowUpRight" size={15} /></a></figcaption>
      </figure>
    </div>
  </section>;
}
