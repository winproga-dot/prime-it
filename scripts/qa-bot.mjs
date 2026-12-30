// Telegram-бот: нажатия с сайта, обращения, отчёты и защита. Telegram и Redis подменены, ключи вымышлены.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { servicePages, services } from '../src/data/services.js';

const OWNER = 555; const SITE = 'https://www.prime-it.kz';
let db; let sent; let nextMessage; let update;
const redisUp = { value: true };
const zrange = (key, filter) => Object.entries(db.get(key) || {}).filter(([, score]) => filter(Number(score))).sort((a, b) => a[1] - b[1]).map(([id]) => id);
const commands = {
  SET: (key, value, ...options) => { if (options.includes('NX') && db.has(key)) return null; db.set(key, value); return 'OK'; },
  DEL: key => Number(db.delete(key)),
  INCR: key => { db.set(key, Number(db.get(key) || 0) + 1); return db.get(key); },
  EXPIRE: () => 1,
  HINCRBY: (key, field, by) => { const hash = db.get(key) || {}; hash[field] = String(Number(hash[field] || 0) + Number(by)); db.set(key, hash); return Number(hash[field]); },
  HSET: (key, ...pairs) => { const hash = db.get(key) || {}; for (let i = 0; i < pairs.length; i += 2) hash[pairs[i]] = pairs[i + 1]; db.set(key, hash); return 1; },
  HGETALL: key => Object.entries(db.get(key) || {}).flat(),
  ZADD: (key, score, id) => { db.set(key, { ...db.get(key), [id]: Number(score) }); return 1; },
  ZREVRANGE: (key, from, to) => zrange(key, () => true).reverse().slice(Number(from), Number(to) + 1),
  ZRANGEBYSCORE: (key, min, max) => zrange(key, score => score >= Number(min) && score <= Number(max)),
};
globalThis.fetch = async (url, options) => {
  const body = JSON.parse(options.body);
  if (String(url).startsWith('https://redis.test/pipeline')) {
    if (!redisUp.value) return Response.json({}, { status: 500 });
    assert.equal(options.headers.Authorization, 'Bearer redis-test');
    return Response.json(body.map(([name, ...args]) => ({ result: commands[name](...args) })));
  }
  const [, method] = /^https:\/\/api\.telegram\.org\/bottest-token\/(\w+)$/.exec(url) || [];
  assert(method, 'Неожиданный адрес: ' + url);
  sent.push({ method, ...body });
  for (const row of body.reply_markup?.inline_keyboard || []) for (const item of row) assert(Buffer.byteLength(item.callback_data) <= 64, item.callback_data);
  return Response.json({ ok: true, result: method === 'getWebhookInfo' ? { url: '' } : { message_id: nextMessage++ } });
};
Object.assign(process.env, { TELEGRAM_BOT_TOKEN: 'test-token', TELEGRAM_OWNER_ID: String(OWNER), KV_REST_API_URL: 'https://redis.test', KV_REST_API_TOKEN: 'redis-test' });
delete process.env.CRON_SECRET;
const event = await import('../api/event.js');
const hook = await import('../api/telegram.js');
const cron = await import('../api/cron/report.js');
const spend = await import('../api/spend.js');
const { parseAmount, serviceId, spendKey, webhookSecret } = await import('../server/bot.js');

let ip = 0;
const click = (body, headers = {}) => event.POST(new Request(SITE + '/api/event/', { method: 'POST',
  headers: { origin: SITE, 'x-real-ip': 'visitor-' + ip++, 'user-agent': 'Mozilla/5.0', ...headers }, body: typeof body === 'string' ? body : JSON.stringify(body) }));
const post = (body, secret = webhookSecret()) => hook.POST(new Request(SITE + '/api/telegram/', { method: 'POST', headers: { 'x-telegram-bot-api-secret-token': secret }, body: JSON.stringify(body) }));
const person = id => ({ from: { id }, chat: { id, type: 'private' } });
const write = (text, extra = {}, id = OWNER) => post({ update_id: update++, message: { message_id: 1, text, ...person(id), ...extra } });
const press = (data, messageId = 100, id = OWNER) => post({ update_id: update++, callback_query: { id: 'q', data, from: { id }, message: { message_id: messageId, text: 'Уведомление', chat: { id, type: 'private' } } } });
const last = method => sent.filter(call => call.method === method).at(-1);
const data = call => call.reply_markup.inline_keyboard.flat().map(item => item.callback_data);

