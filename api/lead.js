// Receives a finished quote request: checks it, scores it from the questionnaire, stores it for the admin panel,
// sends it to the agency's WhatsApp (when CallMeBot is set up) and reports it to Meta (when the visitor agreed).
const crypto = require('crypto');
const store = require('./_lib/store');
const { roomLabel, FLIGHTS, STYLES, SCORES, UNDECIDED } = require('./_lib/catalog');
const U = require('./_lib/util');

const ageTxt = a => (a === 0 ? 'פחות משנה' : a === 1 ? 'שנה' : `${a} שנים`);
const heDate = t => new Date(t).toLocaleDateString('he-IL', { timeZone: 'UTC', weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' });
const heMonth = m => { const [y, mo] = m.split('-').map(Number); return new Date(Date.UTC(y, mo - 1, 1)).toLocaleDateString('he-IL', { timeZone: 'UTC', month: 'long', year: 'numeric' }); };
const DAY = 86400000;
const agesList = L => L.childAges.map((a, i) => `ילד/ה ${i + 1}: ${ageTxt(a)}`).join('\n');
const party = L => `${L.adults} מבוגרים` + (L.childAges.length ? ` + ${L.childAges.length} ילדים (גילאים ${L.childAges.map(a => (a === 0 ? 'פחות משנה' : a)).join(', ')})` : '');

function datesText(L) {
  if (L.dateMode === 'month') return `גמיש, ב${heMonth(L.month)}`;
  if (L.dateMode === 'range') return `גמיש, בין ${heDate(Date.parse(L.from))} ל${heDate(Date.parse(L.to))}`;
  const a = Date.parse(L.arrival); return `${heDate(a)} עד ${heDate(a + L.nights * DAY)}`;
}
function message(L) {
  const icon = { hot: '🔥', warm: '🌤️', cold: '❄️' }[L.score];
  const rows = [
    ['דירוג', `${icon} ${SCORES[L.score]}`], ['מספר פנייה', L.ref], ['סגנון החופשה', STYLES[L.style]], ['הצעה לטיסות', FLIGHTS[L.flights]], null,
    ['שם', L.name], ['טלפון', L.phone], ['אימייל', L.email], ['חזרה מועדפת', L.contactPref], null,
    ['תאריכים', datesText(L)], ['לילות', String(L.nights)], ['מבוגרים', String(L.adults)], ['ילדים', String(L.childAges.length)], ['גילאי הילדים בזמן החופשה', L.childAges.map(ageTxt).join(', ')],
    ['מלון', L.hotel], ['חדר', L.roomLabel], ['חוויות', L.extras.join(', ')], ['בקשה מיוחדת', L.notes],
  ];
  const out = ['*ליד חדש מהאתר | Disneyland Paris*', ''];
  for (const r of rows) { if (!r) out.push(''); else if (r[1]) out.push(`*${r[0]}:* ${r[1]}`); }
  out.push('', 'לפתיחת צ׳אט עם הלקוח:', `https://wa.me/${U.normPhone(L.phone)}`);
  return out.join('\n');
}

function discordPayload(L) {
  const icon = { hot: '🔥', warm: '🌤️', cold: '❄️' }[L.score];
  const f = (name, value, inline = true) => (value === '' || value === null || value === undefined ? null : { name, value: String(value).slice(0, 1024), inline });
  const fields = [
    f('דירוג', `${icon} ${SCORES[L.score]}`), f('מספר פנייה', L.ref), f('הצעה לטיסות', FLIGHTS[L.flights]),
    f('סגנון החופשה', STYLES[L.style], false),
    f('שם', L.name), f('טלפון', `${L.phone}\nhttps://wa.me/${U.normPhone(L.phone)}`), f('חזרה מועדפת', L.contactPref), f('אימייל', L.email),
    f('תאריכים', datesText(L), false),
    f('לילות', L.nights), f('מבוגרים', L.adults), f('ילדים', L.childAges.length),
    f('גילאי הילדים בזמן החופשה', agesList(L), false),
    f('מלון', L.hotel), f('חדר', L.roomLabel), f('חוויות', L.extras.join(', ')),
    f('בקשה מיוחדת', L.notes, false),
    f('מקור', Object.entries(L.utm || {}).map(([k, v]) => `${k}=${v}`).join(' · '), false),
  ].filter(Boolean);
  return {
    username: 'Joseph Voyages | לידים',
    content: `${icon} ${SCORES[L.score]}: ${L.name}, ${party(L)}${L.flights === 'yes' ? ', כולל טיסות' : ''}`.slice(0, 1900),
    allowed_mentions: { parse: [] },
    embeds: [{ title: 'ליד חדש מהאתר | Disneyland Paris', color: { hot: 0xe4572e, warm: 0xe0a526, cold: 0x4a7bd0 }[L.score], fields, footer: { text: `מספר פנייה ${L.ref}` }, timestamp: L.createdAt }],
  };
}

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return U.send(res, 405, { ok: false }); }
  const b = U.body(req);
  if (U.clean(b.website)) return U.send(res, 200, { ok: true });
  if (await U.limited('lead', U.ipOf(req), 5, 600)) return U.send(res, 429, { ok: false, reason: 'too_many' });

  const L = {
    name: U.clean(b.full_name, 80), phone: U.clean(b.phone, 30), email: U.clean(b.email, 120).toLowerCase(),
    contactPref: b.contact_pref === 'מייל' ? 'מייל' : 'וואטסאפ',
    dateMode: ['exact', 'month', 'range'].includes(b.date_mode) ? b.date_mode : 'exact',
    arrival: U.clean(b.arrival, 10), month: U.clean(b.month, 7), from: U.clean(b.range_from, 10), to: U.clean(b.range_to, 10),
    nights: Math.round(Number(b.nights)), adults: Math.round(Number(b.adults)),
    childAges: (Array.isArray(b.child_ages) ? b.child_ages : []).map(Number).filter(a => a >= 0 && a <= 17).slice(0, 10),
    hotel: U.clean(b.hotel, 80), room: U.clean(b.room, 30), extras: (Array.isArray(b.extras) ? b.extras : []).map(x => U.clean(x, 60)).filter(Boolean).slice(0, 10),
    notes: U.clean(b.notes, 600), flights: Object.keys(FLIGHTS).includes(b.flights) ? b.flights : null, style: Object.keys(STYLES).includes(b.style) ? b.style : null,
  };
  const bad = [];
  if (L.name.length < 2) bad.push('full_name');
  if (L.phone.replace(/\D/g, '').length < 9) bad.push('phone');
  if (L.contactPref === 'מייל' && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(L.email)) bad.push('email');
  if (!(L.nights >= 1 && L.nights <= 30) || !(L.adults >= 1 && L.adults <= 12)) bad.push('party');
  if (L.dateMode === 'exact' && !/^\d{4}-\d{2}-\d{2}$/.test(L.arrival)) bad.push('arrival');
  if (L.dateMode === 'month' && !/^\d{4}-\d{2}$/.test(L.month)) bad.push('month');
  if (L.dateMode === 'range' && !(/^\d{4}-\d{2}-\d{2}$/.test(L.from) && /^\d{4}-\d{2}-\d{2}$/.test(L.to))) bad.push('range');
  if (!L.flights) bad.push('flights');
  if (!L.style) bad.push('style');
  if (!L.hotel) bad.push('hotel');
  if (bad.length) return U.send(res, 400, { ok: false, reason: 'invalid', fields: bad });

  L.score = U.scoreOf(L.style, L.dateMode);
  const letter = { hot: 'H', warm: 'W', cold: 'C' }[L.score];
  L.ref = /^[HWC]\d{4}$/.test(String(b.ref)) && String(b.ref)[0] === letter ? String(b.ref) : letter + String(crypto.randomInt(1000, 10000));
  L.roomLabel = L.hotel === UNDECIDED ? '' : roomLabel(L.hotel, L.room);
  L.id = new Date().toISOString().replace(/\D/g, '').slice(0, 14) + '-' + crypto.randomBytes(3).toString('hex');
  L.createdAt = new Date().toISOString();
  L.status = 'new';
  L.utm = {}; for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid']) if (b.utm && b.utm[k]) L.utm[k] = U.clean(b.utm[k], 120);
  L.consent = b.consent === true;
  const sid = U.clean(b.sid, 60).replace(/[^\w-]/g, '');
  if (L.consent) { L.meta = { sid, fbp: U.clean(b.fbp, 120), fbc: U.clean(b.fbc, 300), ip: U.ipOf(req), ua: U.clean(req.headers['user-agent'], 400), url: U.clean(b.url, 500) }; }

  let stored = false;
  if (store.enabled()) {
    try { await store.pipe([['HSET', 'jv:leads', L.id, JSON.stringify(L)], ['ZADD', 'jv:leads:t', String(Date.now()), L.id]]); stored = true; }
    catch (e) { console.error('lead store', e.message); }
  }
  const [toWhatsApp, toDiscord] = await Promise.all([U.whatsapp(message(L)), U.discord(discordPayload(L))]);
  const notified = toWhatsApp || toDiscord;
  await U.count(['lead', `lead_${L.score}`, ...(L.score !== 'cold' ? ['qualified'] : [])], sid || null);

  if (L.consent && U.metaOn()) {
    const now = Math.floor(Date.now() / 1000), user = U.userData(req, { sid, fbp: b.fbp, fbc: b.fbc }, { email: L.email, phone: L.phone });
    const ev = [{ event_name: 'Lead', event_time: now, event_id: U.clean(b.event_id, 80) || `lead_${L.id}`, action_source: 'website', event_source_url: U.clean(b.url, 500), user_data: user, custom_data: { lead_score: L.score } }];
    if (L.score !== 'cold') ev.push({ event_name: 'QualifiedLead', event_time: now, event_id: `qual_${L.id}`, action_source: 'website', event_source_url: U.clean(b.url, 500), user_data: user, custom_data: { lead_score: L.score } });
    await U.capi(ev);
  }
  if (!stored && !notified) return U.send(res, 502, { ok: false, reason: 'not_delivered' });
  return U.send(res, 200, { ok: true, stored, notified, discord: toDiscord, score: L.score });
};
module.exports.message = message;
module.exports.discordPayload = discordPayload;
