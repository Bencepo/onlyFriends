-- Former Strangers: Datenbank und Regeln.
-- Alle Tabellen liegen im Schema "app" und sind von aussen nicht erreichbar.
-- Die App spricht nur mit den Funktionen im Schema "public" ganz unten.

create schema if not exists app;
revoke all on schema app from public;

create or replace function app.now() returns timestamptz language sql stable as $$ select now() $$;

create table app.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 2 and 24),
  interests text[] not null default '{}',
  district text not null,
  admin boolean not null default false,
  banned_at timestamptz,
  ban_reason text,
  avatar text check (avatar ~ '^[a-z]{1,12}-[0-9](-[a-z0]{1,12}){3}((-[a-z0]{1,12}){2})?$'),   -- Baukasten in js/avatar.js, null = Kostuem des Looks
  supporter boolean not null default false,   -- hat das Unterstuetzer-Paket
  created_at timestamptz not null default now()
);
-- Extras fuer Avatare: diese verdient man sich, alle anderen gehoeren zum Unterstuetzer-Paket (in der Testphase fuer alle frei)
-- part = Stelle im Avatar-Code (3 Kopf, 4 Gesicht, 5 Hals, 6 Pfote, 7 dahinter) und Name; kind: came = besuchte Treffen, met = ehemalige Fremde, hosted = als Host
create table app.goals (part text primary key, kind text not null check (kind in ('came','met','hosted')), need int not null);
insert into app.goals values ('3-propeller','came',1), ('6-kaese','met',3), ('3-krone','came',5), ('3-zylinder','hosted',3), ('7-logo','met',10), ('5-medaille','came',10);
create table app.settings (one boolean primary key default true check (one), test_phase boolean not null default true);
insert into app.settings default values;
create table app.invites (
  code text primary key,
  admin boolean not null default false,
  created_by uuid references app.profiles(id) on delete set null,
  used_by uuid references app.profiles(id) on delete set null,
  used_at timestamptz,
  created_at timestamptz not null default now()
);
-- Nur Pruefsummen gesperrter E-Mail-Adressen, keine Klartext-Adressen
create table app.blocklist (hash text primary key, created_at timestamptz not null default now());

create table app.events (
  id uuid primary key default gen_random_uuid(),
  host uuid references app.profiles(id) on delete set null,
  category text not null,
  traits text[] not null default '{}',
  district text not null,
  place text not null,
  starts_at timestamptz not null,
  ends_at timestamptz not null,
  decide_at timestamptz not null,          -- bis hier faellt die Entscheidung, ob es stattfindet
  min_n int not null check (min_n >= 3),
  max_n int not null check (max_n <= 30),
  welcome text not null default '',
  spontaneous boolean not null,
  host_ok boolean not null default false,  -- Host will trotz Unterschreitung
  status text not null default 'open' check (status in ('open','on','cancelled','done')),
  reason text,
  closed_at timestamptz,
  secret text not null default gen_random_uuid()::text,
  purged boolean not null default false,
  fresh int not null default 0,              -- so viele Plaetze sind bis 24 Stunden vorher fuer Neue reserviert
  repeats int not null default 0 check (repeats in (0, 7, 14, 28)),
  round_of uuid references app.events(id) on delete set null,
  check (min_n <= max_n), check (ends_at > starts_at)
);
create index on app.events (starts_at);

