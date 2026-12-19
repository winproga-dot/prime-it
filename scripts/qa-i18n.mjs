// Проверка языковых версий в браузере: переключатель RU/KZ/EN, гидрация без ошибок,
// сообщения WhatsApp на языке страницы, ссылки внутри одного языка, мобильная шапка.
import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import { startServer } from './serve-build.mjs';

const server = await startServer(4181);
const base = server.url.replace(/\/$/, '');
const browser = await chromium.launch();
const expected = {
  ru: { html: 'ru', hero: 'Здравствуйте! Пишу с сайта PRIME IT.', heat: 'Сильно греется', call: 'Вызвать мастера' },
  kk: { html: 'kk', hero: 'Сәлеметсіз бе! PRIME IT сайтынан жазып отырмын.', heat: 'Қатты қызады', call: 'Шеберді шақыру' },
  en: { html: 'en', hero: 'Hello! I’m writing from the PRIME IT website.', heat: 'Overheating', call: 'Call a technician' },
};
const prefix = lang => (lang === 'ru' ? '' : '/' + lang);
const checks = [];
try {
  for (const [lang, want] of Object.entries(expected)) {
    for (const [width, height] of [[1366, 768], [390, 844]]) {
      const page = await browser.newPage({ viewport: { width, height } });
      const errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('console', message => { if (message.type() === 'error' || /hydrat/i.test(message.text())) errors.push(message.text()); });
      await page.goto(base + prefix(lang) + '/', { waitUntil: 'networkidle' });
      assert.equal(await page.getAttribute('html', 'lang'), want.html, lang + ': html lang');
      // Переключатель виден и на ПК, и на телефоне; текущий язык отмечен.
      const switcher = page.locator('.site-header .lang-switch');
      assert(await switcher.isVisible(), lang + ' ' + width + ': language switch visible');
      assert.deepEqual(await switcher.locator('a').allTextContents(), ['RU', 'KZ', 'EN']);
      assert.equal(await switcher.locator('[aria-current="true"]').getAttribute('hreflang'), lang);
      for (const box of await switcher.locator('a').evaluateAll(nodes => nodes.map(node => node.getBoundingClientRect().toJSON())))
        assert(box.left >= 0 && box.right <= width && box.height >= 32, lang + ' ' + width + ': switch inside viewport');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, lang + ' ' + width + ': no overflow');
      // Сообщение WhatsApp — на языке страницы.
      const hero = decodeURIComponent((await page.locator('#hero .hero-actions a[href^="https://wa.me/"]').getAttribute('href')).split('text=')[1]);
      assert(hero.startsWith(want.hero), lang + ': hero WhatsApp message language');
      assert.equal((await page.locator('#hero .hero-actions a[href^="tel:"]').textContent()).trim(), want.call);
      // Выбор симптома после гидрации: подпись и сообщение на том же языке.
      await page.locator('.symptom-button', { hasText: want.heat }).click();
      await page.waitForSelector('.assistant-result');
      const symptom = decodeURIComponent((await page.locator('#estimate a[href^="https://wa.me/"]').getAttribute('href')).split('text=')[1]);
      assert(symptom.includes(want.heat), lang + ': symptom message uses localized label');
      const resultLink = await page.locator('.assistant-result a').getAttribute('href');
      assert(resultLink.startsWith(prefix(lang) + '/'), lang + ': symptom link stays in language');
      assert.deepEqual(errors, [], lang + ' ' + width + ': no console or hydration errors');
      checks.push(lang + '@' + width);
      await page.close();
    }
    // Страница услуги: переключатель ведёт на ту же услугу на другом языке и сохраняет раздел.
    const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', message => { if (message.type() === 'error') errors.push(message.text()); });
    await page.goto(base + prefix(lang) + '/chistka-noutbuka-almaty/#faq', { waitUntil: 'networkidle' });
    for (const other of Object.keys(expected).filter(item => item !== lang)) {
      const href = await page.locator('.lang-switch a[hreflang="' + other + '"]').getAttribute('href');
      assert.equal(href, prefix(other) + '/chistka-noutbuka-almaty/', lang + ': switch target ' + other);
    }
    const target = lang === 'en' ? 'kk' : 'en';
    await Promise.all([page.waitForURL(new RegExp(prefix(target) + '/chistka-noutbuka-almaty/#faq$')), page.locator('.lang-switch a[hreflang="' + target + '"]').click()]);
    await page.waitForLoadState('networkidle');
    assert.equal(await page.getAttribute('html', 'lang'), target, lang + ': switched page language');
    for (const href of await page.locator('main a[href^="/"]').evaluateAll(nodes => nodes.map(node => node.getAttribute('href'))))
      assert(href.startsWith(prefix(target) + '/') || href.startsWith('/photo-credits/'), target + ': internal link stays in language: ' + href);
    assert.deepEqual(errors, [], lang + ': service page errors');
    checks.push(lang + ':switch');
    await page.close();
  }
  // Общая страница 404 (русская) на /en/... перерисовывается на английском без ошибок.
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.goto(base + '/en/no-such-page/', { waitUntil: 'networkidle' });
  assert.equal(await page.getAttribute('html', 'lang'), 'en');
  assert.equal((await page.locator('h1').textContent()).trim(), 'Page not found');
  assert.deepEqual(errors, []);
  checks.push('404');
  console.log('I18N_QA_PASS', JSON.stringify({ checks }));
} finally {
  await browser.close();
  await server.close();
}
