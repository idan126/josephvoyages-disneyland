// Static site generator for the Joseph Voyages site: node build/build.js  (writes the pages next to /build)
const fs = require('fs'), path = require('path');
const { DISNEY_URL, REGIONS, DESTS, HOTELS, FEATURED, GUIDES, SEASONS, FAQ } = require('./data');
const DIMS = require('./dims.json');

const ROOT = path.join(__dirname, '..');
// Where the pages go, the path the site lives under on its domain, and the lead endpoint.
// Standalone: defaults. Inside the Disneyland project: OUT=<repo>/main BASE=/main LEAD=/api/main-lead.
const OUT = process.env.OUT ? path.resolve(process.env.OUT) : ROOT;
const BASE = (process.env.BASE || '').replace(/\/$/, '');
const LEAD = process.env.LEAD || '';
const CATALOG = process.env.CATALOG ? path.resolve(process.env.CATALOG) : path.join(ROOT, 'api/_lib/catalog.js');
const SITE = (process.env.SITE || 'https://josephvoyages.vercel.app').replace(/\/$/, '');
const PHONE = '050 9292 544', WA = '972509292544', IG = 'https://www.instagram.com/flyjosvoy/';
const YEAR = new Date().getFullYear();
const MONTHS = ['ינו׳', 'פבר׳', 'מרץ', 'אפר׳', 'מאי', 'יוני', 'יולי', 'אוג׳', 'ספט׳', 'אוק׳', 'נוב׳', 'דצמ׳'];

const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const dest = slug => DESTS.find(d => d.slug === slug);
const hotelsOf = slug => HOTELS.filter(h => h.dest === slug);
const ic = (id, cls = '') => `<svg${cls ? ` class="${cls}"` : ''} aria-hidden="true"><use href="#${id}"/></svg>`;

// <img> with a small and a large version, real sizes for layout stability
function img(name, alt, { sizes = '100vw', eager = false, cls = '' } = {}) {
  const big = DIMS[name], small = DIMS[name + '-s'];
  const [w, h] = small || big;
  const srcset = small && big ? ` srcset="/img/${name}-s.jpg ${small[0]}w, /img/${name}.jpg ${big[0]}w" sizes="${sizes}"` : '';
  return `<img src="/img/${name}${small ? '-s' : ''}.jpg"${srcset} alt="${esc(alt)}" width="${w}" height="${h}"${cls ? ` class="${cls}"` : ''} decoding="async"${eager ? ' fetchpriority="high"' : ' loading="lazy"'}>`;
}

const SPRITE = `<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">
 <defs><linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#f6e4b0"/><stop offset=".5" stop-color="#d2b06a"/><stop offset="1" stop-color="#9a7330"/></linearGradient></defs>
 <symbol id="sp" viewBox="0 0 24 24"><path d="M12 0c.7 6.6 5.4 11.3 12 12-6.6.7-11.3 5.4-12 12-.7-6.6-5.4-11.3-12-12C6.6 11.3 11.3 6.6 12 0z" fill="currentColor"/></symbol>
 <symbol id="ok" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/></symbol>
 <symbol id="plus" viewBox="0 0 24 24"><path d="M12 5v14M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>
 <symbol id="minus" viewBox="0 0 24 24"><path d="M5 12h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></symbol>
 <symbol id="arrL" viewBox="0 0 24 24"><path d="M19 12H5m6-6-6 6 6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
 <symbol id="arrR" viewBox="0 0 24 24"><path d="M5 12h14m-6-6 6 6-6 6" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></symbol>
 <symbol id="clock" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></g></symbol>
 <symbol id="sun" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></g></symbol>
 <symbol id="plane" viewBox="0 0 24 24"><path d="M10.5 13.5 3 11l1.5-1.5 7.5 1L16 6.5c1-1 2.6-1.4 3.2-.7.7.6.3 2.2-.7 3.2L14.5 13l1 7.5L14 22l-2.5-7.5L8 18v2.5L6.5 22 5 19l-3-1.5L3.5 16H6z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></symbol>
 <symbol id="heart" viewBox="0 0 24 24"><path d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.4a4.3 4.3 0 0 1 7.5 2.4C19.5 15.4 12 20 12 20z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></symbol>
 <symbol id="pin" viewBox="0 0 24 24"><g fill="none" stroke="currentColor" stroke-width="1.6"><path d="M12 21s-6.5-6.2-6.5-11a6.5 6.5 0 0 1 13 0c0 4.8-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/></g></symbol>
 <symbol id="chat" viewBox="0 0 24 24"><path d="M4 18.5V7a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v6.5a3 3 0 0 1-3 3H8.5z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/><path d="M8.5 9.5h7M8.5 12.5h4.5" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/></symbol>
 <symbol id="phone" viewBox="0 0 24 24"><path d="M6.6 3.5h2.6l1.4 4-2 1.5a12 12 0 0 0 6.4 6.4l1.5-2 4 1.4v2.6a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.6 5.7a2 2 0 0 1 2-2.2z" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/></symbol>
 <symbol id="menu" viewBox="0 0 24 24"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></symbol>
 <symbol id="seal" viewBox="0 0 64 64"><g fill="none" stroke="url(#gold)" stroke-width="1.4" stroke-linejoin="round"><circle cx="32" cy="32" r="27"/><circle cx="32" cy="32" r="22" stroke-opacity=".45"/><path d="M32 7l4.6 20.4L57 32l-20.4 4.6L32 57l-4.6-20.4L7 32l20.4-4.6z"/><path d="M32 17l2.2 12.8L47 32l-12.8 2.2L32 47l-2.2-12.8L17 32l12.8-2.2z" transform="rotate(45 32 32)" stroke-opacity=".7"/></g><circle cx="32" cy="32" r="2" fill="#f0dba3"/><path d="M55 4.5c.3 2.4 1.6 3.7 4 4-2.4.3-3.7 1.6-4 4-.3-2.4-1.6-3.7-4-4 2.4-.3 3.7-1.6 4-4z" fill="#f6e4b0"/></symbol>
</svg>`;

