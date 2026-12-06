const crypto = require('crypto');
const store = require('./store');

const clean = (v, max = 200) => String(v == null ? '' : v).replace(/[\u0000-\u001f\u007f]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
const sha256 = s => crypto.createHash('sha256').update(String(s)).digest('hex');

function body(req) {
  const b = req.body;
  if (!b) return {};
  if (typeof b === 'string') { try { return JSON.parse(b); } catch (e) { return {}; } }
  return b;
}
const ipOf = req => String(req.headers['x-forwarded-for'] || '').split(',')[0].trim() || String(req.socket && req.socket.remoteAddress || 'unknown');
const today = () => new Date().toISOString().slice(0, 10);

// fixed-window rate limit; uses storage when there is one, memory otherwise
const mem = new Map();
async function limited(name, ip, max, windowSec) {
  const key = `jv:rl:${name}:${ip}:${Math.floor(Date.now() / 1000 / windowSec)}`;
  if (store.enabled()) {
    try { const [n] = await store.pipe([['INCR', key], ['EXPIRE', key, String(windowSec)]]); return n > max; } catch (e) { /* fall through */ }
  }
  const n = (mem.get(key) || 0) + 1; mem.set(key, n);
  if (mem.size > 5000) mem.clear();
  return n > max;
}

// funnel counters: one hash per day and one per hour (UTC hour number), field = event name.
// Visits also record the channel and device type, without anything that identifies the visitor.
const hourNo = (t = Date.now()) => Math.floor(t / 3600000);
async function count(events, sid, meta) {
  if (!store.enabled() || !events.length) return [];
  const day = today(), key = `jv:st:${day}`, H = hourNo(), hk = `jv:hr:${H}`, KEEP = String(10 * 86400);
  try {
    let list = events;
    if (sid) {
      const res = await store.pipe(events.map(e => ['SET', `jv:sd:${sid}:${e}`, '1', 'NX', 'EX', '172800']));
      list = events.filter((e, i) => res[i] === 'OK');
    }
    if (list.length) {
      const cmds = [...list.map(e => ['HINCRBY', key, e, '1']), ['EXPIRE', key, String(400 * 86400)], ...list.map(e => ['HINCRBY', hk, e, '1']), ['EXPIRE', hk, KEEP]];
      if (meta && list.includes('visit')) {
        const sk = `jv:hs:${H}`;
        if (meta.src) cmds.push(['HINCRBY', sk, 'src:' + meta.src, '1']);
        if (meta.dev) cmds.push(['HINCRBY', sk, 'dev:' + meta.dev, '1']);
        cmds.push(['EXPIRE', sk, KEEP]);
      }
      await store.pipe(cmds);
    }
    return list;
  } catch (e) { console.error('stats', e.message); return []; }
}

// ---- Meta Conversions API ----
const META = { pixel: (process.env.META_PIXEL_ID || '').replace(/\D/g, ''), token: process.env.META_CAPI_TOKEN || '', version: process.env.META_API_VERSION || 'v25.0', test: process.env.META_TEST_EVENT_CODE || '' };
const metaOn = () => Boolean(META.pixel && META.token);
const normPhone = p => { let d = String(p || '').replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (d.startsWith('0')) d = '972' + d.slice(1); return d; };

async function capi(events) {
  if (!metaOn() || !events.length) return false;
  const payload = { data: events };
  if (META.test) payload.test_event_code = META.test;
  try {
    const r = await fetch(`https://graph.facebook.com/${META.version}/${META.pixel}/events?access_token=${encodeURIComponent(META.token)}`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error('CAPI', r.status, (await r.text()).slice(0, 300));
    return r.ok;
  } catch (e) { console.error('CAPI', e.message); return false; }
}

// user data for Meta: only hashed identifiers, and only when the visitor agreed to measurement
function userData(req, src, pii) {
  const u = { client_ip_address: ipOf(req), client_user_agent: clean(req.headers['user-agent'], 400) };
  if (src.fbp) u.fbp = clean(src.fbp, 120);
  if (src.fbc) u.fbc = clean(src.fbc, 300);
  if (src.sid) u.external_id = [sha256(clean(src.sid, 80))];
  if (pii) {
    if (pii.email) u.em = [sha256(pii.email.trim().toLowerCase())];
    if (pii.phone) u.ph = [sha256(normPhone(pii.phone))];
  }
  return u;
}

// ---- WhatsApp to the agency through CallMeBot (optional) ----
const WA = { key: process.env.CALLMEBOT_APIKEY || '', dest: (process.env.LEAD_WHATSAPP_PHONE || '+972509292544').replace(/[^\d+]/g, '') };
async function whatsapp(text) {
  if (!WA.key) return false;
  try {
    const r = await fetch(`https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(WA.dest)}&apikey=${encodeURIComponent(WA.key)}&text=${encodeURIComponent(text)}`, { signal: AbortSignal.timeout(9000) });
    const t = await r.text();
    const ok = r.ok && /queued|sent/i.test(t);
    if (!ok) console.error('CallMeBot', r.status, t.slice(0, 200));
    return ok;
  } catch (e) { console.error('CallMeBot', e.message); return false; }
}

// ---- Discord channel webhooks (optional) ----
// DISCORD_WEBHOOK_URL: leads.  DISCORD_VISITS_WEBHOOK_URL: a ping per visit and the hourly report
// (without it, the hourly report goes to the leads channel and there is no ping per visit).
const DISCORD = (process.env.DISCORD_WEBHOOK_URL || '').trim();
const DISCORD_VISITS = (process.env.DISCORD_VISITS_WEBHOOK_URL || '').trim();
const okHook = u => /^https:\/\/(?:\w+\.)?discord(?:app)?\.com\/api\/webhooks\/\d+\/[\w-]+/.test(u);
const discordOn = () => okHook(DISCORD);
const visitsOn = () => okHook(DISCORD_VISITS);
const statsOn = () => visitsOn() || discordOn();
const discord = payload => (discordOn() ? post(DISCORD, payload) : Promise.resolve(false));
const discordVisits = payload => (visitsOn() ? post(DISCORD_VISITS, payload) : Promise.resolve(false));
const discordStats = payload => (visitsOn() ? post(DISCORD_VISITS, payload) : discord(payload));
async function post(url, payload) {
  try {
    const r = await fetch(url + (url.includes('?') ? '&' : '?') + 'wait=true', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload), signal: AbortSignal.timeout(8000),
    });
    if (!r.ok) console.error('Discord', r.status, (await r.text()).slice(0, 200));
    return r.ok;
  } catch (e) { console.error('Discord', e.message); return false; }
}

// Lead quality from the questionnaire:
//   hot:  exact dates, and after a luxury or balanced stay
//   warm: flexible dates with luxury or balance, or exact dates with the best value
//   cold: flexible dates and after the best value
function scoreOf(style, dateMode) {
  const set = dateMode === 'exact';
  if (style === 'value') return set ? 'warm' : 'cold';
  return set ? 'hot' : 'warm';
}

function send(res, code, obj) { res.setHeader('Cache-Control', 'no-store'); return res.status(code).json(obj); }

module.exports = { hourNo, discordVisits, discordStats, visitsOn, statsOn, discord, discordOn, clean, sha256, body, ipOf, today, limited, count, capi, metaOn, META, userData, whatsapp, WA, scoreOf, normPhone, send };
