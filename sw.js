// Nur fuer Benachrichtigungen. Speichert keine Seiten zwischen.
addEventListener('install', () => skipWaiting());
addEventListener('activate', e => e.waitUntil(clients.claim()));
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