create table app.members (
  event uuid references app.events(id) on delete cascade,
  person uuid references app.profiles(id) on delete cascade,
  role text not null default 'guest' check (role in ('host','cohost','guest')),
  offered boolean not null default false,
  go boolean,
  joined_at timestamptz not null,
  left_at timestamptz,
  left_late boolean not null default false,
  present boolean not null default false,
  objected boolean not null default false,
  verdict text check (verdict in ('present','noshow','void')),
  tries int not null default 0,
  welcomed boolean not null default false,
  fresh boolean not null default false,       -- war beim Zusagen noch nie bei einem Treffen
  primary key (event, person)
);
create index on app.members (person);
create table app.vouches (
  event uuid, person uuid, by_person uuid references app.profiles(id) on delete cascade,
  primary key (event, person, by_person),
  foreign key (event, person) references app.members(event, person) on delete cascade
);
create table app.messages (
  id bigint generated always as identity primary key,
  event uuid not null references app.events(id) on delete cascade,
  author uuid references app.profiles(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  relevant boolean not null default false,
  at timestamptz not null
);
create index on app.messages (event, id);
create table app.reports (
  id bigint generated always as identity primary key,
  event uuid references app.events(id) on delete cascade,
  reporter uuid references app.profiles(id) on delete set null,
  person uuid references app.profiles(id) on delete cascade,
  reason text not null,
  open boolean not null default true,
  at timestamptz not null
);

-- "Darauf haette ich Lust", gilt 7 Tage. Andere sehen nur die Anzahl.
create table app.wishes (
  person uuid references app.profiles(id) on delete cascade, category text not null,
  at timestamptz not null, told boolean not null default false, primary key (person, category)
);
-- "Gern wieder": nur sichtbar, wenn beide es gesagt haben
create table app.likes (
  person uuid references app.profiles(id) on delete cascade, other uuid references app.profiles(id) on delete cascade,
  at timestamptz not null, primary key (person, other), check (person <> other)
);
create index on app.likes (other);

-- Regeln und Test: noetig vor der ersten Zusage oder dem ersten eigenen Treffen
alter table app.profiles add column rules_at timestamptz;
-- false = Host hat Zeit oder Ort geaendert und die Person hat noch nicht zugestimmt; bis dahin sagt sie frei ab
alter table app.members add column moved_ok boolean not null default true;
create table app.waitlist (
  event uuid references app.events(id) on delete cascade, person uuid references app.profiles(id) on delete cascade,
  at timestamptz not null, told boolean not null default false, primary key (event, person)
);
create index on app.waitlist (person);
-- Blockieren erfaehrt die andere Person nie
create table app.blocks (
  person uuid references app.profiles(id) on delete cascade, other uuid references app.profiles(id) on delete cascade,
  at timestamptz not null, primary key (person, other), check (person <> other)
);
create index on app.blocks (other);
create table app.feedback (
  id bigint generated always as identity primary key, person uuid references app.profiles(id) on delete set null,
  body text not null check (char_length(body) between 3 and 1000), page text not null default '', open boolean not null default true, at timestamptz not null
);
create index on app.feedback (person);
alter table app.waitlist enable row level security;
alter table app.blocks enable row level security;
alter table app.feedback enable row level security;
revoke all on app.waitlist, app.blocks, app.feedback from public, anon, authenticated;

create or replace function app.apart(a uuid, b uuid) returns boolean language sql stable as $$
  select exists (select 1 from app.blocks x where (x.person = a and x.other = b) or (x.person = b and x.other = a)) $$;
-- Dieses Treffen ist fuer mich unsichtbar: Jemand dort hat mich blockiert, oder ich den Host
create or replace function app.shut_out(e uuid, me uuid) returns boolean language sql stable as $$
  select exists (select 1 from app.members k join app.blocks b on b.person = k.person and b.other = me where k.event = e and k.left_at is null)
    or exists (select 1 from app.events v join app.blocks b on b.person = me and b.other = v.host where v.id = e) $$;
-- Grober Wortfilter gegen Beschimpfungen und Hetze. Alles andere regeln Meldungen, die ein Mensch prueft.
create or replace function app.rude(x text) returns boolean language sql immutable as $$
  select translate(lower(coalesce(x, '')), '013457@$', 'oieastas') ~ ('\m(n[i]gg(er|a)s?|neger\w*|kanak\w*|schlitzaug\w*|zigeuner\w*|judensau\w*|saujud\w*|schwuchtel\w*|faggots?|transen?|tranny|'
    || 'spast|spasti|spasten|spastis|mongos?|retard(ed|s)?|fotzen?|nutten?|huren?|hurens[oö]hne?|schlampen?|cunts?|whores?|sluts?|wichser\w*|missgeburt\w*|'
    || 'vergasen|sieg heil|heil hitler|white power|ausl[aä]nder raus|fick dich|verpiss dich|kill yourself|kys|bring dich um)\M') $$;

-- Doppelte Absicherung: ohne Policy kommt niemand direkt an die Tabellen
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname = 'app' loop
    execute format('alter table app.%I enable row level security', t);
  end loop;
end $$;

------------------------------------------------------------------ Hilfen

create or replace function app.fail(code text) returns void language plpgsql as $$
begin raise exception '%', code using errcode = 'P0001'; end $$;

create or replace function app.uid() returns uuid language plpgsql stable as $$
declare p app.profiles;
begin
  select * into p from app.profiles where id = auth.uid();
  if p.id is null then perform app.fail('no_profile'); end if;
  if p.banned_at is not null then perform app.fail('banned'); end if;
  return p.id;
end $$;

create or replace function app.mail_hash(who uuid) returns text language sql stable as $$
  select encode(sha256(convert_to(
    regexp_replace(split_part(lower(email), '@', 1), '\+.*$', '') || '@' || split_part(lower(email), '@', 2), 'utf8')), 'hex')
  from auth.users where id = who $$;

create or replace function app.active(e uuid) returns int language sql stable as $$
  select count(*)::int from app.members where event = e and left_at is null $$;

create or replace function app.new_code() returns text language sql volatile as $$
  select upper(substr(md5(gen_random_uuid()::text), 1, 4) || '-' || substr(md5(gen_random_uuid()::text), 1, 4)) $$;

create or replace function app.door_code(e app.events, back int default 0) returns text language sql stable as $$
  select lpad((('x' || substr(encode(sha256(convert_to(
    e.secret || (floor(extract(epoch from app.now()) / 30) - back)::text, 'utf8')), 'hex'), 1, 7))::bit(28)::int % 1000000)::text, 6, '0') $$;

create or replace function app.score(who uuid) returns jsonb language sql stable as $$
  select jsonb_build_object(
    'came', count(*) filter (where verdict = 'present'),
    'total', count(*) filter (where verdict in ('present','noshow') or left_late),
    'hosted', count(*) filter (where verdict = 'present' and role = 'host'))
  from app.members where person = who $$;

create or replace function app.is_new(who uuid) returns boolean language sql stable as $$
  select not exists (select 1 from app.members where person = who and verdict = 'present') $$;

create or replace function app.held(e app.events) returns int language sql stable as $$
  select case when e.starts_at < app.now() + interval '24 hours' then 0
    else greatest(0, e.fresh - (select count(*)::int from app.members m where m.event = e.id and m.left_at is null and m.fresh)) end $$;

create or replace function app.mutual(a uuid, b uuid) returns boolean language sql stable as $$
  select exists (select 1 from app.likes x join app.likes y on y.person = x.other and y.other = x.person where x.person = a and x.other = b) $$;

-- Kennen sich zwei? Erst wenn beide beim selben Treffen eingecheckt waren.
create or replace function app.known(a uuid, b uuid) returns boolean language sql stable as $$
  select exists (select 1 from app.members x join app.members y on y.event = x.event
    where x.person = a and y.person = b and x.present and y.present and x.left_at is null and y.left_at is null) $$;
create or replace function app.met(who uuid) returns int language sql stable as $$
  select count(distinct y.person)::int from app.members x join app.members y on y.event = x.event and y.person <> x.person
    where x.person = who and x.present and y.present and x.left_at is null and y.left_at is null $$;

create or replace function app.cancel(e uuid, why text) returns void language sql as $$
  update app.events set status = 'cancelled', reason = why, closed_at = app.now()
  where id = e and status in ('open','on') $$;

-- Bringt alle faelligen Events auf den aktuellen Stand.
create or replace function app.settle() returns void language plpgsql as $$
declare e app.events; n int; yes int; guests int;
begin
  delete from app.wishes where at < app.now() - interval '7 days';
  for e in select * from app.events where status = 'open' and decide_at <= app.now() for update skip locked loop
    n := app.active(e.id);
    select count(*) into yes from app.members where event = e.id and left_at is null and go;
    if n < 2 or (n = 2 and yes < 2) or (n > 2 and n < e.min_n and not e.host_ok) then
      perform app.cancel(e.id, 'too_few');
    else
      update app.events set status = 'on' where id = e.id;
    end if;
  end loop;

  for e in select * from app.events where status = 'on' and ends_at + interval '24 hours' <= app.now() for update skip locked loop
    select count(*) into guests from app.members where event = e.id and left_at is null and present and role <> 'host';
    update app.members set verdict = case when guests = 0 then 'void' when present then 'present' else 'noshow' end
      where event = e.id and left_at is null;
    update app.events set status = 'done', closed_at = app.now() where id = e.id;
  end loop;

  delete from app.waitlist w using app.events v where v.id = w.event and (v.status not in ('open','on') or v.starts_at <= app.now());
  perform app.fill(q.event) from (select distinct w.event from app.waitlist w) q;

  for e in select * from app.events where not purged
      and (case when status = 'cancelled' then closed_at else ends_at end) + interval '48 hours' <= app.now()
      and status in ('cancelled','done')
      and not exists (select 1 from app.reports r where r.event = events.id and r.open)
      for update skip locked loop
    delete from app.messages where event = e.id;
    delete from app.vouches where event = e.id;
    update app.events set purged = true, place = '', welcome = '' where id = e.id;
  end loop;
end $$;

-- Genauer Treffpunkt: Gaeste sehen ihn erst 2 Stunden vor Beginn, Host und Co-Host immer. Vorher steht nur der Stadtteil da.
create or replace function app.place_at(e app.events) returns timestamptz language sql stable as $$ select e.starts_at - interval '2 hours' $$;
create or replace function app.sees_place(e app.events, role text) returns boolean language sql stable as $$
  select role <> 'guest' or (e.status <> 'cancelled' and app.now() >= app.place_at(e)) $$;
create or replace function app.card(e app.events, me uuid) returns jsonb language sql stable as $$
  select jsonb_build_object(
    'id', e.id, 'category', e.category, 'traits', e.traits, 'district', e.district,
    'starts', e.starts_at, 'ends', e.ends_at, 'decide', e.decide_at,
    'min', e.min_n, 'max', e.max_n, 'n', app.active(e.id),
    'spontaneous', e.spontaneous, 'status', e.status, 'reason', e.reason, 'host_ok', e.host_ok, 'purged', e.purged,
    'repeats', e.repeats, 'held', app.held(e), 'for_me', app.active(e.id) + case when app.is_new(me) then 0 else app.held(e) end < e.max_n,
    'host', (select jsonb_build_object('id', p.id, 'name', p.name, 'score', app.score(p.id)) from app.profiles p where p.id = e.host),
    'known', case when m.person is not null and m.left_at is null then (select count(*) from app.members k where k.event = e.id and k.left_at is null and (k.person = me or app.known(me, k.person))) else 0 end,
    -- Avatare von mir und allen, die ich schon getroffen habe
    'faces', case when m.person is not null and m.left_at is null then (select jsonb_agg(p.avatar order by k.person <> me, k.joined_at) from app.members k join app.profiles p on p.id = k.person
        where k.event = e.id and k.left_at is null and (k.person = me or app.known(me, k.person))) end,
    'place', case when m.person is not null and m.left_at is null and app.sees_place(e, m.role) then e.place end, 'place_at', app.place_at(e),
    'waiting', (select count(*) from app.waitlist w where w.event = e.id),
    'my_wait', (select (select count(*) from app.waitlist q where q.event = e.id and q.at <= w.at) from app.waitlist w where w.event = e.id and w.person = me),
    'blocked_here', exists (select 1 from app.members k join app.blocks b on b.person = me and b.other = k.person where k.event = e.id and k.left_at is null),
    'me', case when m.person is not null then jsonb_build_object('role', m.role, 'offered', m.offered, 'moved', not m.moved_ok, 'go', m.go,
        'left', m.left_at is not null, 'late', m.left_late, 'present', m.present, 'objected', m.objected, 'verdict', m.verdict) end)
  from (select 1) x left join app.members m on m.event = e.id and m.person = me $$;

-- Holt ein Event gesperrt und prueft, dass die Person aktiv dabei ist.
create or replace function app.mine(e uuid, me uuid, lead boolean default false) returns app.events language plpgsql as $$
declare ev app.events; m app.members;
begin
  perform app.settle();
  select * into ev from app.events where id = e for update;
  select * into m from app.members where event = e and person = me;
  if ev.id is null or m.person is null or m.left_at is not null then perform app.fail('not_member'); end if;
  if lead and m.role = 'guest' then perform app.fail('not_host'); end if;
  return ev;
end $$;

------------------------------------------------------------------ Konto

create or replace function public.me() returns jsonb language plpgsql security definer set search_path = '' as $$
declare p app.profiles;
begin
  perform app.settle();
  select * into p from app.profiles where id = auth.uid();
  if p.id is null then return null; end if;
  return jsonb_build_object('id', p.id, 'name', p.name, 'interests', p.interests, 'district', p.district,
    'admin', p.admin, 'rules', p.rules_at is not null, 'avatar', p.avatar, 'goals', app.goals_of(p.id), 'pack', app.has_pack(p.id), 'supporter', p.supporter, 'banned', p.banned_at is not null, 'ban_reason', p.ban_reason, 'score', app.score(p.id), 'now', app.now());
end $$;

create or replace function public.join_app(code text, name text, interests text[], district text, adult boolean)
returns jsonb language plpgsql security definer set search_path = '' as $$
declare i app.invites; me uuid := auth.uid();
begin
  if me is null then perform app.fail('no_login'); end if;
  if not coalesce(adult, false) then perform app.fail('adult'); end if;
  if exists (select 1 from app.blocklist b where b.hash = app.mail_hash(me)) then perform app.fail('banned'); end if;
  select * into i from app.invites v where v.code = upper(trim(join_app.code)) and v.used_at is null for update;
  if i.code is null then perform app.fail('bad_invite'); end if;
  if char_length(trim(join_app.name)) not between 2 and 24 then perform app.fail('bad_name'); end if;
  if app.rude(join_app.name) then perform app.fail('rude'); end if;
  insert into app.profiles (id, name, interests, district, admin)
    values (me, trim(join_app.name), join_app.interests[1:12], join_app.district, i.admin);
  update app.invites v set used_by = me, used_at = app.now() where v.code = i.code;
  return public.me();
end $$;

create or replace function public.update_me(interests text[], district text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  update app.profiles p set interests = update_me.interests[1:12], district = update_me.district where p.id = app.uid();
  return public.me();
end $$;

-- Fuer Belohnungen zaehlt ein Treffen gleich nach dem Ende, wenn man eingecheckt war und mindestens ein Gast da war.
-- Die Zuverlaessigkeit (app.score) wartet weiter die Einspruchsfrist von 24 Stunden ab.
create or replace function app.been(who uuid) returns jsonb language sql stable as $$
  select jsonb_build_object('came', count(*), 'hosted', count(*) filter (where m.role = 'host'))
  from app.members m join app.events e on e.id = m.event
  where m.person = who and m.left_at is null and (m.verdict = 'present' or (m.verdict is null and m.present and e.status = 'on' and e.ends_at <= app.now()
    and exists (select 1 from app.members g where g.event = e.id and g.left_at is null and g.present and g.role <> 'host'))) $$;
create or replace function app.goals_of(who uuid) returns jsonb language sql stable as $$
  select jsonb_agg(jsonb_build_object('part', g.part, 'kind', g.kind, 'need', g.need,
    'have', least(g.need, case when g.kind = 'met' then x.met else (x.score->>g.kind)::int end)) order by g.need, g.part)
  from app.goals g, (select app.been(who) score, app.met(who) met) x $$;
create or replace function app.has_pack(who uuid) returns boolean language sql stable as $$
  select (select test_phase from app.settings) or exists (select 1 from app.profiles where id = who and supporter) $$;

create or replace function public.set_avatar(avatar text) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); old text; x text; goal jsonb; goals jsonb := app.goals_of(me);
begin
  select p.avatar into old from app.profiles p where p.id = me;
  for i in 3..7 loop
    x := split_part(set_avatar.avatar, '-', i);
    -- Nichts gewaehlt oder schon getragen: immer erlaubt
    continue when x in ('0', '') or x = split_part(coalesce(old, ''), '-', i);
    select g into goal from jsonb_array_elements(goals) g where g->>'part' = i || '-' || x;
    if goal is not null then
      if (goal->>'have')::int < (goal->>'need')::int then perform app.fail('locked'); end if;
    elsif not app.has_pack(me) then perform app.fail('locked'); end if;
  end loop;
  update app.profiles p set avatar = set_avatar.avatar where p.id = me;
  return public.me();
end $$;

create or replace function public.delete_me() returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  perform app.cancel(e.id, 'host_gone') from app.events e where e.host = me and e.status in ('open','on') and e.starts_at > app.now();
  delete from auth.users u where u.id = me;
end $$;

------------------------------------------------------------------ Events

create or replace function public.feed() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid();
begin
  perform app.settle();
  return coalesce((select jsonb_agg(app.card(e, me) order by e.starts_at) from app.events e
    where (e.status in ('open','on') and e.starts_at > app.now() and not app.shut_out(e.id, me))
       or exists (select 1 from app.members m where m.event = e.id and m.person = me and e.ends_at > app.now() - interval '30 days')), '[]');
end $$;

create or replace function public.event_detail(event uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events; m app.members; j jsonb;
begin
  perform app.settle();
  select * into e from app.events x where x.id = event_detail.event;
  select * into m from app.members x where x.event = e.id and x.person = me;
  if e.id is null or (m.person is null and (e.status not in ('open','on') or e.starts_at <= app.now()))
    or ((m.person is null or m.left_at is not null) and app.shut_out(e.id, me)) then perform app.fail('not_found'); end if;
  j := app.card(e, me);
  if m.person is not null and m.left_at is null then
    j := j || jsonb_build_object(
      'people', (select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'role', x.role, 'offered', x.offered,
          'avatar', p.avatar, 'known', p.id = me or app.known(me, p.id), 'go', x.go, 'present', x.present, 'objected', x.objected, 'verdict', x.verdict, 'score', app.score(p.id),
          'vouches', (select count(*) from app.vouches v where v.event = e.id and v.person = p.id),
          'again', exists (select 1 from app.likes l where l.person = me and l.other = p.id), 'mutual', app.mutual(me, p.id),
          'vouched', exists (select 1 from app.vouches v where v.event = e.id and v.person = p.id and v.by_person = me))
          order by (x.role = 'host') desc, (x.role = 'cohost') desc, x.joined_at)
        from app.members x join app.profiles p on p.id = x.person where x.event = e.id and x.left_at is null),
      'met', app.met(me),
      'welcome', case when not m.welcomed and m.role = 'guest' and app.now() < e.ends_at then nullif(e.welcome, '') end);
    update app.members x set welcomed = true where x.event = e.id and x.person = me and not x.welcomed;
  end if;
  return j;
