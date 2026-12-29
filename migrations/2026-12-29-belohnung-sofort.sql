-- Fuer Belohnungen zaehlt ein Treffen gleich nach dem Ende, wenn man eingecheckt war und mindestens ein Gast da war.
-- Die Zuverlaessigkeit (app.score) wartet weiter die Einspruchsfrist von 24 Stunden ab.
create or replace function app.been(who uuid) returns jsonb language sql stable as $$
  select jsonb_build_object('came', count(*), 'hosted', count(*) filter (where m.role = 'host'))
  from app.members m join app.events e on e.id = m.event
  where m.person = who and m.left_at is null and (m.verdict = 'present' or (m.verdict is null and m.present and e.status = 'on' and e.ends_at <= app.now()
    and exists (select 1 from app.members g where g.event = e.id and g.left_at is null and g.present and g.role <> 'host'))) $$;
do $do$
declare d text := pg_get_functiondef('app.goals_of(uuid)'::regprocedure); a text := '(select app.score(who) score, app.met(who) met) x';
begin
  if position(a in d) = 0 then raise exception 'Stelle fehlt'; end if;
  execute replace(d, a, '(select app.been(who) score, app.met(who) met) x');
end $do$;
revoke execute on function app.been(uuid) from public, anon, authenticated;