const NAV = [['/destinations', 'יעדים'], ['/hotels', 'מלונות'], ['/guides', 'מדריכים'], ['/about', 'אודות'], ['/contact', 'צור קשר']];

function head({ title, desc, url, image = 'home', noindex = false }) {
  const full = title === 'Joseph Voyages' ? 'Joseph Voyages | חופשות יוקרה בתפירה אישית' : `${title} | Joseph Voyages`;
  return `<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="#0a1430">
<title>${esc(full)}</title>
<meta name="description" content="${esc(desc)}">
<link rel="canonical" href="${SITE}${url}">
<meta property="og:type" content="website"><meta property="og:locale" content="he_IL"><meta property="og:site_name" content="Joseph Voyages">
<meta property="og:title" content="${esc(full)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:url" content="${SITE}${url}">
<meta property="og:image" content="${SITE}/img/${image}.jpg"><meta name="twitter:card" content="summary_large_image">
${noindex ? '<meta name="robots" content="noindex">\n' : ''}<link rel="icon" href="/favicon.svg" type="image/svg+xml"><link rel="apple-touch-icon" href="/img/logo.jpg">
<link rel="preload" href="/fonts/discovery.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/assets/site.css">
</head>
<body>
<a class="skip" href="#main">דילוג לתוכן</a>
${SPRITE}`;
}

function topbar(current) {
  return `<header class="wrap top">
 <a class="brand" href="/" aria-label="Joseph Voyages, דף הבית"><img src="/img/logo.jpg" alt="" width="38" height="38"><b>Joseph Voyages</b></a>
 <nav class="nav" id="nav" aria-label="ראשי">${NAV.map(([h, t]) => `<a href="${h}"${current === h ? ' aria-current="page"' : ''}>${t}</a>`).join('')}</nav>
 <div style="display:flex;gap:10px;align-items:center"><a class="tel" href="tel:+${WA}" aria-label="טלפון ${PHONE}">${ic('phone')}<span>${PHONE}</span></a>
 <button class="mbtn" type="button" aria-expanded="false" aria-controls="nav" aria-label="תפריט">${ic('menu')}</button></div>
</header>`;
}

function footer() {
  const col = (t, items) => `<div><h3>${t}</h3><ul>${items.map(([h, x]) => `<li><a href="${h}">${x}</a></li>`).join('')}</ul></div>`;
  return `<footer><div class="wrap">
 <div class="fgrid">
  <div><a class="brand" href="/"><img src="/img/logo.jpg" alt="" width="34" height="34" loading="lazy"><b style="color:#fff">Joseph Voyages</b></a>
   <p style="margin-top:14px;max-width:24em">חופשות יוקרה בתפירה אישית. ספרו לנו מה אתם מחפשים, ונחזור עם הצעה עד סוף היום.</p>
   <p style="margin-top:12px" class="ltr"><a href="tel:+${WA}">${PHONE}</a> · <a href="${IG}" target="_blank" rel="noopener">@flyjosvoy</a></p></div>
  ${col('יוון וקפריסין', DESTS.filter(d => d.region === 'greece').map(d => [`/d/${d.slug}`, d.name]))}
  ${col('אמירויות ואירופה', DESTS.filter(d => d.region !== 'greece').map(d => [`/d/${d.slug}`, d.name]))}
  ${col('מידע', [['/hotels', 'כל המלונות'], ['/guides', 'מדריכים'], ['/about', 'אודות'], ['/contact', 'צור קשר'], ['/privacy', 'מדיניות פרטיות'], ['/accessibility', 'הצהרת נגישות']])}
 </div>
 <div class="fbot"><span class="ltr">© ${YEAR} Joseph Voyages</span><span>תמונות היעדים באתר הן תמונות אווירה ברישיון חופשי מהאתר Unsplash, ולא תמונות של המלונות עצמם. Disneyland® הוא סימן מסחרי של The Walt Disney Company.</span></div>
</div></footer>
<a class="wa" href="https://wa.me/${WA}" target="_blank" rel="noopener" aria-label="כתבו לנו בוואטסאפ">${ic('chat')}</a>
<a class="fab" href="#card">${ic('sp', 'spk')}לבקשת הצעה אישית</a>
<script src="/assets/site.js" defer></script>
</body>
</html>`;
}

