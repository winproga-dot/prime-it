// Telegram-бот владельца: уведомления о нажатиях на сайте, отметка обращений и отчёты.
// Ключ бота — только в переменной окружения TELEGRAM_BOT_TOKEN. Отвечает одному человеку: TELEGRAM_OWNER_ID.
import { createHmac } from 'node:crypto';
import { brand } from '../src/data/brand.js';
import { services } from '../src/data/services.js';
import { googleAdsScript } from './adsScript.js';
import { addLead, almatyDay, forget, getLead, hasStorage, lastLeads, once, shiftDay, stats, updateLead } from './leads.js';

export const CHANNELS = { w: 'WhatsApp', p: 'Звонок', t: 'Telegram', m: 'Вручную' };
export const SOURCES = {
  google: 'Google', yandex: 'Яндекс', '2gis': '2ГИС', instagram: 'Instagram', gbp: 'Google Карты',
  yandexmaps: 'Яндекс Карты', friends: 'Знакомые', repeat: 'Повторный клиент', olx: 'OLX', other: 'Другое',
};
const MORE_SOURCES = { facebook: 'Facebook', meta: 'Instagram/Facebook', tiktok: 'TikTok', whatsapp: 'WhatsApp',
  telegram: 'Telegram', flyer: 'Листовка', card: 'Визитка', qr: 'QR-код' };
const UNKNOWN = 'не определён';
export const sourceName = source => SOURCES[source] || MORE_SOURCES[source] || source || UNKNOWN;
export const serviceName = id => services.find(service => service.id === id)?.title || 'Главная страница';
// На странице услуги сайт передаёт её адрес, в карточках — код услуги.
export const serviceId = value => services.find(service => service.id === value
  || (service.path && service.path.replaceAll('/', '') === value))?.id || '';

export function botConfig() {
  const token = process.env.TELEGRAM_BOT_TOKEN || '';
  const owner = Number(process.env.TELEGRAM_OWNER_ID || 0);
  return { token, owner: Number.isSafeInteger(owner) ? owner : 0 };
}
// Подпись вебхука выводится из ключа бота: ещё один секрет заводить не нужно.
export const webhookSecret = () => createHmac('sha256', botConfig().token).update('prime-it-webhook').digest('hex');

// Ключ, с которым рекламная площадка присылает расход.
export const spendKey = platform => createHmac('sha256', botConfig().token).update('prime-it-spend:' + platform).digest('hex');

export async function telegram(method, params = {}) {
  const response = await fetch('https://api.telegram.org/bot' + botConfig().token + '/' + method, {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(params) });
  const data = await response.json().catch(() => ({}));
  if (!data.ok) throw new Error('Telegram ' + method + ': ' + (data.description || response.status));
  return data.result;
}
const say = (text, extra = {}) => telegram('sendMessage', { chat_id: botConfig().owner, text, ...extra });
const button = (text, data) => ({ text, callback_data: data });
const keyboard = rows => ({ reply_markup: { inline_keyboard: rows } });
const pairs = items => items.reduce((rows, item, i) => { if (i % 2) rows.at(-1).push(item); else rows.push([item]); return rows; }, []);
const money = value => String(Math.round(value)).replace(/\B(?=(\d{3})+$)/g, ' ') + ' ₸';
const price = (value, currency) => currency === 'KZT' ? money(value) : value.toFixed(2).replace('.', ',') + ' ' + (currency === 'USD' ? '$' : currency);
const PLATFORMS = { google: 'Google Ads', yandex: 'Яндекс Директ' };
const clock = time => new Date(time + 5 * 3600 * 1000).toISOString().slice(11, 16);
const dayMonth = day => day.slice(8, 10) + '.' + day.slice(5, 7);

const ADD = '➕ Обращение'; const LIST = '📋 Обращения';
const TODAY = '📊 Сегодня'; const WEEK = '📊 7 дней'; const MONTH = '📊 30 дней';
const MENU = { reply_markup: { resize_keyboard: true, is_persistent: true, keyboard: [[ADD, LIST], [TODAY, WEEK, MONTH]].map(row => row.map(text => ({ text }))) } };
const NO_STORAGE = 'База ещё не подключена, поэтому я пока только присылаю уведомления.';

export function notifyClick({ channel, source, service }) {
  const title = channel === 'p' ? '📞 Нажали «Позвонить»' : '💬 Нажали ' + CHANNELS[channel];
  const text = [title, 'Источник: ' + sourceName(source), 'Страница: ' + serviceName(service), 'Время: ' + clock(Date.now())].join('\n');
  return say(text, hasStorage() ? keyboard([[button('✅ Клиент обратился', ['c', channel, source, service].join(':')), button('🚫 Не дошло', 'x')]]) : {});
}

