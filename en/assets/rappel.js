// Date d'affectation : on demande à l'étudiant s'il la connaît, on affiche le compte à rebours
// et, une fois le site en ligne, on inscrit l'étudiant aux rappels hebdomadaires par e-mail.
(() => {
  let s; try { s = JSON.parse(localStorage.getItem('ee-session') || 'null'); } catch (_) { s = null; }
  if (!s || !s.email) return;
  const KEY = 'ee-affect:' + s.email, API = document.documentElement.dataset.rappelApi || '';
  const DAY = 864e5, $ = q => document.querySelector(q);
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (_) { return null; } };
  const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
  const parse = v => { const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || ''); return m ? new Date(+m[1], m[2] - 1, +m[3]) : null; };
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const left = a => { const d = a && parse(a.date); return d ? Math.round((d - today()) / DAY) : null; };
  const nice = v => parse(v).toLocaleDateString('en-GB', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});

  function write(a) {
    a.maj = Date.now(); localStorage.setItem(KEY, JSON.stringify(a)); countdown();
    if (API) fetch(API, {method: 'POST', body: JSON.stringify({action: 'rappel', email: s.email, jeton: s.jeton || '', prenom: s.prenom || '', ecole: s.school || '',
      date: a.inconnue ? '' : a.date, actif: !!a.rappel && !a.inconnue && !!a.date})}).catch(() => {});
  }

  // ---- compte à rebours (liste de vœux, mon espace) ----
  function countdown() {
    const a = read(), n = left(a);
    document.querySelectorAll('[data-affect-cd]').forEach(el => {
      if (n == null || n < 0) { el.hidden = true; return; }
      el.hidden = false;
      el.innerHTML = n === 0 ? '<b>It’s today.</b> Good luck with your placement!'
        : n === 1 ? '<b>It’s tomorrow.</b> Your placement date is ' + nice(a.date) + '.'
        : '<b>D-' + n + '</b> until your placement · ' + nice(a.date);
      el.classList.toggle('aff-hot', n <= 7);
    });
  }
  window.EE = window.EE || {}; window.EE.affect = {read, write, left, KEY};
  countdown();

  // ---- Mon espace : formulaire ----
  const f = $('[data-form=affect]');
  if (f) {
    const a = read() || {};
    const d = f.elements.date, x = f.elements.inconnue, r = f.elements.rappel, note = f.querySelector('.aff-note');
    const t = today(); d.min = iso(t); d.max = iso(new Date(t.getFullYear() + 2, t.getMonth(), t.getDate()));
    d.value = a.date || ''; x.checked = !!a.inconnue; r.checked = !!a.rappel;  // consentement : jamais coché par défaut
    const sync = () => { d.disabled = x.checked; r.closest('.me-tog').classList.toggle('off', x.checked); r.disabled = x.checked; };
    x.addEventListener('change', sync); sync();
    if (note) note.hidden = !!API;
    f.addEventListener('submit', e => { e.preventDefault();
      const o = f.querySelector('.me-ok');
      if (!x.checked && !parse(d.value)) { o.textContent = 'Pick a date, or tick “I don’t know it yet”.'; d.focus(); return; }
      if (!x.checked && parse(d.value) < today()) { o.textContent = 'This date has already passed.'; d.focus(); return; }
      write({date: x.checked ? '' : d.value, inconnue: x.checked, rappel: r.checked, snooze: x.checked ? Date.now() + 7 * DAY : 0});
      o.textContent = x.checked ? 'Noted: we’ll ask you again in a week.' : r.checked ? 'Saved. First reminder next Monday.' : 'Saved.';
      setTimeout(() => o.textContent = '', 3500);
    });
    return; // pas de question en surimpression sur la page qui contient déjà le formulaire
  }

  // ---- la question, posée une fois (puis chaque semaine tant que la date est inconnue) ----
  const a = read();
  const ask = !a || (!a.date && (a.snooze || 0) < Date.now()) || (a.date && left(a) < 0 && (a.snooze || 0) < Date.now());
  if (!ask) return;

  setTimeout(() => {
    const w = document.createElement('div'); w.className = 'aff-sheet'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'false'); w.setAttribute('aria-labelledby', 'aff-t');
    const t = today();
    w.innerHTML = '<button type="button" class="aff-x" aria-label="Later">×</button>'
      + '<span class="kicker">Quick question</span><h2 id="aff-t">Do you know your placement date?</h2>'
      + '<p class="aff-p">The day you find out which partner university you’re going to. Tell us and we’ll let you know every week how much time you have left, so your wishlist is ready in time.</p>'
      + '<div class="aff-step aff-1"><button type="button" class="btn btn-primary btn-sm" data-a="oui">Yes, I know it</button><button type="button" class="btn btn-ghost btn-sm" data-a="non">Not yet</button></div>'
      + '<form class="aff-step aff-2" hidden><label class="fq-t" for="aff-d">My placement date</label><input class="fq-in" type="date" id="aff-d" required min="' + iso(t) + '" max="' + iso(new Date(t.getFullYear() + 2, t.getMonth(), t.getDate())) + '">'
      + '<label class="aff-chk"><input type="checkbox"> A little reminder every Monday until the big day</label>'
      + '<button class="btn btn-primary btn-sm" type="submit">Save</button><span class="aff-err" role="status"></span></form>'
      + '<p class="aff-step aff-3" hidden></p>';
    document.body.appendChild(w);
    requestAnimationFrame(() => w.classList.add('in'));
    const close = () => { w.classList.remove('in'); setTimeout(() => w.remove(), 400); document.removeEventListener('keydown', esc); };
    const later = days => { const b = read() || {}; b.snooze = Date.now() + days * DAY; if (!b.date || left(b) < 0) { b.date = ''; b.inconnue = true; } write(b); };
    const esc = e => { if (e.key === 'Escape') { later(3); close(); } };
    document.addEventListener('keydown', esc);
    w.querySelector('.aff-x').onclick = () => { later(3); close(); };
    const done = html => { w.querySelector('.aff-1').hidden = true; w.querySelector('.aff-2').hidden = true; const p = w.querySelector('.aff-3'); p.innerHTML = html; p.hidden = false; setTimeout(close, 4200); };
    w.querySelector('[data-a=non]').onclick = () => { later(7); done('No worries. We’ll ask you again in a week. You can also add it whenever you like in <a href="' + EE.href('mon-espace/') + '#affectation">My space</a>.'); };
    w.querySelector('[data-a=oui]').onclick = () => { w.querySelector('.aff-1').hidden = true; const f2 = w.querySelector('.aff-2'); f2.hidden = false; f2.querySelector('input[type=date]').focus(); };
    w.querySelector('.aff-2').addEventListener('submit', e => { e.preventDefault();
      const v = w.querySelector('#aff-d').value, rp = w.querySelector('.aff-chk input').checked, err = w.querySelector('.aff-err');
      if (!parse(v)) { err.textContent = 'Pick a date.'; return; }
      if (parse(v) < today()) { err.textContent = 'This date has already passed.'; return; }
      write({date: v, inconnue: false, rappel: rp, snooze: 0});
      const n = left(read());
      done('<b>Got it' + (s.prenom ? ', ' + s.prenom.replace(/[<>&]/g, '') : '') + '.</b> ' + (n === 0 ? 'It’s today, good luck!' : 'D-' + n + ' until your placement.') + (rp ? ' First reminder next Monday.' : ''));
    });
  }, 1800);
})();