/* ---------- the quote card ---------- */
function card(ctx, { d = null, h = null } = {}) {
  let where = '', forLine = '';
  if (ctx === 'home') {
    where = `<div class="f"><label class="lbl" for="card-dest">לאן?</label><select id="card-dest" name="dest" aria-describedby="card-dest-e">
     <option value="">בחירת יעד</option>${REGIONS.map(r => `<optgroup label="${r.name}">${DESTS.filter(x => x.region === r.id).map(x => `<option value="${x.slug}">${x.name}</option>`).join('')}</optgroup>`).join('')}
     <option value="open">עוד לא החלטנו, תמליצו לנו</option></select><p class="fe" id="card-dest-e"></p></div>`;
  } else if (ctx === 'dest') {
    where = `<input type="hidden" name="dest" value="${d.slug}">
    <div class="f"><label class="lbl" for="card-hotel">מלון מועדף <small>(לא חובה)</small></label><select id="card-hotel" name="hotel"><option value="">תמליצו לנו</option>${hotelsOf(d.slug).map(x => `<option>${esc(x.name)}</option>`).join('')}</select></div>`;
    forLine = `<p class="for"><span><b>${d.name}</b></span><span>הצעה אישית עד סוף היום</span></p>`;
  } else {
    where = `<input type="hidden" name="dest" value="${d.slug}"><input type="hidden" name="hotel" value="${esc(h.name)}">`;
    forLine = `<p class="for"><span><b class="ltr">${esc(h.name)}</b></span><span>${d.name}</span></p>`;
  }
  const stp = (k, label, min, max, v, more, less) => `<div class="nrow"><span class="lbl" id="card-${k}-l">${label}</span><div class="stp" data-k="${k}" data-min="${min}" data-max="${max}" role="group" aria-labelledby="card-${k}-l">
   <button type="button" data-d="-1" aria-label="${less}">${ic('minus')}</button><output aria-live="polite">${v}</output><button type="button" data-d="1" aria-label="${more}">${ic('plus')}</button></div></div>`;
  return `<form class="card lead" id="card" data-ctx="${ctx}"${d ? ` data-dest-name="${esc(d.name)}"` : ''} novalidate aria-label="בקשה להצעה אישית">
 <div class="ch"><div class="crow"><p class="over">${ic('sp', 'spk')}בקשה להצעה אישית</p><p class="cnt stepno" aria-live="polite">שלב 1 מתוך 2</p></div>
  <div class="bar" aria-hidden="true"><i class="on"></i><i></i></div>${forLine}</div>
 <div class="hpot" aria-hidden="true"><label>לא למילוי <input type="text" name="website" tabindex="-1" autocomplete="off"></label></div>
 <div class="cb">
  <fieldset class="pane" data-step="1">
   <h2>${ctx === 'home' ? 'לאן טסים, ומי מצטרף?' : 'מי מצטרף לחופשה?'}</h2>
   ${where}
   ${stp('adults', 'מבוגרים', 1, 12, 2, 'עוד מבוגר', 'פחות מבוגרים')}
   ${stp('children', 'ילדים <small>(עד 17)</small>', 0, 8, 0, 'עוד ילד', 'פחות ילדים')}
   <div class="ages"></div>
   <p class="lbl" id="card-fl">להוסיף גם טיסות?</p>
   <div class="seg" role="radiogroup" aria-labelledby="card-fl">
    <label class="opt"><input type="radio" name="flights" value="yes">${ic('plane')}כן, גם טיסות</label>
    <label class="opt"><input type="radio" name="flights" value="no">${ic('pin')}רק מלון</label>
   </div>
  </fieldset>
  <fieldset class="pane" data-step="2" hidden>
   <h2>לאן לשלוח את ההצעה?</h2>
   <div class="g2">
    <div class="f"><label class="lbl" for="card-name">שם מלא</label><input type="text" id="card-name" name="name" autocomplete="name" aria-describedby="card-name-e"><p class="fe" id="card-name-e"></p></div>
    <div class="f"><label class="lbl" for="card-phone">טלפון נייד</label><input type="tel" id="card-phone" name="phone" autocomplete="tel" inputmode="tel" dir="ltr" aria-describedby="card-phone-e"><p class="fe" id="card-phone-e"></p></div>
   </div>
   <div class="f"><label class="lbl" for="card-email">אימייל <small>(לא חובה)</small></label><input type="email" id="card-email" name="email" autocomplete="email" dir="ltr" aria-describedby="card-email-e"><p class="fe" id="card-email-e"></p></div>
   <div class="f"><label class="lbl" for="card-notes">מתי בערך, ומה חשוב לכם? <small>(לא חובה)</small></label><textarea id="card-notes" name="notes" rows="3" placeholder="למשל: אוגוסט, שבוע, חדר עם בריכה פרטית"></textarea></div>
   <p class="promise">${ic('clock')}<span>נחזור אליכם עם הצעה מותאמת <b>עד סוף היום</b>, וברוב הפעמים הרבה לפני.<small>השליחה אינה מחייבת.</small></span></p>
   <p class="legal">אין חובה חוקית למסור את הפרטים, אבל בלעדיהם לא נוכל להכין לכם הצעה. Joseph Voyages משתמשת בהם רק כדי להכין את ההצעה ולחזור אליכם, והם נשמרים אצל ספקי השירות שמפעילים עבורנו את האתר ואת קבלת הפניות. אפשר לבקש לעיין בהם, לתקן או למחוק אותם. <a href="/privacy" target="_blank" rel="noopener">מדיניות פרטיות</a></p>
  </fieldset>
 </div>
 <div class="cf"><button type="button" class="back" hidden>${ic('arrR')}חזרה</button><button type="submit" class="next"><span>המשך</span>${ic('arrL')}</button></div>
 <div class="thanks" hidden tabindex="-1">
  <div class="burst" aria-hidden="true"><svg class="b1"><use href="#sp"/></svg><svg class="b2"><use href="#sp"/></svg><svg class="b3"><use href="#sp"/></svg></div>
  <div class="t-ok"><h2>קיבלנו, תודה!</h2><p>נחזור אליכם עם הצעה אישית עד סוף היום, וברוב הפעמים הרבה לפני.</p>
   <div class="acts"><a class="btn2 wa-go" href="https://wa.me/${WA}" target="_blank" rel="noopener">${ic('chat')}רוצים לדבר כבר עכשיו? וואטסאפ</a></div></div>
  <div class="t-wa" hidden><h2>עוד צעד קטן</h2><p>לחצו כדי לשלוח לנו את הבקשה בוואטסאפ. כל הפרטים כבר כתובים בהודעה.</p>
   <div class="acts"><a class="btn2 p wa-go" href="https://wa.me/${WA}" target="_blank" rel="noopener">${ic('chat')}שליחת הבקשה בוואטסאפ</a></div></div>
 </div>
</form>`;
}

