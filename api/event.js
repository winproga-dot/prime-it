// POST /api/event/ — сайт сообщает о нажатии WhatsApp, «Позвонить» или Telegram.
// Принимаем только вид кнопки, площадку и услугу: без имени, телефона и текста сообщения.
import { json } from '../server/auth.js';
import { botConfig, notifyClick, serviceId } from '../server/bot.js';
import { countClick, hasStorage } from '../server/leads.js';

const CHANNEL = { whatsapp_click: 'w', phone_click: 'p', telegram_click: 't' };
const MAX_PER_VISITOR = 6; // за 10 минут
const MAX_NOTICES_PER_HOUR = 40; // дальше только считаем, чтобы бот не засыпал сообщениями
const visitors = new Map(); // ip -> время нажатий, только в памяти

function tooOften(request) {
  const ip = request.headers.get('x-real-ip') || 'local';
  const now = Date.now();
  if (visitors.size > 5000) visitors.clear();
  const recent = (visitors.get(ip) || []).filter(time => now - time < 10 * 60 * 1000);
  recent.push(now);
  visitors.set(ip, recent.slice(-MAX_PER_VISITOR - 1));
  return recent.length > MAX_PER_VISITOR;
}
const fromOurSite = request => {
  try { return new URL(request.headers.get('origin')).host === new URL(request.url).host; } catch { return false; }
};

export async function POST(request) {
  const ok = () => new Response(null, { status: 204 });
  if (!fromOurSite(request)) return json({ error: 'Запрос отклонён' }, 403);
  if (!botConfig().token || !botConfig().owner) return ok();
  const raw = await request.text();
  if (raw.length > 1000) return json({ error: 'Слишком большой запрос' }, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: 'Неверный формат данных' }, 400); }
  const channel = Object.hasOwn(CHANNEL, body?.event) ? CHANNEL[body.event] : null;
  if (!channel) return json({ error: 'Неизвестное событие' }, 400);
  if (/bot|crawl|spider|lighthouse|headless/i.test(request.headers.get('user-agent') || '') || tooOften(request)) return ok();
  const click = { channel, service: serviceId(body.service),
    source: typeof body.source === 'string' && /^[a-z0-9._-]{2,30}$/.test(body.source) ? body.source : '' };
  let perHour = 0;
  if (hasStorage()) try { perHour = await countClick(click); } catch (error) { console.error('CLICK_COUNT_FAILED', error.message); }
  if (perHour <= MAX_NOTICES_PER_HOUR) try { await notifyClick(click); } catch (error) { console.error('CLICK_NOTIFY_FAILED', error.message); }
  return ok();
}