end $$;

create or replace function public.create_event(category text, traits text[], district text, place text,
  starts timestamptz, minutes int, min_n int, max_n int, welcome text,
  fresh boolean default false, repeats int default 0) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); id uuid; spont boolean := starts < app.now() + interval '24 hours';
begin
  perform app.passed(me);
  if app.rude(place) or app.rude(welcome) then perform app.fail('rude'); end if;
  if starts < app.now() + interval '59 minutes' then perform app.fail('too_soon'); end if;
  if starts > app.now() + interval '60 days' then perform app.fail('too_far'); end if;
  if minutes is null or minutes not between 30 and 720 then perform app.fail('bad_duration'); end if;
  if min_n is null or max_n is null or min_n < 3 or max_n > 30 or min_n > max_n then perform app.fail('bad_size'); end if;
  if char_length(trim(place)) not between 3 and 120 then perform app.fail('bad_place'); end if;
  if char_length(coalesce(welcome, '')) > 300 then perform app.fail('too_long'); end if;
  if (select count(*) from app.events e where e.host = me and e.status in ('open','on') and e.starts_at > app.now()) >= 5
    then perform app.fail('too_many'); end if;
  if create_event.repeats not in (0, 7, 14, 28) then perform app.fail('bad_repeat'); end if;
  insert into app.events (host, category, traits, district, place, starts_at, ends_at, decide_at, min_n, max_n, welcome, spontaneous, fresh, repeats)
    values (me, create_event.category, create_event.traits[1:8], create_event.district, trim(create_event.place), starts,
      starts + make_interval(mins => minutes), starts - case when spont then interval '30 minutes' else interval '2 hours' end,
      create_event.min_n, create_event.max_n, trim(coalesce(create_event.welcome, '')), spont,
      case when create_event.fresh then greatest(0, least(2, create_event.max_n - 3)) else 0 end, create_event.repeats)
    returning events.id into id;
  insert into app.members (event, person, role, joined_at) values (id, me, 'host', app.now());
  delete from app.wishes w where w.person = me and w.category = create_event.category;
  return id;
