window.PAYS_EN = {"Afrique du Sud":"South Africa","Allemagne":"Germany","Argentine":"Argentina","Australie":"Australia","Autriche":"Austria","Belgique":"Belgium","Brésil":"Brazil","Canada":"Canada","Chili":"Chile","Chine":"China","Chypre":"Cyprus","Colombie":"Colombia","Corée du Sud":"South Korea","Croatie":"Croatia","Côte d'Ivoire":"Côte d'Ivoire","Danemark":"Denmark","Espagne":"Spain","Estonie":"Estonia","Finlande":"Finland","Grèce":"Greece","Hongrie":"Hungary","Inde":"India","Indonésie":"Indonesia","Irlande":"Ireland","Italie":"Italy","Japon":"Japan","Lettonie":"Latvia","Lituanie":"Lithuania","Malaisie":"Malaysia","Maroc":"Morocco","Mexique":"Mexico","Norvège":"Norway","Nouvelle-Zélande":"New Zealand","Pays-Bas":"Netherlands","Philippines":"Philippines","Pologne":"Poland","Portugal":"Portugal","Pérou":"Peru","Roumanie":"Romania","Royaume-Uni":"United Kingdom","République tchèque":"Czech Republic","Singapour":"Singapore","Slovénie":"Slovenia","Suisse":"Switzerland","Suède":"Sweden","Sénégal":"Senegal","Taïwan":"Taiwan","Thaïlande":"Thailand","Tunisie":"Tunisia","Turquie":"Turkey","Uruguay":"Uruguay","Vietnam":"Vietnam","Émirats arabes unis":"United Arab Emirates","États-Unis":"United States","Géorgie":"Georgia","Islande":"Iceland",
"Afrique & Moyen-Orient":"Africa & Middle East","Amérique Latine":"Latin America","Amérique du Nord":"North America","Asie":"Asia","Europe":"Europe","Océanie":"Oceania"};
{
const ROOT = document.body.dataset.root || './';
const IDX = document.body.dataset.idx === '1';
const $ = (s, c = document) => c.querySelector(s);
const $$ = (s, c = document) => [...c.querySelectorAll(s)];
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches || document.documentElement.classList.contains('calm');
const fine = matchMedia('(pointer: fine)').matches;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const href = p => ROOT + p + (IDX ? (p.endsWith('/') ? 'index.html' : '') : '');
document.documentElement.classList.remove('no-js');

/* ---- header: solid on scroll, hide on scroll down ---- */
const hdr = $('.hdr');
let lastY = scrollY;
const onScroll = () => {
  const y = scrollY;
  hdr.classList.toggle('solid', y > 20 || document.body.classList.contains('menu-open'));
  if (!document.body.classList.contains('menu-open')) hdr.classList.toggle('hide', y > 300 && y > lastY + 4);
  if (y < lastY - 4) hdr.classList.remove('hide');
  lastY = y;
  const tt = $('.totop'); if (tt) tt.classList.toggle('on', y > 900);
  const pr = $('.progress');
  if (pr) { const h = document.documentElement.scrollHeight - innerHeight; pr.style.setProperty('--p', h > 0 ? Math.min(1, y / h) : 0); }
};
addEventListener('scroll', onScroll, {passive: true}); onScroll();
$('.burger')?.addEventListener('click', () => {
  const open = document.body.classList.toggle('menu-open');
  $('.burger').setAttribute('aria-expanded', open); onScroll();
});
$('.totop')?.addEventListener('click', () => scrollTo({top: 0}));
$$('.drawer a').forEach(l => l.addEventListener('click', () => { document.body.classList.remove('menu-open'); $('.burger')?.setAttribute('aria-expanded', false); onScroll(); }));

/* ---- reveal on scroll ---- */
const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), {rootMargin: '0px 0px -8% 0px'});
$$('[data-reveal]').forEach(el => io.observe(el));

