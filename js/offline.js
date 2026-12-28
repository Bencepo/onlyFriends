// Ohne Netz: die eigenen kommenden Treffen (mit Ort und Zeit) bleiben auf dem Geraet lesbar, dazu die App selbst.
const K = 'fs-offline', lies = () => { try { return JSON.parse(localStorage.getItem(K)) || {}; } catch { return {}; } };
const schreib = s => { try { localStorage.setItem(K, JSON.stringify(s)); } catch {} };
export const vergiss = () => { try { localStorage.removeItem(K); } catch {} };
let seit = 0; // Zeitpunkt des gezeigten Stands, 0 = frisch vom Server
export const stand = () => seit;
const meins = e => e.me && !e.me.left && ['open', 'on'].includes(e.status) && new Date(e.ends) > Date.now() - 36e5;
// Namen der anderen bleiben auf dem Server
const knapp = ({ people, welcome, ...e }) => e;

export function merker(api) {
  const rpc = api.rpc, raus = api.logout; let laeuft = false;
  const vorladen = async () => {
    if (laeuft) return; laeuft = true;
    try { for (const c of (lies().feed ?? []).slice(0, 10)) {
      const alt = lies().ev?.[c.id]; if (alt && alt.karte === JSON.stringify(c) && Date.now() - alt.at < 6e5) continue;
      const e = await rpc('event_detail', { event: c.id }), s = lies(); (s.ev ??= {})[c.id] = { at: Date.now(), karte: JSON.stringify(c), e: knapp(e) };
      // Die Begruessung liefert der Server nur einmal: bis zum Oeffnen aufheben
      if (e.welcome) (s.gruss ??= {})[c.id] = e.welcome; schreib(s);
    } } catch {} finally { laeuft = false; }
  };
  api.logout = () => { vergiss(); raus(); };
  api.rpc = async (fn, a = {}) => {
    try {
      const r = await rpc(fn, a); seit = 0;
      if (fn === 'me') schreib({ ...(lies().me && r?.id !== lies().me.id ? {} : lies()), me: r });
      if (fn === 'feed') { const s = lies(), feed = r.filter(meins), da = new Set(feed.map(e => e.id)), nur = o => Object.fromEntries(Object.entries(o ?? {}).filter(([k]) => da.has(k))); schreib({ ...s, at: Date.now(), feed, ev: nur(s.ev), gruss: nur(s.gruss) }); vorladen(); }
      if (fn === 'event_detail') { const s = lies(), g = s.gruss?.[a.event]; if (g) { r.welcome ??= g; delete s.gruss[a.event]; } // Gerade zugesagt oder angelegt: gleich merken, nicht erst mit der naechsten Liste
        s.feed = (s.feed ?? []).filter(x => x.id !== r.id); if (s.ev) delete s.ev[r.id]; if (meins(r)) { s.feed.push(knapp(r)); s.feed.sort((x, y) => new Date(x.starts) - new Date(y.starts)); (s.ev ??= {})[r.id] = { at: Date.now(), e: knapp(r) }; } schreib(s); }
      return r;
    } catch (e) {
      if (['no_login', 'banned'].includes(e.code)) vergiss();
      if (e.code !== 'offline') throw e;
      const s = lies(), r = fn === 'me' ? s.me : fn === 'feed' ? s.feed?.filter(meins) : fn === 'event_detail' ? s.ev?.[a.event]?.e : null;
      if (!r) throw e; seit = (fn === 'event_detail' && s.ev[a.event].at) || s.at || Date.now(); return r;
    }
  };
}
// Nach einem gelungenen Start alle Dateien dieser Version ablegen; sw.js liefert sie nur, wenn das Netz fehlt
export async function appMerken() {
  if (!('serviceWorker' in navigator) || !('caches' in window)) return;
  await navigator.serviceWorker.register('sw.js');
  const js = Object.values(JSON.parse(document.querySelector('script[type=importmap]').textContent).imports).filter(f => !f.includes('/demo.js')), css = document.querySelector('link[rel=stylesheet]').getAttribute('href');
  const name = 'fs-' + css.split('v=')[1]; if (await caches.has(name)) return;
  const da = performance.getEntriesByType('resource').map(e => e.name).filter(u => u.startsWith(new URL('vendor/', location.href.split(/[?#]/)[0]).href) && u.endsWith('.woff2'));
  const c = await caches.open(name);
  try { await c.addAll(['./', css, ...js, 'icon.png', 'manifest.webmanifest', ...da]); } catch (e) { await caches.delete(name); throw e; }
  for (const k of await caches.keys()) if (k.startsWith('fs-') && k !== name) await caches.delete(k);
}