function leadView(lead) {
  const status = { new: 'в работе', done: 'заказ на ' + money(lead.amount), refused: 'отказ' }[lead.status];
  const text = ['Обращение №' + lead.id + ' · ' + dayMonth(almatyDay(lead.created)) + ' ' + clock(lead.created),
    'Источник: ' + sourceName(lead.source), 'Услуга: ' + (lead.service ? serviceName(lead.service) : 'не указана'), 'Статус: ' + status].join('\n');
  const rows = [[button(lead.status === 'done' ? '💰 Изменить сумму' : '💰 Записать сумму', 'a:' + lead.id)]];
  if (lead.status !== 'refused') rows[0].push(button('❌ Отказ', 'r:' + lead.id));
  rows.push([button('Изменить источник', 'q:' + lead.id)]);
  return { text, ...keyboard(rows) };
}
const sourceRows = make => pairs(Object.entries(SOURCES).map(([id, name]) => button(name, make(id))));

export async function report(from, to, title) {
  const { clicks, leads, spend } = await stats(from, to);
  const sum = (items, key, value = () => 1) => {
    const out = new Map();
    for (const item of items) out.set(item[key], (out.get(item[key]) || 0) + value(item));
    return [...out].sort((a, b) => b[1] - a[1]);
  };
  const total = clicks.reduce((n, click) => n + click.count, 0);
  const done = leads.filter(lead => lead.status === 'done');
  const income = done.reduce((n, lead) => n + lead.amount, 0);
  const lines = ['📊 ' + title, ''];
  for (const [platform, ad] of Object.entries(spend)) {
    const came = leads.filter(lead => lead.source === platform).length;
    lines.push('💸 ' + PLATFORMS[platform] + ': ' + price(ad.cost, ad.currency), '  Кликов: ' + ad.clicks + (ad.clicks ? ', по ' + price(ad.cost / ad.clicks, ad.currency) : ''));
    if (ad.calls) lines.push('  Из них на кнопку звонка: ' + ad.calls);
    if (came && ad.cost) lines.push('  Одно обращение обошлось в ' + price(ad.cost / came, ad.currency));
    lines.push('');
  }
  lines.push('Нажатий на сайте: ' + total);
  for (const [channel, count] of sum(clicks, 'channel', click => click.count)) lines.push('  ' + CHANNELS[channel] + ': ' + count);
  if (total) {
    lines.push('', 'Откуда нажимали:');
    for (const [source, count] of sum(clicks, 'source', click => click.count)) lines.push('  ' + sourceName(source) + ': ' + count);
    lines.push('', 'С каких страниц:');
    for (const [service, count] of sum(clicks, 'service', click => click.count).slice(0, 5)) lines.push('  ' + serviceName(service) + ': ' + count);
  }
  lines.push('', 'Обращений отмечено: ' + leads.length, 'Заказов: ' + done.length + (done.length ? ' на ' + money(income) : ''));
  if (leads.length) {
    lines.push('', 'Обращения по источникам:');
    for (const [source, count] of sum(leads, 'source')) {
      const orders = done.filter(lead => lead.source === source);
      lines.push('  ' + sourceName(source) + ': ' + count + (orders.length ? ', заказов ' + orders.length + ' на ' + money(orders.reduce((n, lead) => n + lead.amount, 0)) : ''));
    }
  }
  return lines.join('\n');
}
export async function sendDailyReport() {
  const yesterday = shiftDay(almatyDay(), -1);
  await say(await report(yesterday, yesterday, 'Отчёт за вчера, ' + dayMonth(yesterday)), MENU);
  if (new Date(yesterday + 'T00:00:00Z').getUTCDay() === 0) { // вчера было воскресенье
    const from = shiftDay(yesterday, -6);
    await say(await report(from, yesterday, 'Итоги недели, ' + dayMonth(from) + '–' + dayMonth(yesterday)));
  }
}

export function parseAmount(text) {
  const clean = String(text || '').toLowerCase().replace(/[\s\u00a0.,]|₸|тенге|тнг|тг/g, '');
  return /^\d{1,8}$/.test(clean) ? Number(clean) : null;
}