/* ---- counters ---- */
const cio = new IntersectionObserver(es => es.forEach(e => {
  if (!e.isIntersecting) return; cio.unobserve(e.target);
  const el = e.target, to = +el.dataset.count; if (reduce) { el.textContent = to; return; }
  const t0 = performance.now(), dur = 1600;
  const tick = t => { const k = Math.min(1, (t - t0) / dur), v = 1 - Math.pow(1 - k, 4); el.textContent = Math.round(to * v); if (k < 1) requestAnimationFrame(tick); };
  requestAnimationFrame(tick);
}), {threshold: .6});
$$('[data-count]').forEach(el => cio.observe(el));

/* ---- rotating word ---- */
$$('.rot').forEach(r => {
  const w = $$('span', r); if (w.length < 2 || reduce) return;
  let i = 0;
  setInterval(() => {
    const cur = w[i]; i = (i + 1) % w.length; const nx = w[i];
    cur.classList.remove('on'); cur.classList.add('out');
    nx.classList.remove('out'); nx.classList.add('on');
    setTimeout(() => { cur.style.transition = 'none'; cur.classList.remove('out'); cur.offsetHeight; cur.style.transition = ''; }, 900);
  }, 2400);
});

/* ---- magnetic buttons ---- */
if (fine && !reduce) $$('.btn').forEach(b => {
  b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(); b.style.transform = `translate(${(e.clientX - r.left - r.width / 2) * .18}px,${(e.clientY - r.top - r.height / 2) * .28}px)`; });
  b.addEventListener('pointerleave', () => b.style.transform = '');
});

/* ---- spotlight + tilt cards ---- */
if (fine && !reduce) document.addEventListener('pointermove', e => {
  const c = e.target.closest?.('.ccard,.ticket,.utk'); if (!c) return;
  const r = c.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  c.style.setProperty('--mx', x + 'px'); c.style.setProperty('--my', y + 'px');
  if (c.classList.contains('ccard')) c.style.transform = `perspective(800px) rotateX(${(y / r.height - .5) * -6}deg) rotateY(${(x / r.width - .5) * 8}deg) translateY(-4px)`;
}, {passive: true});
document.addEventListener('pointerout', e => { const c = e.target.closest?.('.ccard'); if (c && !c.contains(e.relatedTarget)) c.style.transform = ''; });

/* ---- sliding tab indicator ---- */
function indicator(group) {
  const ind = $('.tab-ind', group), sel = $('[aria-selected=true]', group);
  if (!ind || !sel) return;
  ind.style.width = sel.offsetWidth + 'px';
  ind.style.transform = `translateX(${sel.offsetLeft}px)`;
}
addEventListener('resize', () => $$('.tabs,.tswitch').forEach(indicator));
addEventListener('load', () => $$('.tabs,.tswitch').forEach(indicator));
window.EE = {indicator, esc, href, ROOT};

/* ---- home: region tabs ---- */
const rt = $('#region-tabs');
if (rt) {
  const cards = $$('#region-grid .ccard');
  const pick = (r, scroll) => {
    $$('.tab', rt).forEach(t => t.setAttribute('aria-selected', t.dataset.r === r));
    let n = 0;
    cards.forEach(c => { const on = c.dataset.r === r; c.classList.toggle('hide', !on); c.classList.toggle('more', on && n >= 8); if (on && n < 8) { c.style.animation = 'none'; c.offsetHeight; c.style.animation = `ivIn .5s ${n++ * 40}ms both`; } });
    indicator(rt);
    const more = $('#region-more'); if (more) more.href = href('destinations/') + (IDX ? '' : '') + '#' + r;
  };
  rt.addEventListener('click', e => { const t = e.target.closest('.tab'); if (t) pick(t.dataset.r); });
  pick(($('.tab[data-r=europe]', rt) || $('.tab', rt)).dataset.r);
}

