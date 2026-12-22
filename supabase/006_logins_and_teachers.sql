-- টং database, update 6: email logins, and only the owner makes teachers.
-- Run once, after 005: SQL Editor → New query → paste all of this → Run.

-- 1. A new profile is always a student. Nobody can make themselves a teacher.
drop policy if exists "make your own profile, 17 or older" on public.profiles;
create policy "make your own profile, 17 or older, as a student" on public.profiles
  for insert to authenticated
  with check (id = (select auth.uid()) and role = 'student' and birth_year <= extract(year from now())::int - 17);

-- 2. People can change their own details, but not their role.
do $$
declare cols text;
begin
  select string_agg(quote_ident(column_name), ', ') into cols
  from information_schema.columns
  where table_schema = 'public' and table_name = 'profiles' and column_name not in ('id', 'role', 'created_at');
  execute 'revoke update on public.profiles from authenticated, anon';
  execute format('grant update (%s) on public.profiles to authenticated', cols);
end $$;

-- 3. Turn an account into a teacher. Only you can run this (here, in the SQL Editor).
--    First add the account: Authentication → Users → Add user → Create new user
--    (tick "Auto Confirm User"). Then run, for example:
--      select private.make_teacher('teacher@example.com', 'Mr. Rahman');
create or replace function private.make_teacher(teacher_email text, teacher_name text)
returns text language plpgsql security definer set search_path = '' as $$
declare uid uuid;
begin
  select id into uid from auth.users where email = lower(btrim(teacher_email));
  if uid is null then
    raise exception 'No account with the email %. Add it first: Authentication → Users → Add user.', teacher_email;
  end if;
  insert into public.profiles (id, name, birth_year, role) values (uid, btrim(teacher_name), 1990, 'teacher')
  on conflict (id) do update set role = 'teacher', name = excluded.name;
  return teacher_name || ' (' || teacher_email || ') is now a teacher.';
end $$;
revoke execute on function private.make_teacher(text, text) from public, anon, authenticated;
