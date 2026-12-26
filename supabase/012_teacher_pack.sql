-- টং database, update 12: roll numbers, attendance, homework, syllabus progress, teachers' office hours.
-- Run once, after 011: SQL Editor → New query → paste all of this → Run.
-- Privacy: students only ever get their own attendance and their own homework photos.

-- ---------- roll numbers (set by a teacher in the batch) ----------
create table public.batch_rolls (
  chat_id uuid not null references public.chats on delete cascade,
  student_id uuid not null references public.profiles on delete cascade,
  roll integer not null check (roll between 1 and 9999),
  primary key (chat_id, student_id)
);
alter table public.batch_rolls enable row level security;
create policy "batch sees rolls" on public.batch_rolls for select to authenticated using (private.is_member(chat_id));
create policy "teacher sets rolls" on public.batch_rolls for all to authenticated
  using (private.is_teacher() and private.is_member(chat_id)) with check (private.is_teacher() and private.is_member(chat_id));

-- ---------- attendance: one row per batch per day, listing who was absent ----------
create table public.attendance (
  chat_id uuid not null references public.chats on delete cascade,
  day date not null,
  absent uuid[] not null default '{}',
  teacher_id uuid not null default auth.uid() references public.profiles on delete cascade,
  updated_at timestamptz not null default now(),
  primary key (chat_id, day)
);
alter table public.attendance enable row level security;
-- only teachers read the table; students get their own days through my_attendance()
create policy "teacher handles attendance" on public.attendance for all to authenticated
  using (private.is_teacher() and private.is_member(chat_id))
  with check (private.is_teacher() and private.is_member(chat_id) and teacher_id = (select auth.uid()));
create function public.my_attendance() returns table (chat_id uuid, day date, present boolean)
language sql stable security definer set search_path = '' as $$
  select a.chat_id, a.day, not ((select auth.uid()) = any (a.absent))
  from public.attendance a
  where private.is_member(a.chat_id)
$$;
revoke execute on function public.my_attendance() from public, anon;
grant execute on function public.my_attendance() to authenticated;

-- ---------- homework, and each student's own submission ----------
create table public.homework (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats on delete cascade,
  teacher_id uuid not null default auth.uid() references public.profiles on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 200),
  details text not null default '' check (char_length(details) <= 2000),
  due date,
  created_at timestamptz not null default now()
);
create table public.homework_submissions (
  homework_id uuid not null references public.homework on delete cascade,
  student_id uuid not null default auth.uid() references public.profiles on delete cascade,
  note text not null default '' check (char_length(note) <= 1000),
  photo text,              -- path in the private "homework" bucket
  submitted_at timestamptz not null default now(),
  primary key (homework_id, student_id)
);
alter table public.homework enable row level security;
alter table public.homework_submissions enable row level security;
create function private.homework_chat(h uuid) returns uuid
language sql stable security definer set search_path = '' as $$ select chat_id from public.homework where id = h $$;
grant execute on function private.homework_chat(uuid) to authenticated;
create policy "batch reads homework" on public.homework for select to authenticated using (private.is_member(chat_id));
create policy "teacher gives homework" on public.homework for insert to authenticated
  with check (teacher_id = (select auth.uid()) and private.is_teacher() and private.is_member(chat_id));
create policy "teacher changes own homework" on public.homework for update to authenticated
  using (teacher_id = (select auth.uid())) with check (teacher_id = (select auth.uid()));
create policy "teacher removes own homework" on public.homework for delete to authenticated using (teacher_id = (select auth.uid()));
create policy "student hands in own" on public.homework_submissions for insert to authenticated
  with check (student_id = (select auth.uid()) and private.is_member(private.homework_chat(homework_id)));
create policy "student changes own" on public.homework_submissions for update to authenticated
  using (student_id = (select auth.uid())) with check (student_id = (select auth.uid()));
create policy "student reads own, teacher reads batch" on public.homework_submissions for select to authenticated
  using (student_id = (select auth.uid()) or (private.is_teacher() and private.is_member(private.homework_chat(homework_id))));

-- Photos of homework: <homework id>/<student id>/<file>. A student sees only their own;
-- teachers in the batch see all of that homework's photos. Classmates see none.
insert into storage.buckets (id, name, public, file_size_limit)
values ('homework', 'homework', false, 10485760)
on conflict (id) do nothing;
create policy "student uploads own homework photo" on storage.objects for insert to authenticated
  with check (bucket_id = 'homework' and (storage.foldername(name))[2] = (select auth.uid())::text
              and private.is_member(private.homework_chat(((storage.foldername(name))[1])::uuid)));
create policy "own or teacher reads homework photo" on storage.objects for select to authenticated
  using (bucket_id = 'homework' and ((storage.foldername(name))[2] = (select auth.uid())::text
         or (private.is_teacher() and private.is_member(private.homework_chat(((storage.foldername(name))[1])::uuid)))));

-- ---------- syllabus progress: chapters a teacher has finished with a batch ----------
create table public.batch_progress (
  chat_id uuid not null references public.chats on delete cascade,
  chapter_id text not null,
  teacher_id uuid not null default auth.uid() references public.profiles on delete cascade,
  done_at timestamptz not null default now(),
  primary key (chat_id, chapter_id)
);
alter table public.batch_progress enable row level security;
create policy "batch reads progress" on public.batch_progress for select to authenticated using (private.is_member(chat_id));
create policy "teacher marks progress" on public.batch_progress for insert to authenticated
  with check (teacher_id = (select auth.uid()) and private.is_teacher() and private.is_member(chat_id));
create policy "teacher unmarks progress" on public.batch_progress for delete to authenticated
  using (private.is_teacher() and private.is_member(chat_id));

-- ---------- teachers' office hours (10 pm – 7 am quiet) ----------
alter table public.profiles add column quiet_hours boolean not null default false;
grant update (quiet_hours) on public.profiles to authenticated;

grant select, insert, update, delete on public.batch_rolls, public.attendance, public.homework, public.homework_submissions, public.batch_progress to authenticated;
