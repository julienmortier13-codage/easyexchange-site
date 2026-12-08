// Questions aux anciens : l'étudiant pose sa question depuis un témoignage, l'ancien la reçoit par e-mail
// (sans voir l'adresse de l'étudiant, et inversement), sa réponse revient ici. Les échanges que les deux
// acceptent de rendre publics s'affichent sous le témoignage, pour servir aux suivants.
// Aperçu (pas de serveur) : tout est gardé sur l'appareil et on peut répondre « à la place » de l'ancien.
(() => {
  let s; try { s = JSON.parse(localStorage.getItem('ee-session') || 'null'); } catch (_) { s = null; }
  if (!s || !s.email) return;
  const API = document.documentElement.dataset.rappelApi || '', DEMO = !API;
  const KEY = 'ee-q:' + s.email, PUB = 'ee-qa-pub';
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (_) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (_) {} };
  const mk = (tag, cls, txt) => { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; };
  const when = t => { const d = (Date.now() - t) / 6e4; return d < 1 ? 'à l\'instant' : d < 60 ? 'il y a ' + Math.round(d) + ' min' : d < 1440 ? 'il y a ' + Math.round(d / 60) + ' h' : new Date(t).toLocaleDateString('fr-FR', {day: 'numeric', month: 'long'}); };
  const read = () => get(KEY, []), write = l => { put(KEY, l); badge(); document.dispatchEvent(new CustomEvent('ee-q')); };
  const post = body => API ? fetch(API, {method: 'POST', body: JSON.stringify(Object.assign({compte: s.email, jeton: s.jeton || '', prenom: s.prenom || ''}, body))}).then(r => r.json()).then(r => { if (r && r.auth === false) { localStorage.removeItem('ee-session'); location.href = window.EE.href('connexion/') + '?next=' + encodeURIComponent(location.pathname); } return r; }).catch(() => null) : Promise.resolve(null);
  const unread = () => read().filter(t => !t.read && !t.reported).length;

  // ---- pastille « non lu » sur le bouton du compte et le lien du menu ----
  function badge() {
    const n = unread();
    document.querySelectorAll('.acc-btn, [data-q-badge]').forEach(a => {
      let b = a.querySelector(':scope > .q-dot');
      if (!n) { if (b) b.remove(); return; }
      if (!b) { b = mk('span', 'q-dot'); a.appendChild(b); }
      b.textContent = n; b.setAttribute('aria-label', n + ' nouvelle' + (n > 1 ? 's' : '') + ' réponse' + (n > 1 ? 's' : ''));
    });
  }
  badge();

  function toast(html, href) {
    const t = mk('a', 'q-toast'); t.href = href; t.innerHTML = html; document.body.appendChild(t);
    requestAnimationFrame(() => t.classList.add('in')); setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 400); }, 6000);
  }

  // ---- fenêtre « Pose ta question » ----
  function modal(title, inner) {
    const ov = mk('div', 'avc q-modal'), box = mk('div', 'avc-box q-box');
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', title);
    box.innerHTML = inner; ov.appendChild(box); document.body.appendChild(ov); document.documentElement.classList.add('avc-open');
    const close = () => { ov.remove(); document.documentElement.classList.remove('avc-open'); document.removeEventListener('keydown', esc); };
    const esc = e => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', esc); ov.addEventListener('click', e => { if (e.target === ov) close(); });
    box.querySelectorAll('[data-close]').forEach(b => b.onclick = close);
    return {box, close};
  }
  const esc = t => String(t || '').replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));

  function ask(to) {
    const m = modal('Pose ta question', '<h2 class="h3">Pose ta question à ' + esc(to.name) + '</h2>'
      + '<p class="muted">' + esc(to.name) + ' la reçoit par e-mail et te répond ici. Vous ne voyez pas vos adresses respectives.</p>'
      + '<form class="q-form"><label class="fq-t" for="q-txt">Ta question</label>'
      + '<textarea class="fq-in" id="q-txt" rows="5" maxlength="1200" required placeholder="Ex. : Comment as-tu trouvé ton logement ? Quel quartier conseilles-tu ?"></textarea>'
      + '<label class="aff-chk"><input type="checkbox"> Si ' + esc(to.name) + ' est d\'accord, la question et sa réponse peuvent être publiées sous son témoignage, sans mon nom, pour aider les suivants.</label>'
      + '<p class="muted q-priv">Ta question est transmise par e-mail, sans ton adresse. <a href="' + (document.body.dataset.root || '../') + 'confidentialite/">Confidentialité</a></p>'
      + '<p class="q-err" role="status"></p>'
      + '<div class="avc-acts"><button type="button" class="btn btn-ghost btn-sm" data-close>Annuler</button><button class="btn btn-primary btn-sm" type="submit">Envoyer</button></div></form>');
    const ta = m.box.querySelector('textarea'); ta.focus();
    m.box.querySelector('form').addEventListener('submit', e => { e.preventDefault();
      const q = ta.value.trim(), err = m.box.querySelector('.q-err');
      if (q.length < 10) { err.textContent = 'Écris au moins une phrase pour que ' + to.name + ' puisse te répondre.'; return; }
      const th = {id: 'q' + Date.now().toString(36), to, pub: m.box.querySelector('[type=checkbox]').checked, pubThem: false,
        msgs: [{from: 'me', t: q, at: Date.now()}], read: true, status: 'attente'};
      const l = read(); l.unshift(th); write(l);
      post({action: 'question', fil: th.id, temoignage: to.id, texte: q, public: th.pub});
      m.box.innerHTML = '<h2 class="h3">C\'est envoyé.</h2><p class="muted">' + esc(to.name) + ' reçoit ta question par e-mail. Tu seras prévenu ici dès qu\'il ou elle répond.</p>'
        + '<div class="avc-acts"><button type="button" class="btn btn-ghost btn-sm" data-close>Fermer</button><a class="btn btn-primary btn-sm" href="' + EE.href('mes-questions/') + '#' + th.id + '">Voir mes questions</a></div>';
      m.box.querySelectorAll('[data-close]').forEach(b => b.onclick = m.close);
    });
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-ask]'); if (!b) return;
    let to; try { to = JSON.parse(b.dataset.ask); } catch (_) { return; }
    e.preventDefault(); ask(to);
  });

  // ---- Q&R publiques sous un témoignage ----
  function pubList(tid) { return get(PUB, []).filter(x => x.tid === tid); }
  function renderPub() {
    document.querySelectorAll('[data-qa]').forEach(sec => {
      const tid = sec.dataset.qa, list = sec.querySelector('.qa-list'), items = get(PUB, []).filter(x => x.tid.split('#')[0] === tid);
      list.innerHTML = '';
      items.forEach(x => {
        const d = mk('details', 'qa-item'), su = mk('summary'); su.appendChild(mk('span', 'qa-q', x.q)); d.appendChild(su);
        const a = mk('div', 'qa-a'); a.appendChild(mk('b', '', x.name + ' répond')); a.appendChild(mk('p', '', x.a)); d.appendChild(a);
        list.appendChild(d);
      });
      sec.querySelector('.qa-empty').hidden = items.length > 0;
      sec.hidden = false;
    });
  }
  renderPub();
  if (API) document.querySelectorAll('[data-qa]').forEach(sec => {
    fetch(API + (API.includes('?') ? '&' : '?') + 'action=faq&t=' + encodeURIComponent(sec.dataset.qa)).then(r => r.json()).then(res => {
      if (!res || !res.ok) return; const p = get(PUB, []).filter(x => x.tid.split('#')[0] !== sec.dataset.qa); put(PUB, p.concat(res.items || [])); renderPub();
    }).catch(() => {});
  });

  // ---- page « Mes questions » ----
  const page = document.querySelector('.mqs');
  if (page) {
    const listEl = page.querySelector('.mqs-list'), view = page.querySelector('.mqs-view');
    let cur = location.hash.slice(1) || null;
    const draw = () => {
      const l = read().filter(t => !t.reported);
      page.querySelector('.mqs-empty').hidden = l.length > 0;
      page.querySelector('.mqs-wrap').hidden = !l.length;
      listEl.innerHTML = '';
      if (!l.find(t => t.id === cur)) cur = l[0] ? l[0].id : null;
      const c0 = l.find(t => t.id === cur); if (c0 && !c0.read) { const all = read(); all.find(t => t.id === cur).read = true; write(all); c0.read = true; }
      l.forEach(t => {
        const b = mk('button', 'mqs-th' + (t.id === cur ? ' on' : '') + (!t.read ? ' new' : '')); b.type = 'button';
        const av = mk('span', 'mqs-av', (t.to.name || '?')[0]); b.appendChild(av);
        const tx = mk('span', 'mqs-tx'); tx.appendChild(mk('b', '', t.to.name + ' · ' + t.to.uni));
        const last = t.msgs[t.msgs.length - 1]; tx.appendChild(mk('small', '', (last.from === 'me' ? 'Toi : ' : '') + last.t)); b.appendChild(tx);
        b.appendChild(mk('span', 'mqs-st ' + t.status, t.status === 'attente' ? 'En attente' : 'Répondu'));
        b.onclick = () => { cur = t.id; history.replaceState(null, '', '#' + t.id); draw(); if (innerWidth < 760) view.scrollIntoView({behavior: 'smooth'}); };
        listEl.appendChild(b);
      });
      thread();
    };
    const thread = () => {
      const l = read(), t = l.find(x => x.id === cur); view.innerHTML = '';
      if (!t) return;
      if (!t.read) { t.read = true; write(l); }
      const h = mk('div', 'mqs-head'); const hl = mk('div');
      hl.appendChild(mk('b', '', t.to.name)); const a = mk('a', '', t.to.uni); a.href = EE.href(t.to.h || 'destinations/'); hl.appendChild(a); h.appendChild(hl);
      const rep = mk('button', 'me-link mqs-rep', 'Signaler'); rep.type = 'button'; h.appendChild(rep); view.appendChild(h);
      const box = mk('div', 'mqs-msgs');
      t.msgs.forEach(m => { const b = mk('div', 'mqs-b mqs-' + m.from); b.appendChild(mk('p', '', m.t)); b.appendChild(mk('small', '', (m.from === 'me' ? 'Toi' : t.to.name) + ' · ' + when(m.at))); box.appendChild(b); });
      if (t.status === 'attente') box.appendChild(mk('p', 'mqs-wait', t.to.name + ' a reçu ta question par e-mail. Tu seras prévenu ici dès qu\'il ou elle répond.'));
      view.appendChild(box);
      if (t.pub && t.pubThem && t.status !== 'attente') view.appendChild(mk('p', 'mqs-pubnote', 'Cet échange est publié sous le témoignage de ' + t.to.name + ', sans ton nom.'));
      // relancer la conversation
      const f = mk('form', 'mqs-reply'); f.innerHTML = '<label class="sr" for="mqs-in">Ton message</label><textarea class="fq-in" id="mqs-in" rows="2" maxlength="1200" placeholder="Écris une réponse ou une autre question…"></textarea><button class="btn btn-primary btn-sm" type="submit">Envoyer</button>';
      f.addEventListener('submit', e => { e.preventDefault(); const v = f.querySelector('textarea').value.trim(); if (!v) return;
        const l2 = read(), t2 = l2.find(x => x.id === t.id); t2.msgs.push({from: 'me', t: v, at: Date.now()}); t2.status = 'attente'; write(l2);
        post({action: 'question-suite', fil: t.id, texte: v}); draw(); });
      view.appendChild(f);
      if (DEMO && t.status === 'attente') {
        const d = mk('div', 'mqs-demo'); d.innerHTML = '<p><b>Aperçu :</b> en vrai, ' + esc(t.to.name) + ' reçoit un e-mail avec un bouton « Répondre ». Pour tester, réponds à sa place.</p>';
        const b = mk('button', 'btn btn-ghost btn-sm', 'Répondre à la place de ' + t.to.name); b.type = 'button'; b.onclick = () => alumni(t.id); d.appendChild(b); view.appendChild(d);
      }
      rep.onclick = () => {
        const m = modal('Signaler', '<h2 class="h3">Signaler cette conversation ?</h2><p class="muted">Elle disparaît de ta liste et l\'équipe la relit. ' + esc(t.to.name) + ' ne pourra plus t\'écrire.</p><div class="avc-acts"><button type="button" class="btn btn-ghost btn-sm" data-close>Annuler</button><button type="button" class="btn btn-primary btn-sm" data-ok>Signaler</button></div>');
        m.box.querySelector('[data-ok]').onclick = () => { const l3 = read(); l3.find(x => x.id === t.id).reported = true; write(l3); post({action: 'signaler', fil: t.id}); m.close(); cur = null; draw(); };
      };
      box.scrollTop = box.scrollHeight;
    };
    // ce que voit l'ancien en cliquant sur le lien de l'e-mail (simulé dans l'aperçu)
    const alumni = id => {
      const t = read().find(x => x.id === id), lastQ = [...t.msgs].reverse().find(m => m.from === 'me');
      const m = modal('Répondre', '<span class="kicker">Ce que voit ' + esc(t.to.name) + '</span><h2 class="h3">Un étudiant te pose une question sur ' + esc(t.to.uni) + '</h2>'
        + '<blockquote class="q-quote">' + esc(lastQ.t) + '</blockquote>'
        + '<form class="q-form"><label class="fq-t" for="q-ans">Ta réponse</label><textarea class="fq-in" id="q-ans" rows="5" required></textarea>'
        + (t.pub ? '<label class="aff-chk"><input type="checkbox"> Ma réponse peut être publiée sous mon témoignage (l\'étudiant a accepté, sans son nom)</label>' : '')
        + '<div class="avc-acts"><button type="button" class="btn btn-ghost btn-sm" data-close>Annuler</button><button class="btn btn-primary btn-sm" type="submit">Envoyer ma réponse</button></div></form>');
      m.box.querySelector('textarea').focus();
      m.box.querySelector('form').addEventListener('submit', e => { e.preventDefault();
        const v = m.box.querySelector('textarea').value.trim(); if (!v) return;
        const ok = t.pub && m.box.querySelector('[type=checkbox]') && m.box.querySelector('[type=checkbox]').checked;
        const l = read(), x = l.find(y => y.id === id); x.msgs.push({from: 'them', t: v, at: Date.now()}); x.status = 'repondu'; x.read = false; x.pubThem = x.pubThem || ok; write(l);
        if (ok) { const p = get(PUB, []); p.unshift({tid: x.to.id, q: x.msgs[0].t, a: v, name: x.to.name, at: Date.now()}); put(PUB, p); }
        m.close(); draw();
        toast('<b>' + esc(x.to.name) + ' t\'a répondu</b><span>' + esc(v.slice(0, 80)) + (v.length > 80 ? '…' : '') + '</span>', EE.href('mes-questions/') + '#' + id);
      });
    };
    document.addEventListener('ee-q', () => {}); draw();
    window.addEventListener('hashchange', () => { cur = location.hash.slice(1); draw(); });
  }

  // ---- en ligne : récupère les réponses arrivées depuis la dernière visite ----
  if (API) post({action: 'mes-questions'}).then(res => {
    if (!res || !res.ok || !Array.isArray(res.fils)) return;
    const l = read(); let fresh = 0;
    res.fils.forEach(f => { const t = l.find(x => x.id === f.id) || (l.push(Object.assign({read: true}, f)), l[l.length - 1]);
      if (f.msgs && f.msgs.length > t.msgs.length) { t.msgs = f.msgs; t.status = f.status; t.read = false; fresh++; } });
    write(l); if (fresh) toast('<b>Nouvelle réponse</b><span>Un ancien t\'a répondu.</span>', EE.href('mes-questions/'));
  });
})();
