// Quote requests from the main site (/main): checks them and posts an organized card to the team's Discord channel.
const U = require('./_lib/util');
const CAT = require('./_lib/main-catalog');

const ageTxt = a => (a === 0 ? 'פחות משנה' : a === 1 ? 'שנה' : `${a} שנים`);
const FLIGHTS = { yes: 'כן, גם טיסות', no: 'רק מלון' };
const text = (v, max) => String(v == null ? '' : v).replace(/[\u0000-\u0009\u000b-\u001f\u007f]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, max);

module.exports = async (req, res) => {
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return U.send(res, 405, { ok: false }); }
  const b = U.body(req);
  if (U.clean(b.website)) return U.send(res, 200, { ok: true }); // honeypot
  if (await U.limited('mainlead', U.ipOf(req), 6, 600)) return U.send(res, 429, { ok: false, reason: 'too_many' });

  const destSlug = U.clean(b.dest, 30), hotel = U.clean(b.hotel, 120);
  const L = {
    dest: destSlug === 'open' ? 'עוד לא החלטנו, תמליצו לנו' : (CAT.dests[destSlug] || ''),
    hotel: CAT.hotels.includes(hotel) ? hotel : '',
    adults: Math.round(Number(b.adults)),
    childAges: (Array.isArray(b.child_ages) ? b.child_ages : []).map(Number).filter(a => Number.isInteger(a) && a >= 0 && a <= 17).slice(0, 8),
    flights: FLIGHTS[b.flights] || '',
    name: U.clean(b.full_name, 80), phone: U.clean(b.phone, 30), email: U.clean(b.email, 120).toLowerCase(),
    notes: text(b.notes, 800), page: U.clean(b.page, 120).replace(/[^\w/-]/g, ''),
  };
  const bad = [];
  if (L.name.length < 2) bad.push('full_name');
  if (L.phone.replace(/\D/g, '').length < 9) bad.push('phone');
  if (L.email && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(L.email)) bad.push('email');
  if (!L.dest) bad.push('dest');
  if (!(L.adults >= 1 && L.adults <= 12)) bad.push('adults');
  if (bad.length) return U.send(res, 400, { ok: false, reason: 'invalid', fields: bad });

  const utm = Object.entries(b.utm && typeof b.utm === 'object' ? b.utm : {}).filter(([k]) => /^(utm_\w+|fbclid)$/.test(k)).map(([k, v]) => `${k}=${U.clean(v, 80)}`).join(' · ');
  const party = `${L.adults} מבוגרים` + (L.childAges.length ? ` + ${L.childAges.length} ילדים (גילאים ${L.childAges.map(a => (a === 0 ? 'פחות משנה' : a)).join(', ')})` : '');
  const f = (name, value, inline = true) => (value === '' || value == null ? null : { name, value: String(value).slice(0, 1024), inline });
  const ok = await U.discord({
    username: 'Joseph Voyages | לידים',
    allowed_mentions: { parse: [] },
    content: `✨ ליד חדש מהאתר הראשי: ${L.name}, ${L.hotel || L.dest}, ${party}${L.flights === FLIGHTS.yes ? ', כולל טיסות' : ''}`.slice(0, 1900),
    embeds: [{
      title: 'ליד חדש מהאתר הראשי | Joseph Voyages',
      color: 0xc8a35a,
      fields: [
        f('שם', L.name), f('טלפון', `${L.phone}\nhttps://wa.me/${U.normPhone(L.phone)}`), f('אימייל', L.email),
        f('יעד', L.dest), f('מלון', L.hotel || 'תמליצו לנו'), f('טיסות', L.flights || 'לא צוין'),
        f('מבוגרים', L.adults), f('ילדים', L.childAges.length),
        f('גילאי הילדים בזמן החופשה', L.childAges.map((a, i) => `ילד/ה ${i + 1}: ${ageTxt(a)}`).join('\n'), false),
        f('מתי ומה חשוב להם', L.notes, false),
        f('נשלח מהדף', L.page, false), f('מקור', utm, false),
      ].filter(Boolean),
      timestamp: new Date().toISOString(),
    }],
  });
  if (!ok) return U.send(res, 502, { ok: false, reason: 'not_delivered' });
  return U.send(res, 200, { ok: true });
};
