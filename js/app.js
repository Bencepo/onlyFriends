import { t, has, lang, setLang, CATS, TRAITS, DISTRICTS, QUIZ, cat, trait } from './i18n.js';
import { LOOKS, look, setLook, fig, figOf, head, scene, duo, apart } from './look.js';
import { FIGUREN, FARBEN, KOPF, GESICHT, HALS, PFOTE, HINTEN, lies, avatar, zufall } from './avatar.js';
import { pushState, pushOn, pushOff, pushSync, onOpen } from './push.js';
import { CONTACT, BASE, NATIVE, MAIL, SUPABASE_URL, SUPABASE_KEY } from './config.js';
import { merker, stand, appMerken } from './offline.js';
import { picker, tap } from './when.js';
import { morph, rein } from './glatt.js';
import { live, neueVersion, versionLaden } from './live.js';
import { mapUrl, googleCal, ics, calUrl, istApple, inChrome, inSafari } from './links.js';
const $ = s => document.querySelector(s), main = $('#main');
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const I = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const ic = { list: I('M4 6h16M4 12h16M4 18h10'), mine: I('M5 5h14v15H5zM5 9h14M9 3v4M15 3v4M9 14l2 2 4-4'), plus: I('M12 5v14M5 12h14'), me: I('M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-5 4-7 8-7s8 2 8 7'),
  clock: I('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2'), pin: I('M12 21c5-6 7-9 7-12a7 7 0 0 0-14 0c0 3 2 6 7 12zM12 11h.01'), back: I('M15 5l-7 7 7 7'), info: I('M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01'), chat: I('M4 5h16v11H9l-5 4z'), edit: I('M4 20l1-5L16 4l4 4L9 19zM14 6l4 4'), talk: I('M12 3a8.5 8 0 0 1 0 16l-5 3v-4.2a8.5 8 0 0 1 5-14.8zM12 8v4M12 15h.01'), link: I('M10 14l4-4M8 11l-2 2a4 4 0 0 0 5 5l2-2M16 13l2-2a4 4 0 0 0-5-5l-2 2'), dots: '<svg class="i dots" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h.01M12 12h.01M19 12h.01"/></svg>', flag: I('M6 21V4h11l-2 4 2 4H6'), shield: I('M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z') };
/* Regeln vor der ersten Zusage; Texte: ru1 bis ru6 in i18n.js */
const RULES = [ic.mine, I('M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2M14 20h2M20 18v2h-2'), ic.me, I('M8 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM16 11a3 3 0 1 0 0-6 3 3 0 0 0 0 6zM2 20c0-4 3-6 6-6s6 2 6 6M16 14c3 0 6 2 6 6'), ic.shield, I('M6 11h12v9H6zM9 11V8a3 3 0 0 1 6 0v3')];
const fmt = (d, o) => new Intl.DateTimeFormat(lang === 'de' ? 'de-DE' : 'en-GB', o).format(new Date(d));
const day = d => fmt(d, { weekday: 'short', day: 'numeric', month: 'short' }), time = d => fmt(d, { hour: '2-digit', minute: '2-digit' });
const when = d => { const a = new Date(api.now()), b = new Date(d), n = Math.round((new Date(b).setHours(0, 0, 0, 0) - new Date(a).setHours(0, 0, 0, 0)) / 864e5);
  const w = n === 0 ? ['Heute', 'Today'] : n === 1 ? ['Morgen', 'Tomorrow'] : null; return `${w ? w[lang === 'de' ? 0 : 1] : day(d)}, ${time(d)}`; };
const local = d => { const x = new Date(d), p = n => String(n).padStart(2, '0'); return `${x.getFullYear()}-${p(x.getMonth() + 1)}-${p(x.getDate())}T${p(x.getHours())}:${p(x.getMinutes())}`; };
const score = s => !s?.total ? t('score_new') : t('score', s);
const ms = d => new Date(d).getTime();

// Fragen je Regel (Nummern in QUIZ). Erst lesen, dann antworten; wer falsch liegt, liest die Regel noch einmal.
const FRAGEN = [[5], [6], [7], [0, 3, 4, 2], [1], [8]];
// Lesezeit nach Textlaenge, sie laeuft nur bei sichtbarer Seite
const dauer = () => Math.max(5000, t(`ru${quiz.i + 1}_p`).length * 58);
let leser = null; function lesezeit() {
  leser ??= setInterval(() => {
    if (!quiz || quiz.phase !== 'lesen' || !RULES[quiz.i]) { clearInterval(leser); leser = null; return; }
    if (document.hidden || view.name !== 'rules' || quiz.da >= dauer()) return;
    quiz.da += 250; const b = $('.lesen'); if (!b) return; b.style.setProperty('--p', Math.min(1, quiz.da / dauer()));
    if (quiz.da >= dauer()) { b.disabled = false; b.textContent = t('got_it'); }
  }, 250);
}
let ansEnde = false, api, me = null, authMode = 'signup', timer = null, last = '', dirty = null, filter = { d: '', c: '' }, runId = 0, after = '', mail = '', quiz = null, invite = '', av = null;

function toast(m) { const e = $('#toast'); e.textContent = m; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); }
const fail = e => { console.error(e); toast(t(has('e_' + e.code) ? 'e_' + e.code : 'e_')); };
const dlg = $('#dlg');
const open = html => { dlg.innerHTML = `<div class="stack">${html}</div>`; if (!dlg.open) dlg.showModal(); };
dlg.addEventListener('close', () => { stopDoor(); stopScan(); dlg.dispatchEvent(new Event('answer')); });
const ask = (h, p, ok, no = t('back')) => new Promise(res => {
  open(`<h2>${esc(h)}</h2>${p ? `<p>${esc(p)}</p>` : ''}<button class="btn wide" id="ok">${esc(ok)}</button><button class="btn alt wide" data-do="shut">${esc(no)}</button>`);
  let v = false; $('#ok').onclick = () => { v = true; dlg.close(); }; dlg.addEventListener('answer', () => res(v), { once: true });
});

