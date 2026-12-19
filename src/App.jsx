import { useState } from 'react';
import Header from './components/Header.jsx';
import Footer from './components/Footer.jsx';
import MobileActionBar from './components/MobileActionBar.jsx';
import Home from './pages/Home.jsx';
import ServicePage from './pages/ServicePage.jsx';
import NotFound from './pages/NotFound.jsx';
import LegalPage from './pages/LegalPage.jsx';
import CookieBanner from './components/CookieBanner.jsx';
import { symptomLabel } from './components/Symptoms.jsx';
import { localizedLegalForPath, localizedPageForPath } from './i18n/data.js';
import { setLang, splitPath } from './i18n/lang.js';
import { t } from './i18n/ui.js';
import { messages } from './utils/whatsapp.js';
import useLegacyLinks from './hooks/useLegacyLinks.js';
export default function App({ pathname = '/' }) {
  // Язык — из адреса: /kk/... и /en/..., без префикса — русский.
  const { lang, path } = splitPath(pathname);
  setLang(lang);
  const home = path === '/';
  const page = localizedPageForPath(path);
  const legal = localizedLegalForPath(path);
  const [symptom, setSymptom] = useState('');
  const message = page ? messages.service(page.h1) : symptom ? messages.symptom(symptomLabel(symptom)) : messages.hero;
  const context = page ? { service:page.slug } : symptom ? { symptom } : undefined;
  useLegacyLinks();
  return <><a className="skip-link" href="#main">{t('skip')}</a>
    <Header home={home} path={page || legal || home ? path : '/'} localSections={Boolean(page)} message={message} context={context} />
    {home ? <Home symptom={symptom} onSymptomSelect={setSymptom} message={symptom ? message : undefined} context={context} /> : page ? <ServicePage page={page} /> : legal ? <LegalPage page={legal} /> : <NotFound />}
    <Footer /><MobileActionBar message={message} context={context} /><CookieBanner /></>;
}
