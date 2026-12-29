-- টং database, update 14: birthdays, only for people who choose to share them.
-- Run once, after 012 (13 is the separate security update): SQL Editor → New query → paste all of this → Run.
--
-- Day and month only, never the year. Off until the person switches "let friends know" on.
-- Who can see it: the person, and, only when shared, people who are in a one-to-one chat or a
-- friends/study group with them. Never the public room, anonymous rooms, coaching/class/teacher groups,
-- or anyone else. The database checks this itself, whatever the app asks for.

create table public.birthdays (
  user_id uuid primary key default auth.uid() references public.profiles on delete cascade,
  day smallint not null check (day between 1 and 31),
  month smallint not null check (month between 1 and 12),
  share boolean not null default false,
  check (day <= case when month = 2 then 29 when month in (4, 6, 9, 11) then 30 else 31 end)
);
alter table public.birthdays enable row level security;

-- Are the signed-in person and `other` friends: in the same one-to-one chat or friends/study group?
create function private.friends_with(other uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.chat_members a
    join public.chat_members b on b.chat_id = a.chat_id and b.user_id = other
    join public.chats c on c.id = a.chat_id
    where a.user_id = (select auth.uid())
      and not c.open and not coalesce(c.anon_only, false)
      and (c.kind = 'direct' or coalesce(c.group_type, 'friends') in ('friends', 'study'))
  )
$$;
grant execute on function private.friends_with(uuid) to authenticated;

create policy "my birthday, and friends' shared ones" on public.birthdays for select to authenticated
  using (user_id = (select auth.uid()) or (share and private.friends_with(user_id)));
create policy "only I add my birthday" on public.birthdays for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "only I change my birthday" on public.birthdays for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "only I remove my birthday" on public.birthdays for delete to authenticated
  using (user_id = (select auth.uid()));
grant select, insert, update, delete on public.birthdays to authenticated;
