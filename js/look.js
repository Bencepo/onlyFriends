// Zwei Looks: "maus" (Standard) und "feuer". Die Wahl gilt pro Gerät.
import art from './art.js';
export const LOOKS = { maus: ['Mäusebande', 'Mice', '#2b3bff'], feuer: ['Lagerfeuer', 'Campfire', '#1f6f78'] };
let saved = null; try { saved = localStorage.getItem('of-look'); } catch {}
export let look = saved in LOOKS ? saved : 'maus';
export function setLook(l) {
  look = l; try { localStorage.setItem('of-look', l); } catch {}
  document.documentElement.dataset.look = l;
  const f = l === 'maus' ? 'icon' : 'icon-feuer', set = (s, a, v) => document.querySelector(s)?.setAttribute(a, v);
  set('meta[name=theme-color]', 'content', LOOKS[l][2]); set('link[rel=icon]', 'href', f + '.svg'); set('link[rel=apple-touch-icon]', 'href', f + '.png');
}
document.body.insertAdjacentHTML('afterbegin', `<svg width="0" height="0" style="position:absolute" aria-hidden="true">${art}</svg>`);
setLook(look);
const use = (id, vb, c) => `<svg class="${c}" viewBox="${vb}" aria-hidden="true"><use href="#${id}"/></svg>`;
export const fig = (i, l = look) => use(l + i % 5, l === 'maus' ? '0 0 140 164' : '0 0 148 186', 'fig');
export const figOf = id => fig([...String(id)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) >>> 0, 7));
export const head = () => use(...(look === 'maus' ? ['maus2', '0 0 140 164'] : ['feuer0', '0 0 148 186']), 'head');
export const scene = (l = look) => use(l + 'Scene', '0 0 390 298', 'scene');
