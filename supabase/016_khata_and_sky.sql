-- টং database, update 16: ধার-বাকি খাতা (the udhar book) and আকাশ দেখো (Same Sky).
-- Run once, after 015: SQL Editor → New query → paste all of this → Run.
--
-- ধার-বাকি খাতা: playful IOUs between friends, fun things only (tea, singara…), never money.
--   Only between friends (a one-to-one chat or a friends/study group together, update 14).
--   "You owe me" waits until the other person says yes; "not true" removes it. Only the two people see it.
--   Only the person who is owed can mark it paid back or let it go. All changes go through the functions below.
-- আকাশ দেখো: one wall of today's skies from every student, twice a day (6–9 am and 5–7 pm, Bangladesh time).
--   Nobody's name or id is ever shown: the wall gives only the photo, the division and the time.
--   Photos have random names in a public bucket (no listing), stay on the wall for 2 days, hide after 3 reports.

-- ---------- ধার-বাকি খাতা ----------
create table public.khata (
  id uuid primary key default gen_random_uuid(),
  owed_to uuid not null references public.profiles on delete cascade,  -- will get it
  owes uuid not null references public.profiles on delete cascade,     -- will give it
  item text not null check (item in ('cha', 'singara', 'fuchka', 'jhalmuri', 'biryani', 'notes', 'treat', 'favour')),
  qty smallint not null default 1 check (qty between 1 and 20),
  made_by uuid not null references public.profiles on delete cascade,
  status text not null default 'open' check (status in ('asked', 'open', 'settled')),
  created_at timestamptz not null default now(),
  settled_at timestamptz,
  check (owed_to <> owes), check (made_by in (owed_to, owes))
);
create index khata_owed_to on public.khata (owed_to);
create index khata_owes on public.khata (owes);
alter table public.khata enable row level security;
create policy "only the two people see it" on public.khata for select to authenticated
  using ((select auth.uid()) in (owed_to, owes));
grant select on public.khata to authenticated;
-- no insert/update/delete rules: only the functions below can change the book

-- Write it down. they_owe = true: "they owe me" (waits for their yes); false: "I owe them" (in the book at once).
create function public.khata_add(other uuid, what text, how_many int, they_owe boolean) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); k uuid;
begin
  if me is null or other is null or other = me then raise exception 'not allowed'; end if;
  if not private.friends_with(other) then raise exception 'only between friends'; end if;
  if (select count(*) from public.khata where made_by = me and created_at > now() - interval '1 day') >= 20 then raise exception 'enough for today'; end if;
  if (select count(*) from public.khata where status <> 'settled' and ((owed_to = me and owes = other) or (owed_to = other and owes = me))) >= 30 then raise exception 'settle some first'; end if;
  insert into public.khata (owed_to, owes, item, qty, made_by, status)
  values (case when they_owe then me else other end, case when they_owe then other else me end,
          what, greatest(1, least(20, coalesce(how_many, 1))), me, case when they_owe then 'asked' else 'open' end)
  returning id into k;
  return k;
end $$;

-- The other person answers "you owe me": yes puts it in the book, no removes it.
create function public.khata_answer(k uuid, yes boolean) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if yes then update public.khata set status = 'open' where id = k and status = 'asked' and owes = me and made_by <> me;
  else delete from public.khata where id = k and status = 'asked' and owes = me and made_by <> me; end if;
end $$;

-- The person who is owed: "got it back" (struck through), or "let it go" (removed).
create function public.khata_settle(k uuid) returns void
language sql security definer set search_path = '' as $$
  update public.khata set status = 'settled', settled_at = now() where id = k and status = 'open' and owed_to = (select auth.uid())
$$;
create function public.khata_remove(k uuid) returns void
language sql security definer set search_path = '' as $$
  delete from public.khata where id = k and (owed_to = (select auth.uid()) or (status = 'asked' and made_by = (select auth.uid())))
$$;

