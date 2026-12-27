টং local AI tutor (your own pilot, with your own Claude login)
===============================================================

What this is
- The AI tab answers with real Claude (Haiku 5.5) through Claude Code on your PC. No API key.
- It's off unless .env.local sets VITE_LOCAL_TUTOR, so the GitHub Pages and Vercel sites never use it.
- It is for YOU only. Your Pro login must not answer other people. For other users, use the Claude API.

You need
- Claude Code installed on this PC and signed in with your Pro account (`claude --version` works).
- Node.js. In Windows PowerShell type npm.cmd instead of npm.

Set up (once), in C:\Users\SUJON\Downloads\tong-app
1. git pull
2. Create .env.local with this one line (it never goes to GitHub):
     VITE_LOCAL_TUTOR=/local-tutor

A) On this PC only (two windows, both in tong-app)
  Window 1:  node local-tutor/bridge.mjs
  Window 2:  npm.cmd run demo        (or npm.cmd run dev for live data)
  Open http://localhost:5173 and the AI tab. The note at the bottom says "Local pilot".

B) From your phone or anywhere, through Tailscale Funnel with your password
  Funnel addresses are public, so the gate (gateway.mjs) locks everything behind your password,
  serves the finished app (never the dev server), and blocks guessing (5 wrong tries, or 20 in total,
  lock sign-in for 15 minutes). Sign-in lasts 12 hours.

  Once:
    - Make a long password (16+ characters, e.g. 4 random words + a number) and save it in
      local-tutor\password.txt   (that file never goes to GitHub). Don't reuse another password.
    - Install Tailscale on this PC and sign in. Turn on Funnel when Tailscale asks.
  Each time:
    Window 1:  node local-tutor/bridge.mjs
    Window 2:  npm.cmd run build            (again after every git pull)
               node local-tutor/gateway.mjs
    Window 3:  tailscale funnel 8080
  Open the https://….ts.net address that window 3 shows, type your password, sign in to the app.
  When you're done:  Ctrl+C in window 3 (or: tailscale funnel 8080 off). Then the address stops working.

  Rules: never share the address or the password; keep the PC updated; turn Funnel off when not testing.
  Window 2 prints a ✗ line for every wrong password, so you can see if anyone is trying.

Speed
- Answers appear word by word (first words in about 2-4 s). One copy of Claude is kept started in advance.
- Low thinking effort for speed. Deeper answers: $env:TUTOR_EFFORT="medium" before starting the bridge.

Other models and rules
- Sonnet 5.5:  $env:TUTOR_MODEL="claude-sonnet-5-5"  then start the bridge.
- Your full v0.4 rules:  $env:TUTOR_RULES="A:\BRAINSTORM\docs\ai-tutor\SYSTEM_PROMPT.md"
- Answers use your Pro plan's usage limits.

If the AI tab says it can't reach the local tutor: window 1 (the bridge) isn't running,
or Claude Code isn't signed in.
