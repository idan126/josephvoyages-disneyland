/* Joseph Voyages: menu, night sky, and the two step quote card. */
(() => {
  const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const WA = '972509292544';
  const RM = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* menu on small screens */
  const mb = $('.mbtn'), nav = $('.nav');
  if (mb && nav) {
    const close = () => { nav.classList.remove('open'); mb.setAttribute('aria-expanded', 'false'); };
    mb.addEventListener('click', () => { const o = nav.classList.toggle('open'); mb.setAttribute('aria-expanded', String(o)); });
    document.addEventListener('click', e => { if (nav.classList.contains('open') && !nav.contains(e.target) && !mb.contains(e.target)) close(); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { close(); mb.focus(); } });
  }

  /* stars */
  $$('.sky').forEach(sky => {
    let h = '';
    for (let i = 0; i < 70; i++) {
      const s = (Math.random() * 1.8 + 0.6).toFixed(1);
      h += `<i style="top:${(Math.random() * 100).toFixed(1)}%;left:${(Math.random() * 100).toFixed(1)}%;width:${s}px;height:${s}px;--o:${(Math.random() * 0.6 + 0.2).toFixed(2)};--d:${(Math.random() * 4 + 3).toFixed(1)}s;--dl:${(Math.random() * 5).toFixed(1)}s"></i>`;
    }
    sky.insertAdjacentHTML('afterbegin', h);
  });

  /* campaign source, kept for this visit */
  let utm = {};
  try {
    utm = JSON.parse(sessionStorage.getItem('jv_utm') || '{}');
    const q = new URLSearchParams(location.search);
    for (const k of ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content', 'utm_term', 'fbclid']) if (q.get(k)) utm[k] = q.get(k).slice(0, 120);
    sessionStorage.setItem('jv_utm', JSON.stringify(utm));
  } catch (e) { /* storage blocked */ }

  let cfg = null;
  const cfgP = fetch('/api/config', { cache: 'no-store' }).then(r => (r.ok ? r.json() : null)).then(j => { cfg = j; }).catch(() => {});
  const ageTxt = a => (a === '0' ? 'פחות משנה' : a === '1' ? 'שנה' : `${a} שנים`);

  $$('form.lead').forEach(card => {
    const ctx = card.dataset.ctx;
    const panes = $$('.pane', card), bars = $$('.bar i', card), next = $('.next', card), nextT = $('.next span', card);
    const back = $('.back', card), stepNo = $('.stepno', card), thanks = $('.thanks', card), agesBox = $('.ages', card);
    let cur = 1;
    const val = { adults: 2, children: 0 };

    const ages = () => {
      const old = $$('select', agesBox).map(s => s.value);
      agesBox.innerHTML = Array.from({ length: val.children }, (_, i) => {
        const id = `${card.id}-age${i}`;
        const opts = Array.from({ length: 18 }, (_, a) => `<option value="${a}"${String(a) === old[i] ? ' selected' : ''}>${ageTxt(String(a))}</option>`).join('');
        return `<div class="f"><label class="lbl" for="${id}">גיל ילד/ה ${i + 1} בזמן החופשה</label><select id="${id}" data-age aria-describedby="${id}-e"><option value="">בחירה</option>${opts}</select><p class="fe" id="${id}-e"></p></div>`;
      }).join('');
    };
    const setV = (k, v) => {
      const st = $(`.stp[data-k=${k}]`, card), mn = +st.dataset.min, mx = +st.dataset.max;
      v = Math.max(mn, Math.min(mx, v)); val[k] = v;
      $('output', st).textContent = v;
      $('[data-d="-1"]', st).disabled = v <= mn; $('[data-d="1"]', st).disabled = v >= mx;
      if (k === 'children') ages();
    };
    $$('.stp', card).forEach(st => st.addEventListener('click', e => {
      const b = e.target.closest('button'); if (!b || b.disabled) return;
      setV(st.dataset.k, val[st.dataset.k] + Number(b.dataset.d));
    }));
    setV('adults', 2); setV('children', 0);

    const err = (el, msg) => {
      const box = document.getElementById(el.getAttribute('aria-describedby') || '');
      if (box) box.textContent = msg;
      el.setAttribute('aria-invalid', msg ? 'true' : 'false');
      return !msg;
    };
    const clear = e => { if (e.target.getAttribute && e.target.getAttribute('aria-invalid') === 'true') err(e.target, ''); };
    card.addEventListener('input', clear); card.addEventListener('change', clear);

    const check = step => {
      let first = null;
      const need = (el, bad, msg) => { if (bad) { err(el, msg); if (!first) first = el; } else err(el, ''); };
      if (step === 1) {
        const d = $('select[name=dest]', card);
        if (d) need(d, !d.value, 'נא לבחור יעד, או "עוד לא החלטנו".');
        $$('select[data-age]', card).forEach((s, i) => need(s, s.value === '', `נא לבחור את הגיל של ילד/ה ${i + 1}.`));
      } else {
        const n = $('[name=name]', card), p = $('[name=phone]', card), m = $('[name=email]', card);
        need(n, n.value.trim().length < 2, 'נא לכתוב שם מלא.');
        need(p, p.value.replace(/\D/g, '').length < 9, 'נא לכתוב מספר טלפון תקין.');
        need(m, m.value.trim() !== '' && !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(m.value.trim()), 'כתובת המייל לא נראית תקינה.');
      }
      if (first) first.focus();
      return !first;
    };

    const go = n => {
      const dir = n > cur ? 'fw' : 'bw'; cur = n;
      panes.forEach(p => {
        const on = Number(p.dataset.step) === n; p.hidden = !on; p.classList.remove('fw', 'bw');
        if (on && !RM) { void p.offsetWidth; p.classList.add(dir); }
      });
      bars.forEach((b, i) => { b.classList.toggle('on', i + 1 === n); b.classList.toggle('done', i + 1 < n); });
      stepNo.textContent = `שלב ${n} מתוך 2`;
      back.hidden = n === 1; nextT.textContent = n === 2 ? 'שליחת הבקשה' : 'המשך'; next.classList.toggle('final', n === 2);
      const h = $(`.pane[data-step="${n}"] h2`, card); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); }
      if (card.getBoundingClientRect().top < 0) card.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
    };
    back.addEventListener('click', () => go(1));

    const data = () => {
      const d = $('[name=dest]', card), h = $('[name=hotel]', card), fl = $('input[name=flights]:checked', card);
      const destName = d && d.tagName === 'SELECT' ? d.options[d.selectedIndex].textContent : (card.dataset.destName || '');
      return {
        dest: d ? d.value : '', dest_name: destName, hotel: h ? h.value : '',
        adults: val.adults, child_ages: $$('select[data-age]', card).map(s => Number(s.value)), flights: fl ? fl.value : '',
        full_name: $('[name=name]', card).value.trim(), phone: $('[name=phone]', card).value.trim(),
        email: $('[name=email]', card).value.trim(), notes: $('[name=notes]', card).value.trim(),
        website: $('[name=website]', card).value, page: location.pathname, utm,
      };
    };
    const waText = x => {
      const L = ['היי, אשמח להצעה אישית לחופשה', ''];
      const add = (k, v) => { if (v !== '' && v != null) L.push(`*${k}:* ${v}`); };
      add('יעד', x.dest_name); add('מלון', x.hotel || (ctx === 'dest' ? 'תמליצו לנו' : ''));
      add('מבוגרים', x.adults);
      add('ילדים', x.child_ages.length ? `${x.child_ages.length} (גילאים: ${x.child_ages.map(a => ageTxt(String(a))).join(', ')})` : '0');
      add('טיסות', x.flights === 'yes' ? 'כן, גם טיסות' : x.flights === 'no' ? 'רק מלון' : '');
      add('שם', x.full_name); add('טלפון', x.phone); add('אימייל', x.email); add('מתי ומה חשוב לנו', x.notes);
      return L.join('\n');
    };

    const finish = (ok, x) => {
      ['.ch', '.cb', '.cf'].forEach(s => { $(s, card).hidden = true; });
      thanks.hidden = false;
      $('.t-ok', thanks).hidden = !ok; $('.t-wa', thanks).hidden = ok;
      $$('a.wa-go', thanks).forEach(a => { a.href = `https://wa.me/${WA}?text=${encodeURIComponent(waText(x))}`; });
      thanks.focus({ preventScroll: true });
      card.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
      document.body.classList.add('sent');
    };

    card.addEventListener('submit', async e => {
      e.preventDefault();
      if (cur === 1) { if (check(1)) go(2); return; }
      if (!check(2)) return;
      const x = data();
      next.setAttribute('aria-busy', 'true'); nextT.textContent = 'שולחים…';
      let ok = false;
      await cfgP;
      if (cfg && cfg.discord) {
        try { const r = await fetch(document.documentElement.dataset.lead || '/api/lead', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(x) }); ok = r.ok; } catch (_) { ok = false; }
      }
      next.removeAttribute('aria-busy');
      finish(ok, x);
    });
  });

  /* floating "get an offer" button on phones */
  const fab = $('.fab'), first = $('form.lead');
  if (fab && first && 'IntersectionObserver' in window) {
    const wa = $('.wa');
    new IntersectionObserver(([en]) => { const on = !en.isIntersecting && !document.body.classList.contains('sent'); fab.classList.toggle('show', on); if (wa) wa.classList.toggle('show', !en.isIntersecting); }).observe(first);
    fab.addEventListener('click', e => {
      e.preventDefault(); first.scrollIntoView({ behavior: RM ? 'auto' : 'smooth', block: 'start' });
      setTimeout(() => { const h = $('.pane:not([hidden]) h2', first); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); } }, RM ? 0 : 600);
    });
  } else { const wa = $('.wa'); if (wa) wa.classList.add('show'); }
})();
