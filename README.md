<<<<<<< HEAD
# PoraShona web app — milestone 1

The first build of the study chat web app from [the product spec](../docs/PRODUCT_SPEC.md). It's an installable web app (PWA) in Bangla and English that runs on **sample data in the browser**, so it can be tried before any backend or accounts exist.

## Run it

```
npm install
npm run dev        # http://localhost:5173
npm run build      # production build in dist/
npm run preview    # serve the production build (needed to test install and offline)
```

**Demo sign-in:** any name, class code `SHAPLA-9A` (or `KADAM-10B`), any 11-digit number starting `01`, and any 6-digit code. Class code `SHAPLA-T9` signs in as the teacher (Mr. Rahman). "My school isn't here yet" signs in as an independent student, with chats and note uploads off. Sign out is in the profile menu (your initial, top right) and resets the sample data.

## What's in it

| Screen | What works |
|---|---|
| Sign-in | Class code or independent sign-up, phone and code steps (demo, no SMS) |
| Home | Manga-panel layout: live Study Mode, open help requests, newest note, AI tutor |
| Chats / chat | Speech-balloon chat, teacher messages marked, offline send queue, Study Mode with countdown |
| Notes | Library with subject filter, teacher-verified first, cross-school tags, add a note (cross-school needs approval) |
| Help | Help requests, "I'll help", ask for help, AI offer after 30 minutes untaken |
| Tutor | Sample tutor replies following the tutor rules (language, guide-first, button codes shown in the student's language) |
| Note viewer | Typed notes on ruled paper, photo-page placeholders, helpful, save offline, ask the AI, teacher verify |
| Class (teachers) | Questions by chapter this week (counts only), notes waiting for approval, open help requests |
| Welcome | Three-page first-time intro with the mascot, shown once |

Language follows the browser and can be switched with the EN / বাং button. Numbers show in Bangla digits in Bangla.

## Design

Based on the reference image (paper, ink, rust, heavy condensed type) with manga elements: thick panel borders, speech balloons, halftone shading and speed lines on the one dark panel per screen. Tokens are at the top of [src/styles.css](src/styles.css). Fonts are self-hosted: Anton for Latin headlines, and Hind Siliguri for Bangla and body text.

- **Mascot:** an original chibi study buddy ([src/components/Mascot.tsx](src/components/Mascot.tsx)) in three moods: happy, think, cheer. Used on sign-in, the welcome, empty screens, home and the tutor.
- **Dark mode:** follows the phone or computer setting. Colour tokens and the dark overrides are at the top of styles.css.
- **Desktop (960px and wider):** a left side rail instead of the bottom bar, chat list beside the open chat, three-column home, two-column notes, and forms as centred dialogs.

## Not built yet

- Real backend (Supabase auth, database, realtime chat, file storage). Screens only use the actions in [src/data/store.tsx](src/data/store.tsx), so the backend can replace it without screen changes.
- Real AI tutor (server-side call using [docs/ai-tutor/SYSTEM_PROMPT.md](../docs/ai-tutor/SYSTEM_PROMPT.md)).
- Photo notes and voice notes, web push, SMS, moderation and reporting, cross-school study rooms. The teacher class view uses sample counts.
- PNG app icons (only an SVG icon so far; some phones need PNGs to install).
=======
# porashona-webapp
>>>>>>> 9233fd372507f1d2b144717225941296a4437288