end $$;

create or replace function public.join_event(event uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events; novice boolean := app.is_new(me);
begin
  perform app.passed(me);
  perform app.settle();
  select * into e from app.events x where x.id = join_event.event for update;   -- Sperre: der letzte Platz geht nur einmal weg
  if e.id is null or e.status not in ('open','on') or e.starts_at <= app.now() then perform app.fail('closed'); end if;
  if exists (select 1 from app.members m where m.event = e.id and m.person = me and m.left_at is null) then return; end if;
  if app.shut_out(e.id, me) then perform app.fail('closed'); end if;
  if app.active(e.id) >= e.max_n then perform app.fail('full'); end if;
  if not novice and app.active(e.id) + app.held(e) >= e.max_n then perform app.fail('held'); end if;
  insert into app.members (event, person, joined_at, fresh) values (e.id, me, app.now(), novice)
    on conflict on constraint members_pkey do update set left_at = null, left_late = false, go = null, role = 'guest',
      offered = false, moved_ok = true, joined_at = excluded.joined_at, fresh = excluded.fresh;
  delete from app.waitlist w where w.event = e.id and w.person = me;
  delete from app.wishes w where w.person = me and w.category = e.category;
end $$;

create or replace function public.leave_event(event uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events; n int;
begin
  e := app.mine(event, me);
  if e.host = me then perform app.fail('host_cannot_leave'); end if;
  if e.status not in ('open','on') or e.starts_at <= app.now() then perform app.fail('closed'); end if;
  update app.members m set left_at = app.now(), left_late = m.moved_ok and (e.spontaneous or e.starts_at < app.now() + interval '24 hours'),
    role = 'guest', offered = false where m.event = e.id and m.person = me;
  perform app.fill(e.id);
  n := app.active(e.id);
  if n < 2 and e.status = 'on' then
    perform app.cancel(e.id, 'too_few');
  elsif n = 2 then                                   -- nur noch zwei: beide neu fragen
    update app.members m set go = null where m.event = e.id;
    if e.status = 'on' then update app.events x set status = 'open', decide_at = x.starts_at where x.id = e.id; end if;
  end if;
end $$;

create or replace function public.cancel_event(event uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  e := app.mine(event, me);
  if e.host is distinct from me then perform app.fail('not_host'); end if;
  if e.status not in ('open','on') or e.starts_at <= app.now() then perform app.fail('closed'); end if;
  if app.active(e.id) > 1 and (e.spontaneous or e.starts_at < app.now() + interval '24 hours') then
    update app.members m set left_late = true where m.event = e.id and m.person = me;
  end if;
  perform app.cancel(e.id, 'by_host');
end $$;

create or replace function public.answer(event uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events; n int;
begin
  e := app.mine(event, me);
  n := app.active(e.id);
  if e.status <> 'open' then perform app.fail('closed'); end if;
  if n = 2 then
    if app.now() < e.decide_at - interval '24 hours' then perform app.fail('too_early'); end if;
    if yes then update app.members m set go = true where m.event = e.id and m.person = me;
    else perform app.cancel(e.id, 'one_said_no'); end if;
  elsif n < e.min_n and e.host = me then
    if yes then update app.events x set host_ok = true where x.id = e.id;
    else perform app.cancel(e.id, 'by_host'); end if;
  end if;
end $$;

create or replace function public.offer_cohost(event uuid, person uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  e := app.mine(event, me);
  if e.host is distinct from me then perform app.fail('not_host'); end if;
  update app.members m set offered = true where m.event = e.id and m.person = offer_cohost.person and m.role = 'guest' and m.left_at is null;
end $$;

create or replace function public.answer_cohost(event uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  e := app.mine(event, me);
  update app.members m set offered = false, role = case when yes then 'cohost' else 'guest' end
    where m.event = e.id and m.person = me and m.offered;
end $$;

------------------------------------------------------------------ Check-in

create or replace function public.door(event uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare e app.events;
begin
  e := app.mine(event, app.uid(), true);
  if e.status <> 'on' or app.now() < e.starts_at - interval '30 minutes' or app.now() > e.ends_at then perform app.fail('door_closed'); end if;
  return jsonb_build_object('code', app.door_code(e), 'left', 30 - floor(extract(epoch from app.now()))::bigint % 30);
end $$;

-- Gibt false bei falschem Code zurueck (statt Fehler), damit der Zaehler gespeichert bleibt.
create or replace function public.checkin(event uuid, code text) returns boolean language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events; m app.members;
begin
  e := app.mine(event, me);
  if e.status <> 'on' or app.now() < e.starts_at - interval '30 minutes' or app.now() > e.ends_at then perform app.fail('door_closed'); end if;
  select * into m from app.members x where x.event = e.id and x.person = me;
  if m.present then return true; end if;
  if m.tries >= 10 then perform app.fail('too_many_tries'); end if;
  if code is null or code not in (app.door_code(e), app.door_code(e, 1)) then
    update app.members x set tries = tries + 1 where x.event = e.id and x.person = me;
    return false;
  end if;
  update app.members x set present = true where x.event = e.id and (x.person = me or x.role = 'host');
  return true;
end $$;

create or replace function app.review_open(e app.events) returns void language plpgsql as $$
begin
  if e.status <> 'on' or app.now() < e.starts_at then perform app.fail('closed'); end if;
end $$;

create or replace function public.confirm_present(event uuid, person uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  e := app.mine(event, me, true);
  perform app.review_open(e);
  if confirm_present.person = me then perform app.fail('not_yourself'); end if;
  update app.members m set present = true where m.event = e.id and m.left_at is null
    and (m.person = confirm_present.person or m.person = me);
end $$;

create or replace function public.object(event uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  e := app.mine(event, me);
  perform app.review_open(e);
  update app.members m set objected = true where m.event = e.id and m.person = me and not m.present;
end $$;

create or replace function public.vouch(event uuid, person uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  e := app.mine(event, me);
  perform app.review_open(e);
  if vouch.person = me then perform app.fail('not_yourself'); end if;
  if not exists (select 1 from app.members m where m.event = e.id and m.person = vouch.person and m.objected and m.left_at is null)
    then perform app.fail('not_found'); end if;
  insert into app.vouches values (e.id, vouch.person, me) on conflict do nothing;
  if (select count(*) from app.vouches v where v.event = e.id and v.person = vouch.person) >= 2 then
    update app.members m set present = true where m.event = e.id and m.person = vouch.person;
  end if;
end $$;

------------------------------------------------------------------ Chat und Meldungen

-- since = letzte bekannte Nachricht: beim Nachladen kommen nur neuere
create or replace function public.chat(event uuid, since bigint default 0) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  e := app.mine(event, me);
  update app.members m set seen_at = app.now(), pinged = false where m.event = e.id and m.person = me;
  return coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'who', p.name, 'mine', q.author = me, 'body', q.body,
      'relevant', q.relevant, 'at', q.at) order by q.id)
    from (select * from app.messages m where m.event = e.id and m.id > coalesce(since, 0) order by m.id desc limit 200) q join app.profiles p on p.id = q.author
      where not exists (select 1 from app.blocks b where b.person = me and b.other = q.author)), '[]');
end $$;

create or replace function public.say(event uuid, body text, relevant boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  e := app.mine(event, me, coalesce(relevant, false));
  if e.purged or app.now() > (case when e.status = 'cancelled' then e.closed_at else e.ends_at end) + interval '48 hours' then perform app.fail('chat_closed'); end if;
  if char_length(trim(say.body)) not between 1 and 500 then perform app.fail('too_long'); end if;
  if app.rude(say.body) then perform app.fail('rude'); end if;
  if (select count(*) from app.messages m where m.event = e.id and m.author = me and m.at > app.now() - interval '1 minute') >= 15 then perform app.fail('slow_down'); end if;
  if relevant and (select count(*) from app.messages m where m.event = e.id and m.relevant) >= 3 then perform app.fail('relevant_limit'); end if;
  insert into app.messages (event, author, body, relevant, at) values (e.id, me, trim(say.body), coalesce(say.relevant, false), app.now());
end $$;

create or replace function public.report(event uuid, person uuid, reason text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  e := app.mine(event, me);
  if report.reason not in ('dating','harassment','discrimination','fake','danger','extremism') then perform app.fail('bad_reason'); end if;
  if report.person = me or not exists (select 1 from app.members m where m.event = e.id and m.person = report.person) then perform app.fail('not_found'); end if;
  if exists (select 1 from app.reports r where r.event = e.id and r.reporter = me and r.person = report.person and r.open) then return; end if;
  insert into app.reports (event, reporter, person, reason, at) values (e.id, me, report.person, report.reason, app.now());
  delete from app.likes l where (l.person = me and l.other = report.person) or (l.person = report.person and l.other = me);
end $$;

------------------------------------------------------------------ Verwaltung

create or replace function app.admin() returns uuid language plpgsql stable as $$
declare me uuid := app.uid();
begin
  if not (select p.admin from app.profiles p where p.id = me) then perform app.fail('not_admin'); end if;
  return me;
end $$;

create or replace function public.admin_overview() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  perform app.admin();
  return jsonb_build_object(
    'people', (select count(*) from app.profiles),
    'feedback', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'body', f.body, 'page', f.page, 'at', f.at, 'name', p.name) order by f.at desc) from app.feedback f left join app.profiles p on p.id = f.person where f.open), '[]'),
    'invites', coalesce((select jsonb_agg(i.code order by i.created_at desc) from app.invites i where i.used_at is null), '[]'),
    'reports', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'reason', r.reason, 'at', r.at, 'person', p.name,
        'reporter', q.name, 'inviter', (select h.name from app.invites i join app.profiles h on h.id = i.created_by where i.used_by = p.id limit 1), 'category', e.category, 'starts', e.starts_at,
        'messages', coalesce((select jsonb_agg(m.body order by m.id) from app.messages m where m.event = r.event and m.author = r.person), '[]')) order by r.at)
      from app.reports r join app.profiles p on p.id = r.person left join app.profiles q on q.id = r.reporter
      join app.events e on e.id = r.event where r.open), '[]'));
