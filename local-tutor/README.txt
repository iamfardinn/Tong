টং local AI tutor (your own pilot, on your PC only)
====================================================

What this is
- The AI tab answers with real Claude (Haiku 5.5) through your own Claude login on this PC.
- Nothing here goes to GitHub, and only this PC can reach it. Don't run it for other people.

You need
- Claude Code installed on this PC and signed in with your Pro account
  (in a terminal, `claude --version` should work; if not, install Claude Code and run `claude` once to log in).
- Node.js (you already have it for `npm run dev`).

Set up (once)
1. The files are already in the repo (local-tutor\ and src\screens\Tutor.tsx). Run `git pull`.
2. In tong-app, create a file named  .env.local  with this one line:
     VITE_LOCAL_TUTOR=http://127.0.0.1:8787
   (.env.local is already ignored by git.)

Every time you test (two terminals, both in tong-app)
  Terminal 1:  node local-tutor/bridge.mjs
  Terminal 2:  npm.cmd run demo    (or npm.cmd run dev for live data)
Open http://localhost:5173, sign in, open the AI tab. The note at the bottom says "Local pilot".
Each answer prints a ✓ line in terminal 1.

Speed
- Answers appear word by word as Claude writes them (first words in about 2-4 s).
- The bridge keeps one copy of Claude started in advance, so the next question skips the start-up wait.
- It uses low thinking effort for speed. For deeper answers: set TUTOR_EFFORT=medium (PowerShell: $env:TUTOR_EFFORT="medium").

Try Sonnet 5.5 instead of Haiku 5.5
  Terminal 1:  set TUTOR_MODEL=claude-sonnet-5-5   then   node local-tutor/bridge.mjs
  (PowerShell: $env:TUTOR_MODEL="claude-sonnet-5-5"; node local-tutor/bridge.mjs)

Use your full v0.4 tutor rules instead of the short version
  set TUTOR_RULES=A:\BRAINSTORM\docs\ai-tutor\SYSTEM_PROMPT.md   then start the bridge.

Who can use it
- It is off unless .env.local sets VITE_LOCAL_TUTOR, so the GitHub Pages site and the demo never use it.
- The bridge only answers requests from this PC. It is for your own testing with your own Claude login,
  not for other people: a version for students needs the API (see CLAUDE.md, AI tutor).

If the AI tab says it can't reach the local tutor: terminal 1 isn't running, or Claude Code isn't signed in.
Answers use your Pro plan's usage limits.
