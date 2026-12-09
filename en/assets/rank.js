// Mon classement : podium 1-2-3 + places suivantes, glisser-déposer (souris et doigt), gardé sur l'appareil.
(() => {
  const root = document.querySelector('.rk'); if (!root || !window.EE || !EE.favs) return;
  let me = null; try { me = JSON.parse(localStorage.getItem('ee-session')); } catch (_) {}
  const KEY = 'ee-rank:' + (me && me.email || 'anon');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
  const $ = q => root.querySelector(q);
  const podium = $('.rk-podium'), list = $('.rk-list'), tray = $('.rk-tray'), live = $('.rk-live');
  const MEDAL = ['gold', 'silver', 'bronze'];

  // ---- état : un tableau de places, chacune un id d'université ou null (place vide) ----
  let ranks = (() => { try { const r = JSON.parse(localStorage.getItem(KEY)); if (Array.isArray(r)) return r; } catch (_) {} return [null, null, null]; })();
  const favs = () => EE.favs.read();
  const byId = () => new Map(favs().map(f => [f.id, f]));
  function clean() { // une université retirée des favoris quitte le classement ; jamais moins de 3 places
    const m = byId(), seen = new Set();
    ranks = ranks.map(id => (id && m.has(id) && !seen.has(id) && seen.add(id)) ? id : null);
    while (ranks.length < 3) ranks.push(null);
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(ranks)); } catch (_) {} }
  const say = t => { live.textContent = ''; setTimeout(() => live.textContent = t, 30); };

  // ---- rendu ----
  function logo(f) {
    const s = document.createElement('span'); s.className = 'rk-lg';
    if (f.l) { const im = document.createElement('img'); im.src = (/^data:/.test(f.l) ? f.l : EE.ROOT + '../' + f.l); im.alt = ''; im.draggable = false; s.appendChild(im); }
    else s.textContent = f.i || '';
    return s;
  }
  function card(f, src) {
    const c = document.createElement('div'); c.className = 'rk-card'; c.dataset.drag = src; c.dataset.key = f.id;
    c.tabIndex = 0; c.setAttribute('role', 'button'); c.setAttribute('aria-label', f.n + (src.startsWith('rank:') ? ', place ' + (+src.slice(5) + 1) : ', to be ranked'));
    const tx = document.createElement('span'); tx.className = 'rk-tx';
    const b = document.createElement('b'); b.textContent = f.n; const sm = document.createElement('small'); sm.textContent = ((window.PAYS_EN || {})[f.c] || f.c || '');
    tx.append(b, sm); if (window.recoHTML) tx.insertAdjacentHTML('beforeend', recoHTML(f.id, true)); c.append(logo(f), tx); return c;
  }
  function ctl(i, cls, label, txt) { const b = document.createElement('button'); b.type = 'button'; b.className = 'rk-b ' + cls; b.dataset.op = cls; b.dataset.i = i; b.setAttribute('aria-label', label); b.textContent = txt; return b; }
  function slot(i) {
    const m = byId(), id = ranks[i], f = id && m.get(id);
    const el = document.createElement(i < 3 ? 'div' : 'li'); el.className = 'rk-slot' + (i < 3 ? ' rk-p rk-p' + (i + 1) : '') + (f ? '' : ' empty'); el.dataset.drop = 'rank:' + i;
    const num = document.createElement('span'); num.className = 'rk-n'; num.textContent = i + 1;
    if (i < 3) {
      const top = document.createElement('div'); top.className = 'rk-top';
      top.appendChild(f ? card(f, 'rank:' + i) : Object.assign(document.createElement('span'), {className: 'rk-hole', textContent: 'Drag your #' + (i + 1) + ' here'}));
      const step = document.createElement('div'); step.className = 'rk-step'; step.appendChild(num);
      const md = document.createElement('small'); md.textContent = MEDAL[i]; step.appendChild(md);
      el.append(top, step);
      if (f) { const x = ctl(i, 'out', 'Remove ' + f.n + ' from the podium', '×'); x.classList.add('rk-x'); el.appendChild(x); }
    } else {
      el.appendChild(num);
      el.appendChild(f ? card(f, 'rank:' + i) : Object.assign(document.createElement('span'), {className: 'rk-hole', textContent: 'Free place: drag a university here'}));
      const g = document.createElement('span'); g.className = 'rk-ctl';
      g.append(ctl(i, 'up', 'Move up one place', '↑'), ctl(i, 'down', 'Move down one place', '↓'), ctl(i, 'del', 'Delete place ' + (i + 1), '×'));
      el.appendChild(g);
    }
    return el;
  }
  function render() {
    clean();
    const before = new Map([...root.querySelectorAll('[data-key]')].map(e => [e.dataset.key, e.getBoundingClientRect()]));
    podium.innerHTML = ''; [1, 0, 2].forEach(i => podium.appendChild(slot(i))); // 2 · 1 · 3, comme un vrai podium
    list.innerHTML = ''; for (let i = 3; i < ranks.length; i++) list.appendChild(slot(i));
    const placed = new Set(ranks.filter(Boolean)), rest = favs().filter(f => !placed.has(f.id));
    tray.innerHTML = '';
    rest.forEach(f => { const c = card(f, 'tray:' + f.id); c.classList.add('rk-chip'); const p = document.createElement('span'); p.className = 'rk-plus'; p.setAttribute('aria-hidden', 'true'); p.textContent = '+'; c.appendChild(p); tray.appendChild(c); });
    if (!rest.length) tray.appendChild(Object.assign(document.createElement('p'), {className: 'rk-empty', textContent: favs().length ? 'All your favourite universities are ranked.' : 'Add universities to your favourites (the heart) to rank them here.'}));
    $('.rk-tray-n').textContent = rest.length ? '(' + rest.length + ')' : '';
    root.classList.toggle('none', !favs().length);
    if (!reduce) root.querySelectorAll('[data-key]').forEach(e => { // FLIP : chaque carte glisse depuis son ancienne place
      const a = before.get(e.dataset.key); if (!a) return; const b = e.getBoundingClientRect();
      const dx = a.left - b.left, dy = a.top - b.top; if (!dx && !dy) return;
      e.animate([{transform: `translate(${dx}px,${dy}px)`}, {transform: 'none'}], {duration: 380, easing: 'cubic-bezier(.2,.8,.2,1)'});
    });
  }

  // ---- opérations ----
  let lastTop = ranks[0];
  function commit(msg) {
    clean(); save(); render(); if (msg) say(msg);
    if (ranks[0] && ranks[0] !== lastTop) { const f = byId().get(ranks[0]); if (f) { confetti(podium.querySelector('.rk-p1')); say(f.n + ' takes first place!'); } }
    lastTop = ranks[0];
  }
  function place(id, i) { // dépose une université à la place i (depuis le bac ou une autre place)
    const from = ranks.indexOf(id);
    if (from === i) return;
    if (from >= 0) { ranks.splice(from, 1); ranks.splice(i, 0, id); } // déplacement : les autres glissent d'un cran
    else if (!ranks[i]) ranks[i] = id; // place vide : on la remplit
    else { ranks.splice(i, 0, id); const k = ranks.findIndex((x, j) => x === null && j > i); if (k > 0) ranks.splice(k, 1); } // place prise : on insère, et une place vide plus bas disparaît
  }
  function addFromTray(id) { const k = ranks.indexOf(null); if (k >= 0) ranks[k] = id; else ranks.push(id); commit(byId().get(id).n + ' added at place ' + (ranks.indexOf(id) + 1)); }

  root.addEventListener('click', e => {
    if (suppress) { suppress = false; return; }
    const b = e.target.closest('button[data-op],button[data-rk]');
    if (b && b.dataset.rk) {
      if (b.dataset.rk === 'add') { ranks.push(null); commit('Place ' + ranks.length + ' added'); }
      if (b.dataset.rk === 'fill') { const placed = new Set(ranks); favs().forEach(f => { if (!placed.has(f.id)) { const k = ranks.indexOf(null); if (k >= 0) ranks[k] = f.id; else ranks.push(f.id); } }); commit('All your universities are ranked'); }
      if (b.dataset.rk === 'reset') { ranks = [null, null, null]; commit('Ranking cleared'); }
      return;
    }
    if (b) { const i = +b.dataset.i, op = b.dataset.op;
      if (op === 'up' && i > 0) { [ranks[i - 1], ranks[i]] = [ranks[i], ranks[i - 1]]; commit('Moved up to place ' + i); }
      if (op === 'down' && i < ranks.length - 1) { [ranks[i + 1], ranks[i]] = [ranks[i], ranks[i + 1]]; commit('Moved down to place ' + (i + 2)); }
      if (op === 'del') { ranks.splice(i, 1); commit('Place deleted'); }
      if (op === 'out') { ranks[i] = null; commit('Removed from the podium'); }
      return;
    }
    const chip = e.target.closest('.rk-chip'); if (chip) addFromTray(chip.dataset.key);
  });
  root.addEventListener('keydown', e => { // au clavier : Entrée ajoute, flèches déplacent
    const c = e.target.closest('.rk-card'); if (!c) return; const src = c.dataset.drag;
    if (src.startsWith('tray:') && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); addFromTray(c.dataset.key); return; }
    if (!src.startsWith('rank:')) return; const i = +src.slice(5);
    const to = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? i - 1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? i + 1 : -1;
    if (to < 0 || to >= ranks.length) return; e.preventDefault();
    [ranks[to], ranks[i]] = [ranks[i], ranks[to]]; commit('Place ' + (to + 1));
    root.querySelector(`[data-key="${CSS.escape(c.dataset.key)}"]`)?.focus();
  });

  // ---- glisser-déposer (souris : tout de suite ; doigt : appui long pour ne pas gêner le défilement) ----
  let drag = null, press = null, suppress = false;
  root.addEventListener('pointerdown', e => {
    const c = e.target.closest('[data-drag]'); if (!c || e.button > 0) return;
    press = {c, x: e.clientX, y: e.clientY, id: e.pointerId, touch: e.pointerType !== 'mouse'};
    if (press.touch) press.t = setTimeout(() => { if (press) { navigator.vibrate?.(12); start(press.x, press.y); } }, 260);
  });
  addEventListener('pointermove', e => {
    if (press && !drag && e.pointerId === press.id) {
      const d = Math.hypot(e.clientX - press.x, e.clientY - press.y);
      if (press.touch) { if (d > 10) { clearTimeout(press.t); press = null; } return; } // le doigt défile : pas de glisser
      if (d > 5) start(e.clientX, e.clientY);
    }
    if (drag && e.pointerId === drag.id) move(e.clientX, e.clientY);
  });
  addEventListener('pointerup', e => { if (press) { clearTimeout(press.t); press = null; } if (drag && e.pointerId === drag.id) drop(); });
  addEventListener('pointercancel', () => { if (press) { clearTimeout(press.t); press = null; } if (drag) cancel(); });
  addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, {passive: false}); // pendant le glisser, la page ne défile pas
  root.addEventListener('contextmenu', e => { if (drag || press) e.preventDefault(); });

  function start(x, y) {
    const c = press.c, r = c.getBoundingClientRect();
    const g = c.cloneNode(true); g.classList.add('rk-ghost'); g.removeAttribute('data-key');
    Object.assign(g.style, {width: r.width + 'px', height: r.height + 'px', left: r.left + 'px', top: r.top + 'px'});
    document.body.appendChild(g); c.classList.add('rk-src'); root.classList.add('dragging');
    drag = {c, g, src: c.dataset.drag, key: c.dataset.key, ox: x - r.left, oy: y - r.top, id: press.id, over: null};
    press = null; move(x, y);
  }
  function move(x, y) {
    const d = drag; d.g.style.transform = `translate(${x - d.ox - parseFloat(d.g.style.left)}px,${y - d.oy - parseFloat(d.g.style.top)}px) rotate(-2deg) scale(1.04)`;
    const t = document.elementFromPoint(x, y)?.closest('[data-drop]');
    const over = t && root.contains(t) ? t : null;
    if (over !== d.over) { d.over?.classList.remove('over'); over?.classList.add('over'); d.over = over; }
    if (y < 70) scrollBy(0, -12); else if (y > innerHeight - 70) scrollBy(0, 12); // défilement automatique près des bords
  }
  function end() { drag.g.remove(); drag.c.classList.remove('rk-src'); drag.over?.classList.remove('over'); root.classList.remove('dragging'); drag = null; }
  function cancel() { end(); }
  function drop() {
    const d = drag, dst = d.over?.dataset.drop; suppress = true; setTimeout(() => suppress = false, 0);
    end(); if (!dst) return;
    const f = byId().get(d.key); if (!f) return;
    if (dst === 'tray') { const i = ranks.indexOf(d.key); if (i >= 0) { ranks[i] = null; commit(f.n + ' removed from the ranking'); } return; }
    const i = +dst.slice(5); place(d.key, i); commit(f.n + ' at place ' + (ranks.indexOf(d.key) + 1));
  }

  // ---- un peu de fête quand une université prend la 1re place ----
  function confetti(target) {
    if (reduce || !target) return;
    const r = target.getBoundingClientRect(), cv = document.createElement('canvas'), ctx = cv.getContext('2d'), dpr = Math.min(2, devicePixelRatio || 1);
    cv.className = 'rk-conf'; cv.width = innerWidth * dpr; cv.height = innerHeight * dpr; document.body.appendChild(cv); ctx.scale(dpr, dpr);
    const cols = ['#f5b83d', '#e8457a', '#2f72bd', '#5cc8a8', '#ffd27a'], P = [];
    for (let k = 0; k < 90; k++) P.push({x: r.left + r.width / 2, y: r.top + 30, vx: (Math.random() - .5) * 9, vy: -Math.random() * 9 - 4, s: 4 + Math.random() * 5, a: Math.random() * 6, va: (Math.random() - .5) * .3, c: cols[k % cols.length]});
    const t0 = performance.now();
    (function f(now) { const t = now - t0; ctx.clearRect(0, 0, innerWidth, innerHeight);
      for (const p of P) { p.vy += .28; p.vx *= .99; p.x += p.vx; p.y += p.vy; p.a += p.va; ctx.save(); ctx.globalAlpha = Math.max(0, 1 - t / 1600); ctx.translate(p.x, p.y); ctx.rotate(p.a); ctx.fillStyle = p.c; ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2); ctx.restore(); }
      if (t < 1600) requestAnimationFrame(f); else cv.remove(); })(t0);
    target.querySelector('.rk-card')?.animate([{transform: 'scale(1)'}, {transform: 'scale(1.08)'}, {transform: 'scale(1)'}], {duration: 500, easing: 'cubic-bezier(.22,1,.36,1)'});
  }

  document.addEventListener('ee-favs', render);
  render(); lastTop = ranks[0];
})();
