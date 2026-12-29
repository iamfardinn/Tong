-- টং database, update 18: আকাশ দেখো open all day, as a scrolling feed with likes.
-- Run after 017: SQL Editor → New query → paste all of this → Run. Safe to run again.
--
-- Owner's change (29 Dec 2026): no more morning/sunset windows. Anyone signed in may post a sky photo any time,
-- up to 5 a day. The feed shows the last 7 days. Each photo gets ❤️ likes (only the number is shown, never who).
-- Still no names on the wall, still hidden after 3 reports. The phone checks that it looks like the sky first.

alter table public.skies drop constraint if exists skies_user_id_day_slot_key;
alter table public.skies drop constraint if exists skies_slot_check;
alter table public.skies add constraint skies_slot_check check (slot in ('morning', 'day', 'sunset', 'night'));

-- The part of the day (Bangladesh time), only to label the photo now.
create or replace function private.sky_slot() returns text
language sql stable set search_path = '' as $$
  select case when h between 5 and 8 then 'morning' when h between 9 and 15 then 'day' when h between 16 and 18 then 'sunset' else 'night' end
  from (select extract(hour from now() at time zone 'Asia/Dhaka')::int as h) t
$$;

-- Start a sky post (any time): returns the photo's random name. At most 5 a day per person.
create or replace function public.sky_start() returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); k uuid; today date := (now() at time zone 'Asia/Dhaka')::date;
begin
  if me is null then raise exception 'sign in first'; end if;
  -- an upload that didn't finish a moment ago: use it again
  select id into k from public.skies where user_id = me and not uploaded and created_at > now() - interval '15 minutes' order by created_at desc limit 1;
  if k is not null then return k; end if;
  if (select count(*) from public.skies where user_id = me and day = today and uploaded) >= 5 then raise exception 'enough for today'; end if;
  insert into public.skies (user_id, day, slot, division) values (me, today, private.sky_slot(), (select city from public.profiles where id = me)) returning id into k;
  return k;
end $$;

-- ❤️: one per person per photo; tap again to take it back. Nobody sees who liked.
create table if not exists private.sky_likes (sky uuid not null references public.skies on delete cascade, liker uuid not null, primary key (sky, liker));
alter table private.sky_likes enable row level security; -- no rules: only the functions here use it
create or replace function public.sky_like(k uuid) returns integer
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then return 0; end if;
  if exists (select 1 from private.sky_likes where sky = k and liker = me) then delete from private.sky_likes where sky = k and liker = me;
  elsif exists (select 1 from public.skies where id = k and uploaded and not hidden) then insert into private.sky_likes values (k, me); end if;
  return (select count(*) from private.sky_likes where sky = k);
end $$;

-- The feed: the last 7 days, newest first, with likes. No names, no ids of people.
drop function if exists public.sky_wall();
create function public.sky_wall() returns table (id uuid, day date, slot text, division text, created_at timestamptz, mine boolean, likes integer, liked boolean)
language sql stable security definer set search_path = '' as $$
  select s.id, s.day, s.slot, s.division, s.created_at, s.user_id = (select auth.uid()),
         (select count(*) from private.sky_likes l where l.sky = s.id)::int,
         exists (select 1 from private.sky_likes l where l.sky = s.id and l.liker = (select auth.uid()))
  from public.skies s
  where s.uploaded and not s.hidden and s.created_at > now() - interval '7 days' and (select auth.uid()) is not null
  order by s.created_at desc limit 300
$$;

revoke execute on function public.sky_wall() from public, anon;
revoke execute on function public.sky_like(uuid) from public, anon;
grant execute on function public.sky_wall(), public.sky_like(uuid) to authenticated;
