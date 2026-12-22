-- ঠেক database, update 5: personal profiles and the new name.
-- Run once, after 004: SQL Editor → New query → paste all of this → Run.
alter table public.profiles
  add column avatar text not null default '' check (char_length(avatar) <= 16),
  add column status text not null default '' check (char_length(status) <= 40),
  add column bio text not null default '' check (char_length(bio) <= 120),
  add column interests text[] not null default '{}' check (coalesce(array_length(interests, 1), 0) <= 6),
  add column city text not null default '' check (char_length(city) <= 30),
  add column batch text not null default '' check (char_length(batch) <= 30);
-- Changing these uses the existing "change your own profile" rule.

-- the public room gets its Bangla name
update public.chats set name = 'আড্ডাখানা' where name = 'PoraShona Lounge';
