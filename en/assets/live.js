/* Affiche les témoignages validés (page admin) sur les pages pays et université. */
(() => {
  const box = document.querySelector('.live-band');
  if (!box) return;
  const API = box.dataset.api;
  if (!API || /claudeusercontent\.com$|claude\.ai$/.test(location.hostname)) return;
  let wanted = [];
  try { wanted = JSON.parse(box.dataset.liveUnis || '[]'); } catch (e) {}
  if (!wanted.length) return;
  const norm = s => String(s || '').replace(/\s+/g, ' ').trim();
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.5l2.9 6.1 6.6.8-4.9 4.6 1.3 6.6L12 17.3 6.1 20.6l1.3-6.6L2.5 9.4l6.6-.8z"/></svg>';
  const el = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text !== undefined) n.textContent = text; return n; };
  const stars = v => { const s = el('span', 'lstars'); const n = Math.round(+v || 0); s.setAttribute('aria-label', n + ' out of 5'); for (let i = 1; i <= 5; i++) { const w = el('i', i <= n ? 'on' : ''); w.innerHTML = STAR; s.appendChild(w); } return s; };
  const NOTES = [['note_logement', 'Housing'], ['note_campus', 'Campus'], ['note_accueil', 'Welcome'], ['note_cours', 'Courses'], ['note_ville', 'City life']];
  const MONEY = [['loyer', 'Rent'], ['courses', 'Groceries'], ['transports', 'Transport'], ['sorties', 'Going out']];
  const FACTS = [['logement', 'Housing'], ['cout_vie', 'Cost of living'], ['anglais', 'English in daily life'], ['charge', 'Workload'], ['trajet', 'Campus-to-centre commute'], ['evaluation', 'Assessment'], ['preparation', 'To prepare'], ['bourse', 'Grant']];
  const TEXTS = [['conseil', 'The tip'], ['recommandation', 'Who it suits'], ['cours_recit', 'A standout course'], ['amis', 'Making friends'], ['logement_recit', 'Finding housing'], ['demarche', 'The most painful admin task'], ['souvenir', 'Best memory']];

  function card(t) {
    const c = el('article', 'lcard');
    const top = el('div', 'lcard-top');
    const who = el('div');
    who.appendChild(el('b', '', t.prenom || 'A Kedger'));
    who.appendChild(el('span', 'muted', [t.programme, t.periode, t.annee].filter(Boolean).join(' · ')));
    top.appendChild(who);
    const g = el('div', 'lglob'); g.appendChild(stars(t.note_globale)); g.appendChild(el('small', '', 'Overall rating')); top.appendChild(g);
    c.appendChild(top);
    if (t.conseil) { const q = el('blockquote', 'lquote', '“' + t.conseil + '”'); c.appendChild(q); }
    const notes = el('div', 'lnotes');
    NOTES.forEach(([k, l]) => { if (!t[k]) return; const n = el('div'); n.appendChild(el('span', '', l)); n.appendChild(stars(t[k])); notes.appendChild(n); });
    if (notes.children.length) c.appendChild(notes);
    const det = el('details', 'lmore'); det.appendChild(el('summary', '', 'Read the full testimonial'));
    const money = MONEY.filter(([k]) => t[k]);
    if (money.length) { const m = el('p', 'lmoney'); m.appendChild(el('b', '', 'Monthly budget: ')); m.appendChild(document.createTextNode(money.map(([k, l]) => l + ' ' + t[k] + ' €').join(' · '))); det.appendChild(m); }
    const dl = el('dl', 'lfacts');
    FACTS.forEach(([k, l]) => { if (!t[k]) return; dl.appendChild(el('dt', '', l)); dl.appendChild(el('dd', '', t[k])); });
    if (dl.children.length) det.appendChild(dl);
    TEXTS.forEach(([k, l]) => { if (!t[k] || k === 'conseil') return; det.appendChild(el('h4', '', l)); det.appendChild(el('p', 'ltext', t[k])); });
    const plans = ['bon_plan_1', 'bon_plan_2', 'bon_plan_3'].map(k => t[k]).filter(Boolean);
    if (plans.length) { det.appendChild(el('h4', '', 'Their best tips')); const ul = el('ul'); plans.forEach(p => ul.appendChild(el('li', '', p))); det.appendChild(ul); }
    c.appendChild(det);
    if (t.contactable && t.id) c.appendChild(contact(t));
    return c;
  }

  // « Pose ta question à … » : la question passe par le serveur, l'ancien la reçoit par e-mail.
  function contact(t) {
    const w = el('div', 'lcontact'), b = el('button', 'btn btn-primary btn-sm', 'Ask ' + (t.prenom || 'this student') + ' a question');
    b.type = 'button';
    b.dataset.ask = JSON.stringify({id: String(t.id), name: t.prenom || 'this student', uni: t.universite || '', h: location.pathname.replace(/^.*?(destinations|temoignages)\//, '$1/')});
    w.appendChild(el('p', 'muted', (t.prenom || 'This student') + ' is happy to answer your questions about their exchange.'));
    w.appendChild(b);
    return w;
  }

  const ctrl = 'AbortController' in window ? new AbortController() : null;
  const timer = setTimeout(() => ctrl && ctrl.abort(), 10000);
  fetch(API + (API.includes('?') ? '&' : '?') + 'action=list', { signal: ctrl ? ctrl.signal : undefined })
    .then(r => r.json())
    .then(res => {
      clearTimeout(timer);
      const items = ((res && res.items) || []).filter(t => wanted.includes(norm(t.universite)))
        .sort((a, b) => String(b.publie).localeCompare(String(a.publie)));
      if (!items.length) return;
      const list = box.querySelector('.live-list');
      items.slice(0, 12).forEach(t => list.appendChild(card(t)));
      box.hidden = false;
    })
    .catch(() => clearTimeout(timer));
})();
