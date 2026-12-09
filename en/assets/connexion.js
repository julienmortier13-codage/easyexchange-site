// Portail de connexion — prototype : code à usage unique envoyé sur l'adresse mail d'école.
// Tant qu'aucun serveur n'est branché (data-api vide), le code est affiché à l'écran (mode démo).
(() => {
const card = document.querySelector('.lg-card'); if (!card) return;
const SCHOOLS = JSON.parse(card.dataset.schools || '{}'), API = card.dataset.api || document.documentElement.dataset.rappelApi || '';  // même script Google que les rappels et les questions
const KEY = 'ee-session';
const call = body => fetch(API, { method: 'POST', body: JSON.stringify(body) }).then(r => r.json()).catch(() => null);
const $ = (s, el = card) => el.querySelector(s), steps = [...card.querySelectorAll('.lg-step')];
const mailF = $('[data-s="mail"]'), codeF = $('[data-s="code"]'), mail = $('#lg-mail'), boxes = [...codeF.querySelectorAll('.lg-otp input')];
let pending = null;
// Retour après connexion : seulement vers une page de ce site (une adresse comme « /\\autre-site.com » est refusée).
const NEXT = (() => { const n = new URLSearchParams(location.search).get('next') || ''; if (!n) return '';
  try { const u = new URL(n, location.origin); return u.origin === location.origin && !/connexion\//.test(u.pathname) ? u.pathname + u.search + u.hash : ''; } catch (_) { return ''; } })(); // {email, school, code}
const store = { get() { try { return JSON.parse(localStorage.getItem(KEY)); } catch (_) { return null; } },
  set(v) { try { v ? localStorage.setItem(KEY, JSON.stringify(v)) : localStorage.removeItem(KEY); } catch (_) {} } };
function show(name) {
  steps.forEach(s => s.hidden = s.dataset.s !== name);
  const s = steps.find(s => s.dataset.s === name); s.classList.remove('in'); void s.offsetWidth; s.classList.add('in');
  const f = s.querySelector('input,a,button.btn'); if (f && name !== 'hi') setTimeout(() => f.focus({preventScroll: true}), 60);
}
const err = (f, m) => { const p = f.querySelector('.fq-err'); p.textContent = m || ''; f.classList.toggle('bad', !!m); };
const cap = w => w ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : '';
function nameFrom(email) { const loc = email.split('@')[0].replace(/[0-9]+/g, ''), p = loc.split(/[._-]+/).filter(Boolean); return { prenom: cap(p[0] || ''), nom: cap(p[1] || '') }; }
const schoolOf = email => { const d = email.split('@')[1] || ''; return Object.entries(SCHOOLS).find(([k]) => d === k || d.endsWith('.' + k)); };
const PERSO = /@(gmail|googlemail|yahoo|hotmail|outlook|live|icloud|me|msn|orange|free|sfr|laposte|wanadoo|proton|protonmail|aol|gmx)\./i;

mailF.addEventListener('submit', async ev => {
  ev.preventDefault(); const v = mail.value.trim().toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v)) return err(mailF, 'This address doesn’t look valid.');
  if (PERSO.test(v)) return err(mailF, 'Use your school email address, not your personal one.');
  const cgu = $('#lg-cgu'); if (cgu && !cgu.checked) { cgu.focus(); return err(mailF, 'Tick the box to accept the terms of use.'); }
  err(mailF); const sc = schoolOf(v); if (!sc) return show('nope');
  const btn = mailF.querySelector('.lg-go'); btn.disabled = true; btn.classList.add('busy');
  // Avec un serveur, c'est lui qui crée et envoie le code ; sans serveur (aperçu), le code est tiré ici et affiché.
  pending = { email: v, school: sc[1], domain: sc[0], code: API ? '' : String(Math.floor(100000 + Math.random() * 900000)) };
  const r = API ? await call({ action: 'code', compte: v }) : await new Promise(ok => setTimeout(() => ok({ ok: true }), 700));
  btn.disabled = false; btn.classList.remove('busy');
  if (!r || !r.ok) return err(mailF, (r && r.error) || 'Can’t send right now. Please try again in a moment.');
  pending.demande = r.demande || '';   // identifiant secret de cette demande : le serveur l'exige avec le code
  codeF.querySelector('.lg-to').textContent = v;
  const demo = codeF.querySelector('.lg-demo'); demo.hidden = !!API;
  demo.innerHTML = 'Demo version: your code is <b>' + pending.code.replace(/(\d{3})/, '$1 ') + '</b>';
  boxes.forEach(b => b.value = ''); err(codeF); show('code');
});
// cases du code : saisie, collage, retour arrière
boxes.forEach((b, i) => {
  b.addEventListener('input', () => {
    const d = b.value.replace(/\D/g, '');
    if (d.length > 1) { d.split('').slice(0, 6 - i).forEach((c, k) => boxes[i + k].value = c); boxes[Math.min(5, i + d.length - 1)].focus(); }
    else { b.value = d; if (d && i < 5) boxes[i + 1].focus(); }
    if (boxes.every(x => x.value)) codeF.requestSubmit();
  });
  b.addEventListener('keydown', e => { if (e.key === 'Backspace' && !b.value && i) { boxes[i - 1].value = ''; boxes[i - 1].focus(); } });
  b.addEventListener('focus', () => b.select());
});
codeF.addEventListener('submit', async ev => {
  ev.preventDefault(); const c = boxes.map(b => b.value).join('');
  if (c.length < 6) return err(codeF, 'Enter the 6 digits of the code.');
  const r = !pending ? null : API ? await call({ action: 'verifier', compte: pending.email, code: c, demande: pending.demande }) : (c === pending.code ? { ok: true } : null);
  if (!r || !r.ok) { err(codeF, (r && r.error) || 'This code doesn’t match. Check the latest email you received.'); codeF.querySelector('.lg-otp').classList.add('shake'); setTimeout(() => codeF.querySelector('.lg-otp').classList.remove('shake'), 500); return; }
  const n = nameFrom(pending.email);
  // jeton : la seule preuve que le serveur accepte pour agir au nom de cet étudiant (questions, rappels, réglages)
  store.set({ email: pending.email, prenom: n.prenom, nom: n.nom, school: pending.school.n, u: pending.school.u, c: pending.school.c, at: Date.now(), jeton: r.jeton || '' });
  hello(true);
});
codeF.querySelector('[data-resend]').addEventListener('click', () => mailF.requestSubmit());
card.querySelectorAll('[data-back]').forEach(b => b.addEventListener('click', () => show('mail')));


function hello(fresh) {
  const s = store.get(); if (!s) return show('mail');
  const h = new Date().getHours(), part = h < 5 ? 'Still up' : h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening';
  $('.lg-name').textContent = s.prenom || 'you';
  $('.lg-av').textContent = (((s.prenom || '')[0] || '') + ((s.nom || '')[0] || '')).toUpperCase() || 'E';
  $('.lg-msg').textContent = (fresh ? 'Great to have you with us. ' : part + ', good to see you again. ') + 'The world is big, and somewhere a city is already waiting for you. We’ll help you find it, in the words of the ' + s.school + ' students who went before you.';
  $('.lg-nu').textContent = s.u; $('.lg-nc').textContent = s.c;
  const ini = $('.lg-av').textContent; document.querySelectorAll('.acc-btn').forEach(a => { a.classList.add('on'); a.textContent = ini; a.title = 'My space'; }); if (window.EE && EE.avatar) EE.avatar.apply();
  document.documentElement.classList.remove('locked');
  const enter = $('.lg-enter'); if (enter && NEXT) enter.href = NEXT;
  show('hi');
}
// déjà connecté : la page de bienvenue ne sert qu'à la connexion → on file vers la suite
if (store.get()) location.replace(NEXT || window.EE.href('mon-espace/')); else show('mail');
})();
