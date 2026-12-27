// Looks: "maus" ist Standard. Die Wahl gilt pro Geraet. Reihenfolge = Anzeige.
import art from './art.js';
export const LOOKS = { maus: ['Mäusebande', 'Mice', '#2b3bff'], feuer: ['Lagerfeuer', 'Campfire', '#1f6f78'], kritzel: ['Kritzel', 'Doodles', '#5a2fc8'], plakat: ['Nachtplakat', 'Night poster', '#1a1030'], mosh: ['Moshpit', 'Mosh pit', '#7b5cff'] };
const SIZE = { maus: '0 0 140 164', feuer: '0 0 148 186', kritzel: '0 0 140 208', plakat: '0 0 136 174', mosh: '0 0 164 204' };
// Weisse Figuren fehlen hier, sie saehen aus wie nicht ausgemalt
const COLORS = { maus: [4, 3, 0, 2], feuer: [1, 0, 2, 3, 4], kritzel: [3, 0, 4, 2], plakat: [1, 2, 3, 4], mosh: [0, 3, 2, 4] };
let saved = null; try { saved = localStorage.getItem('of-look'); } catch {}
export let look = saved in LOOKS ? saved : 'maus';
export function setLook(l) {
  look = l; try { localStorage.setItem('of-look', l); } catch {}
  document.documentElement.dataset.look = l;
  const f = l === 'maus' ? 'icon' : 'icon-' + l, set = (s, a, v) => document.querySelector(s)?.setAttribute(a, v);
  set('meta[name=theme-color]', 'content', LOOKS[l][2]); set('link[rel=icon]', 'href', f + '.svg'); set('link[rel=apple-touch-icon]', 'href', f + '.png');
}
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${art}</svg>`);
setLook(look);
const use = (id, vb, c) => `<svg class="${c}" viewBox="${vb}" aria-hidden="true"><use href="#${id}"/></svg>`;
// open = noch fremd, also nicht ausgemalt
export const fig = (i, open = false) => use(look + COLORS[look][i % COLORS[look].length] + (open ? 'o' : ''), SIZE[look], 'fig');
export const figOf = id => fig([...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7));
export const head = () => use(look + 'Logo', '0 0 228 176', 'head');
// Zeichen aus dem Logo: zwei Kreise, in der Mitte ein Symbol (24er-Raster)
export const duo = (inner, c = '') => `<svg class="duo ${c}" viewBox="0 0 112 84" aria-hidden="true"><circle cx="42" cy="42" r="38" fill="var(--c0)"/><circle cx="70" cy="42" r="38" fill="var(--c1)"/><path d="M56 6.7A38 38 0 0 1 56 77.3A38 38 0 0 1 56 6.7Z" fill="var(--c2)"/><g fill="none" stroke="#17131a" stroke-width="4.5"><circle cx="42" cy="42" r="38"/><circle cx="70" cy="42" r="38"/></g><svg class="sym" x="39" y="25" width="34" height="34" viewBox="0 0 24 24">${inner}</svg></svg>`;
// Leerer Zustand: zwei, die sich noch nicht getroffen haben
export const apart = () => `<svg class="apart" viewBox="0 0 240 108" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="5" stroke-linecap="round" stroke-dasharray="9 11"><circle cx="54" cy="54" r="48"/><circle cx="186" cy="54" r="48"/></g><g fill="currentColor"><circle cx="58" cy="46" r="5.5"/><circle cx="76" cy="46" r="5.5"/><circle cx="164" cy="46" r="5.5"/><circle cx="182" cy="46" r="5.5"/></g></svg>`;
export const scene = (l = look) => use(l + 'Scene', '0 0 390 298', 'scene');
