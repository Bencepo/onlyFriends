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
  select coalesce((select jsonb_agg(jsonb_build_object('id', e.id, 'category', e.category, 'district', e.district, 'place', e.place,
      'starts', e.starts_at, 'ends', e.ends_at, 'open', e.status = 'open') order by e.starts_at)
    from app.members m join app.events e on e.id = m.event
    where m.person = p.id and m.left_at is null and e.status in ('open','on') and e.ends_at > app.now() - interval '1 day' and (ev is null or e.id = ev)), '[]')
  from app.cal_keys c join app.profiles p on p.id = c.person and p.banned_at is null where c.key = k $$;
revoke execute on function app.cal_events(uuid,uuid) from public, anon, authenticated;
revoke execute on function public.cal_key() from public, anon;
grant execute on function public.cal_key() to authenticated;
