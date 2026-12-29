-- টং database, update 17: a small fix for update 15.
-- Run once, after 016: SQL Editor → New query → paste all of this → Run.
--
-- "@মামা …" right after Mama's own hello or welcome got no answer: his automatic messages counted
-- toward the "one call per 10 seconds" limit. Now only messages people asked for (calls) count.
create or replace function public.call_mama(chat uuid, what text) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); who text; place text;
begin
  if me is null or not private.is_member(chat) then return; end if;
  if what not in ('hi', 'tea', 'question', 'joke', 'who', 'help') then return; end if;
  place := private.mama_place(chat);
  if place is null then return; end if;
  -- calls have no mama_key; hello/welcome/birthday/quiet do, and don't count here
  if exists (select 1 from public.messages where chat_id = chat and by_mama and mama_key is null and created_at > now() - interval '10 seconds') then return; end if;
  if (select count(*) from public.messages where chat_id = chat and by_mama and mama_key is null and created_at > now() - interval '1 day') >= 40 then return; end if;
  select name into who from public.profiles where id = me;
  perform private.mama_post(chat, jsonb_build_object('k', what, 'n', who, 'i', floor(random() * 1000)::int), null,
    case what when 'tea' then '☕ ' || who || ' সবার জন্য চা অর্ডার দিছে!' when 'who' then who || ' জানতে চায়: কে কে আসতেছো?' else 'মামা ☕' end);
end $$;
