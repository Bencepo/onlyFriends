// Benachrichtigungen, und ohne Netz die zuletzt gestartete Version der App (abgelegt von js/offline.js).
// Seiten kommen immer zuerst aus dem Netz, damit niemand auf einer alten Version haengen bleibt.
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
addEventListener('fetch', e => {
  const u = new URL(e.request.url); if (e.request.method !== 'GET' || u.origin !== location.origin || u.searchParams.has('demo') || u.pathname.includes('/pglite/')) return;
  if (e.request.mode === 'navigate') {
    if (u.pathname !== new URL(registration.scope).pathname) return;
    const netz = fetch(e.request), alt = () => caches.match(registration.scope);
    e.respondWith(Promise.race([netz, new Promise(r => setTimeout(r, 5000)).then(alt).then(r => r ?? netz)]).catch(async () => await alt() ?? Response.error()));
  } else e.respondWith(u.searchParams.has('v') ? caches.match(e.request).then(r => r ?? fetch(e.request)) : fetch(e.request).catch(async () => await caches.match(e.request) ?? Response.error()));
});
addEventListener('push', e => {
  let d = {}; try { d = e.data.json(); } catch {}
  e.waitUntil(registration.showNotification(d.title || 'Former Strangers', { body: d.body || '', icon: 'icon.png', tag: d.tag || undefined, data: { url: /^#[\w-]*$/.test(d.url) ? d.url : '#feed' } }));
});
addEventListener('notificationclick', e => {
  e.notification.close(); const url = new URL('./' + e.notification.data.url, registration.scope).href;
  e.waitUntil(clients.matchAll({ type: 'window', includeUncontrolled: true }).then(async l => {
    const w = l.find(c => c.url.startsWith(registration.scope) && !c.url.includes('?demo'));
    if (w) { await w.focus().catch(() => {}); w.postMessage({ go: e.notification.data.url }); } else await clients.openWindow(url);
  }));
});
