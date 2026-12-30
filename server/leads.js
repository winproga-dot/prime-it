// Журнал бота: счётчики нажатий по дням и обращения клиентов. Хранится в Redis (Upstash,
// подключается к проекту Vercel). Имён, телефонов и текстов переписки здесь нет.
const HOUR = 3600 * 1000;
const DAY = 24 * HOUR;
const KEEP_SECONDS = 400 * 24 * 3600;
const PREFIX = 'primebot:';

function redisConfig() {
  const url = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL || '';
  const token = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN || '';
  return url && token ? { url: url.replace(/\/$/, ''), token } : null;
}
export const hasStorage = () => Boolean(redisConfig());

async function redis(...commands) {
  const { url, token } = redisConfig();
  const response = await fetch(url + '/pipeline', {
    method: 'POST',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: JSON.stringify(commands.map(([name, key, ...args]) => [name, PREFIX + key, ...args.map(String)])),
  });
  if (!response.ok) throw new Error('Redis: HTTP ' + response.status);
  const rows = await response.json();
  const failed = rows.find(row => row.error);
  if (failed) throw new Error('Redis: ' + failed.error);
  return rows.map(row => row.result);
}
const toObject = flat => {
  if (!Array.isArray(flat)) return flat || {};
  const out = {};
  for (let i = 0; i < flat.length; i += 2) out[flat[i]] = flat[i + 1];
  return out;
};

// Алматы — UTC+5, без перевода часов.
export const almatyDay = (time = Date.now()) => new Date(time + 5 * HOUR).toISOString().slice(0, 10);
export const dayStart = day => Date.parse(day + 'T00:00:00+05:00');
export const shiftDay = (day, days) => almatyDay(dayStart(day) + days * DAY);

// true — действие выполняется впервые (защита от повторов).
export async function once(key, seconds) {
  const [result] = await redis(['SET', 'once:' + key, '1', 'EX', seconds, 'NX']);
  return result === 'OK';
}
export const forget = key => redis(['DEL', 'once:' + key]);

export async function countClick({ channel, source, service }) {
  const key = 'clicks:' + almatyDay();
  const hour = 'hour:' + Math.floor(Date.now() / HOUR);
  const [, , perHour] = await redis(
    ['HINCRBY', key, [channel, source, service].join('|'), 1],
    ['EXPIRE', key, KEEP_SECONDS],
    ['INCR', hour],
    ['EXPIRE', hour, 7200],
  );
  return Number(perHour);
}

export async function addLead({ channel, source, service }) {
  const [id] = await redis(['INCR', 'lead:last']);
  const now = Date.now();
  await redis(
    ['HSET', 'lead:' + id, 'channel', channel, 'source', source, 'service', service, 'status', 'new', 'amount', 0, 'created', now],
    ['ZADD', 'leads', now, id],
  );
  return getLead(id);
}
export async function getLead(id) {
  const [row] = await redis(['HGETALL', 'lead:' + id]);
  const lead = toObject(row);
  return lead.created ? { ...lead, id: Number(id), amount: Number(lead.amount), created: Number(lead.created) } : null;
}
export async function updateLead(id, fields) {
  if (!await getLead(id)) return null;
  await redis(['HSET', 'lead:' + id, ...Object.entries(fields).flat()]);
  return getLead(id);
}
export async function lastLeads(limit = 10) {
  const [ids] = await redis(['ZREVRANGE', 'leads', 0, limit - 1]);
  return (await Promise.all((ids || []).map(getLead))).filter(Boolean);
}

// Расход рекламы: по одной записи на площадку и день, свежие данные заменяют старые.
export const saveSpend = (platform, currency, days) => redis(...days.flatMap(({ date, cost, clicks, calls }) => [
  ['HSET', 'spend:' + date, platform, JSON.stringify({ currency, cost, clicks, calls })],
  ['EXPIRE', 'spend:' + date, KEEP_SECONDS],
]));

// Дни включительно: from и to в виде ГГГГ-ММ-ДД.
export async function stats(from, to) {
  const days = [];
  for (let day = from; day <= to; day = shiftDay(day, 1)) days.push(day);
  const rows = await redis(...days.map(day => ['HGETALL', 'clicks:' + day]), ...days.map(day => ['HGETALL', 'spend:' + day]),
    ['ZRANGEBYSCORE', 'leads', dayStart(from), dayStart(shiftDay(to, 1)) - 1]);
  const ids = rows.pop() || [];
  const spend = {};
  for (const row of rows.splice(days.length)) for (const [platform, saved] of Object.entries(toObject(row))) {
    const { currency, cost, clicks, calls } = JSON.parse(saved);
    const total = spend[platform] ||= { currency, cost: 0, clicks: 0, calls: 0 };
    total.cost += cost; total.clicks += clicks; total.calls += calls;
  }
  const clicks = [];
  for (const row of rows) for (const [key, count] of Object.entries(toObject(row))) {
    const [channel, source, service] = key.split('|');
    clicks.push({ channel, source, service, count: Number(count) });
  }
  const leads = [];
  for (let i = 0; i < ids.length; i += 50) leads.push(...await Promise.all(ids.slice(i, i + 50).map(getLead)));
  return { clicks, leads: leads.filter(Boolean), spend };
}