/* ---------- pieces ---------- */
const kick = t => `<p class="kick">${ic('sp', 'spk')}${t}</p>`;
const hotelImg = h => { if (h.img) return h.img; const d = dest(h.dest), k = hotelsOf(h.dest).indexOf(h) % 4; return [d.img, d.img2, d.img3, d.img4].filter(x => DIMS[x])[k] || d.img; };
function destCard(d) {
  const n = hotelsOf(d.slug).length;
  return `<a class="dcard" href="/d/${d.slug}"><div class="arch">${img(d.img, d.name, { sizes: '(max-width:620px) 62vw, 25vw' })}</div><h3>${d.name}</h3><p>${d.tagline}</p><span class="n">${n} מלונות</span></a>`;
}
function hotelCard(h) {
  const d = dest(h.dest);
  return `<a class="hcard" href="/h/${h.slug}"><div class="im">${img(hotelImg(h), `תמונת אווירה: ${d.name}`, { sizes: '(max-width:620px) 92vw, 33vw' })}<span class="loc">${d.name}</span></div>
  <div class="bd"><h3>${esc(h.name)}</h3><p>${h.area}</p><ul class="tags">${h.tags.map(t => `<li>${t}</li>`).join('')}</ul><span class="go">לפרטים ולהצעה${ic('arrL')}</span></div></a>`;
}
function guideCard(g) {
  return `<a class="gcard" href="/g/${g.slug}"><div class="im">${img(g.img, '', { sizes: '(max-width:620px) 92vw, 33vw' })}</div><div class="bd"><h3>${g.title}</h3><p>${g.excerpt}</p></div></a>`;
}
function cta(title = 'החופשה הבאה שלכם <span class="g">מתחילה בבקשה אחת</span>', text = 'ספרו לנו לאן ומי מצטרף, ונחזור עם הצעה אישית עד סוף היום.', href = '#card') {
  return `<section class="cta" aria-labelledby="ctaT"><div class="sky" aria-hidden="true"></div><div class="wrap">
  <svg class="seal" aria-hidden="true"><use href="#seal"/></svg><h2 id="ctaT">${title}</h2><p>${text}</p>
  <div class="row"><a class="btn gold" href="${href}">לבקשת הצעה${ic('arrL')}</a><a class="btn line" href="https://wa.me/${WA}" target="_blank" rel="noopener">${ic('chat')}וואטסאפ</a></div></div></section>`;
}
function phero({ image, title, en, sub, crumbs, facts = [], credit = '', current }) {
  const ph = image ? `<div class="ph">${img(image, '', { eager: true })}</div>` : '';
  return `<section class="phero${image ? '' : ' plain'}">${image ? '' : '<div class="sky" aria-hidden="true"></div>'}${ph}
 ${topbar(current)}
 <div class="wrap pin">
  <ol class="crumbs">${crumbs.map(([h, t], i) => `<li>${i === crumbs.length - 1 ? `<span aria-current="page">${t}</span>` : `<a href="${h}">${t}</a>`}</li>`).join('')}</ol>
  ${en ? `<span class="en">${en}</span>` : ''}
  <h1>${title}</h1>${sub ? `<p class="sub">${sub}</p>` : ''}
  ${facts.length ? `<ul class="facts">${facts.map(([i, t]) => `<li>${ic(i)}${t}</li>`).join('')}</ul>` : ''}
 </div>${credit ? `<span class="credit">${credit}</span>` : ''}
</section>`;
}
const faqList = list => list.map(([q, a]) => `<details><summary>${q}</summary><p>${a}</p></details>`).join('');

/* ---------- pages ---------- */
const pages = {};

pages['index.html'] = head({ title: 'Joseph Voyages', desc: 'חופשות יוקרה בתפירה אישית: מלונות היוקרה הטובים ביוון, בקפריסין, בדובאי, באבו דאבי ובאירופה. הצעה אישית עד סוף היום.', url: '/' }) + `
<section class="hero"><div class="sky" aria-hidden="true"><span class="shoot"></span></div>
 ${topbar('/')}
 <div class="wrap hgrid" id="main">
  <div>
   <p class="mark"><svg class="seal" aria-hidden="true"><use href="#seal"/></svg>Luxury travel concierge</p>
   <h1>חופשות יוקרה,<br><span class="g">בתפירה אישית</span></h1>
   <p class="sub">מלונות היוקרה הטובים ביוון, בקפריסין, באמירויות ובאירופה. ספרו לנו מה אתם מחפשים, ונחזור עם הצעה אישית עד סוף היום.</p>
   <ul class="trust"><li>${ic('sp', 'spk')}הצעה אישית עד סוף היום</li><li>${ic('sp', 'spk')}מלון, טיסות והעברות בהזמנה אחת</li><li>${ic('sp', 'spk')}איש קשר אחד, זמין בוואטסאפ</li></ul>
  </div>
  ${card('home')}
 </div>
</section>
<main>
<section class="sec"><div class="wrap">
 <div class="shead"><div>${kick('יעדים')}<h2>לאן טסים?</h2><p class="lead">שלושה עשר יעדים, וכמה מהמלונות הכי טובים בכל אחד מהם.</p></div><a class="more" href="/destinations">לכל היעדים${ic('arrL')}</a></div>
 ${REGIONS.map(r => `<div class="region"><h3 class="kick" style="margin-top:46px">${r.name}</h3><div class="dgrid">${DESTS.filter(d => d.region === r.id).map(destCard).join('')}</div></div>`).join('')}
</div></section>
<section class="sec white"><div class="wrap">
 <div class="shead"><div>${kick('מלונות נבחרים')}<h2>כמה מהמלונות שאנחנו אוהבים</h2></div><a class="more" href="/hotels">לכל המלונות${ic('arrL')}</a></div>
 <div class="hgrid2">${FEATURED.slice(0, 6).map(s => hotelCard(HOTELS.find(h => h.slug === s))).join('')}</div>
</div></section>
<section class="sec"><div class="wrap">
 ${kick('איך זה עובד')}<h2>ארבעה צעדים, ואתם בחופשה</h2>
 <ol class="ben">${GUIDES[0].sections.map(([t, p], i) => `<li><span class="ic">${i + 1}</span><h3>${t}</h3><p>${p}</p></li>`).join('')}</ol>
</div></section>
<section class="sec white"><div class="wrap">
 <div class="shead"><div>${kick('מדריכים')}<h2>לפני שמחליטים</h2></div><a class="more" href="/guides">לכל המדריכים${ic('arrL')}</a></div>
 <div class="ggrid">${GUIDES.slice(1, 4).map(guideCard).join('')}</div>
</div></section>
<section class="sec"><div class="wrap fq">
 <div>${kick('שאלות נפוצות')}<h2>כל מה שכדאי לדעת</h2><p class="lead">לא מצאתם תשובה? כתבו לנו בוואטסאפ.</p></div>
 <div>${faqList(FAQ)}</div>
</div></section>
${cta()}
</main>
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'TravelAgency', name: 'Joseph Voyages', url: SITE, telephone: '+972-50-929-2544', sameAs: [IG] })}</script>
${footer()}`;

