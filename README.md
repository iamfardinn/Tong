# PoraShona web app

A messenger for school and college students in Bangladesh, with group study and an AI tutor built into the chat. It is an installable web app (PWA) in Bangla and English. It currently runs on **sample data in the browser**: there are no real accounts, no syncing between devices and no real AI yet.

## Run it

```
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build (needed to test install and offline)
```

Needs Node.js 20.19+ or 22.12+.

**Demo sign-in:** any name, class code `SHAPLA-9A` (or `KADAM-10B`), any 11-digit number starting `01`, and any 6 digits. `SHAPLA-T9` signs in as the teacher. "My school isn't here yet" signs in without a school: AI tutor, shared notes and study tools only.

## What's in it

| Tab | What works |
|---|---|
| Chats | Opens first. Chat list with unread counts, search and filters. Groups and private chats within one school. Photos, camera, voice messages, files (10 MB), stickers, replies, reactions, delete, mute, report, offline queue |
| In any group | `@AI question` answers for everyone. Send an MCQ the group answers in place. Send library notes. Study Mode with a countdown. "Shared here" collects files and notes |
| AI tutor | A pinned chat. Sample replies that follow the tutor rules |
| Notes | Library with search and subjects, teacher-verified first, "Send to a chat" |
| Study | Focus timer, flashcards, MCQ test, planner, help requests |
| Class (teachers) | Questions by chapter, notes waiting for approval |

## Where things are

- `src/data/store.tsx`: all state and actions, saved in localStorage. Screens only use these, so a backend can replace it.
- `src/data/media.ts`: photos, voice and files, kept in IndexedDB on this device.
- `src/components/Bubble.tsx`, `Composer.tsx`: messages and the message box.
- `src/styles.css` (base), `src/japan.css` (scenery and lettering), `src/chat.css` (messenger).
- `art/`: sources for the painted scenes and the kanji font.

## Not built yet

- Real accounts, SMS codes, syncing between devices, push notifications, calls
- The real AI tutor, and reports reaching a teacher
- A teacher's check of the practice questions and flashcards
