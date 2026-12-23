// POST /api/telegram/ — сообщения от Telegram. GET — подключить бота к сайту и показать, что настроено.
import { json } from '../server/auth.js';
import { botConfig, handleUpdate, telegram, webhookSecret } from '../server/bot.js';
import { hasStorage } from '../server/leads.js';
import { brand } from '../src/data/brand.js';

const WEBHOOK = brand.url + 'api/telegram/'; // со слешем: без него сайт отвечает переадресацией

export async function GET() {
  const { token, owner } = botConfig();
  const state = { token: Boolean(token), owner: Boolean(owner), storage: hasStorage(), webhook: false };
  if (token) try {
    const info = await telegram('getWebhookInfo');
    if (info.url !== WEBHOOK) await telegram('setWebhook', { url: WEBHOOK, secret_token: webhookSecret(), allowed_updates: ['message', 'callback_query'] });
    state.webhook = true;
  } catch (error) { console.error('WEBHOOK_SETUP_FAILED', error.message); }
  return json(state);
}

export async function POST(request) {
  if (!botConfig().token || request.headers.get('x-telegram-bot-api-secret-token') !== webhookSecret()) return json({ error: 'Запрос отклонён' }, 403);
  // Всегда 200: иначе Telegram будет присылать то же сообщение снова и снова.
  try { await handleUpdate(await request.json()); } catch (error) { console.error('BOT_UPDATE_FAILED', error.message); }
  return json({ ok: true });
}
