-- OnlyFriends: Datenbank und Regeln.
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
  created_at timestamptz not null default now()
);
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

create or replace function app.cancel(e uuid, why text) returns void language sql as $$
  update app.events set status = 'cancelled', reason = why, closed_at = app.now()
  where id = e and status in ('open','on') $$;

-- Bringt alle faelligen Events auf den aktuellen Stand.
create or replace function app.settle() returns void language plpgsql as $$
declare e app.events; n int; yes int; guests int;
begin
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

create or replace function app.card(e app.events, me uuid) returns jsonb language sql stable as $$
  select jsonb_build_object(
    'id', e.id, 'category', e.category, 'traits', e.traits, 'district', e.district,
    'starts', e.starts_at, 'ends', e.ends_at, 'decide', e.decide_at,
    'min', e.min_n, 'max', e.max_n, 'n', app.active(e.id),
    'spontaneous', e.spontaneous, 'status', e.status, 'reason', e.reason, 'host_ok', e.host_ok, 'purged', e.purged,
    'host', (select jsonb_build_object('id', p.id, 'name', p.name, 'score', app.score(p.id)) from app.profiles p where p.id = e.host),
    'place', case when m.person is not null and m.left_at is null then e.place end,
    'me', case when m.person is not null then jsonb_build_object('role', m.role, 'offered', m.offered, 'go', m.go,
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
    'admin', p.admin, 'banned', p.banned_at is not null, 'ban_reason', p.ban_reason, 'score', app.score(p.id), 'now', app.now());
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
    where (e.status in ('open','on') and e.starts_at > app.now())
       or exists (select 1 from app.members m where m.event = e.id and m.person = me and e.ends_at > app.now() - interval '30 days')), '[]');
end $$;

create or replace function public.event_detail(event uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events; m app.members; j jsonb;
begin
  perform app.settle();
  select * into e from app.events x where x.id = event_detail.event;
  select * into m from app.members x where x.event = e.id and x.person = me;
  if e.id is null or (m.person is null and (e.status not in ('open','on') or e.starts_at <= app.now())) then perform app.fail('not_found'); end if;
  j := app.card(e, me);
  if m.person is not null and m.left_at is null then
    j := j || jsonb_build_object(
      'people', (select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name, 'role', x.role, 'offered', x.offered,
          'go', x.go, 'present', x.present, 'objected', x.objected, 'verdict', x.verdict, 'score', app.score(p.id),
          'vouches', (select count(*) from app.vouches v where v.event = e.id and v.person = p.id),
          'vouched', exists (select 1 from app.vouches v where v.event = e.id and v.person = p.id and v.by_person = me))
          order by (x.role = 'host') desc, (x.role = 'cohost') desc, x.joined_at)
        from app.members x join app.profiles p on p.id = x.person where x.event = e.id and x.left_at is null),
      'welcome', case when not m.welcomed and m.role = 'guest' and app.now() < e.ends_at then nullif(e.welcome, '') end);
    update app.members x set welcomed = true where x.event = e.id and x.person = me and not x.welcomed;
  end if;
  return j;
end $$;

create or replace function public.create_event(category text, traits text[], district text, place text,
  starts timestamptz, minutes int, min_n int, max_n int, welcome text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); id uuid; spont boolean := starts < app.now() + interval '24 hours';
begin
  if starts < app.now() + interval '59 minutes' then perform app.fail('too_soon'); end if;
  if starts > app.now() + interval '60 days' then perform app.fail('too_far'); end if;
  if minutes is null or minutes not between 30 and 720 then perform app.fail('bad_duration'); end if;
  if min_n is null or max_n is null or min_n < 3 or max_n > 30 or min_n > max_n then perform app.fail('bad_size'); end if;
  if char_length(trim(place)) not between 3 and 120 then perform app.fail('bad_place'); end if;
  if char_length(coalesce(welcome, '')) > 300 then perform app.fail('too_long'); end if;
  if (select count(*) from app.events e where e.host = me and e.status in ('open','on') and e.starts_at > app.now()) >= 5
    then perform app.fail('too_many'); end if;
  insert into app.events (host, category, traits, district, place, starts_at, ends_at, decide_at, min_n, max_n, welcome, spontaneous)
    values (me, create_event.category, create_event.traits[1:8], create_event.district, trim(create_event.place), starts,
      starts + make_interval(mins => minutes), starts - case when spont then interval '30 minutes' else interval '2 hours' end,
      create_event.min_n, create_event.max_n, trim(coalesce(create_event.welcome, '')), spont)
    returning events.id into id;
  insert into app.members (event, person, role, joined_at) values (id, me, 'host', app.now());
  return id;