end $$;

create or replace function public.admin_invite() returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := app.admin(); c text := app.new_code();
begin
  insert into app.invites (code, created_by) values (c, me);
  return c;
end $$;

create or replace function public.admin_close(report bigint, ban boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.admin(); r app.reports;
begin
  select * into r from app.reports x where x.id = admin_close.report and x.open for update;
  if r.id is null then return; end if;
  update app.reports x set open = false where x.id = r.id;
  if ban and r.person <> me then
    update app.profiles p set banned_at = app.now(), ban_reason = r.reason where p.id = r.person;
    insert into app.blocklist (hash) values (app.mail_hash(r.person)) on conflict do nothing;
    perform app.cancel(e.id, 'host_gone') from app.events e where e.host = r.person and e.status in ('open','on') and e.starts_at > app.now();
    update app.members m set left_at = app.now() from app.events e
      where e.id = m.event and m.person = r.person and m.left_at is null and e.starts_at > app.now();
  end if;
end $$;

------------------------------------------------------------------ Wiedersehen

-- Legt das naechste Treffen einer festen Runde an, gleiche Uhrzeit auch ueber die Zeitumstellung hinweg.
-- Sagt der Host selbst ab, endet die Runde.
create or replace function app.next_round(e app.events) returns void language plpgsql as $$
declare s timestamptz := e.starts_at; id uuid;
begin
  if e.repeats = 0 or not exists (select 1 from app.profiles p where p.id = e.host and p.banned_at is null) then return; end if;
  loop
    s := ((s at time zone 'Europe/Berlin') + make_interval(days => e.repeats)) at time zone 'Europe/Berlin';
    exit when s > app.now() + interval '24 hours';
  end loop;
  insert into app.events (host, category, traits, district, place, starts_at, ends_at, decide_at, min_n, max_n, welcome, spontaneous, fresh, repeats, round_of)
    values (e.host, e.category, e.traits, e.district, e.place, s, s + (e.ends_at - e.starts_at), s - interval '2 hours', e.min_n, e.max_n, e.welcome, false, e.fresh, e.repeats, e.id)
    returning events.id into id;
  insert into app.members (event, person, role, joined_at) values (id, e.host, 'host', app.now());
end $$;

create or replace function public.end_round(event uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  e := app.mine(event, me);
  if e.host is distinct from me then perform app.fail('not_host'); end if;
  update app.events x set repeats = 0 where x.id = e.id;
end $$;

-- Nur nach dem Treffen und nur unter Leuten, die beide eingecheckt waren. Ein Nein erfaehrt niemand.
create or replace function public.again(event uuid, person uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events; was boolean := app.mutual(me, again.person);
begin
  if not coalesce(yes, false) then delete from app.likes l where l.person = me and l.other = again.person; return; end if;
  e := app.mine(event, me);
  if app.now() < e.ends_at or e.status not in ('on','done') then perform app.fail('closed'); end if;
  if again.person = me or (select count(*) from app.members m where m.event = e.id and m.left_at is null and m.present and m.person in (me, again.person)) < 2
    or app.apart(me, again.person) or exists (select 1 from app.reports r where (r.reporter = me and r.person = again.person) or (r.reporter = again.person and r.person = me)) then
    perform app.fail('not_found'); end if;
  insert into app.likes (person, other, at) values (me, again.person, app.now()) on conflict do nothing;
  if not was and app.mutual(me, again.person) then
    perform app.push(p.id, 'again', null, q.name) from app.profiles p join app.profiles q on q.id in (me, again.person) and q.id <> p.id where p.id in (me, again.person);
  end if;
end $$;

-- Wiedersehen und eigene Einladungen: eine pro zwei besuchte Treffen, hoechstens drei offene
create or replace function public.circle() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); came int; made int; open int; boss boolean;
begin
  select p.admin into boss from app.profiles p where p.id = me for update;
  select count(*) into came from app.members m where m.person = me and m.verdict = 'present';
  select count(*), count(*) filter (where i.used_at is null) into made, open from app.invites i where i.created_by = me;
  while not boss and made < came / 2 and open < 3 loop
    insert into app.invites (code, created_by) values (app.new_code(), me); made := made + 1; open := open + 1;
  end loop;
  return jsonb_build_object('admin', boss, 'met', app.met(me),
    'blocked', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name) order by p.name) from app.blocks b join app.profiles p on p.id = b.other where b.person = me), '[]'), 'to_go', 2 - came % 2,
    'friends', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'avatar', p.avatar) order by p.name) from app.likes l join app.profiles p on p.id = l.other
      where l.person = me and p.banned_at is null and app.mutual(me, p.id)), '[]'),
    'codes', case when boss then '[]' else coalesce((select jsonb_agg(i.code order by i.created_at) from app.invites i where i.created_by = me and i.used_at is null), '[]') end);
