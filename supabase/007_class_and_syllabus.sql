-- টং database, update 7: each student's class and group, for the syllabus section.
-- Run once, after 006: SQL Editor → New query → paste all of this → Run.

alter table public.profiles
  add column class_level text check (class_level in ('6', '7', '8', '9-10', '11-12')),
  add column study_group text check (study_group in ('science', 'business', 'humanities'));

-- Groups only exist from Class 9.
alter table public.profiles add constraint group_needs_class_9
  check (study_group is null or class_level in ('9-10', '11-12'));

-- Let people change these two (and everything else of theirs) but still not their role.
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ') into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'profiles' and column_name not in ('id', 'role', 'created_at');
  execute 'revoke update on public.profiles from authenticated, anon';
  execute format('grant update (%s) on public.profiles to authenticated', cols);
end $$;
