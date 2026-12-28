// Verschickt die Zeilen aus app.outbox als Web-Push. Wird nur von der Datenbank mit dem geheimen Kopf "x-hook" aufgerufen.
// Die Schluessel erzeugt die Funktion beim ersten Aufruf selbst; der private verlaesst die Datenbank nie.
import webpush from 'npm:web-push@3.6.7';
import postgres from 'npm:postgres@3.4.5';

const sql = postgres(Deno.env.get('SUPABASE_DB_URL')!, { prepare: false, max: 2, idle_timeout: 20 });
const APP = 'https://bencepo.github.io/onlyFriends/';
const CATS: Record<string, [string, string]> = {
  food: ['Zusammen essen', 'Eat together'], coffee: ['Kaffeerunde', 'Coffee round'], bar: ['Auf ein Getränk', 'Grab a drink'],
  walk: ['Spaziergang', 'Go for a walk'], sport: ['Sport treiben', 'Play sports'], games: ['Spieleabend', 'Game night'],
  culture: ['Kultur erleben', 'Culture trip'], music: ['Konzert und Musik', 'Live music'], outdoor: ['Raus ins Grüne', 'Out in nature'], learn: ['Zusammen lernen', 'Learn together'],
};
const TEXT: Record<string, [string, string]> = {
  hello: ['Benachrichtigungen sind an.', 'Notifications are on.'],
  new: ['Neues Treffen am {t}. Bist du dabei?', 'New meetup on {t}. Are you in?'],
  joined: ['{n} ist dabei.', '{n} is in.'], left: ['{n} hat abgesagt.', '{n} cancelled.'],
  on: ['Es findet statt: {t}. Den genauen Treffpunkt siehst du jetzt in der App.', 'It is happening: {t}. The exact meeting point is now in the app.'], cancelled: ['Das Treffen fällt leider aus.', 'This meetup is cancelled.'],
  chat: ['Neue Nachrichten im Chat.', 'New messages in the chat.'], relevant: ['Wichtige Nachricht im Chat.', 'Important message in the chat.'],
  cohost: ['Magst du Co-Host sein?', 'Would you like to co-host?'],
  two: ['Ihr seid bisher zu zweit. Soll es trotzdem stattfinden?', 'It is just the two of you so far. Go ahead anyway?'],
  low: ['Es fehlen noch Leute. Soll es trotzdem stattfinden?', 'Not enough people yet. Go ahead anyway?'],
  soon: ['Gleich geht es los. Einchecken nicht vergessen.', 'Starting soon. Remember to check in.'],
  missing: ['Dein Check-in fehlt. Warst du da? Dann leg jetzt Einspruch ein.', 'Your check-in is missing. Were you there? Then dispute it now.'],
  round: ['Nächste Runde: {t}. Bist du wieder dabei?', 'Next round: {t}. Are you in again?'], round_host: ['Die nächste Runde steht: {t}. Passt der Termin nicht, sag ihn ab.', 'Your next round is set: {t}. Cancel it if the date does not work.'],
  friend: ['{n} plant ein Treffen: {t}.', '{n} is planning a meetup: {t}.'], again: ['Du und {n}: Beide gern wieder.', 'You and {n} would both like to meet again.'],
  after: ['Schön, dass du da warst. Wen möchtest du wiedersehen?', 'Glad you were there. Who would you like to meet again?'],
  wish: ['Drei Leute haben Lust darauf. Wer macht den Anfang?', 'Three people are up for this. Who gets it started?'],
  moved: ['Zeit oder Ort geändert: {t}. Passt das noch?', 'Time or place changed: {t}. Does it still work?'],
  seat: ['Du bist nachgerückt: {t}. Passt es nicht mehr, sag jetzt frei ab.', 'You got a seat: {t}. If it no longer works, cancel freely now.'],
  spot: ['Ein Platz ist frei geworden. Wer zuerst zusagt, ist dabei.', 'A seat just opened up. First to say yes gets it.'],
  feedback: ['Neue Rückmeldung in der Verwaltung.', 'New feedback in the admin area.'],
  report: ['Neue Meldung in der Verwaltung.', 'New report in the admin area.'],
};

async function keys() {
  let [k] = await sql`select public_key, private_key, hook from app.push_keys`;
  if (k && !k.public_key) {
    const v = webpush.generateVAPIDKeys();
    await sql`update app.push_keys set public_key = ${v.publicKey}, private_key = ${v.privateKey} where public_key is null`;
    [k] = await sql`select public_key, private_key, hook from app.push_keys`;
  }
  return k;
}

async function send(k: any, s: any, r: any) {
  const l = s.lang === 'en' ? 1 : 0;
  const t = r.starts_at && new Intl.DateTimeFormat(l ? 'en-GB' : 'de-DE', { timeZone: 'Europe/Berlin', weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).format(r.starts_at);
  const payload = JSON.stringify({
    title: CATS[r.kind === 'wish' ? r.name : r.category]?.[l] ?? 'Former Strangers',
    body: TEXT[r.kind][l].replace('{n}', r.name ?? '').replace('{t}', t ?? ''),
    url: r.kind === 'wish' ? '#new-' + r.name : ['report', 'feedback'].includes(r.kind) ? '#admin' : !r.event ? '#profile' : (['chat', 'relevant'].includes(r.kind) ? '#c-' : '#e-') + r.event,
    tag: `${r.kind}-${r.event ?? ''}-${['joined', 'left', 'again', 'wish', 'feedback', 'moved'].includes(r.kind) ? r.id : ''}`,
  });
  const q = webpush.generateRequestDetails({ endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } }, payload,
    { TTL: 21600, urgency: 'high', vapidDetails: { subject: APP, publicKey: k.public_key, privateKey: k.private_key } });
  for (let i = 0; i < 2; i++) {
    const res = await fetch(q.endpoint, { method: 'POST', headers: q.headers as HeadersInit, body: q.body, redirect: 'error' }).catch(() => null);
    if (res?.ok) return true;
    if (res && [400, 403, 404, 410].includes(res.status)) {
      console.log('abgelehnt', new URL(s.endpoint).host, res.status, (await res.text()).slice(0, 200));
      if ([404, 410].includes(res.status)) await sql`delete from app.push_subs where endpoint = ${s.endpoint}`;
      return false;
    }
  }
  return false;
}

Deno.serve(async req => {
  const k = await keys();
  if (!k || req.headers.get('x-hook') !== k.hook) return new Response('no', { status: 401 });
  let n = 0, ok = 0;
  for (let round = 0; round < 10; round++) {
    const rows = await sql`with q as (delete from app.outbox where id in (select id from app.outbox order by id limit 100 for update skip locked) returning *)
      select q.*, e.category, e.starts_at from q left join app.events e on e.id = q.event where q.at > now() - interval '1 hour' order by q.id`;
    if (!rows.length) break;
    await Promise.all(rows.map(async (r: any) => {
      for (const s of await sql`select s.* from app.push_subs s join app.profiles p on p.id = s.person where s.person = ${r.person} and p.banned_at is null`) {
        n++; try { if (await send(k, s, r)) ok++; } catch (e) { console.log('Fehler', String(e).slice(0, 200)); }
      }
    }));
  }
  return Response.json({ n, ok });
});
