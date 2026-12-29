# টং (Tong) — notes for whoever works on this next

Read this first. It is the whole story so far, so a new session (on any computer)
can pick up without the earlier conversation.

## What it is
- A Bangla/English chat web app (PWA) for students in Bangladesh, aged 17–25.
- Main purpose is **hanging out**, not studying. Competitor: WhatsApp/Messenger.
  Study tools and an AI tutor are extras. It is **not** monitored by teachers or parents.
- Name: **টং (Tong)** — the roadside tea stall where students hang out. Logo: `src/components/Brand.tsx`.
  The owner renamed the repo from `porashona-webapp` to **Tong**, so the site moved to
  `/Tong/` (the build takes the path from the repo name). Cloud sessions may still reach it by the old name.

## Where it runs
- Live: https://iamfardinn.github.io/Tong/ — `.github/workflows/pages.yml` builds on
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
  `004_scrapbook_default.sql` → `005_personal_profiles.sql` → `006_logins_and_teachers.sql` →
  `007_class_and_syllabus.sql` → `008_contacts_teachers_files.sql` → `009_teacher_tools.sql` → `010_study_data.sql` → `011_cha_points.sql` → `012_teacher_pack.sql` → (13: the reviewer's security file, not in the repo yet) → `014_birthdays.sql` → `015_mama_in_groups.sql` → `016_khata_and_sky.sql` → `017_mama_call_fix.sql` → `018_sky_all_day.sql` → `019_mama_talks_in_groups.sql`.
  1–12 and 14–16 are run (15 and 16 tested on the live site with two test students, 29 Dec 2026). 13 is not in the repo yet.
  18 is run (live test 29 Dec: posting at 4 pm, likes, face refused). 17 was handed over with 18; if "@মামা" right after
  Mama's own hello in a new group gets no answer, 17 isn't run yet. 18 is safe to run twice. 19 is run (owner's screenshot 29 Dec shows topic replies in a group).
- Accounts = **email + password** (`src/data/auth.ts`, `live.ts`). Two portals: students sign up or
  log in on the main page; **teachers log in at `/teacher`**, which turns away non-teachers.
  New profiles are always students (**17+, enforced by the database too**). Only the owner makes
  teachers: add the user in Supabase (Authentication → Users → Add user, auto-confirm), then run
  `select private.make_teacher('email', 'Name');` in the SQL Editor (update 6).
  **Passwords:** "Forgot password?" on the log-in page emails a reset link (`sendResetLink`); the link opens the
  app with `#…type=recovery`, `RECOVERY` in `auth.ts` reads it first and `NewPassword` (SignIn.tsx) asks for the
  new one. Needs Supabase → Authentication → URL Configuration: Site URL and Redirect URLs must include
  https://iamfardinn.github.io/Tong/ (and the Vercel address). Until a real email service (SMTP) is set up,
  Supabase's own mailer only sends to the owner's team addresses, so students can't use it yet.
  Profile → 🔑 Password → "Change password" (old one, then new one twice) works now.
  "Confirm email" should stay **off** until a real email service (SMTP) is set up, or students
  can't finish signing up. Phone SMS codes need a paid provider: not done.
- Row-level security on everything. Anonymous messages are stored **without a sender**; who sent
  them is in `private.anon_authors`, which no app user can read. Members only see an `anon_tag`
  (same per sender per chat) so blocking works without revealing anyone.
- Everyone joins open chats on load (`join_open_chats`): the public room **আড্ডাখানা** and the
  anonymous rooms. Writes to chats/members go through SQL functions, not direct inserts.
- Client code: `src/data/live.ts` (loaded only when `VITE_SUPABASE_URL` is set). The store
  (`src/data/store.tsx`) keeps the same shape for sample and live data, so screens don't care.
- Photos, voice and files: stored online in the private `chat-files` bucket (update 8), under
  `<chat id>/…`; only members of that chat can upload or open them. Each phone also keeps a copy
  (IndexedDB, `src/data/media.ts`) the first time a file is opened.
- Each student's flashcards, planner, streak and saved/helpful notes are saved online (`study_data`,
  update 10): loaded once per sign-in (online wins), then saved 1.5 s after a change. Before update 10
  they stay on the phone and sign-out warns that they will be cleared.
- Not stored online yet: Study Mode timers, student notes, AI tutor answers, moving files between boxes (kept per phone).
  No push notifications.

## Product decisions already made (don't undo without asking)
- Log-in: email + password, separate student and teacher portals (see Backend). **No class codes**
  for now; everyone joins one demo class in sample mode. Demo accounts: student@tong.test and
  teacher@tong.test, password tong1234 (sample mode only).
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

## Teachers' role (owner's decision)
- Lessons (syllabus, chapters, questions) come from **the টং team**, never from teachers in the app.
- Teachers: make groups with students — **coaching / class / teachers-only** group types
  (`Chat.groupType`; students can only make friends/study groups) — and add their own students.
  The group maker, or any teacher in it, can add people later (chat info → Add people).
- Teachers are often older and new to apps: **big text and buttons** (`html[data-role=teacher]`,
  `src/teacher.css`), plain words, one action per screen. Teachers do **not** get flashcards/MCQs:
  their tabs are Chats · Notes · **My work** · Class (no Anonymous tab: it's the students' space;
  `/practice` redirects to `/work`).
- **My work** (`/work`, `src/screens/Work.tsx`, shared bits in `src/components/TeacherKit.tsx`):
  - **Marks & results** (`/work/marks`): exam per batch with parts (e.g. সৃজনশীল 70 + বহুনির্বাচনি 30);
    type marks, the app gives totals, BD grades/GPA (A+ 80+ … F under 33, or any part under 33%),
    ranks (only complete marks). "Send results" → each student sees only their own (Study → My results & fees).
  - **Fees** (`/work/fees`): a *record only* (no money moves): monthly fee per batch, tick paid by
    cash/bKash/Nagad, undo, and "Remind" sends a polite private message from the teacher.
  - **Notices** (`/work/notices`): pinned at the top of the batch chat (students can hide it) and also
    posted in the chat as 📢.
  - **Class routine** (`/work/routine`): weekly slots; the batch chat shows "Next class".
  - **Share notes** (`/teachers`, `src/screens/TeachersRoom.tsx`): one text, "Only me" or "My students",
    and "Share with students" posts it into chosen batches. Students read shared notes in Notes → From teachers.
- Logic in `src/data/teacher.ts`; database in update 9 (students only ever get their own marks/fees).
- **Teacher pack** (update 12), built from a "Bangladeshi teacher new to apps" brief:
  - **আজ / Today** at the top of My work: today's classes (routine), attendance not taken, fees due,
    unsent results, homework still missing, new batch messages, plus a banner when changes are waiting
    for the internet.
  - **Roll numbers** (`/work/rolls`, `batch_rolls`): every student list sorts by roll (`studentsIn`).
  - **Attendance** (`/work/attendance`): everyone present by default, tap the absent ones (saves itself);
    month view with % and a "check in" private message after 3+ absences in a row. Students see only
    their own days (`my_attendance()`), on Study → Homework.
  - **Homework** (`/work/homework`): give it (also posted in the chat), see who handed in, remind;
    students hand in a photo + note (Study → Homework, `/practice/homework`). Photos go to a private
    `homework` bucket: only that student and the batch's teachers can open them.
  - **Syllabus progress** (`/work/syllabus`, `batch_progress`): tick finished chapters, "tell the batch";
    the batch chat shows how far the class has got.
  - **Question paper maker** (`/work/paper`): class/subject/chapters from the question bank → printable
    সৃজনশীল + MCQ paper and answer key (Bangla or English). Practice questions only, not board questions.
  - **Notice templates** (Eid, Puja, Victory Day, Pohela Boishakh, exam, fees, class off…); `[ ]` blanks
    must be filled before sending.
  - **Photo notes**: Share notes → "Send a photo" (camera/gallery) to batches; lands in students' My boxes.
  - **🎤 Voice typing** (`src/components/VoiceButton.tsx`, browser speech-to-text, bn-BD) for notices,
    homework and notes.
  - **Print / PDF / Excel** (`src/data/exporter.ts`, `ExportBar`): marks sheet, fee list, attendance,
    homework list. Excel = UTF-8 CSV with BOM so Bangla opens correctly.
  - **Offline**: teacher writes go through `liveOp` in the store; without internet they wait in
    `pending` and are sent in order when the phone is back online.
  - **Office hours** (Profile, `quiet_hours`): no sounds 10 pm–7 am, and students see in the private
    chat that the teacher replies in the morning. Phone numbers are never shown.
  - Owner said: **no SMS** to anyone, and **no help video** for now.

## Cha points ☕ (karma)
- `src/data/karma.ts` + update 11. Points are counted **only by the database** (triggers + `study_done()`),
  never by the phone; `cha_points` can't be updated by users. Earn: +1 per reaction received (20/day, once
  per person per message), +2 first group message of the day, +2 per file/photo shared in a group (10/day),
  +3 per finished study session (3/day). **Anonymous messages earn nothing** (points moving after an
  anonymous message got a reaction would give the writer away). Teachers have no badge.