pages['destinations.html'] = head({ title: 'יעדים', desc: 'כל היעדים של Joseph Voyages: כרתים, מיקונוס, סנטוריני, אתונה, פלופונס, קפריסין, דובאי, אבו דאבי, פריז, לונדון, איטליה, הריביירה והאלפים.', url: '/destinations' }) + `
${phero({ title: 'לאן <span class="g">טסים?</span>', sub: 'שלושה עשר יעדים, עם מלונות יוקרה שבחרנו בקפידה, ומידע שיעזור לכם להחליט.', crumbs: [['/', 'ראשי'], ['/destinations', 'יעדים']], current: '/destinations' })}
<main id="main"><section class="sec tight"><div class="wrap">
 ${REGIONS.map(r => `<div class="region"><h2>${r.name}</h2><p class="lead">${r.line}</p><div class="dgrid all">${DESTS.filter(d => d.region === r.id).map(destCard).join('')}</div></div>`).join('')}
</div></section>
<section class="sec white"><div class="wrap split"><div>${kick('לא בטוחים עדיין?')}<h2>ספרו לנו מה אתם מחפשים, ונמליץ</h2><p class="lead">חופשת משפחה, ירח דבש, סקי או סוף שבוע ארוך. בחרו "עוד לא החלטנו", ונחזור עם רעיונות והצעה.</p></div><div class="aside">${card('home')}</div></div></section>
</main>${footer()}`;

pages['hotels.html'] = head({ title: 'מלונות', desc: 'מלונות היוקרה של Joseph Voyages לפי יעד: ריזורטים ביוון ובקפריסין, מלונות אייקוניים בדובאי ובאבו דאבי, ומלונות פאלאס באירופה.', url: '/hotels' }) + `
${phero({ title: 'המלונות <span class="g">שלנו</span>', sub: `${HOTELS.length} מלונות יוקרה בשלושה עשר יעדים. לא מצאתם את המלון שלכם? כתבו לנו, ונבדוק כל מלון.`, crumbs: [['/', 'ראשי'], ['/hotels', 'מלונות']], current: '/hotels' })}
<main id="main"><section class="sec tight"><div class="wrap">
 ${DESTS.map(d => `<div class="region"><div class="shead"><div><h2>${d.name}</h2><p class="lead">${d.tagline}</p></div><a class="more" href="/d/${d.slug}">על היעד${ic('arrL')}</a></div><div class="hgrid2">${hotelsOf(d.slug).map(hotelCard).join('')}</div></div>`).join('')}
</div></section>${cta(undefined, undefined, '/contact')}</main>${footer()}`;

for (const d of DESTS) {
  const hs = hotelsOf(d.slug), others = DESTS.filter(x => x.region === d.region && x.slug !== d.slug);
  const tip = d.slug === 'paris' ? `${d.tip} <a href="${DISNEY_URL}">לדף דיסנילנד פריז</a>` : d.tip;
  pages[`d/${d.slug}.html`] = head({ title: d.name, desc: `${d.name}: ${d.tagline}. המלונות שאנחנו ממליצים עליהם, מתי לטוס ומה לא לפספס.`, url: `/d/${d.slug}`, image: d.img }) + `
${phero({ image: d.img, title: d.name, en: d.en, sub: d.tagline, crumbs: [['/', 'ראשי'], ['/destinations', 'יעדים'], [`/d/${d.slug}`, d.name]], facts: [['sun', d.season.split('.')[0]], ['plane', d.flight.split('.')[0]], ['heart', d.good.join(', ')]], credit: 'צילום: Unsplash', current: '/destinations' })}
<main id="main">
<section class="sec tight"><div class="wrap split">
 <div class="prose">
  ${kick(d.en)}<h2>על ${d.name}</h2><p>${d.intro}</p>
  <h2>מה לא לפספס</h2><ul class="hl">${d.highlights.map(([b, s]) => `<li><b>${b}</b><span>${s}</span></li>`).join('')}</ul>
  <h2>מתי לטוס</h2><p>${d.season}</p><p>זמן טיסה משוער מישראל: ${d.flight}</p>
  <p class="note">${ic('sp')}<span>${tip}</span></p>
 </div>
 <div class="aside">${card('dest', { d })}</div>
</div></section>
<section class="sec white"><div class="wrap">
 <div class="shead"><div>${kick('המלונות')}<h2>המלונות שאנחנו אוהבים ב${d.name}</h2></div></div>
 <div class="hgrid2">${hs.map(hotelCard).join('')}</div>
</div></section>
<section class="sec"><div class="wrap">
 <div class="shead"><div>${kick('עוד יעדים')}<h2>אולי גם ${REGIONS.find(r => r.id === d.region).name}</h2></div><a class="more" href="/destinations">לכל היעדים${ic('arrL')}</a></div>
 <div class="dgrid">${others.slice(0, 4).map(destCard).join('')}</div>
</div></section>
${cta(`חופשה ב${d.name}? <span class="g">נבנה אותה יחד</span>`)}
</main>${footer()}`;
}

