-- PoraShona database, version 1.
-- Run once: Supabase → SQL Editor → New query → paste all of this → Run.
-- Safe to run again on an empty project only; it creates everything from scratch.
--
-- Who can see what
--   * Everyone signed in can see names (to start chats).
--   * Chats, members, messages and reactions: only members of that chat.
--   * Anonymous messages: the row itself has no sender. Who sent it sits in
--     private.anon_authors, which no app user can read. Members only get a
--     tag that is the same for one sender in one chat (so you can block them)
--     and can't be turned back into a person.
--   * Writing goes through the rules below or the functions at the end,
--     never straight into chats or members.
--   * Sign-up: 17 or older, checked here as well as in the app.

-- ---------- tables ----------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  name text not null check (char_length(btrim(name)) between 1 and 40),
  birth_year int not null,
  role text not null default 'student' check (role in ('student', 'teacher')),
  created_at timestamptz not null default now()
);

create table public.chats (
  id uuid primary key default gen_random_uuid(),
  name text not null default '' check (char_length(name) <= 60),
  kind text not null check (kind in ('group', 'direct')),
  open boolean not null default false, -- anyone signed in may join
  created_by uuid references public.profiles on delete set null,
  created_at timestamptz not null default now()
);

create table public.chat_members (
  chat_id uuid not null references public.chats on delete cascade,
  user_id uuid not null references public.profiles on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (chat_id, user_id)
);
create index chat_members_user on public.chat_members (user_id);

create table public.messages (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats on delete cascade,
  author_id uuid references public.profiles on delete set null, -- null when anonymous
  anon boolean not null default false,
  anon_tag text,
  text text not null default '' check (char_length(text) <= 4000),
  reply_to uuid references public.messages on delete set null,
  sticker text check (char_length(sticker) <= 40),
  note_id text check (char_length(note_id) <= 40),
  quiz_id text check (char_length(quiz_id) <= 40),
  answers jsonb not null default '{}',
  deleted boolean not null default false,
  created_at timestamptz not null default now()
);
create index messages_chat_time on public.messages (chat_id, created_at);

create table public.reactions (
  message_id uuid not null references public.messages on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles on delete cascade,
  emoji text not null check (char_length(emoji) <= 8),
  primary key (message_id, user_id)
);

create table public.reports (
  id bigint generated always as identity primary key,
  message_id uuid not null references public.messages on delete cascade,
  reporter uuid not null default auth.uid() references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  unique (message_id, reporter)
);

-- ---------- private: not reachable from the app ----------
create schema private;
revoke all on schema private from public;
create table private.anon_authors (message_id uuid primary key, author_id uuid not null);
create table private.settings (secret text not null);
insert into private.settings values (gen_random_uuid()::text || gen_random_uuid()::text);

create function private.is_member(c uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.chat_members where chat_id = c and user_id = (select auth.uid()))
$$;
grant usage on schema private to authenticated;
grant execute on function private.is_member(uuid) to authenticated;

-- Every new message: the sender is always the signed-in person, whatever the app sent.
-- Anonymous ones lose the sender here and keep only the tag.
create function private.on_message() returns trigger
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid();
begin
  if me is null then raise exception 'sign in first'; end if;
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
create trigger messages_sender before insert on public.messages
  for each row execute function private.on_message();

-- ---------- row level security ----------
alter table public.profiles enable row level security;
alter table public.chats enable row level security;
alter table public.chat_members enable row level security;
alter table public.messages enable row level security;
alter table public.reactions enable row level security;
alter table public.reports enable row level security;

create policy "names are visible to signed-in people" on public.profiles
  for select to authenticated using (true);
create policy "make your own profile, 17 or older" on public.profiles
  for insert to authenticated with check (id = (select auth.uid()) and birth_year <= extract(year from now())::int - 17);
create policy "change your own profile, 17 or older" on public.profiles
  for update to authenticated using (id = (select auth.uid()))
  with check (id = (select auth.uid()) and birth_year <= extract(year from now())::int - 17);

create policy "see chats you are in, and open ones" on public.chats
  for select to authenticated using (open or private.is_member(id));

create policy "see who is in your chats" on public.chat_members
  for select to authenticated using (private.is_member(chat_id));