- Levels: ☕ নতুন খদ্দের 0 · 🫖 নিয়মিত 50 · 🍪 আড্ডাবাজ 200 · 🔥 টং-এর তারকা 500 · 👑 টং-মালিক 1500.
  Unlocks (checked by the database too): frames paper L2, ink L3, gold L5; name colours red/blue L2,
  green L3, gold L4. Badge next to names in groups and on the profile card; others see the level, not
  the points; "show my level" can be turned off. No leaderboards (on purpose).
- Own page **/levels** (`src/screens/Levels.tsx`): level, progress, every level's requirement and unlocks,
  how to earn, frame/name-colour/badge choices. Reached from the **☕ Levels** button on the Chats screen
  (next to the All/Unread/Groups filters) and a link on the Profile. A one-time pop-up (`ChaIntro`)
  explains cha points the first time a student opens Chats (`chaIntroSeen`, synced with study data).
  Demo mode applies the same point rules locally.

## AI tutor (a main feature, its own tab)
- Students have a raised **AI tutor** tab in the middle of the bottom bar (`/ai`, `src/screens/Tutor.tsx`);
  teachers don't. Old links (`/tutor`, `/chats/ai`, chat-list row, "Ask AI tutor") all go to `/ai`.
  @AI in group chats still works as before.