end $$;

create or replace function public.wishes() returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid();
begin
  return coalesce((select jsonb_agg(jsonb_build_object('category', q.category, 'n', q.n, 'mine', q.mine) order by q.n desc, q.category)
    from (select w.category, count(*) n, bool_or(w.person = me) mine from app.wishes w join app.profiles p on p.id = w.person and p.banned_at is null
      where w.at > app.now() - interval '7 days' group by w.category) q), '[]');
end $$;

create or replace function public.wish(category text, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); w app.wishes;
begin
  delete from app.wishes x where x.person = me and (x.category = wish.category or x.at < app.now() - interval '7 days');
  if not coalesce(yes, false) then return; end if;
  if wish.category !~ '^[a-z]{2,20}$' or (select count(*) from app.wishes x where x.person = me) >= 5 then perform app.fail('too_many_wishes'); end if;
  insert into app.wishes (person, category, at) values (me, wish.category, app.now());
  if (select count(*) from app.wishes x where x.category = wish.category and x.at > app.now() - interval '7 days') >= 3 then
    for w in select * from app.wishes x where x.category = wish.category and x.at > app.now() - interval '7 days' and not x.told loop
      perform app.push(w.person, 'wish', null, w.category);
      update app.wishes x set told = true where x.person = w.person and x.category = w.category;
    end loop;
  end if;
end $$;

------------------------------------------------------------------ Regeln, Aendern, Warteliste, Blockieren, Rueckmeldung

create or replace function public.accept_rules() returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  update app.profiles p set rules_at = coalesce(p.rules_at, app.now()) where p.id = app.uid();
  return public.me();
end $$;
create or replace function app.passed(me uuid) returns void language plpgsql stable as $$
begin
  if (select p.rules_at from app.profiles p where p.id = me) is null then perform app.fail('rules'); end if;
end $$;

-- Freie Plaetze an die Warteliste geben. Bis 48 Stunden vorher rueckt nach, wer Benachrichtigungen anhat (sonst erfaehrt man es nicht),
-- und kann danach noch frei absagen;
-- spaeter bekommen alle Wartenden einmal Bescheid und wer zuerst zusagt, ist dabei.
create or replace function app.fill(ev uuid) returns void language plpgsql as $$
declare e app.events; w app.waitlist; n int; novice boolean;
begin
  select * into e from app.events x where x.id = ev and x.status in ('open','on') and x.starts_at > app.now() for update skip locked;
  if e.id is null then return; end if;
  for w in select q.* from app.waitlist q join app.profiles p on p.id = q.person and p.banned_at is null where q.event = e.id order by q.at loop
    n := app.active(e.id); novice := app.is_new(w.person);
    exit when n >= e.max_n;
    continue when (not novice and n + app.held(e) >= e.max_n) or app.shut_out(e.id, w.person);
    if e.starts_at > app.now() + interval '48 hours' and exists (select 1 from app.push_subs s where s.person = w.person) then
      insert into app.members (event, person, joined_at, fresh) values (e.id, w.person, app.now(), novice)
        on conflict on constraint members_pkey do update set left_at = null, left_late = false, go = null, role = 'guest',
          offered = false, moved_ok = true, joined_at = excluded.joined_at, fresh = excluded.fresh;
      delete from app.waitlist q where q.event = e.id and q.person = w.person;
      perform app.push(w.person, 'seat', e.id);
    elsif not w.told then
      perform app.push(w.person, 'spot', e.id);
      update app.waitlist q set told = true where q.event = e.id and q.person = w.person;
    end if;
  end loop;
  if app.active(e.id) >= e.max_n then update app.waitlist q set told = false where q.event = e.id and q.told; end if;
end $$;

