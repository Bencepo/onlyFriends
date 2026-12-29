// Sanfte Aenderungen: nur austauschen, was sich wirklich geaendert hat, statt die ganze Seite neu zu zeichnen.
const ruhig = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const key = n => n.nodeType !== 1 ? '' : n.dataset.key || n.id || (n.tagName === 'A' && n.getAttribute('href')) || '';
function patch(x, y, behalten) {
  if (x.nodeType !== 1) { if (x.data !== y.data) x.data = y.data; return; }
  if (x.isEqualNode(y) && !/^(INPUT|SELECT|TEXTAREA)$/.test(x.tagName)) return;
  for (const a of [...x.attributes]) if (!y.hasAttribute(a.name) && !(a.name === 'open' && x.tagName === 'DETAILS')) x.removeAttribute(a.name);
  for (const a of y.attributes) if (x.getAttribute(a.name) !== a.value) x.setAttribute(a.name, a.value);
  if (x.tagName !== 'TEXTAREA') kinder(x, y, behalten);
  // behalten = stilles Auffrischen: angefangene Eingaben bleiben stehen
  if (behalten || x === document.activeElement) return;
  if (x.tagName === 'INPUT') { x.checked = y.checked; if (!/checkbox|radio|file/.test(x.type)) x.value = y.value; }
  if (/^(SELECT|TEXTAREA)$/.test(x.tagName)) x.value = y.value;
}
function kinder(a, b, behalten) {
  const frei = new Set(a.childNodes); let stelle = a.firstChild;
  for (const y of [...b.childNodes]) {
    const k = key(y); let x = null; for (const n of frei) if (n.nodeName === y.nodeName && key(n) === k) { x = n; break; }
    if (x) { frei.delete(x); if (x === stelle) stelle = x.nextSibling; else a.insertBefore(x, stelle); patch(x, y, behalten); }
    else { a.insertBefore(y, stelle); if (y.nodeType === 1 && !ruhig()) y.animate?.([{ opacity: 0, transform: 'scale(.94)' }, { opacity: 1, transform: 'none' }], { duration: 260, easing: 'cubic-bezier(.3,1.3,.5,1)' }); }
  }
  for (const n of frei) n.remove();
}
export function morph(el, html, behalten) { const t = document.createElement('template'); t.innerHTML = html; kinder(el, t.content, behalten); }
// Seitenwechsel: tiefer hinein kommt von rechts, zurueck von links
export function rein(el, richtung) {
  if (ruhig() || !el.animate) return;
  el.animate([{ opacity: 0, transform: richtung ? `translateX(${richtung * 22}px)` : 'translateY(7px)' }, { opacity: 1, transform: 'none' }], { duration: 190, easing: 'cubic-bezier(.2,.8,.3,1)' });
}