end $$;

create or replace function public.join_event(event uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  perform app.settle();
  select * into e from app.events x where x.id = join_event.event for update;   -- Sperre: der letzte Platz geht nur einmal weg
  if e.id is null or e.status not in ('open','on') or e.starts_at <= app.now() then perform app.fail('closed'); end if;
  if exists (select 1 from app.members m where m.event = e.id and m.person = me and m.left_at is null) then return; end if;
  if app.active(e.id) >= e.max_n then perform app.fail('full'); end if;
  insert into app.members (event, person, joined_at) values (e.id, me, app.now())
    on conflict on constraint members_pkey do update set left_at = null, left_late = false, go = null, role = 'guest',
      offered = false, joined_at = excluded.joined_at;
end $$;

create or replace function public.leave_event(event uuid) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events; n int;
begin
  e := app.mine(event, me);
  if e.host = me then perform app.fail('host_cannot_leave'); end if;
  if e.status not in ('open','on') or e.starts_at <= app.now() then perform app.fail('closed'); end if;
  update app.members m set left_at = app.now(), left_late = e.spontaneous or e.starts_at < app.now() + interval '24 hours',
    role = 'guest', offered = false where m.event = e.id and m.person = me;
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

create or replace function public.chat(event uuid) returns jsonb language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  e := app.mine(event, me);
  return coalesce((select jsonb_agg(jsonb_build_object('id', q.id, 'who', p.name, 'mine', q.author = me, 'body', q.body,
      'relevant', q.relevant, 'at', q.at) order by q.id)
    from (select * from app.messages m where m.event = e.id order by m.id desc limit 200) q join app.profiles p on p.id = q.author), '[]');
end $$;

create or replace function public.say(event uuid, body text, relevant boolean) returns void language plpgsql security definer set search_path = '' as $$
declare me uuid := app.uid(); e app.events;
begin
  e := app.mine(event, me, coalesce(relevant, false));
  if e.purged or app.now() > (case when e.status = 'cancelled' then e.closed_at else e.ends_at end) + interval '48 hours' then perform app.fail('chat_closed'); end if;
  if char_length(trim(say.body)) not between 1 and 500 then perform app.fail('too_long'); end if;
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
    'invites', coalesce((select jsonb_agg(i.code order by i.created_at desc) from app.invites i where i.used_at is null), '[]'),
    'reports', coalesce((select jsonb_agg(jsonb_build_object('id', r.id, 'reason', r.reason, 'at', r.at, 'person', p.name,
        'reporter', q.name, 'category', e.category, 'starts', e.starts_at,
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

------------------------------------------------------------------ Rechte

revoke all on all tables in schema app from public, anon, authenticated;
revoke execute on all functions in schema app from public, anon, authenticated;
do $$ declare f text; begin
  for f in select p.oid::regprocedure::text from pg_proc p join pg_namespace n on n.oid = p.pronamespace
    where n.nspname = 'public' and p.proname in ('me','join_app','update_me','delete_me','feed','event_detail','create_event','join_event',
      'leave_event','cancel_event','answer','offer_cohost','answer_cohost','door','checkin','confirm_present','object','vouch','chat','say',
      'report','admin_overview','admin_invite','admin_close') loop
    execute 'revoke execute on function ' || f || ' from public, anon';
    execute 'grant execute on function ' || f || ' to authenticated';
  end loop;
end $$;

------------------------------------------------------------------ Nur Supabase: Aufraeumen alle 10 Minuten
create extension if not exists pg_cron;
select cron.schedule('onlyfriends-settle', '*/10 * * * *', 'select app.settle()');

-- Dein persoenlicher Startcode. Wer ihn einloest, wird Admin. Er steht nach dem Ausfuehren unten im Ergebnis.
insert into app.invites (code, admin) values (app.new_code(), true) returning code as dein_startcode;
