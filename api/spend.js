// POST /api/spend/ — расход и клики по дням от скрипта Google Ads. Доступ только по ключу.
import { timingSafeEqual } from 'node:crypto';
import { json } from '../server/auth.js';
import { botConfig, spendKey } from '../server/bot.js';
import { hasStorage, saveSpend } from '../server/leads.js';

const amount = (value, max) => Number.isFinite(value) && value >= 0 && value <= max;
const validDay = day => day && /^\d{4}-\d{2}-\d{2}$/.test(day.date) && !Number.isNaN(Date.parse(day.date))
  && amount(day.cost, 1e6) && amount(day.clicks, 1e6) && amount(day.calls, 1e6);

export async function POST(request) {
  if (!botConfig().token || !hasStorage()) return json({ error: 'Бот не настроен' }, 503);
  const given = Buffer.from(request.headers.get('x-spend-key') || ''); const expected = Buffer.from(spendKey('google'));
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return json({ error: 'Запрос отклонён' }, 403);
  const raw = await request.text();
  if (raw.length > 5000) return json({ error: 'Слишком большой запрос' }, 413);
  let body;
  try { body = JSON.parse(raw); } catch { return json({ error: 'Неверный формат данных' }, 400); }
  if (!/^[A-Z]{3}$/.test(body?.currency) || !Array.isArray(body.days) || !body.days.length || body.days.length > 10 || !body.days.every(validDay)) return json({ error: 'Проверьте данные' }, 422);
  try { await saveSpend('google', body.currency, body.days); }
  catch (error) { console.error('SPEND_SAVE_FAILED', error.message); return json({ error: 'База не ответила' }, 502); }
  return json({ ok: true });
}
