-- টং database, update 10: each student's own study data online
-- (flashcards, study planner, streak, saved notes), so signing out deletes nothing.
-- Run once, after 009: SQL Editor → New query → paste all of this → Run.
-- Only the owner can read or change their row; nobody else, teachers included.

create table public.study_data (
  user_id uuid primary key default auth.uid() references public.profiles on delete cascade,
  data jsonb not null default '{}',
  updated_at timestamptz not null default now(),
  check (octet_length(data::text) < 2000000)
);
alter table public.study_data enable row level security;
create policy "my own study data" on public.study_data for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
grant select, insert, update, delete on public.study_data to authenticated;