create policy "leave a chat" on public.chat_members
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "read messages in your chats" on public.messages
  for select to authenticated using (private.is_member(chat_id));
create policy "write in your chats" on public.messages
  for insert to authenticated with check (
    private.is_member(chat_id)
    and ((not anon and author_id = (select auth.uid())) or (anon and author_id is null)));

create policy "see reactions in your chats" on public.reactions
  for select to authenticated using (
    private.is_member((select chat_id from public.messages m where m.id = message_id)));
create policy "react in your chats" on public.reactions
  for insert to authenticated with check (
    user_id = (select auth.uid()) and private.is_member((select chat_id from public.messages m where m.id = message_id)));
create policy "change your reaction" on public.reactions
  for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "remove your reaction" on public.reactions
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "report messages in your chats" on public.reports
  for insert to authenticated with check (
    reporter = (select auth.uid()) and private.is_member((select chat_id from public.messages m where m.id = message_id)));
-- reports have no read rule: only you (in the Supabase dashboard) can read them

-- ---------- actions the app calls ----------
-- Join every open chat. Called after sign-up and on each start.
create function public.join_open_chats() returns void
language sql security definer set search_path = '' as $$
  insert into public.chat_members (chat_id, user_id)
  select id, auth.uid() from public.chats where open and auth.uid() is not null
  on conflict do nothing
$$;

-- A new group with the people you pick. Returns its id.
create function public.create_group(group_name text, people uuid[]) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c uuid;
begin
  if me is null then raise exception 'sign in first'; end if;
  insert into public.chats (name, kind, created_by) values (left(btrim(group_name), 60), 'group', me) returning id into c;
  insert into public.chat_members (chat_id, user_id)
    select c, p from unnest(array_append(people, me)) p
    where exists (select 1 from public.profiles where id = p)
    on conflict do nothing;
  return c;
end $$;

-- The private chat with someone, made the first time. Returns its id.
create function public.open_direct(other uuid) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c uuid;
begin
  if me is null or other is null or other = me then raise exception 'pick someone else'; end if;
  if not exists (select 1 from public.profiles where id = other) then raise exception 'no such person'; end if;
  select a.chat_id into c from public.chat_members a
    join public.chat_members b on b.chat_id = a.chat_id and b.user_id = other
    join public.chats ch on ch.id = a.chat_id and ch.kind = 'direct'
    where a.user_id = me limit 1;
  if c is null then
    insert into public.chats (kind, created_by) values ('direct', me) returning id into c;
    insert into public.chat_members (chat_id, user_id) values (c, me), (c, other);
  end if;
  return c;
end $$;

-- Your own anonymous messages, so the app can mark them as yours (nobody else's).
create function public.my_anonymous_messages() returns setof uuid
language sql stable security definer set search_path = '' as $$
  select message_id from private.anon_authors where author_id = auth.uid()
$$;

-- Delete a message you sent, anonymous ones included.
create function public.delete_message(mid uuid) returns void
language sql security definer set search_path = '' as $$
  update public.messages set deleted = true, text = '', sticker = null, note_id = null, quiz_id = null
  where id = mid and (author_id = auth.uid()
    or exists (select 1 from private.anon_authors where message_id = mid and author_id = auth.uid()))
$$;

-- Answer a quiz once.
create function public.answer_quiz(mid uuid, choice int) returns void
language sql security definer set search_path = '' as $$
  update public.messages set answers = answers || jsonb_build_object(auth.uid()::text, choice)
  where id = mid and quiz_id is not null and choice between 0 and 9
    and private.is_member(chat_id) and not answers ? auth.uid()::text
$$;

revoke execute on all functions in schema public from public, anon;
grant execute on function public.join_open_chats(), public.create_group(text, uuid[]), public.open_direct(uuid),
  public.my_anonymous_messages(), public.delete_message(uuid), public.answer_quiz(uuid, int) to authenticated;

-- ---------- live updates ----------
alter publication supabase_realtime add table public.messages, public.reactions, public.chat_members;

-- ---------- the first room ----------
insert into public.chats (name, kind, open) values ('PoraShona Lounge', 'group', true);
