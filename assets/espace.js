// Mon espace : profil, projet d'échange, aperçu de la liste de vœux, favoris, réglages, données.
(() => {
  const root = document.querySelector('.me'); if (!root || !window.EE) return;
  let s = null; try { s = JSON.parse(localStorage.getItem('ee-session')); } catch (_) {}
  if (!s) return;
  const $ = q => root.querySelector(q), $$ = q => [...root.querySelectorAll(q)], EE = window.EE;
  const K = {prefs: 'ee-prefs:' + s.email, proj: 'ee-projet:' + s.email, rank: 'ee-rank:' + s.email};
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const ok = (form, t) => { const o = form.querySelector('.me-ok') || form.parentElement.querySelector('.me-ok'); if (!o) return; o.textContent = t; clearTimeout(o._t); o._t = setTimeout(() => o.textContent = '', 2600); };
  const heart = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.3C1.4 7.8 3.6 4.5 7 4.5c2 0 3.6 1.1 5 2.9 1.4-1.8 3-2.9 5-2.9 3.4 0 5.6 3.3 4.3 6.7-1.8 4.7-9.3 9.3-9.3 9.3z"/></svg>';

  // ---- en-tête + profil ----
  function head() {
    const ini = (((s.prenom || '')[0] || '') + ((s.nom || '')[0] || '')).toUpperCase() || 'E';
    $('.me-av').textContent = ini;
    $('.me-name').textContent = [s.prenom, s.nom].filter(Boolean).join(' ') || 'Mon espace';
    $('.me-sub').textContent = s.school || '';
    document.querySelectorAll('.acc-btn').forEach(a => { a.textContent = ini; a.classList.add('on'); });
    EE.avatar.apply(); avUI();
  }
  function avUI() { const has = !!EE.avatar.get(); $$('.me-av-acts [data-av-pick]').forEach(b => b.textContent = has ? 'Changer la photo' : 'Ajouter une photo'); const rm = $('[data-av-rm]'); if (rm) rm.hidden = !has; }
  head();
  const pf = $('[data-form=profil]');
  pf.prenom.value = s.prenom || ''; pf.nom.value = s.nom || '';
  $('.me-school').textContent = s.school || ''; $('.me-mail').textContent = s.email || '';
  // campus de départ
  const cs = pf.campus, ca = pf.campus_autre;
  if (cs) {
    cs.innerHTML = EE.CAMPUS.map(c => `<option value="${c.id}">${c.n} (${c.c})</option>`).join('') + '<option value="autre">Autre ville…</option>';
    let cur = null; try { cur = JSON.parse(localStorage.getItem(EE.campus.key()) || 'null'); } catch (_) {}
    cs.value = cur && cur.id ? cur.id : 'marseille'; if (cur && cur.id === 'autre') ca.value = cur.n || '';
    const sync = () => { ca.hidden = cs.value !== 'autre'; if (!ca.hidden) ca.focus(); };
    cs.addEventListener('change', sync); ca.hidden = cs.value !== 'autre';
  }
  pf.addEventListener('submit', e => { e.preventDefault();
    s.prenom = pf.prenom.value.trim().slice(0, 40); s.nom = pf.nom.value.trim().slice(0, 40);
    if (cs) { const v = cs.value === 'autre' ? (ca.value.trim() ? {id: 'autre', n: ca.value.trim().slice(0, 40)} : null) : {id: cs.value}; EE.campus.set(v); }
    put('ee-session', s); head(); ok(pf, 'Enregistré'); });

  // ---- mon projet ----
  const pj = $('[data-form=projet]'), P = get(K.proj, {});
  $$('[data-form=projet] [name]').forEach(el => { const v = P[el.name]; if (v == null) return; if (el.type === 'radio') el.checked = el.value === v; else el.value = v; });
  $$('[data-pref-multi]').forEach(el => el.checked = (P[el.dataset.prefMulti] || []).includes(el.value));
  pj.addEventListener('submit', e => { e.preventDefault(); const o = {};
    $$('[data-form=projet] [name]').forEach(el => { if (el.type === 'radio') { if (el.checked) o[el.name] = el.value; } else if (el.value) o[el.name] = el.value; });
    $$('[data-pref-multi]').forEach(el => { const g = el.dataset.prefMulti; o[g] = o[g] || []; if (el.checked) o[g].push(el.value); });
    put(K.proj, o); ok(pj, 'Enregistré'); });

  // ---- aperçu du podium + favoris ----
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  function lg(f, cls) { const l = mk('span', cls); if (f.l) { const im = mk('img'); im.src = (/^data:/.test(f.l) ? f.l : EE.ROOT + f.l); im.alt = ''; im.loading = 'lazy'; l.appendChild(im); } else l.textContent = f.i || ''; return l; }
  function render() {
    const favs = EE.favs.read(), m = new Map(favs.map(f => [f.id, f])), rank = get(K.rank, []);
    const top = $('.me-top3'); top.innerHTML = '';
    for (let i = 0; i < 3; i++) { const f = m.get(rank[i]); const li = mk('li', 'm3 m3-' + (i + 1) + (f ? '' : ' empty'));
      li.append(mk('span', 'm3-n', i + 1)); if (f) { li.append(lg(f, 'm3-lg')); const t = mk('span', 'm3-t'); t.append(mk('b', '', f.n), mk('small', '', f.c || '')); if (window.recoHTML) t.insertAdjacentHTML('beforeend', recoHTML(f.id, true)); li.append(t); } else li.append(mk('span', 'm3-t', 'Place libre'));
      top.appendChild(li); }
    $('.me-count').textContent = favs.length ? '(' + favs.length + ')' : '';
    const list = $('.me-favs'), empty = $('.me-empty'); empty.hidden = favs.length > 0; list.hidden = !favs.length; list.innerHTML = '';
    for (const f of favs) {
      const card = mk('div', 'mfav'), a = mk('a', 'mfav-in'); a.href = EE.href(f.h || 'destinations/');
      const tx = mk('span', 'mfav-tx'); tx.append(mk('b', '', f.n), mk('small', '', f.c || '')); if (window.recoHTML) tx.insertAdjacentHTML('beforeend', recoHTML(f.id, true)); tx.append(mk('span', 'mfav-go', (f.h || '').startsWith('temoignages/') ? 'Lire les témoignages →' : 'Voir le pays →'));
      a.append(lg(f, 'mfav-lg'), tx);
      const rm = mk('button', 'fav on'); rm.type = 'button'; rm.setAttribute('aria-pressed', 'true'); rm.setAttribute('aria-label', 'Retirer ' + f.n + ' de mes favoris'); rm.title = 'Retirer des favoris';
      rm.dataset.fav = JSON.stringify({id: f.id, n: f.n, c: f.c, h: f.h, l: f.l, i: f.i}); rm.innerHTML = heart;
      card.append(a, rm); list.appendChild(card);
    }
  }
  document.addEventListener('ee-favs', render); render();

  // ---- réglages ----
  const prefs = get(K.prefs, {});
  $$('[data-pref]').forEach(el => { el.checked = !!prefs[el.dataset.pref];
    el.addEventListener('change', () => { prefs[el.dataset.pref] = el.checked; put(K.prefs, prefs);
      if (el.dataset.pref === 'motion') document.documentElement.classList.toggle('calm', el.checked);
      if (el.dataset.pref === 'globe') document.documentElement.classList.toggle('globe-still', el.checked);
      if (el.dataset.pref === 'contact') contactPref(el.checked);
      if (el.dataset.pref === 'nostats') { try { el.checked ? localStorage.setItem('umami.disabled', '1') : localStorage.removeItem('umami.disabled'); } catch (_) {} } }); });
  // « Ne pas compter mes visites » : Umami lit lui-même umami.disabled, on garde la case alignée dessus
  try { const ns = $('[data-pref="nostats"]'); if (ns) ns.checked = !!localStorage.getItem('umami.disabled'); } catch (_) {}
  function contactPref(on) {
    const API = document.documentElement.dataset.rappelApi || '', n = $('.me-contact-note');
    if (API) fetch(API, {method: 'POST', body: JSON.stringify({action: 'contact-pref', compte: s.email, jeton: s.jeton || '', accepte: on})}).catch(() => {});
    if (!n) return;
    n.textContent = !API ? 'Aperçu du site : ton choix est enregistré. Il s\'appliquera à tes témoignages une fois le site en ligne.'
      : on ? 'On t\'envoie un e-mail de confirmation sur ton adresse perso : les questions reprendront dès que tu auras cliqué dessus.'
      : 'C\'est fait : tu ne recevras plus de questions.';
    n.hidden = false;
  }

  // ---- mes données ----
  const box = $('#donnees');
  box.addEventListener('click', async e => { const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
    if (a === 'copy') { const data = {compte: {prenom: s.prenom, nom: s.nom, ecole: s.school, email: s.email}, projet: get(K.proj, {}), favoris: EE.favs.read().map(f => f.n), liste_de_voeux: get(K.rank, []).map((id, i) => (i + 1) + '. ' + ((EE.favs.read().find(f => f.id === id) || {}).n || 'place libre')), reglages: get(K.prefs, {}), photo_de_profil: EE.avatar.get() ? 'oui (enregistrée sur cet appareil)' : 'non'};
      try { await navigator.clipboard.writeText(JSON.stringify(data, null, 2)); ok(box, 'Copié dans le presse-papiers'); } catch (_) { ok(box, 'Copie impossible ici'); } }
    if (a === 'wipe') box.querySelector('.me-confirm').hidden = false;
    if (a === 'wipe-no') box.querySelector('.me-confirm').hidden = true;
    if (a === 'wipe-yes') { EE.favs.write([]); try { localStorage.removeItem(K.rank); } catch (_) {} box.querySelector('.me-confirm').hidden = true; render(); document.querySelectorAll('[data-fav]').forEach(x => x.classList.remove('on')); ok(box, 'Favoris et liste de vœux effacés'); }
  });
  root.querySelector('[data-logout]').addEventListener('click', async () => {
    // côté serveur : invalide tous les jetons de ce compte (un jeton copié ailleurs ne sert plus à rien)
    const API = document.documentElement.dataset.rappelApi || '';
    if (API && s && s.jeton) await fetch(API, {method: 'POST', body: JSON.stringify({action: 'deconnexion', compte: s.email, jeton: s.jeton})}).catch(() => {});
    try { localStorage.removeItem('ee-session'); } catch (_) {} location.replace(EE.href('connexion/')); });

  // onglets : surligne la section visible
  const tabs = $$('.me-tabs a'); const io = new IntersectionObserver(es => es.forEach(en => { if (en.isIntersecting) tabs.forEach(t => t.classList.toggle('on', t.getAttribute('href') === '#' + en.target.id)); }), {rootMargin: '-40% 0px -55% 0px'});
  $$('.me-card[id]').forEach(c => io.observe(c));

  // ---- photo de profil : choisir, cadrer (glisser + zoom), enregistrer en petit ----
  const file = $('#me-av-file');
  $$('[data-av-pick]').forEach(b => b.addEventListener('click', () => file.click()));
  const rmb = $('[data-av-rm]');
  if (rmb) rmb.addEventListener('click', () => { EE.avatar.set(null); head(); });
  file.addEventListener('change', () => {
    const f = file.files && file.files[0]; file.value = '';
    if (!f) return;
    if (!/^image\//.test(f.type)) return alertBox('Ce fichier n\'est pas une image.');
    if (f.size > 20e6) return alertBox('Image trop lourde (20 Mo maximum).');
    const url = URL.createObjectURL(f), im = new Image();
    im.onload = () => cropper(im, url);
    im.onerror = () => { URL.revokeObjectURL(url); alertBox('Impossible de lire cette image. Essaie une photo en JPG ou PNG.'); };
    im.src = url;
  });
  function alertBox(t) { const o = $('.me-av-acts'); let m = o.querySelector('.me-av-err'); if (!m) { m = mk('span', 'me-av-err'); m.setAttribute('role', 'status'); o.appendChild(m); } m.textContent = t; setTimeout(() => m.textContent = '', 4000); }
  function cropper(im, url) {
    const S = 260, ov = mk('div', 'avc'), box = mk('div', 'avc-box');
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Cadrer ma photo');
    box.innerHTML = '<h2 class="h3">Cadre ta photo</h2><p class="muted">Glisse pour placer ton visage. Pour zoomer : pince avec deux doigts ou utilise le curseur.</p>'
      + '<div class="avc-view"><canvas width="' + S * 2 + '" height="' + S * 2 + '"></canvas></div>'
      + '<label class="avc-zoom"><span aria-hidden="true">−</span><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom"><span aria-hidden="true">+</span></label>'
      + '<div class="avc-acts"><button type="button" class="btn btn-ghost btn-sm" data-c="no">Annuler</button><button type="button" class="btn btn-primary btn-sm" data-c="ok">Enregistrer</button></div>';
    ov.appendChild(box); document.body.appendChild(ov); document.documentElement.classList.add('avc-open');
    const cv = box.querySelector('canvas'), g = cv.getContext('2d'), zr = box.querySelector('input');
    const base = Math.max(S / im.naturalWidth, S / im.naturalHeight);
    let z = 1, x = 0, y = 0; // x,y : décalage du centre de l'image, en px d'affichage
    const clamp = () => { const w = im.naturalWidth * base * z, h = im.naturalHeight * base * z; const mx = (w - S) / 2, my = (h - S) / 2; x = Math.max(-mx, Math.min(mx, x)); y = Math.max(-my, Math.min(my, y)); };
    const draw = () => { clamp(); const w = im.naturalWidth * base * z, h = im.naturalHeight * base * z; g.setTransform(2, 0, 0, 2, 0, 0); g.clearRect(0, 0, S, S); g.drawImage(im, S / 2 - w / 2 + x, S / 2 - h / 2 + y, w, h); };
    draw();
    // glisser à un doigt (ou souris), pincer à deux doigts pour zoomer autour du point pincé
    const pts = new Map(); let g0 = null;
    const loc = e => { const r = cv.getBoundingClientRect(), k = S / r.width; return {x: (e.clientX - r.left) * k - S / 2, y: (e.clientY - r.top) * k - S / 2}; };
    const zoomAt = (nz, p) => { nz = Math.max(1, Math.min(4, nz)); x = p.x - (p.x - x) * nz / z; y = p.y - (p.y - y) * nz / z; z = nz; zr.value = z; };
    const start = () => { const a = [...pts.values()];
      if (a.length >= 2) { const m = {x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2}; g0 = {d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) || 1, z, m}; }
      else if (a.length === 1) g0 = {p: a[0]}; else g0 = null; };
    cv.addEventListener('pointerdown', e => { e.preventDefault(); cv.setPointerCapture(e.pointerId); pts.set(e.pointerId, loc(e)); start(); });
    cv.addEventListener('pointermove', e => { if (!pts.has(e.pointerId) || !g0) return; pts.set(e.pointerId, loc(e)); const a = [...pts.values()];
      if (a.length >= 2 && g0.d) { const m = {x: (a[0].x + a[1].x) / 2, y: (a[0].y + a[1].y) / 2}, d = Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y);
        x += m.x - g0.m.x; y += m.y - g0.m.y; zoomAt(g0.z * d / g0.d, m); g0.m = m; g0.z = z; g0.d = d; }
      else if (a.length === 1 && g0.p) { x += a[0].x - g0.p.x; y += a[0].y - g0.p.y; g0.p = a[0]; }
      draw(); });
    const end = e => { pts.delete(e.pointerId); start(); };
    cv.addEventListener('pointerup', end); cv.addEventListener('pointercancel', end);
    ['gesturestart', 'gesturechange'].forEach(t => cv.addEventListener(t, e => e.preventDefault()));   // Safari iOS : pas de zoom de la page pendant le pincement
    cv.addEventListener('wheel', e => { e.preventDefault(); zoomAt(z * (e.deltaY < 0 ? 1.06 : 0.94), loc(e)); draw(); }, {passive: false});
    zr.addEventListener('input', () => { zoomAt(+zr.value, {x: 0, y: 0}); draw(); });
    const close = () => { ov.remove(); document.documentElement.classList.remove('avc-open'); URL.revokeObjectURL(url); document.removeEventListener('keydown', esc); };
    const esc = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc);
    ov.addEventListener('click', e => { if (e.target === ov) close(); });
    box.querySelector('[data-c=no]').onclick = close;
    box.querySelector('[data-c=ok]').onclick = () => {
      const O = 320, out = document.createElement('canvas'); out.width = out.height = O;
      const k = O / S, w = im.naturalWidth * base * z * k, h = im.naturalHeight * base * z * k, o = out.getContext('2d');
      o.imageSmoothingQuality = 'high';
      o.drawImage(im, O / 2 - w / 2 + x * k, O / 2 - h / 2 + y * k, w, h);
      let data = out.toDataURL('image/webp', 0.85);
      if (!/^data:image\/webp/.test(data)) data = out.toDataURL('image/jpeg', 0.85);
      if (!EE.avatar.set(data)) { close(); return alertBox('Plus de place sur cet appareil pour enregistrer la photo.'); }
      close(); head();
    };
    box.querySelector('[data-c=ok]').focus();
  }

  // ---- résumé en haut (favoris, n°1, affectation, questions) + carte « Mes questions » ----
  function stats() {
    const favs = EE.favs.read(), rk = get(K.rank, null), q = get('ee-q:' + s.email, []).filter(t => !t.reported);
    const st = k => root.querySelector('[data-st=' + k + ']');
    st('favs').textContent = favs.length;
    const top = rk && rk[0] ? favs.find(f => f.id === rk[0]) : null;
    st('top').textContent = top ? top.n : '—'; st('top').classList.toggle('me-st-long', !!top);
    const a = EE.affect ? EE.affect.read() : null, n = EE.affect ? EE.affect.left(a) : null;
    st('aff').textContent = n == null || n < 0 ? 'À indiquer' : n === 0 ? 'Aujourd\'hui' : 'J-' + n; st('aff').classList.toggle('me-st-long', n == null || n < 0);
    st('q').textContent = q.length;
    const box = $('.me-qs'); box.innerHTML = '';
    q.slice(0, 3).forEach(t => {
      const a2 = mk('a', 'me-q' + (!t.read ? ' new' : '')); a2.href = EE.href('mes-questions/') + '#' + t.id;
      a2.appendChild(mk('span', 'mqs-av', (t.to.name || '?')[0]));
      const tx = mk('span', 'mqs-tx'); tx.appendChild(mk('b', '', t.to.name + ' · ' + t.to.uni));
      const last = t.msgs[t.msgs.length - 1]; tx.appendChild(mk('small', '', (last.from === 'me' ? 'Toi : ' : '') + last.t)); a2.appendChild(tx);
      a2.appendChild(mk('span', 'mqs-st ' + t.status, t.status === 'attente' ? 'En attente' : 'Répondu'));
      box.appendChild(a2);
    });
    $('.me-qs-empty').hidden = q.length > 0;
  }
  stats();
  ['ee-favs', 'ee-q', 'ee-rank'].forEach(ev => document.addEventListener(ev, stats));
  document.addEventListener('submit', () => setTimeout(stats, 50));
})();