/* Jede Figur ist ein Mensch (bunt: du und wen du schon getroffen hast, gestrichelt: noch fremd), jeder gestrichelte Kreis ein freier Platz, kräftig bis zur Mindestzahl */
const tone = c => 'c' + Object.keys(CATS).indexOf(c) % 3, badge = (c, k) => duo(CATS[c]?.[2] ?? '', k), icon = c => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${CATS[c]?.[2] ?? ''}</svg>`;
// Selbst gebauter Avatar, sonst das Kostuem des Looks
const face = (code, i, open) => code ? avatar(code, open) : typeof i === 'number' ? fig(i, open) : figOf(i);
// Extras: me.goals sind die verdienbaren (Stelle im Code ab 1 gezaehlt), der Rest gehoert zum Unterstuetzer-Paket
const L = o => o[lang === 'de' ? 0 : 1];
const goal = (i, k) => me.goals?.find(g => g.part === `${i + 1}-${k}`);
const mine = (i, k) => { if (i < 2 || k === '0' || lies(me.avatar || '')[i] === k) return true; const g = goal(i, k); return g ? g.have >= g.need : !!me.pack; };
const goalText = g => t(`goal_${g.kind}${g.need === 1 ? '_1' : ''}`, { n: g.need }) + (g.have < g.need && g.have ? ` ${t('goal_have', { n: g.have })}` : '');
const partName = g => { const [i, k] = g.part.split('-'); return L([, , , KOPF, GESICHT, HALS, PFOTE, HINTEN][i][k].n); };
// Neu verdiente Extras einmal feiern
function feiern(zeigen = true) {
  if (!me?.goals) return; const key = 'fs-verdient-' + me.id, now = me.goals.filter(g => g.have >= g.need); let old = [];
  try { old = JSON.parse(localStorage.getItem(key)) || []; localStorage.setItem(key, JSON.stringify(now.map(g => g.part))); } catch { return; }
  const neu = now.filter(g => !old.includes(g.part)); if (!neu.length || !zeigen || dlg.open) return;
  const v = lies(me.avatar || zufall(() => false)); for (const g of neu) { const [i, k] = g.part.split('-'); v[i - 1] = k; }
  dlg.innerHTML = `<div class="stack" style="text-align:center;justify-items:center"><h2>${t('won_h')}</h2>${avatar(v.join('-'), false, 'fig won')}<p><b>${esc(neu.map(partName).join(', '))}</b><br>${esc(t(neu.length > 1 ? 'won_n' : 'won_1'))}</p><button class="btn wide" data-do="wonPut" data-v="${v.join('-')}">${t('won_put')}</button><button class="btn alt wide" data-do="shut">${t('push_later')}</button></div>`; dlg.showModal();
}
function crew(e, people) {
  return `<div class="crew ${people && e.max > 10 ? 'many' : ''}" role="img" aria-label="${esc(t('seats', e))}">${Array.from({ length: e.max }, (_, i) => { const p = people?.[i];
    return i >= e.n ? `<i class="${i < e.min ? 'min' : ''}"></i>` : p ? `<span class="${p.present ? 'here' : ''}">${face(p.avatar, i, !p.known)}</span>` : face(e.faces?.[i], i, i >= (e.known ?? 0)); }).join('')}</div>`;
}
function state(e) {
  const now = api.now();
  if (e.status === 'cancelled') return ['', t('cancelled')];
  if (e.status === 'done' || now > ms(e.ends) + 864e5) return ['', t('done')];
  if (now > ms(e.ends)) return ['y', t('review')];
  if (now >= ms(e.starts)) return ['r', t('running')];
  if (e.status === 'on') return ['r', t('on')];
  if (e.n >= e.max || e.for_me === false) return ['r', t('full')];
  return e.n < e.min ? ['', t('need', { k: e.min - e.n })] : ['', t('enough')];
}
const tags = e => (e.repeats ? `<span class="pill">${t('rep_' + e.repeats)}</span>` : '') + (e.held && ['open', 'on'].includes(e.status) ? `<span class="pill">${esc(t('held', { n: e.held }))}</span>` : '');
function card(e) {
  const [c, s] = state(e), fit = !e.me && me.interests.includes(e.category);
  return `<a class="ev ${tone(e.category)}" href="#e-${esc(e.id)}"><div class="top"><h3>${esc(cat(e.category))}</h3>${badge(e.category)}</div><p class="meta">${esc(when(e.starts))}, ${esc(DISTRICTS[e.district])}</p>${crew(e)}
  <div class="row" style="gap:6px"><span class="pill ${c}">${esc(s)}</span>${e.spontaneous && e.status !== 'done' && e.status !== 'cancelled' ? `<span class="pill y">${t('spont')}</span>` : ''}${tags(e)}${e.my_wait && !e.me ? `<span class="pill">${esc(t('wait_n', { n: e.my_wait }))}</span>` : ''}${e.me?.moved && !e.me.left ? `<span class="pill y">${t('moved_pill')}</span>` : ''}${e.me && !e.me.left ? `<span class="pill">${t(e.me.role === 'host' ? 'hosting' : 'joined')}</span>` : fit ? `<span class="pill">${t('for_you')}</span>` : ''}</div></a>`;
}
const opts = (o, sel) => Object.entries(o).map(([k, v]) => `<option value="${k}" ${k === sel ? 'selected' : ''}>${esc(v)}</option>`).join('');
const catChips = (type, name, on) => `<div class="chips">${Object.keys(CATS).map(k => `<label><input type="${type}" name="${name}" value="${k}" ${on.includes(k) ? 'checked' : ''}><span><svg class="i" viewBox="0 0 24 24" aria-hidden="true">${CATS[k][2]}</svg>${esc(cat(k))}</span></label>`).join('')}</div>`;
const langs = () => `<div class="chips" role="group" aria-label="${t('language')}">${[['de', 'Deutsch'], ['en', 'English']].map(([k, n]) => `<label><input type="radio" name="lang" value="${k}" ${lang === k ? 'checked' : ''}><span>${n}</span></label>`).join('')}</div>`;
const looks = () => `<div class="looks" role="group" aria-label="${t('look')}">${Object.entries(LOOKS).map(([k, n]) => `<label class="${k}"><input type="radio" name="look" value="${k}" ${look === k ? 'checked' : ''}><span>${scene(k)}${n[lang === 'de' ? 0 : 1]}</span></label>`).join('')}</div>`;
let seen = null;
async function previewBox() {
  if (!invite || !api.open) return ''; if (seen?.code !== invite) seen = { code: invite, l: await api.open('preview', { code: invite }).catch(() => []) ?? [] };
  return seen.l.length ? `<div class="stack"><h3>${t('preview_h')}</h3>${seen.l.map(e => `<div class="ev ${tone(e.category)}"><div class="top"><h3>${esc(cat(e.category))}</h3>${badge(e.category)}</div><p class="meta">${esc(when(e.starts))}, ${esc(DISTRICTS[e.district])}</p>${crew(e)}<p class="meta" style="margin-bottom:0">${esc(t(e.n === 1 ? 'wait_1' : 'wait', e))}</p></div>`).join('')}</div>` : '';
}
async function wishBox() {
  const l = await api.rpc('wishes').catch(e => { if (e.code === 'offline' && stand()) return null; throw e; }); if (!l) return ''; const by = Object.fromEntries(l.map(w => [w.category, w])), go = l.filter(w => w.n >= 3);
  return `<div class="stack" style="margin-top:28px"><h2 style="text-align:center">${t('wish_h')}</h2>${go.map(w => `<div class="box hot"><p><b>${esc(t('wish_go', { n: w.n, c: cat(w.category) }))}</b></p><a class="btn small" style="text-decoration:none;justify-self:start" href="#new-${esc(w.category)}">${t('wish_btn')}</a></div>`).join('')}<p class="soft" style="text-align:center">${t('wish_p')}</p>
  <div class="chips" style="justify-content:center">${Object.keys(CATS).map(k => `<button class="wish ${by[k]?.mine ? 'on' : ''}" aria-pressed="${!!by[k]?.mine}" data-do="wish" data-c="${k}" data-v="${by[k]?.mine ? '' : 1}">${icon(k)}${esc(cat(k))}${by[k] ? `<b>${by[k].n}</b>` : ''}</button>`).join('')}</div></div>`;
}
const pushHidden = () => { try { return !!localStorage.getItem('of-push-later'); } catch { return false; } };
async function pushBox(short) {
  if (NATIVE) return ''; const s = api.demo ? 'demo' : await pushState(); if (short && (pushHidden() || !['off', 'install'].includes(s))) return '';
  return `<div class="box ${short ? 'hot' : ''}" ${short ? 'style="margin:16px 0"' : ''}><h2>${t('push_h')}</h2><p>${t({ on: 'push_is_on', off: 'push_p' }[s] ?? 'push_' + s)}</p>${s === 'off' || short ? `<div class="row">${s === 'off' ? `<button class="btn small" data-do="pushOn">${t('push_btn')}</button>` : ''}${short ? `<button class="btn alt small" data-do="pushLater">${t('push_later')}</button>` : ''}</div>` : s === 'on' ? `<button class="link" style="justify-self:start" data-do="pushOff">${t('push_stop')}</button>` : ''}</div>`;
}
const codeRow = c => `<div class="person"><button data-do="copy" data-v="${esc(c)}">${esc(c)}</button><button class="btn small" data-do="invShare" data-v="${esc(c)}">${t('inv_share')}</button></div>`;
// "Was wir speichern": das Wichtigste auf einen Blick, der Rest zum Aufklappen
const gespeichert = () => { const zeile = ([k, i]) => `<li><span class="rnd">${i}</span><div><h3>${t(k)}</h3><p>${t(k + '_p')}</p></div></li>`;
  return `<ul class="daten">${[['pv_never', ic.shield], ['pv_you', ic.me], ['pv_meet', ic.mine], ['pv_people', RULES[3]], ['pv_gone', ic.clock]].map(zeile).join('')}</ul><details class="mehr"><summary class="link">${t('pv_more')}</summary><dl>${['pv_push', 'pv_maps', 'pv_cal', 'pv_dev', 'pv_fb', 'pv_ban'].map(k => `<dt>${t(k)}</dt><dd>${t(k + '_p')}</dd>`).join('')}</dl></details>`; };
const backTo = h => `<a class="link" href="#${h}" style="text-decoration:none">${ic.back}${t('back')}</a>`;

const views = {
  async auth() {
    if (authMode === 'forgot') return `<form data-form="${MAIL ? 'forgot' : 'none'}" style="max-width:480px;margin:auto"><h1>${t('forgot')}</h1>${MAIL ? `<p>${t('forgot_p')}</p><label class="f">${t('email')}<input id="em" name="email" type="email" autocomplete="email" value="${esc(mail)}" required></label><button class="btn">${t('forgot_send')}</button>` : `<p>${t('forgot_help')}</p><a class="btn" style="text-decoration:none" href="mailto:${esc(CONTACT)}?subject=${encodeURIComponent(t('forgot'))}">${esc(CONTACT)}</a>`}<button type="button" class="link" data-do="mode">${ic.back}${t('back')}</button></form>`;
    if (authMode === 'reset') return `<form data-form="reset" style="max-width:480px;margin:auto"><h1>${t('reset_h')}</h1><p>${esc(t('reset_p', { m: mail }))}</p><label class="f">${t('reset_code')}<input name="code" inputmode="numeric" autocomplete="one-time-code" pattern="[0-9 ]{6,12}" required></label><label class="f">${t('password')}<input name="password" type="password" minlength="8" autocomplete="new-password" required></label><button class="btn">${t('reset_btn')}</button><button type="button" class="link" data-do="forgot">${ic.back}${t('back')}</button></form>`;
    const up = authMode === 'signup';
    return `<div class="land"><div class="poster">${scene()}<h1>${t('tagline')}</h1></div><div class="stack">${invite && up ? `<h2>${t('invited')}</h2>` : ''}<p>${t('intro')}</p>${up ? await previewBox() : ''}
    <form data-form="auth"><label class="f">${t('email')}<input id="em" name="email" type="email" autocomplete="email" required></label><label class="f">${t('password')}<input id="pw" name="password" type="password" minlength="8" autocomplete="${up ? 'new' : 'current'}-password" required></label>
    <button class="btn">${t(up ? 'signup' : 'login')}</button></form><button class="link" data-do="mode">${t(up ? 'to_login' : 'to_signup')}</button>${up ? '' : `<button class="link" data-do="forgot">${t('forgot')}</button>`}${langs()}${looks()}<details><summary class="link">${t('privacy')}</summary>${gespeichert()}${CONTACT ? `<p>${t('contact')}: ${esc(CONTACT)}</p>` : ''}</details></div></div>`;
  },
  async rules() {
    if (!me.rules) {
      quiz ??= { i: 0, f: 0, phase: 'lesen', da: 0, order: [], pick: null }; lesezeit();
      const L = x => esc(x[lang === 'de' ? 0 : 1]), m = RULES.length, { i, phase, pick: p } = quiz, bar = n => `<p class="soft">${t('rule_n', { k: Math.min(n + 1, m), m })}</p><div class="steps" aria-hidden="true">${RULES.map((_, x) => `<i class="${x < n ? 'on' : ''}"></i>`).join('')}</div>`;
      if (i >= m) return `<div class="rule">${bar(m)}<div class="poster">${scene()}</div><h1>${t('quiz_done')}</h1><p>${t('quiz_done_p')}</p><button class="btn wide" data-do="quizEnd">${t('agree')}</button></div>`;
      if (phase === 'lesen') { const frei = quiz.da >= dauer(); return `<div class="rule lies">${!i && !quiz.f ? `<p class="soft">${t('rules_first')}</p>` : ''}${bar(i)}<span class="rule-ic">${RULES[i]}</span><h1 tabindex="-1">${t('ru' + (i + 1))}</h1><p>${t(`ru${i + 1}_p`)}</p><button class="btn wide lesen" data-do="gelesen" ${frei ? '' : 'disabled'}>${t(frei ? 'got_it' : 'read_first')}</button>${i || quiz.f ? '' : backTo(after.startsWith('new') ? 'feed' : after || 'profile')}</div>`; }
      const q = QUIZ[FRAGEN[i][quiz.f]];
      return `<div class="rule">${bar(i)}<h2 class="q">${L(q[0])}</h2><div class="answers">${quiz.order.map(o => `<button data-do="answerQ" data-n="${o}" ${p === null ? '' : 'disabled'} class="${p === null ? '' : o === 0 && p === 0 ? 'good' : o === p ? 'bad' : ''}">${L(q[1 + o])}</button>`).join('')}</div>
      ${p === null ? `<button class="link" data-do="nachlesen">${t('rule_again')}</button>` : `<div class="box" role="status"><p><b>${t(p === 0 ? 'quiz_ok' : 'quiz_no')}</b> ${p === 0 ? L(q[4]) : t('quiz_again')}</p></div><button class="btn wide" data-do="nextQ">${t(p === 0 ? 'next' : 'rule_again')}</button>`}</div>`;
    }
    return `<div class="rule list6"><h1 tabindex="-1">${t('rules_h')}</h1><ol>${RULES.map((r, i) => `<li><span class="rnd">${r}</span><div><h2>${t('ru' + (i + 1))}</h2><p>${t(`ru${i + 1}_p`)}</p></div></li>`).join('')}</ol>
    ${backTo(!after ? 'profile' : after.startsWith('new') ? 'feed' : after)}</div>`;
  },
  async onboard() {
    return `<form data-form="onboard" style="max-width:560px;margin:auto"><h1>${t('welcome_h')}</h1>${invite ? await previewBox() : ''}<label class="f">${t('code')}<input id="o-code" name="code" value="${esc(invite)}" required autocapitalize="characters" autocomplete="off"></label><label class="f">${t('first')}<input id="o-name" name="name" required minlength="2" maxlength="24" autocomplete="given-name"></label>
    <label class="f">${t('district')}<select id="o-d" name="district">${opts(DISTRICTS, 'mitte')}</select></label><fieldset><legend>${t('interests_opt')}</legend>${catChips('checkbox', 'interests', [])}</fieldset>
    <label class="check"><input type="checkbox" id="o-a" name="adult" required>${t('adult')}</label><button class="btn">${t('to_meetups')}</button><button type="button" class="link" data-do="logout">${t('logout')}</button></form>`;
  },
  async banned() { return `<div class="none"><h1>${t('banned_h')}</h1><p>${esc(t('banned_p', { r: t('r_' + me.ban_reason) }))}</p>${CONTACT ? `<p>${esc(CONTACT)}</p>` : ''}<button class="btn alt" data-do="logout">${t('logout')}</button></div>`; },
  async feed() {
    const all = (await api.rpc('feed')).filter(e => ms(e.starts) > api.now() && ['open', 'on'].includes(e.status));
    const l = all.filter(e => (!filter.d || e.district === filter.d) && (!filter.c || e.category === filter.c));
    return `<h1>${t('feed_h')}</h1>${await pushBox(true)}<div class="bar"><select id="f-d" aria-label="${t('district')}"><option value="">${t('all_d')}</option>${opts(DISTRICTS, filter.d)}</select><select id="f-c" aria-label="${t('c_what')}"><option value="">${t('all_c')}</option>${opts(Object.fromEntries(Object.keys(CATS).map(k => [k, cat(k)])), filter.c)}</select></div>
    ${l.length ? `<div class="list">${l.map(card).join('')}</div>` : `<div class="none">${apart()}<p>${t('empty_feed')}</p><a class="btn" href="#new" style="text-decoration:none">${t('create')}</a></div>`}${await wishBox()}`;
  },
  async mine() {
    const l = (await api.rpc('feed')).filter(e => e.me && !e.me.left), up = l.filter(e => ms(e.ends) + 864e5 > api.now() && ['open', 'on'].includes(e.status)), old = l.filter(e => !up.includes(e)).reverse();
    return `<h1>${t('mine')}</h1>${l.length ? '' : `<div class="none" style="margin-top:18px">${apart()}<p>${t('empty_mine')}</p><a class="btn" href="#feed" style="text-decoration:none">${t('discover')}</a></div>`}
    ${up.length ? `<h2 class="group">${t('upcoming')}</h2><div class="list">${up.map(card).join('')}</div>` : ''}${old.length ? `<h2 class="group">${t('past')}</h2><div class="list">${old.map(card).join('')}</div>` : ''}`;
  },
  async new(c) {
    return `<form data-form="create" style="max-width:640px;margin:auto"><h1>${t('create')}</h1><fieldset><legend>${t('c_what')}</legend>${catChips('radio', 'category', [c || 'food'])}</fieldset>
    ${picker(entwurfZeit(), api.now(), '')}<label class="f">${t('c_long')}<select id="n-l" name="minutes">${[60, 90, 120, 180, 240, 360].map(m => `<option value="${m}" ${m === 120 ? 'selected' : ''}>${t('hours', { n: (m / 60).toLocaleString(lang) })}</option>`).join('')}</select></label><p id="spont" class="pill y" style="justify-self:start" hidden>${t('c_spont')}</p>
    <label class="f">${t('district')}<select id="n-d" name="district">${opts(DISTRICTS, me.district)}</select></label><label class="f">${t('c_place')}<input id="n-p" name="place" required minlength="3" maxlength="120" placeholder="${t('c_place_ph')}"></label>
    <div><div class="half"><label class="f">${t('c_min')}<input id="n-min" name="min_n" type="number" inputmode="numeric" min="3" max="30" value="3" required></label><label class="f">${t('c_max')}<input id="n-max" name="max_n" type="number" inputmode="numeric" min="3" max="30" value="6" required></label></div><p class="soft" style="margin-top:6px">${t('c_people')}</p></div>
    <label class="f">${t('c_repeat')}<select id="n-r" name="repeats">${[0, 7, 14, 28].map(x => `<option value="${x}">${t('rep_' + x)}</option>`).join('')}</select></label><label class="check"><input type="checkbox" id="n-f" name="fresh" checked>${t('c_fresh')}</label>
    <fieldset><legend>${t('c_traits')}</legend><div class="chips">${Object.keys(TRAITS).map(k => `<label><input type="checkbox" name="traits" value="${k}"><span>${esc(trait(k))}</span></label>`).join('')}</div></fieldset>
    <label class="f">${t('c_welcome')}<textarea id="n-w" name="welcome" maxlength="300"></textarea></label><button class="btn">${t('c_go')}</button></form>`;
  },
  async event(id) {
    const e = await api.rpc('event_detail', { event: id }); view.e = e;
    greet(e);
    const now = api.now(), m = e.me && !e.me.left ? e.me : null, [c, s] = state(e), live = ['open', 'on'].includes(e.status), before = now < ms(e.starts);
    const lead = m && m.role !== 'guest', host = m?.role === 'host', soon = e.spontaneous || ms(e.starts) - now < 864e5, reviewing = e.status === 'on' && now > ms(e.starts), doorOpen = e.status === 'on' && now >= ms(e.starts) - 18e5 && now <= ms(e.ends);
    const b = [], P = e.people ?? []; let leiste = null;
    if ((e.status === 'cancelled' || e.me?.left) && before && einzeln().includes(e.id)) b.push(`<div class="box hot"><p>${t('cal_old')}</p></div>`);
    if (e.status === 'cancelled') b.push(`<div class="box"><h2>${t('cancelled')}</h2><p>${t('why_' + e.reason)}</p></div>`);
    if (m?.offered && before) b.push(`<div class="box hot"><h2>${t('co_h')}</h2><p>${t('co_p')}</p><div class="row"><button class="btn small" data-do="co" data-v="1">${t('yes')}</button><button class="btn alt small" data-do="co">${t('no')}</button></div></div>`);
    if (m && e.status === 'open' && e.n === 2 && now >= ms(e.decide) - 864e5) b.push(m.go ? `<div class="box"><p>${t('two_wait')}</p></div>` : `<div class="box hot"><h2>${t('two_h')}</h2><p>${esc(t('two_p', { t: time(e.decide) }))}</p><div class="row"><button class="btn small" data-do="answer" data-v="1">${t('yes')}</button><button class="btn alt small" data-do="answer">${t('no')}</button></div></div>`);
    if (host && e.status === 'open' && e.n > 2 && e.n < e.min) b.push(e.host_ok ? `<div class="box"><p>${t('low_ok')}</p></div>` : `<div class="box hot"><h2>${t('low_h')}</h2><p>${esc(t('low_p', { n: e.n, min: e.min, t: when(e.decide) }))}</p><button class="btn small" data-do="answer" data-v="1">${t('low_yes')}</button></div>`);
    if (doorOpen && lead) b.push(`<div class="box hot"><h2>${esc(t('here', { n: P.filter(p => p.present).length, all: e.n }))}</h2><button class="btn" data-do="door">${t('door')}</button></div>`);
    if (doorOpen && m && !lead && !m.present) b.push(`<div class="box hot"><h2>${t('checkin_h')}</h2><p>${t('checkin_p')}</p><form data-form="checkin" class="row" style="display:flex"><input id="k" name="code" class="grow" style="flex:1 1 130px;width:auto" inputmode="numeric" autocomplete="off" pattern="[0-9 ]{6,7}" maxlength="7" required aria-label="${t('digits')}" placeholder="${t('digits')}"><button class="btn">${t('checkin')}</button></form>${api.demo ? '' : `<button class="btn alt" data-do="scan">${t('scan')}</button>`}</div>`);
    if (m?.present && e.status === 'on' && !lead) b.push(`<div class="box"><p><b>${t('checked')}</b></p></div>`);
    if (m && !m.present && e.status === 'on' && now > ms(e.ends)) b.push(m.objected ? `<div class="box"><p>${t('objected')}</p></div>` : `<div class="box hot"><h2>${t('missing_h')}</h2><p>${esc(t('missing_p', { t: when(ms(e.ends) + 864e5) }))}</p><button class="btn small" data-do="object">${t('object')}</button></div>`);
    const moved = m?.moved && live && before ? `<div class="box hot" style="margin-bottom:16px"><h2>${t('moved_h')}</h2><p>${esc(when(e.starts))} – ${time(e.ends)}${e.place ? `<br><b>${esc(e.place)}</b>` : ''}</p><p>${t('moved_p')}${einzeln().includes(e.id) ? ' ' + t('cal_old2') : ''}</p><div class="row"><button class="btn small" data-do="moveOk">${t('moved_ok')}</button><button class="btn alt small" data-do="leave">${t('leave')}</button></div></div>` : '';
    if (e.blocked_here && live) b.push(`<div class="box"><p>${t('blocked_here')}</p></div>`);
    if (!m && live && before && e.my_wait) b.push(`<div class="box"><h2>${esc(t('wait_n', { n: e.my_wait }))}</h2><p>${t('wait_p')}</p><button class="link" style="justify-self:start" data-do="wait">${t('wait_off')}</button></div>`);
    if (!m && live && before && !e.my_wait && (e.n >= e.max || e.for_me === false)) b.push(`${e.n < e.max ? `<div class="box"><p>${t('held_p')}</p></div>` : ''}`);
    if (!m && live && before && e.n < e.max && e.for_me !== false) leiste = [esc(when(e.starts)), `<button class="btn wide" data-do="join">${t('join')}</button>`];
    if (!m && live && before && !e.my_wait && (e.n >= e.max || e.for_me === false)) leiste = [esc(e.waiting ? t(e.waiting === 1 ? 'waiting_1' : 'waiting', { n: e.waiting }) : when(e.starts)), `<button class="btn wide" data-do="wait" data-v="1">${t('wait_btn')}</button>`];
    if (m) b.push(`<a class="btn alt wide" href="#c-${esc(e.id)}" style="text-decoration:none">${ic.chat}${t('chat_open')}</a>`);
    const after = m?.present && now > ms(e.ends) && ['on', 'done'].includes(e.status);
    const odd = P.filter(p => !p.known).length, met = P.filter(p => p.present && p.id !== me.id).length;
    const mood = !m || !['open', 'on', 'done'].includes(e.status) ? null : after ? met ? [t('no_strangers'), t(e.met === 1 ? 'met_1' : 'met', { n: e.met })] : null
      : doorOpen && m.present ? [t('here', { n: P.filter(p => p.present).length, all: e.n }), odd ? t('color_in') : ''] : now < ms(e.ends) && odd ? [t(odd === 1 ? 'odd_1' : 'odd', { n: odd }), t('odd_p')] : null;
    const person = (p, i) => `<div class="person">${p.id === me.id || e.purged ? '<div class="wer">' : `<button class="wer" data-do="person" data-p="${esc(p.id)}" data-n="${i}" aria-haspopup="dialog">`}<span class="ava ${p.present ? 'here' : ''}">${face(p.avatar, i, !p.known)}</span><span class="nm"><b>${esc(p.name)}</b>${p.role !== 'guest' ? ` <span class="pill" style="background:var(--card)">${t(p.role)}</span>` : ''}<small>${esc(p.verdict ? t('v_' + p.verdict) : p.present ? t('is_here') : p.objected ? t('says_here') : p.offered ? t('co_offered') : score(p.score))}</small></span>${p.id === me.id || e.purged ? '</div>' : `${ic.dots}</button>`}
      ${p.id === me.id ? '' : `${after && p.present ? `<button class="btn small ${p.again ? '' : 'alt'}" aria-pressed="${p.again}" data-do="again" data-p="${esc(p.id)}" data-v="${p.again ? '' : 1}">${t(p.mutual ? 'again_both' : 'again')}</button>` : ''}${reviewing && !p.present && lead ? `<button class="btn alt small" style="background:var(--bg)" data-do="confirm" data-p="${esc(p.id)}">${t('confirm')}</button>` : reviewing && !p.present && p.objected && !lead ? p.vouched ? `<span class="soft">${t('confirmed')}</span>` : `<button class="btn small" data-do="vouch" data-p="${esc(p.id)}">${t('confirm')}</button>` : ''}`}</div>`;
    return `${backTo(m ? 'mine' : 'feed')}${moved}<div class="two"><div class="stack"><div class="hero ${tone(e.category)}">${badge(e.category, 'big')}${crew(e, e.people)}${mood ? `<h2>${esc(mood[0])}</h2>${mood[1] ? `<p>${esc(mood[1])}</p>` : ''}` : ''}</div></div><div class="stack"><div><h1>${esc(cat(e.category))}</h1><div class="row" style="gap:6px;margin-top:10px"><span class="pill ${c}" style="${c ? '' : 'background:var(--card)'}">${esc(s)}</span>${e.spontaneous ? `<span class="pill y">${t('spont')}</span>` : ''}${tags(e).replaceAll('class="pill"', 'class="pill" style="background:var(--card)"')}<span class="soft">${esc(t('seats', e))}</span></div>
      <div class="facts"><div>${ic.clock}<span>${esc(when(e.starts))} – ${time(e.ends)}${e.status === 'open' ? `<br><span class="soft">${esc(t('decide', { t: when(e.decide) }))}</span>` : e.status === 'on' && !doorOpen && now < ms(e.starts) ? `<br><span class="soft">${esc(t('door_soon', { t: time(ms(e.starts) - 18e5) }))}</span>` : ''}</span></div>
      <div>${ic.pin}<span>${esc(DISTRICTS[e.district])}${e.place ? `<br><b>${esc(e.place)}</b>${before || live ? `<br><a class="link" target="_blank" rel="noopener" href="${esc(mapUrl(e.place, DISTRICTS[e.district]))}">${t('map')}</a>` : ''}${lead && live && now < ms(e.place_at) ? `<br><span class="soft">${esc(t('place_host', { t: when(e.place_at) }))}</span>` : ''}` : m ? live && now < ms(e.place_at) ? `<br><span class="soft">${esc(t('place_at', { t: when(e.place_at) }))}</span>` : '' : `<br><span class="soft">${t('place_hidden')}</span>`}</span></div>
      ${e.traits.length ? `<div>${ic.info}<span>${e.traits.map(x => esc(trait(x))).join(', ')}</span></div>` : ''}${!m && e.host ? `<div>${ic.me}<span>${t('host')}: <b>${esc(e.host.name)}</b><br><span class="soft">${esc(score(e.host.score))}</span></span></div>` : ''}</div></div>
      ${b.join('')}${after && P.some(p => p.present && p.id !== me.id) ? `<div class="box hot"><h2>${t('again_h')}</h2><p>${t('again_p')}</p></div>` : ''}${P.length ? `<div><h2>${t('who')}</h2>${P.map(person).join('')}</div>` : ''}
      <div class="row">${host && live && before ? `<a class="link" style="text-decoration:none" href="#edit-${esc(e.id)}">${ic.edit}${t('edit')}</a>` : ''}${m && live && before ? `<button class="link" data-do="cal">${ic.mine}${t('cal')}</button>` : ''}${live && before ? `<button class="link" data-do="share">${ic.link}${t('share')}</button>` : ''}${m && live && before ? `<button class="link" data-do="${host ? 'cancel' : 'leave'}" data-late="${soon && !m.moved ? 1 : ''}">${t(host ? 'cancel_ev' : 'leave')}</button>` : ''}${host && live && e.repeats ? `<button class="link" data-do="endRound">${t('end_round')}</button>` : ''}</div></div></div>${leiste ? `<div class="leiste"><p>${leiste[0]}</p>${leiste[1]}</div>` : ''}`;
  },
  async edit(id) {
    const e = await api.rpc('event_detail', { event: id }); view.e = e;
    if (e.me?.role !== 'host' || !['open', 'on'].includes(e.status) || ms(e.starts) <= api.now()) { location.hash = 'e-' + id; return ''; }
    const len = Math.round((ms(e.ends) - ms(e.starts)) / 6e4), all = [60, 90, 120, 180, 240, 360]; if (!all.includes(len)) all.push(len);
    return `${backTo('e-' + id)}<form data-form="edit" style="max-width:640px;margin:auto"><h1>${t('edit')}</h1><p>${t('edit_p')}</p>${picker(local(e.starts), api.now())}
    <label class="f">${t('c_long')}<select name="minutes">${all.sort((a, b) => a - b).map(m => `<option value="${m}" ${m === len ? 'selected' : ''}>${t('hours', { n: (m / 60).toLocaleString(lang) })}</option>`).join('')}</select></label>
    <label class="f">${t('c_place')}<input id="n-p" name="place" value="${esc(e.place)}" required minlength="3" maxlength="120"></label><label class="f">${t('c_max')}<input id="n-max" name="max_n" type="number" inputmode="numeric" min="${Math.max(e.min, e.n)}" max="30" value="${e.max}" required></label><button class="btn">${t('save')}</button></form>`;
  },
  async chat(id) {
    const [e, l] = await Promise.all([api.rpc('event_detail', { event: id }), verlauf(id)]); view.e = e; greet(e);
    const lead = e.me?.role !== 'guest', over = (e.status === 'cancelled' ? false : api.now() > ms(e.ends) + 1728e5);
    return `${backTo('e-' + id)}<h1>${esc(cat(e.category))}</h1><p class="soft">${t(e.purged || over ? 'chat_gone' : 'chat_note')}</p>
    <div class="chat" id="chat" aria-live="polite">${l.map(m => `<div class="msg ${m.relevant ? 'rel' : m.mine ? 'me' : ''}"><b>${m.mine && !m.relevant ? '' : esc(m.who) + ' · '}${time(m.at)}</b>${esc(m.body)}</div>`).join('') || (e.purged ? '' : `<p class="soft">${t('chat_empty')}</p>`)}</div>
    ${e.purged || over ? '' : `<form class="send" data-form="say"><div class="row"><input id="say" name="body" class="grow" maxlength="500" required autocomplete="off" aria-label="${t('write')}" placeholder="${t('write')}"><button class="btn">${t('send')}</button></div>${lead ? `<label class="check"><input type="checkbox" id="rel" name="relevant">${t('relevant')}</label>` : ''}</form>`}`;
  },
  async profile() {
    const [c, m] = await Promise.all([api.rpc('circle'), api.rpc('me')]); me = m;
    const next = me.goals?.filter(g => g.have < g.need).sort((a, b) => (a.need - a.have) - (b.need - b.have))[0], zeig = lies(me.avatar); if (next) { const [i, k] = next.part.split('-'); zeig[i - 1] = k; }
    return `<div style="max-width:640px;margin:auto" class="form"><div class="row" style="gap:16px"><a class="ava me" href="#avatar" aria-label="${t('av_edit')}">${face(me.avatar, me.id)}</a><div><h1>${esc(me.name)}</h1><p class="soft">${esc(score(me.score))}${me.score.hosted ? `<br>${esc(t('hosted', { n: me.score.hosted }))}` : ''}</p><a class="link" href="#avatar">${t('av_edit')}</a></div></div>${next ? `<a class="box goal" href="#avatar">${avatar(zeig.join('-'))}<span><b>${esc(t('goal_next', { name: partName(next) }))}</b><br>${esc(goalText(next))}</span></a>` : ''}
    ${me.admin ? `<a class="btn butter" href="#admin" style="text-decoration:none">${ic.shield}${t('admin')}</a>` : ''}
    <form data-form="profile"><label class="f">${t('district')}<select id="p-d" name="district">${opts(DISTRICTS, me.district)}</select></label><fieldset><legend>${t('interests')}</legend>${catChips('checkbox', 'interests', me.interests)}</fieldset><button class="btn">${t('save')}</button></form>
    <div class="box"><h2>${t('friends_h')}</h2>${c.met ? `<p><b>${esc(t(c.met === 1 ? 'met_1' : 'met', { n: c.met }))}</b></p>` : ''}${c.friends.map(p => `<div class="person"><span class="ava">${face(p.avatar, p.id)}</span><div class="nm"><b>${esc(p.name)}</b></div><button class="link" data-do="unfriend" data-p="${esc(p.id)}">${t('remove')}</button></div>`).join('') || `<p>${t('friends_none')}</p>`}</div>
    ${c.blocked.length ? `<div class="box"><h2>${t('blocked_h')}</h2>${c.blocked.map(p => `<div class="person"><div class="nm"><b>${esc(p.name)}</b></div><button class="link" data-do="unblock" data-p="${esc(p.id)}">${t('unblock')}</button></div>`).join('')}</div>` : ''}
    ${c.admin ? '' : `<div class="box"><h2>${t('own_inv')}</h2><p>${esc(t('own_inv_p', { n: c.to_go }))}</p>${c.codes.length ? `<div class="codes">${c.codes.map(codeRow).join('')}</div>` : ''}</div>`}
    ${await pushBox()}<div class="stack"><h2>${t('look')}</h2>${looks()}</div><div class="stack"><h2>${t('language')}</h2>${langs()}</div><div class="box"><h2>${t('fb_h')}</h2><p>${t('fb_p')}</p><button class="btn small" style="justify-self:start" data-do="fb">${t('fb_btn')}</button></div><div class="box"><h2>${t('rules_h')}</h2><a class="link" href="#rules" style="justify-self:start">${t('rules_btn')}</a></div><div class="box"><h2>${t('privacy')}</h2>${gespeichert()}${CONTACT ? `<p>${t('contact')}: ${esc(CONTACT)}</p>` : ''}</div>
    <div class="row">${api.demo ? '' : `<button class="link" data-do="logout">${t('logout')}</button>`}<button class="link" data-do="del">${t('del')}</button></div></div>`;
  },
  async avatar() {
    av ??= { v: lies(me.avatar || zufall(() => false)), tab: 0, own: !!me.avatar };
    const sets = [FIGUREN, FARBEN, KOPF, GESICHT, HALS, PFOTE, HINTEN], i = av.tab, O = sets[i], extra = i > 1;
    const mit = k => av.v.map((x, j) => j === i ? k : i === 0 && j === 1 && !av.own ? FIGUREN[k].f : x).join('-');
    const name = k => k === '0' ? t('av_none') : i === 1 ? t('av_color', { n: +k + 1 }) : L(O[k].n);
    const tile = k => { const g = goal(i, k), zu = !mine(i, k); return `<button data-do="avPick" data-v="${k}" aria-pressed="${String(av.v[i]) === k}" class="${zu ? 'zu' : ''}" ${i === 1 ? `aria-label="${esc(name(k))}"` : ''}>${avatar(mit(k))}${i === 1 ? '' : `<span>${esc(name(k))}</span>`}${g ? `<small>${zu ? `${g.have}/${g.need}` : t('av_earned')}</small>` : zu ? `<small>${t('av_pack')}</small>` : ''}</button>`; };
    const all = Object.keys(O), earn = all.filter(k => goal(i, k)), rest = all.filter(k => !goal(i, k));
    const zu = av.v.map((k, j) => [j, k]).filter(([j, k]) => !mine(j, k));
    return `${backTo('profile')}<div class="form" style="max-width:560px;margin:auto"><h1>${t('av_h')}</h1><div class="av-me">${avatar(av.v.join('-'))}<button class="btn alt small" data-do="avRandom">${t('av_random')}</button></div>
    <div class="chips av-tabs" role="group" aria-label="${t('av_h')}">${['av_t0', 'av_t1', 'av_t2', 'av_t3', 'av_t4', 'av_t5', 'av_t6'].map((k, j) => `<button class="wish ${j === i ? 'on' : ''}" aria-pressed="${j === i}" data-do="avTab" data-n="${j}">${t(k)}</button>`).join('')}</div>
    ${extra ? `${earn.length ? `<h2>${t('av_earn_h')}</h2><div class="av-grid">${earn.map(tile).join('')}</div><ul class="av-goals">${earn.map(k => `<li><b>${esc(name(k))}:</b> ${esc(goalText(goal(i, k)))}</li>`).join('')}</ul>` : ''}
    <h2>${t('av_pack_h')}</h2><p class="soft">${t(me.supporter ? 'av_pack_mine' : me.pack ? 'av_pack_test' : 'av_pack_p')}</p><div class="av-grid">${['0', ...rest].map(tile).join('')}</div>` : `<div class="av-grid">${all.map(tile).join('')}</div>`}
    <div class="av-save">${zu.length ? `<p class="av-note"><b>${esc(zu.map(([j, k]) => goal(j, k) ? t('av_still', { name: L(sets[j][k].n), goal: goalText(goal(j, k)) }) : t('av_need', { name: L(sets[j][k].n) })).join(' '))}</b></p>` : ''}<button class="btn wide" data-do="avSave" ${zu.length ? 'disabled' : ''}>${t('save')}</button></div></div>`;
  },
  async admin() {
    const a = await api.rpc('admin_overview');
    return `${backTo('profile')}<div class="two"><div class="stack"><h1>${t('admin')}</h1><p>${esc(t('people', { n: a.people }))}</p><h2>${t('invites')}</h2><p class="soft">${t('inv_p')}</p><div class="codes">${a.invites.map(codeRow).join('')}</div><button class="btn" data-do="invite" style="justify-self:start">${t('new_invite')}</button></div>
    <div class="stack"><h2>${t('fb_h')}</h2>${a.feedback.map(f => `<div class="box"><p style="white-space:pre-wrap;overflow-wrap:anywhere">${esc(f.body)}</p><p class="soft">${esc(f.name ?? '')}, ${esc(day(f.at))}, ${time(f.at)}<br>${esc(f.page)}</p><button class="link" style="justify-self:start" data-do="fbDone" data-n="${esc(f.id)}">${t('fb_done')}</button></div>`).join('') || `<p class="soft">${t('fb_none')}</p>`}<h2>${t('reports')}</h2>${a.reports.map(r => `<div class="box"><h3>${esc(r.person)}: ${t('r_' + r.reason)}</h3><p class="soft">${esc(cat(r.category))}, ${esc(day(r.starts))}${r.reporter ? ', ' + esc(t('by', { name: r.reporter })) : ''}${r.inviter ? ', ' + esc(t('invited_by', { name: r.inviter })) : ''}</p>${r.messages.length ? r.messages.map(m => `<p class="msg" style="background:var(--bg)">${esc(m)}</p>`).join('') : `<p>${t('no_msgs')}</p>`}<div class="row"><button class="btn small" data-do="ban" data-r="${esc(r.id)}">${t('ban')}</button><button class="btn alt small" style="background:var(--bg)" data-do="dismiss" data-r="${esc(r.id)}">${t('dismiss')}</button></div></div>`).join('') || `<p class="soft">${t('no_reports')}</p>`}</div></div>`;
  },
};
// Beim Nachladen nur neue Nachrichten holen
let gelesen = { id: '', l: [] }, nurNeue = true;
async function verlauf(id) {
  const weiter = nurNeue && leise && gelesen.id === id && gelesen.l.length;
  try {
    const l = await api.rpc('chat', weiter ? { event: id, since: gelesen.l.at(-1).id } : { event: id });
    return (gelesen = { id, l: weiter ? [...gelesen.l.filter(m => !l.some(n => n.id === m.id)), ...l].slice(-200) : l }).l;
  } catch (e) {
    // Datenbank kennt "since" noch nicht: wie bisher alles holen
    if (!weiter || !/chat/.test(e.code)) throw e; nurNeue = false; return api.rpc('chat', { event: id });
  }
}
// Einzeln eingetragene Termine kann die App nicht mehr aendern, deshalb merkt sie sich welche es sind und erinnert ans Loeschen
const einzeln = () => { try { return JSON.parse(localStorage.getItem('fs-kalender')) || []; } catch { return []; } };
const greet = e => { if (e.welcome) setTimeout(() => open(`<h2>${esc(e.host?.name)}</h2><p>${esc(e.welcome)}</p><button class="btn wide" data-do="shut">${t('close')}</button>`)); };
const view = { name: '', id: null, e: null };
// Sitzung abgelaufen: zur Anmeldung, nicht zur Registrierung; die Adresse bleibt stehen
const raus = () => { if (me) toast(t('e_no_login')); vergessen(); me = null; authMode = 'login'; };
// Ladebalken, wenn etwas laenger als einen Moment dauert
let leise = false, warten = 0; const laden = async p => { const x = setTimeout(() => document.body.classList.add('laedt'), 180); warten++; try { return await p; } finally { clearTimeout(x); if (!--warten) document.body.classList.remove('laedt'); } };
// Entwurf fuer ein neues Treffen: bleibt in diesem Tab erhalten, bis es veroeffentlicht ist
const entwurf = () => { try { return JSON.parse(sessionStorage.getItem('fs-entwurf')) || {}; } catch { return {}; } };
const merken = () => { const f = $('form[data-form=create]'); if (!f) return; const o = {}; for (const [k, v] of new FormData(f)) (o[k] ??= []).push(v); try { sessionStorage.setItem('fs-entwurf', JSON.stringify(o)); } catch {} };
function auffuellen(c) { const f = $('form[data-form=create]'), o = entwurf(); if (!f || !o.minutes) return; for (const x of f.elements) { if (!x.name || x.name === 'starts' || x.name === 'category' && (c || !o.category)) continue; if (/checkbox|radio/.test(x.type)) x.checked = !!o[x.name]?.includes(x.value); else if (o[x.name]) x.value = o[x.name][0]; } }

function route() {
  if (!api.loggedIn()) return ['auth']; if (!me) return ['onboard']; if (me.banned) return ['banned'];
  const h = location.hash.slice(1), U = '[0-9a-f-]{36}'; let m;
  if (m = h.match(new RegExp(`^e-(${U})$`))) return ['event', m[1]];
  if (m = h.match(new RegExp(`^c-(${U})$`))) return ['chat', m[1]];
  if (m = h.match(new RegExp(`^edit-(${U})$`))) return ['edit', m[1]];
  if (!me.rules && /^new(-|$)/.test(h)) { after = h; return ['rules']; }
  if (m = h.match(/^new-([a-z]+)$/)) return ['new', CATS[m[1]] ? m[1] : ''];
  return [['mine', 'new', 'profile', 'avatar', 'rules'].includes(h) || h === 'admin' && me.admin ? h : 'feed'];
}
// Zuletzt gezeigte Seiten: beim Wechsel sofort da, waehrend der aktuelle Stand geladen wird
const gemerkt = new Map(), TIEFE = { event: 1, avatar: 1, rules: 1, admin: 1, chat: 2, edit: 2 }, HALB = ['feed', 'mine', 'event', 'chat', 'profile', 'avatar', 'admin'];
const wo = (n, id) => n + '/' + (id ?? '');
let laufend = 0, offen = false, livezu = null, liveFuer = null, istLive = false, kopf = '';
const vergessen = () => gemerkt.clear();
function leisten(name) {
  const inApp = !!(me && !me.banned && api.loggedIn()), k = `<div class="in"><a class="logo" href="#feed" style="text-decoration:none">${head()}Former Strangers</a></div>`;
  if (k !== kopf) $('#top').innerHTML = kopf = k;
  $('#tabs').hidden = !inApp;
  if (inApp) morph($('#tabs'), `<div class="in">${[['feed', 'discover', ic.list], ['mine', 'mine', ic.mine], ['new', 'create', ic.plus], ['profile', 'profile', ic.me]].map(([h, k, i]) => `<a href="#${h}" ${name === h || h === 'profile' && ['admin', 'rules', 'avatar'].includes(name) ? 'aria-current="page"' : ''}>${i}${t(k)}</a>`).join('')}</div>`);
}
function zeigen(name, id, html, fresh) {
  const moved = view.name !== name || view.id !== id, vorher = view.name; view.name = name; view.id = id;
  if (moved) {
    main.innerHTML = html; if (name === 'new') auffuellen(id);
    scrollTo(0, name === 'chat' ? 1e9 : ['feed', 'mine'].includes(name) && gemerkt.get(wo(name, id))?.y || 0);
    if (vorher) rein(main, Math.sign((TIEFE[name] ?? 0) - (TIEFE[vorher] ?? 0)));
  } else if (fresh || html !== last) {
    if (name === 'chat' && $('#chat')) {
      const unten = innerHeight + scrollY > document.documentElement.scrollHeight - 160, zahl = () => main.querySelectorAll('.msg:not(.geht)').length, letzte = () => main.querySelector('.msg:last-child')?.textContent, n = zahl(), l = letzte();
      morph(main, html, true); const neu = zahl() > n || letzte() !== l;
      if (unten || ansEnde) scrollTo(0, 1e9); else if (neu) toast(t('new_msgs')); ansEnde = false;
    } else if (HALB.includes(name)) morph(main, html, !fresh);
    else if (fresh) { main.innerHTML = html; if (name === 'new') auffuellen(id); }
  }
  last = html;
}
async function render(fresh = true) { laufend++; try { await zeichne(fresh); } finally { if (!--laufend && offen) { offen = false; still(); } } }
// Stilles Auffrischen, nie waehrend schon geladen wird
const still = () => { if (document.hidden) return; if (laufend || busy) { offen = true; if (!laufend) setTimeout(() => { if (offen && !laufend) { offen = false; still(); } }, 300); return; } render(false); };
async function zeichne(fresh) {
  const run = ++runId, [name, id] = route(), gewechselt = view.name && (view.name !== name || view.id !== id);
  if (gewechselt) {
    clearTimeout(timer); const alt = gemerkt.get(wo(view.name, view.id)); if (alt) alt.y = scrollY;
    const g = gemerkt.get(wo(name, id)); if (g) { view.e = g.e; zeigen(name, id, g.html, false); }
    leisten(name);
  }
  let html; try { leise = !fresh || gewechselt && view.name === name; const seite = views[name](id); leise = false; html = await seite; if (['feed', 'mine', 'event', 'new', 'avatar'].includes(name)) html += `<p class="fb"><button class="link" data-do="fb">${ic.talk}${t('fb_btn')}</button></p>`; }
  catch (e) { leise = false; if (run !== runId) return; if (e.code === 'no_login') { raus(); return render(); } if (e.code === 'banned') { me = await api.rpc('me').catch(() => null); return render(); }
    if (!fresh) return; gemerkt.delete(wo(name, id)); fail(e); if (['event', 'chat'].includes(name) && e.code !== 'offline') { location.hash = name === 'chat' && e.code === 'not_member' ? 'e-' + id : 'feed'; return; } html = `<div class="none retry">${apart()}<p>${t(has('e_' + e.code) ? 'e_' + e.code : 'e_')}</p><button class="btn" data-do="again2">${t('retry')}</button></div>`; }
  if (run !== runId) return;
  if (stand() && ['feed', 'mine', 'event'].includes(name)) html = `<p class="netz" role="status">${esc(t(name === 'feed' ? 'offline_feed' : 'offline_own', { t: when(stand()) }))}</p>` + html;
  // Nach einer Vorschau aus dem Speicher wird nur noch angeglichen, was neu ist
  zeigen(name, id, html, fresh && !(gewechselt && view.name === name && view.id === id));
  if (['feed', 'mine', 'event', 'chat', 'profile'].includes(name) && !main.querySelector('.retry')) { const y = gemerkt.get(wo(name, id))?.y; gemerkt.delete(wo(name, id)); gemerkt.set(wo(name, id), { html, e: view.e, y }); if (gemerkt.size > 30) gemerkt.delete(gemerkt.keys().next().value); }
  leisten(name); lauschen();
  if (api.demo) demoBar();
  nachfragen();
}
// Ohne Live-Verbindung wird wie frueher regelmaessig nachgefragt, mit ihr nur noch zur Sicherheit
const nachfragen = () => { clearTimeout(timer); const every = { chat: 5e3, event: 15e3, feed: 4e4, mine: 4e4 }[view.name]; if (every && !api.demo) timer = setTimeout(poll, istLive ? 12e4 : every); };
const poll = () => document.hidden ? (timer = setTimeout(poll, 5e3)) : render(false);
let buendel = null;
function lauschen() {
  const wer = !api.demo && api.token && me && !me.banned && api.loggedIn() ? me.id : null; if (wer === liveFuer) return;
  livezu?.(); livezu = null; istLive = false; liveFuer = wer; if (!wer) return;
  livezu = live({ url: SUPABASE_URL, schluessel: SUPABASE_KEY, token: api.token, id: wer, zustand: an => { if (istLive !== an) { istLive = an; nachfragen(); } },
    signal: (was, d) => {
      if (was === 'chat' ? !(['chat', 'event'].includes(view.name) && view.id === d.event || view.name === 'mine') : !['feed', 'mine', 'event', 'chat'].includes(view.name)) return;
      // Kurz buendeln; bei "alle" leicht versetzt, damit nicht alle Handys in derselben Millisekunde nachladen
      clearTimeout(buendel); buendel = setTimeout(still, was === 'chat' ? 30 : 80 + Math.random() * 300);
    } });
}
// Neue Version der App still uebernehmen, aber nie mitten in einer Eingabe
let geprueft = Date.now();
async function aktuell() {
  if (api.demo || NATIVE || document.hidden || Date.now() - geprueft < 12e4) return; geprueft = Date.now();
  const v = await neueVersion(); if (v && !busy && !dlg.open && ['feed', 'mine', 'event', 'profile'].includes(view.name) && !main.contains(document.activeElement)) versionLaden(v);
}

/* Demo-Leiste: Person wechseln und Zeit vorspulen */
function demoBar() {
  const d = $('#demo'), e = ['event', 'chat'].includes(view.name) ? view.e : null, now = api.now(), o = [];
  if (e && ['open', 'on'].includes(e.status)) for (const [k, x] of [['d_dec', ms(e.decide) + 1e3], ['d_door', ms(e.starts) + 6e4], ['d_end', ms(e.ends) + 6e4], ['d_rev', ms(e.ends) + 864e5 + 6e4]]) if (x > now) o.push([x, t(k)]);
  if (e && !e.purged && e.status !== 'cancelled' && ms(e.ends) + 1728e5 > now) o.push([ms(e.ends) + 1728e5 + 6e4, t('d_gone')]);
  o.push([now + 36e5, t('d_1h')], [now + 864e5, t('d_1d')]);
  d.hidden = false; d.innerHTML = `<div class="in"><select id="d-who" aria-label="${t('d_as')}">${api.people.map(p => `<option value="${p.id}" ${p.id === api.who() ? 'selected' : ''}>${esc(t('d_as'))} ${esc(p.name)}</option>`).join('')}</select>
  <select id="d-time" aria-label="${t('d_jump')}"><option value="">${t('d_jump')}</option>${o.map(([x, n]) => `<option value="${x}">${esc(n)}</option>`).join('')}</select><p>${esc(t('d_now', { t: `${day(now)}, ${time(now)}` }))}${view.name === 'feed' ? ' ' + t('d_note') : ''}</p></div>`;
}

/* Check-in: Code zeigen und scannen */
let doorT = null, stream = null;
const stopDoor = () => { clearInterval(doorT); doorT = null; };
const stopScan = () => { stream?.getTracks().forEach(x => x.stop()); stream = null; };
async function door(id) {
  const { default: qrcode } = await import('../vendor/qrcode.js'); let until = 0, busy = false;
  open(`<div class="door"><p>${t('door_p')}</p><div class="qr" id="qr"></div><div class="digits" id="dg"></div><div class="tick"><i id="tk"></i></div><p id="hn"></p><button class="btn alt wide" data-do="shut">${t('close')}</button></div>`);
  const step = async () => {
    const left = until - Date.now(); if ($('#tk')) $('#tk').style.width = Math.max(0, left / 300) + '%';
    if (left > 0 || busy) return; busy = true;
    try { const [r, e] = await Promise.all([api.rpc('door', { event: id }), api.rpc('event_detail', { event: id })]); if (!$('#qr') || !dlg.open) return;
      const q = qrcode(0, 'M'); q.addData(`${BASE}#k-${id}-${r.code}`); q.make();
      $('#qr').innerHTML = q.createSvgTag({ cellSize: 4, margin: 0, scalable: true }); $('#dg').textContent = r.code.slice(0, 3) + ' ' + r.code.slice(3);
      $('#hn').textContent = t('here', { n: e.people.filter(p => p.present).length, all: e.n }); until = Date.now() + r.left * 1000; }
    catch (e) { stopDoor(); dlg.close(); fail(e); } finally { busy = false; }
  };
  await step(); doorT = setInterval(step, 500);
}
async function checkin(id, code) {
  const ok = await api.rpc('checkin', { event: id, code: code.replace(/\D/g, '') }); toast(t(ok ? 'checked' : 'bad_code')); return ok;
}
async function scan(id) {
  try { if (!window.jsQR) await new Promise((ok, no) => { const s = document.createElement('script'); s.src = 'vendor/jsqr.js'; s.onload = ok; s.onerror = no; document.head.append(s); });
    stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } }); } catch { return fail({ code: 'no_camera' }); }
  open(`<video id="vid" playsinline muted></video><button class="btn alt wide" data-do="shut">${t('close')}</button>`);
  const v = $('#vid'), c = document.createElement('canvas'), g = c.getContext('2d', { willReadFrequently: true }); v.srcObject = stream; await v.play();
  const loop = async () => { if (!stream) return;
    if (v.videoWidth) { c.width = 480; c.height = 480 * v.videoHeight / v.videoWidth; g.drawImage(v, 0, 0, c.width, c.height);
      const r = window.jsQR(g.getImageData(0, 0, c.width, c.height).data, c.width, c.height), m = r?.data.match(/#k-([0-9a-f-]{36})-(\d{6})$/);
      if (m) { dlg.close(); try { await checkin(m[1], m[2]); } catch (e) { fail(e); } return render(); } }
    setTimeout(loop, 150); }; loop();
}

