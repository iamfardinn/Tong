-- টং database, update 11: cha points (☕), levels, badges, profile frames and name colours.
-- Run once, after 010: SQL Editor → New query → paste all of this → Run.
-- Points are counted here in the database, never by the phone, so they can't be faked.
-- Anonymous messages earn nothing: points that moved after an anonymous message got a
-- reaction could give away who wrote it.

alter table public.profiles
  add column cha_points integer not null default 0,
  add column show_level boolean not null default true,
  add column frame text not null default 'none' check (frame in ('none', 'paper', 'ink', 'gold')),
  add column name_color text not null default 'auto' check (name_color in ('auto', 'red', 'blue', 'green', 'gold'));

-- People choose these three; cha_points is never theirs to change.
grant update (show_level, frame, name_color) on public.profiles to authenticated;

-- Levels: 1 new customer 0 · 2 regular 50 · 3 adda lover 200 · 4 stall star 500 · 5 stall owner 1500
create function private.level_of(points integer) returns integer
language sql immutable as $$
  select case when points >= 1500 then 5 when points >= 500 then 4 when points >= 200 then 3 when points >= 50 then 2 else 1 end
$$;

-- What each level unlocks. Kept in step with src/data/karma.ts.
create function private.on_profile_karma() returns trigger
language plpgsql security definer set search_path = '' as $$
declare lvl integer;
begin
  if tg_op = 'INSERT' then
    new.cha_points := 0; new.frame := 'none'; new.name_color := 'auto';
    return new;
  end if;
  if coalesce(current_setting('tong.karma', true), '') <> 'on' then new.cha_points := old.cha_points; end if;
  lvl := private.level_of(new.cha_points);
  if (new.frame = 'paper' and lvl < 2) or (new.frame = 'ink' and lvl < 3) or (new.frame = 'gold' and lvl < 5) then
    raise exception 'that frame unlocks at a higher level';
  end if;
  if (new.name_color in ('red', 'blue') and lvl < 2) or (new.name_color = 'green' and lvl < 3) or (new.name_color = 'gold' and lvl < 4) then
    raise exception 'that name colour unlocks at a higher level';
  end if;
  return new;
end $$;
create trigger profiles_karma before insert or update on public.profiles
  for each row execute function private.on_profile_karma();

-- Every point, once. Nobody in the app can read this table.
create table private.karma_events (
  user_id uuid not null references public.profiles on delete cascade,
  points integer not null,
  reason text not null,
  ref text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, reason, ref)
);
create index karma_events_recent on private.karma_events (user_id, reason, created_at);

-- Give points, at most `cap` points for this reason in 24 hours, and never twice for the same thing.
create function private.award(uid uuid, pts integer, why text, what text, cap integer) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if uid is null then return; end if;
  if (select coalesce(sum(points), 0) from private.karma_events
      where user_id = uid and reason = why and created_at > now() - interval '1 day') + pts > cap then return; end if;
  insert into private.karma_events (user_id, points, reason, ref) values (uid, pts, why, what) on conflict do nothing;
  if found then
    perform set_config('tong.karma', 'on', true);
    update public.profiles set cha_points = cha_points + pts where id = uid;
    perform set_config('tong.karma', '', true);
  end if;
end $$;

-- +1 when someone reacts to your (named) message; up to 20 a day; toggling never counts twice.
create function private.karma_on_reaction() returns trigger
language plpgsql security definer set search_path = '' as $$
declare author uuid;
begin
  select author_id into author from public.messages where id = new.message_id and not anon;
  if author is not null and author <> new.user_id then
    perform private.award(author, 1, 'reaction', new.message_id::text || ':' || new.user_id::text, 20);
  end if;
  return new;
end $$;
create trigger reactions_karma after insert on public.reactions for each row execute function private.karma_on_reaction();

-- +2 for your first group message of the day; +2 for each file or photo shared in a group (up to 10 a day).
create function private.karma_on_message() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.anon or new.author_id is null then return new; end if;
  if exists (select 1 from public.chats where id = new.chat_id and kind = 'group') then
    perform private.award(new.author_id, 2, 'daily', current_date::text, 2);
    if new.media is not null and coalesce(new.media ->> 'kind', '') <> 'voice' then
      perform private.award(new.author_id, 2, 'file', new.id::text, 10);
    end if;
  end if;
  return new;
end $$;
create trigger messages_karma after insert on public.messages for each row execute function private.karma_on_message();

-- +3 for finishing a study session, up to 3 sessions a day.
create function public.study_done() returns integer
language plpgsql security definer set search_path = '' as $$
begin
  perform private.award((select auth.uid()), 3, 'study', clock_timestamp()::text, 9);
  return (select cha_points from public.profiles where id = (select auth.uid()));
end $$;
revoke execute on function public.study_done() from public, anon;
grant execute on function public.study_done() to authenticated;