beforeEach(() => { db = new Map(); sent = []; nextMessage = 100; update = 1; redisUp.value = true; });

test('нажатие с рекламы → уведомление → обращение → сумма → отчёт', async () => {
  assert.equal((await click({ event: 'whatsapp_click', source: 'google', service: 'chistka-noutbuka-almaty' })).status, 204);
  const notice = last('sendMessage');
  assert.equal(notice.chat_id, OWNER);
  assert.match(notice.text, /Нажали WhatsApp\nИсточник: Google\nСтраница: Чистка и замена термопасты/);
  await press(data(notice)[0]);
  assert.match(last('editMessageText').text, /Обращение №1[\s\S]*Источник: Google[\s\S]*в работе/);
  await press(data(notice)[0]);
  assert.equal(last('answerCallbackQuery').text, 'Уже отмечено');
  await press('a:1');
  const ask = last('sendMessage'); assert(ask.reply_markup.force_reply);
  await write('много', { reply_to_message: { from: { is_bot: true }, text: ask.text } });
  assert.match(last('sendMessage').text, /№1\nНе понял сумму/);
  await write('15 000 тг', { reply_to_message: { from: { is_bot: true }, text: last('sendMessage').text } });
  assert.match(last('sendMessage').text, /заказ на 15 000 ₸/);
  await write('📊 Сегодня');
  assert.match(last('sendMessage').text, /Нажатий на сайте: 1[\s\S]*Обращений отмечено: 1\nЗаказов: 1 на 15 000 ₸[\s\S]*Google: 1, заказов 1 на 15 000 ₸/);
});
test('источник неизвестен → бот просит спросить клиента', async () => {
  await click({ event: 'phone_click' });
  const notice = last('sendMessage');
  assert.match(notice.text, /Позвонить»\nИсточник: не определён\nСтраница: Главная страница/);
  await press(data(notice)[0]);
  assert.match(last('editMessageText').text, /Откуда клиент узнал/);
  await press('u:1:2gis');
  assert.match(last('editMessageText').text, /Источник: 2ГИС/);
});
test('обращение без сайта, отказ и список', async () => {
  await write('📋 Обращения'); assert.match(last('sendMessage').text, /пока нет/);
  await write('➕ Обращение'); await press('s:friends'); await press('v:friends:winms');
  assert.match(last('editMessageText').text, /Знакомые\nУслуга: Установка Windows и Office/);
  await press('r:1'); assert.match(last('editMessageText').text, /Статус: отказ/);
  await write('📋 Обращения'); assert.deepEqual(data(last('sendMessage')), ['o:1']);
});
test('бот слушает только владельца', async () => {
  await write('📊 Сегодня', {}, 777); await press('o:1', 100, 777); assert.equal(sent.length, 0);
  assert.equal((await post({ update_id: 1 }, 'wrong')).status, 403);
});
test('Telegram повторил сообщение — отвечаем один раз', async () => {
  await write('/start'); update = 1; await write('/start'); assert.equal(sent.length, 1);
});
test('без номера владельца бот только подсказывает номер', async () => {
  process.env.TELEGRAM_OWNER_ID = '';
  try {
    await write('/start', {}, 42); assert.match(last('sendMessage').text, /42/);
    sent = []; await click({ event: 'phone_click' }); assert.equal(sent.length, 0);
  } finally { process.env.TELEGRAM_OWNER_ID = String(OWNER); }
});
test('приём нажатий защищён', async () => {
  assert.equal((await click({ event: 'phone_click' }, { origin: 'https://evil.example' })).status, 403);
  assert.equal((await click({ event: 'toString' })).status, 400);
  assert.equal((await click('null')).status, 400);
  assert.equal((await click('{')).status, 400);
  assert.equal((await click('x'.repeat(2000))).status, 413);
  await click({ event: 'phone_click' }, { 'user-agent': 'Googlebot' });
  assert.equal(sent.length, 0);
  for (let i = 0; i < 10; i++) await click({ event: 'phone_click', source: '<b>' }, { 'x-real-ip': 'same' });
  assert.equal(sent.length, 6); assert.match(sent[0].text, /не определён/);
});
test('поток нажатий не засыпает владельца сообщениями', async () => {
  for (let i = 0; i < 50; i++) await click({ event: 'phone_click' });
  assert.equal(sent.length, 40);
});
test('база недоступна — уведомление всё равно приходит', async () => {
  redisUp.value = false;
  assert.equal((await click({ event: 'phone_click' })).status, 204); assert.equal(sent.length, 1);
  await write('📊 Сегодня'); assert.match(last('sendMessage').text, /база не ответила/);
});
test('утренний отчёт: раз в день, не раньше 9:00, в понедельник ещё и неделя', async context => {
  const run = () => cron.GET(new Request(SITE + '/api/cron/report/'));
  context.mock.timers.enable({ apis: ['Date'], now: Date.parse('2026-12-28T08:30:00+05:00') });
  await run(); assert.equal(sent.length, 0);
  context.mock.timers.setTime(Date.parse('2026-12-28T09:20:00+05:00'));
  await run(); await run();
  assert.equal(sent.length, 2);
  assert.match(sent[0].text, /за вчера, 27\.12/); assert.match(sent[1].text, /21\.12–27\.12/);
  process.env.CRON_SECRET = 'x'; try { assert.equal((await run()).status, 401); } finally { delete process.env.CRON_SECRET; }
});
test('подключение вебхука: адрес со слешем и подпись', async () => {
  assert.deepEqual(await (await hook.GET()).json(), { token: true, owner: true, storage: true, webhook: true });
  assert.equal(last('setWebhook').url, SITE + '/api/telegram/'); assert.equal(last('setWebhook').secret_token, webhookSecret());
});
test('расход Google Ads: скрипт из бота выполняется и попадает в отчёт', async () => {
  await write('/google');
  const code = last('sendMessage').text.replace(/<\/?pre>/g, '').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');
  assert(last('sendMessage').text.length < 4096);
  const today = new Date(Date.now() + 5 * 3600 * 1000).toISOString().slice(0, 10);
  const queries = []; let request;
  const run = () => new Function('AdsApp', 'Utilities', 'UrlFetchApp', 'Logger', code + '\nmain();')({
    currentAccount: () => ({ getTimeZone: () => 'Asia/Almaty', getCurrencyCode: () => 'USD' }),
    search: query => { queries.push(query); const rows = query.includes('CALLS') ? [{ segments: { date: today }, metrics: { clicks: '2' } }]
      : [{ segments: { date: today }, metrics: { costMicros: '3000000', clicks: '6' } }, { segments: { date: today }, metrics: { costMicros: '1200000', clicks: '4' } }];
      return { hasNext: () => rows.length > 0, next: () => rows.shift() }; },
  }, { formatDate: date => new Date(date.getTime() + 5 * 3600 * 1000).toISOString().slice(0, 10) },
  { fetch: (url, options) => { request = new Request(url, { method: 'POST', headers: options.headers, body: options.payload }); return { getResponseCode: () => 200 }; } }, { log: () => {} });
  run(); assert.equal(request.url, SITE + '/api/spend/'); assert.equal((await spend.POST(request)).status, 200);
  run(); await spend.POST(request); // повтор не удваивает расход
  await write('➕ Обращение'); await press('v:google:clean', 200); await press('v:google:clean', 201);
  await write('📊 7 дней');
  assert.match(last('sendMessage').text, /Google Ads: 4,20 \$\n {2}Кликов: 10, по 0,42 \$\n {2}Из них на кнопку звонка: 2\n {2}Одно обращение обошлось в 2,10 \$/);
});
test('расход принимается только с ключом и в правильном виде', async () => {
  const send = (body, key = spendKey('google')) => spend.POST(new Request(SITE + '/api/spend/', { method: 'POST', headers: { 'x-spend-key': key }, body: JSON.stringify(body) }));
  const day = { date: '2026-12-23', cost: 1, clicks: 1, calls: 0 };
  assert.equal((await send({ currency: 'USD', days: [day] }, 'x')).status, 403);
  assert.equal((await send({ currency: 'USD', days: [{ ...day, cost: -1 }] })).status, 422);
  assert.equal((await send({ currency: 'USD', days: [{ ...day, date: '2026-99-99' }] })).status, 422);
  assert.equal((await send(null)).status, 422);
  await write('/google', {}, 777); assert.equal(sent.length, 0);
});
test('страницы услуг и суммы распознаются', () => {
  for (const page of servicePages) if (services.some(service => service.path === page.path)) assert(serviceId(page.slug), page.slug);
  assert.equal(parseAmount('12.500 ₸'), 12500); assert.equal(parseAmount('-5'), null); assert.equal(parseAmount(''), null);
});