/* ---- destinations page filters ---- */
const dg = $('#dest-grid');
if (dg) {
  const cards = $$('.ccard', dg), q = $('#dest-q'), only = $('#dest-only');
  let region = '';
  const chips = $$('#dest-chips .chip');
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const apply = () => {
    const v = norm(q.value.trim()); let n = 0;
    cards.forEach(c => {
      const ok = (!region || c.dataset.r === region) && (!only.checked || +c.dataset.t > 0) && (!v || norm(c.dataset.s).includes(v));
      c.classList.toggle('hide', !ok); if (ok) n++;
    });
    $('#dest-count').textContent = n + ' destination' + (n > 1 ? 's' : '');
    $('#dest-empty').hidden = n > 0;
  };
  chips.forEach(ch => ch.addEventListener('click', () => {
    region = ch.dataset.r; chips.forEach(c => c.setAttribute('aria-pressed', c === ch));
    try { history.replaceState(null, '', region ? '#' + region : location.pathname); } catch (e) {}
    apply();
  }));
  q.addEventListener('input', apply); only.addEventListener('change', apply);
  const h = location.hash.slice(1); const ch0 = chips.find(c => c.dataset.r === h);
  if (ch0) ch0.click(); else apply();
}

/* ---- rails (prev/next) ---- */
$$('[data-rail]').forEach(nav => {
  const rail = $('#' + nav.dataset.rail);
  $$('button', nav).forEach(b => b.addEventListener('click', () => rail.scrollBy({left: (b.dataset.dir === 'next' ? 1 : -1) * Math.min(440, rail.clientWidth * .8), behavior: 'smooth'})));
});

/* ---- testimonial: who tabs + toc scrollspy ---- */
const wt = $$('.who-tab');
if (wt.length) {
  wt.forEach(t => t.addEventListener('click', () => {
    wt.forEach(x => x.setAttribute('aria-selected', x === t));
    $$('.iv').forEach(iv => iv.hidden = iv.id !== t.dataset.iv);
    buildToc();
    const top = $('#lecture').getBoundingClientRect().top + scrollY - 100;
    if (scrollY > top) scrollTo({top});
  }));
}
function buildToc() {
  const toc = $('.toc'); if (!toc) return;
  const iv = $('.iv:not([hidden])'); if (!iv) return;
  const secs = $$('.sec', iv);
  toc.innerHTML = '<b>Contents</b>' + secs.map(s => `<a href="#${s.id}">${esc($('h2', s).textContent)}</a>`).join('');
  spy && spy.disconnect();
  spy = new IntersectionObserver(es => es.forEach(e => {
    if (e.isIntersecting) $$('a', toc).forEach(a => a.classList.toggle('on', a.getAttribute('href') === '#' + e.target.id));
  }), {rootMargin: '-30% 0px -60% 0px'});
  secs.forEach(s => spy.observe(s));
}
let spy = null; buildToc();

/* ---- command palette ---- */
const cmdk = $('#cmdk');
let INDEX = null, sel = 0, items = [];
const loadIdx = async () => {
  if (INDEX) return INDEX;
  try { INDEX = await fetch(ROOT + 'assets/search.json').then(r => r.json()); } catch (e) { INDEX = []; }
  return INDEX;
};
const openK = async () => {
  if (!cmdk) return;
  cmdk.classList.add('on'); cmdk.setAttribute('aria-hidden', 'false');
  const inp = $('input', cmdk); inp.value = ''; setTimeout(() => inp.focus(), 30);
  await loadIdx(); render('');
};
const closeK = () => { cmdk?.classList.remove('on'); cmdk?.setAttribute('aria-hidden', 'true'); };
const nrm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
function render(q) {
  const v = nrm(q.trim());
  let res = INDEX.map(it => { const n = nrm(it.n + ' ' + (it.s || '')); const i = n.indexOf(v); return {it, sc: !v ? (it.k === 'p' ? 1 : it.t ? 2 : 3) : i < 0 ? 99 : (i === 0 ? 0 : 1) + (it.k === 'p' ? 0 : it.t ? .3 : .6)}; })
    .filter(x => x.sc < 99).sort((a, b) => a.sc - b.sc || a.it.n.localeCompare(b.it.n)).slice(0, v ? 40 : 12).map(x => x.it);
  items = res; sel = 0;
  const hi = s => { if (!v) return esc(s); const i = nrm(s).indexOf(v); return i < 0 ? esc(s) : esc(s.slice(0, i)) + '<mark>' + esc(s.slice(i, i + v.length)) + '</mark>' + esc(s.slice(i + v.length)); };
  $('ul', cmdk).innerHTML = res.length ? res.map((it, i) => `<li><a href="${href(it.u)}" class="${i ? '' : 'on'}"><img class="flag" src="${ROOT}../assets/flags/${it.f}.svg" alt="">
    <span>${hi(it.n)}<small>${esc(it.k === 'p' ? it.s : it.c)}</small>${it.r && window.recoHTML ? recoHTML(it.r, true) : ''}</span><span class="tag">${it.k === 'p' ? 'Country' : it.t ? 'Testimonial' : 'University'}</span></a></li>`).join('')
    : '<li class="empty">No results. Try a country, a city or a university.</li>';
}
if (cmdk) {
  $$('[data-search]').forEach(b => b.addEventListener('click', openK));
  cmdk.addEventListener('click', e => { if (e.target === cmdk) closeK(); });
  $('input', cmdk).addEventListener('input', e => render(e.target.value));
  addEventListener('keydown', e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); cmdk.classList.contains('on') ? closeK() : openK(); }
    else if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); openK(); }
    if (!cmdk.classList.contains('on')) return;
    if (e.key === 'Escape') closeK();
    const links = $$('li a', cmdk);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault(); sel = (sel + (e.key === 'ArrowDown' ? 1 : -1) + links.length) % links.length;
      links.forEach((a, i) => a.classList.toggle('on', i === sel)); links[sel]?.scrollIntoView({block: 'nearest'});
    }
    if (e.key === 'Enter' && links[sel]) { e.preventDefault(); location.href = links[sel].href; }
  });
}