const copy = async s => { try { await navigator.clipboard.writeText(s); toast(t('copied')); } catch { open(`<input readonly value="${esc(s)}" aria-label="${t('share')}"><button class="btn alt wide" data-do="shut">${t('close')}</button>`); $('dialog input').select(); } };
const shuffle = l => { for (let i = l.length; i > 1;) { const j = Math.random() * i-- | 0; [l[i], l[j]] = [l[j], l[i]]; } return l; };
const acts = {
  shut() { dlg.close(); return true; },
  when(d) { tap(d, api.now()); const v = $('#n-s').value; if ($('#spont')) $('#spont').hidden = !(v && new Date(v) - api.now() < 864e5); merken(); return true; },
  again2() { return false; },
  avTab(d) { av.tab = +d.n; }, avRandom() { av.v = lies(zufall(mine)); av.own = true; },
  wonPut(d) { av = { v: lies(d.v), tab: 0, own: true }; dlg.close(); location.hash = 'avatar'; },
  avPick(d) { if (av.tab === 0 && !av.own) av.v[1] = FIGUREN[d.v].f; if (av.tab === 1) av.own = true; av.v[av.tab] = av.tab === 1 ? +d.v : d.v; },
  async avSave() { me = await api.rpc('set_avatar', { avatar: av.v.join('-') }); av = null; toast(t('saved')); location.hash = 'profile'; },
  mode() { authMode = authMode === 'login' ? 'signup' : 'login'; },
  gelesen() { if (quiz.da < dauer()) return true; quiz.phase = 'frage'; quiz.pick = null; quiz.order = shuffle([0, 1, 2]); scrollTo(0, 0); },
  nachlesen() { quiz.phase = 'lesen'; scrollTo(0, 0); },
  reread() { quiz = null; scrollTo(0, 0); },
  answerQ(d) { quiz.pick = +d.n; },
  nextQ() {
    if (quiz.pick !== 0) Object.assign(quiz, { phase: 'lesen', da: 0 });
    else if (++quiz.f >= FRAGEN[quiz.i].length) Object.assign(quiz, { i: quiz.i + 1, f: 0, phase: 'lesen', da: 0 });
    quiz.pick = null; quiz.order = shuffle([0, 1, 2]); scrollTo(0, 0);
  },
  async quizEnd() { me = await api.rpc('accept_rules'); quiz = null; const h = after || 'profile'; after = ''; scrollTo(0, 0); if (h.startsWith('e-')) toast(t('rules_go')); if (location.hash === '#' + h) return; location.hash = h; return true; },
  forgot() { mail = $('#em')?.value.trim() || mail; authMode = 'forgot'; },
  async pushOn() { if (!await pushOn(api, lang)) toast(t('push_denied')); },
  async pushOff() { await pushOff(api); },
  pushLater() { try { localStorage.setItem('of-push-later', '1'); } catch {} },
  async logout() { if (!api.demo) await pushOff(api).catch(() => {}); api.logout(); vergessen(); me = null; authMode = 'login'; after = ''; try { sessionStorage.removeItem('fs-entwurf'); } catch {} quiz = null; location.hash = ''; },
  async join() { if (!me.rules) { after = 'e-' + view.id; location.hash = 'rules'; return true; } const e = view.e, free = !e.spontaneous && ms(e.starts) - api.now() > 864e5; if (!await ask(t('join_h'), free ? t('join_free', { t: when(ms(e.starts) - 864e5) }) : t('join_hard'), t('join'))) return true; await api.rpc('join_event', { event: e.id }); toast(t('joined')); },
  async wait(d) { if (d.v) { if (!me.rules) { after = 'e-' + view.id; location.hash = 'rules'; return true; } if (!await ask(t('wait_h'), t('wait_ask'), t('wait_btn'))) return true; } await api.rpc('wait', { event: view.id, yes: !!d.v }); },
  moveOk: () => api.rpc('move_ok', { event: view.id }),
  async cal() {
    const e = view.e, c = { id: e.id, title: cat(e.category), starts: e.starts, ends: e.ends, where: [e.place, DISTRICTS[e.district], 'Hannover'].filter(Boolean).join(', '), url: BASE + '#e-' + e.id };
    const k = api.demo ? '' : await api.rpc('cal_key'), eins = k && calUrl(SUPABASE_URL, k, lang, e.id), abo = k && calUrl(SUPABASE_URL, k, lang);
    const a = (href, text, alt, neu = true, einer = true) => `<a class="btn ${alt ? 'alt ' : ''}wide" style="text-decoration:none" ${einer ? 'data-einzeln' : ''} ${neu ? 'target="_blank" rel="noopener"' : ''} href="${esc(href)}">${text}</a>`;
    const datei = (text, alt) => eins ? a(eins, text, alt) : `<button class="btn ${alt ? 'alt ' : ''}wide" id="ics" data-einzeln>${text}</button>`;
    open(`<h2>${t('cal')}</h2>${istApple ? `${abo ? a(abo.replace(/^https/, 'webcal'), t('cal_all'), false, false, false) : ''}${datei(t('cal_one'), !!abo)}${a(inChrome(googleCal(c)), 'Google Kalender', true, !inSafari('x'))}${inSafari('x') ? `<a class="link" data-einzeln href="${esc(inSafari(googleCal(c)))}">${t('cal_safari')}</a>` : ''}<p class="soft">${t(abo ? 'cal_note' : 'cal_note_1')}</p>`
      : `${a(googleCal(c), 'Google Kalender')}${datei(t('cal_file'), true)}${abo ? `<button class="btn alt wide" data-do="copy" data-v="${esc(abo)}">${t('cal_link')}</button><p class="soft">${t('cal_link_p')}</p>` : ''}`}<button class="link" data-do="shut">${t('close')}</button>`);
    for (const x of dlg.querySelectorAll('[data-einzeln]')) x.addEventListener('click', () => { try { localStorage.setItem('fs-kalender', JSON.stringify([...new Set([...einzeln(), e.id])].slice(-50))); } catch {} });
    if ($('#ics')) $('#ics').onclick = () => ics(c).catch(fail); return true; },
  fb() { open(`<form data-form="fb"><h2>${t('fb_h')}</h2><p>${t('fb_p')}</p><textarea name="body" required minlength="3" maxlength="1000" aria-label="${t('fb_h')}" placeholder="${esc(t('fb_ph'))}"></textarea><button class="btn wide">${t('send')}</button><button type="button" class="link" data-do="shut">${t('back')}</button></form>`); return true; },
  fbDone: d => api.rpc('admin_feedback_done', { id: +d.n }),
  async block(d) { if (!await ask(t('block_h', { name: d.n }), t('block_p'), t('block'))) return true; await api.rpc('block', { person: d.p, yes: true }); toast(t('block_ok')); },
  unblock: d => api.rpc('block', { person: d.p, yes: false }),
  async leave(d) { if (!await ask(t('leave_h'), t(d.late ? 'leave_late' : 'leave_free'), t('leave'))) return true; await api.rpc('leave_event', { event: view.id }); },
  async cancel(d) { if (!await ask(t('cancel_h'), [d.late && view.e.n > 1 ? t('leave_late') : '', view.e.repeats ? t('cancel_round') : ''].filter(Boolean).join(' '), t('cancel_ev'))) return true; await api.rpc('cancel_event', { event: view.id }); },
  async endRound() { if (!await ask(t('end_round'), t('end_round_p'), t('end_round'))) return true; await api.rpc('end_round', { event: view.id }); },
  wish: d => api.rpc('wish', { category: d.c, yes: !!d.v }), again: d => api.rpc('again', { event: view.id, person: d.p, yes: !!d.v }), unfriend: d => api.rpc('again', { event: null, person: d.p, yes: false }),
  answer: d => api.rpc('answer', { event: view.id, yes: !!d.v }), co: d => api.rpc('answer_cohost', { event: view.id, yes: !!d.v }),
  async offer(d) { await api.rpc('offer_cohost', { event: view.id, person: d.p }); dlg.close(); toast(t('co_offered')); }, confirm: d => api.rpc('confirm_present', { event: view.id, person: d.p }),
  vouch: d => api.rpc('vouch', { event: view.id, person: d.p }), object: () => api.rpc('object', { event: view.id }),
  async door() { await door(view.id); return true; }, async scan() { await scan(view.id); return true; },
  async share() { await copy(BASE + '#e-' + view.id); return true; }, async invShare(d) {
    const u = BASE + '#i-' + d.v, text = t('inv_text', { u });
    if (navigator.share) { try { await navigator.share({ text }); return true; } catch (e) { if (e.name === 'AbortError') return true; } } await copy(text); return true; },
  async copy(d) { await copy(d.v); return true; },
  // Alles zu einer Person: Co-Host, Melden, Blockieren
  person(d) {
    const e = view.e, p = e.people.find(x => x.id === d.p), kann = e.me?.role === 'host' && ['open', 'on'].includes(e.status) && ms(e.starts) > api.now() && p.role === 'guest' && !p.offered;
    open(`<div class="wen">${face(p.avatar, +d.n, !p.known)}<h2>${esc(p.name)}</h2><p>${esc(score(p.score))}</p></div>${kann ? `<button class="btn wide" data-do="offer" data-p="${esc(p.id)}">${t('make_co')}</button>` : ''}<button class="btn alt wide" data-do="report" data-p="${esc(p.id)}" data-n="${esc(p.name)}">${ic.flag}${t('report')}</button><button class="btn alt wide" data-do="block" data-p="${esc(p.id)}" data-n="${esc(p.name)}">${t('block')}</button><button class="link" data-do="shut">${t('close')}</button>`); return true;
  },
  report(d) { open(`<h2>${esc(t('report_h', { name: d.n }))}</h2><p>${t('report_p')}</p>${['dating', 'harassment', 'discrimination', 'fake', 'danger', 'extremism'].map(r => `<button class="btn alt wide" data-do="report2" data-p="${esc(d.p)}" data-r="${r}">${t('r_' + r)}</button>`).join('')}<button class="link" data-do="shut">${t('back')}</button>`); return true; },
  async report2(d) { await api.rpc('report', { event: view.id, person: d.p, reason: d.r }); dlg.close(); toast(t('report_ok')); },
  invite: () => api.rpc('admin_invite'), dismiss: d => api.rpc('admin_close', { report: +d.r, ban: false }),
  async ban(d) { if (!await ask(t('ban_h'), '', t('ban'))) return true; await api.rpc('admin_close', { report: +d.r, ban: true }); },
  async del() { if (!await ask(t('del_h'), t('del_p'), t('del'))) return true; await api.rpc('delete_me'); if (api.deleted) await api.deleted(); else api.logout(); vergessen(); me = api.loggedIn() ? await api.rpc('me') : null; location.hash = ''; },
};
// Ohne Datum und Uhrzeit nicht absenden, sondern hinfuehren
const entwurfZeit = () => { const s = entwurf().starts?.[0] || ''; return s && new Date(s) > api.now() + 36e5 ? s : ''; };
const noTime = f => { if (f.get('starts')) return false; toast(t('w_first')); $('.when').scrollIntoView({ block: 'center' }); return true; };
const forms = {
  async auth(f) { await api[authMode](f.get('email').trim(), f.get('password')); me = await api.rpc('me'); },
  async forgot(f) { mail = f.get('email').trim(); await api.forgot(mail); authMode = 'reset'; },
  async reset(f) { await api.reset(mail, f.get('code').replace(/\s/g, ''), f.get('password')); authMode = 'login'; me = await api.rpc('me'); toast(t('reset_ok')); },
  async none() { return true; },
  async onboard(f) { me = await api.rpc('join_app', { code: f.get('code'), name: f.get('name'), interests: f.getAll('interests'), district: f.get('district'), adult: !!f.get('adult') }); await pending(); if (!/^#e-/.test(location.hash)) location.hash = 'feed'; },
  async edit(f) { if (noTime(f)) return true; const e = view.e; if (!await ask(t('edit_ask_h'), t('edit_ask'), t('save'))) return true; const s = f.get('starts'); await api.rpc('edit_event', { event: e.id, place: f.get('place'), starts: s === local(e.starts) ? e.starts : new Date(s).toISOString(), minutes: +f.get('minutes'), max_n: +f.get('max_n') }); toast(t('saved')); location.hash = 'e-' + e.id; return true; },
  async fb(f) { const os = /iPhone|iPad/.test(navigator.userAgent) ? 'iOS' : /Android/.test(navigator.userAgent) ? 'Android' : 'Desktop'; await api.rpc('feedback', { body: f.get('body'), page: `${location.hash || '#feed'}, ${look}, ${lang}, ${os} ${innerWidth}×${innerHeight}` }); dlg.close(); toast(t('fb_ok')); return true; },
  async create(f) { if (noTime(f)) return true; const id = await api.rpc('create_event', { category: f.get('category'), traits: f.getAll('traits'), district: f.get('district'), place: f.get('place'), starts: new Date(f.get('starts')).toISOString(), minutes: +f.get('minutes'), min_n: +f.get('min_n'), max_n: +f.get('max_n'), welcome: f.get('welcome'), fresh: !!f.get('fresh'), repeats: +f.get('repeats') }); try { sessionStorage.removeItem('fs-entwurf'); } catch {} location.hash = 'e-' + id; return true; },
  async checkin(f) { await checkin(view.id, f.get('code')); },
  // Die eigene Nachricht steht sofort da; geht sie nicht raus, kommt der Text zurueck ins Feld
  async say(f, el) {
    const body = f.get('body'), rel = !!f.get('relevant'), id = view.id; if (!body.trim()) return true;
    const x = document.createElement('div'); x.className = `msg geht ${rel ? 'rel' : 'me'}`; x.innerHTML = `<b>${time(api.now())}</b>${esc(body.trim())}`;
    $('#chat').append(x); el.reset(); $('#say')?.focus(); scrollTo(0, 1e9);
    try { await api.rpc('say', { event: id, body, relevant: rel }); } catch (e) { x.remove(); if (view.name === 'chat' && view.id === id && !$('#say').value) { $('#say').value = body; if ($('#rel')) $('#rel').checked = rel; } throw e; }
    ansEnde = true; await render(false); return true;
  },
  async profile(f) { me = await api.rpc('update_me', { interests: f.getAll('interests'), district: f.get('district') }); toast(t('saved')); },
};
let busy = false;
async function run(fn) { if (busy) return; busy = true; try { if (await fn() !== true) await render(); } catch (e) { fail(e); if (e.code === 'no_login') { raus(); await render(); } else if (e.code === 'rules') { me = await api.rpc('me'); after = location.hash.slice(1); location.hash = 'rules'; } else if (['closed', 'full', 'held'].includes(e.code)) await render(); } finally { busy = false; } }
addEventListener('click', ev => { const b = ev.target.closest('[data-do]'); if (!b) return; if (b.dataset.do === 'shut') return dlg.close(); const { do: a, v, n } = b.dataset;
  run(() => acts[a](b.dataset)).then(() => { if (/^av(Tab|Pick)$/.test(a)) $(a === 'avTab' ? `[data-do=avTab][data-n="${n}"]` : `[data-do=avPick][data-v="${v}"]`)?.focus({ preventScroll: true }); }); });
addEventListener('submit', ev => { ev.preventDefault(); const el = ev.target; run(() => forms[el.dataset.form](new FormData(el), el)); });
addEventListener('change', ev => { const x = ev.target;
  if (x.name === 'lang') { setLang(x.value); vergessen(); render(); sync(); } if (x.name === 'look') { setLook(x.value); vergessen(); render(); }
  if (x.id === 'f-d') { filter.d = x.value; render(); } if (x.id === 'f-c') { filter.c = x.value; render(); }
  if (x.id === 'd-who') run(async () => { api.become(x.value); vergessen(); av = null; me = await api.rpc('me'); if (view.name === 'chat') { location.hash = 'e-' + view.id; } });
  if (x.id === 'd-time' && x.value) { api.skipTo(+x.value); run(async () => { me = await api.rpc('me'); }).then(feiern); }
  if (x.id === 'n-min' && +x.value > +$('#n-max').value) $('#n-max').value = x.value; });
addEventListener('input', ev => { if (ev.target.closest?.('form[data-form=create]')) merken(); });
addEventListener('online', () => { if (api) render(!!$('.retry, .netz')); });
const sync = () => { if (api && !api.demo && me && !me.banned) pushSync(api, lang).catch(console.error); };
async function pending() {
  const i = location.hash.match(/^#i-([\w-]{4,20})$/); if (i) { if (!me) { invite = i[1]; try { sessionStorage.setItem('of-inv', invite); } catch {} } history.replaceState(null, '', '#feed'); }
  const m = location.hash.match(/^#k-([0-9a-f-]{36})-(\d{6})$/); if (!m || !me || me.banned) return; try { await checkin(m[1], m[2]); } catch (e) { fail(e); } history.replaceState(null, '', '#e-' + m[1]); }
addEventListener('hashchange', async () => { if (dlg.open) dlg.close(); await pending(); render(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden && api && !api.demo) { still(); aktuell().catch(console.error); if (me && !me.banned) api.rpc('me').then(m => { me = m; feiern(); }).catch(() => {}); } });

try {
  const slow = setTimeout(() => { if ($('#boot')) $('#boot').textContent = t('d_load'); }, 600);
  ({ api } = await import('./api.js')); clearTimeout(slow); if (!api.demo) merker(api);
  for (const k of ['rpc', 'login', 'signup', 'forgot', 'reset']) { const f = api[k]; if (f) api[k] = (...a) => leise ? f(...a) : laden(f(...a)); }
  if (api.loggedIn()) me = await api.rpc('me').catch(e => { if (e.code !== 'no_login') throw e; authMode = 'login'; toast(t('e_no_login')); return null; });
  try { invite = sessionStorage.getItem('of-inv') || ''; } catch {}
  await pending(); await render(); sync(); feiern(!api.demo); setInterval(() => aktuell().catch(console.error), 6e5); if (!api.demo && !NATIVE && !stand()) appMerken().catch(console.error);
  onOpen(u => { if (location.hash === u) render(); else location.hash = u; });
} catch (e) { console.error(e); if ($('#boot')) $('#boot').textContent = t(e.code === 'offline' ? 'e_offline' : 'e_'); }
