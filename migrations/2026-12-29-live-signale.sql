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

revoke execute on function app.signal() from public, anon, authenticated;

------------------------------------------------------------------ Nur Supabase: wer welche Live-Signale hoeren darf (senden darf niemand)
create policy "Eigene Live-Signale" on realtime.messages for select to authenticated
  using (extension = 'broadcast' and (select realtime.topic()) in ('alle', 'p-' || (select auth.uid())));