-- ---------- আকাশ দেখো ----------
create table public.skies (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles on delete cascade,
  day date not null,
  slot text not null check (slot in ('morning', 'sunset')),
  division text,
  uploaded boolean not null default false,
  hidden boolean not null default false,
  created_at timestamptz not null default now(),
  unique (user_id, day, slot)
);
alter table public.skies enable row level security;
-- nobody reads this table directly (it holds who posted); the wall comes from sky_wall()
create table private.sky_reports (sky uuid not null references public.skies on delete cascade, reporter uuid not null, primary key (sky, reporter));
alter table private.sky_reports enable row level security; -- no rules: only sky_report() (below) uses it

-- Which sky window is open now (Bangladesh time), or null.
create function private.sky_slot() returns text
language sql stable set search_path = '' as $$
  select case when extract(hour from now() at time zone 'Asia/Dhaka') between 6 and 8 then 'morning'
              when extract(hour from now() at time zone 'Asia/Dhaka') between 17 and 18 then 'sunset' end
$$;

-- Start a sky post: returns the photo's random name (<id>.jpg). One per student per window.
create function public.sky_start() returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); s text := private.sky_slot(); k uuid; today date := (now() at time zone 'Asia/Dhaka')::date;
begin
  if me is null then raise exception 'sign in first'; end if;
  if s is null then raise exception 'not sky time'; end if;
  select id into k from public.skies where user_id = me and day = today and slot = s;
  if k is not null then
    if (select uploaded from public.skies where id = k) then raise exception 'already posted'; end if;
    return k;
  end if;
  insert into public.skies (user_id, day, slot, division) values (me, today, s, (select city from public.profiles where id = me)) returning id into k;
  return k;
end $$;

-- The photo is uploaded: put it on the wall.
create function public.sky_done(k uuid) returns void
language sql security definer set search_path = '' as $$
  update public.skies set uploaded = true where id = k and user_id = (select auth.uid())
$$;

-- The wall: the last 2 days, newest first. No names, no ids of people.
create function public.sky_wall() returns table (id uuid, day date, slot text, division text, created_at timestamptz, mine boolean)
language sql stable security definer set search_path = '' as $$
  select s.id, s.day, s.slot, s.division, s.created_at, s.user_id = (select auth.uid())
  from public.skies s
  where s.uploaded and not s.hidden and s.created_at > now() - interval '2 days' and (select auth.uid()) is not null
  order by s.created_at desc limit 300
$$;

create function public.sky_report(k uuid) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return; end if;
  insert into private.sky_reports values (k, auth.uid()) on conflict do nothing;
  if (select count(*) from private.sky_reports where sky = k) >= 3 then update public.skies set hidden = true where id = k; end if;
end $$;

create function public.sky_remove(k uuid) returns void
language sql security definer set search_path = '' as $$
  update public.skies set hidden = true where id = k and user_id = (select auth.uid())
$$;

-- Is this file name one of my own skies that isn't uploaded yet? (for the upload rule)
create function private.my_new_sky(name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.skies where id::text || '.jpg' = name and user_id = (select auth.uid()) and not uploaded)
$$;
grant execute on function private.my_new_sky(text) to authenticated;

-- A public bucket: photos open by their random link, but nobody can list them. Only JPEG, at most 1.5 MB.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('sky', 'sky', true, 1572864, array['image/jpeg'])
on conflict (id) do nothing;
create policy "post your own sky photo" on storage.objects for insert to authenticated
  with check (bucket_id = 'sky' and private.my_new_sky(name));

revoke execute on function public.khata_add(uuid, text, int, boolean) from public, anon;
revoke execute on function public.khata_answer(uuid, boolean) from public, anon;
revoke execute on function public.khata_settle(uuid) from public, anon;
revoke execute on function public.khata_remove(uuid) from public, anon;
revoke execute on function public.sky_start() from public, anon;
revoke execute on function public.sky_done(uuid) from public, anon;
revoke execute on function public.sky_wall() from public, anon;
revoke execute on function public.sky_report(uuid) from public, anon;
revoke execute on function public.sky_remove(uuid) from public, anon;
grant execute on function public.khata_add(uuid, text, int, boolean), public.khata_answer(uuid, boolean), public.khata_settle(uuid),
  public.khata_remove(uuid), public.sky_start(), public.sky_done(uuid), public.sky_wall(), public.sky_report(uuid), public.sky_remove(uuid) to authenticated;