create or replace function public.wait(event uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  if not coalesce(yes, false) then delete from app.waitlist w where w.event = wait.event and w.person = me; return; end if;
  perform app.passed(me);
  select * into e from app.events x where x.id = wait.event for update;
  if e.id is null or e.status not in ('open','on') or e.starts_at <= app.now() or app.shut_out(e.id, me) then perform app.fail('closed'); end if;
  if exists (select 1 from app.members m where m.event = e.id and m.person = me and m.left_at is null) then return; end if;
  insert into app.waitlist (event, person, at) values (e.id, me, app.now()) on conflict do nothing;
  perform app.fill(e.id);
end $$;

create or replace function public.edit_event(event uuid, place text, starts timestamptz, minutes int, max_n int) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events; shifted boolean; changed boolean;
begin
  e := app.mine(event, me);
  if e.host is distinct from me then perform app.fail('not_host'); end if;
  if e.status not in ('open','on') or e.starts_at <= app.now() then perform app.fail('closed'); end if;
  if minutes is null or minutes not between 30 and 720 then perform app.fail('bad_duration'); end if;
  if place is null or char_length(trim(place)) not between 3 and 120 then perform app.fail('bad_place'); end if;
  if app.rude(place) then perform app.fail('rude'); end if;
  if max_n is null or max_n > 30 or max_n < e.min_n or max_n < app.active(e.id) then perform app.fail('bad_max'); end if;
  shifted := starts is distinct from e.starts_at or e.ends_at <> starts + make_interval(mins => minutes);
  changed := shifted or (trim(place) <> e.place and app.now() >= app.place_at(e));
  if starts is distinct from e.starts_at then
    if starts is null or starts < app.now() + interval '59 minutes' then perform app.fail('too_soon'); end if;
    if starts > app.now() + interval '60 days' then perform app.fail('too_far'); end if;
  end if;
  update app.events x set place = trim(edit_event.place), starts_at = starts, ends_at = starts + make_interval(mins => minutes), max_n = edit_event.max_n,
    decide_at = case when starts = e.starts_at or e.status = 'on' then x.decide_at
      else starts - case when starts < app.now() + interval '24 hours' then interval '30 minutes' else interval '2 hours' end end
    where x.id = e.id;
  if shifted then update app.members m set go = null, told = '{}' where m.event = e.id; end if;
  if changed then
    update app.members m set moved_ok = false where m.event = e.id and m.left_at is null and m.person <> me;
    perform app.push(m.person, 'moved', e.id) from app.members m where m.event = e.id and m.left_at is null and m.person <> me;
  end if;
  perform app.fill(e.id);
end $$;
create or replace function public.move_ok(event uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  e := app.mine(event, me);
  update app.members m set moved_ok = true where m.event = e.id and m.person = me;
end $$;

create or replace function public.block(person uuid, yes boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid();
begin
  if not coalesce(yes, false) then delete from app.blocks b where b.person = me and b.other = block.person; return; end if;
  if block.person = me or not exists (select 1 from app.members x join app.members y on y.event = x.event where x.person = me and y.person = block.person) then perform app.fail('not_found'); end if;
  insert into app.blocks (person, other, at) values (me, block.person, app.now()) on conflict do nothing;
  delete from app.likes l where (l.person = me and l.other = block.person) or (l.person = block.person and l.other = me);
end $$;

create or replace function public.feedback(body text, page text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid();
begin
  if body is null or char_length(trim(body)) not between 3 and 1000 then perform app.fail('too_long'); end if;
  if (select count(*) from app.feedback f where f.person = me and f.at > app.now() - interval '1 day') >= 20 then perform app.fail('slow_down'); end if;
  insert into app.feedback (person, body, page, at) values (me, trim(feedback.body), left(coalesce(feedback.page, ''), 200), app.now());
  perform app.push(p.id, 'feedback', null) from app.profiles p where p.admin and p.id <> me;
end $$;
create or replace function public.admin_feedback_done(id bigint) returns void language plpgsql security definer set search_path = '' as $$
begin
  perform app.admin();
  update app.feedback f set open = false where f.id = admin_feedback_done.id;
end $$;

-- Kalender: geheimer Schluessel je Person, damit die Kalender-App die eigenen Treffen ohne Anmeldung abholen kann
create table app.cal_keys (person uuid primary key references app.profiles(id) on delete cascade, key uuid not null unique default gen_random_uuid());
alter table app.cal_keys enable row level security;
revoke all on app.cal_keys from public, anon, authenticated;
create or replace function public.cal_key() returns text language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid();
begin
  insert into app.cal_keys (person) values (me) on conflict do nothing;
  return (select c.key::text from app.cal_keys c where c.person = me);
end $$;
-- Nur fuer die Edge Function cal. null = Schluessel unbekannt; ev null = alle kommenden Treffen
create or replace function app.cal_events(k uuid, ev uuid) returns jsonb language sql stable as $$
  select coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'category', e.category, 'district', e.district, 'place', case when app.sees_place(e, m.role) then e.place end, 'place_at', app.place_at(e),
      'starts', e.starts_at, 'ends', e.ends_at, 'open', e.status = 'open') order by e.starts_at)
    from app.members m join app.events e on e.id = m.event
    where m.person = p.id and m.left_at is null and e.status in ('open','on') and e.ends_at > app.now() - interval '1 day' and (ev is null or e.id = ev)), '[]')
  from app.cal_keys c join app.profiles p on p.id = c.person and p.banned_at is null where c.key = k $$;

-- Einziger Aufruf ohne Konto: Wer einen offenen Einladungscode hat, sieht was ansteht, ohne Namen und Adressen.
create or replace function public.preview(code text) returns jsonb language plpgsql security definer set search_path = '' as $$
begin
  if not exists (select 1 from app.invites i where i.code = upper(trim(preview.code)) and i.used_at is null) then return '[]'; end if;
  return coalesce((select jsonb_agg(q.j) from (select jsonb_build_object('category', e.category, 'district', e.district, 'starts', e.starts_at,
      'min', e.min_n, 'max', e.max_n, 'n', app.active(e.id), 'held', app.held(e)) j
    from app.events e where e.status in ('open','on') and e.starts_at > app.now() order by e.starts_at limit 6) q), '[]');
end $$;

------------------------------------------------------------------ Benachrichtigungen
-- Ablauf: Ausloeser legen Zeilen in app.outbox ab, die Edge Function "push" verschickt und loescht sie.
-- Inhalte von Chatnachrichten und Meldungen stehen nie in einer Benachrichtigung.

create table app.push_keys (one boolean primary key default true check (one), public_key text, private_key text, url text,
  hook text not null default gen_random_uuid()::text);
create table app.push_subs (
  endpoint text primary key, person uuid not null references app.profiles(id) on delete cascade,
  p256dh text not null, auth text not null, lang text not null default 'de', created_at timestamptz not null default now()
);
create index on app.push_subs (person);
create table app.outbox (
  id bigint generated always as identity primary key, person uuid not null references app.profiles(id) on delete cascade,
  kind text not null, event uuid references app.events(id) on delete cascade, name text, at timestamptz not null default now()
);
create index on app.outbox (person);
create index on app.outbox (event);
alter table app.push_keys enable row level security;
alter table app.push_subs enable row level security;
alter table app.outbox enable row level security;
alter table app.members add column seen_at timestamptz, add column pinged boolean not null default false, add column told text[] not null default '{}';

create or replace function app.push(who uuid, what text, e uuid, nm text default null) returns boolean language plpgsql as $$
begin
  if not exists (select 1 from app.push_subs s join app.profiles p on p.id = s.person where s.person = who and p.banned_at is null) then return false; end if;
  insert into app.outbox (person, kind, event, name) values (who, what, e, nm);
  return true;
end $$;

create or replace function app.on_member() returns trigger language plpgsql as $$
declare e app.events; nm text;
begin
  select * into e from app.events x where x.id = new.event;
  select p.name into nm from app.profiles p where p.id = new.person;
  if new.role <> 'host' and e.host is not null and e.host <> new.person then
    if new.left_at is null and (tg_op = 'INSERT' or old.left_at is not null) then perform app.push(e.host, 'joined', e.id, nm); end if;
    if tg_op = 'UPDATE' and new.left_at is not null and old.left_at is null and e.status in ('open','on') then perform app.push(e.host, 'left', e.id, nm); end if;
  end if;
  if tg_op = 'UPDATE' and new.offered and not old.offered then perform app.push(new.person, 'cohost', e.id); end if;
  return null;
end $$;
create trigger push_member after insert or update of left_at, offered on app.members for each row execute function app.on_member();

create or replace function app.on_event() returns trigger language plpgsql as $$
declare host text;
begin
  if tg_op = 'INSERT' then
    select p.name into host from app.profiles p where p.id = new.host;
    perform app.push(q.id, q.what, new.id, host) from (select p.id, case
        when p.id = new.host then case when new.round_of is not null then 'round_host' end
        when exists (select 1 from app.members m where m.event = new.round_of and m.person = p.id and m.left_at is null) then 'round'
        when app.mutual(p.id, new.host) then 'friend'
        when new.category = any(p.interests) or exists (select 1 from app.wishes w where w.person = p.id and w.category = new.category) then 'new' end what
      from app.profiles p) q where q.what is not null and not app.apart(q.id, new.host);
  elsif new.status is distinct from old.status then
    if new.status in ('on','cancelled') then
      perform app.push(m.person, new.status, new.id) from app.members m where m.event = new.id and m.left_at is null
        and not (coalesce(new.reason, '') in ('by_host','one_said_no','host_gone') and m.person is not distinct from auth.uid());
    end if;
    if new.status = 'done' or new.status = 'cancelled' and new.reason in ('too_few','one_said_no') then perform app.next_round(new); end if;
  end if;
  return null;
end $$;
create trigger push_event after insert or update of status on app.events for each row execute function app.on_event();

