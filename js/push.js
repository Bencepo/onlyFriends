// Benachrichtigungen auf diesem Geraet
const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
const works = 'serviceWorker' in navigator && 'PushManager' in window && 'Notification' in window;
const bytes = s => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0));
const sub = async () => (await (await navigator.serviceWorker.getRegistration())?.pushManager.getSubscription()) ?? null;
let lastSent = '';
// on | off | denied | install (iPhone: erst zum Home-Bildschirm) | none
export async function pushState() {
  if (!works) return ios ? 'install' : 'none';
  if (Notification.permission === 'denied') return 'denied';
  return Notification.permission === 'granted' && await sub() ? 'on' : 'off';
}
async function register(api, lang, s) {
  const j = s.toJSON(), key = j.endpoint + lang; if (key === lastSent) return;
  await api.rpc('push_on', { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, lang }); lastSent = key;
}
export async function pushOn(api, lang) {
  if (await Notification.requestPermission() !== 'granted') return false;
  await navigator.serviceWorker.register('sw.js'); const reg = await navigator.serviceWorker.ready, key = await api.rpc('push_key');
  if (!key) throw new Error('kein Schluessel');
  await register(api, lang, await reg.pushManager.getSubscription() ?? await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: bytes(key) }));
  return true;
}
export async function pushOff(api) {
  const s = works && await sub(); lastSent = ''; if (!s) return;
  await api.rpc('push_off', { endpoint: s.endpoint }).catch(() => {}); await s.unsubscribe();
}
// Beim Start abgleichen, falls der Browser die Adresse erneuert hat oder die Sprache gewechselt wurde
export async function pushSync(api, lang) { if (works && Notification.permission === 'granted') { const s = await sub(); if (s) await register(api, lang, s); } }
export const onOpen = f => works && navigator.serviceWorker.addEventListener('message', e => e.data?.go && f(e.data.go));
