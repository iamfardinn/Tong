-- PoraShona database, update 3: profile themes.
-- Run once, after 002: SQL Editor → New query → paste all of this → Run.
alter table public.profiles add column theme text not null default 'ink'
  check (theme in ('ink', 'pitwall', 'redsky', 'powerup', 'comic', 'ember', 'zine', 'street', 'scrapbook'));
-- Changing your theme uses the existing "change your own profile" rule, so nothing else is needed.