/* ---- university logo strip: auto-scroll, pause on hover, drag / wheel / buttons ---- */
const mq = $('#mq');
if (mq) {
  let pos = 0, hover = false, touchHold = false, drag = null, rem = 0, resumeT = null, own = false, justDragged = false;
  const half = () => mq.scrollWidth / 2;
  const wrap = () => { const h = half(); if (h <= 0) return; while (pos >= h) pos -= h; while (pos < 0) pos += h; };
  const apply = () => { own = true; mq.scrollLeft = pos; };
  mq.addEventListener('scroll', () => { if (own) { own = false; return; } pos = mq.scrollLeft; rem = 0; wrap(); });
  mq.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') hover = true; });
  mq.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { hover = false; } });
  mq.addEventListener('pointerdown', e => {
    justDragged = false;
    if (e.pointerType === 'mouse') { drag = {x: e.clientX, start: pos, moved: 0}; }
    else { touchHold = true; clearTimeout(resumeT); }
  });
  addEventListener('pointermove', e => {
    if (!drag) return; const dx = e.clientX - drag.x; drag.moved = Math.max(drag.moved, Math.abs(dx));
    if (drag.moved > 4) mq.classList.add('dragging');
    pos = drag.start - dx; wrap(); apply();
  });
  const endDrag = e => {
    if (drag) { justDragged = drag.moved > 4; drag = null; setTimeout(() => mq.classList.remove('dragging'), 0); }
    if (e.pointerType !== 'mouse') { clearTimeout(resumeT); resumeT = setTimeout(() => touchHold = false, 1800); }
  };
  addEventListener('pointerup', endDrag); addEventListener('pointercancel', endDrag);
  mq.addEventListener('click', e => { if (justDragged) { e.preventDefault(); justDragged = false; } }, true);
  $$('.mq-btn').forEach(b => b.addEventListener('click', () => { rem += (+b.dataset.mq) * Math.min(560, mq.clientWidth * .6); }));
  const step = () => {
    if (Math.abs(rem) > .5) { const m = rem * .12; pos += m; rem -= m; wrap(); apply(); }
    else if (!hover && !drag && !touchHold && !reduce) { pos += .45; wrap(); apply(); }
    requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ---- CTA flight path: plane follows the dashed line on scroll ---- */
$$('.flight').forEach(svg => {
  const path = $('path', svg), plane = $('.fplane', svg); if (!path || !plane) return;
  const L = path.getTotalLength();
  const upd = () => {
    const r = svg.getBoundingClientRect(); const k = Math.min(1, Math.max(0, 1 - (r.top + r.height * .3) / innerHeight));
    const p = path.getPointAtLength(k * L), p2 = path.getPointAtLength(Math.min(L, k * L + 2));
    // the SVG is stretched (preserveAspectRatio=none): undo the stretch so the plane keeps its shape, and aim it in screen space
    const sx = r.width / 1200 || 1, sy = r.height / 500 || 1;
    const a = Math.atan2((p2.y - p.y) * sy, (p2.x - p.x) * sx) * 180 / Math.PI;
    plane.setAttribute('transform', `translate(${p.x},${p.y}) scale(${1 / sx},${1 / sy}) rotate(${a + 45})`);
  };
  addEventListener('scroll', upd, {passive: true}); addEventListener('resize', upd); upd();
});
}

