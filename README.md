# টং (Tong) web app

A Bangla and English chat app for students in Bangladesh: friends, class groups, anonymous rooms, profile themes, study tools and an AI tutor. It is an installable web app (PWA) backed by Supabase; `npm run demo` runs it on sample data. The AI tutor still gives sample answers. See `CLAUDE.md` for the full background.

## Run it

```
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build (needed to test install and offline)
```

Needs Node.js 20.19+ or 22.12+.

**Online:** https://iamfardinn.github.io/porashona-webapp/ — rebuilt by `.github/workflows/pages.yml` on every push to `main`.

**Vercel:** import this repo at vercel.com (Framework: Vite). `vercel.json` makes links to any page work. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` under Project Settings → Environment Variables.

**Backend:** copy `.env.example` to `.env` and fill it in; then `npm run dev` uses Supabase (real accounts and chats between devices). Set it up once with [`supabase/README.md`](supabase/README.md). `npm run demo` runs on sample data instead.

**Demo log-in (`npm run demo`):** student `student@tong.test` / `tong1234` on the main page; teacher `teacher@tong.test` / `tong1234` on `/teacher`. You can also sign up new student accounts.

## What's in it

| Tab | What works |
|---|---|
| Chats | Opens first. Chat list with unread counts, search and filters. Groups and private chats within one school. Photos, camera, voice messages, files (10 MB), stickers, replies, reactions, delete, mute, report, offline queue |
| In any group | `@AI question` answers for everyone. Send an MCQ the group answers in place. Send library notes. Study Mode with a countdown. "Shared here" collects files and notes |
| AI tutor | A pinned chat. Sample replies that follow the tutor rules |
| Notes | Library with search and subjects, teacher-verified first, "Send to a chat" |
| Study | My class & syllabus (NCTB chapters, six question formats), focus timer, flashcards, MCQ test, planner, help requests — all following the student's class |
| Class (teachers) | Questions by chapter, notes waiting for approval |

## Where things are

- `src/data/store.tsx`: all state and actions, saved in localStorage. Screens only use these, so a backend can replace it.
- `src/data/media.ts`: photos, voice and files, kept in IndexedDB on this device.
- `src/components/Bubble.tsx`, `Composer.tsx`: messages and the message box.
- `src/styles.css` (base), `src/ink.css` (paper, ink and lettering), `src/chat.css` (messenger).
- `art/`: source of the ink figure, paper and brush marks.

## Not built yet

- Real accounts, SMS codes, syncing between devices, push notifications, calls
- The real AI tutor, and reports reaching a teacher
- A teacher's check of the practice questions and flashcards
