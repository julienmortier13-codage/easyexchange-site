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
  const nice = v => parse(v).toLocaleDateString('fr-FR', {weekday: 'long', day: 'numeric', month: 'long', year: 'numeric'});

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
      el.innerHTML = n === 0 ? '<b>C\'est aujourd\'hui.</b> Bonne chance pour ton affectation !'
        : n === 1 ? '<b>C\'est demain.</b> Ton affectation tombe ' + nice(a.date) + '.'
        : '<b>J-' + n + '</b> avant ton affectation · ' + nice(a.date);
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
      if (!x.checked && !parse(d.value)) { o.textContent = 'Choisis une date, ou coche « Je ne la connais pas encore ».'; d.focus(); return; }
      if (!x.checked && parse(d.value) < today()) { o.textContent = 'Cette date est déjà passée.'; d.focus(); return; }
      write({date: x.checked ? '' : d.value, inconnue: x.checked, rappel: r.checked, snooze: x.checked ? Date.now() + 7 * DAY : 0});
      o.textContent = x.checked ? 'Noté : on te la redemandera dans une semaine.' : r.checked ? 'Enregistré. Premier rappel lundi prochain.' : 'Enregistré.';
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
    w.innerHTML = '<button type="button" class="aff-x" aria-label="Plus tard">×</button>'
      + '<span class="kicker">Petite question</span><h2 id="aff-t">Tu connais ta date d\'affectation ?</h2>'
      + '<p class="aff-p">Le jour où tu sauras dans quelle université partenaire tu pars. Donne-la-nous et on te prévient chaque semaine du temps qu\'il te reste, pour que tes vœux soient prêts à temps.</p>'
      + '<div class="aff-step aff-1"><button type="button" class="btn btn-primary btn-sm" data-a="oui">Oui, je la connais</button><button type="button" class="btn btn-ghost btn-sm" data-a="non">Pas encore</button></div>'
      + '<form class="aff-step aff-2" hidden><label class="fq-t" for="aff-d">Ma date d\'affectation</label><input class="fq-in" type="date" id="aff-d" required min="' + iso(t) + '" max="' + iso(new Date(t.getFullYear() + 2, t.getMonth(), t.getDate())) + '">'
      + '<label class="aff-chk"><input type="checkbox"> Un petit rappel chaque lundi jusqu\'au jour J</label>'
      + '<button class="btn btn-primary btn-sm" type="submit">Enregistrer</button><span class="aff-err" role="status"></span></form>'
      + '<p class="aff-step aff-3" hidden></p>';
    document.body.appendChild(w);
    requestAnimationFrame(() => w.classList.add('in'));
    const close = () => { w.classList.remove('in'); setTimeout(() => w.remove(), 400); document.removeEventListener('keydown', esc); };
    const later = days => { const b = read() || {}; b.snooze = Date.now() + days * DAY; if (!b.date || left(b) < 0) { b.date = ''; b.inconnue = true; } write(b); };
    const esc = e => { if (e.key === 'Escape') { later(3); close(); } };
    document.addEventListener('keydown', esc);
    w.querySelector('.aff-x').onclick = () => { later(3); close(); };
    const done = html => { w.querySelector('.aff-1').hidden = true; w.querySelector('.aff-2').hidden = true; const p = w.querySelector('.aff-3'); p.innerHTML = html; p.hidden = false; setTimeout(close, 4200); };
    w.querySelector('[data-a=non]').onclick = () => { later(7); done('Pas de souci. On te reposera la question dans une semaine. Tu peux aussi l\'ajouter quand tu veux dans <a href="' + EE.href('mon-espace/') + '#affectation">Mon espace</a>.'); };
    w.querySelector('[data-a=oui]').onclick = () => { w.querySelector('.aff-1').hidden = true; const f2 = w.querySelector('.aff-2'); f2.hidden = false; f2.querySelector('input[type=date]').focus(); };
    w.querySelector('.aff-2').addEventListener('submit', e => { e.preventDefault();
      const v = w.querySelector('#aff-d').value, rp = w.querySelector('.aff-chk input').checked, err = w.querySelector('.aff-err');
      if (!parse(v)) { err.textContent = 'Choisis une date.'; return; }
      if (parse(v) < today()) { err.textContent = 'Cette date est déjà passée.'; return; }
      write({date: v, inconnue: false, rappel: rp, snooze: 0});
      const n = left(read());
      done('<b>C\'est noté' + (s.prenom ? ', ' + s.prenom.replace(/[<>&]/g, '') : '') + '.</b> ' + (n === 0 ? 'C\'est aujourd\'hui, bonne chance !' : 'J-' + n + ' avant ton affectation.') + (rp ? ' Premier rappel lundi prochain.' : ''));
    });
  }, 1800);
})();