// Compte : initiales dans l'en-tête si l'étudiant est connecté
(() => { let s = null; try { s = JSON.parse(localStorage.getItem('ee-session')); } catch (_) {}
  if (!s) return; const ini = ((s.prenom || '')[0] || '') + ((s.nom || '')[0] || '');
  document.querySelectorAll('.acc-btn').forEach(a => { a.classList.add('on'); a.textContent = ini.toUpperCase() || '✓'; a.setAttribute('aria-label', 'My space (' + (s.prenom || '') + ')'); a.title = 'My space'; });
  document.querySelectorAll('[data-acc-label]').forEach(l => l.textContent = 'My space · ' + (s.prenom || '')); })();

// Campus de départ : choisi dans Mon espace, il remplace « MRS » sur les billets et le point de départ du globe.
window.EE = window.EE || {};
window.EE.CAMPUS = [ // campus KEDGE (code façon aéroport, coordonnées pour le globe)
  {id: 'marseille', n: 'Marseille', c: 'MRS', ll: [5.37, 43.30]}, {id: 'bordeaux', n: 'Bordeaux', c: 'BOD', ll: [-0.58, 44.84]},
  {id: 'paris', n: 'Paris', c: 'PAR', ll: [2.35, 48.86]}, {id: 'toulon', n: 'Toulon', c: 'TLN', ll: [5.93, 43.12]},
  {id: 'avignon', n: 'Avignon', c: 'AVN', ll: [4.81, 43.95]}, {id: 'bastia', n: 'Bastia', c: 'BIA', ll: [9.45, 42.70]},
  {id: 'dakar', n: 'Dakar', c: 'DSS', ll: [-17.45, 14.69]}, {id: 'abidjan', n: 'Abidjan', c: 'ABJ', ll: [-4.01, 5.36]},
  {id: 'shanghai', n: 'Shanghai', c: 'SHA', ll: [121.47, 31.23]}, {id: 'suzhou', n: 'Suzhou', c: 'SZV', ll: [120.62, 31.30]},
  {id: 'mumbai', n: 'Mumbai', c: 'BOM', ll: [72.88, 19.08]}];
const AIR = { // « Autre ville » : vrai code d'aéroport des grandes villes françaises (sinon les 3 premières lettres)
  lyon: ['LYS', [4.84, 45.76]], nice: ['NCE', [7.26, 43.70]], toulouse: ['TLS', [1.44, 43.60]], nantes: ['NTE', [-1.55, 47.22]],
  lille: ['LIL', [3.06, 50.63]], strasbourg: ['SXB', [7.75, 48.57]], montpellier: ['MPL', [3.88, 43.61]], rennes: ['RNS', [-1.68, 48.11]],
  grenoble: ['GNB', [5.72, 45.19]], brest: ['BES', [-4.49, 48.39]], biarritz: ['BIQ', [-1.56, 43.48]], ajaccio: ['AJA', [8.74, 41.92]],
  clermontferrand: ['CFE', [3.09, 45.78]], rouen: ['URO', [1.10, 49.44]], reims: ['RHE', [4.03, 49.26]], dijon: ['DIJ', [5.04, 47.32]],
  tours: ['TUF', [0.69, 47.39]], pau: ['PUF', [-0.37, 43.30]], perpignan: ['PGF', [2.90, 42.70]], metz: ['ETZ', [6.18, 49.12]],
  nancy: ['ETZ', [6.18, 48.69]], caen: ['CFR', [-0.37, 49.18]], limoges: ['LIG', [1.26, 45.83]], lehavre: ['LEH', [0.11, 49.49]]};
