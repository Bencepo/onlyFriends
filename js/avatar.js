// Avatar-Baukasten: Logo-Kopf + Figur + Farbe + Extras. Code z. B. "frosch-4-krone-nerd-anker", 0 = nichts.
// Unbekannte Teile werden ignoriert, deshalb ist jeder Code ungefaehrlich.
const K = '#17131a', W = '#ffffff';
export const FARBEN = ['#9fb4ff', '#ffd21f', '#ff6a4d', '#ffb3d1', '#8ee6b0', '#b79bff', '#ff9a3d', '#5fd8e8'];
const p = (d, f = 'none', x = '') => `<path d="${d}" fill="${f}" ${x}/>`, c = (x, y, r, f, a = '') => `<circle cx="${x}" cy="${y}" r="${r}" fill="${f}" ${a}/>`, two = (x, y, r, f, a) => c(-x, y, r, f, a) + c(x, y, r, f, a), no = 'stroke="none"';
const stern = r => 'M' + Array.from({ length: 10 }, (_, i) => { const a = i * Math.PI / 5 - Math.PI / 2, q = i % 2 ? r * .5 : r; return `${(q * Math.cos(a)).toFixed(1)} ${(q * Math.sin(a)).toFixed(1)}`; }).join('L') + 'Z';
// b hinter dem Kopf, s davor (beides auch im Umriss), m nur in Farbe, mund ersetzt das Laecheln, auge = [Abstand, Hoehe], f = Startfarbe
export const FIGUREN = {
  maus: { n: ['Maus', 'Mouse'], f: 0, b: k => two(39, -37, 21, k) + two(39, -37, 10, W, no + ' opacity=".55"') },
  baer: { n: ['Bär', 'Bear'], f: 6, b: k => two(35, -38, 16, k), m: () => `<ellipse cy="13" rx="19" ry="15" fill="${W}" stroke-width="4"/>` + p('M-5 4H5L0 10Z', K, 'stroke-width="3"'), mund: 'M-8 16Q0 23 8 16' },
  fuchs: { n: ['Fuchs', 'Fox'], f: 2, b: k => p('M-46-10L-47-66L-6-46M46-10L47-66L6-46', k), m: () => p('M-46 4Q-22 2 0 18Q22 2 46 4C44 30 26 46 0 46C-26 46-44 30-46 4Z', W, 'stroke-width="4"') + p('M-6 14H6L0 21Z', K, 'stroke-width="3"'), mund: 'M-10 28Q0 36 10 28' },
  hase: { n: ['Hase', 'Bunny'], f: 3, b: k => p('M-10-42C-14-86-38-86-36-54C-35-44-30-38-26-34M10-42C14-86 38-86 36-54C35-44 30-38 26-34', k) + p('M-19-48C-21-70-29-70-28-52M19-48C21-70 29-70 28-52', 'none', 'stroke-width="4"'), m: () => p('M-6 20H6V31H-6ZM0 20V31', W, 'stroke-width="3.5"') + p('M-5 3H5L0 9Z', K, 'stroke-width="3"') },
  katze: { n: ['Katze', 'Cat'], f: 5, b: k => p('M-45-14L-44-62L-10-46M45-14L44-62L10-46', k), m: () => p('M-32 8L-52 4M-32 15L-52 18M32 8L52 4M32 15L52 18', 'none', 'stroke-width="3.5"') + p('M-5 4H5L0 10Z', K, 'stroke-width="3"'), mund: 'M-16 14Q-8 24 0 13Q8 24 16 14' },
  frosch: { n: ['Frosch', 'Frog'], f: 4, b: () => '', s: k => two(24, -40, 20, k) + two(24, -41, 11, W, 'stroke-width="4"'), auge: [24, -41], mund: 'M-32 4Q0 34 32 4', m: () => two(33, -6, 6, '#ff8fa8', no) },
  ente: { n: ['Ente', 'Duck'], f: 1, b: () => p('M0-46Q-14-62-6-72M0-46Q2-64 14-68'), m: () => p('M-24 12Q0-6 24 12Q20 26 0 26Q-20 26-24 12Z', '#ff8a1f') + p('M-22 13Q0 19 22 13', 'none', 'stroke-width="4"'), mund: '' },
  pinguin: { n: ['Pinguin', 'Penguin'], f: 7, b: () => '', m: () => p('M0-20C-14-38-38-28-36-2C-34 26-18 40 0 40C18 40 34 26 36-2C38-28 14-38 0-20Z', W, 'stroke-width="4"') + p('M-10 5H10L0 17Z', '#ff8a1f', 'stroke-width="4"'), mund: 'M-9 25Q0 31 9 25' },
  eule: { n: ['Eule', 'Owl'], f: 0, b: k => p('M-42-24L-46-64L-14-46M42-24L46-64L14-46', k), m: () => two(17, -9, 16, W, 'stroke-width="4.5"') + p('M-7 6H7L0 18Z', '#ff8a1f', 'stroke-width="4"'), mund: 'M-14 27q7 7 14 0q7 7 14 0' },
  schwein: { n: ['Schwein', 'Pig'], f: 3, b: k => p('M-44-20L-48-56Q-28-58-14-46M44-20L48-56Q28-58 14-46', k), m: k => `<ellipse cy="9" rx="18" ry="12" fill="${k}" stroke-width="5"/>` + two(6, 9, 3, K, no), mund: 'M-12 28Q0 36 12 28' },
  krake: { n: ['Krake', 'Octopus'], f: 5, r: 42, b: k => [-43, -15, 15, 43].map(x => c(x, x * x > 900 ? 33 : 41, 12, k)).join(''), m: () => two(33, 8, 6, '#ff6a9e', no) + two(30, -30, 4, W, no), mund: 'M-6 14a6 7 0 1 0 12 0a6 7 0 1 0-12 0' },
  spiegelei: { n: ['Spiegelei', 'Fried egg'], f: 1, r: 37, b: () => p('M-8-62C16-72 26-52 44-46C64-38 60-14 58 2C60 26 50 34 34 44C14 58-8 48-26 50C-52 52-60 30-58 12C-64-8-60-28-46-40C-34-50-28-56-8-62Z', W), m: () => p('M-24-26Q-14-34-4-34', 'none', `stroke="${W}" stroke-width="5"`) },
  kaktus: { n: ['Kaktus', 'Cactus'], f: 4, b: () => p('M-46-12L-60-16M-49 8L-62 10M-40-30L-52-40M46-12L60-16M49 8L62 10M40-30L52-40M-40 28L-51 36M40 28L51 36', 'none', 'stroke-width="5"'), s: () => [0, 72, 144, 216, 288].map(a => `<circle cx="0" cy="-10" r="8" fill="#ff77b7" stroke-width="4" transform="translate(0 -52) rotate(${a})"/>`).join('') + c(0, -52, 6, '#ffd21f', 'stroke-width="4"') },
  donut: { n: ['Donut', 'Donut'], f: 3, kopf: '#e3aa6b', b: () => '', m: k => p('M0-41C22-42 42-24 40-2C44 12 34 16 32 26C26 40 14 32 4 39C-8 46-14 34-24 34C-38 30-34 14-41 4C-44-22-24-42 0-41Z', k, 'stroke-width="4"') + [[-28, -20, 30, 1], [-8, -33, -20, 7], [14, -31, 50, 4], [31, -12, 80, 1], [-33, 6, 100, 7], [31, 12, 10, 2], [-20, 27, 40, 4]].map(([x, y, a, i]) => `<path d="M-4 0H4" stroke="${FARBEN[i]}" stroke-width="5" transform="translate(${x} ${y}) rotate(${a})"/>`).join('') },
  pilz: { n: ['Pilz', 'Mushroom'], f: 2, kopf: '#fff1d6', b: () => '', s: k => p('M-61-22C-58-90 58-90 61-22Q0-40-61-22Z', k), m: () => c(-30, -46, 8, W, no) + c(4, -58, 10, W, no) + c(36, -42, 7, W, no) },
  alien: { n: ['Alien', 'Alien'], f: 4, b: k => p('M-18-44L-30-66M18-44L30-66') + two(30, -68, 7, k), m: () => c(0, -27, 9, W, 'stroke-width="4"') + c(0, -27, 4, K, no) },
};
export const KOPF = {
  krone: { n: ['Krone', 'Crown'], s: p('M-27-37L-34-67L-15-53L0-74L15-53L34-67L27-37Q0-44-27-37Z', '#ffd21f') + c(0, -50, 4, '#ff6a4d', no) },
  partyhut: { n: ['Partyhut', 'Party hat'], s: p('M-30-36L2-73L32-34Q0-46-30-36Z', '#ff77b7') + p('M-14-52L13-59', 'none', `stroke="${W}" stroke-width="5"`) + c(2, -74, 6, '#ffd21f', 'stroke-width="4"') },
  muetze: { n: ['Mütze', 'Beanie'], s: p('M-45-28C-44-74 44-74 45-28Z', '#2b3bff') + `<rect x="-50" y="-36" width="100" height="15" rx="7.5" fill="${W}" stroke-width="5"/>` + c(0, -66, 9, W, 'stroke-width="5"') },
  zylinder: { n: ['Zylinder', 'Top hat'], s: `<rect x="-24" y="-75" width="48" height="38" rx="4" fill="#4a4358"/><path d="M-24-48H24" stroke="#ff6a4d" stroke-width="8"/><rect x="-40" y="-42" width="80" height="10" rx="5" fill="#4a4358" stroke-width="5"/>` },
  cowboy: { n: ['Cowboyhut', 'Cowboy hat'], s: p('M-60-42Q-42-26 0-28Q42-26 60-42Q44-40 29-42L22-70Q10-64 0-68Q-10-64-22-70L-29-42Q-44-40-60-42Z', '#c07a42') + p('M-27-45Q0-38 27-45', 'none', 'stroke="#ffe08a" stroke-width="6"') },
  propeller: { n: ['Propellerkappe', 'Propeller cap'], s: p('M-38-29C-36-66 36-66 38-29Q0-42-38-29Z', '#ff6a4d') + p('M-14-36Q-14-54 0-56Q14-54 14-36Q0-39-14-36Z', '#ffd21f', 'stroke-width="4"') + p('M0-56V-66') + `<ellipse cx="-16" cy="-69" rx="16" ry="5.5" fill="#5fd8e8" stroke-width="4"/><ellipse cx="16" cy="-69" rx="16" ry="5.5" fill="#5fd8e8" stroke-width="4"/>` },
  blume: { n: ['Blume', 'Flower'], s: `<g transform="translate(31 -37)">${[0, 72, 144, 216, 288].map(a => `<circle cy="-11" r="9" fill="${W}" stroke-width="4" transform="rotate(${a})"/>`).join('')}<circle r="7" fill="#ffd21f" stroke-width="4"/></g>` },
  kopfhoerer: { n: ['Kopfhörer', 'Headphones'], s: p('M-50-8C-54-74 54-74 50-8', 'none', 'stroke-width="11"') + [-61, 43].map(x => `<rect x="${x}" y="-22" width="18" height="36" rx="8" fill="#ff6a4d" stroke-width="5"/>`).join('') },
};
// Hoehe 0 = Augenhoehe, Augen bei -17 und 17
export const GESICHT = {
  nerd: { n: ['Nerdbrille', 'Nerd glasses'], s: two(17, 0, 14, 'none', 'stroke-width="6"') + p('M-3-2Q0-5 3-2', 'none', 'stroke-width="6"') },
  sonne: { n: ['Sonnenbrille', 'Shades'], s: p('M-34-9H34M-33-8H-4Q-4 12-18 12T-33-8ZM33-8H4Q4 12 18 12T33-8Z', K, 'stroke-width="5"') + p('M-27-2L-21 5M11-2L17 5', 'none', `stroke="${W}" stroke-width="3.5"`) },
  stern: { n: ['Sternbrille', 'Star glasses'], s: [-18, 18].map(x => `<path d="${stern(19)}" fill="#ffd21f" stroke-width="4.5" transform="translate(${x} 1)"/>` + c(x, 1, 5, K, no)).join('') },
  monokel: { n: ['Monokel', 'Monocle'], s: c(17, 0, 15, 'none', 'stroke="#c98a00" stroke-width="5"') + p('M31 5Q38 18 32 32', 'none', 'stroke="#c98a00" stroke-width="3"') },
  klappe: { n: ['Augenklappe', 'Eye patch'], s: p('M-41-25L47-2', 'none', 'stroke-width="5"') + p('M3-11L33-4Q32 14 18 14Q4 12 3-11Z', K, 'stroke-width="4"') },
  bart: { n: ['Schnurrbart', 'Moustache'], s: p('M0 14C-7 5-24 8-33 22C-21 27-6 27 0 20C6 27 21 27 33 22C24 8 7 5 0 14Z', '#4a2c1a', 'stroke-width="4"') },
  nase: { n: ['Clownsnase', 'Clown nose'], s: c(0, 14, 10, '#ff3b30', 'stroke-width="5"') + p('M-4 10Q-2 8 1 8', 'none', `stroke="${W}" stroke-width="3"`) },
  kaugummi: { n: ['Kaugummi', 'Bubble gum'], s: c(4, 28, 16, '#ff77b7', 'stroke-width="5"') + p('M-5 24Q-3 17 4 17', 'none', `stroke="${W}" stroke-width="4"`) },
};
export const TATTOO = {
  anker: { n: ['Anker', 'Anchor'], s: p('M0-8V10M-5-3H5M-9 3Q-7 10 0 10Q7 10 9 3') + c(0, -11, 3, 'none') },
  blitz: { n: ['Blitz', 'Lightning'], s: p('M3-13L-8 2H-1L-4 13L8-3H1Z', '#fff04a') },
  stern: { n: ['Stern', 'Star'], s: p(stern(12), W) },
  mama: { n: ['Mama-Herz', 'Mum heart'], s: p('M0 11C-17-1-11-15 0-6C11-15 17-1 0 11Z', '#ff3b5c') + p('M-13 0H13', 'none', `stroke="${K}" stroke-width="8"`) + p('M-12 0H12', 'none', `stroke="${W}" stroke-width="4"`) },
  kaese: { n: ['Käse', 'Cheese'], s: p('M-12 3L10-9V9H-12Z', '#ffd21f') + c(-3, 4, 1.8, K, no) + c(5, 0, 2, K, no) },
  logo: { n: ['Former Strangers', 'Former Strangers'], s: c(-4, 0, 8, '#9fb4ff') + c(4, 0, 8, '#ffd21f') },
};
export const TEILE = [FIGUREN, FARBEN, KOPF, GESICHT, TATTOO];
export const lies = s => { const a = String(s || '').split('-'); return [Object.hasOwn(FIGUREN, a[0]) ? a[0] : 'maus', FARBEN[a[1]] ? +a[1] : 0, ...[KOPF, GESICHT, TATTOO].map((o, i) => Object.hasOwn(o, a[i + 2]) ? a[i + 2] : '0')]; };
export function avatar(code, open = false, cls = 'fig') {
  const [f, n, h, g, t] = lies(code), F = FIGUREN[f], k = FARBEN[n], [ex, ey] = F.auge ?? [17, -9], frosch = f === 'frosch';
  const dash = s => s.replace(/<(?:circle|ellipse|path)[^>]*stroke="none"[^>]*>/g, '').replace(/fill="(?!none)[^"]*"/g, `fill="${W}" stroke-dasharray="10 11"`);
  const mund = F.mund ?? (t !== '0' ? 'M-29 11Q-13 32 5 14' : 'M-23 11Q0 35 23 11');
  const back = F.b(k), front = F.s?.(k) ?? '', eyes = two(ex, ey, 7, K);
  return `<svg class="${cls}" viewBox="-64 -80 128 136" aria-hidden="true"><g stroke="${K}" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">${open
    ? `${dash(back)}<circle r="${F.r ?? 48}" fill="${W}" stroke-dasharray="11 12.6"/>${dash(front)}<g stroke="none">${eyes}</g>`
    : `${back}<circle r="${F.r ?? 48}" fill="${F.kopf ?? k}"/>${F.m && !['pilz', 'spiegelei'].includes(f) ? F.m(k) : ''}${mund ? p(mund) : ''}${front}${['pilz', 'spiegelei'].includes(f) ? F.m(k) : ''}<g stroke="none">${eyes}</g>${t !== '0' ? `<g transform="translate(${F.r < 45 ? "20 15" : "26 17"})" stroke-width="3">${TATTOO[t].s}</g>` : ''}${h !== '0' ? `<g ${f === 'pilz' ? 'transform="translate(0 -40) scale(.62)"' : frosch ? 'transform="translate(0 -29) scale(.62)"' : ''}>${KOPF[h].s}</g>` : ''}${g !== '0' ? `<g transform="translate(0 ${['bart', 'nase', 'kaugummi'].includes(g) ? -9 : ey})${frosch && !['bart', 'nase', 'kaugummi'].includes(g) ? ' scale(1.35 1)' : ''}">${GESICHT[g].s}</g>` : ''}`}</g></svg>`;
}
// frei(i, k): darf dieses Teil an Stelle i dabei sein?
export const zufall = (frei = () => true) => { const r = a => a[Math.random() * a.length | 0], m = (o, i, p) => { const a = Object.keys(o).filter(k => frei(i, k)); return a.length && Math.random() < p ? r(a) : '0'; };
  return [r(Object.keys(FIGUREN)), Math.random() * FARBEN.length | 0, m(KOPF, 2, .6), m(GESICHT, 3, .6), m(TATTOO, 4, .4)].join('-'); };
