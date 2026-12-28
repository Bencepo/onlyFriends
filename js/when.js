// Datum und Uhrzeit im App-Stil: erst den Tag antippen, dann die Uhrzeit. Der Stand steht im Element selbst (data-*),
// damit stilles Nachladen der Seite nichts verliert. Das Ergebnis steht im versteckten Feld #n-s als "JJJJ-MM-TTTHH:MM".
import { t, lang } from './i18n.js';
const two = n => String(n).padStart(2, '0'), loc = () => lang === 'de' ? 'de-DE' : 'en-GB';
const key = d => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
const fmt = (d, o) => new Intl.DateTimeFormat(loc(), o).format(d), arrow = d => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="${d}"/></svg>`;
const start = k => new Date(k + 'T00:00'), HOUR = 36e5;
const ok = (s, now, h, m) => new Date(`${s.day}T${two(h)}:${two(m)}`).getTime() >= now + HOUR - 6e4 || s.old === `${s.day}T${two(h)}:${two(m)}`;
const mins = s => [...new Set([0, 15, 30, 45, ...(s.old ? [+s.old.slice(14, 16)] : [])])].sort((a, b) => a - b);

function inner(s, now) {
  const tab = (k, text, on, icon) => `<button type="button" class="${s.tab === k ? 'on' : ''}" aria-pressed="${s.tab === k}" data-do="when" data-tab="${k}" ${k === 'time' && !s.day ? 'disabled' : ''}>${arrow(icon)}<span>${on ? text : t('w_' + k)}</span></button>`;
  const head = `<div class="w-tabs">${tab('day', s.day && fmt(start(s.day), { weekday: 'short', day: 'numeric', month: 'short' }), s.day, 'M5 5h14v15H5zM5 9h14M9 3v4M15 3v4')}${tab('time', `${two(s.h)}:${two(s.m)}`, s.h !== '', 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 2')}</div>`;
  if (s.tab === 'time') {
    return `${head}<p class="w-title">${t('w_hour')}</p><div class="w-hours">${Array.from({ length: 24 }, (_, h) => `<button type="button" data-do="when" data-h="${h}" aria-label="${h}:00" aria-pressed="${s.h !== '' && +s.h === h}" ${mins(s).some(m => ok(s, now, h, m)) ? '' : 'disabled'}>${h}</button>`).join('')}</div>
    ${s.h === '' ? '' : `<p class="w-title">${t('w_min')}</p><div class="w-mins">${mins(s).map(m => `<button type="button" data-do="when" data-m="${m}" aria-pressed="${+s.m === m}" ${ok(s, now, +s.h, m) ? '' : 'disabled'}>${two(s.h)}:${two(m)}</button>`).join('')}</div>`}`;
  }
  const first = start(s.month + '-01'), from = start(key(new Date(now))), to = new Date(now + 60 * 24 * HOUR), days = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate(), lead = (first.getDay() + 6) % 7;
  // Ganz vergangene Wochen weglassen
  const same = first.getMonth() === from.getMonth() && first.getFullYear() === from.getFullYear(), skip = same ? Math.max(0, from.getDate() - 1 - (from.getDay() + 6) % 7) : 0, gap = skip ? 0 : lead;
  const move = (n, d, label) => { const x = new Date(first.getFullYear(), first.getMonth() + n, 1), off = n < 0 ? first <= from : x > to; return `<button type="button" class="w-go" data-do="when" data-month="${key(x).slice(0, 7)}" aria-label="${t(label)}" ${off ? 'disabled' : ''}>${arrow(d)}</button>`; };
  const cell = i => { const d = new Date(first.getFullYear(), first.getMonth(), i + 1), k = key(d); return `<button type="button" data-do="when" data-day="${k}" class="${k === key(from) ? 'today' : ''}" aria-label="${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}" aria-pressed="${k === s.day}" ${(d < from || d > to) && k !== s.old?.slice(0, 10) ? 'disabled' : ''}>${i + 1}</button>`; };
  return `${head}<div class="w-month">${move(-1, 'M15 5l-7 7 7 7', 'w_prev')}<b aria-live="polite">${fmt(first, { month: 'long', year: 'numeric' })}</b>${move(1, 'M9 5l7 7-7 7', 'w_next')}</div>
  <div class="w-days">${Array.from({ length: 7 }, (_, i) => `<i aria-hidden="true">${fmt(new Date(2024, 0, i + 1), { weekday: 'short' }).slice(0, 2)}</i>`).join('')}${'<span></span>'.repeat(gap)}${Array.from({ length: days - skip }, (_, i) => cell(i + skip)).join('')}</div>`;
}
const attrs = s => Object.entries(s).map(([k, v]) => `data-${k}="${v}"`).join(' ');
// value = Vorauswahl, old = bisheriger Beginn beim Bearbeiten (bleibt immer waehlbar)
export function picker(value, now, old = value) {
  const s = { day: value.slice(0, 10), h: value ? +value.slice(11, 13) : '', m: value ? +value.slice(14, 16) : 0, old, tab: 'day', month: value.slice(0, 7) || key(new Date(now)).slice(0, 7) };
  // Am Monatsende ist der laufende Monat fast leer: gleich den naechsten zeigen
  if (!value && new Date(now + 3 * 24 * HOUR).getMonth() !== new Date(now).getMonth()) s.month = key(new Date(now + 3 * 24 * HOUR)).slice(0, 7);
  return `<div class="f" role="group" aria-label="${t('c_when')}"><b>${t('c_when')}</b><div class="when" ${attrs(s)}>${inner(s, now)}</div><input type="hidden" id="n-s" name="starts" value="${value}"></div>`;
}
export function tap(d, now) {
  const el = document.querySelector('.when'), s = { ...el.dataset };
  if (d.tab) s.tab = d.tab;
  if (d.month) s.month = d.month;
  if (d.day) { s.day = d.day; s.tab = 'time'; if (s.h !== '' && !ok(s, now, +s.h, +s.m)) s.h = ''; }
  if (d.h) { s.h = d.h; if (!ok(s, now, +s.h, +s.m)) s.m = mins(s).find(m => ok(s, now, +s.h, m)) ?? 0; }
  if (d.m) s.m = d.m;
  Object.assign(el.dataset, s); el.innerHTML = inner(s, now);
  document.querySelector('#n-s').value = s.day && s.h !== '' ? `${s.day}T${two(s.h)}:${two(s.m)}` : '';
  el.querySelector(d.day ? '[data-tab=time]' : `[data-do=when]${Object.entries(d).filter(([k]) => k !== 'do').map(([k, v]) => `[data-${k}="${v}"]`).join('')}`)?.focus({ preventScroll: true });
}
