-- টং database, update 8: contacts, group types, the Teachers' room, and file sharing.
-- Run once, after 007: SQL Editor → New query → paste all of this → Run.

create function private.is_teacher() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.profiles where id = (select auth.uid()) and role = 'teacher')
$$;
grant execute on function private.is_teacher() to authenticated;

-- ---------- contacts: each person's own list ----------
create table public.contacts (
  owner_id uuid not null default auth.uid() references public.profiles on delete cascade,
  contact_id uuid not null references public.profiles on delete cascade,
  created_at timestamptz not null default now(),
  primary key (owner_id, contact_id)
);
alter table public.contacts enable row level security;
create policy "my contacts" on public.contacts for all to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

-- ---------- group types: coaching, class and teachers-only groups are made by teachers ----------
alter table public.chats add column group_type text check (group_type in ('friends', 'study', 'coaching', 'class', 'teachers'));

create function public.create_group_typed(group_name text, people uuid[], group_type text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); c uuid;
begin
  if me is null then raise exception 'sign in first'; end if;
  if group_type not in ('friends', 'study', 'coaching', 'class', 'teachers') then raise exception 'unknown group type'; end if;
  if group_type in ('coaching', 'class', 'teachers') and not private.is_teacher() then raise exception 'only teachers make this kind of group'; end if;
  insert into public.chats (name, kind, created_by, group_type) values (left(btrim(group_name), 60), 'group', me, group_type) returning id into c;
  insert into public.chat_members (chat_id, user_id)
    select c, p from unnest(array_append(people, me)) p
    join public.profiles pr on pr.id = p
    where group_type <> 'teachers' or pr.role = 'teacher'
    on conflict do nothing;
  return c;
end $$;

-- Add people to a group: its creator can, and so can any teacher in it.
create function public.add_members(chat uuid, people uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare me uuid := auth.uid(); g public.chats;
begin
  select * into g from public.chats where id = chat;
  if g.id is null or g.kind <> 'group' or g.open then raise exception 'not a group you can add to'; end if;
  if not (g.created_by = me or (private.is_teacher() and private.is_member(chat))) then raise exception 'only the group maker or a teacher in it can add people'; end if;
  insert into public.chat_members (chat_id, user_id)
    select chat, p from unnest(people) p
    join public.profiles pr on pr.id = p
    where coalesce(g.group_type, '') <> 'teachers' or pr.role = 'teacher'
    on conflict do nothing;
end $$;

-- ---------- Teachers' room: notes in parts; students only ever get the public parts ----------
create table public.teacher_notes (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  class_level text,
  subject text,
  parts jsonb not null default '[]',
  updated_at timestamptz not null default now()
);
alter table public.teacher_notes enable row level security;
create policy "teachers read the room" on public.teacher_notes for select to authenticated using (private.is_teacher());
create policy "teachers write their own" on public.teacher_notes for insert to authenticated with check (private.is_teacher() and author_id = (select auth.uid()));
create policy "teachers change their own" on public.teacher_notes for update to authenticated using (author_id = (select auth.uid())) with check (author_id = (select auth.uid()));
create policy "teachers delete their own" on public.teacher_notes for delete to authenticated using (author_id = (select auth.uid()));

create function public.public_teacher_notes()
returns table (id uuid, author_id uuid, title text, class_level text, subject text, parts jsonb, updated_at timestamptz)
language sql stable security definer set search_path = '' as $$
  select n.id, n.author_id, n.title, n.class_level, n.subject,
    (select coalesce(jsonb_agg(p), '[]') from jsonb_array_elements(n.parts) p where (p ->> 'public')::boolean),
    n.updated_at
  from public.teacher_notes n
  where exists (select 1 from jsonb_array_elements(n.parts) p where (p ->> 'public')::boolean)
  order by n.updated_at desc
$$;

revoke execute on function public.create_group_typed(text, uuid[], text), public.add_members(uuid, uuid[]), public.public_teacher_notes() from public, anon;
grant execute on function public.create_group_typed(text, uuid[], text), public.add_members(uuid, uuid[]), public.public_teacher_notes() to authenticated;

-- ---------- files: photos, voice and files shared in chats ----------
alter table public.messages add column media jsonb;

-- A private bucket. Files live under the chat they were sent in: <chat id>/<file>.
insert into storage.buckets (id, name, public, file_size_limit)
values ('chat-files', 'chat-files', false, 10485760)
on conflict (id) do nothing;
create policy "send files to your chats" on storage.objects for insert to authenticated
  with check (bucket_id = 'chat-files' and private.is_member(((storage.foldername(name))[1])::uuid));
create policy "open files in your chats" on storage.objects for select to authenticated
  using (bucket_id = 'chat-files' and private.is_member(((storage.foldername(name))[1])::uuid));
