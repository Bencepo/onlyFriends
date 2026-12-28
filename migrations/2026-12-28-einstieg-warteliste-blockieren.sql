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
  changed := shifted or trim(place) <> e.place;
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
do $do$
declare r record; d text;
begin
  for r in select * from (values
    ('public.me()', $a$'admin', p.admin, 'avatar',$a$, $b$'admin', p.admin, 'rules', p.rules_at is not null, 'avatar',$b$),
    ('public.join_app(text,text,text[],text,boolean)', $a$  insert into app.profiles (id,$a$, $b$  if app.rude(join_app.name) then perform app.fail('rude'); end if;
  insert into app.profiles (id,$b$),
    ('app.settle()', $a$  for e in select * from app.events where not purged$a$, $b$  delete from app.waitlist w using app.events v where v.id = w.event and (v.status not in ('open','on') or v.starts_at <= app.now());
  perform app.fill(q.event) from (select distinct w.event from app.waitlist w) q;

  for e in select * from app.events where not purged$b$),
    ('app.card(app.events,uuid)', $a$    'me', case when m.person is not null then$a$, $b$    'waiting', (select count(*) from app.waitlist w where w.event = e.id),
    'my_wait', (select (select count(*) from app.waitlist q where q.event = e.id and q.at <= w.at) from app.waitlist w where w.event = e.id and w.person = me),
    'blocked_here', exists (select 1 from app.members k join app.blocks b on b.person = me and b.other = k.person where k.event = e.id and k.left_at is null),
    'me', case when m.person is not null then$b$),
    ('app.card(app.events,uuid)', $a$'offered', m.offered, 'go',$a$, $b$'offered', m.offered, 'moved', not m.moved_ok, 'go',$b$),
    ('public.feed()', $a$e.starts_at > app.now())
$a$, $b$e.starts_at > app.now() and not app.shut_out(e.id, me))
$b$),
    ('public.event_detail(uuid)', $a$e.starts_at <= app.now())) then$a$, $b$e.starts_at <= app.now()))
    or ((m.person is null or m.left_at is not null) and app.shut_out(e.id, me)) then$b$),
    ('public.create_event(text,text[],text,text,timestamptz,integer,integer,integer,text,boolean,integer)', $a$begin
  if starts <$a$, $b$begin
  perform app.passed(me);
  if app.rude(place) or app.rude(welcome) then perform app.fail('rude'); end if;
  if starts <$b$),
    ('public.join_event(uuid)', $a$  perform app.settle();$a$, $b$  perform app.passed(me);
  perform app.settle();$b$),
    ('public.join_event(uuid)', $a$  if app.active(e.id) >= e.max_n$a$, $b$  if app.shut_out(e.id, me) then perform app.fail('closed'); end if;
  if app.active(e.id) >= e.max_n$b$),
    ('public.join_event(uuid)', $a$offered = false, joined_at$a$, $b$offered = false, moved_ok = true, joined_at$b$),
    ('public.join_event(uuid)', $a$  delete from app.wishes w$a$, $b$  delete from app.waitlist w where w.event = e.id and w.person = me;
  delete from app.wishes w$b$),
    ('public.leave_event(uuid)', $a$left_late = e.spontaneous or e.starts_at < app.now() + interval '24 hours',$a$, $b$left_late = m.moved_ok and (e.spontaneous or e.starts_at < app.now() + interval '24 hours'),$b$),
    ('public.leave_event(uuid)', $a$  n := app.active(e.id);$a$, $b$  perform app.fill(e.id);
  n := app.active(e.id);$b$),
    ('public.chat(uuid)', $a$join app.profiles p on p.id = q.author)$a$, $b$join app.profiles p on p.id = q.author
      where not exists (select 1 from app.blocks b where b.person = me and b.other = q.author))$b$),
    ('public.say(uuid,text,boolean)', $a$  if (select count(*) from app.messages m where m.event = e.id and m.author = me$a$, $b$  if app.rude(say.body) then perform app.fail('rude'); end if;
  if (select count(*) from app.messages m where m.event = e.id and m.author = me$b$),
    ('public.again(uuid,uuid,boolean)', $a$    or exists (select 1 from app.reports r$a$, $b$    or app.apart(me, again.person) or exists (select 1 from app.reports r$b$),
    ('public.circle()', $a$'met', app.met(me), 'to_go'$a$, $b$'met', app.met(me),
    'blocked', coalesce((select jsonb_agg(jsonb_build_object('id', p.id, 'name', p.name) order by p.name) from app.blocks b join app.profiles p on p.id = b.other where b.person = me), '[]'), 'to_go'$b$),
    ('public.admin_overview()', $a$    'invites', coalesce($a$, $b$    'feedback', coalesce((select jsonb_agg(jsonb_build_object('id', f.id, 'body', f.body, 'page', f.page, 'at', f.at, 'name', p.name) order by f.at desc) from app.feedback f left join app.profiles p on p.id = f.person where f.open), '[]'),
    'invites', coalesce($b$),
    ('app.on_event()', $a$q where q.what is not null;$a$, $b$q where q.what is not null and not app.apart(q.id, new.host);$b$),
    ('app.on_message()', $a$x.person <> new.author$a$, $b$x.person <> new.author
      and not exists (select 1 from app.blocks b where b.person = x.person and b.other = new.author)$b$)
  ) v(f, a, b)
  loop
    d := pg_get_functiondef(r.f::regprocedure);
    if (length(d) - length(replace(d, r.a, ''))) / length(r.a) <> 1 then raise exception 'Stelle nicht eindeutig: % %', r.f, r.a; end if;
    execute replace(d, r.a, r.b);
  end loop;
end $do$;
revoke execute on all functions in schema app from public, anon, authenticated;
revoke execute on function public.accept_rules(), public.wait(uuid,boolean), public.edit_event(uuid,text,timestamptz,integer,integer), public.move_ok(uuid), public.block(uuid,boolean), public.feedback(text,text), public.admin_feedback_done(bigint) from public, anon;
grant execute on function public.accept_rules(), public.wait(uuid,boolean), public.edit_event(uuid,text,timestamptz,integer,integer), public.move_ok(uuid), public.block(uuid,boolean), public.feedback(text,text), public.admin_feedback_done(bigint) to authenticated;
update app.profiles set rules_at = now();
