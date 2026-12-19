// Собирает файлы для загрузки рекламы и проверяет лимиты символов.
// npm run ads                       — ссылки на https://www.prime-it.kz
import { mkdir, writeFile } from 'node:fs/promises';
import { common, negatives, groups, sitelinks, callouts } from './ads-data.mjs';

const SITE = (process.env.SITE || 'https://www.prime-it.kz').replace(/\/$/, '');
const CAMPAIGN_GOOGLE = 'PRIME IT — Поиск — Алматы';
const CAMPAIGN_YANDEX = 'PRIME IT — Поиск — Алматы';
const errors = [];
const check = (where, text, max, extra) => {
  const len = [...text].length;
  if (len > max) errors.push(`${where}: ${len}/${max} «${text}»`);
  if (extra) extra(text);
};
const words22 = where => text => text.split(/\s+/).forEach(w => w.length > 22 && errors.push(`${where}: слово длиннее 22 «${w}»`));

for (const g of groups) {
  const heads = [...g.headlines, ...common.headlines];
  const descs = [...g.descriptions, ...common.descriptions];
  if (heads.length > 15 || heads.length < 3) errors.push(`${g.id}: заголовков ${heads.length}`);
  if (descs.length > 4 || descs.length < 2) errors.push(`${g.id}: описаний ${descs.length}`);
  if (new Set(heads).size !== heads.length) errors.push(`${g.id}: повтор заголовка`);
  heads.forEach(h => check(`Google ${g.id} заголовок`, h, 30));
  descs.forEach(d => check(`Google ${g.id} описание`, d, 90));
  g.paths.forEach(p => check(`Google ${g.id} путь`, p, 15));
  g.keywords.forEach(k => check(`${g.id} ключ`, k, 80, t => t.split(' ').length > 7 && errors.push(`${g.id}: в ключе больше 7 слов «${t}»`)));
  check(`Яндекс ${g.id} заголовок 1`, g.yandex.title1, 56, words22(g.id));
  check(`Яндекс ${g.id} заголовок 2`, g.yandex.title2, 30, words22(g.id));
  check(`Яндекс ${g.id} текст`, g.yandex.text, 81, words22(g.id));
  check(`Яндекс ${g.id} отображаемая ссылка`, displayLink(g), 20);
}
sitelinks.forEach(s => { check('быстрая ссылка', s.text, 25); check('описание ссылки', s.d1, 35); check('описание ссылки', s.d2, 35); });
callouts.forEach(c => check('уточнение', c, 25));
if (errors.length) { console.error('ADS_LIMITS_FAIL\n' + errors.join('\n')); process.exit(1); }

function displayLink(g) { return g.paths.join('-'); }
const csv = rows => '﻿' + rows.map(r => r.map(v => {
  const s = String(v ?? '');
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}).join(',')).join('\r\n') + '\r\n';
const yandexUtm = '?utm_source=yandex&utm_medium=cpc&utm_campaign={campaign_id}&utm_content={ad_id}&utm_term={keyword}';

// Google Ads Editor: Аккаунт → Импорт → Из файла.
const H = Array.from({ length: 15 }, (_, i) => 'Headline ' + (i + 1));
const D = Array.from({ length: 4 }, (_, i) => 'Description ' + (i + 1));
const adsRows = [['Campaign', 'Ad Group', 'Ad type', 'Final URL', 'Path 1', 'Path 2', ...H, ...D]];
const kwRows = [['Campaign', 'Ad Group', 'Keyword', 'Criterion Type']];
for (const g of groups) {
  const heads = [...g.headlines, ...common.headlines]; const descs = [...g.descriptions, ...common.descriptions];
  adsRows.push([CAMPAIGN_GOOGLE, g.name, 'Responsive search ad', SITE + g.path, g.paths[0], g.paths[1] || '',
    ...H.map((_, i) => heads[i] || ''), ...D.map((_, i) => descs[i] || '')]);
  g.keywords.forEach(k => kwRows.push([CAMPAIGN_GOOGLE, g.name, k, 'Phrase']));
}
negatives.forEach(n => kwRows.push([CAMPAIGN_GOOGLE, '', n, 'Campaign Negative Broad']));
const extRows = [['Тип', 'Текст', 'Описание 1', 'Описание 2', 'Ссылка']];
sitelinks.forEach(s => extRows.push(['Быстрая ссылка (Sitelink)', s.text, s.d1, s.d2, SITE + s.path]));
callouts.forEach(c => extRows.push(['Уточнение (Callout)', c, '', '', '']));
extRows.push(['Звонок (Call)', '+7 707 684 06 25', 'Показывать с 10:00 до 22:00', '', '']);

