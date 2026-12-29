// Live-Signale ueber Supabase Realtime. Sie enthalten nie Inhalte, nur "etwas ist neu"; die App laedt dann mit den eigenen Rechten nach.
// Kanaele: "alle" (Treffen haben sich geaendert) und "p-<eigene id>" (neue Nachricht in einem meiner Chats).
export function live({ url, schluessel, token, id, signal, zustand }) {
  let ws = null, nr = 0, takt = null, warte = null, versuche = 0, offen = new Set(), antwort = true, tk = '', ende = false, laeuft = false;
  const kanaele = ['realtime:alle', 'realtime:p-' + id];
  const sende = (topic, event, payload, ref = String(++nr)) => { if (ws?.readyState === 1) ws.send(JSON.stringify({ topic, event, payload, ref, join_ref: topic === 'phoenix' ? null : topic })); };
  const zu = () => { clearInterval(takt); clearTimeout(warte); const w = ws; ws = null; if (w) { w.onclose = w.onmessage = w.onopen = null; w.close(); } offen = new Set(); zustand(false); };
  const spaeter = () => { zu(); if (ende || document.hidden) return; warte = setTimeout(auf, Math.min(60e3, 1000 * 2 ** versuche++) * (.7 + Math.random() * .6)); };
  async function auf() {
    if (ws || laeuft || ende || document.hidden) return; laeuft = true;
    try { tk = await token(); } catch (e) { laeuft = false; if (e.code === 'no_login') return; return spaeter(); } laeuft = false; if (ende || document.hidden) return;
    ws = new WebSocket(`${url.replace(/^http/, 'ws').replace(/\/$/, '')}/realtime/v1/websocket?apikey=${encodeURIComponent(schluessel)}&vsn=1.0.0`);
    ws.onopen = () => {
      antwort = true; for (const k of kanaele) sende(k, 'phx_join', { config: { broadcast: { ack: false, self: false }, presence: { enabled: false }, postgres_changes: [], private: true }, access_token: tk });
      takt = setInterval(async () => {
        if (!antwort) return spaeter(); antwort = false; sende('phoenix', 'heartbeat', {});
        const neu = await token().catch(() => tk); if (neu !== tk) { tk = neu; for (const k of kanaele) sende(k, 'access_token', { access_token: tk }); }
      }, 25e3);
    };
    ws.onmessage = ev => {
      let m; try { m = JSON.parse(ev.data); } catch { return; } antwort = true;
      if (m.event === 'phx_reply' && kanaele.includes(m.topic) && m.payload?.status === 'error' || ['phx_error', 'phx_close'].includes(m.event)) return spaeter();
      // Beim (Wieder-)Verbinden einmal alles nachholen
      if (m.event === 'phx_reply' && kanaele.includes(m.topic) && !offen.has(m.topic)) { offen.add(m.topic); if (offen.size === kanaele.length) { versuche = 0; zustand(true); signal('neu', {}); } }
      if (m.event === 'broadcast') signal(m.payload?.event, m.payload?.payload ?? {});
    };
    ws.onclose = spaeter;
  }
  const sicht = () => document.hidden ? zu() : (versuche = 0, auf()), netz = () => { versuche = 0; zu(); auf(); };
  document.addEventListener('visibilitychange', sicht); addEventListener('online', netz); auf();
  return () => { ende = true; zu(); document.removeEventListener('visibilitychange', sicht); removeEventListener('online', netz); };
}
// Neue App-Version? Liefert ihren Fingerabdruck, sonst ''. Jede Version wird hoechstens einmal nachgeladen.
const meine = document.querySelector('script[type=module]')?.src.split('v=')[1] ?? '';
export async function neueVersion() {
  try {
    const v = (await (await fetch('./', { cache: 'no-store' })).text()).match(/js\/app\.js\?v=([0-9a-f]+)"><\/script>/)?.[1];
    if (!v || v === meine || sessionStorage.getItem('fs-version') === v) return ''; return v;
  } catch { return ''; }
}
export const versionLaden = v => { try { sessionStorage.setItem('fs-version', v); } catch { return false; } location.reload(); return true; };
