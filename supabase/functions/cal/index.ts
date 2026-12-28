// Liefert eigene Treffen als Kalenderdatei. iPhones zeigen "Zum Kalender hinzufuegen" nur, wenn die Datei von einem Server kommt.
// ?k = geheimer Schluessel der Person (public.cal_key), ?e = ein Treffen, ohne e alle kommenden (Abo), ?l = Sprache
import postgres from 'npm:postgres@3.4.5';
import { kalender } from './ics.ts';
const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 2, idle_timeout: 20 });
const APP = 'https://bencepo.github.io/onlyFriends/', ID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/;

Deno.serve(async req => {
  const q = new URL(req.url).searchParams, k = q.get('k') ?? '', e = q.get('e');
  if (req.method !== 'GET' || !ID.test(k) || e && !ID.test(e)) return new Response('', { status: 404 });
  const [r] = await sql`select app.cal_events(${k}::uuid, ${e}::uuid) l`;
  if (!r.l || e && !r.l.length) return new Response('', { status: 404 });
  return new Response(kalender(r.l, q.get('l') === 'en', APP, !e), { headers: {
    'Content-Type': 'text/calendar; charset=utf-8', 'Content-Disposition': 'inline; filename="treffen.ics"',
    'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer' } });
});