const SERVICES = [
  'נמליץ על קטגוריית החדר שמתאימה לכם, ונסביר את ההבדלים',
  'נשווה תעריפים ותנאי ביטול, ונציג לכם את האפשרויות בבירור',
  'נוסיף טיסות והעברות מהשדה, אם תרצו',
  'נעביר למלון בקשות מיוחדות: יום הולדת, ירח דבש או מיטת תינוק',
];
HOTELS.forEach((h, i) => {
  const d = dest(h.dest), more = hotelsOf(h.dest).filter(x => x !== h);
  const hero = h.hero || (h.img ? d.img : hotelImg(h));
  const gallery = h.gallery ? `<div class="gal3">${h.gallery.map(([n, c]) => `<figure><div class="arch">${img(n, c, { sizes: '30vw' })}</div><figcaption>${c}</figcaption></figure>`).join('')}</div>` : '';
  const disney = h.external ? `<p class="note">${ic('sp')}<span>יש לנו דף מיוחד לחופשה בדיסנילנד פריז, עם בחירת חדר, חוויות והצעה מותאמת לגילאי הילדים. <a href="${h.external}">לדף דיסנילנד פריז</a></span></p>` : '';
  pages[`h/${h.slug}.html`] = head({ title: `${h.name}, ${d.name}`, desc: `${h.name} ב${h.area}: ${h.summary.split('.')[0]}. הצעה אישית של Joseph Voyages עד סוף היום.`, url: `/h/${h.slug}`, image: hero }) + `
${phero({ image: hero, title: `<span class="ltr">${esc(h.name)}</span>`, en: `${d.en} · ${h.area}`, sub: '', crumbs: [['/', 'ראשי'], [`/d/${d.slug}`, d.name], [`/h/${h.slug}`, `<span class="ltr">${esc(h.name)}</span>`]], facts: [['pin', `${h.area}, ${d.name}`], ['heart', h.tags.join(', ')]], credit: h.own ? '' : `תמונת אווירה מ${d.name}, לא מהמלון עצמו · Unsplash`, current: '/hotels' })}
<main id="main">
<section class="sec tight"><div class="wrap split">
 <div class="prose">
  ${kick('על המלון')}<h2>${esc(h.name)}</h2><p>${h.summary}</p>
  ${gallery}${disney}
  <h2>למה אנחנו אוהבים אותו</h2><ul class="points">${h.points.map(p => `<li>${ic('sp')}${p}</li>`).join('')}</ul>
  <h2>מה נעשה בשבילכם</h2><ul class="serv">${SERVICES.map(s => `<li>${ic('ok')}${s}</li>`).join('')}</ul>
  <h2>על ${d.name}</h2><p>${d.intro}</p><p><b>מתי לטוס:</b> ${d.season} <b>זמן טיסה:</b> ${d.flight}.</p>
  <p><a class="more" href="/d/${d.slug}">כל המידע על ${d.name}${ic('arrL')}</a></p>
 </div>
 <div class="aside">${card('hotel', { d, h })}</div>
</div></section>
<section class="sec white"><div class="wrap">
 <div class="shead"><div>${kick(d.name)}<h2>עוד מלונות ב${d.name}</h2></div><a class="more" href="/d/${d.slug}">ל${d.name}${ic('arrL')}</a></div>
 <div class="hgrid2">${more.slice(0, 3).map(hotelCard).join('')}</div>
</div></section>
${cta(`<span class="g">הצעה אישית</span> למלון <span class="ltr">${esc(h.name)}</span>`, 'ספרו לנו מי מצטרף ומתי בערך, ונחזור עם הצעה עד סוף היום.')}
</main>${footer()}`;
});

pages['guides.html'] = head({ title: 'מדריכים', desc: 'מדריכים קצרים לחופשת יוקרה: מתי לטוס לכל יעד, חופשה עם ילדים, ירח דבש, איזה אי ביוון ועוד.', url: '/guides' }) + `
${phero({ title: 'מדריכים <span class="g">לפני שמחליטים</span>', sub: 'כל מה שכדאי לדעת לפני חופשת יוקרה, בקצרה.', crumbs: [['/', 'ראשי'], ['/guides', 'מדריכים']], current: '/guides' })}
<main id="main"><section class="sec tight"><div class="wrap"><div class="ggrid">${GUIDES.map(guideCard).join('')}</div></div></section>${cta(undefined, undefined, '/contact')}</main>${footer()}`;

for (const g of GUIDES) {
  const table = g.table ? `<div class="tbl"><table><caption class="sr">העונות המומלצות לכל יעד</caption><thead><tr><th scope="col">יעד</th>${MONTHS.map(m => `<th scope="col">${m}</th>`).join('')}</tr></thead><tbody>
   ${DESTS.map(d => `<tr><td><a href="/d/${d.slug}">${d.name}</a></td>${SEASONS[d.slug].map((v, i) => `<td><span class="dot s${v}" role="img" aria-label="${MONTHS[i]}: ${['פחות מומלץ', 'טוב', 'הכי מומלץ'][v]}"></span></td>`).join('')}</tr>`).join('')}
   </tbody></table></div><div class="legend"><span><i class="dot s2"></i>הכי מומלץ</span><span><i class="dot s1"></i>טוב</span><span><i class="dot s0"></i>פחות מומלץ או עונה סגורה</span></div>` : '';
  const steps = g.slug === 'how-it-works';
  pages[`g/${g.slug}.html`] = head({ title: g.title, desc: g.excerpt, url: `/g/${g.slug}`, image: g.img }) + `
${phero({ image: g.img, title: g.title, sub: g.excerpt, crumbs: [['/', 'ראשי'], ['/guides', 'מדריכים'], [`/g/${g.slug}`, g.title]], credit: 'צילום: Unsplash', current: '/guides' })}
<main id="main"><section class="sec tight"><div class="wrap split">
 <div class="prose">
  ${steps ? `<ol class="steps">${g.sections.map(([t, p]) => `<li><h3>${t}</h3><p>${p}</p></li>`).join('')}</ol>` : g.sections.map(([t, p]) => `<h2>${t}</h2><p>${p}</p>`).join('')}
  <p style="margin-top:30px"><a class="more" href="/guides">לכל המדריכים${ic('arrL')}</a></p>
 </div>
 <div class="aside">${card('home')}</div>
</div></section>${table ? `<section class="sec white"><div class="wrap">${kick('לוח עונות')}<h2>מתי הכי נעים בכל יעד</h2>${table}</div></section>` : ''}</main>${footer()}`;
}

