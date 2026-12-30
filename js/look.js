// Looks: "maus" ist Standard. Die Wahl gilt pro Geraet. Reihenfolge = Anzeige.
import art from './art.js';
export const LOOKS = { maus: ['Mäusebande', 'Mice', '#2f3c86'], feuer: ['Lagerfeuer', 'Campfire', '#2f5f64'], kritzel: ['Kritzel', 'Doodles', '#51438f'], plakat: ['Nachtplakat', 'Night poster', '#221a35'], mosh: ['Moshpit', 'Mosh pit', '#623f68'] };
let saved = null; try { saved = localStorage.getItem('of-look'); } catch {}
export let look = saved in LOOKS ? saved : 'maus';
export function setLook(l) {
  look = l; try { localStorage.setItem('of-look', l); } catch {}
  document.documentElement.dataset.look = l;
  const f = l === 'maus' ? 'icon' : 'icon-' + l, set = (s, a, v) => document.querySelector(s)?.setAttribute(a, v);
  set('meta[name=theme-color]', 'content', getComputedStyle(document.documentElement).getPropertyValue('--bg').trim() || LOOKS[l][2]); set('link[rel=icon]', 'href', f + '.svg'); set('link[rel=apple-touch-icon]', 'href', f + '.png');
}
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${art}</svg>`);
setLook(look);
matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => setLook(look));
const use = (id, vb, c) => `<svg class="${c}" viewBox="${vb}" aria-hidden="true"><use href="#${id}"/></svg>`;
// Avatar = ein Kreis aus dem Logo mit Kostuem; open = noch fremd, also nicht ausgemalt
export const fig = (i, open = false) => use(look + i % 5 + (open ? 'o' : ''), '0 0 128 136', 'fig');
export const figOf = id => fig([...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7));
export const head = () => use(look + 'Logo', '0 0 276 158', 'head');
// Zeichen aus dem Logo: drei Kreise, im mittleren ein Symbol (24er-Raster)
export const duo = (inner, c = '') => `<svg class="duo ${c}" viewBox="0 0 112 84" aria-hidden="true"><g stroke="#17131a" stroke-width="4.5"><circle cx="28" cy="47" r="25" fill="var(--c0)"/><circle cx="84" cy="47" r="25" fill="var(--c1)"/><circle cx="56" cy="42" r="32" fill="var(--c2)"/></g><svg class="sym" x="39" y="25" width="34" height="34" viewBox="0 0 24 24">${inner}</svg></svg>`;
// Leerer Zustand: drei, die sich noch nicht getroffen haben
export const apart = () => `<svg class="apart" viewBox="0 0 300 92" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-dasharray="9 11">${[46, 150, 254].map(x => `<circle cx="${x}" cy="46" r="40"/>`).join('')}</g><g fill="currentColor">${[46, 150, 254].map(x => `<circle cx="${x - 11}" cy="40" r="5"/><circle cx="${x + 11}" cy="40" r="5"/>`).join('')}</g></svg>`;
export const scene = (l = look) => use(l + 'Scene', '0 0 390 298', 'scene');