async function onMessage(message) {
  const text = (message.text || '').trim();
  if (text.startsWith('/start')) return say('Готово, бот PRIME IT подключён.\n\nСюда придут нажатия с сайта и утренний отчёт. '
    + 'Когда клиент написал или позвонил, нажмите «✅ Клиент обратился». Если он нашёл вас без сайта, нажмите «➕ Обращение».'
    + (hasStorage() ? '' : '\n\n' + NO_STORAGE), MENU);
  if (!hasStorage()) return say(NO_STORAGE);
  if (text === '/google') return sendGoogleScript();
  const asked = message.reply_to_message?.from?.is_bot && /^💰 Сумма заказа №(\d+)/.exec(message.reply_to_message.text || '');
  if (asked) {
    const amount = parseAmount(text);
    if (amount === null) return askAmount(asked[1], 'Не понял сумму. Пришлите только число, например 15000.');
    const lead = await updateLead(asked[1], { status: 'done', amount });
    return lead ? say('✅ Записал.\n\n' + leadView(lead).text, { reply_markup: leadView(lead).reply_markup }) : say('Такого обращения нет.');
  }
  const today = almatyDay();
  if (text === ADD) return say('Откуда пришёл клиент?', keyboard(sourceRows(id => 's:' + id)));
  if (text === LIST) {
    const leads = await lastLeads();
    if (!leads.length) return say('Обращений пока нет.', MENU);
    return say('Последние обращения. Нажмите, чтобы записать сумму или отказ:', keyboard(leads.map(lead => [button(
      '№' + lead.id + ' · ' + sourceName(lead.source) + ' · ' + { new: 'в работе', done: money(lead.amount), refused: 'отказ' }[lead.status], 'o:' + lead.id)])));
  }
  if (text === TODAY) return say(await report(today, today, 'Сегодня, ' + dayMonth(today)), MENU);
  if (text === WEEK) return say(await report(shiftDay(today, -6), today, 'За 7 дней'), MENU);
  if (text === MONTH) return say(await report(shiftDay(today, -29), today, 'За 30 дней'), MENU);
  return say('Выберите действие на кнопках внизу.', MENU);
}
const escapeHtml = text => text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
async function sendGoogleScript() {
  await say('Скрипт для Google Ads. В нём личный ключ, никому его не пересылайте.\n\n1. Google Ads → Инструменты → Массовые действия → Скрипты → «+».\n'
    + '2. Удалите всё в поле и вставьте текст из следующего сообщения.\n3. Нажмите «Авторизовать», затем «Выполнить».\n4. В списке скриптов поставьте частоту «Ежечасно».');
  return say('<pre>' + escapeHtml(googleAdsScript(brand.url + 'api/spend/', spendKey('google'))) + '</pre>', { parse_mode: 'HTML' });
}
const askAmount = (id, note = 'Ответьте на это сообщение числом, например 15000.') =>
  say('💰 Сумма заказа №' + id + '\n' + note, { reply_markup: { force_reply: true, input_field_placeholder: '15000' } });

async function onButton(query) {
  const [action, ...args] = (query.data || '').split(':');
  const place = { chat_id: query.message.chat.id, message_id: query.message.message_id };
  const edit = view => telegram('editMessageText', { ...place, ...view });
  const show = async lead => { if (lead) await edit(leadView(lead)); return lead ? 'Готово' : 'Такого обращения нет'; };
  // Двойное нажатие не должно создать два обращения.
  const create = async fields => {
    const key = 'create:' + place.message_id;
    if (!await once(key, 86400)) return 'Уже отмечено';
    let lead;
    try { lead = await addLead(fields); } catch (error) { await forget(key).catch(() => {}); throw error; }
    if (lead.source) return show(lead);
    await edit({ text: leadView(lead).text + '\n\nОткуда клиент узнал о вас? Спросите и отметьте:', ...keyboard(sourceRows(id => 'u:' + lead.id + ':' + id)) });
    return 'Обращение №' + lead.id;
  };
  if (action === 'x') { await edit({ text: query.message.text + '\n\n🚫 Клиент не написал и не позвонил' }); return 'Понял'; }
  if (!hasStorage()) return NO_STORAGE;
  if (action === 'c') return create({ channel: args[0], source: args[1], service: args[2] });
  if (action === 's') {
    const rows = pairs(services.map(service => button(service.title, 'v:' + args[0] + ':' + service.id)));
    await edit({ text: 'Источник: ' + sourceName(args[0]) + '\nКакая услуга?', ...keyboard([...rows, [button('Не знаю', 'v:' + args[0] + ':')]]) });
    return '';
  }
  if (action === 'v') return create({ channel: 'm', source: args[0], service: args[1] });
  if (action === 'u') return show(await updateLead(args[0], { source: args[1] }));
  if (action === 'r') return show(await updateLead(args[0], { status: 'refused', amount: 0 }));
  if (action === 'o') return show(await getLead(args[0]));
  if (action === 'q') { await edit({ text: 'Обращение №' + args[0] + '. Откуда клиент?', ...keyboard(sourceRows(id => 'u:' + args[0] + ':' + id)) }); return ''; }
  if (action === 'a') { await askAmount(args[0]); return ''; }
  return '';
}

export async function handleUpdate(update) {
  const { owner } = botConfig();
  const query = update.callback_query; const message = update.message;
  const from = (query || message)?.from; const chat = (query?.message || message)?.chat;
  if (!from || !chat || chat.type !== 'private') return;
  if (!owner) { // первый запуск: подсказываем номер для настройки
    if (message?.text?.startsWith('/start')) await telegram('sendMessage', { chat_id: chat.id, text: 'Ваш номер для TELEGRAM_OWNER_ID: ' + from.id });
    return;
  }
  if (from.id !== owner || chat.id !== owner) return;
  if (message) {
    try {
      if (hasStorage() && !await once('update:' + update.update_id, 86400)) return; // Telegram прислал повторно
      return await onMessage(message);
    } catch (error) { await say('Не получилось: база не ответила. Попробуйте ещё раз через минуту.').catch(() => {}); throw error; }
  }
  let answer = 'Не получилось, нажмите ещё раз';
  try { answer = await onButton(query); }
  finally { await telegram('answerCallbackQuery', { callback_query_id: query.id, text: answer }).catch(() => {}); }
}
