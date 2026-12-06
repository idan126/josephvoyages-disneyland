// Admin API for /admin. Protected by the ADMIN_PASSWORD environment variable.
const crypto = require('crypto');
const store = require('./_lib/store');
const C = require('./_lib/catalog');
const U = require('./_lib/util');

const PASS = process.env.ADMIN_PASSWORD || '';
const DEAL_CURRENCY = process.env.DEAL_CURRENCY || 'ILS';

function authorised(req) {
  const given = String(req.headers['x-admin-key'] || '');
  if (!PASS || !given) return false;
  const a = crypto.createHash('sha256').update(given).digest(), b = crypto.createHash('sha256').update(PASS).digest();
  return crypto.timingSafeEqual(a, b);
}

async function leads(limit) {
  const ids = await store.cmd('ZREVRANGE', 'jv:leads:t', '0', String(limit - 1));
  if (!ids || !ids.length) return [];
  const raw = await store.cmd('HMGET', 'jv:leads', ...ids);
  return raw.filter(Boolean).map(x => JSON.parse(x));
}

async function stats(days) {
  const dates = [];
  for (let i = days - 1; i >= 0; i--) dates.push(new Date(Date.now() - i * 86400000).toISOString().slice(0, 10));
  const res = await store.pipe(dates.map(d => ['HGETALL', `jv:st:${d}`]));
  const total = {}, perDay = {};
  res.forEach((arr, i) => {
    const o = {}; if (Array.isArray(arr)) for (let j = 0; j < arr.length; j += 2) o[arr[j]] = Number(arr[j + 1]);
    else if (arr && typeof arr === 'object') Object.assign(o, arr);
    perDay[dates[i]] = o; for (const [k, v] of Object.entries(o)) total[k] = (total[k] || 0) + Number(v);
  });
  return { days, total, perDay };
}

module.exports = async (req, res) => {
  const op = String((req.query && req.query.op) || '');
  if (!PASS) return U.send(res, 503, { ok: false, reason: 'no_password' });
  if (!authorised(req)) {
    const blocked = await U.limited('adminfail', U.ipOf(req), 10, 900);
    return U.send(res, blocked ? 429 : 401, { ok: false, reason: blocked ? 'too_many' : 'auth' });
  }
  const st = {
    storage: store.enabled(), whatsapp: Boolean(U.WA.key), discord: U.discordOn(), pixel: U.META.pixel || null, capi: U.metaOn(),
  };
  try {
    if (op === 'status') return U.send(res, 200, { ok: true, ...st });
    if (op === 'catalog') return U.send(res, 200, { ok: true, hotels: C.HOTELS, rooms: Object.fromEntries(C.HOTELS.map(h => [h, C.roomsOf(h)])), extras: C.EXTRAS, intents: C.INTENTS, flights: C.FLIGHTS, styles: C.STYLES, scores: C.SCORES, statuses: C.STATUSES, currency: DEAL_CURRENCY });
    if (!store.enabled()) return U.send(res, 503, { ok: false, reason: 'no_storage', ...st });

    if (op === 'leads' && req.method === 'GET') return U.send(res, 200, { ok: true, leads: await leads(Math.min(1000, Number(req.query.limit) || 300)) });
    if (op === 'lead' && req.method === 'POST') {
      const b = U.body(req), id = U.clean(b.id, 40);
      const raw = await store.cmd('HGET', 'jv:leads', id);
      if (!raw) return U.send(res, 404, { ok: false });
      const L = JSON.parse(raw), was = L.status;
      if (b.status && C.STATUSES[b.status]) L.status = b.status;
      if (b.value !== undefined) L.dealValue = b.value === '' || b.value === null ? null : Math.max(0, Number(b.value) || 0);
      if (b.note !== undefined) L.agentNote = U.clean(b.note, 1000);
      L.updatedAt = new Date().toISOString();
      if (L.status === 'won' && was !== 'won') {
        L.wonAt = L.updatedAt;
        await U.count(['deal_closed'], null);
        if (L.consent && L.meta && U.metaOn()) {
          const sent = await U.capi([{
            event_name: 'Purchase', event_time: Math.floor(Date.now() / 1000), event_id: `deal_${L.id}`, action_source: 'system_generated',
            user_data: { em: L.email ? [U.sha256(L.email)] : undefined, ph: L.phone ? [U.sha256(U.normPhone(L.phone))] : undefined, fbp: L.meta.fbp || undefined, fbc: L.meta.fbc || undefined, external_id: L.meta.sid ? [U.sha256(L.meta.sid)] : undefined, client_ip_address: L.meta.ip, client_user_agent: L.meta.ua },
            custom_data: { value: L.dealValue || 0, currency: DEAL_CURRENCY, lead_score: L.score },
          }]);
          L.metaPurchaseSent = sent;
        }
      }
      await store.cmd('HSET', 'jv:leads', id, JSON.stringify(L));
      return U.send(res, 200, { ok: true, lead: L });
    }
    if (op === 'lead' && req.method === 'DELETE') {
      const id = U.clean(req.query.id, 40);
      await store.pipe([['HDEL', 'jv:leads', id], ['ZREM', 'jv:leads:t', id]]);
      return U.send(res, 200, { ok: true });
    }
    if (op === 'stats' && req.method === 'GET') return U.send(res, 200, { ok: true, ...(await stats(Math.max(1, Math.min(180, Number(req.query.days) || 30)))) });
    return U.send(res, 404, { ok: false, reason: 'unknown' });
  } catch (e) {
    console.error('admin', e.message);
    return U.send(res, 500, { ok: false, reason: 'error' });
  }
};
