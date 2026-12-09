{
/* SHEET_CSV : lien CSV de l'onglet « Publié » de la feuille de réponses
   (Fichier > Partager > Publier sur le Web > onglet « Publié » > CSV). Vide = pas encore de notes. */
const SHEET_CSV = '';
const FORM = 'https://forms.gle/K2zvA4F4s5LxzYaL9';
const {PAYS, LISTE, EST} = JSON.parse(document.getElementById('tools-data').textContent);
const {esc, href, ROOT, indicator} = window.EE;
const $ = id => document.getElementById(id);
const LAB = {cours: 'Courses and teachers', campus: 'Campus', accueil: 'Welcome', logement: 'Housing', ville: 'City life'};
const PAGE = 24;
const ZONE_EN = {"Afrique & Moyen-Orient": "Africa & Middle East", "Amérique Latine": "Latin America", "Amérique du Nord": "North America", "Asie": "Asia", "Europe": "Europe", "Océanie": "Oceania"};
let UNIS = [], picked = [], shown = PAGE;

function parseCSV(t){const rows=[];let row=[],f='',q=false;for(let i=0;i<t.length;i++){const c=t[i];if(q){if(c=='"'&&t[i+1]=='"'){f+='"';i++}else if(c=='"')q=false;else f+=c}else if(c=='"')q=true;else if(c==','){row.push(f);f=''}else if(c=='\n'||c=='\r'){if(c=='\r'&&t[i+1]=='\n')i++;row.push(f);rows.push(row);row=[];f=''}else f+=c}if(f||row.length){row.push(f);rows.push(row)}return rows}
function aggregate(rows){
  const h=rows[0].map(x=>x.trim()),col=k=>h.findIndex(x=>x.startsWith(k));
  const C={nom:col('Université partenaire'),cours:col('Note les cours'),campus:col('Note le campus'),accueil:col("Note l'accueil"),logement:col('Note ton logement'),ville:col('Note la vie'),globale:col('Note globale'),loyer:col('Loyer'),c1:col('Courses'),c2:col('Transports'),c3:col('Sorties'),anglais:col("Avec l'anglais"),charge:col('La charge')};
  const ANG={'Partout sans problème':4,'Dans la plupart des situations':3,'Il faut quelques bases de la langue locale':2,'Difficile sans la langue locale':1};
  const g={},out={};
  rows.slice(1).forEach(r=>{const nom=(r[C.nom]||'').trim().replace(/\s+/g,' ');if(nom)(g[nom]=g[nom]||[]).push(r)});
  const num=(r,i)=>parseFloat(String(r[i]??'').replace(',','.'));
  const avg=(arr,i)=>{const v=arr.map(r=>num(r,i)).filter(x=>!isNaN(x));return v.length?v.reduce((a,b)=>a+b,0)/v.length:NaN};
  Object.entries(g).forEach(([nom,arr])=>{
    const notes={};['cours','campus','accueil','logement','ville','globale'].forEach(k=>notes[k]=+(avg(arr,C[k])||0).toFixed(1));
    const loyer=avg(arr,C.loyer),extra=[C.c1,C.c2,C.c3].map(i=>avg(arr,i)).filter(x=>!isNaN(x)).reduce((a,b)=>a+b,0);
    const ang=arr.map(r=>ANG[r[C.anglais]]).filter(Boolean),ch=arr.map(r=>r[C.charge]).filter(Boolean);
    const mode=a=>a.slice().sort((x,y)=>a.filter(v=>v===y).length-a.filter(v=>v===x).length)[0]||'–';
    out[nom]={notes,budgetReel:isNaN(loyer)?null:Math.round(loyer+extra),anglaisReel:ang.length?Math.round(ang.reduce((a,b)=>a+b,0)/ang.length):null,charge:mode(ch),nForm:arr.length};
  });
  return out;
}
function build(stats){
  UNIS = LISTE.map(([pays, raw, temo, nom, fac, turl, iso2, cslug, cname, ini, logo, rc]) => {
    const a = rc && rc.a || [], ft = rc && rc.ft || [], qs = rc && rc.qs || 0, triple = a.length === 3;
    const p = PAYS[pays], s = stats[raw], e = EST[raw];
    return {raw, nom, fac, pays, cname, ini, logo, disp: p.disp, zone: p.zone, code: p.code, iso2, cslug, turl, langue: p.langue, climat: p.climat, dep: p.dep, temo,
      notes: s ? s.notes : e ? e.notes : null, est: !s && !!e, nEst: e ? e.n : 0, budget: s && s.budgetReel ? s.budgetReel : p.budget, budgetReel: !!(s && s.budgetReel),
      anglais: s && s.anglaisReel ? s.anglaisReel : p.anglais, charge: s ? s.charge : '–', n: s ? s.nForm : 0,
      rent: p.rent, sec: p.sec, km: p.km, acc: a, triple, ft, qs,
      car: triple || ft.length || qs ? 3 : a.length >= 2 ? 2.5 : a.length ? 2 : 1};   // valeur pour le CV, d'après les labels réels
  });
}
const stars = v => `<span class="stars" role="img" aria-label="${v.toFixed(1)} out of 5">★★★★★<span style="width:${v / 5 * 100}%">★★★★★</span></span>`;
const angTxt = a => ['', 'Local language essential', 'Basics of the local language useful', 'English in most situations', 'English everywhere'][a] || '–';
const g = u => u.notes && u.notes.globale ? u.notes.globale : 0;
function recoBadges(u){ return window.recoHTML ? recoHTML(u.raw, false) : ''; }
function card(u){
  const notes = g(u)
    ? `<div>${stars(u.notes.globale)} <b>${u.notes.globale.toFixed(1)}</b> <span class="muted">· ${u.est ? `estimated from ${u.nEst} testimonial${u.nEst > 1 ? 's' : ''}` : `${u.n} rating${u.n > 1 ? 's' : ''}`}</span></div>
       <div style="display:grid;gap:6px">${Object.keys(LAB).map(k => `<div class="meter"><span>${LAB[k]}</span><span class="bar"><i style="--w:${u.notes[k] / 5 * 100}%"></i></span><b>${u.notes[k].toFixed(1)}</b></div>`).join('')}</div>`
    : `<p class="muted" style="margin:0;font-size:14px">No rating yet for this university.</p>`;
  return `<article class="utk ${picked.includes(u.raw) ? 'picked' : ''}">
    ${useQuiz && quizDone() ? `<span class="qmatch" title="Based on your quiz answers">${quizFit(u)}%<small>for you</small></span>` : ''}
    <div class="top"><img class="flag" src="${ROOT}../assets/flags/${u.iso2}.svg" alt="">${esc(u.disp)} · ${esc(ZONE_EN[u.zone] || u.zone)}</div>
    <div><h3>${esc(u.nom)}</h3>${u.fac ? `<div class="muted" style="font-size:13px;margin-top:2px">${esc(u.fac)}</div>` : ''}</div>
    ${recoBadges(u)}
    ${notes}
    <div class="chips">${u.temo ? `<span class="pill t">${u.temo} testimonial${u.temo > 1 ? 's' : ''}</span>` : ''}<span class="pill">~${u.budget} €/month${u.budgetReel ? '' : ' (est.)'}</span><span class="pill">${esc(angTxt(u.anglais))}</span></div>
    ${u.turl ? `<a class="link" href="${href(u.turl)}">Read the testimonial <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>` : `<a class="link" href="${FORM}" target="_blank" rel="noopener">Been there? Rate it <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>`}
    <div class="utk-foot"><label class="ck"><input type="checkbox" data-n="${esc(u.raw)}" ${picked.includes(u.raw) ? 'checked' : ''}> Compare</label>${favBtn(u)}</div>
  </article>`;
}
// cœur favori : même format que les cœurs des pages pays et témoignages (géré par app.js)
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.3C1.4 7.8 3.6 4.5 7 4.5c2 0 3.6 1.1 5 2.9 1.4-1.8 3-2.9 5-2.9 3.4 0 5.6 3.3 4.3 6.7-1.8 4.7-9.3 9.3-9.3 9.3z"/></svg>';
function favBtn(u) {
  const on = !!(window.EE && EE.favs && EE.favs.read().some(f => f.id === u.raw));
  const d = JSON.stringify({id: u.raw, n: u.nom, c: u.cname, h: u.turl || ('destinations/' + u.cslug + '/'), l: u.logo, i: u.ini});
  return `<button type="button" class="fav utk-fav${on ? ' on' : ''}" aria-pressed="${on}" aria-label="${on ? 'Remove ' : 'Add '}${esc(u.nom)}${on ? ' from my favourites' : ' to my favourites'}" title="${on ? 'Remove from favourites' : 'Add to favourites'}" data-fav="${esc(d)}">${HEART}</button>`;
}
function filtered(){
  const q = $('t-q').value.trim().toLowerCase(), z = $('t-zone').value, p = $('t-pays').value, s = $('t-sort').value, only = $('t-temo').checked;
  return UNIS.filter(u => (!z || u.zone === z) && (!p || u.pays === p) && (!only || u.temo || g(u)) && (!q || (u.nom + ' ' + u.raw + ' ' + u.disp).toLowerCase().includes(q)) && passF(u))
    .sort({moi: (a, b) => (quizFit(b) || 0) - (quizFit(a) || 0) || b.temo - a.temo, temo: (a, b) => (b.temo + b.n) - (a.temo + a.n) || g(b) - g(a), globale: (a, b) => g(b) - g(a) || b.temo - a.temo, budget: (a, b) => a.budget - b.budget, az: (a, b) => a.nom.localeCompare(b.nom)}[s]);
}
function renderGrid(){
  const l = filtered();
  $('t-count').textContent = l.length + ' universit' + (l.length > 1 ? 'ies' : 'y') + (l.length > shown ? ` · ${shown} shown` : '');
  $('t-grid').innerHTML = l.length ? l.slice(0, shown).map(card).join('') : `<p class="empty">No university matches all these criteria.${activeF().length ? ' Remove a filter or two to widen your search.' : ' Try another word or another country.'}</p>`;
  $('t-more').hidden = l.length <= shown;
}
// ---------- filtres avancés (préfixe flt-) ----------
const EU = new Set(['Allemagne', 'Autriche', 'Belgique', 'Chypre', 'Croatie', 'Danemark', 'Espagne', 'Estonie', 'Finlande', 'Grèce', 'Hongrie', 'Irlande', 'Italie', 'Lettonie', 'Lituanie', 'Pays-Bas', 'Pologne', 'Portugal', 'Roumanie', 'Slovénie', 'Suède', 'Tchéquie']);
const NOVISA = new Set([...EU, 'Norvège', 'Suisse']);            // UE + EEE + Suisse : pas de visa étudiant pour un Français
const ERASMUS = new Set([...EU, 'Norvège', 'Turquie']);         // pays du programme Erasmus+
const NOTE_K = [['globale', 'Overall rating'], ['cours', 'Courses and teachers'], ['campus', 'Campus'], ['accueil', 'Welcome'], ['logement', 'Housing'], ['ville', 'City life']];
const F0 = () => ({n: {globale: 0, cours: 0, campus: 0, accueil: 0, logement: 0, ville: 0}, noted: false, budget: 2000, rent: 1100, langue: [], anglais: 0, climat: [], dep: [], sec: 0, km: 19000, acc: false, triple: false, ft: false, qs: false, novisa: false, erasmus: false, temo: 0, fav: false});
let F = F0();
try { const sv = JSON.parse(localStorage.getItem('ee-filtres')); if (sv) F = Object.assign(F0(), sv, {n: Object.assign(F0().n, sv.n || {})}); } catch (_) {}
const saveF = () => { try { localStorage.setItem('ee-filtres', JSON.stringify(F)); } catch (_) {} };
const favIds = () => new Set(window.EE && EE.favs ? EE.favs.read().map(f => f.id) : []);
function passF(u){
  const nk = Object.keys(F.n).filter(k => F.n[k] > 0);
  if ((F.noted || nk.length) && !g(u)) return false;
  if (nk.some(k => (u.notes[k] || 0) < F.n[k])) return false;
  if (F.budget < 2000 && u.budget > F.budget) return false;
  if (F.rent < 1100 && u.rent > F.rent) return false;
  if (F.langue.length && !F.langue.includes(u.langue)) return false;
  if (F.anglais && u.anglais < F.anglais) return false;
  if (F.climat.length && !F.climat.includes(u.climat)) return false;
  if (F.dep.length && !F.dep.includes(String(u.dep))) return false;
  if (F.sec && u.sec < F.sec) return false;
  if (F.km < 19000 && u.km > F.km) return false;
  if (F.acc && !u.acc.length) return false;
  if (F.triple && !u.triple) return false;
  if (F.ft && !u.ft.length) return false;
  if (F.qs && !u.qs) return false;
  if (F.novisa && !NOVISA.has(u.pays)) return false;
  if (F.erasmus && !ERASMUS.has(u.pays)) return false;
  if (F.temo && u.temo < F.temo) return false;
  if (F.fav && !favIds().has(u.raw)) return false;
  return true;
}
const OUT = {budget: v => v >= 2000 ? 'doesn’t matter' : `${v} € max`, rent: v => v >= 1100 ? 'doesn’t matter' : `${v} € max`, km: v => v >= 19000 ? 'doesn’t matter' : `${Math.round(v).toLocaleString('en-GB')} km max (~${Math.max(1, Math.round(v / 800 + 1))} h flight)`, temo: v => v ? `${v} testimonial${v > 1 ? 's' : ''}` : 'doesn’t matter'};
function activeF(){   // [libellé, fonction pour retirer]
  const a = [], L = (t, f) => a.push([t, f]);
  NOTE_K.forEach(([k, l]) => F.n[k] && L(`${l} : ${F.n[k].toLocaleString('en-GB')} ★ and up`, () => F.n[k] = 0));
  if (F.noted) L('Rated', () => F.noted = false);
  if (F.budget < 2000) L(`Budget ≤ ${F.budget} €`, () => F.budget = 2000);
  if (F.rent < 1100) L(`Rent ≤ ${F.rent} €`, () => F.rent = 1100);
  const LG = {en: 'English', es: 'Spanish', fr: 'French', autre: 'Other language'}; F.langue.forEach(v => L(LG[v], () => F.langue = F.langue.filter(x => x !== v)));
  if (F.anglais) L(F.anglais === 4 ? 'English everywhere' : 'English most of the time', () => F.anglais = 0);
  const CL = {soleil: 'Sunny', saisons: 'Seasons'}; F.climat.forEach(v => L(CL[v], () => F.climat = F.climat.filter(x => x !== v)));
  const DP = {1: 'Close to France', 2: 'A change of scene', 3: 'Big leap'}; F.dep.forEach(v => L(DP[v], () => F.dep = F.dep.filter(x => x !== v)));
  if (F.sec) L(F.sec === 3 ? 'Very safe' : 'Safe', () => F.sec = 0);
  if (F.km < 19000) L(`≤ ${Math.round(F.km).toLocaleString('en-GB')} km`, () => F.km = 19000);
  if (F.acc) L('Accredited', () => F.acc = false);
  if (F.triple) L('Triple Crown', () => F.triple = false);
  if (F.ft) L('FT-ranked', () => F.ft = false);
  if (F.qs) L('Top 100 QS', () => F.qs = false);
  if (F.novisa) L('No visa', () => F.novisa = false);
  if (F.erasmus) L('Erasmus+', () => F.erasmus = false);
  if (F.temo) L(`≥ ${F.temo} testimonial${F.temo > 1 ? 's' : ''}`, () => F.temo = 0);
  if (F.fav) L('My favourites', () => F.fav = false);
  return a;
}
function syncF(){   // remet le panneau dans l'état de F
  const box = $('flt'); if (!box) return;
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>';
  $('flt-notes').innerHTML = NOTE_K.map(([k, l]) => `<div class="flt-st"><span class="flt-st-l" id="flt-sl-${k}">${l}</span><div class="flt-stars" role="group" aria-labelledby="flt-sl-${k}">${[1, 2, 3, 4, 5].map(v => `<button type="button" data-star="${k}" data-sv="${v}" class="${F.n[k] >= v ? 'on' : ''}" aria-pressed="${F.n[k] >= v}" aria-label="${v} star${v > 1 ? 's' : ''} minimum">${STAR}</button>`).join('')}</div><b>${F.n[k] ? F.n[k] + ' ★ and up' : 'all'}</b></div>`).join('');
  box.querySelectorAll('input[type=range][data-f]').forEach(r => { r.value = F[r.dataset.f]; const o = box.querySelector(`[data-out="${r.dataset.f}"]`); if (o) o.textContent = OUT[r.dataset.f](+r.value); });
  box.querySelectorAll('input[type=checkbox][data-f]').forEach(c => c.checked = !!F[c.dataset.f]);
  box.querySelectorAll('[data-multi]').forEach(gp => gp.querySelectorAll('button').forEach(b => { const on = F[gp.dataset.multi].includes(b.dataset.v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
  box.querySelectorAll('[data-one]').forEach(gp => gp.querySelectorAll('button').forEach(b => { const on = String(F[gp.dataset.one]) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
  const act = activeF(), n = $('flt-n');
  n.hidden = !act.length; n.textContent = act.length;
  $('flt-active').innerHTML = act.length ? act.map(([t], i) => `<button type="button" data-rmf="${i}">${esc(t)} <span aria-hidden="true">×</span><span class="sr">Remove this filter</span></button>`).join('') + '<button type="button" class="flt-clear" data-rmf="all">Clear all</button>' : '';
}
function changedF(){ saveF(); syncF(); shown = PAGE; renderGrid(); $('flt-close').textContent = `View ${filtered().length} universit${filtered().length > 1 ? 'ies' : 'y'}`; }
function initF(){
  const box = $('flt'); if (!box) return;
  const open = v => { box.hidden = !v; $('flt-open').setAttribute('aria-expanded', v); if (v) box.scrollIntoView({behavior: 'smooth', block: 'start'}); };
  $('flt-open').addEventListener('click', () => open(box.hidden));
  $('flt-close').addEventListener('click', () => { open(false); $('t-count').scrollIntoView({behavior: 'smooth', block: 'center'}); });
  $('flt-reset').addEventListener('click', () => { F = F0(); changedF(); });
  box.addEventListener('input', e => {
    const t = e.target;
    if (t.type === 'range' && t.dataset.f) { F[t.dataset.f] = +t.value; changedF(); }
    if (t.type === 'checkbox' && t.dataset.f) { F[t.dataset.f] = t.checked; changedF(); }
  });
  box.addEventListener('click', e => {
    const st = e.target.closest('button[data-star]');
    if (st) { const k = st.dataset.star, v = +st.dataset.sv; F.n[k] = F.n[k] === v ? 0 : v; changedF(); return; }
    const b = e.target.closest('button[data-v]'); if (!b) return;
    const m = b.parentElement.dataset.multi, o = b.parentElement.dataset.one;
    if (m) F[m] = F[m].includes(b.dataset.v) ? F[m].filter(x => x !== b.dataset.v) : [...F[m], b.dataset.v];
    if (o) F[o] = +b.dataset.v;
    changedF();
  });
  $('flt-active').addEventListener('click', e => {
    const b = e.target.closest('[data-rmf]'); if (!b) return;
    if (b.dataset.rmf === 'all') F = F0(); else activeF()[+b.dataset.rmf][1]();
    changedF();
  });
  document.addEventListener('ee-favs', () => { if (F.fav) renderGrid(); });
  syncF();
}
function fillPays(){
  const z = $('t-zone').value, cur = $('t-pays').value;
  const ps = Object.keys(PAYS).filter(p => !z || PAYS[p].zone === z).sort((a, b) => PAYS[a].disp.localeCompare(PAYS[b].disp));
  $('t-pays').innerHTML = '<option value="">All countries</option>' + ps.map(p => `<option value="${esc(p)}" ${p === cur ? 'selected' : ''}>${esc(PAYS[p].disp)}</option>`).join('');
}
function renderTray(){
  $('t-tray').classList.toggle('on', picked.length > 0);
  $('t-tray-t').textContent = picked.length + ' / 3' + (picked.length < 2 ? ' · pick at least 2' : ' selected');
  $('t-go').disabled = picked.length < 2;
}
/* ---- le face-à-face : jusqu'à 3 universités, ce qui compte pour toi, radar, critère par critère ---- */
const VS_COL = ['#2f72bd', '#f0795b', '#12a37b'];
const PRIO = [['budget', 'Budget'], ['cours', 'Courses'], ['ville', 'City life'], ['logement', 'Housing'], ['anglais', 'English'], ['sec', 'Safety'], ['km', 'Staying close'], ['temo', 'Alumni opinions']];
let prio = new Set(), prioTouched = false;
const CRIT = [
  // [clé, libellé, valeur, score 0..1 (relatif au groupe), affichage, sens]
  ['globale', 'Overall rating', u => nt(u, 'globale'), (v, vs) => v / 5, v => v.toFixed(1) + ' / 5', 'max'],
  ['cours', 'Courses and teachers', u => nt(u, 'cours'), v => v / 5, v => v.toFixed(1), 'max'],
  ['campus', 'Campus', u => nt(u, 'campus'), v => v / 5, v => v.toFixed(1), 'max'],
  ['accueil', 'Welcome', u => nt(u, 'accueil'), v => v / 5, v => v.toFixed(1), 'max'],
  ['logement', 'Housing', u => nt(u, 'logement'), v => v / 5, v => v.toFixed(1), 'max'],
  ['ville', 'City life', u => nt(u, 'ville'), v => v / 5, v => v.toFixed(1), 'max'],
  ['budget', 'Budget per month', u => u.budget, (v, vs) => Math.min(...vs) / v, v => '~' + v + ' €', 'min'],
  ['anglais', "Ease with English", u => u.anglais, v => v / 4, v => ['', 'Local language', 'Basics help', 'Often', 'Everywhere'][v] || v, 'max'],
  ['sec', 'Safety', u => PAYS[u.pays].sec, v => v / 3, v => ['', 'Be careful', 'Fair', 'Very good'][v], 'max'],
  ['km', 'Distance from Paris', u => PAYS[u.pays].km, (v, vs) => Math.min(...vs) / v, v => '~' + Math.max(1, Math.round(v / 800 + .5)) + ' h flight', 'min'],
  ['temo', 'Testimonials', u => u.temo, (v, vs) => Math.max(...vs) ? v / Math.max(...vs) : 0, v => v, 'max']
];
const RADAR = ['cours', 'campus', 'accueil', 'logement', 'ville', 'budget', 'anglais', 'sec'];
function nt(u, k) { return u.notes && u.notes[k] ? u.notes[k] : null; }
function analyse(us) {
  const rows = CRIT.map(([k, l, f, sc, fmt, dir]) => {
    const vs = us.map(f), nums = vs.filter(v => v != null);
    const scores = vs.map(v => v == null ? null : Math.max(0, Math.min(1, sc(v, nums))));
    const best = nums.length > 1 && new Set(nums).size > 1 ? (dir === 'min' ? Math.min(...nums) : Math.max(...nums)) : null;
    return {k, l, vs, scores, fmt, best};
  });
  const w = k => prio.size ? (prio.has(k) ? 3 : prio.has('cours') && k === 'globale' ? 1 : .6) : 1;
  const crit = us.map((u, i) => { let s = 0, t = 0; rows.forEach(r => { if (r.scores[i] == null) return; const ww = w(r.k); s += r.scores[i] * ww; t += ww; }); return t ? s / t * 100 : 0; });
  const quiz = us.map(u => useQuiz ? quizFit(u) : null);
  const match = us.map((u, i) => Math.round(quiz[i] == null ? crit[i] : crit[i] * .5 + quiz[i] * .5));
  const wins = us.map((u, i) => rows.filter(r => r.best != null && r.vs[i] === r.best).length);
  return {rows, match, wins, quiz, crit: crit.map(Math.round)};
}
function radar(us, rows) {
  const R = 110, C = 140, n = RADAR.length, pt = (i, f) => { const a = -Math.PI / 2 + i * 2 * Math.PI / n; return [C + Math.cos(a) * R * f, C + Math.sin(a) * R * f]; };
  const lab = {cours: 'Courses', campus: 'Campus', accueil: 'Welcome', logement: 'Housing', ville: 'City', budget: 'Budget', anglais: 'English', sec: 'Safety'};
  let g = [.25, .5, .75, 1].map(f => `<polygon class="rd-grid" points="${RADAR.map((_, i) => pt(i, f).join(',')).join(' ')}"/>`).join('');
  g += RADAR.map((k, i) => { const [x, y] = pt(i, 1), [lx, ly] = pt(i, 1.2); return `<line class="rd-ax" x1="${C}" y1="${C}" x2="${x}" y2="${y}"/><text class="rd-lab" x="${lx}" y="${ly}" text-anchor="${Math.abs(lx - C) < 8 ? 'middle' : lx > C ? 'start' : 'end'}" dominant-baseline="middle">${lab[k]}</text>`; }).join('');
  g += us.map((u, j) => { const pts = RADAR.map((k, i) => { const r = rows.find(x => x.k === k); return pt(i, r.scores[j] == null ? 0 : .08 + r.scores[j] * .92).join(','); }).join(' ');
    return `<polygon class="rd-poly" data-j="${j}" points="${pts}" style="--c:${VS_COL[j]}"/>`; }).join('');
  return `<svg class="rd" viewBox="-20 -10 320 300" role="img" aria-label="Criteria radar">${g}</svg>`;
}
function vsCard(u, j, m, wins, lead, qf, cr) {
  return `<div class="vs-card${lead ? ' lead' : ''}" style="--c:${VS_COL[j]};--i:${j}" data-j="${j}">
    <button class="vs-x" data-rm="${esc(u.raw)}" aria-label="Remove ${esc(u.nom)}">×</button>
    ${lead ? '<span class="vs-crown" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg></span>' : ''}
    <div class="vs-ring" style="--p:${m}"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9"/><circle class="v" cx="18" cy="18" r="15.9" pathLength="100"/></svg><b data-count="${m}">0</b><small>%</small></div>
    <img class="flag" src="${ROOT}../assets/flags/${u.iso2}.svg" alt="">
    <h3>${esc(u.nom)}</h3><p class="muted">${esc(u.disp)}</p>
    <p class="vs-wins">${wins} criteri${wins > 1 ? 'a' : 'on'} won</p>
    ${qf != null ? `<p class="vs-split"><span>Your profile ${qf}%</span><span>Criteria ${cr}%</span></p>` : ''}
    ${u.turl ? `<a class="link" href="${href(u.turl)}">Read the testimonial</a>` : ''}
  </div>`;
}
function renderCompare(scroll){
  const us = picked.map(n => UNIS.find(u => u.raw === n)).filter(Boolean);
  if (us.length < 2) { $('t-cmp').innerHTML = ''; return; }
  if (!prioTouched && useQuiz && quizDone()) prio = quizPrio();
  const {rows, match, wins, quiz, crit} = analyse(us), top = Math.max(...match), lead = match.filter(m => m === top).length === 1 ? match.indexOf(top) : -1;
  const vsSep = '<span class="vs-vs" aria-hidden="true">VS</span>';
  const head = us.map((u, j) => vsCard(u, j, match[j], wins[j], j === lead, quiz[j], crit[j])).join(vsSep) + (us.length < 3 ? vsSep + `<div class="vs-add"><span>+</span><label class="sr" for="vs-q">Add a university</label><input id="vs-q" placeholder="Add a university…" autocomplete="off"><div class="vs-sug"></div></div>` : '');
  const bars = rows.filter(r => r.vs.some(v => v != null)).map(r => `<div class="vs-row${prio.has(r.k) ? ' hot' : ''}"><div class="vs-l">${r.l}</div><div class="vs-bars">${r.vs.map((v, j) => `<div class="vs-b${v != null && v === r.best ? ' win' : ''}" style="--c:${VS_COL[j]};--w:${r.scores[j] == null ? 0 : Math.max(4, r.scores[j] * 100)}%"><span class="vs-trk"><i></i></span><span class="vs-v">${v == null ? '–' : esc(String(r.fmt(v)))}${v != null && v === r.best ? ' <em aria-label="best">★</em>' : ''}</span></div>`).join('')}</div></div>`).join('');
  const info = [['Language', u => ({fr: 'French', en: 'English', es: 'Spanish', autre: 'Local language'})[u.langue] || '–'], ['Climate', u => ({soleil: 'Rather sunny', saisons: 'Proper seasons'})[u.climat] || '–'], ['Accreditations', u => u.triple ? 'Triple Crown' : u.acc.join(', ') || 'None'], ['Rankings', u => [...u.ft.map(([k, r]) => `FT ${k} #${r}`), u.qs ? `QS management #${u.qs}` : ''].filter(Boolean).join(' · ') || '–'], ['Workload', u => u.charge], ['Rating source', u => u.est ? `Estimated (${u.nEst} testimonial${u.nEst > 1 ? 's' : ''})` : u.n ? `${u.n} response${u.n > 1 ? 's' : ''}` : 'Not rated yet']];
  const infoRows = info.filter(([l, f]) => us.some(u => { const v = f(u); return v && v !== '–'; }));
  $('t-cmp').innerHTML = `<section class="vs" aria-label="Comparison">
    <div class="vs-top"><h2 class="h2">Head-to-head</h2><p class="muted">The percentage shows how well each university suits you, based on your priorities${useQuiz && quizDone() ? ' and your quiz answers' : ''}.</p></div>
    <div class="vs-head n${us.length}">${head}</div>
    ${quizDone() ? `<div class="vs-quiz${useQuiz ? ' on' : ''}"><span class="vs-qi" aria-hidden="true">${useQuiz ? '✓' : '?'}</span><p>${useQuiz ? '<b>Your quiz answers count for half of the score.</b> They also chose your priorities below, and you can change them.' : '<b>Your quiz answers are not being taken into account.</b>'}</p><button type="button" class="btn btn-ghost btn-sm" data-quiz="${useQuiz ? 'off' : 'on'}">${useQuiz ? 'Don’t use them' : 'Use them'}</button><button type="button" class="me-link" data-quiz="go">Retake the quiz</button></div>`
      : `<div class="vs-quiz"><span class="vs-qi" aria-hidden="true">?</span><p><b>Take the quiz (2 minutes)</b>: your answers will count towards this score so it really fits your profile.</p><button type="button" class="btn btn-primary btn-sm" data-quiz="go">Take the quiz</button></div>`}
    <div class="vs-prio"><b>What matters to you</b><div class="vs-chips">${PRIO.map(([k, l]) => `<button type="button" class="vs-chip${prio.has(k) ? ' on' : ''}" data-prio="${k}" aria-pressed="${prio.has(k)}">${l}</button>`).join('')}</div></div>
    <div class="vs-body"><div class="vs-radar">${radar(us, rows)}<div class="vs-leg">${us.map((u, j) => `<button type="button" data-j="${j}" style="--c:${VS_COL[j]}"><i></i>${esc(u.nom)}</button>`).join('')}</div></div>
      <div class="vs-rows">${bars}</div></div>
    <div class="vs-info">${infoRows.map(([l, f]) => `<div class="vs-row"><div class="vs-l">${l}</div><div class="vs-tags">${us.map((u, j) => `<span style="--c:${VS_COL[j]}">${esc(String(f(u) || '–'))}</span>`).join('')}</div></div>`).join('')}</div>
  </section>`;
  // compteurs animés + petite fête pour le gagnant
  $('t-cmp').querySelectorAll('[data-count]').forEach(b => { const to = +b.dataset.count, t0 = performance.now(), d = 900; const step = t => { const k = Math.min(1, (t - t0) / d); b.textContent = Math.round(to * (1 - Math.pow(1 - k, 3))); if (k < 1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
  if (lead >= 0 && !document.documentElement.classList.contains('calm')) burst($('t-cmp').querySelector('.vs-card.lead'));
  if (scroll) $('t-cmp').scrollIntoView({behavior: 'smooth', block: 'start'});
}
function burst(el) {
  if (!el) return; const r = el.getBoundingClientRect();
  for (let i = 0; i < 26; i++) { const p = document.createElement('i'); p.className = 'vs-conf'; p.style.left = (r.left + r.width / 2) + 'px'; p.style.top = (r.top + 40) + 'px';
    p.style.setProperty('--dx', (Math.random() * 2 - 1) * 160 + 'px'); p.style.setProperty('--dy', (-60 - Math.random() * 140) + 'px'); p.style.setProperty('--r', Math.random() * 720 + 'deg');
    p.style.background = VS_COL[i % 3]; document.body.appendChild(p); setTimeout(() => p.remove(), 1200); }
}
$('t-cmp').addEventListener('click', e => {
  const qz = e.target.closest('[data-quiz]'); if (qz) { if (qz.dataset.quiz === 'go') { show('quiz'); $('v-quiz').scrollIntoView({behavior: 'smooth'}); return; } useQuiz = qz.dataset.quiz === 'on'; if (!useQuiz) prio = new Set(); prioTouched = false; saveQuiz(); renderCompare(); renderGrid(); return; }
  const c = e.target.closest('[data-prio]'); if (c) { prioTouched = true; const k = c.dataset.prio; prio.has(k) ? prio.delete(k) : prio.add(k); renderCompare(); return; }
  const rm = e.target.closest('[data-rm]'); if (rm) { picked = picked.filter(x => x !== rm.dataset.rm); renderTray(); renderGrid(); renderCompare(); return; }
  const s = e.target.closest('[data-add]'); if (s) { if (picked.length < 3 && !picked.includes(s.dataset.add)) picked.push(s.dataset.add); renderTray(); renderGrid(); renderCompare(); return; }
  const lg = e.target.closest('.vs-leg button'); if (lg) { const j = lg.dataset.j, on = lg.classList.toggle('solo'); $('t-cmp').querySelectorAll('.vs-leg button').forEach(b => b !== lg && b.classList.remove('solo')); $('t-cmp').querySelectorAll('.rd-poly').forEach(p => p.classList.toggle('dim', on && p.dataset.j !== j)); }
});
$('t-cmp').addEventListener('input', e => {
  if (e.target.id !== 'vs-q') return; const q = e.target.value.trim().toLowerCase(), box = $('t-cmp').querySelector('.vs-sug');
  const l = q.length < 2 ? [] : UNIS.filter(u => !picked.includes(u.raw) && (u.nom + ' ' + u.disp).toLowerCase().includes(q)).slice(0, 6);
  box.innerHTML = l.map(u => `<button type="button" data-add="${esc(u.raw)}"><img class="flag" src="${ROOT}../assets/flags/${u.iso2}.svg" alt="">${esc(u.nom)}<small>${esc(u.disp)}</small></button>`).join('');
});
$('t-cmp').addEventListener('mouseover', e => { const c = e.target.closest('.vs-card'); $('t-cmp').querySelectorAll('.rd-poly').forEach(p => p.classList.toggle('hl', !!c && p.dataset.j === c.dataset.j)); });

/* ---- quiz ---- */
/* Questions fondées sur la recherche sur le choix de destination des étudiants internationaux :
   Mazzarol & Soutar (2002) facteurs « push-pull » ; Commission européenne, Erasmus+ Higher Education Impact Study (2019) ;
   Ward & Kennedy (1999) adaptation socioculturelle ; Oberg (1960) choc culturel ; Hofstede, distance culturelle ;
   Ward, Bochner & Furnham (2001) The Psychology of Culture Shock ; Eurostudent (le logement, premier poste de dépense). */
const ANY = '*'; // « Peu importe » : la question ne compte pas dans le calcul
const IMP = ['Doesn’t matter, not important to me', ANY];
// Chaque question mesure une seule chose ; les réponses ne se chevauchent pas ; « Peu importe » est toujours proposé.
// lvl 'pays' = la réponse dépend du pays ; lvl 'uni' = elle dépend de l'université (notes, labels, avis…).
const QS = [
  {t: 'Which part of the world appeals to you most?', k: 'zone', w: 3, lvl: 'pays', why: "A simple preference, but it weighs heavily on overall satisfaction (Mazzarol & Soutar, 2002).",
   o: [['Europe', 'Europe'], ['Latin America', 'Amérique Latine'], ['North America', 'Amérique du Nord'], ['Asia', 'Asie'], ['Oceania', 'Océanie'], ['Africa and the Middle East', 'Afrique & Moyen-Orient'], ['Doesn’t matter, surprise me', ANY]]},
  {t: 'How many hours of flying will you accept at most from France?', k: 'vol', w: 1, lvl: 'pays', why: "Being close to your home country is an attraction factor in its own right (Mazzarol & Soutar, 2002): it also affects the price and frequency of trips home.",
   o: [['Under 4 h, so I can pop home for a weekend', 4], ['4 to 8 h', 8], ['8 to 13 h', 13], IMP]},
  {t: 'Which language do you want to live in day to day?', k: 'langue', w: 1.5, lvl: 'uni', why: "The language spoken day to day is one of the best predictors of good adjustment (Ward & Kennedy, 1999).",
   o: [['In English', 'en'], ['In Spanish', 'es'], ['In French', 'fr'], ['In a language I don’t speak yet', 'new'], IMP]},
  {t: 'What is your English level today?', k: 'eng', w: .8, lvl: 'uni', why: "Even outside English-speaking countries, a good share of classes and life among international students happens in English: the site checks whether you can get by locally.",
   o: [['Comfortable: I can follow classes in English', 'aise'], ['Average: I get by', 'moyen'], ['Beginner: I’d rather not depend on English', 'faible'], IMP]},
  {t: 'How much of a change of scene are you looking for?', k: 'dep', w: 1.1, lvl: 'pays', why: "The greater the cultural distance (Hofstede), the stronger the culture shock described by Oberg (1960): enriching, but best chosen with your eyes open.",
   o: [['Close to France', 1], ['Different, without being disorienting', 2], ['The big leap, I want to discover everything', 3], IMP]},
  {t: 'Weather-wise, do you prefer…', k: 'climat', w: .7, lvl: 'pays', why: "Climate is part of the “environment” that attracts students (Mazzarol & Soutar, 2002).",
   o: [['Sunshine most of the time', 'soleil'], ['Living through proper seasons', 'saisons'], IMP]},
  {t: 'Day-to-day safety is…', k: 'sec', w: 1.2, lvl: 'pays', why: "Perceived safety is among the criteria most often cited by students and their families (Mazzarol & Soutar, 2002). The site combines the official France Diplomatie colour (green or yellow) with what students say about everyday life.",
   o: [['Essential: I want to feel at ease everywhere', 3], ['Important, but I know how to stay careful', 2], IMP]},
  {t: 'What monthly rent can you afford?', k: 'rent', w: 1.8, lvl: 'pays', why: "Housing is students’ biggest expense (Eurostudent surveys).",
   o: [['Under €400', 399], ['€400 to €599', 599], ['€600 to €799', 799], ['€800 to €999', 999], ['€1,000 or more', 'max'], ['Doesn’t matter', ANY]]},
  {t: 'And for the rest of the month (groceries, transport, going out)?', k: 'other', w: 1.1, lvl: 'uni', why: "Excluding rent, the cost of living can vary threefold between countries. When students have shared their real spending, that figure is the one that counts.",
   o: [['Under €300', 299], ['€300 to €499', 499], ['€500 to €699', 699], ['€700 or more', 'max'], ['Doesn’t matter', ANY]]},
  {t: 'How far are you prepared to go on visas?', k: 'visa', w: 1.1, lvl: 'pays', why: "Based on each country’s “Before you go” page: in Europe, nothing to do; elsewhere, it ranges from a simple formality on arrival to a heavy application (consulate interview, fees of several hundred euros, medical exams).",
   o: [['No paperwork: I want to go without a visa', 0], ['Simple paperwork is fine by me', 1], ['A proper student visa is fine, but not a very heavy application', 2], IMP]},
  {t: 'And what about vaccines?', k: 'vac', w: .5, lvl: 'pays', why: "Based on the health recommendations of France Diplomatie and the Institut Pasteur, repeated in each country page: basic vaccines everywhere, travel vaccines (hepatitis A, typhoid, rabies…) in many countries, compulsory yellow fever vaccination in a few.",
   o: [['I’d rather only need my usual vaccines', 0], ['A few travel vaccines, no problem', 1], IMP]},
  {t: 'The school’s international reputation (accreditations, rankings)?', k: 'prestige', w: 1.4, lvl: 'uni', why: "AACSB, EQUIS and AMBA accreditations and the FT and QS rankings are benchmarks recognised by recruiters. Here, each university has its own labels.",
   o: [['Essential for my CV', 'ess'], ['A bonus, nothing more', 'plus'], IMP]},
  {t: 'Once you’re there, what matters most to you?', k: 'place', w: 1.4, lvl: 'uni', multi: true, why: "Each university is rated on these points by students who have already been: this is what sets two universities in the same country apart.",
   o: [['The quality of the classes', 'cours'], ['Campus life', 'campus'], ['The welcome for international students', 'accueil'], ['Finding housing easily', 'logement'], ['City life and going out', 'ville']]},
  {t: 'How heavy a workload do you want?', k: 'charge', w: .6, lvl: 'uni', why: "From what students who have been say, the workload varies a lot from one university to another.",
   o: [['Light, to enjoy the country', 1], ['Balanced', 2], ['Demanding, I want to progress', 3], IMP]},
  {t: 'Do you want to read testimonials from students who have already been?', k: 'temo', w: .7, lvl: 'uni', why: "Recommendations from former students are one of the most influential sources of information when choosing a destination (Mazzarol & Soutar, 2002).",
   o: [['Yes, I want some before choosing', 'oui'], IMP]}
];
const WHY = {zone: 'in your region', vol: 'the right distance', langue: 'the language you want', eng: 'suits your English', dep: 'the right change of scene', climat: 'the climate you like', sec: 'the safety you want', rent: 'rent within your budget', other: 'affordable day to day', visa: 'visa steps within your reach', vac: 'vaccines that suit you', prestige: 'well-recognised school', place: 'highly rated on what matters to you', charge: 'the right workload', temo: 'testimonials already available'};
const QV = 3; // version du quiz : les anciennes réponses ne sont pas réutilisées
let step = 0, ans = {};
// Réponses du quiz gardées (par compte) : elles comptent ensuite dans le comparateur.
const QKEY = (() => { try { const ss = JSON.parse(localStorage.getItem('ee-session') || 'null'); return 'ee-quiz:' + (ss && ss.email || 'invite'); } catch (_) { return 'ee-quiz:invite'; } })();
let useQuiz = true, openPays = null;
try { const sv = JSON.parse(localStorage.getItem(QKEY) || 'null'); if (sv && sv.ans && sv.v === QV) { ans = sv.ans; step = sv.done ? QS.length : Math.min(Object.keys(ans).length, QS.length - 1); useQuiz = sv.use !== false; } } catch (_) {}
const saveQuiz = () => { try { localStorage.setItem(QKEY, JSON.stringify({v: QV, ans, done: step >= QS.length, use: useQuiz, at: Date.now()})); } catch (_) {} };
const quizDone = () => step >= QS.length && QS.every(q => q.k in ans);
const clamp01 = x => Math.max(0, Math.min(1, x));
const CHG = c => /l[ée]g|faible|tranquil/i.test(c) ? 1 : /lourd|intens|[ée]lev|exige|beaucoup/i.test(c) ? 3 : /norm|[ée]quil|moy|correct/i.test(c) ? 2 : 0;
// note d'une université sur 5 → 0..1 (2/5 = 0, 5/5 = 1) ; sans note : 0,45 (on ne sait pas encore)
const N01 = (u, k) => u.notes && u.notes[k] ? clamp01((u.notes[k] - 2) / 3) : .45;
// score d'une réponse pour une université : 0..1, ou null si la question ne compte pas
function sub(u, k, v){
  if (v === ANY || v === 'max' || v == null || (Array.isArray(v) && !v.length)) return null; // pas de contrainte
  const p = PAYS[u.pays];
  if (k === 'zone') return u.zone === v ? 1 : 0;
  if (k === 'vol') { const h = p.km / 800 + .5; return h <= v ? 1 : clamp01(1 - (h - v) / 5); }
  if (k === 'langue') return v === 'en' ? clamp01((u.anglais - 1) / 3) : v === 'es' ? (u.langue === 'es' ? 1 : .1) : v === 'fr' ? (u.langue === 'fr' ? 1 : .1) : (u.langue === 'autre' ? 1 : .15);
  if (k === 'eng') { if (v === 'aise') return null; const easy = u.langue === 'fr' || u.langue === 'es'; return v === 'moyen' ? (easy || u.anglais >= 3 ? 1 : .65) : (u.langue === 'fr' ? 1 : u.langue === 'es' ? .75 : u.anglais >= 4 ? .55 : .25); }
  if (k === 'dep') return 1 - Math.abs(u.dep - v) / 2;
  if (k === 'climat') return u.climat === v ? 1 : 0;
  if (k === 'sec') { // couleur officielle France Diplomatie (vert / jaune) × sécurité au quotidien racontée par les étudiants (1 à 3)
    const ok = p.vig !== 'jaune';
    return v === 3 ? (ok ? (p.sec === 3 ? 1 : p.sec === 2 ? .7 : .35) : (p.sec === 3 ? .5 : p.sec === 2 ? .3 : .1))
                   : (ok ? (p.sec >= 2 ? 1 : .7) : (p.sec >= 2 ? .8 : .45)); }
  if (k === 'rent') return p.rent <= v ? 1 : clamp01(1 - (p.rent - v) / 250);
  if (k === 'other') { const o = u.budgetReel ? Math.max(0, u.budget - p.rent) : p.other; return o <= v ? 1 : clamp01(1 - (o - v) / 250); }
  if (k === 'visa') { const d = p.visa - v; return d <= 0 ? 1 : d === 1 ? (v === 0 ? .4 : .5) : d === 2 ? .12 : 0; }
  if (k === 'vac') return p.vac <= v ? 1 : p.vac - v === 1 ? .5 : 0;
  if (k === 'prestige') return v === 'ess' ? (u.car - 1) / 2 : .5 + (u.car - 1) / 4;
  if (k === 'place') return v.reduce((s, x) => s + N01(u, x), 0) / v.length;
  if (k === 'charge') { const c = CHG(u.charge); return c ? 1 - Math.abs(c - v) / 2 : .6; }
  if (k === 'temo') return clamp01((u.temo + u.n) / 3);
  return null;
}
// compatibilité d'une université (0..100) et ce qui joue en sa faveur
function fitOf(u) {
  let s = 0, t = 0; const why = [];
  QS.forEach(q => { const v = sub(u, q.k, ans[q.k]); if (v == null || isNaN(v)) return; s += v * q.w; t += q.w; if (v >= .8) (q.lvl === 'uni' ? why.unshift : why.push).call(why, WHY[q.k]); });
  return {pct: t ? Math.round(s / t * 100) : 50, why};
}
const FIT = new Map();
function quizFit(u) { if (!quizDone()) return null; if (!FIT.has(u.raw)) FIT.set(u.raw, fitOf(u).pct); return FIT.get(u.raw); }
// les réponses du quiz allument d'office les priorités correspondantes du face-à-face
function quizPrio() {
  const s2 = new Set(), pl = ans.place || [];
  if (+ans.rent <= 599 || +ans.other <= 299) s2.add('budget');
  if (pl.includes('cours') || ans.prestige === 'ess') s2.add('cours');
  if (pl.includes('ville')) s2.add('ville');
  if (pl.includes('logement')) s2.add('logement');
  if (ans.langue === 'en' || ans.eng === 'faible') s2.add('anglais');
  if (ans.sec === 3) s2.add('sec');
  if (ans.vol === 4) s2.add('km');
  if (ans.temo === 'oui') s2.add('temo');
  return s2;
}
// pays : on garde la meilleure université (c'est ta meilleure option là-bas) et on classe toutes ses universités
function paysRes() {
  const by = {};
  UNIS.forEach(u => { const f = fitOf(u); (by[u.pays] = by[u.pays] || {pays: u.pays, iso2: u.iso2, cslug: u.cslug, disp: u.disp, p: PAYS[u.pays], unis: []}).unis.push({u, ...f}); });
  return Object.values(by).map(c => { c.unis.sort((a, b) => b.pct - a.pct || (b.u.temo + b.u.n) - (a.u.temo + a.u.n) || a.u.nom.localeCompare(b.u.nom));
    c.pct = c.unis[0].pct; c.avg = c.unis.reduce((a, x) => a + x.pct, 0) / c.unis.length; c.why = c.unis[0].why; return c; })
    .sort((a, b) => b.pct - a.pct || b.avg - a.avg);
}
const ring = pct => `<span class="qz-ring" style="--p:${pct}"><b>${pct}<small>%</small></b></span>`;
function renderQuiz(){
  const box = $('t-quiz');
  const dots = `<div class="qsteps" aria-hidden="true">${QS.map((_, i) => `<i class="${i < step || step === QS.length ? 'done' : ''}"></i>`).join('')}</div>`;
  if (step < QS.length) {
    const q = QS[step], cur = ans[q.k];
    const opts = q.multi
      ? q.o.map(o => `<button class="qopt qz-m ${(cur || []).includes(o[1]) ? 'sel' : ''}" data-m="${o[1]}" aria-pressed="${(cur || []).includes(o[1])}">${o[0]}</button>`).join('') + `<button class="qopt qz-any ${Array.isArray(cur) && !cur.length ? 'sel' : ''}" data-any>Doesn’t matter, not important to me</button>`
      : q.o.map((o, i) => `<button class="qopt ${o[1] === ANY ? 'qz-any ' : ''}${cur === o[1] ? 'sel' : ''}" data-i="${i}">${o[0]}</button>`).join('');
    box.innerHTML = `${dots}<div class="qbody"><p class="muted" style="margin:0;font-weight:700;font-size:14px">Question ${step + 1} of ${QS.length}${q.multi ? ' · several choices possible' : ''}</p><h2>${q.t}</h2><div class="qopts">${opts}</div><details class="qwhy"><summary>Why this question?</summary><p>${q.why}</p></details></div>
      <div class="qnav">${step ? '<button class="btn btn-ghost btn-sm" id="q-back">Back</button>' : '<span></span>'}${q.multi ? `<button class="btn btn-primary btn-sm" id="q-next" ${(cur || []).length ? '' : 'disabled'}>Confirm</button>` : '<span>One click to move on</span>'}</div>`;
    return;
  }
  if (!Object.values(ans).some(v => v !== ANY && !(Array.isArray(v) && !v.length))) {
    box.innerHTML = `${dots}<div class="qbody"><h2>Happy with anything? Then anything is possible.</h2><p class="muted" style="margin:-6px 0 18px">You answered “doesn’t matter” to every question: with no criteria at all, every university looks the same to the quiz. Answer at least one or two questions that matter to you, or go straight to the comparison tool.</p>
    <div class="qnav"><button class="btn btn-primary btn-sm" id="q-redo">Retake the quiz</button><a class="btn btn-ghost btn-sm" href="#comparer">Explore the comparison tool</a></div></div>`;
    return;
  }
  FIT.clear();
  const all = paysRes(), top = all.slice(0, 5);
  const uniRow = (x, i) => `<a class="qz-u" href="${x.u.turl ? href(x.u.turl) : href('destinations/' + x.u.cslug + '/')}" style="--i:${i}">${ring(x.pct)}<span class="qz-ut"><b>${esc(x.u.nom)}</b>${x.u.fac ? `<small>${esc(x.u.fac)}</small>` : ''}${window.recoHTML ? recoHTML(x.u.raw, true) : ''}<em>${esc(x.why.slice(0, 3).join(' · ') || 'the best compromise on your criteria')}</em></span><span class="qz-go" aria-hidden="true">→</span></a>`;
  const paysCard = (c, i) => { const open = openPays === c.pays;
    return `<div class="resc qz-p${open ? ' open' : ''}" style="--i:${i}"><img class="flag" src="${ROOT}../assets/flags/${c.iso2}.svg" alt=""><div><b>${esc(c.disp)}</b><p>${c.unis.length} partner universit${c.unis.length > 1 ? 'ies' : 'y'} · ${esc(c.why.slice(0, 3).join(', ') || 'the best compromise on your criteria')}</p></div><div class="pct" title="Match for its best university">${c.pct}%</div>
    <div class="acts"><button class="btn btn-primary btn-sm" data-open="${esc(c.pays)}" aria-expanded="${open}">${open ? 'Hide its universities' : 'See its universities and how well they match'}</button><a class="btn btn-ghost btn-sm" href="${href('destinations/' + c.cslug + '/')}">Discover the country</a></div>
    ${open ? `<div class="qz-unis">${c.unis.map(uniRow).join('')}<button class="btn btn-ghost btn-sm" data-pays="${esc(c.pays)}">Compare them in the comparison tool</button></div>` : ''}</div>`; };
  box.innerHTML = `${dots}<div class="qbody"><h2>The countries made for you</h2><p class="muted" style="margin:-6px 0 18px">A country’s percentage is that of its best university. Open a country to see how well each one matches.</p><div class="res">${top.map(paysCard).join('')}</div>
    <details class="qz-more"><summary>See all countries (${all.length})</summary><div class="res" style="margin-top:14px">${all.slice(5).map((c, i) => paysCard(c, i + 5)).join('')}</div></details></div>
    <p class="q-saved"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>Your answers are saved: each university now has its own percentage in the comparison tool.</p>
    <div class="qnav"><button class="btn btn-ghost btn-sm" id="q-redo">Retake the quiz</button>${picked.length >= 2 ? '<button class="btn btn-primary btn-sm" id="q-tocmp">Back to my head-to-head</button>' : '<span></span>'}</div>
    <p class="qsrc">The percentage combines the country (region, distance, climate, rent and, from the “Before you go” pages, France Diplomatie advisories, visa steps and vaccines) and the university itself (ratings from students who have been, AACSB/EQUIS/AMBA labels, FT and QS rankings, language and real spending, workload, testimonials). “Doesn’t matter” answers don’t count. Rents, budgets and flight times are rough estimates. Questions inspired by Mazzarol & Soutar (2002), the Erasmus+ Higher Education Impact Study (European Commission, 2019), Ward & Kennedy (1999), Oberg (1960), Hofstede and the Eurostudent surveys.</p>`;
}
function show(v){
  ['comparer', 'quiz'].forEach(x => { $('v-' + x).hidden = x !== v; $('s-' + x).setAttribute('aria-selected', x === v); });
  $('t-tray').style.visibility = v === 'comparer' ? 'visible' : 'hidden';
  indicator(document.querySelector('.tswitch'));
  try { if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v); } catch (e) {}
  document.querySelectorAll('.nav a[data-tab]').forEach(a => a.toggleAttribute('aria-current', a.dataset.tab === v));
  document.querySelectorAll('.nav a[data-tab][aria-current]').forEach(a => a.setAttribute('aria-current', 'page'));
}
document.querySelectorAll('.tswitch button').forEach(b => b.addEventListener('click', () => show(b.dataset.v)));
['t-q', 't-pays', 't-sort', 't-temo'].forEach(id => $(id).addEventListener('input', () => { shown = PAGE; renderGrid(); }));
$('t-zone').addEventListener('input', () => { $('t-pays').value = ''; fillPays(); shown = PAGE; renderGrid(); });
$('t-more').addEventListener('click', () => { shown += PAGE; renderGrid(); });
$('t-grid').addEventListener('change', e => { const n = e.target.dataset.n; if (!n) return;
  if (e.target.checked) { if (picked.length >= 3) { e.target.checked = false; $('t-tray-t').textContent = '3 universities maximum'; return; } picked.push(n); } else picked = picked.filter(x => x !== n);
  e.target.closest('.utk').classList.toggle('picked', e.target.checked);
  renderTray(); if ($('t-cmp').innerHTML) renderCompare(); });
$('t-go').addEventListener('click', () => renderCompare(true));
$('t-clear').addEventListener('click', () => { picked = []; renderTray(); renderGrid(); $('t-cmp').innerHTML = ''; });
$('t-quiz').addEventListener('click', e => { const t = e.target.closest('button'); if (!t) return;
  const done = () => { step++; if (step >= QS.length) { useQuiz = true; prioTouched = false; openPays = null; FIT.clear(); } saveQuiz(); renderQuiz(); if (step >= QS.length) { $('t-sort').querySelector('[value=moi]').hidden = false; $('t-sort').value = 'moi'; renderGrid(); if ($('t-cmp').innerHTML) renderCompare(); $('t-quiz').scrollIntoView({behavior: 'smooth', block: 'start'}); } };
  const q = QS[step];
  if (t.dataset.i !== undefined) { ans[q.k] = q.o[+t.dataset.i][1]; t.classList.add('sel'); setTimeout(done, 180); return; }
  if (t.dataset.m !== undefined) { const cur = new Set(ans[q.k] || []); cur.has(t.dataset.m) ? cur.delete(t.dataset.m) : cur.add(t.dataset.m); ans[q.k] = [...cur]; saveQuiz(); renderQuiz(); return; }
  if (t.dataset.any !== undefined) { ans[q.k] = []; t.classList.add('sel'); setTimeout(done, 180); return; }
  if (t.id === 'q-next') { done(); return; }
  if (t.id === 'q-back') { step--; saveQuiz(); renderQuiz(); return; }
  if (t.id === 'q-redo') { step = 0; ans = {}; openPays = null; FIT.clear(); saveQuiz(); renderQuiz(); renderGrid(); if ($('t-cmp').innerHTML) renderCompare(); return; }
  if (t.id === 'q-tocmp') { show('comparer'); renderCompare(true); return; }
  if (t.dataset.open) { openPays = openPays === t.dataset.open ? null : t.dataset.open; renderQuiz(); const c = [...$('t-quiz').querySelectorAll('[data-open]')].find(b => b.dataset.open === t.dataset.open); if (c) c.closest('.resc').scrollIntoView({behavior: 'smooth', block: 'nearest'}); return; }
  if (t.dataset.pays) { $('t-q').value = ''; $('t-zone').value = PAYS[t.dataset.pays].zone; fillPays(); $('t-pays').value = t.dataset.pays; $('t-sort').value = 'moi'; shown = PAGE; renderGrid(); show('comparer'); $('v-comparer').scrollIntoView({behavior: 'smooth'}); } });
addEventListener('hashchange', () => show(location.hash === '#quiz' ? 'quiz' : 'comparer'));
function start(stats){
  build(stats || {});
  [...new Set(Object.values(PAYS).map(p => p.zone))].sort().forEach(z => { const o = document.createElement('option'); o.value = z; o.textContent = ZONE_EN[z] || z; $('t-zone').appendChild(o); });
  const om = $('t-sort').querySelector('[value=moi]'); if (quizDone()) { om.hidden = false; $('t-sort').value = 'moi'; }
  fillPays(); initF(); renderGrid(); renderTray(); renderQuiz(); show(location.hash === '#quiz' ? 'quiz' : 'comparer');
}
if (SHEET_CSV) fetch(SHEET_CSV).then(r => r.text()).then(t => start(aggregate(parseCSV(t)))).catch(() => start({}));
else start({});
}
