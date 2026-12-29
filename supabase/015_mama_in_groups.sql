-- টং database, update 15: টং-এর মামা in group chats.
-- Run once, after 014: SQL Editor → New query → paste all of this → Run.
--
-- Mama's group messages are made only here, by the database, from a fixed list of kinds
-- (tea, a question, a joke, "who's coming", help, hello, welcome, birthday, a quiet-group nudge).
-- The app can ask for a kind but can never make Mama say its own words, and nobody can send a
-- message "as Mama": any message that claims to be his is turned back into a normal one.
-- Where: friends/study groups (also on his own) and the open lounge (only when someone calls him).
-- Never in anonymous rooms, coaching/class/teacher groups or one-to-one chats.

alter table public.messages add column by_mama boolean not null default false;
alter table public.messages add column mama jsonb;      -- { "k": kind, "n": a name, "i": a random number }
alter table public.messages add column mama_key text;   -- so he says each one-off thing only once
create unique index messages_mama_once on public.messages (chat_id, mama_key) where mama_key is not null;

-- Runs after the sender check. Only Mama's own functions (which switch "tong.mama" on for one
-- insert) can make a Mama message; everything else is a normal message from its sender.
create function private.mama_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.by_mama and coalesce(current_setting('tong.mama', true), '') = 'yes' then
    new.author_id := null; new.anon := false; new.anon_tag := null;
  else
    new.by_mama := false; new.mama := null; new.mama_key := null;
  end if;
  return new;
end $$;
create trigger messages_zz_mama before insert on public.messages
  for each row execute function private.mama_guard();

-- 'friends' (he may also speak on his own), 'lounge' (only when called), or null (not here).
create function private.mama_place(c uuid) returns text
language sql stable security definer set search_path = '' as $$
  select case
    when ch.kind <> 'group' or ch.anon_only then null
    when ch.open then 'lounge'
    when ch.group_type in ('friends', 'study') then 'friends'
    when ch.group_type is null and not exists (
      select 1 from public.chat_members m join public.profiles p on p.id = m.user_id
      where m.chat_id = ch.id and p.role = 'teacher') then 'friends'
    else null end
  from public.chats ch where ch.id = c
$$;

create function private.mama_post(c uuid, said jsonb, once text, words text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform set_config('tong.mama', 'yes', true);
  insert into public.messages (chat_id, text, by_mama, mama, mama_key)
    values (c, left(words, 4000), true, said, once)
    on conflict (chat_id, mama_key) where mama_key is not null do nothing;
  perform set_config('tong.mama', '', true);
end $$;

-- "@মামা …" in a group: one of the fixed kinds. At most one every 10 seconds and 40 a day per chat.
create function public.call_mama(chat uuid, what text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); who text; place text;
begin
  if me is null or not private.is_member(chat) then return; end if;
  if what not in ('hi', 'tea', 'question', 'joke', 'who', 'help') then return; end if;
  place := private.mama_place(chat);
  if place is null then return; end if;
  if exists (select 1 from public.messages where chat_id = chat and by_mama and created_at > now() - interval '10 seconds') then return; end if;
  if (select count(*) from public.messages where chat_id = chat and by_mama and created_at > now() - interval '1 day') >= 40 then return; end if;
  select name into who from public.profiles where id = me;
  perform private.mama_post(chat, jsonb_build_object('k', what, 'n', who, 'i', floor(random() * 1000)::int), null,
    case what when 'tea' then '☕ ' || who || ' সবার জন্য চা অর্ডার দিছে!' when 'who' then who || ' জানতে চায়: কে কে আসতেছো?' else 'মামা ☕' end);
end $$;

-- Called when someone opens a friends/study group. Mama says what's due, each thing only once:
-- hello in a new group, welcome to people added later, shared birthdays (update 14), a nudge if it went quiet.
create function public.mama_daily(chat uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); made timestamptz; today date := (now() at time zone 'Asia/Dhaka')::date; r record; last record;
begin
  if me is null or not private.is_member(chat) or private.mama_place(chat) is distinct from 'friends' then return; end if;
  select created_at into made from public.chats where id = chat;
  if made > now() - interval '7 days' then
    perform private.mama_post(chat, jsonb_build_object('k', 'hello'), 'hello', 'নতুন আড্ডা! আমি মামা ☕');
  end if;
  for r in select m.user_id, p.name from public.chat_members m join public.profiles p on p.id = m.user_id
           where m.chat_id = chat and m.joined_at > made + interval '1 hour' and m.joined_at > now() - interval '7 days' loop
    perform private.mama_post(chat, jsonb_build_object('k', 'welcome', 'n', r.name), 'welcome:' || r.user_id, 'স্বাগতম ' || r.name || '! 👋');
  end loop;
  -- only birthdays their owners chose to share; everyone here is in a friends/study group with them
  if to_regclass('public.birthdays') is not null then
    for r in execute 'select b.user_id, p.name from public.birthdays b join public.chat_members m on m.user_id = b.user_id and m.chat_id = $1
                      join public.profiles p on p.id = b.user_id
                      where b.share and b.month = extract(month from $2) and (b.day = extract(day from $2)
                        or (b.month = 2 and b.day = 29 and extract(day from $2) = 28
                            and extract(day from ($2 + 1)) = 1))' using chat, today loop
      perform private.mama_post(chat, jsonb_build_object('k', 'bday', 'n', r.name), 'bday:' || r.user_id || ':' || today, '🎂 আজ ' || r.name || '-এর জন্মদিন!');
    end loop;
  end if;
  select id, created_at into last from public.messages where chat_id = chat and not by_mama and not deleted order by created_at desc limit 1;
  if last.id is not null and last.created_at < now() - interval '10 days' then
    perform private.mama_post(chat, jsonb_build_object('k', 'quiet'), 'quiet:' || last.id, 'এই গ্রুপের কাপটা অনেকদিন ঠান্ডা ☕');
  end if;
end $$;

revoke execute on function public.call_mama(uuid, text) from public, anon;
revoke execute on function public.mama_daily(uuid) from public, anon;
grant execute on function public.call_mama(uuid, text) to authenticated;
grant execute on function public.mama_daily(uuid) to authenticated;
revoke execute on function private.mama_post(uuid, jsonb, text, text) from public, anon, authenticated;
revoke execute on function private.mama_place(uuid) from public, anon, authenticated;