-- Eine Benachrichtigung pro ungelesenem Chat, wichtige Nachrichten immer. Wer den Chat gerade offen hat, bekommt keine.
create or replace function app.on_message() returns trigger language plpgsql as $$
declare m app.members;
begin
  for m in select * from app.members x where x.event = new.event and x.left_at is null and x.person <> new.author
      and not exists (select 1 from app.blocks b where b.person = x.person and b.other = new.author)
      and (x.seen_at is null or x.seen_at < app.now() - interval '15 seconds') and (new.relevant or not x.pinged) loop
    if app.push(m.person, case when new.relevant then 'relevant' else 'chat' end, new.event) then
      update app.members x set pinged = true where x.event = m.event and x.person = m.person;
    end if;
  end loop;
  return null;
end $$;
create trigger push_message after insert on app.messages for each row execute function app.on_message();

create or replace function app.on_report() returns trigger language plpgsql as $$
begin
  perform app.push(p.id, 'report', null) from app.profiles p where p.admin and p.id is distinct from new.reporter;
  return null;
end $$;
create trigger push_report after insert on app.reports for each row execute function app.on_report();

-- Zeitgesteuerte Hinweise, jeder hoechstens einmal pro Person und Treffen
create or replace function app.remind() returns void language plpgsql as $$
declare r record;
begin
  for r in
    select m.event, m.person, k.what from app.events e join app.members m on m.event = e.id and m.left_at is null
    cross join lateral (select case
      when e.status = 'open' and app.active(e.id) = 2 and app.now() between e.decide_at - interval '24 hours' and e.decide_at and m.go is null then 'two'
      when e.status = 'open' and m.role = 'host' and app.active(e.id) between 3 and e.min_n - 1 and not e.host_ok
        and app.now() between e.decide_at - interval '24 hours' and e.decide_at then 'low'
      when e.status = 'on' and app.now() between e.starts_at - interval '35 minutes' and e.starts_at then 'soon'
      when e.status = 'on' and app.now() between e.ends_at and e.ends_at + interval '23 hours' and not m.present and not m.objected and m.role <> 'host' then 'missing'
      when e.status = 'on' and app.now() between e.ends_at and e.ends_at + interval '23 hours' and m.present then 'after'
    end what) k
    where e.status in ('open','on') and k.what is not null and not k.what = any(m.told)
  loop
    if app.push(r.person, r.what, r.event) then
      update app.members m set told = m.told || r.what where m.event = r.event and m.person = r.person;
    end if;
  end loop;
end $$;

create or replace function public.push_key() returns text language plpgsql security definer set search_path = '' as $$
begin perform app.uid(); return (select k.public_key from app.push_keys k); end $$;

-- Nur bekannte Push-Dienste, damit der Server nicht an beliebige Adressen sendet
create or replace function public.push_on(endpoint text, p256dh text, auth text, lang text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); known boolean;
begin
  if char_length(endpoint) > 1000 or char_length(p256dh) > 200 or char_length(auth) > 100
    or endpoint !~ '^https://(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)/' then
    perform app.fail('bad_push'); end if;
  known := exists (select 1 from app.push_subs s where s.endpoint = push_on.endpoint and s.person = me);
  insert into app.push_subs (endpoint, person, p256dh, auth, lang)
    values (push_on.endpoint, me, push_on.p256dh, push_on.auth, case when push_on.lang = 'en' then 'en' else 'de' end)
    on conflict on constraint push_subs_pkey do update set person = excluded.person, p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang;
  delete from app.push_subs s where s.person = me and s.endpoint not in
    (select x.endpoint from app.push_subs x where x.person = me order by x.endpoint = push_on.endpoint desc, x.created_at desc limit 5);
  if not known then perform app.push(me, 'hello', null); end if;
end $$;

create or replace function public.push_off(endpoint text) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid();
begin delete from app.push_subs s where s.endpoint = push_off.endpoint and s.person = me; end $$;

------------------------------------------------------------------ Live-Signale
-- Offene Apps erfahren sofort, dass sich etwas geaendert hat. Ein Signal enthaelt nie Inhalte; jede App laedt mit den eigenen Rechten nach.
-- Kanal "alle": irgendein Treffen hat sich geaendert, hoechstens ein Signal pro Transaktion. Kanal "p-<Person>": neue Nachricht im Chat.
create or replace function app.signal() returns trigger language plpgsql as $$
begin
  if to_regprocedure('realtime.send(jsonb,text,text,boolean)') is null then return null; end if;   -- Demo und Tests
  if tg_table_name = 'messages' then
    perform realtime.send(jsonb_build_object('event', new.event), 'chat', 'p-' || m.person, true) from app.members m where m.event = new.event and m.left_at is null
      and not exists (select 1 from app.blocks b where b.person = m.person and b.other = new.author);
  elsif current_setting('app.signal', true) is distinct from txid_current()::text then
    perform set_config('app.signal', txid_current()::text, true);
    perform realtime.send('{}'::jsonb, 'treffen', 'alle', true);
  end if;
  return null;
exception when others then return null;   -- ein Signal darf nie eine Zusage verhindern
end $$;
create trigger signal after insert or delete or update of status, place, starts_at, ends_at, max_n, host_ok, repeats, host on app.events for each row execute function app.signal();
create trigger signal after insert or delete or update of role, offered, go, left_at, present, objected, verdict, moved_ok on app.members for each row execute function app.signal();
create trigger signal after insert or delete on app.waitlist for each row execute function app.signal();
create trigger signal after insert on app.vouches for each row execute function app.signal();
create trigger signal after insert on app.messages for each row execute function app.signal();

------------------------------------------------------------------ Rechte

revoke all on all tables in schema app from public, anon, authenticated;
revoke execute on all functions in schema app from public, anon, authenticated;
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('me','join_app','update_me','set_avatar','accept_rules','cal_key','wait','edit_event','move_ok','block','feedback','admin_feedback_done','delete_me','feed','event_detail','create_event','join_event',
      'leave_event','cancel_event','answer','offer_cohost','answer_cohost','door','checkin','confirm_present','object','vouch','chat','say',
      'report','end_round','again','circle','wishes','wish','push_key','push_on','push_off','admin_overview','admin_invite','admin_close') loop
    execute 'revoke execute on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $$;
revoke execute on function public.preview(text) from public;
grant execute on function public.preview(text) to anon, authenticated;

------------------------------------------------------------------ Nur Supabase: Aufraeumen und Erinnern alle 10 Minuten
create extension if not exists pg_cron;
select cron.schedule('onlyfriends-settle', '*/10 * * * *', 'select app.settle(); select app.remind();');

------------------------------------------------------------------ Nur Supabase: Versand anstossen
create extension if not exists pg_net;
create or replace function app.send_push() returns trigger language plpgsql as $$
declare k app.push_keys;
begin
  select * into k from app.push_keys;
  if k.url is not null then
    perform net.http_post(url := k.url, body := '{}'::jsonb, headers := jsonb_build_object('Content-Type', 'application/json', 'x-hook', k.hook));
  end if;
  return null;
exception when others then return null;   -- eine Benachrichtigung darf nie eine Zusage verhindern
end $$;
revoke execute on function app.send_push() from public, anon, authenticated;
create trigger send_push after insert on app.outbox for each statement execute function app.send_push();

-- Danach die Edge Function aus supabase/functions/push hochladen (ohne JWT-Pruefung) und hier die eigene Projekt-URL eintragen:
insert into app.push_keys (url) values (null);   -- 'https://DEIN-PROJEKT.supabase.co/functions/v1/push'

-- Dein persoenlicher Startcode. Wer ihn einloest, wird Admin. Er steht nach dem Ausfuehren unten im Ergebnis.
insert into app.invites (code, admin) values (app.new_code(), true) returning code as dein_startcode;

------------------------------------------------------------------ Nur Supabase: wer welche Live-Signale hoeren darf (senden darf niemand)
create policy "Eigene Live-Signale" on realtime.messages for select to authenticated
  using (extension = 'broadcast' and (select realtime.topic()) in ('alle', 'p-' || (select auth.uid())));
