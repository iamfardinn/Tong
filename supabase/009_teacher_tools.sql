-- টং database, update 9: the teacher tools (marks, fees, notices, class routine).
-- Run once, after 008: SQL Editor → New query → paste all of this → Run.
-- Privacy: a teacher sees only the batches they teach. A student sees only their own
-- marks (after the teacher sends them) and their own fees, never anyone else's.

-- ---------- exams and marks ----------
create table public.exams (
  id uuid primary key default gen_random_uuid(),
  teacher_id uuid not null default auth.uid() references public.profiles on delete cascade,
  chat_id uuid not null references public.chats on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 100),
  exam_date date not null default current_date,
  parts jsonb not null default '[{"name":"Total","full":100}]',
  sent_at timestamptz,
  created_at timestamptz not null default now()
);
create table public.exam_marks (
  exam_id uuid not null references public.exams on delete cascade,
  student_id uuid not null references public.profiles on delete cascade,
  marks jsonb not null default '[]',
  primary key (exam_id, student_id)
);
alter table public.exams enable row level security;
alter table public.exam_marks enable row level security;

create function private.my_exam(e uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.exams where id = e and teacher_id = (select auth.uid()))
$$;
create function private.sent_to_me(e uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.exams x join public.exam_marks m on m.exam_id = x.id
                 where x.id = e and x.sent_at is not null and m.student_id = (select auth.uid()))
$$;
grant execute on function private.my_exam(uuid), private.sent_to_me(uuid) to authenticated;

create policy "teacher reads own exams" on public.exams for select to authenticated using (teacher_id = (select auth.uid()));
create policy "student reads sent exams" on public.exams for select to authenticated using (private.sent_to_me(id));
create policy "teacher makes exams in own batch" on public.exams for insert to authenticated
  with check (teacher_id = (select auth.uid()) and private.is_teacher() and private.is_member(chat_id));
create policy "teacher changes own exams" on public.exams for update to authenticated
  using (teacher_id = (select auth.uid())) with check (teacher_id = (select auth.uid()) and private.is_member(chat_id));
create policy "teacher deletes own exams" on public.exams for delete to authenticated using (teacher_id = (select auth.uid()));

create policy "teacher handles marks" on public.exam_marks for all to authenticated
  using (private.my_exam(exam_id)) with check (private.my_exam(exam_id));
create policy "student reads own sent marks" on public.exam_marks for select to authenticated
  using (student_id = (select auth.uid()) and private.sent_to_me(exam_id));

-- ---------- fees: a record only, no money moves through the app ----------
create table public.fee_plans (
  chat_id uuid primary key references public.chats on delete cascade,
  teacher_id uuid not null default auth.uid() references public.profiles on delete cascade,
  amount integer not null check (amount between 0 and 1000000),
  updated_at timestamptz not null default now()
);
create table public.fee_payments (
  chat_id uuid not null references public.chats on delete cascade,
  student_id uuid not null references public.profiles on delete cascade,
  month text not null check (month ~ '^[0-9]{4}-[0-9]{2}$'),
  amount integer not null check (amount between 0 and 1000000),
  method text not null default 'cash' check (method in ('cash', 'bkash', 'nagad', 'other')),
  teacher_id uuid not null default auth.uid() references public.profiles on delete cascade,
  paid_at timestamptz not null default now(),
  primary key (chat_id, student_id, month)
);
alter table public.fee_plans enable row level security;
alter table public.fee_payments enable row level security;

create policy "batch sees its fee" on public.fee_plans for select to authenticated using (private.is_member(chat_id));
create policy "teacher sets fee" on public.fee_plans for insert to authenticated
  with check (teacher_id = (select auth.uid()) and private.is_teacher() and private.is_member(chat_id));
create policy "teacher changes own fee" on public.fee_plans for update to authenticated
  using (teacher_id = (select auth.uid())) with check (teacher_id = (select auth.uid()));
create policy "teacher deletes own fee" on public.fee_plans for delete to authenticated using (teacher_id = (select auth.uid()));

create policy "teacher reads batch payments" on public.fee_payments for select to authenticated
  using (private.is_teacher() and private.is_member(chat_id));
create policy "student reads own payments" on public.fee_payments for select to authenticated using (student_id = (select auth.uid()));
create policy "teacher records payments" on public.fee_payments for insert to authenticated
  with check (teacher_id = (select auth.uid()) and private.is_teacher() and private.is_member(chat_id));
create policy "teacher changes payments" on public.fee_payments for update to authenticated
  using (private.is_teacher() and private.is_member(chat_id)) with check (teacher_id = (select auth.uid()) and private.is_member(chat_id));
create policy "teacher removes payments" on public.fee_payments for delete to authenticated
  using (private.is_teacher() and private.is_member(chat_id));

-- ---------- notices (pinned in the batch chat) ----------
create table public.notices (
  id uuid primary key default gen_random_uuid(),
  chat_id uuid not null references public.chats on delete cascade,
  teacher_id uuid not null default auth.uid() references public.profiles on delete cascade,
  text text not null check (char_length(btrim(text)) between 1 and 1000),
  created_at timestamptz not null default now()
);
alter table public.notices enable row level security;
create policy "batch reads notices" on public.notices for select to authenticated using (private.is_member(chat_id));
create policy "teacher posts notices" on public.notices for insert to authenticated
  with check (teacher_id = (select auth.uid()) and private.is_teacher() and private.is_member(chat_id));
create policy "teacher removes own notices" on public.notices for delete to authenticated using (teacher_id = (select auth.uid()));

-- ---------- weekly class routine ----------
create table public.routines (
  chat_id uuid primary key references public.chats on delete cascade,
  teacher_id uuid not null default auth.uid() references public.profiles on delete cascade,
  slots jsonb not null default '[]',
  updated_at timestamptz not null default now()
);
alter table public.routines enable row level security;
create policy "batch reads routine" on public.routines for select to authenticated using (private.is_member(chat_id));
create policy "teacher sets routine" on public.routines for insert to authenticated
  with check (teacher_id = (select auth.uid()) and private.is_teacher() and private.is_member(chat_id));
create policy "teacher changes routine" on public.routines for update to authenticated
  using (private.is_teacher() and private.is_member(chat_id)) with check (teacher_id = (select auth.uid()) and private.is_member(chat_id));

grant select, insert, update, delete on public.exams, public.exam_marks, public.fee_plans, public.fee_payments, public.notices, public.routines to authenticated;
