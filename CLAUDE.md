# টং (Tong) — notes for whoever works on this next

Read this first. It is the whole story so far, so a new session (on any computer)
can pick up without the earlier conversation.

## What it is
- A Bangla/English chat web app (PWA) for students in Bangladesh, aged 17–25.
- Main purpose is **hanging out**, not studying. Competitor: WhatsApp/Messenger.
  Study tools and an AI tutor are extras. It is **not** monitored by teachers or parents.
- Name: **টং (Tong)** — the roadside tea stall where students hang out. Logo: `src/components/Brand.tsx`.
  The repo and GitHub Pages address still say `porashona-webapp` (old name); renaming the
  repo would change the public link, so it was left on purpose.

## Where it runs
- Live: https://iamfardinn.github.io/porashona-webapp/ — `.github/workflows/pages.yml` builds on
  every push to `main`. It reads `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the
  repo's **Actions variables** and stops if they are missing (so it never silently ships sample data).
- Vercel: being set up by the owner (project name "tong"). `vercel.json` handles routing; the same
  two values go in Vercel's Environment Variables.
- Locally: copy `.env.example` to `.env` with the two values. `.env` is **not in git** (on purpose).
  `npm run dev` = real backend, `npm run demo` = sample data (no network).
- Node 20.19+ or 22.12+.

## Backend (Supabase)
- SQL in `supabase/`, run by hand in the Supabase SQL Editor, in order:
  `schema.sql` → `002_anonymous_rooms.sql` → `003_profile_themes.sql` →
  `004_scrapbook_default.sql` → `005_personal_profiles.sql`.
  1–3 are confirmed run. **4 and 5 may not be** — check before relying on them
  (e.g. `select theme, bio from profiles limit 1` should work after 5).
- Sign-up = Supabase **anonymous sign-in** (guest account per browser) + a profile with name,
  birth year (**17+, enforced by the database too**) and student/teacher. Phone SMS codes need a
  paid provider: not done.
- Row-level security on everything. Anonymous messages are stored **without a sender**; who sent
  them is in `private.anon_authors`, which no app user can read. Members only see an `anon_tag`
  (same per sender per chat) so blocking works without revealing anyone.
- Everyone joins open chats on load (`join_open_chats`): the public room **আড্ডাখানা** and the
  anonymous rooms. Writes to chats/members go through SQL functions, not direct inserts.
- Client code: `src/data/live.ts` (loaded only when `VITE_SUPABASE_URL` is set). The store
  (`src/data/store.tsx`) keeps the same shape for sample and live data, so screens don't care.
- Not stored online yet: photos/voice/files (hidden in live mode), Study Mode timers, notes,
  AI tutor answers. No push notifications.

## Product decisions already made (don't undo without asking)
- Sign-in: name, phone (demo only), birth year, student/teacher. **No class codes** for now;
  everyone joins one demo class in sample mode.
- **Anonymous**: a mask switch in group chats, plus a separate **Anonymous tab** of open rooms where
  every message is anonymous. Fully anonymous — **teachers cannot see who sent it**.
  Report + block for every message; blocking an anonymous sender never reveals them.
- Keep teacher accounts and school classes for now (owner said "keep them for now").
- Look: **Scrapbook** theme is the default. **No samurai** anywhere unless someone picks the
  optional "Ink Ronin" theme.
- 9 profile themes (`src/themes.ts`, `src/themes/*.css`, art painted by `art/themes.js`).
  Inspired by posters the owner shared, but **no characters, logos or show titles** — keep it that way.
  A theme re-skins the whole app for its owner and colours their profile card for others.
- Profile personalisation (`src/screens/Profile.tsx`): name, emoji picture, status, bio,
  up to 6 interests, division, batch. Themes button = red palette icon in the top bar.
- No payments (owner asked to skip the business model for now).

## Ideas the owner was offered next (not started)
Polls in any chat → cricket match rooms (live score needs a paid data source; hand-updated
score first) → blood donor board, old book market, admission prep, SSC/HSC countdowns,
low-data mode, Banglish→Bangla typing, festival themes, voice rooms, safety controls for girls.

## Working style the owner wants
- Push straight to `main` (no pull requests).
- Build beneficial features without asking each time, but **ask before** anything that costs
  money, deletes their data, or changes who can see things.
- Explain in plain words; the owner is not a developer and often works in Bangla.
- The owner works on Windows; their copy is at `A:\BRAINSTORM\webapp` (PC) or on the laptop Desktop.

## Testing
- `npm run build` must pass (it type-checks).
- UI tests were Playwright scripts kept outside the repo (sample mode: chats, study, anonymous,
  rooms, themes, profile; live mode: two real users signing up and chatting on the live site).
  Worth re-creating under `tests/` if this continues.
- Check phone (390px), tablet (768px) and laptop (1440px), light and dark, Bangla and English.
