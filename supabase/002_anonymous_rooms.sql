-- PoraShona database, update 2: the Anonymous tab.
-- Run once, after schema.sql: SQL Editor → New query → paste all of this → Run.
--
-- Anonymous rooms are open to everyone signed in, and every message in them is
-- anonymous. That is enforced here, not only in the app: whatever the app
-- sends, a message in such a room is stored without its sender.

alter table public.chats add column anon_only boolean not null default false;

create or replace function private.on_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sign in first'; end if;
  if (select anon_only from public.chats where id = new.chat_id) then new.anon := true; end if;
  new.author_id := me;
  new.created_at := now();
  new.deleted := false;
  new.answers := '{}';
  new.anon_tag := null;
  if new.anon then
    insert into private.anon_authors values (new.id, me);
    new.anon_tag := left(md5((select secret from private.settings) || me::text || new.chat_id::text), 12);
    new.author_id := null;
  end if;
  return new;
end $$;

-- A new anonymous room anyone can join. Returns its id.
create function public.create_anon_room(room_name text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c uuid;
begin
  if me is null then raise exception 'sign in first'; end if;
  if char_length(btrim(coalesce(room_name, ''))) = 0 then raise exception 'name the room'; end if;
  insert into public.chats (name, kind, open, anon_only) values (left(btrim(room_name), 60), 'group', true, true) returning id into c;
  insert into public.chat_members (chat_id, user_id) values (c, me);
  return c;
end $$;
revoke execute on function public.create_anon_room(text) from public, anon;
grant execute on function public.create_anon_room(text) to authenticated;

-- new rooms reach everyone without a reload
alter publication supabase_realtime add table public.chats;

insert into public.chats (name, kind, open, anon_only) values
  ('বেনামে আড্ডা', 'group', true, true),
  ('Exam stress', 'group', true, true),
  ('Confessions', 'group', true, true);
