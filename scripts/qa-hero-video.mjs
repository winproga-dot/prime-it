// QA прокрутки видео в hero: кадр меняется от прокрутки вперёд и назад,
// на десктопе и телефоне, в том числе при «уменьшить анимацию».
import assert from 'node:assert/strict';
import { execSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium, webkit, devices } from 'playwright';
import { startServer } from './serve-build.mjs';
// Свободный порт: если предыдущий запуск (повтор в workflow) упал, порт может быть ещё занят.
const server = await startServer(0);
const engines = process.env.QA_ENGINES !== undefined ? process.env.QA_ENGINES.split(',').filter(Boolean) : ['chromium','webkit'];
const contexts = [
  ['desktop', { viewport:{ width:1366, height:768 } }],
  ['desktop-reduced', { viewport:{ width:1440, height:900 }, reducedMotion:'reduce' }],
  ['mobile', { ...devices['iPhone 13'], defaultBrowserType:undefined }],
];
try {
  for (const engineName of engines) {
    for (const [name, options] of contexts) {
      // WebKit на CI рисует без GPU и иногда падает на 81 кадре: свежий браузер на каждый
      // сценарий и до трёх попыток именно при падении страницы/браузера.
      for (let attempt = 1; ; attempt++) {
        // WebKit: рисование на CPU (Skia) вместо программного OpenGL (llvmpipe), на котором
        // вкладка зависала, и чистый кэш на каждый запуск, чтобы зависание не переходило дальше.
        const cache = engineName === 'webkit' ? mkdtempSync(join(tmpdir(), 'hero-webkit-')) : null;
        const browser = await ({ chromium, webkit })[engineName].launch(cache ? { env:{ ...process.env, XDG_CACHE_HOME:cache, WEBKIT_SKIA_ENABLE_CPU_RENDERING:'1' } } : {});
        try { await runCase(browser, engineName, name, options); break; }
        catch (error) {
          const crashed = /crashed|has been closed|Target closed/i.test(error.message);
          if (engineName !== 'webkit' || !crashed || attempt >= 3) throw error;
          console.log('HERO_VIDEO_RETRY', engineName, name, error.message.split('\n')[0]);
          diagnostics();
        } finally { await browser.close().catch(() => {}); if (cache) rmSync(cache, { recursive:true, force:true }); }
      }
    }
  }
  // Медленный сторонний ресурс (например, счётчик аналитики) задерживает событие load —
  // кадры всё равно должны загрузиться, а видео прокручиваться.
  {
    const browser = await chromium.launch();
    try {
      const context = await browser.newContext(devices['Pixel 7']);
      await context.route('**/__never-loads.png', () => {});
      await context.addInitScript(() => document.addEventListener('DOMContentLoaded', () => { const img = new Image(); img.src = '/__never-loads.png'; document.body.append(img); }));
      const page = await context.newPage();
      await page.goto(server.url + '/', { waitUntil:'domcontentloaded' });
      await page.waitForFunction(() => document.querySelector('#hero').dataset.loaded === 'true', null, { timeout:30000 });
      assert.notEqual(await page.evaluate(() => document.readyState), 'complete', 'load event is really delayed in this scenario');
      const end = await page.evaluate(() => Number(document.querySelector('#hero').dataset.rangeEnd));
      await page.evaluate(y => scrollTo(0, y), end + 20);
      await page.waitForFunction(() => Number(document.querySelector('#hero').dataset.frame) >= 78, null, { timeout:8000 });
      console.log('HERO_VIDEO_OK chromium delayed-load');
    } finally { await browser.close(); }
  }
  console.log('HERO_VIDEO_QA_PASS');
} finally { await server.close(); }

// Временная диагностика падений WebKit на CI: память, /dev/shm и оставшиеся процессы.
function diagnostics() {
  try { console.log(execSync("free -m; df -h /dev/shm /tmp; ls /dev/shm | wc -l; du -sh /dev/shm 2>/dev/null; du -sh ~/.cache/* 2>/dev/null | sort -h | tail -5; ps -eo pid,rss,etime,args --sort=-rss | grep -iE 'webkit|minibrowser|pw_run' | grep -v grep | head", { encoding:'utf8', shell:'/bin/bash' })); }
  catch (error) { console.log('HERO_VIDEO_DIAG_FAILED', error.message); }
}

async function runCase(browser, engineName, name, options) {
      const { isMobile, ...rest } = options;
      // WebKit без GPU рисует всю длинную страницу программно: при deviceScaleFactor 3 (iPhone 13)
      // ему не хватает памяти и вкладка падает. Тот же телефонный viewport, касания и мобильные
      // кадры, но плотность 1 — только для WebKit (Chromium проверяет телефон как есть).
      const context = await browser.newContext(engineName === 'chromium' || !isMobile ? options : { ...rest, deviceScaleFactor:1 });
      const page = await context.newPage();
      const errors = []; page.on('pageerror', error => errors.push(error.message));
      const started = Date.now(), step = label => engineName === 'webkit' && console.log('HERO_VIDEO_STEP', name, label, Date.now() - started + 'ms');
      if (engineName === 'webkit') { page.on('console', message => console.log('HERO_VIDEO_CONSOLE', name, message.type(), message.text().slice(0, 300))); page.on('crash', () => step('page crash event')); }
      // Кадры начинают грузиться после load (или через 1,5 с) и могут пересечься с networkidle;
      // WebKit на CI грузит их медленно — ждём load, а готовность кадров проверяем ниже по data-loaded.
      await page.goto(server.url + '/', { waitUntil:engineName === 'webkit' ? 'load' : 'networkidle', timeout:60000 });
      step('goto done');
      await page.waitForFunction(() => document.querySelector('#hero').dataset.loaded === 'true', null, { timeout:90000 });
      step('frames loaded');
      const settle = previous => page.waitForFunction(prev => { const h = document.querySelector('#hero'); return h.dataset.settled === 'true' && h.dataset.frame !== String(prev); }, previous, { timeout:8000 }).catch(() => {});
      const state = () => page.evaluate(() => ({ frame:Number(document.querySelector('#hero').dataset.frame || -1), progress:Number(document.querySelector('#hero').dataset.progress || 0) }));
      const start = await state();
      assert.equal(start.frame, 0, name + ': first frame at top');
      const [rangeStart, rangeEnd] = await page.evaluate(() => [Number(document.querySelector('#hero').dataset.rangeStart), Number(document.querySelector('#hero').dataset.rangeEnd)]);
      const distance = rangeEnd - rangeStart;
      assert(distance > 150 && distance < 1.3 * (options.viewport?.height || 900), name + ': short scroll distance ' + distance);
      const middleTop = rangeStart + distance / 2;
      await page.evaluate(y => scrollTo(0, y), middleTop); step('scrolled to middle'); await settle(start.frame); step('middle settled');
      const middle = await state();
      assert(middle.frame > 26 && middle.frame < 54, name + ': middle frame ' + middle.frame);
      await page.evaluate(y => scrollTo(0, y), rangeEnd + 20); await settle(middle.frame);
      const end = await state();
      assert(end.frame >= 78, name + ': last frame ' + end.frame);
      await page.evaluate(() => scrollTo(0, 0)); await settle(end.frame);
      assert.equal((await state()).frame, 0, name + ': reversible');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth > innerWidth), false, name + ': no horizontal overflow');
      assert.deepEqual(errors, [], name + ': no page errors');
      console.log('HERO_VIDEO_OK', engineName, name, JSON.stringify({ distance, middle:middle.frame, end:end.frame }));
      await context.close();
}