window.EE.campus = {
  key: () => { try { const s = JSON.parse(localStorage.getItem('ee-session') || 'null'); return s && s.email ? 'ee-campus:' + s.email : null; } catch (_) { return null; } },
  get() { const k = this.key(); if (!k) return null; try { const v = JSON.parse(localStorage.getItem(k) || 'null'); if (!v) return null;
    if (v.id && v.id !== 'autre') return window.EE.CAMPUS.find(c => c.id === v.id) || null;
    if (v.id === 'autre' && v.n) { const key = v.n.normalize('NFD').replace(/[^A-Za-z]/g, '').toLowerCase(), a = AIR[key];
      return {id: 'autre', n: v.n, c: a ? a[0] : (key.slice(0, 3).toUpperCase() || 'MRS'), ll: a ? a[1] : null}; }
    return null; } catch (_) { return null; } },
  set(v) { const k = this.key(); if (!k) return; try { v ? localStorage.setItem(k, JSON.stringify(v)) : localStorage.removeItem(k); } catch (_) {} this.apply(); },
  apply() { const c = this.get(); if (!c) return;
    document.querySelectorAll('[data-dep]').forEach(el => { el.textContent = c.c; el.title = 'Departure: ' + c.n; }); }
};
window.EE.campus.apply();

// Photo de profil : gardée sur l'appareil (par compte), affichée partout où il y a les initiales.
window.EE.avatar = {
  key: () => { try { const s = JSON.parse(localStorage.getItem('ee-session') || 'null'); return s && s.email ? 'ee-avatar:' + s.email : null; } catch (_) { return null; } },
  get() { const k = this.key(); try { return k ? localStorage.getItem(k) : null; } catch (_) { return null; } },
  set(v) { const k = this.key(); if (!k) return false; try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (_) { return false; } this.apply(); return true; },
  apply() {
    const src = this.get();
    document.querySelectorAll('.acc-btn.on, .me-av, .lg-av').forEach(el => {
      el.classList.toggle('has-photo', !!src);
      el.style.backgroundImage = src ? 'url("' + src + '")' : '';
    });
  }
};
EE.avatar.apply();

/* ---- favoris : un cœur par université, liste gardée sur l'appareil (par compte) ---- */
(() => {
  let me = null; try { me = JSON.parse(localStorage.getItem('ee-session')); } catch (_) {}
  const KEY = 'ee-favs:' + (me && me.email || 'anon');
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch (_) { return []; } };
  const write = l => { try { localStorage.setItem(KEY, JSON.stringify(l)); } catch (_) {} document.dispatchEvent(new CustomEvent('ee-favs', {detail: l})); };
  const sync = () => { const ids = new Set(read().map(f => f.id));
    document.querySelectorAll('[data-fav]').forEach(b => { let d; try { d = JSON.parse(b.dataset.fav); } catch (_) { return; }
      const on = ids.has(d.id); b.setAttribute('aria-pressed', on); b.classList.toggle('on', on);
      b.setAttribute('aria-label', (on ? 'Remove ' : 'Add ') + d.n + (on ? ' from my favourites' : ' to my favourites')); b.title = on ? 'Remove from favourites' : 'Add to favourites'; }); };
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-fav]'); if (!b) return; e.preventDefault(); e.stopPropagation();
    let d; try { d = JSON.parse(b.dataset.fav); } catch (_) { return; }
    if (d.l === 'inline') { const im = b.parentNode.querySelector('.ulg img'); d.l = im ? im.src : null; }
    const l = read(), i = l.findIndex(f => f.id === d.id);
    if (i >= 0) l.splice(i, 1); else { l.unshift({...d, at: Date.now()}); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); }
    write(l); sync();
  });
  window.EE.favs = {read, write, KEY}; sync();
})();

// Menu de langue : se referme au clic ailleurs ou avec Échap
document.addEventListener('click', e => document.querySelectorAll('details.lang-menu[open]').forEach(d => { if (!d.contains(e.target)) d.open = false; }));
document.addEventListener('keydown', e => { if (e.key === 'Escape') document.querySelectorAll('details.lang-menu[open]').forEach(d => { d.open = false; d.querySelector('summary').focus(); }); });
