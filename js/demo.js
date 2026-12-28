// Demo: dieselbe schema.txt wie auf dem Server, ausgefuehrt von PGlite (Postgres im Browser).
import { ApiError } from './api-error.js';
const here = p => new URL(p, import.meta.url);
// data.txt = Startdatei von PGlite, gzip + base64, weil nicht jeder Webspace .data ausliefert
const unpack = s => new Response(new Blob([Uint8Array.from(atob(s), c => c.charCodeAt(0))]).stream().pipeThrough(new DecompressionStream('gzip'))).blob();
export async function start() {
  const load = async p => { const r = await fetch(here(p)); if (!r.ok) throw new Error(p + ' ' + r.status); return r; };
  const [{ PGlite }, data, wasm, initdb, setup, schema] = await Promise.all([
    import('../vendor/pglite/index.js'), load('../vendor/pglite/data.txt').then(r => r.text()).then(unpack),
    load('../vendor/pglite/pglite.wasm').then(r => r.arrayBuffer()).then(b => WebAssembly.compile(b)),
    load('../vendor/pglite/initdb.wasm').then(r => r.arrayBuffer()).then(b => WebAssembly.compile(b)),
    load('./demo-setup.txt').then(r => r.text()), load('../schema.txt').then(r => r.text())]);
  const db = await PGlite.create({ fsBundle: data, pgliteWasmModule: wasm, initdbWasmModule: initdb });
  await db.exec(setup); await db.exec(schema);
  await db.exec(`create or replace function app.now() returns timestamptz language sql stable as $$ select now() + coalesce(nullif(current_setting('demo.shift', true), ''), '0')::interval $$`);
  let shift = 0, who = null; const people = [];
  const call = (uid, fn, args = {}) => db.transaction(async tx => {
    const k = Object.keys(args);
    await tx.query(`select set_config('demo.uid', $1, true), set_config('demo.shift', $2, true)`, [uid, shift / 1000 + ' seconds']);
    await tx.exec('set local role authenticated');
    return (await tx.query(`select public.${fn}(${k.map((x, i) => `${x} => $${i + 1}`)}) r`, Object.values(args))).rows[0].r;
  }).catch(e => { throw new ApiError(e.message); });

  const add = async (name, interests, district, past, admin) => {
    const { id } = (await db.query(`insert into auth.users (email) values ($1) returning id`, [name.toLowerCase() + '@example.org'])).rows[0];
    const code = admin ? 'START' : await call(people[0].id, 'admin_invite');
    await call(id, 'join_app', { code, name, interests, district, adult: true }); await call(id, 'accept_rules');
    people.push({ id, name, admin });
    for (let i = 0; i < past.length; i++) await db.query(`with e as (insert into app.events (host, category, district, place, starts_at, ends_at, decide_at, min_n, max_n, spontaneous, status, purged)
      values (null, 'walk', 'list', '', now() - interval '60 days', now() - interval '59 days', now() - interval '60 days', 3, 6, false, 'done', true) returning id)
      insert into app.members (event, person, role, joined_at, present, verdict) select id, $1, $2, now() - interval '61 days', $3, $4 from e`,
      [id, past[i] === 'h' ? 'host' : 'guest', past[i] !== '-', past[i] === '-' ? 'noshow' : 'present']);
    return id;
  };
  await db.exec(`insert into app.invites (code, admin) values ('START', true)`);
  // Kim, Mira und Emre kennen sich schon von einem frueheren Treffen
  const together = l => db.query(`with e as (insert into app.events (host, category, district, place, starts_at, ends_at, decide_at, min_n, max_n, spontaneous, status, purged)
    values (null, 'walk', 'list', '', now() - interval '50 days', now() - interval '49 days', now() - interval '50 days', 3, 6, false, 'done', true) returning id)
    insert into app.members (event, person, role, joined_at, present, verdict) select e.id, p, 'guest', now() - interval '51 days', true, 'present' from e, unnest($1::uuid[]) p`, [l]);
  const kim = await add('Kim', ['food', 'games', 'walk'], 'nordstadt', 'hhxxx', true);
  const mira = await add('Mira', ['culture', 'coffee', 'outdoor'], 'lindenmitte', 'hhhxxxxx');
  const emre = await add('Emre', ['sport', 'food', 'music'], 'list', 'xxx-xx');
  const sofie = await add('Sofie', ['games', 'learn', 'bar'], 'suedstadt', 'x');
  const paul = await add('Paul', ['walk', 'music'], 'mitte', '');
  await together([kim, mira, emre]);
  for (const [p, avatar] of [[kim, 'fuchs-2-0-nerd-fliege-kaffee-0'], [mira, 'katze-5-blume-0-perlen-0-0'], [emre, 'baer-6-0-bart-0-mikro-0'], [sofie, 'spiegelei-1-0-0-0'], [paul, 'frosch-4-partyhut-0-0-0-konfetti']]) await call(p, 'set_avatar', { avatar });
  const at = (day, h, m = 0) => { const d = new Date(); d.setDate(d.getDate() + day); d.setHours(h, m, 0, 0); return d; };
  const make = async (host, category, district, place, starts, minutes, min_n, max_n, traits, guests, welcome = '', more = {}) => {
    const id = await call(host, 'create_event', { category, traits, district, place, starts: starts.toISOString(), minutes, min_n, max_n, welcome, ...more });
    for (const g of guests) await call(g, 'join_event', { event: id }); return id;
  };
  const soon = new Date(Math.ceil((Date.now() + 2 * 36e5) / 18e5) * 18e5);
  await make(mira, 'coffee', 'lindenmitte', 'Café am Markt, Tisch hinten links', soon, 90, 3, 6, ['english', 'sober'], [emre, sofie], 'Schön, dass du kommst! Ich trage einen gelben Schal.');
  const g = await make(kim, 'games', 'nordstadt', 'Gemeinschaftsraum, Klingel „Spiele“', at(3, 19), 180, 4, 8, ['beginners', 'free'], [mira, emre, paul], 'Bring gern ein Spiel mit. Snacks sind da.', { repeats: 7 });
  await call(mira, 'say', { event: g, body: 'Ich bringe ein Kartenspiel für sechs mit.', relevant: false });
  await call(emre, 'say', { event: g, body: 'Und ich Limo.', relevant: false });
  await call(kim, 'say', { event: g, body: 'Bitte unten klingeln, die Haustür ist abends zu.', relevant: true });
  await make(emre, 'sport', 'list', 'Sportpark, Treffpunkt Eingang', at(4, 18, 30), 90, 6, 12, ['outside', 'beginners', 'free'], [paul], '', { fresh: true });
  await make(mira, 'culture', 'mitte', 'Museum, vor der Kasse', at(5, 14), 150, 3, 5, ['english', 'access'], [kim, sofie]);
  await make(sofie, 'learn', 'suedstadt', 'Bibliothek, 1. Stock', at(6, 17), 120, 3, 4, ['english', 'free'], []);
  await make(paul, 'walk', 'herrenhausen', 'Haupteingang am Garten', at(8, 11), 120, 4, 15, ['outside', 'dogs', 'free'], [mira, emre, kim]);
  for (const [p, l] of [[mira, ['bar', 'music']], [emre, ['bar']], [paul, ['bar', 'food']]]) for (const category of l) await call(p, 'wish', { category, yes: true });
  await db.query('insert into app.likes values ($1, $2, now()), ($2, $1, now())', [kim, emre]);
  who = kim;
  return {
    demo: true, people, loggedIn: () => !!who, now: () => Date.now() + shift,
    who: () => who, become: id => { who = id; }, skipTo: ms => { shift = Math.max(shift, ms - Date.now()); }, skip: ms => { shift += ms; },
    rpc: (fn, a) => call(who, fn, a), login() {}, signup() {},
    logout() { const i = people.findIndex(p => p.id === who); who = people[(i + 1) % people.length].id; },
    async deleted() { const i = people.findIndex(p => p.id === who); people.splice(i, 1); who = people[0]?.id; },
  };
}
