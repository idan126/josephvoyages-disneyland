// Hourly visits report to Discord. Sent once per hour: a storage key marks each hour as reported,
// so any caller (a visit on the site, or the scheduled ping) can trigger it safely.
const store = require('./store');
const U = require('./util');

const TZ = 'Asia/Jerusalem';
const SRC = { instagram: 'אינסטגרם', facebook: 'פייסבוק', google: 'גוגל', whatsapp: 'וואטסאפ', tiktok: 'טיקטוק', direct: 'ישיר', other: 'אחר' };
const DEV = { mobile: 'נייד', desktop: 'מחשב' };
const hhmm = t => new Date(t).toLocaleTimeString('he-IL', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
const localHour = t => Number(new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', hourCycle: 'h23' }).format(new Date(t)));
const obj = arr => { const o = {}; for (let i = 0; arr && i < arr.length; i += 2) o[arr[i]] = Number(arr[i + 1]) || 0; return o; };
const n = (o, k) => o[k] || 0;
const pctOf = (a, b) => (b ? Math.round((a / b) * 100) : 0);

function change(cur, prev) {
  if (!prev) return cur ? 'חדש, לא היו ביקורים' : 'ללא שינוי';
  const p = Math.round(((cur - prev) / prev) * 100);
  return p > 0 ? `▲ ${p}%` : p < 0 ? `▼ ${Math.abs(p)}%` : 'ללא שינוי';
}

async function build(H) {
  const start = H * 3600000, end = start + 3600000;
  const todayHours = []; for (let h = H - localHour(start); h <= H; h++) todayHours.push(h);
  const keys = [`jv:hr:${H}`, `jv:hr:${H - 1}`, `jv:hr:${H - 24}`, `jv:hs:${H}`, ...todayHours.map(h => `jv:hr:${h}`)];
  const res = (await store.pipe(keys.map(k => ['HGETALL', k]))).map(obj);
  const [now, prev, yday, meta] = res, today = res.slice(4);
  const sum = k => today.reduce((s, o) => s + n(o, k), 0);

  const v = n(now, 'visit'), vp = n(prev, 'visit'), vy = n(yday, 'visit');
  const starts = n(now, 'form_start'), last = n(now, 'step_7'), leads = n(now, 'lead');
  const tv = sum('visit'), tl = sum('lead');
  const list = (prefix, names) => Object.entries(meta).filter(([k]) => k.startsWith(prefix)).sort((a, b) => b[1] - a[1])
    .map(([k, c]) => `${names[k.slice(prefix.length)] || k.slice(prefix.length)} ${c} (${pctOf(c, v)}%)`).join(' · ');

  let line;
  if (!v) line = vp ? `לא היו ביקורים בשעה הזו, לעומת ${vp} בשעה הקודמת.` : 'לא היו ביקורים בשעה הזו.';
  else if (!vp) line = `${v} ביקורים, אחרי שעה בלי ביקורים.`;
  else { const p = Math.round(((v - vp) / vp) * 100); line = p > 0 ? `📈 עלייה של ${p}% בביקורים לעומת השעה הקודמת.` : p < 0 ? `📉 ירידה של ${Math.abs(p)}% בביקורים לעומת השעה הקודמת.` : '➖ אותה כמות ביקורים כמו בשעה הקודמת.'; }
  if (v) line += leads ? ` ${pctOf(leads, v)}% מהמבקרים השאירו פרטים.` : starts ? ` ${pctOf(starts, v)}% התחילו למלא את הטופס.` : '';

  const f = (name, value, inline = true) => ({ name, value: String(value).slice(0, 1024), inline });
  const fields = [
    f('ביקורים', `**${v}**`),
    f('לעומת השעה הקודמת', `${change(v, vp)} (${vp})`),
    f('לעומת אתמול באותה שעה', `${change(v, vy)} (${vy})`),
    f('התחילו למלא', `${starts} (${pctOf(starts, v)}%)`),
    f('הגיעו לשלב האחרון', `${last} (${pctOf(last, v)}%)`),
    f('לידים', leads ? `${leads} (${pctOf(leads, v)}%) · 🔥 ${n(now, 'lead_hot')} · 🌤️ ${n(now, 'lead_warm')} · ❄️ ${n(now, 'lead_cold')}` : '0'),
  ];
  if (v) fields.push(f('מאיפה הגיעו', list('src:', SRC) || 'אין נתון', false), f('מכשיר', list('dev:', DEV) || 'אין נתון', false));
  fields.push(f('מתחילת היום', `${tv} ביקורים · ${tl} לידים${tv ? ` (${pctOf(tl, tv)}%)` : ''}`, false));

  return {
    username: 'Joseph Voyages | ביקורים',
    allowed_mentions: { parse: [] },
    embeds: [{ title: `📊 דוח ביקורים ${hhmm(start)} עד ${hhmm(end)}`, description: line, color: 0xc8a35a, fields, footer: { text: 'דיסנילנד פריז · josephvoy-disneyland.vercel.app' }, timestamp: new Date(end).toISOString() }],
  };
}

let lastTried = -1; // per instance, so most visits skip the storage check
async function maybe(force) {
  if (!store.enabled() || !U.statsOn()) return { sent: false, reason: 'off' };
  const H = U.hourNo() - 1;
  if (!force && lastTried === H) return { sent: false, reason: 'checked' };
  lastTried = H;
  const key = `jv:rep:${H}`;
  if ((await store.cmd('SET', key, '1', 'NX', 'EX', '172800')) !== 'OK') return { sent: false, reason: 'already' };
  let sent = false;
  try { sent = await U.discordStats(await build(H)); } catch (e) { console.error('report', e.message); }
  if (!sent) { lastTried = -1; await store.cmd('DEL', key).catch(() => {}); }
  return { sent };
}

module.exports = { maybe, build };
