import { localePath } from '../i18n/lang.js';
import { t } from '../i18n/ui.js';
export default function LegalPage({ page }) {
  return <main id="main" className="container legal-page">
    <nav className="breadcrumbs" aria-label={t('crumbs.aria')}><ol><li><a href={localePath('/')}>{t('crumbs.home')}</a></li><li aria-current="page">{page.breadcrumb}</li></ol></nav>
    <h1>{page.h1}</h1>
    <dl className="legal-table">{page.table.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
    {page.sections.map(section => <section key={section.h}><h2>{section.h}</h2>{section.p.map(text => <p key={text}>{text}</p>)}</section>)}
  </main>;
}
