import { getContent } from '../data/content.js';
import SplitWords from './SplitWords.jsx';
import { latestReviews } from '../data/contentSchema.js';
import { brand } from '../data/brand.js';
import ContactLink from './ContactLink.jsx';
import Icon from './Icon.jsx';
import { LANG_META, getLang } from '../i18n/lang.js';
import { t } from '../i18n/ui.js';

// Казахские названия месяцев пишем сами: Intl для kk-KZ в Node и браузерах форматирует по-разному
// (это ломало бы гидрацию пререндеренной страницы).
const kkMonths = ['қаңтар','ақпан','наурыз','сәуір','мамыр','маусым','шілде','тамыз','қыркүйек','қазан','қараша','желтоқсан'];
function formatDate(value) {
  const date = new Date(value);
  if (getLang() === 'kk') return date.getUTCDate() + ' ' + kkMonths[date.getUTCMonth()] + ' ' + date.getUTCFullYear() + ' ж.';
  return new Intl.DateTimeFormat(LANG_META[getLang()].intl, { day:'numeric', month:'long', year:'numeric', timeZone:'UTC' }).format(date);
}
export default function Reviews() {
  // 5 самых свежих отзывов: начальные + добавленные в админке.
  const reviews = latestReviews(getContent()).map(item => ({ ...item, excerpt: item.text, sourceUrl: brand.twoGisReviewsUrl }));
  return <section className="section container" id="reviews" aria-labelledby="reviews-title">
    <div className="section-heading" data-reveal><div><p className="eyebrow">{t('reviews.eyebrow')}</p><SplitWords as="h2" id="reviews-title" text={getContent().reviews.title} />
      <p>{getContent().reviews.subtitle}</p></div><span className="source-badge">{t('reviews.source')}</span></div>
    {reviews.length ? <div className="reviews-grid">{reviews.map((review, index) => <figure className="review-card" data-reveal data-reveal-order={index} key={review.date + review.author + index}>
      <figcaption className="review-person">
        <span className="review-avatar review-initials" aria-hidden="true">{review.author.split(' ').map(part => part[0]).slice(0,2).join('')}</span>
        <div className="review-person-info"><strong>{review.author}</strong><span>{t('reviews.from')}</span>
          {review.date && <time dateTime={review.date}>{formatDate(review.date)}</time>}
        </div>
      </figcaption>
      {review.rating && <span className="review-rating" role="img" aria-label={t('reviews.rating', review.rating)}>
        <span aria-hidden="true">{'★'.repeat(review.rating)}{'☆'.repeat(5 - review.rating)}</span>
      </span>}
      <blockquote>{review.excerpt}</blockquote>
      <ContactLink type="reviews" href={review.sourceUrl} showIcon={false} className="review-source-link" location="review_source">{t('reviews.original')} <Icon name="ArrowUpRight" size={15} /></ContactLink>
    </figure>)}</div>
      : <div className="reviews-source"><div className="reviews-icon"><Icon name="MessageCircle" size={34} /></div><div><h3>{t('reviews.emptyTitle')}</h3>
        <p>{t('reviews.emptyText')}</p></div><ContactLink type="reviews" className="button button-secondary" location="reviews" /></div>}
    {reviews.length > 0 && <ContactLink type="reviews" className="text-link" location="reviews" />}
    <div className="reviews-followup"><span>{t('reviews.followup')}</span><ContactLink className="text-link" location="after_reviews">{t('reviews.discuss')}</ContactLink></div>
  </section>;
}