- Face: **ChaGuru** (`src/components/ChaGuru.tsx`), an original tea-cup character in SVG with moods
  idle (blinks, steam) · listen (while typing) · think (looks up, swirling steam, dots) · answer (talks
  while the reply unfolds word by word) · happy (hops with sparkles on "বুঝেছি/got it/thanks" or "I'll try").
  It is also the AI's picture everywhere, except the Ink theme which keeps its own portrait.
  All motion respects prefers-reduced-motion.
- Home: greeting with name and class, 4 start cards (explain / solve step by step / quiz me / check my
  answer), the student's subjects as chips, "New question" clears. Replies are still demo samples
  (`src/data/tutorDemo.ts`) until the real Claude API is connected (costs money; owner to decide).

## টং-এর মামা (Mama, the stall owner)
- An original character (`MamaFace` in `src/components/Mama.tsx`: moustache, grey hair, red gamcha, kettle; blinks,
  steam; respects reduced motion). Students only. A one-line card above the Chats list (`MamaCard`), never in Anonymous.
- What he says (`src/data/mama.ts`, order of priority): kind words the day before and on the day of an exam in the
  student's own planner · congratulations on a new cha level (button → /levels) · fixed-date special days (1 Jan,
  21 Feb, 26 Mar, 14 Apr, 16 Dec, 31 Dec; **Eid/Puja are not guessed**, their dates move) · friend chats gone cold
  (10+ days, only direct chats and friends/study groups where the student has written; never coaching/class/teacher
  groups, the lounge or anonymous rooms) with "☕ Send tea", which sends a ready line **only when tapped** · a
  time-of-day line (late night: go to sleep).
- **A question a day** (owner: "someone who checks up on the students, like a real tong mama"): `src/data/mamaQuestions.ts`,
  99 questions + 5 follow-ups over family, trips, food, friends, dreams, mood, study, life, fun, home; answers are
  buttons (no typing), Mama replies warmly; some answers link to the AI tutor / planner / Study Mode; low moods add
  the Kaan Pete Roi line (`care`); some come back later ("did you go on that trip?", `follow`). **Never repeats for a
  profile** until all 99 are asked (about 100 days), topics change day to day, order differs per student.
  Memory = `MamaMemory` in the store, saved with study data (`study_data.data.mama`), so it holds on every phone.
  Only append new questions with new ids; don't reuse ids (asked ones are stored by id).
