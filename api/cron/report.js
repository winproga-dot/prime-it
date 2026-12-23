// GET /api/cron/report/ — утренний отчёт, запускает Vercel Cron в 09:00–09:59 по Алматы.
// Чужой запрос ничего не раскрывает: отчёт уходит только владельцу и не чаще раза в день.
import { json } from '../../server/auth.js';
import { botConfig, sendDailyReport } from '../../server/bot.js';
import { almatyDay, forget, hasStorage, once } from '../../server/leads.js';

export async function GET(request) {
  const secret = process.env.CRON_SECRET;
  if (secret && request.headers.get('authorization') !== 'Bearer ' + secret) return json({ error: 'Запрос отклонён' }, 401);
  if (!botConfig().token || !botConfig().owner || !hasStorage()) return json({ ok: false });
  if (new Date(Date.now() + 5 * 3600 * 1000).getUTCHours() < 9) return json({ ok: false });
  const key = 'report:' + almatyDay();
  if (!await once(key, 2 * 86400)) return json({ ok: true });
  try { await sendDailyReport(); }
  catch (error) { console.error('REPORT_FAILED', error.message); await forget(key).catch(() => {}); return json({ ok: false }, 502); }
  return json({ ok: true });
}
