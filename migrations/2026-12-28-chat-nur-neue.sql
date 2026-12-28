-- Chat: beim Nachladen nur Nachrichten nach der letzten bekannten
do $do$
declare d text := pg_get_functiondef('public.chat(uuid)'::regprocedure); a text := 'where m.event = e.id order by m.id desc limit 200';
begin
  if position(a in d) = 0 or position('chat(event uuid)' in d) = 0 then raise exception 'Stelle fehlt'; end if;
  drop function public.chat(uuid);
  execute replace(replace(d, 'chat(event uuid)', 'chat(event uuid, since bigint DEFAULT 0)'), a, 'where m.event = e.id and m.id > coalesce(since, 0) order by m.id desc limit 200');
end $do$;
revoke execute on function public.chat(uuid, bigint) from public, anon;
grant execute on function public.chat(uuid, bigint) to authenticated;
