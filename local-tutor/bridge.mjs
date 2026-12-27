// টং local tutor bridge: for your own testing on your own PC only.
// It listens on 127.0.0.1 (this computer only) and answers the app's AI tab
// by running Claude Code (`claude -p`) with your own login. No API key.
// Start it with:  node local-tutor/bridge.mjs
import http from "node:http";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, dirname } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.TUTOR_PORT || 8787);
// Haiku 5.5 by default; set TUTOR_MODEL=claude-sonnet-5-5 to try Sonnet 5.5.
const MODEL = process.env.TUTOR_MODEL || "claude-haiku-5-5";
// Thinking effort: "low" answers fastest; try "medium" if answers feel too shallow.
const EFFORT = process.env.TUTOR_EFFORT || "low";
const RULES = process.env.TUTOR_RULES || join(here, "tutor-rules.md");
const ALLOWED = /^http:\/\/(localhost|127\.0\.0\.1):\d+$/; // only the app on this PC

// An empty folder to run in, so Claude Code loads no project files or CLAUDE.md.
const work = mkdtempSync(join(tmpdir(), "tong-tutor-"));
const rulesFile = join(work, "rules.md");
writeFileSync(rulesFile, readFileSync(RULES, "utf8"));

// Starting Claude Code takes a moment, so one copy is always started ahead and waits
// for the next question. Its words are passed on as they are written.
function startClaude() {
  const args = [
    "-p", "--model", MODEL, "--effort", EFFORT,
    "--system-prompt-file", JSON.stringify(rulesFile),
    "--tools", '""',             // no tools: it only writes text
    "--strict-mcp-config",       // no MCP servers
    "--setting-sources", '""',   // ignore your settings files
    "--disable-slash-commands",
    "--no-session-persistence",
    // stream-json input makes it wait for the question instead of giving up after 3 s
    "--input-format", "stream-json",
    "--output-format", "stream-json", "--include-partial-messages", "--verbose",
  ];
  const child = spawn("claude", args, { cwd: work, shell: true, windowsHide: true });
  child.lines = [];
  child.onLine = null;
  child.errText = "";
  let buf = "";
  child.stdout.setEncoding("utf8");
  child.stdout.on("data", (d) => {
    buf += d;
    let i;
    while ((i = buf.indexOf("\n")) >= 0) {
      const line = buf.slice(0, i).trim();
      buf = buf.slice(i + 1);
      if (!line) continue;
      if (child.onLine) child.onLine(line); else child.lines.push(line);
    }
  });
  child.stderr.on("data", (d) => (child.errText += d));
  child.on("error", () => {});
  return child;
}
let spare = startClaude();
function takeClaude() {
  const c = spare.exitCode === null && !spare.killed ? spare : startClaude();
  spare = startClaude();
  return c;
}

/** Asks Claude; calls onText for each new piece of the answer; resolves with the whole answer. */
function askClaude(prompt, onText) {
  return new Promise((resolve, reject) => {
    const child = takeClaude();
    let full = "", done = false;
    const timer = setTimeout(() => child.kill(), 120_000);
    const handle = (line) => {
      let j;
      try { j = JSON.parse(line); } catch { return; }
      const d = j.type === "stream_event" && j.event?.type === "content_block_delta" ? j.event.delta : null;
      if (d?.type === "text_delta" && d.text) { full += d.text; onText(d.text); }
      if (j.type === "result") {
        done = true;
        clearTimeout(timer);
        if (j.is_error) reject(new Error(j.result || "Claude returned an error"));
        else resolve(String(j.result || full).trim());
      }
    };
    child.lines.splice(0).forEach(handle);
    child.onLine = handle;
    child.on("close", (code) => {
      clearTimeout(timer);
      if (!done) reject(new Error((child.errText || `claude exited with ${code}`).slice(0, 400)));
    });
    child.stdin.end(JSON.stringify({ type: "user", message: { role: "user", content: prompt } }) + "\n", "utf8");
  });
}

// Which language to answer in, from the student's own words (as the app does).
const BANGLISH = /\b(ami|tumi|ki|keno|kivabe|bujhi|bujhina|na|ta|er|ekta|korte|parchi|dao|bolo|hoy)\b/i;
const replyIn = (q) => (/[\u0980-\u09FF]/.test(q) || BANGLISH.test(q) ? "Bangla (Bangla script)" : "English");

function buildPrompt({ question, history = [], classLabel = "", subject = "" }) {
  const past = history.slice(-8).map((t) => `${t.role === "tutor" ? "Tutor" : "Student"}: ${t.text}`).join("\n\n");
  return [
    `Student's class: ${classLabel || "not set"}${subject ? `\nSubject: ${subject}` : ""}`,
    past ? `Conversation so far:\n${past}` : "",
    `Student: ${question}`,
    `Reply in: ${replyIn(question.replace(/^\[button pressed: [a-z_]+\]\s*/, ""))}`,
    "Reply as the tutor, following your rules.",
  ].filter(Boolean).join("\n\n");
}

http.createServer((req, res) => {
  const origin = req.headers.origin || "";
  if (origin && !ALLOWED.test(origin)) { res.writeHead(403).end(); return; }
  if (origin) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Access-Control-Allow-Headers", "content-type");
    res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  }
  if (req.method === "OPTIONS") { res.writeHead(204).end(); return; }
  if (req.method === "GET" && req.url === "/health") { res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify({ ok: true, model: MODEL })); return; }
  if (req.method !== "POST" || req.url !== "/ask") { res.writeHead(404).end(); return; }
  let body = "";
  req.on("data", (d) => { body += d; if (body.length > 50_000) req.destroy(); });
  req.on("end", async () => {
    const started = Date.now();
    try {
      const input = JSON.parse(body);
      if (!input.question || typeof input.question !== "string") throw new Error("no question");
      // One JSON line per piece of text, then a last line with the whole answer.
      res.writeHead(200, { "content-type": "application/x-ndjson; charset=utf-8", "cache-control": "no-cache" });
      let first = 0;
      const reply = await askClaude(buildPrompt(input), (text) => {
        if (!first) first = Date.now() - started;
        res.write(JSON.stringify({ text }) + "\n");
      });
      res.end(JSON.stringify({ done: true, reply }) + "\n");
      console.log(`✓ first words ${(first / 1000).toFixed(1)}s, done ${((Date.now() - started) / 1000).toFixed(1)}s  ${input.question.slice(0, 60)}`);
    } catch (e) {
      console.error("✗", e.message);
      if (!res.headersSent) res.writeHead(500, { "content-type": "application/x-ndjson; charset=utf-8" });
      res.end(JSON.stringify({ error: e.message }) + "\n");
    }
  });
}).listen(PORT, "127.0.0.1", () => {
  console.log(`টং local tutor bridge on http://127.0.0.1:${PORT}  (model: ${MODEL}, effort: ${EFFORT})`);
  console.log("Only this PC can reach it. Keep this window open while you test. Ctrl+C to stop.");
});

// Don't leave the waiting copy of Claude running after Ctrl+C.
for (const sig of ["SIGINT", "SIGTERM"]) process.on(sig, () => { spare.kill(); process.exit(0); });
