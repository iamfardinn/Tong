-- One-off clean-up: removes the test accounts made by automatic tests on the live site,
-- with their messages, the groups and rooms they made, and their contacts and notes.
-- Real accounts are not touched. It only matches:
--   * emails like check-…@tong.test or dbg-…@tong.test (test sign-ups), and
--   * old guest accounts (no email) named like "Test A", "Test Auxzn", "Rt As19k", "Dbg A",
--     "Theme Ac6zg", "Room A27r7" or "Idle check".
-- STEP 1: run only the part down to "end of step 1" and read the list it shows.
-- STEP 2: if every name in the list is a test account, run the whole file.

drop table if exists test_users;
create temp table test_users as
select p.id, p.name, u.email
from public.profiles p join auth.users u on u.id = p.id
where u.email like 'check-%@tong.test'
   or u.email like 'dbg-%@tong.test'
   or (u.email is null and (p.name ~ '^(Test|Rt|Dbg|Theme|Room) [A-D][a-z0-9]{0,5}$' or p.name = 'Idle check'));

select name, coalesce(email, '(guest)') as email from test_users order by name;
-- end of step 1

-- messages they wrote, named or anonymous
delete from public.messages
where author_id in (select id from test_users)
   or id in (select message_id from private.anon_authors where author_id in (select id from test_users));
delete from private.anon_authors where author_id in (select id from test_users);
-- groups and anonymous rooms they made (not the four rooms that come with the app)
delete from public.chats where created_by in (select id from test_users) and kind = 'group';
-- the accounts themselves (profiles, memberships, contacts and notes go with them)
delete from auth.users where id in (select id from test_users);

select 'Removed ' || count(*) || ' test accounts.' as done from test_users;