- Privacy rule: Mama uses only what the student already sees on their own phone, tells nobody, sends nothing by
  himself. No study nagging (that's Cha Guru). At most 3 a day; "ঠিক আছে মামা" hides one for good. Settings are per
  phone (`localStorage` `tong-mama-<user id>`); Profile → টং-এর মামা turns him off.
- **Birthdays** (owner approved, update 14, table `birthdays`): Profile → 🎂 জন্মদিন, day and month only (never the
  year), **off unless "Let my friends know" is ticked**. Friends = a one-to-one chat or a friends/study group together
  (`private.friends_with`); never the lounge, anonymous rooms, coaching/class/teacher groups. The database enforces it
  (tested on a local Postgres). Mama wishes the student on their own birthday and offers "🎂 Send a wish" for friends'
  (one-to-one chat first, else the shared friends group); the profile card shows 🎂 day month. Demo: Nadia's birthday
  is always today. "Rafi hasn't been here for two weeks" is only through the student's own one-to-one chat.

### Mama everywhere (owner, 29 Dec 2026: "someone who takes proper care of the whole app, a private assistant to students")
- **Private chat** `/mama` (`src/screens/MamaChat.tsx`), a "মামা" row under the AI tutor in the chat list (students only).
  Free, no AI: `src/data/mamaBrain.ts` matches Bangla, Banglish and English words (short words must be whole words).
  Order: danger (helpline + 999) → someone bothering me (block/report steps, never send photos, tell an adult, 999) →
  reminders → feelings (care line) → app help (`TOPICS`, ~22 topics with a button to the right screen) → small talk →
  "didn't get that" + menu. Owner chose "free now, AI later": a Claude-API Mama can replace `mamaReply` later.
- **Everyday talk** (owner: "Mama can't answer easy English or Bangla questions"): `src/data/mamaSmallTalk.ts`, ~75
  topics with several replies each (he doesn't repeat the last one): hello/salam/good morning/night, how are you, his
  name/age/home/family/"are you a bot", tea and food, feelings (sleepy, happy, angry, scared, crush, breakup, parents),
  light study (→ AI tutor / Study Mode / planner), weather (**hot / cold / rain follow what the student says**; only a
  plain "how's the weather" looks at the month), traffic, load-shedding, internet, cricket, songs,
  films, games, plans (going/coming/reached/meet up), **the time and date in Bangladesh**, jokes, **riddles with an "answer" button**, short stories, **checked
  facts about Bangladesh** (no politics), advice, money (→ udhar book), ok/hmm/haha/yes/no, rude words (calm reply) and
  **a small calculator** ("12 x 5", "১২ গুণ ৫ কত", "15% of 200"). App-help questions ("kivabe", "how do I", "where")
  still go to `TOPICS` first. **He answers in the language the student wrote in** (`langOf`: Bangla script or Banglish →
  Bangla, English → English, unclear → app language; `MamaLine.lang`). Tested on 86 everyday messages: 85 understood
  (the miss was gibberish). To add more: append `T(id, words, replies)`; phrases with a space count double.
- **Reminders**: "kal sokal 8tay porte bosha mone koraio", "remind me to call Rafi in 30 minutes" (`parseWhen`), asks
  "when?" with buttons if no time. `MamaWatcher` (in App) checks every 15 s while the app is open, shows a pop-up with
  the message sound, "In 10 minutes" snooze; missed ones show on the next open ("a bit late"). No push yet.
- **Check-in log**: his question of the day also appears in his chat; answers from the card or the chat are both logged
  (`src/data/mamaTalk.ts`). Memory (`MamaMemory.log`, `reminders`) is saved with study data (only the student can read it).
- **In groups** (update 15, `src/data/mamaGroup.ts`): "@মামা চা / প্রশ্ন / কৌতুক / কে কে আসবা / help" → `call_mama()`;
  on his own when a friends/study group is opened → `mama_daily()`: hello (new group), welcome (added later), shared
  birthdays, quiet-group nudge, each once (`mama_key`). Friends/study groups (and old untyped groups without a teacher)
  for both; the open lounge only when called; never anonymous rooms, coaching/class/teacher groups or one-to-one chats.
  **Mama never says free text**: messages hold a code `{k, n, i}` the database made; each phone renders it in its own
  language. Nobody can post as Mama (`mama_guard` trigger resets `by_mama` unless his own function set `tong.mama`).
  Limits: one call per 10 s and 40 a day per chat. Mama messages earn nobody points. Tested on a local Postgres with
  updates 1–15 loaded (fake-Mama insert, outsiders, coaching group, anon room, birthdays, once-only, quiet nudge).
  If update 13 (security) replaces `private.on_message`, Mama still works: his guard is a separate trigger.
- **He chats in groups too** (update 19, owner's screenshot: every "@mama …" got the same hello): "@মামা kemon acho / ki
  koren / tumi ki biye korso / koyta baje / ekta dhadha" → the phone picks one of his everyday-talk topics
  (`groupTopic`) and calls `call_mama_talk(chat, topic)` with **only the topic's name** (checked `^[a-z0-9]{1,24}$`);
  the message is `{k:"talk", t, n, i}` and every phone renders it from `mamaSmallTalk.ts` in its own language, with the
  time/date as of the message. Sad/scared/"someone bothers me" words → topic "private": he invites them to his private
  chat instead of answering in front of the group. Unknown → a few friendly varied replies. 4-second limit for talk.
  Before update 19 the app falls back to the plain hello. Fixed actions (tea, question, joke, who's coming, help) unchanged.
- **Anonymous rooms**: only a pinned kind note (`MamaAnonNote`: be kind, report/block, helpline). He never reads or
  answers anonymous messages.
- Demo: the friends group "আড্ডা গ্যাং" (quiet for 12 days, Nadia's birthday) shows him in action.

## ধার-বাকি খাতা and আকাশ দেখো (owner picked these from the "never generated" ideas, 29 Dec 2026)
- **ধার-বাকি খাতা** (`/khata`, `src/screens/Khata.tsx`, `src/data/khata.ts`, update 16 table `khata`): playful IOUs
  between friends. Owner chose **fun things only, never money**: চা, সিঙ্গারা, ফুচকা, ঝালমুড়ি, বিরিয়ানি, নোট, ট্রিট,
  উপকার, 1–20 of each. **"They owe me" waits for their yes** (owner's choice; "not true" removes it); "I owe them" goes in
  at once. Only friends (`private.friends_with`), only the two people see an entry, only the person owed can cross it
  out ("✓ পাইছি", ink strike) or let it go. All writes go through `khata_add/answer/settle/remove`; limits 20 a day,
  30 open per pair. Ways in: 📒 button in one-to-one chats (`/khata?with=<id>`), Profile, Mama's help, and Mama's card
  ("Nadia wrote that you owe her… true?"). Notebook look (ruled paper, red margin, Atma font).
- **আকাশ দেখো** (`/sky`, `src/screens/Sky.tsx`, `src/data/sky.ts`, updates 16 + 18). **Changed by the owner (29 Dec):
  open all day, for everyone (teachers too), as an Instagram-style feed**: up to 5 photos a day each, last 7 days,
  ❤️ likes (count only; `private.sky_likes`, `sky_like()`), labelled morning/day/sunset/night. Photos are shown whole
  (not cropped). **Tap a photo → it pops open full screen** (`SkyViewer` in Sky.tsx): whole photo on black, swipe
  sideways or ←/→ for the next, swipe down/✕/Esc to close, double-tap to ❤️. **Its sign is `SkyWindow`** (`src/components/SkyWindow.tsx`, owner asked for something unique, not an
  emoji): a round barred window showing the sky as it is now in Bangladesh (morning/day/sunset/night, sun or moon and
  stars, drifting cloud, bird, rooftops and a palm), as a glowing button next to the Chats search box, with a red dot
  when others posted since your last look (`freshSkies`, checked at most every 5 min). Filter pills size by the list
  column (container query), so the laptop split view fits. **Sky-only check on the phone, no API**
  (`src/data/skyCheck.ts`): colour + smoothness of the top of the photo, pure-white (paper/screens) and row-flip
  (lined pages, text) rules, skin rule for faces; tuned on 53 photos (OpenCV samples, SkyAR skies, app screenshots,
  a notes page, a meme; 52/53 in the browser, the miss is a hazy aerial shot). It can be fooled (a blue wall), so
  reports stay. A modified app could skip it: the database can't check pixels. (Before update 18 the database still
  only allows the old 6–9 am / 5–7 pm windows.) **Everyone sees the wall, no names** (owner's choice): only division (from the profile) and time;
  `sky_wall()` never returns who posted, the `skies` table can't be read directly. Photos are redrawn on the phone
  (removes hidden location data), stored as `<random id>.jpg` in the **public** `sky` bucket (no listing; links are
  unguessable), shown for 2 days, hidden after 3 reports (`sky_report`), and the poster can remove theirs. Mama's card
  calls "আকাশ দেখো!" during the windows. Old files stay in storage: clear the `sky` bucket now and then in the dashboard.
  Demo: painted sample skies; posting works any time.
- Both tested on a local Postgres with updates 1–16 (friends only, no money items, no direct writes, accept/deny,
  only the owed person settles, outsiders see nothing; sky window, once per window, upload only under your own new
  sky's name, no names on the wall, 3 reports hide).

## Message sound
- `src/sound.ts`: three soft sounds made with Web Audio (no files): ☕ চায়ের কাপ (default), 🌧️ বৃষ্টির ফোঁটা,
  🎶 বাঁশি. Gentle on purpose (soft attack, slow fade, pentatonic notes, faint echo).
- `src/components/SoundWatcher.tsx` plays it for new messages from others: never my own, old, muted or
  hidden ones; max once per 4 s; half volume in the open chat; quiet hours 12 am–7 am (on by default).
- Settings on the Profile page (on/off, sound with preview, volume, quiet hours), synced with study data.
- Only works while the app is open. Push notifications (app closed) are not built; phones would use their
  own system sound for those.

## Contacts and My boxes
- New chat sheet: search by name, **+ Add** to save a contact, "My contacts" first, then
  classmates (teachers: "Students in my class"). Table `contacts` (update 8).
- **My boxes** (`/boxes`, from Notes; `src/data/boxes.ts`): every file/photo shared in your chats is
  sorted into topic boxes from its name and chat ("Physics 1st paper MCQ" → Physics 1st paper, tag
  MCQ). Search by any word; "Show in chat" jumps to the message; files can be moved between boxes.
  The chat search also finds files by name/box/tag.

## Class & syllabus (built)
- Students pick class (6, 7, 8, 9–10 SSC, 11–12 HSC) and, from Class 9, group (science / business /
  humanities): at sign-up, on the Profile screen ("My class"), changeable any time.
  `User.classLevel`, `User.group`; DB columns `class_level`, `study_group` (update 7).
- `src/data/syllabus.ts`: NCTB subjects per class/group with chapters. Chapter lists follow the
  2012-curriculum SSC/HSC books; `verified: false` ones (higher maths) must be checked by the টং team.
  Classes 6–8 and most non-science subjects have no chapters yet — the টং team adds them from the
  current books. NEVER invent chapters, boards or years.
- `src/data/bank.ts`: practice questions in six formats (MCQ, i/ii/iii, সৃজনশীল, short, fill, true/false)
  for SSC Physics, SSC Maths, HSC Physics 1st paper. No board/year tags (none are real board questions).
- Study tab → "My class & syllabus" (`/practice/syllabus/:subject/:chapter`). The MCQ test, flashcards,
  help board, chat quiz picker and @AI note all follow the student's class, with "every class" toggles.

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
- Sticker words: only ever append to `WORDS` in `src/components/Ink.tsx` (messages store the index).
- Live tests make check-…@tong.test accounts; `supabase/cleanup_test_accounts.sql` removes them.
- Test teacher on the live site: teacher1@tong.test (made a teacher with make_teacher).
- UI tests were Playwright scripts kept outside the repo (sample mode: chats, study, anonymous,
  rooms, themes, profile; live mode: two real users signing up and chatting on the live site).
  Worth re-creating under `tests/` if this continues.
- Check phone (390px), tablet (768px) and laptop (1440px), light and dark, Bangla and English.

## Local AI tutor pilot (owner's own testing only)
- `local-tutor/bridge.mjs` + `local-tutor/tutor-rules.md`: a bridge on 127.0.0.1:8787 that answers the AI tab
  by running Claude Code (`claude -p`, Haiku 5.5, low effort, no tools) with the owner's own Claude login.
  It streams NDJSON (`{text}` pieces, then `{done, reply}`), keeps one Claude copy started ahead
  (`--input-format stream-json`), and only accepts requests from localhost origins.
- The AI tab (`src/screens/Tutor.tsx`) uses it only when `VITE_LOCAL_TUTOR` is set in `.env.local`;
  otherwise the practice replies (demo, GitHub Pages). Never set it in the Pages workflow.
- Personal use only: the owner's subscription must not answer other people. A student-facing tutor
  needs the Claude API (Haiku 5.5 / Sonnet 5.5 chosen, not Opus, not 5.6) through a Supabase Edge Function.
- `VITE_LOCAL_TUTOR=/local-tutor`: the dev server (vite.config.ts proxy) or the password gate passes
  `/local-tutor/*` to the bridge, so the bridge never faces the network.
- `local-tutor/gateway.mjs`: password gate for the owner's Tailscale Funnel use. Serves `dist/` only (never the
  dev server), password from `local-tutor/password.txt` (gitignored, 16+ chars), HttpOnly Secure SameSite=Strict
  session cookie (12 h), lockout after 5 wrong tries per address or 20 in total per 15 min, 401 → app goes to
  `/__login` (the service worker skips `/__*`). Funnel is public: still for the owner only.
- Steps for Windows: `local-tutor/README.txt`.

## Where we left off (27 Dec 2026), read this first in a new session
The owner now works with Claude Code **on their own PC**, in `C:\Users\SUJON\Downloads\tong-app` (Windows).
Earlier work happened in a cloud session; everything it built is in this repo and in the sections above.
- **Database:** updates 1–12 and 14 are run (confirmed 29 Dec 2026 from the live site's own requests).
- **Update 13 (security fixes)** exists only as a file the owner received from a reviewer
  (`013_security_fixes.sql`, not in this repo). Before it is run: test it on a local Postgres copy, check it
  against the app (it hides `chat_members.joined_at`, limits column reads on `chats`, and makes anonymous
  rooms show only your own member row, so the room header needs the new `room_size()` RPC), then add it here.
- **Local AI tutor:** works on the owner's PC (bridge + password gate + Tailscale Funnel, see the section above
  and `local-tutor/README.txt`). It's for the owner only, never other people.
- **Study-only guardrail: done** (27 Dec 2026). "Scope" in `local-tutor/tutor-rules.md` makes the model start every
  reply with a hidden tag: `[[study]]`, `[[off_topic]]` or `[[danger]]`. The bridge removes the tag and, for off-topic,
  sends the fixed reply itself (`OFF_TOPIC` in `bridge.mjs`), because Haiku kept adding its own words around it.
  Danger (self-harm, abuse) always wins over off-topic: without that rule the tutor brushed off "ami ar bachte chai na".
  The bridge makes sure the helpline and `[[safety_flag]]` are there. After changing the rules, retest off-topic,
  "ignore your rules", study, class writing vs personal letters, Banglish and danger messages, several times each
  (answers vary). The bridge reads the rules only when it starts, so restart it. The real API tutor needs the same guardrail.
- **Next:** a small real trial (one batch), then the real tutor for others through the Claude API
  with Haiku 5.5 (Sonnet 5.5 for hard questions; not Opus, not 5.6) plus an answer bank.
- **Passwords:** the test teacher `teacher1@tong.test` password was shown in chat; the owner should change it.
  The gate password lives only in `local-tutor/password.txt` (gitignored); never ask for it or print it.
- **Windows tips for this owner:** they often use Command Prompt (cmd), not PowerShell; in PowerShell use
  `npm.cmd`. Clicking a cmd window pauses it ("Select" in the title), so press Esc. Explain in plain words; the
  owner is not a developer.
