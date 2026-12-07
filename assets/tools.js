{
/* SHEET_CSV : lien CSV de l'onglet « Publié » de la feuille de réponses
   (Fichier > Partager > Publier sur le Web > onglet « Publié » > CSV). Vide = pas encore de notes. */
const SHEET_CSV = '';
const FORM = 'https://forms.gle/K2zvA4F4s5LxzYaL9';
const {PAYS, LISTE, EST} = JSON.parse(document.getElementById('tools-data').textContent);
const {esc, href, ROOT, indicator} = window.EE;
const $ = id => document.getElementById(id);
const LAB = {cours: 'Cours et profs', campus: 'Campus', accueil: 'Accueil', logement: 'Logement', ville: 'Vie en ville'};
const PAGE = 24;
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
const stars = v => `<span class="stars" role="img" aria-label="${v.toFixed(1)} sur 5">★★★★★<span style="width:${v / 5 * 100}%">★★★★★</span></span>`;
const angTxt = a => ['', 'Langue locale indispensable', 'Bases de la langue locale utiles', 'Anglais dans la plupart des cas', 'Anglais partout'][a] || '–';
const g = u => u.notes && u.notes.globale ? u.notes.globale : 0;
function recoBadges(u){
  if (!u.acc.length && !u.ft.length && !u.qs) return '';
  const b = [];
  if (u.triple) b.push(`<span class="rco rco-3" title="Accréditée AACSB, EQUIS et AMBA">Triple couronne</span>`);
  else if (u.acc.length) b.push(`<span class="rco" title="Accréditation internationale de l'école de commerce">${u.acc.join(' · ')}</span>`);
  if (u.ft.length) b.push(`<span class="rco rco-ft" title="${u.ft.map(([k, r]) => `FT ${k === 'MiM' ? 'Masters in Management' : 'Global MBA'} 2026 : ${r}e mondial`).join(' ; ')}">FT ${u.ft.map(([k, r]) => `${k} #${r}`).join(' · ')}</span>`);
  if (u.qs) b.push(`<span class="rco rco-qs" title="QS 2026, Business &amp; Management Studies : ${u.qs}e mondial">QS gestion #${u.qs}</span>`);
  return `<div class="rco-row">${b.join('')}</div>`;
}
function card(u){
  const notes = g(u)
    ? `<div>${stars(u.notes.globale)} <b>${u.notes.globale.toFixed(1)}</b> <span class="muted">· ${u.est ? `estimée d'après ${u.nEst} témoignage${u.nEst > 1 ? 's' : ''}` : `${u.n} note${u.n > 1 ? 's' : ''}`}</span></div>
       <div style="display:grid;gap:6px">${Object.keys(LAB).map(k => `<div class="meter"><span>${LAB[k]}</span><span class="bar"><i style="--w:${u.notes[k] / 5 * 100}%"></i></span><b>${u.notes[k].toFixed(1)}</b></div>`).join('')}</div>`
    : `<p class="muted" style="margin:0;font-size:14px">Pas encore de note pour cette université.</p>`;
  return `<article class="utk ${picked.includes(u.raw) ? 'picked' : ''}">
    ${useQuiz && quizDone() ? `<span class="qmatch" title="D'après tes réponses au quiz">${quizFit(u)}%<small>pour toi</small></span>` : ''}
    <div class="top"><img class="flag" src="${ROOT}assets/flags/${u.iso2}.svg" alt="">${esc(u.disp)} · ${esc(u.zone)}</div>
    <div><h3>${esc(u.nom)}</h3>${u.fac ? `<div class="muted" style="font-size:13px;margin-top:2px">${esc(u.fac)}</div>` : ''}</div>
    ${recoBadges(u)}
    ${notes}
    <div class="chips">${u.temo ? `<span class="pill t">${u.temo} témoignage${u.temo > 1 ? 's' : ''}</span>` : ''}<span class="pill">~${u.budget} €/mois${u.budgetReel ? '' : ' (estim.)'}</span><span class="pill">${esc(angTxt(u.anglais))}</span></div>
    ${u.turl ? `<a class="link" href="${href(u.turl)}">Lire le témoignage <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>` : `<a class="link" href="${FORM}" target="_blank" rel="noopener">Tu y es allé ? Donne ta note <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2"><path d="M5 12h14M13 6l6 6-6 6"/></svg></a>`}
    <div class="utk-foot"><label class="ck"><input type="checkbox" data-n="${esc(u.raw)}" ${picked.includes(u.raw) ? 'checked' : ''}> Comparer</label>${favBtn(u)}</div>
  </article>`;
}
// cœur favori : même format que les cœurs des pages pays et témoignages (géré par app.js)
const HEART = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5s-7.5-4.6-9.3-9.3C1.4 7.8 3.6 4.5 7 4.5c2 0 3.6 1.1 5 2.9 1.4-1.8 3-2.9 5-2.9 3.4 0 5.6 3.3 4.3 6.7-1.8 4.7-9.3 9.3-9.3 9.3z"/></svg>';
function favBtn(u) {
  const on = !!(window.EE && EE.favs && EE.favs.read().some(f => f.id === u.raw));
  const d = JSON.stringify({id: u.raw, n: u.nom, c: u.cname, h: u.turl || ('destinations/' + u.cslug + '/'), l: u.logo, i: u.ini});
  return `<button type="button" class="fav utk-fav${on ? ' on' : ''}" aria-pressed="${on}" aria-label="${on ? 'Retirer ' : 'Ajouter '}${esc(u.nom)}${on ? ' de mes favoris' : ' à mes favoris'}" title="${on ? 'Retirer des favoris' : 'Ajouter aux favoris'}" data-fav="${esc(d)}">${HEART}</button>`;
}
function filtered(){
  const q = $('t-q').value.trim().toLowerCase(), z = $('t-zone').value, p = $('t-pays').value, s = $('t-sort').value, only = $('t-temo').checked;
  return UNIS.filter(u => (!z || u.zone === z) && (!p || u.pays === p) && (!only || u.temo || g(u)) && (!q || (u.nom + ' ' + u.raw + ' ' + u.disp).toLowerCase().includes(q)) && passF(u))
    .sort({moi: (a, b) => (quizFit(b) || 0) - (quizFit(a) || 0) || b.temo - a.temo, temo: (a, b) => (b.temo + b.n) - (a.temo + a.n) || g(b) - g(a), globale: (a, b) => g(b) - g(a) || b.temo - a.temo, budget: (a, b) => a.budget - b.budget, az: (a, b) => a.nom.localeCompare(b.nom)}[s]);
}
function renderGrid(){
  const l = filtered();
  $('t-count').textContent = l.length + ' université' + (l.length > 1 ? 's' : '') + (l.length > shown ? ` · ${shown} affichées` : '');
  $('t-grid').innerHTML = l.length ? l.slice(0, shown).map(card).join('') : `<p class="empty">Aucune université ne correspond à tous ces critères.${activeF().length ? ' Retire un filtre ou deux pour élargir la recherche.' : ' Essaie un autre mot ou un autre pays.'}</p>`;
  $('t-more').hidden = l.length <= shown;
}
// ---------- filtres avancés (préfixe flt-) ----------
const EU = new Set(['Allemagne', 'Autriche', 'Belgique', 'Chypre', 'Croatie', 'Danemark', 'Espagne', 'Estonie', 'Finlande', 'Grèce', 'Hongrie', 'Irlande', 'Italie', 'Lettonie', 'Lituanie', 'Pays-Bas', 'Pologne', 'Portugal', 'Roumanie', 'Slovénie', 'Suède', 'Tchéquie']);
const NOVISA = new Set([...EU, 'Norvège', 'Suisse']);            // UE + EEE + Suisse : pas de visa étudiant pour un Français
const ERASMUS = new Set([...EU, 'Norvège', 'Turquie']);         // pays du programme Erasmus+
const NOTE_K = [['globale', 'Note globale'], ['cours', 'Cours et profs'], ['campus', 'Campus'], ['accueil', 'Accueil'], ['logement', 'Logement'], ['ville', 'Vie en ville']];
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
const OUT = {budget: v => v >= 2000 ? 'peu importe' : `${v} € max`, rent: v => v >= 1100 ? 'peu importe' : `${v} € max`, km: v => v >= 19000 ? 'peu importe' : `${Math.round(v).toLocaleString('fr-FR')} km max (~${Math.max(1, Math.round(v / 800 + 1))} h de vol)`, temo: v => v ? `${v} témoignage${v > 1 ? 's' : ''}` : 'peu importe'};
function activeF(){   // [libellé, fonction pour retirer]
  const a = [], L = (t, f) => a.push([t, f]);
  NOTE_K.forEach(([k, l]) => F.n[k] && L(`${l} : ${F.n[k].toLocaleString('fr-FR')} ★ et +`, () => F.n[k] = 0));
  if (F.noted) L('Notées', () => F.noted = false);
  if (F.budget < 2000) L(`Budget ≤ ${F.budget} €`, () => F.budget = 2000);
  if (F.rent < 1100) L(`Loyer ≤ ${F.rent} €`, () => F.rent = 1100);
  const LG = {en: 'Anglais', es: 'Espagnol', fr: 'Français', autre: 'Autre langue'}; F.langue.forEach(v => L(LG[v], () => F.langue = F.langue.filter(x => x !== v)));
  if (F.anglais) L(F.anglais === 4 ? 'Anglais partout' : 'Anglais la plupart du temps', () => F.anglais = 0);
  const CL = {soleil: 'Soleil', saisons: 'Saisons'}; F.climat.forEach(v => L(CL[v], () => F.climat = F.climat.filter(x => x !== v)));
  const DP = {1: 'Proche de la France', 2: 'Dépaysant', 3: 'Grand saut'}; F.dep.forEach(v => L(DP[v], () => F.dep = F.dep.filter(x => x !== v)));
  if (F.sec) L(F.sec === 3 ? 'Très tranquille' : 'Tranquille', () => F.sec = 0);
  if (F.km < 19000) L(`≤ ${Math.round(F.km).toLocaleString('fr-FR')} km`, () => F.km = 19000);
  if (F.acc) L('Accréditée', () => F.acc = false);
  if (F.triple) L('Triple couronne', () => F.triple = false);
  if (F.ft) L('Classée FT', () => F.ft = false);
  if (F.qs) L('Top 100 QS', () => F.qs = false);
  if (F.novisa) L('Sans visa', () => F.novisa = false);
  if (F.erasmus) L('Erasmus+', () => F.erasmus = false);
  if (F.temo) L(`≥ ${F.temo} témoignage${F.temo > 1 ? 's' : ''}`, () => F.temo = 0);
  if (F.fav) L('Mes favoris', () => F.fav = false);
  return a;
}
function syncF(){   // remet le panneau dans l'état de F
  const box = $('flt'); if (!box) return;
  const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2l-5.7 3.1 1.2-6.4-4.7-4.4 6.4-.8z"/></svg>';
  $('flt-notes').innerHTML = NOTE_K.map(([k, l]) => `<div class="flt-st"><span class="flt-st-l" id="flt-sl-${k}">${l}</span><div class="flt-stars" role="group" aria-labelledby="flt-sl-${k}">${[1, 2, 3, 4, 5].map(v => `<button type="button" data-star="${k}" data-sv="${v}" class="${F.n[k] >= v ? 'on' : ''}" aria-pressed="${F.n[k] >= v}" aria-label="${v} étoile${v > 1 ? 's' : ''} minimum">${STAR}</button>`).join('')}</div><b>${F.n[k] ? F.n[k] + ' ★ et +' : 'toutes'}</b></div>`).join('');
  box.querySelectorAll('input[type=range][data-f]').forEach(r => { r.value = F[r.dataset.f]; const o = box.querySelector(`[data-out="${r.dataset.f}"]`); if (o) o.textContent = OUT[r.dataset.f](+r.value); });
  box.querySelectorAll('input[type=checkbox][data-f]').forEach(c => c.checked = !!F[c.dataset.f]);
  box.querySelectorAll('[data-multi]').forEach(gp => gp.querySelectorAll('button').forEach(b => { const on = F[gp.dataset.multi].includes(b.dataset.v); b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
  box.querySelectorAll('[data-one]').forEach(gp => gp.querySelectorAll('button').forEach(b => { const on = String(F[gp.dataset.one]) === b.dataset.v; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); }));
  const act = activeF(), n = $('flt-n');
  n.hidden = !act.length; n.textContent = act.length;
  $('flt-active').innerHTML = act.length ? act.map(([t], i) => `<button type="button" data-rmf="${i}">${esc(t)} <span aria-hidden="true">×</span><span class="sr">Retirer ce filtre</span></button>`).join('') + '<button type="button" class="flt-clear" data-rmf="all">Tout effacer</button>' : '';
}
function changedF(){ saveF(); syncF(); shown = PAGE; renderGrid(); $('flt-close').textContent = `Voir ${filtered().length} université${filtered().length > 1 ? 's' : ''}`; }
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
  $('t-pays').innerHTML = '<option value="">Tous les pays</option>' + ps.map(p => `<option value="${esc(p)}" ${p === cur ? 'selected' : ''}>${esc(PAYS[p].disp)}</option>`).join('');
}
function renderTray(){
  $('t-tray').classList.toggle('on', picked.length > 0);
  $('t-tray-t').textContent = picked.length + ' / 3' + (picked.length < 2 ? ' · choisis-en au moins 2' : ' sélectionnées');
  $('t-go').disabled = picked.length < 2;
}
/* ---- le face-à-face : jusqu'à 3 universités, ce qui compte pour toi, radar, critère par critère ---- */
const VS_COL = ['#2f72bd', '#f0795b', '#12a37b'];
const PRIO = [['budget', 'Budget'], ['cours', 'Les cours'], ['ville', 'La vie en ville'], ['logement', 'Le logement'], ['anglais', "L'anglais"], ['sec', 'La sécurité'], ['km', 'Rester proche'], ['temo', "L'avis d'anciens"]];
let prio = new Set(), prioTouched = false;
const CRIT = [
  // [clé, libellé, valeur, score 0..1 (relatif au groupe), affichage, sens]
  ['globale', 'Note globale', u => nt(u, 'globale'), (v, vs) => v / 5, v => v.toFixed(1) + ' / 5', 'max'],
  ['cours', 'Cours et profs', u => nt(u, 'cours'), v => v / 5, v => v.toFixed(1), 'max'],
  ['campus', 'Campus', u => nt(u, 'campus'), v => v / 5, v => v.toFixed(1), 'max'],
  ['accueil', 'Accueil', u => nt(u, 'accueil'), v => v / 5, v => v.toFixed(1), 'max'],
  ['logement', 'Logement', u => nt(u, 'logement'), v => v / 5, v => v.toFixed(1), 'max'],
  ['ville', 'Vie en ville', u => nt(u, 'ville'), v => v / 5, v => v.toFixed(1), 'max'],
  ['budget', 'Budget par mois', u => u.budget, (v, vs) => Math.min(...vs) / v, v => '~' + v + ' €', 'min'],
  ['anglais', "Facilité en anglais", u => u.anglais, v => v / 4, v => ['', 'Langue locale', 'Bases utiles', 'Souvent', 'Partout'][v] || v, 'max'],
  ['sec', 'Sécurité', u => PAYS[u.pays].sec, v => v / 3, v => ['', 'Prudence', 'Correcte', 'Très bonne'][v], 'max'],
  ['km', 'Distance de Paris', u => PAYS[u.pays].km, (v, vs) => Math.min(...vs) / v, v => '~' + Math.max(1, Math.round(v / 800 + .5)) + ' h de vol', 'min'],
  ['temo', 'Témoignages', u => u.temo, (v, vs) => Math.max(...vs) ? v / Math.max(...vs) : 0, v => v, 'max']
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
  const lab = {cours: 'Cours', campus: 'Campus', accueil: 'Accueil', logement: 'Logement', ville: 'Ville', budget: 'Budget', anglais: 'Anglais', sec: 'Sécurité'};
  let g = [.25, .5, .75, 1].map(f => `<polygon class="rd-grid" points="${RADAR.map((_, i) => pt(i, f).join(',')).join(' ')}"/>`).join('');
  g += RADAR.map((k, i) => { const [x, y] = pt(i, 1), [lx, ly] = pt(i, 1.2); return `<line class="rd-ax" x1="${C}" y1="${C}" x2="${x}" y2="${y}"/><text class="rd-lab" x="${lx}" y="${ly}" text-anchor="${Math.abs(lx - C) < 8 ? 'middle' : lx > C ? 'start' : 'end'}" dominant-baseline="middle">${lab[k]}</text>`; }).join('');
  g += us.map((u, j) => { const pts = RADAR.map((k, i) => { const r = rows.find(x => x.k === k); return pt(i, r.scores[j] == null ? 0 : .08 + r.scores[j] * .92).join(','); }).join(' ');
    return `<polygon class="rd-poly" data-j="${j}" points="${pts}" style="--c:${VS_COL[j]}"/>`; }).join('');
  return `<svg class="rd" viewBox="-20 -10 320 300" role="img" aria-label="Radar des critères">${g}</svg>`;
}
function vsCard(u, j, m, wins, lead, qf, cr) {
  return `<div class="vs-card${lead ? ' lead' : ''}" style="--c:${VS_COL[j]};--i:${j}" data-j="${j}">
    <button class="vs-x" data-rm="${esc(u.raw)}" aria-label="Retirer ${esc(u.nom)}">×</button>
    ${lead ? '<span class="vs-crown" aria-hidden="true"><svg viewBox="0 0 24 24"><path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"/></svg></span>' : ''}
    <div class="vs-ring" style="--p:${m}"><svg viewBox="0 0 36 36"><circle cx="18" cy="18" r="15.9"/><circle class="v" cx="18" cy="18" r="15.9" pathLength="100"/></svg><b data-count="${m}">0</b><small>%</small></div>
    <img class="flag" src="${ROOT}assets/flags/${u.iso2}.svg" alt="">
    <h3>${esc(u.nom)}</h3><p class="muted">${esc(u.disp)}</p>
    <p class="vs-wins">${wins} critère${wins > 1 ? 's' : ''} gagné${wins > 1 ? 's' : ''}</p>
    ${qf != null ? `<p class="vs-split"><span>Ton profil ${qf}%</span><span>Critères ${cr}%</span></p>` : ''}
    ${u.turl ? `<a class="link" href="${href(u.turl)}">Lire le témoignage</a>` : ''}
  </div>`;
}
function renderCompare(scroll){
  const us = picked.map(n => UNIS.find(u => u.raw === n)).filter(Boolean);
  if (us.length < 2) { $('t-cmp').innerHTML = ''; return; }
  if (!prioTouched && useQuiz && quizDone()) prio = quizPrio();
  const {rows, match, wins, quiz, crit} = analyse(us), top = Math.max(...match), lead = match.filter(m => m === top).length === 1 ? match.indexOf(top) : -1;
  const vsSep = '<span class="vs-vs" aria-hidden="true">VS</span>';
  const head = us.map((u, j) => vsCard(u, j, match[j], wins[j], j === lead, quiz[j], crit[j])).join(vsSep) + (us.length < 3 ? vsSep + `<div class="vs-add"><span>+</span><label class="sr" for="vs-q">Ajouter une université</label><input id="vs-q" placeholder="Ajouter une université…" autocomplete="off"><div class="vs-sug"></div></div>` : '');
  const bars = rows.filter(r => r.vs.some(v => v != null)).map(r => `<div class="vs-row${prio.has(r.k) ? ' hot' : ''}"><div class="vs-l">${r.l}</div><div class="vs-bars">${r.vs.map((v, j) => `<div class="vs-b${v != null && v === r.best ? ' win' : ''}" style="--c:${VS_COL[j]};--w:${r.scores[j] == null ? 0 : Math.max(4, r.scores[j] * 100)}%"><span class="vs-trk"><i></i></span><span class="vs-v">${v == null ? '–' : esc(String(r.fmt(v)))}${v != null && v === r.best ? ' <em aria-label="meilleur">★</em>' : ''}</span></div>`).join('')}</div></div>`).join('');
  const info = [['Langue', u => ({fr: 'Français', en: 'Anglais', es: 'Espagnol', autre: 'Langue locale'})[u.langue] || '–'], ['Climat', u => ({soleil: 'Plutôt ensoleillé', saisons: 'De vraies saisons'})[u.climat] || '–'], ['Accréditations', u => u.triple ? 'Triple couronne' : u.acc.join(', ') || 'Aucune'], ['Classements', u => [...u.ft.map(([k, r]) => `FT ${k} #${r}`), u.qs ? `QS gestion #${u.qs}` : ''].filter(Boolean).join(' · ') || '–'], ['Charge de travail', u => u.charge], ['Source des notes', u => u.est ? `Estimée (${u.nEst} témoignage${u.nEst > 1 ? 's' : ''})` : u.n ? `${u.n} réponse${u.n > 1 ? 's' : ''}` : 'Pas encore notée']];
  const infoRows = info.filter(([l, f]) => us.some(u => { const v = f(u); return v && v !== '–'; }));
  $('t-cmp').innerHTML = `<section class="vs" aria-label="Comparaison">
    <div class="vs-top"><h2 class="h2">Le face-à-face</h2><p class="muted">Le pourcentage montre à quel point chaque université te correspond, d'après tes priorités${useQuiz && quizDone() ? ' et tes réponses au quiz' : ''}.</p></div>
    <div class="vs-head n${us.length}">${head}</div>
    ${quizDone() ? `<div class="vs-quiz${useQuiz ? ' on' : ''}"><span class="vs-qi" aria-hidden="true">${useQuiz ? '✓' : '?'}</span><p>${useQuiz ? '<b>Tes réponses au quiz comptent pour moitié dans le score.</b> Elles ont aussi choisi tes priorités ci-dessous, tu peux les changer.' : '<b>Tes réponses au quiz ne sont pas prises en compte.</b>'}</p><button type="button" class="btn btn-ghost btn-sm" data-quiz="${useQuiz ? 'off' : 'on'}">${useQuiz ? 'Ne pas les utiliser' : 'Les utiliser'}</button><button type="button" class="me-link" data-quiz="go">Revoir le quiz</button></div>`
      : `<div class="vs-quiz"><span class="vs-qi" aria-hidden="true">?</span><p><b>Fais le quiz (2 minutes)</b> : tes réponses compteront dans ce score pour qu'il colle vraiment à ton profil.</p><button type="button" class="btn btn-primary btn-sm" data-quiz="go">Faire le quiz</button></div>`}
    <div class="vs-prio"><b>Ce qui compte pour toi</b><div class="vs-chips">${PRIO.map(([k, l]) => `<button type="button" class="vs-chip${prio.has(k) ? ' on' : ''}" data-prio="${k}" aria-pressed="${prio.has(k)}">${l}</button>`).join('')}</div></div>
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
  box.innerHTML = l.map(u => `<button type="button" data-add="${esc(u.raw)}"><img class="flag" src="${ROOT}assets/flags/${u.iso2}.svg" alt="">${esc(u.nom)}<small>${esc(u.disp)}</small></button>`).join('');
});
$('t-cmp').addEventListener('mouseover', e => { const c = e.target.closest('.vs-card'); $('t-cmp').querySelectorAll('.rd-poly').forEach(p => p.classList.toggle('hl', !!c && p.dataset.j === c.dataset.j)); });

/* ---- quiz ---- */
/* Questions fondées sur la recherche sur le choix de destination des étudiants internationaux :
   Mazzarol & Soutar (2002) facteurs « push-pull » ; Commission européenne, Erasmus+ Higher Education Impact Study (2019) ;
   Ward & Kennedy (1999) adaptation socioculturelle ; Oberg (1960) choc culturel ; Hofstede, distance culturelle ;
   Ward, Bochner & Furnham (2001) The Psychology of Culture Shock ; Eurostudent (le logement, premier poste de dépense). */
const ANY = '*'; // « Peu importe » : la question ne compte pas dans le calcul
const IMP = ['Peu importe, ça ne compte pas pour moi', ANY];
// Chaque question mesure une seule chose ; les réponses ne se chevauchent pas ; « Peu importe » est toujours proposé.
// lvl 'pays' = la réponse dépend du pays ; lvl 'uni' = elle dépend de l'université (notes, labels, avis…).
const QS = [
  {t: 'Quelle région du monde t’attire le plus ?', k: 'zone', w: 3, lvl: 'pays', why: "Une simple préférence, mais elle pèse lourd dans la satisfaction finale (Mazzarol & Soutar, 2002).",
   o: [['Europe', 'Europe'], ['Amérique latine', 'Amérique Latine'], ['Amérique du Nord', 'Amérique du Nord'], ['Asie', 'Asie'], ['Océanie', 'Océanie'], ['Afrique et Moyen-Orient', 'Afrique & Moyen-Orient'], ['Peu importe, surprends-moi', ANY]]},
  {t: 'Combien d’heures de vol acceptes-tu au maximum depuis la France ?', k: 'vol', w: 1, lvl: 'pays', why: "La proximité avec le pays d’origine est un facteur d’attraction à part entière (Mazzarol & Soutar, 2002) : elle conditionne aussi le prix et la fréquence des retours.",
   o: [['Moins de 4 h, pour pouvoir rentrer un week-end', 4], ['De 4 à 8 h', 8], ['De 8 à 13 h', 13], IMP]},
  {t: 'Dans quelle langue veux-tu vivre au quotidien ?', k: 'langue', w: 1.5, lvl: 'uni', why: "La langue parlée au quotidien est l’un des meilleurs prédicteurs d’une bonne adaptation (Ward & Kennedy, 1999).",
   o: [['En anglais', 'en'], ['En espagnol', 'es'], ['En français', 'fr'], ['Dans une langue que je ne parle pas encore', 'new'], IMP]},
  {t: 'Ton niveau d’anglais aujourd’hui ?', k: 'eng', w: .8, lvl: 'uni', why: "Même hors des pays anglophones, une bonne partie des cours et de la vie entre internationaux se passe en anglais : le site regarde si on peut s’en sortir sur place.",
   o: [['À l’aise : je peux suivre des cours en anglais', 'aise'], ['Moyen : je me débrouille', 'moyen'], ['Débutant : je préfère éviter de dépendre de l’anglais', 'faible'], IMP]},
  {t: 'Quel niveau de dépaysement cherches-tu ?', k: 'dep', w: 1.1, lvl: 'pays', why: "Plus la distance culturelle est grande (Hofstede), plus le choc culturel décrit par Oberg (1960) est fort : enrichissant, mais à choisir en connaissance de cause.",
   o: [['Proche de la France', 1], ['Dépaysant, sans être déroutant', 2], ['Le grand saut, je veux tout découvrir', 3], IMP]},
  {t: 'Côté météo, tu préfères…', k: 'climat', w: .7, lvl: 'pays', why: "Le climat fait partie de l’« environnement » qui attire les étudiants (Mazzarol & Soutar, 2002).",
   o: [['Du soleil la plupart du temps', 'soleil'], ['Vivre de vraies saisons', 'saisons'], IMP]},
  {t: 'La sécurité au quotidien, c’est…', k: 'sec', w: 1.2, lvl: 'pays', why: "La sécurité perçue fait partie des critères de choix les plus cités par les étudiants et leurs familles (Mazzarol & Soutar, 2002). Le site croise la couleur officielle de France Diplomatie (vert ou jaune) et ce que racontent les étudiants sur la vie de tous les jours.",
   o: [['Essentiel : je veux être tranquille partout', 3], ['Important, mais je sais rester prudent', 2], IMP]},
  {t: 'Quel loyer mensuel peux-tu payer ?', k: 'rent', w: 1.8, lvl: 'pays', why: "Le logement est le premier poste de dépense des étudiants (enquêtes Eurostudent).",
   o: [['Moins de 400 €', 399], ['De 400 à 599 €', 599], ['De 600 à 799 €', 799], ['De 800 à 999 €', 999], ['1 000 € ou plus', 'max'], ['Peu importe', ANY]]},
  {t: 'Et pour le reste du mois (courses, transports, sorties) ?', k: 'other', w: 1.1, lvl: 'uni', why: "Hors loyer, le coût de la vie varie du simple au triple selon les pays. Quand des étudiants ont donné leurs dépenses réelles, c’est ce chiffre qui compte.",
   o: [['Moins de 300 €', 299], ['De 300 à 499 €', 499], ['De 500 à 699 €', 699], ['700 € ou plus', 'max'], ['Peu importe', ANY]]},
  {t: 'Jusqu’où es-tu prêt à aller côté visa ?', k: 'visa', w: 1.1, lvl: 'pays', why: "D’après la fiche « Avant de partir » de chaque pays : en Europe, rien à faire ; ailleurs, cela va d’une simple formalité sur place à un dossier lourd (entretien au consulat, frais de plusieurs centaines d’euros, examens médicaux).",
   o: [['Aucune démarche : je veux partir sans visa', 0], ['Des démarches simples, ça me va', 1], ['Un vrai visa étudiant, ok, mais pas un dossier très lourd', 2], IMP]},
  {t: 'Et côté vaccins ?', k: 'vac', w: .5, lvl: 'pays', why: "D’après les recommandations santé de France Diplomatie et de l’Institut Pasteur reprises dans chaque fiche : vaccins de base partout, vaccins du voyageur (hépatite A, typhoïde, rage…) dans beaucoup de pays, fièvre jaune obligatoire dans quelques-uns.",
   o: [['Je préfère n’avoir besoin que de mes vaccins habituels', 0], ['Quelques vaccins du voyageur, pas de problème', 1], IMP]},
  {t: 'La réputation internationale de l’école (accréditations, classements) ?', k: 'prestige', w: 1.4, lvl: 'uni', why: "Les accréditations AACSB, EQUIS, AMBA et les classements FT et QS sont des repères reconnus par les recruteurs. Ici, chaque université a ses propres labels.",
   o: [['Essentielle pour mon CV', 'ess'], ['Un plus, sans plus', 'plus'], IMP]},
  {t: 'Sur place, qu’est-ce qui compte le plus pour toi ?', k: 'place', w: 1.4, lvl: 'uni', multi: true, why: "Chaque université est notée par les étudiants déjà partis sur ces points : c’est ce qui départage deux universités d’un même pays.",
   o: [['La qualité des cours', 'cours'], ['La vie de campus', 'campus'], ['L’accueil des étudiants internationaux', 'accueil'], ['Trouver un logement facilement', 'logement'], ['La vie en ville et les sorties', 'ville']]},
  {t: 'Quelle charge de travail veux-tu ?', k: 'charge', w: .6, lvl: 'uni', why: "D’après ce que racontent les étudiants partis, la charge de travail varie beaucoup d’une université à l’autre.",
   o: [['Légère, pour profiter du pays', 1], ['Équilibrée', 2], ['Exigeante, je veux progresser', 3], IMP]},
  {t: 'Veux-tu lire des témoignages d’étudiants déjà partis ?', k: 'temo', w: .7, lvl: 'uni', why: "Les recommandations d’anciens étudiants sont l’une des sources d’information les plus influentes dans le choix d’une destination (Mazzarol & Soutar, 2002).",
   o: [['Oui, j’en veux avant de choisir', 'oui'], IMP]}
];
const WHY = {zone: 'dans ta région', vol: 'à la bonne distance', langue: 'la langue que tu veux', eng: 'adapté à ton anglais', dep: 'le bon dépaysement', climat: 'le climat que tu aimes', sec: 'la sécurité voulue', rent: 'loyer dans ton budget', other: 'quotidien abordable', visa: 'des démarches de visa à ta portée', vac: 'les vaccins qui te vont', prestige: 'école reconnue', place: 'bien notée sur ce qui compte pour toi', charge: 'la bonne charge de travail', temo: 'déjà des témoignages'};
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
      ? q.o.map(o => `<button class="qopt qz-m ${(cur || []).includes(o[1]) ? 'sel' : ''}" data-m="${o[1]}" aria-pressed="${(cur || []).includes(o[1])}">${o[0]}</button>`).join('') + `<button class="qopt qz-any ${Array.isArray(cur) && !cur.length ? 'sel' : ''}" data-any>Peu importe, ça ne compte pas pour moi</button>`
      : q.o.map((o, i) => `<button class="qopt ${o[1] === ANY ? 'qz-any ' : ''}${cur === o[1] ? 'sel' : ''}" data-i="${i}">${o[0]}</button>`).join('');
    box.innerHTML = `${dots}<div class="qbody"><p class="muted" style="margin:0;font-weight:700;font-size:14px">Question ${step + 1} sur ${QS.length}${q.multi ? ' · plusieurs choix possibles' : ''}</p><h2>${q.t}</h2><div class="qopts">${opts}</div><details class="qwhy"><summary>Pourquoi cette question ?</summary><p>${q.why}</p></details></div>
      <div class="qnav">${step ? '<button class="btn btn-ghost btn-sm" id="q-back">Retour</button>' : '<span></span>'}${q.multi ? `<button class="btn btn-primary btn-sm" id="q-next" ${(cur || []).length ? '' : 'disabled'}>Valider</button>` : '<span>Un clic pour passer à la suite</span>'}</div>`;
    return;
  }
  FIT.clear();
  const all = paysRes(), top = all.slice(0, 5);
  const uniRow = (x, i) => `<a class="qz-u" href="${x.u.turl ? href(x.u.turl) : href('destinations/' + x.u.cslug + '/')}" style="--i:${i}">${ring(x.pct)}<span class="qz-ut"><b>${esc(x.u.nom)}</b>${x.u.fac ? `<small>${esc(x.u.fac)}</small>` : ''}${window.recoHTML ? recoHTML(x.u.raw, true) : ''}<em>${esc(x.why.slice(0, 3).join(' · ') || 'le meilleur compromis sur tes critères')}</em></span><span class="qz-go" aria-hidden="true">→</span></a>`;
  const paysCard = (c, i) => { const open = openPays === c.pays;
    return `<div class="resc qz-p${open ? ' open' : ''}" style="--i:${i}"><img class="flag" src="${ROOT}assets/flags/${c.iso2}.svg" alt=""><div><b>${esc(c.disp)}</b><p>${c.unis.length} université${c.unis.length > 1 ? 's' : ''} partenaire${c.unis.length > 1 ? 's' : ''} · ${esc(c.why.slice(0, 3).join(', ') || 'le meilleur compromis sur tes critères')}</p></div><div class="pct" title="Compatibilité de sa meilleure université">${c.pct}%</div>
    <div class="acts"><button class="btn btn-primary btn-sm" data-open="${esc(c.pays)}" aria-expanded="${open}">${open ? 'Masquer ses universités' : 'Voir ses universités et leur compatibilité'}</button><a class="btn btn-ghost btn-sm" href="${href('destinations/' + c.cslug + '/')}">Découvrir le pays</a></div>
    ${open ? `<div class="qz-unis">${c.unis.map(uniRow).join('')}<button class="btn btn-ghost btn-sm" data-pays="${esc(c.pays)}">Les comparer dans le comparateur</button></div>` : ''}</div>`; };
  box.innerHTML = `${dots}<div class="qbody"><h2>Les pays faits pour toi</h2><p class="muted" style="margin:-6px 0 18px">Le pourcentage d’un pays est celui de sa meilleure université. Ouvre un pays pour voir la compatibilité de chacune.</p><div class="res">${top.map(paysCard).join('')}</div>
    <details class="qz-more"><summary>Voir tous les pays (${all.length})</summary><div class="res" style="margin-top:14px">${all.slice(5).map((c, i) => paysCard(c, i + 5)).join('')}</div></details></div>
    <p class="q-saved"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7"/></svg>Tes réponses sont enregistrées : chaque université a maintenant son propre pourcentage dans le comparateur.</p>
    <div class="qnav"><button class="btn btn-ghost btn-sm" id="q-redo">Refaire le quiz</button>${picked.length >= 2 ? '<button class="btn btn-primary btn-sm" id="q-tocmp">Revenir à mon face-à-face</button>' : '<span></span>'}</div>
    <p class="qsrc">Le pourcentage combine le pays (région, distance, climat, loyer, et d’après les fiches « Avant de partir » : vigilance France Diplomatie, démarches de visa et vaccins) et l’université elle-même (notes des étudiants partis, labels AACSB/EQUIS/AMBA, classements FT et QS, langue et dépenses réelles, charge de travail, témoignages). Les réponses « Peu importe » ne comptent pas. Loyers, budgets et durées de vol sont des estimations indicatives. Questions inspirées de Mazzarol & Soutar (2002), de l’Erasmus+ Higher Education Impact Study (Commission européenne, 2019), de Ward & Kennedy (1999), d’Oberg (1960), de Hofstede et des enquêtes Eurostudent.</p>`;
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
  if (e.target.checked) { if (picked.length >= 3) { e.target.checked = false; $('t-tray-t').textContent = '3 universités maximum'; return; } picked.push(n); } else picked = picked.filter(x => x !== n);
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
  [...new Set(Object.values(PAYS).map(p => p.zone))].sort().forEach(z => { const o = document.createElement('option'); o.value = z; o.textContent = z; $('t-zone').appendChild(o); });
  const om = $('t-sort').querySelector('[value=moi]'); if (quizDone()) { om.hidden = false; $('t-sort').value = 'moi'; }
  fillPays(); initF(); renderGrid(); renderTray(); renderQuiz(); show(location.hash === '#quiz' ? 'quiz' : 'comparer');
}
if (SHEET_CSV) fetch(SHEET_CSV).then(r => r.text()).then(t => start(aggregate(parseCSV(t)))).catch(() => start({}));
else start({});
}
