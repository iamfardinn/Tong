-- টং database, update 19: Mama chats in groups too ("@মামা kemon acho", "@mama are you married?").
-- Run after 018: SQL Editor → New query → paste all of this → Run. Safe to run again.
--
-- Still no free text from Mama: the app sends only the NAME of one of his conversation topics (a short code like
-- "howareyou", checked here to be plain letters), and each phone shows that topic's words in its own language.
-- Limits: one every 4 seconds (so a chat with him flows) and 40 a day per chat; same places (friends/study groups, the lounge).
create or replace function public.call_mama_talk(chat uuid, topic text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); who text;
begin
  if me is null or not private.is_member(chat) then return; end if;
  if topic is null or topic !~ '^[a-z0-9]{1,24}$' then return; end if;
  if private.mama_place(chat) is null then return; end if;
  if exists (select 1 from public.messages where chat_id = chat and by_mama and mama_key is null and created_at > now() - interval '4 seconds') then return; end if;
  if (select count(*) from public.messages where chat_id = chat and by_mama and mama_key is null and created_at > now() - interval '1 day') >= 40 then return; end if;
  select name into who from public.profiles where id = me;
  perform private.mama_post(chat, jsonb_build_object('k', 'talk', 't', topic, 'n', who, 'i', floor(random() * 1000)::int), null, 'মামা ☕');
end $$;
revoke execute on function public.call_mama_talk(uuid, text) from public, anon;
grant execute on function public.call_mama_talk(uuid, text) to authenticated;
