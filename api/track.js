// First party funnel counters (no personal data) plus optional Meta Conversions API forwarding.
const { body, clean, ipOf, limited, count, capi, metaOn, userData, send } = require('./_lib/util');

const ALLOWED = /^(visit|form_start|step_[1-7]|style_(premium|balanced|value)|intent_(days|two_weeks|month|browsing))$/;
const TO_META = { visit: 'PageView', form_start: 'QuoteStart', step_5: 'ViewContent' };

module.exports = async (req, res) => {
  if (req.method !== 'POST') return send(res, 405, { ok: false });
  if (await limited('track', ipOf(req), 200, 600)) return send(res, 429, { ok: false });
  const b = body(req);
  const sid = clean(b.sid, 60).replace(/[^\w-]/g, '');
  const events = (Array.isArray(b.events) ? b.events : []).slice(0, 10)
    .map(e => ({ name: clean(e && e.name, 40), id: clean(e && e.id, 80) })).filter(e => ALLOWED.test(e.name));
  await count(events.map(e => e.name), sid || null);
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
