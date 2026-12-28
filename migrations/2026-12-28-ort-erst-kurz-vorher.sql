-- Genauer Treffpunkt: Gaeste sehen ihn erst 2 Stunden vor Beginn, Host und Co-Host immer. Vorher steht nur der Stadtteil da.
create or replace function app.place_at(e app.events) returns timestamptz language sql stable as $$ select e.starts_at - interval '2 hours' $$;
create or replace function app.sees_place(e app.events, role text) returns boolean language sql stable as $$
  select role <> 'guest' or (e.status <> 'cancelled' and app.now() >= app.place_at(e)) $$;
do $do$
declare r record; d text;
begin
  for r in select * from (values
    ('app.card(app.events,uuid)', $a$'place', case when m.person is not null and m.left_at is null then e.place end,$a$, $b$'place', case when m.person is not null and m.left_at is null and app.sees_place(e, m.role) then e.place end, 'place_at', app.place_at(e),$b$),
    ('app.cal_events(uuid,uuid)', $a$'place', e.place,$a$, $b$'place', case when app.sees_place(e, m.role) then e.place end, 'place_at', app.place_at(e),$b$),
    ('public.edit_event(uuid,text,timestamptz,integer,integer)', $a$changed := shifted or trim(place) <> e.place;$a$, $b$changed := shifted or (trim(place) <> e.place and app.now() >= app.place_at(e));$b$)
  ) v(f, a, b)
  loop
    d := pg_get_functiondef(r.f::regprocedure);
    if (length(d) - length(replace(d, r.a, ''))) / length(r.a) <> 1 then raise exception 'Stelle nicht eindeutig: % %', r.f, r.a; end if;
    execute replace(d, r.a, r.b);
  end loop;
end $do$;
revoke execute on all functions in schema app from public, anon, authenticated;
