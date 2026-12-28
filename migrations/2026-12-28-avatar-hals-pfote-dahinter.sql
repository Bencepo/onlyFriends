-- Tattoos fallen weg, dafuer drei neue Plaetze: 5 Hals, 6 Pfote, 7 dahinter
do $do$
declare c text; d text; a text := 'for i in 3..5 loop';
begin
  select conname into strict c from pg_constraint where conrelid = 'app.profiles'::regclass and pg_get_constraintdef(oid) like '%avatar%';
  execute format('alter table app.profiles drop constraint %I', c);
  alter table app.profiles add constraint profiles_avatar_check check (avatar ~ '^[a-z]{1,12}-[0-9](-[a-z0]{1,12}){3}((-[a-z0]{1,12}){2})?$');
  d := pg_get_functiondef('public.set_avatar(text)'::regprocedure);
  if position(a in d) = 0 then raise exception 'Stelle fehlt'; end if;
  execute replace(d, a, 'for i in 3..7 loop');
end $do$;
update app.goals set part = '6-kaese' where part = '5-kaese';
update app.goals set part = '7-logo' where part = '5-logo';
update app.goals set part = '5-medaille' where part = '5-stern';
