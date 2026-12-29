# Backend setup (once)

1. Supabase → **SQL Editor** → **New query**. Paste all of `schema.sql`, click **Run**.
   It should say "Success. No rows returned".
2. Supabase → **Authentication** → **Sign In / Providers** (or **Providers**) →
   turn on **Allow anonymous sign-ins** → **Save**.
   Sign-up is a guest account on each device until phone codes are paid for.
3. Then run `002_anonymous_rooms.sql` (the Anonymous tab) `003_profile_themes.sql` (profile themes) `004_scrapbook_default.sql`, `005_personal_profiles.sql`, `006_logins_and_teachers.sql`, `007_class_and_syllabus.sql`, `008_contacts_teachers_files.sql`, `009_teacher_tools.sql`, `010_study_data.sql`, `011_cha_points.sql`, `012_teacher_pack.sql`, `014_birthdays.sql`, `015_mama_in_groups.sql`, `016_khata_and_sky.sql`, `017_mama_call_fix.sql`, `018_sky_all_day.sql` and `019_mama_talks_in_groups.sql` the same way, in that order.
4. The app reads the project address and publishable key from `.env` (copy `.env.example`; not in git). The GitHub Pages build reads them from the repository variables `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY`.

Run the app with the sample data instead (no backend): `npm run demo`.

## What it does
- Everyone joins **PoraShona Lounge**, a group for all users. Start private chats
  or new groups from the chat button.
- Anonymous messages are stored without a sender. Who sent it is kept in a
  private table that only the project owner can read in the dashboard.
- Reports land in the `reports` table. Read them in **Table Editor → reports**.
- Not stored yet: photos, voice and files (hidden in the app), Study Mode timers,
  notes, the AI tutor's answers (shown only on the device that asked).
