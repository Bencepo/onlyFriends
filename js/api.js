import { SUPABASE_URL as URL_, SUPABASE_KEY as KEY } from './config.js';
export const isDemo = !URL_ || !KEY || new URLSearchParams(location.search).has('demo'); // ?demo zeigt die Demo
import { ApiError } from './api-error.js';

function server() {
  const K = 'of-session'; let s = null;
  try { s = JSON.parse(localStorage.getItem(K)); } catch {}
  const keep = x => { s = x && { access: x.access_token, refresh: x.refresh_token, until: Date.now() + (x.expires_in - 60) * 1000 };
    try { s ? localStorage.setItem(K, JSON.stringify(s)) : localStorage.removeItem(K); } catch {} };
  const post = async (path, body, auth) => {
    let r; try { r = await fetch(URL_.replace(/\/$/, '') + path, { method: 'POST', body: JSON.stringify(body),
      headers: { apikey: KEY, 'Content-Type': 'application/json', ...(auth && { Authorization: 'Bearer ' + auth }) } }); }
    catch { throw new ApiError('offline'); }
    const text = await r.text(); let j = null; try { j = text ? JSON.parse(text) : null; } catch {}
    return { ok: r.ok, status: r.status, j };
  };
  let refreshing = null;
  const token = () => {
    if (!s) throw new ApiError('no_login');
    if (Date.now() < s.until) return s.access;
    return refreshing ??= post('/auth/v1/token?grant_type=refresh_token', { refresh_token: s.refresh }).then(r => {
      if (!r.ok) { if (r.status < 500) keep(null); throw new ApiError(r.status < 500 ? 'no_login' : 'offline'); }
      keep(r.j); return s.access;
    }).finally(() => { refreshing = null; });
  };
  return {
    loggedIn: () => !!s, now: () => Date.now(),
    async rpc(fn, args = {}) {
      const r = await post('/rest/v1/rpc/' + fn, args, await token());
      if (r.status === 401) { keep(null); throw new ApiError('no_login'); }
      if (!r.ok) throw new ApiError(r.j?.message ?? '');
      return r.j;
    },
    async open(fn, args) { const r = await post('/rest/v1/rpc/' + fn, args); if (!r.ok) throw new ApiError(r.j?.message ?? ''); return r.j; },
    async login(email, password) {
      const r = await post('/auth/v1/token?grant_type=password', { email, password });
      if (!r.ok) throw new ApiError(r.status < 500 ? 'bad_login' : ''); keep(r.j);
    },
    async signup(email, password) {
      const r = await post('/auth/v1/signup', { email, password });
      if (!r.ok) throw new ApiError(r.j?.error_code === 'user_already_exists' ? 'exists' : '');
      if (!r.j?.access_token) throw new ApiError('confirm_on'); keep(r.j);
    },
    logout() { keep(null); },
  };
}
export const api = isDemo ? await import('./demo.js').then(m => m.start()) : server();
