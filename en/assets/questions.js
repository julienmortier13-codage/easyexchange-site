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
  const when = t => { const d = (Date.now() - t) / 6e4; return d < 1 ? 'just now' : d < 60 ? Math.round(d) + ' min ago' : d < 1440 ? Math.round(d / 60) + ' h ago' : new Date(t).toLocaleDateString('en-GB', {day: 'numeric', month: 'long'}); };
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
      b.textContent = n; b.setAttribute('aria-label', n + ' new ' + (n > 1 ? 'replies' : 'reply'));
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
    const m = modal('Ask your question', '<h2 class="h3">Ask ' + esc(to.name) + ' your question</h2>'
      + '<p class="muted">' + esc(to.name) + ' receives it by email and replies to you here. You can’t see each other’s email addresses.</p>'
      + '<form class="q-form"><label class="fq-t" for="q-txt">Your question</label>'
      + '<textarea class="fq-in" id="q-txt" rows="5" maxlength="1200" required placeholder="E.g. How did you find your accommodation? Which area would you recommend?"></textarea>'
      + '<label class="aff-chk"><input type="checkbox"> If ' + esc(to.name) + ' agrees, the question and the answer can be published under their testimonial, without my name, to help future students.</label>'
      + '<p class="muted q-priv">Your question is sent by email, without your address. <a href="' + (document.body.dataset.root || '../') + 'confidentialite/">Privacy</a></p>'
      + '<p class="q-err" role="status"></p>'
      + '<div class="avc-acts"><button type="button" class="btn btn-ghost btn-sm" data-close>Cancel</button><button class="btn btn-primary btn-sm" type="submit">Send</button></div></form>');
    const ta = m.box.querySelector('textarea'); ta.focus();
    m.box.querySelector('form').addEventListener('submit', e => { e.preventDefault();
      const q = ta.value.trim(), err = m.box.querySelector('.q-err');
      if (q.length < 10) { err.textContent = 'Write at least one sentence so that ' + to.name + ' can reply to you.'; return; }
      const th = {id: 'q' + Date.now().toString(36), to, pub: m.box.querySelector('[type=checkbox]').checked, pubThem: false,
        msgs: [{from: 'me', t: q, at: Date.now()}], read: true, status: 'attente'};
      const l = read(); l.unshift(th); write(l);
      post({action: 'question', fil: th.id, temoignage: to.id, texte: q, public: th.pub});
      m.box.innerHTML = '<h2 class="h3">Sent.</h2><p class="muted">' + esc(to.name) + ' gets your question by email. You’ll be notified here as soon as they reply.</p>'
        + '<div class="avc-acts"><button type="button" class="btn btn-ghost btn-sm" data-close>Close</button><a class="btn btn-primary btn-sm" href="' + EE.href('mes-questions/') + '#' + th.id + '">See my questions</a></div>';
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
        const a = mk('div', 'qa-a'); a.appendChild(mk('b', '', x.name + ' replies')); a.appendChild(mk('p', '', x.a)); d.appendChild(a);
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
        const last = t.msgs[t.msgs.length - 1]; tx.appendChild(mk('small', '', (last.from === 'me' ? 'You: ' : '') + last.t)); b.appendChild(tx);
        b.appendChild(mk('span', 'mqs-st ' + t.status, t.status === 'attente' ? 'Waiting' : 'Answered'));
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
      const rep = mk('button', 'me-link mqs-rep', 'Report'); rep.type = 'button'; h.appendChild(rep); view.appendChild(h);
      const box = mk('div', 'mqs-msgs');
      t.msgs.forEach(m => { const b = mk('div', 'mqs-b mqs-' + m.from); b.appendChild(mk('p', '', m.t)); b.appendChild(mk('small', '', (m.from === 'me' ? 'You' : t.to.name) + ' · ' + when(m.at))); box.appendChild(b); });
      if (t.status === 'attente') box.appendChild(mk('p', 'mqs-wait', t.to.name + ' has received your question by email. You’ll be notified here as soon as they reply.'));
      view.appendChild(box);
      if (t.pub && t.pubThem && t.status !== 'attente') view.appendChild(mk('p', 'mqs-pubnote', 'This exchange is published under ' + t.to.name + '’s testimonial, without your name.'));
      // relancer la conversation
      const f = mk('form', 'mqs-reply'); f.innerHTML = '<label class="sr" for="mqs-in">Your message</label><textarea class="fq-in" id="mqs-in" rows="2" maxlength="1200" placeholder="Write a reply or another question…"></textarea><button class="btn btn-primary btn-sm" type="submit">Send</button>';
      f.addEventListener('submit', e => { e.preventDefault(); const v = f.querySelector('textarea').value.trim(); if (!v) return;
        const l2 = read(), t2 = l2.find(x => x.id === t.id); t2.msgs.push({from: 'me', t: v, at: Date.now()}); t2.status = 'attente'; write(l2);
        post({action: 'question-suite', fil: t.id, texte: v}); draw(); });
      view.appendChild(f);
      if (DEMO && t.status === 'attente') {
        const d = mk('div', 'mqs-demo'); d.innerHTML = '<p><b>Preview:</b> in real life, ' + esc(t.to.name) + ' receives an email with a “Reply” button. To test it, reply in their place.</p>';
        const b = mk('button', 'btn btn-ghost btn-sm', 'Reply in place of ' + t.to.name); b.type = 'button'; b.onclick = () => alumni(t.id); d.appendChild(b); view.appendChild(d);
      }
      rep.onclick = () => {
        const m = modal('Report', '<h2 class="h3">Report this conversation?</h2><p class="muted">It disappears from your list and the team will review it. ' + esc(t.to.name) + ' will no longer be able to write to you.</p><div class="avc-acts"><button type="button" class="btn btn-ghost btn-sm" data-close>Cancel</button><button type="button" class="btn btn-primary btn-sm" data-ok>Report</button></div>');
        m.box.querySelector('[data-ok]').onclick = () => { const l3 = read(); l3.find(x => x.id === t.id).reported = true; write(l3); post({action: 'signaler', fil: t.id}); m.close(); cur = null; draw(); };
      };
      box.scrollTop = box.scrollHeight;
    };
    // ce que voit l'ancien en cliquant sur le lien de l'e-mail (simulé dans l'aperçu)
    const alumni = id => {
      const t = read().find(x => x.id === id), lastQ = [...t.msgs].reverse().find(m => m.from === 'me');
      const m = modal('Reply', '<span class="kicker">What ' + esc(t.to.name) + ' sees</span><h2 class="h3">A student is asking you a question about ' + esc(t.to.uni) + '</h2>'
        + '<blockquote class="q-quote">' + esc(lastQ.t) + '</blockquote>'
        + '<form class="q-form"><label class="fq-t" for="q-ans">Your answer</label><textarea class="fq-in" id="q-ans" rows="5" required></textarea>'
        + (t.pub ? '<label class="aff-chk"><input type="checkbox"> My answer can be published under my testimonial (the student has agreed, without their name)</label>' : '')
        + '<div class="avc-acts"><button type="button" class="btn btn-ghost btn-sm" data-close>Cancel</button><button class="btn btn-primary btn-sm" type="submit">Send my answer</button></div></form>');
      m.box.querySelector('textarea').focus();
      m.box.querySelector('form').addEventListener('submit', e => { e.preventDefault();
        const v = m.box.querySelector('textarea').value.trim(); if (!v) return;
        const ok = t.pub && m.box.querySelector('[type=checkbox]') && m.box.querySelector('[type=checkbox]').checked;
        const l = read(), x = l.find(y => y.id === id); x.msgs.push({from: 'them', t: v, at: Date.now()}); x.status = 'repondu'; x.read = false; x.pubThem = x.pubThem || ok; write(l);
        if (ok) { const p = get(PUB, []); p.unshift({tid: x.to.id, q: x.msgs[0].t, a: v, name: x.to.name, at: Date.now()}); put(PUB, p); }
        m.close(); draw();
        toast('<b>' + esc(x.to.name) + ' replied to you</b><span>' + esc(v.slice(0, 80)) + (v.length > 80 ? '…' : '') + '</span>', EE.href('mes-questions/') + '#' + id);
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
    write(l); if (fresh) toast('<b>New reply</b><span>A past student has replied to you.</span>', EE.href('mes-questions/'));
  });
})();
