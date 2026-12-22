-- PoraShona database, update 4: Scrapbook is the default theme.
-- Run once, after 003: SQL Editor → New query → paste all of this → Run.
alter table public.profiles alter column theme set default 'scrapbook';
-- People still on the old default had never picked a theme, so they move too.
update public.profiles set theme = 'scrapbook' where theme = 'ink';