pages['about.html'] = head({ title: 'אודות', desc: 'Joseph Voyages: שירות קונסיירז׳ לחופשות יוקרה. מקשיבים למה שאתם מחפשים, ובונים חופשה שמתאימה בדיוק לכם.', url: '/about' }) + `
${phero({ title: 'קונסיירז׳ <span class="g">לחופשות יוקרה</span>', sub: 'אנחנו לא מנוע חיפוש. אנחנו מקשיבים, ובונים לכם חופשה.', crumbs: [['/', 'ראשי'], ['/about', 'אודות']], current: '/about' })}
<main id="main"><section class="sec tight"><div class="wrap split">
 <div class="prose">
  ${kick('Joseph Voyages')}<h2>החופשה שלכם, בתפירה אישית</h2>
  <p>Joseph Voyages הוא שירות קונסיירז׳ לחופשות יוקרה. אתם מספרים לנו מה אתם מחפשים, ואנחנו בונים חופשה שמתאימה בדיוק לכם: המלון, החדר, הטיסות וההעברות.</p>
  <p>בחרנו להתמקד ביעדים ובמלונות שישראלים אוהבים לחזור אליהם: יוון וקפריסין, דובאי ואבו דאבי, והיעדים הקלאסיים של אירופה. ואם יש לכם מלון אחר בראש, נבדוק גם אותו.</p>
  <h2>איך אנחנו עובדים</h2>
  <ol class="steps">${GUIDES[0].sections.map(([t, p]) => `<li><h3>${t}</h3><p>${p}</p></li>`).join('')}</ol>
  <h2>בואו נדבר</h2>
  <p>בטלפון או בוואטסאפ <a class="ltr" href="https://wa.me/${WA}">${PHONE}</a>, ובאינסטגרם <a class="ltr" href="${IG}" target="_blank" rel="noopener">@flyjosvoy</a>.</p>
 </div>
 <div class="aside">${card('home')}</div>
</div></section>${cta()}</main>${footer()}`;

pages['contact.html'] = head({ title: 'צור קשר', desc: 'דברו עם Joseph Voyages: וואטסאפ וטלפון 050 9292 544, אינסטגרם @flyjosvoy, או השאירו פרטים ונחזור עם הצעה עד סוף היום.', url: '/contact' }) + `
${phero({ title: 'בואו <span class="g">נדבר</span>', sub: 'השאירו פרטים ונחזור אליכם עד סוף היום, או כתבו לנו ישירות.', crumbs: [['/', 'ראשי'], ['/contact', 'צור קשר']], current: '/contact' })}
<main id="main"><section class="sec tight"><div class="wrap split">
 <div class="prose">
  <h2>הדרכים להגיע אלינו</h2>
  <ul class="serv">
   <li>${ic('chat')}<span>וואטסאפ: <a class="ltr" href="https://wa.me/${WA}" target="_blank" rel="noopener">${PHONE}</a></span></li>
   <li>${ic('phone')}<span>טלפון: <a class="ltr" href="tel:+${WA}">${PHONE}</a></span></li>
   <li>${ic('heart')}<span>אינסטגרם: <a class="ltr" href="${IG}" target="_blank" rel="noopener">@flyjosvoy</a></span></li>
  </ul>
  <p class="note">${ic('clock')}<span>על כל בקשה להצעה נחזור עד סוף היום, וברוב הפעמים הרבה לפני.</span></p>
 </div>
 <div class="aside">${card('home')}</div>
</div></section></main>${footer()}`;

pages['privacy.html'] = head({ title: 'מדיניות פרטיות', desc: 'מדיניות הפרטיות של Joseph Voyages.', url: '/privacy' }) + `
${phero({ title: 'מדיניות פרטיות', sub: 'עודכנה לאחרונה: דצמבר 2026', crumbs: [['/', 'ראשי'], ['/privacy', 'מדיניות פרטיות']] })}
<main id="main"><section class="sec tight"><div class="wrap prose">
 <h2>מי אחראי על המידע</h2><p>Joseph Voyages, שירות קונסיירז׳ לחופשות. בכל שאלה בנושא פרטיות אפשר לפנות אלינו בוואטסאפ או בטלפון <a class="ltr" href="https://wa.me/${WA}">${PHONE}</a>.</p>
 <h2>איזה מידע אנחנו אוספים</h2><p>מה שמסרתם בטופס: היעד או המלון, מספר המבוגרים וגילאי הילדים, האם תרצו טיסות, שם, טלפון, אימייל אם מסרתם, ומה שכתבתם בהערות. בנוסף נשמר מאיזה דף באתר נשלחה הבקשה ומאיזה ערוץ הגעתם, למשל קמפיין באינסטגרם.</p>
 <h2>למה אנחנו משתמשים בו</h2><p>רק כדי להכין עבורכם הצעה לחופשה ולחזור אליכם. לא נשלח לכם דיוור שיווקי בלי הסכמה נפרדת.</p>
 <h2>האם חובה למסור את המידע</h2><p>אין חובה חוקית למסור את המידע. בלי פרטי החופשה ופרטי הקשר לא נוכל להכין לכם הצעה ולחזור אליכם.</p>
 <h2>למי המידע מועבר</h2><p>לצוות של Joseph Voyages שמטפל בפנייה, ולספקי השירות שמפעילים עבורנו את האתר ואת קבלת הפניות: Vercel, שמאחסנת את האתר, ושירות Discord, שמעביר את הפנייה לצוות. אם בחרתם לשלוח את הבקשה בוואטסאפ, היא עוברת דרך WhatsApp. חלק מהספקים שומרים מידע בשרתים מחוץ לישראל. אנחנו לא מוכרים את המידע ולא מעבירים אותו לאחרים לצורכי שיווק.</p>
 <h2>עוגיות ומדידה</h2><p>האתר לא משתמש בעוגיות פרסום. פרטי הקמפיין שממנו הגעתם נשמרים בדפדפן רק לאורך הביקור.</p>
 <h2>כמה זמן נשמור את המידע</h2><p>כל עוד הוא נחוץ לטיפול בפנייה ולהזמנה, אם תתבצע. אפשר לבקש שנמחק אותו בכל שלב.</p>
 <h2>הזכויות שלכם</h2><p>אתם רשאים לעיין במידע שמסרתם, ולבקש לתקן או למחוק אותו. פנו אלינו בוואטסאפ או בטלפון <a class="ltr" href="https://wa.me/${WA}">${PHONE}</a>, ונטפל בבקשה.</p>
</div></section></main>${footer()}`;