// Яндекс Директ: по строке на группу — удобно вносить в мастер кампаний или Коммандер.
const yRows = [['Группа', 'Ключевые фразы', 'Заголовок 1 (до 56)', 'Заголовок 2 (до 30)', 'Текст (до 81)', 'Ссылка', 'Отображаемая ссылка']];
for (const g of groups) yRows.push([g.name, g.keywords.join('\n'), g.yandex.title1, g.yandex.title2, g.yandex.text, SITE + g.path + yandexUtm, displayLink(g)]);

await mkdir('docs/ads', { recursive: true });
await writeFile('docs/ads/google-ads-ads.csv', csv(adsRows));
await writeFile('docs/ads/google-ads-keywords.csv', csv(kwRows));
await writeFile('docs/ads/google-ads-extensions.csv', csv(extRows));
await writeFile('docs/ads/yandex-direct.csv', csv(yRows));
await writeFile('docs/ads/minus-words.txt', negatives.join('\n') + '\n');
// Готовые задания для расширения Claude в Chrome: все тексты внутри, расширение не видит файлов проекта.
const SAFETY = 'Правила: не вводи платёжные данные, не оплачивай и не включай показы — оставь кампанию приостановленной или в черновике. Не меняй валюту, часовой пояс и настройки аккаунта, которые уже заданы. Если нужен пароль, код подтверждения, документы или решение, которое может стоить денег, — остановись и спроси меня. В конце пришли отчёт: что сделано, что не получилось и почему, скриншот итогового списка групп.';
const gGroup = (g, i) => {
  const heads = [...g.headlines, ...common.headlines]; const descs = [...g.descriptions, ...common.descriptions];
  return `### Группа ${i + 1}. ${g.name}\n- Конечный URL: ${SITE + g.path}\n- Отображаемый путь: ${g.paths.join(' / ')}\n- Ключевые слова (фразовое соответствие, в кавычках):\n${g.keywords.map(k => '  - "' + k + '"').join('\n')}\n- Адаптивное объявление, заголовки:\n${heads.map(h => '  - ' + h).join('\n')}\n- Описания:\n${descs.map(d => '  - ' + d).join('\n')}`;
};
const yGroup = (g, i) => `### Группа ${i + 1}. ${g.name}\n- Ключевые фразы:\n${g.keywords.map(k => '  - ' + k).join('\n')}\n- Заголовок: ${g.yandex.title1}\n- Дополнительный заголовок: ${g.yandex.title2}\n- Текст: ${g.yandex.text}\n- Ссылка: ${SITE + g.path + yandexUtm}\n- Отображаемая ссылка: ${displayLink(g)}`;
const half = Math.ceil(groups.length / 2);
const md = `# Задания для расширения Claude в Chrome: реклама PRIME IT

Файл собирается автоматически командой \`npm run ads\` из \`scripts/ads/ads-data.mjs\` (тексты и цены — как на сайте).
Каждое задание копируйте целиком (от «Задание» до следующего заголовка) в расширение, по одному, и ждите отчёт.

---

## Задание 1. Google Ads — кампания и группы 1–${half}

Открой ads.google.com, аккаунт 659-379-4991 (валюта USD — так и оставь). Создай поисковую кампанию вручную, без «умной» кампании и без мастера рекомендаций.

Настройки кампании:
- Название: ${CAMPAIGN_GOOGLE}
- Цель: «Потенциальные клиенты» (если спросит), тип: Поиск
- Сети: сними «Поисковые партнёры» и «Контекстно-медийная сеть»
- Местоположение: Алматы, Казахстан; вариант «Присутствие: люди, которые находятся или регулярно бывают в выбранных местах»
- Языки: русский, казахский, английский
- Расписание показа: каждый день 10:00–22:00
- Бюджет: 6,50 USD в день
- Стратегия: «Клики» (максимум кликов), ограничение цены клика 0,65 USD
- Суффикс конечного URL (Настройки кампании → Параметры URL): utm_source=google&utm_medium=cpc&utm_campaign={campaignid}&utm_term={keyword}

Создай группы объявлений (в каждой — одно адаптивное поисковое объявление):

${groups.slice(0, half).map(gGroup).join('\n\n')}

${SAFETY}

---

## Задание 2. Google Ads — группы ${half + 1}–${groups.length}

В той же кампании «${CAMPAIGN_GOOGLE}» (аккаунт 659-379-4991) добавь группы объявлений:

${groups.slice(half).map((g, i) => gGroup(g, i + half)).join('\n\n')}

${SAFETY}

---

## Задание 3. Google Ads — минус-слова и ресурсы

В кампании «${CAMPAIGN_GOOGLE}»:
1. Минус-слова на уровне кампании (широкое соответствие), по одному:
${negatives.map(n => '   - ' + n).join('\n')}
2. Быстрые ссылки:
${sitelinks.map(s => `   - «${s.text}» — ${s.d1}; ${s.d2} — ${SITE + s.path}`).join('\n')}
3. Уточнения: ${callouts.join('; ')}
4. Номер телефона: +7 707 684 06 25 (Казахстан), показывать 10:00–22:00
5. Название компании: PRIME IT; логотип не загружай (сделаю сам)

${SAFETY}

---

## Задание 4. Google Ads — конверсии из Google Analytics 4

1. В Google Ads: Инструменты → Связанные аккаунты → Google Analytics (GA4) — свяжи ресурс с идентификатором потока G-7ZGG0HVW0L (сайт www.prime-it.kz). Если ресурса не видно — остановись и скажи, под каким аккаунтом Google ты вошёл.
2. В GA4 (analytics.google.com) → Администратор → События: отметь как ключевые события whatsapp_click, phone_click, telegram_click.
3. В Google Ads: Цели → Конверсии → Создать → Импорт → Google Analytics 4 (веб) → выбери whatsapp_click и phone_click. Категория — «Связаться» / «Контакт».
4. Пришли скриншот списка конверсий.

${SAFETY}

---

## Задание 5. Яндекс Директ — кампания и группы 1–${half}

Открой direct.yandex.ru под новым логином (тем, где действует стартовый промокод). Создай кампанию «Единая перфоманс-кампания» (или «Текстово-графическая», если есть выбор).

Настройки:
- Название: ${CAMPAIGN_YANDEX}
- Счётчик Метрики: 115150984; цели whatsapp_click и phone_click (если доступа к счётчику нет — остановись и скажи)
- Площадки: только поиск (сети отключи)
- Регион показа: Алматы
- Расписание: каждый день 10:00–22:00
- Стратегия: «Максимум кликов», недельный бюджет 14 000 ₸
- Минус-фразы кампании:
${negatives.map(n => '  - ' + n).join('\n')}

Группы объявлений:

${groups.slice(0, half).map(yGroup).join('\n\n')}

${SAFETY}

---

## Задание 6. Яндекс Директ — группы ${half + 1}–${groups.length} и быстрые ссылки

В той же кампании «${CAMPAIGN_YANDEX}» добавь группы:

${groups.slice(half).map((g, i) => yGroup(g, i + half)).join('\n\n')}

Быстрые ссылки (для всех объявлений):
${sitelinks.map(s => `- «${s.text}» — ${s.d1} — ${SITE + s.path + yandexUtm}`).join('\n')}
Уточнения: ${callouts.join('; ')}
Визитка: PRIME IT, +7 707 684 06 25, Алматы, ул. Сатпаева, 105А, ежедневно 10:00–22:00.

${SAFETY}
`;
await writeFile('docs/ads/zadaniya-dlya-rasshireniya.md', md);
console.log('ADS_OK', JSON.stringify({ site: SITE, groups: groups.length, keywords: groups.reduce((n, g) => n + g.keywords.length, 0), negatives: negatives.length }));
