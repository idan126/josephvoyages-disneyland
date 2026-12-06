// First party funnel counters (no personal data) plus optional Meta Conversions API forwarding.
const { body, clean, ipOf, limited, count, capi, metaOn, userData, send, visitsOn, discordVisits } = require('./_lib/util');
const store = require('./_lib/store');
const report = require('./_lib/report');

const ALLOWED = /^(visit|form_start|step_[1-7]|style_(premium|balanced|value)|flights_(yes|no))$/;
const TO_META = { visit: 'PageView', form_start: 'QuoteStart', step_5: 'ViewContent' };
const SRC = { instagram: 'אינסטגרם', facebook: 'פייסבוק', google: 'גוגל', whatsapp: 'וואטסאפ', tiktok: 'טיקטוק', direct: 'כניסה ישירה', other: 'אתר אחר' };
const DEV = { mobile: '📱 נייד', desktop: '💻 מחשב' };

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { ok: false });
  if (await limited('track', ipOf(req), 200, 600)) return send(res, 429, { ok: false });
  const b = body(req);
  const sid = clean(b.sid, 60).replace(/[^\w-]/g, '');
  const events = (Array.isArray(b.events) ? b.events : []).slice(0, 10)
    .map(e => ({ name: clean(e && e.name, 40), id: clean(e && e.id, 80) })).filter(e => ALLOWED.test(e.name));
  const src = SRC[b.src] ? b.src : null, dev = DEV[b.dev] ? b.dev : null;
  const names = events.map(e => e.name);
  const counted = await count(names, sid || null, { src, dev });
  const newVisit = names.includes('visit') && (!store.enabled() || counted.includes('visit'));
  if (newVisit && visitsOn()) {
    const time = new Date().toLocaleTimeString('he-IL', { timeZone: 'Asia/Jerusalem', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
    await discordVisits({ username: 'Joseph Voyages | ביקורים', allowed_mentions: { parse: [] }, content: `👀 ביקור חדש · ${SRC[src] || 'מקור לא ידוע'} · ${DEV[dev] || ''} · ${time}` });
  }
  await report.maybe().catch(e => console.error('report', e.message));
  if (b.consent === true && metaOn()) {
    const url = clean(b.url, 500), now = Math.floor(Date.now() / 1000);
    const data = events.filter(e => TO_META[e.name] && e.id).map(e => ({
      event_name: TO_META[e.name], event_time: now, event_id: e.id, action_source: 'website', event_source_url: url,
      user_data: userData(req, { sid, fbp: b.fbp, fbc: b.fbc }),
    }));
    await capi(data);
  }
  return send(res, 200, { ok: true });
};