pages['accessibility.html'] = head({ title: 'הצהרת נגישות', desc: 'הצהרת הנגישות של אתר Joseph Voyages.', url: '/accessibility' }) + `
${phero({ title: 'הצהרת נגישות', sub: 'עודכנה לאחרונה: דצמבר 2026', crumbs: [['/', 'ראשי'], ['/accessibility', 'הצהרת נגישות']] })}
<main id="main"><section class="sec tight"><div class="wrap prose">
 <p>אנחנו רוצים שכל אחד ואחת יוכלו לבקש מאיתנו הצעה לחופשה בקלות, כולל אנשים עם מוגבלות.</p>
 <h2>רמת הנגישות</h2><p>האתר הונגש ככל האפשר לפי התקן הישראלי 5568, המבוסס על הנחיות WCAG 2.0, ברמה AA.</p>
 <h2>מה עשינו באתר</h2><ul class="serv">
  <li>${ic('ok')}אפשר לנווט ולמלא את הטופס באמצעות המקלדת, עם סימון ברור של המיקום הנוכחי.</li>
  <li>${ic('ok')}קישור "דילוג לתוכן" בתחילת כל דף.</li>
  <li>${ic('ok')}לכל שדה יש תווית, והודעות שגיאה מופיעות בטקסט ליד השדה.</li>
  <li>${ic('ok')}מבנה כותרות מסודר, שפת הדף מוגדרת כעברית, ולתמונות יש טקסט חלופי.</li>
  <li>${ic('ok')}ניגודיות צבעים מספקת, והאתר מתאים לטלפונים ולהגדלת טקסט בדפדפן.</li>
  <li>${ic('ok')}כשמוגדרת במכשיר העדפה להפחתת תנועה, האנימציות נעצרות.</li></ul>
 <h2>מגבלות ידועות</h2><p>קישורים לשירותים חיצוניים, כמו WhatsApp או Instagram, מובילים לאתרים שאינם בשליטתנו.</p>
 <h2>נתקלתם בקושי?</h2><p>אם משהו באתר לא נגיש לכם, נשמח לשמוע ולעזור, וגם לקבל את הבקשה שלכם בדרך אחרת. פנו אלינו בוואטסאפ או בטלפון <a class="ltr" href="https://wa.me/${WA}">${PHONE}</a>.</p>
</div></section></main>${footer()}`;

pages['404.html'] = head({ title: 'הדף לא נמצא', desc: 'הדף לא נמצא.', url: '/404', noindex: true }) + `
${phero({ title: 'הדף <span class="g">לא נמצא</span>', sub: 'אולי הקישור השתנה. אפשר לחזור לדף הבית או לבחור יעד.', crumbs: [['/', 'ראשי'], ['/404', 'לא נמצא']] })}
<main id="main"><section class="sec tight"><div class="wrap"><div class="dgrid">${DESTS.slice(0, 4).map(destCard).join('')}</div><p style="margin-top:30px"><a class="btn gold" href="/">לדף הבית${ic('arrL')}</a></p></div></section></main>${footer()}`;

/* ---------- write ---------- */
let n = 0;
const based = html => !BASE ? html : html
  .replace(/(href|src)="\/(?!\/)/g, `$1="${BASE}/`)
  .replace(/srcset="([^"]*)"/g, (m, v) => `srcset="${v.replace(/\/img\//g, `${BASE}/img/`)}"`);
for (const [file, html] of Object.entries(pages)) {
  if (BASE && file === '404.html') continue;
  const out = path.join(OUT, file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  let page = based(html.replace(/\n\s*\n/g, '\n'));
  if (LEAD) page = page.replace('<html lang="he" dir="rtl">', `<html lang="he" dir="rtl" data-lead="${LEAD}">`);
  fs.writeFileSync(out, page);
  n++;
}
if (OUT !== ROOT) {
  for (const dir of ['img', 'fonts', 'assets']) if (fs.existsSync(path.join(ROOT, dir))) fs.cpSync(path.join(ROOT, dir), path.join(OUT, dir), { recursive: true });
  if (fs.existsSync(path.join(ROOT, 'favicon.svg'))) fs.copyFileSync(path.join(ROOT, 'favicon.svg'), path.join(OUT, 'favicon.svg'));
  if (BASE) { const c = path.join(OUT, 'assets/site.css'); fs.writeFileSync(c, fs.readFileSync(c, 'utf8').replace(/url\(\/fonts\//g, `url(${BASE}/fonts/`)); }
}
const urls = Object.keys(pages).filter(f => f !== '404.html').map(f => '/' + f.replace(/(^|\/)index\.html$/, '').replace(/\.html$/, ''));
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `<url><loc>${SITE}${u}</loc></url>`).join('\n')}\n</urlset>\n`);
if (!BASE) fs.writeFileSync(path.join(OUT, 'robots.txt'), `User-agent: *\nAllow: /\nDisallow: /api/\nSitemap: ${SITE}/sitemap.xml\n`);
fs.writeFileSync(CATALOG, '// Generated by build/build.js from build/data.js: what the form may send.\nmodule.exports = ' + JSON.stringify({ dests: Object.fromEntries(DESTS.map(d => [d.slug, d.name])), hotels: HOTELS.map(h => h.name) }, null, 1) + ';\n');
console.log(`built ${n} pages for ${SITE}`);
