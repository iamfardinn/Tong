// টং password gate: lets YOU open your local AI tutor from anywhere through Tailscale Funnel.
// Funnel addresses are public, so everything here is locked behind your password:
//   - it serves the finished app (dist/), never the development server;
//   - nothing loads until you sign in (a long password from local-tutor/password.txt or TUTOR_PASSWORD);
//   - guessing is stopped: 5 wrong tries from one address, or 20 in total, lock sign-in for 15 minutes;
//   - only after sign-in are AI questions passed to the bridge (which itself stays on 127.0.0.1).
// Start:  node local-tutor/gateway.mjs      then:  tailscale funnel 8080
import http from "node:http";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { existsSync, readFileSync, statSync, createReadStream } from "node:fs";
import { dirname, extname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const PORT = Number(process.env.GATE_PORT || 8080);
const BRIDGE = new URL(process.env.TUTOR_BRIDGE || "http://127.0.0.1:8787");
const DIST = resolve(here, "..", "dist");
const SESSION_HOURS = 12;
const WINDOW_MS = 15 * 60_000;

// ---------- the password ----------
const pwFile = join(here, "password.txt");
const password = (process.env.TUTOR_PASSWORD || (existsSync(pwFile) ? readFileSync(pwFile, "utf8") : "")).trim();
if (password.length < 16) {
  console.error("Set a password of at least 16 characters first:");
  console.error("  put it in local-tutor\\password.txt  (that file never goes to GitHub)");
  console.error('  or run:  $env:TUTOR_PASSWORD="your long password"');
  process.exit(1);
}
if (!existsSync(join(DIST, "index.html"))) {
  console.error("No finished app found. Build it first:  npm.cmd run build");
  process.exit(1);
}
const sha = (s) => createHash("sha256").update(s, "utf8").digest();
const pwHash = sha(password);
const passwordOk = (tried) => timingSafeEqual(sha(tried), pwHash);

// ---------- sessions and lockout ----------
const sessions = new Map(); // token -> expires at
const fails = []; // { ip, at }
function cleanFails() {
  const cutoff = Date.now() - WINDOW_MS;
  while (fails.length && fails[0].at < cutoff) fails.shift();
}
function locked(ip) {
  cleanFails();
  return fails.length >= 20 || fails.filter((f) => f.ip === ip).length >= 5;
}
function clientIp(req) {
  return String(req.headers["x-forwarded-for"] || "").split(",")[0].trim() || req.socket.remoteAddress || "?";
}
function cookieToken(req) {
  const m = /(?:^|;\s*)tong_gate=([A-Za-z0-9_-]{20,})/.exec(req.headers.cookie || "");
  return m ? m[1] : null;
}
function signedIn(req) {
  const t = cookieToken(req);
  const exp = t && sessions.get(t);
  if (!exp) return false;
  if (exp < Date.now()) { sessions.delete(t); return false; }
  return true;
}

// ---------- pages ----------
function secure(res) {
  res.setHeader("X-Frame-Options", "DENY");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.setHeader("Referrer-Policy", "no-referrer");
  res.setHeader("Strict-Transport-Security", "max-age=31536000");
}
function loginPage(res, note = "", status = 200) {
  res.writeHead(status, { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" });
  res.end(`<!doctype html><html lang="bn"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>টং · sign in</title><meta name="robots" content="noindex,nofollow">
<style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:#E9E2D2;font:16px system-ui,sans-serif;color:#222}
form{background:#fff;padding:28px;border-radius:16px;box-shadow:0 6px 24px #0002;width:min(340px,88vw)}
h1{margin:0 0 6px;font-size:22px}p{margin:0 0 16px;color:#555;font-size:14px}
input{width:100%;box-sizing:border-box;padding:12px;font-size:16px;border:1px solid #bbb;border-radius:10px}
button{margin-top:12px;width:100%;padding:12px;font-size:16px;border:0;border-radius:10px;background:#2457A8;color:#fff}
.note{color:#b00020;margin-top:12px;font-size:14px}</style></head><body>
<form method="post" action="/__login"><h1>টং ☕</h1><p>Private pilot. Password needed · পাসওয়ার্ড দিন</p>
<input type="password" name="password" autocomplete="current-password" autofocus required>
<button>Sign in · ঢুকুন</button>${note ? `<div class="note">${note}</div>` : ""}</form></body></html>`);
}
function readBody(req, max) {
  return new Promise((ok, bad) => {
    let b = "";
    req.on("data", (d) => { b += d; if (b.length > max) { bad(new Error("too big")); req.destroy(); } });
    req.on("end", () => ok(b));
    req.on("error", bad);
  });
}

// ---------- the finished app ----------
const TYPES = { ".html": "text/html; charset=utf-8", ".js": "text/javascript", ".css": "text/css", ".json": "application/json",
  ".webmanifest": "application/manifest+json", ".svg": "image/svg+xml", ".png": "image/png", ".webp": "image/webp",
  ".woff2": "font/woff2", ".woff": "font/woff", ".ico": "image/x-icon", ".txt": "text/plain" };
function serveFile(req, res) {
  let path;
  try { path = decodeURIComponent(new URL(req.url, "http://x").pathname); } catch { res.writeHead(400).end(); return; }
  let file = resolve(DIST, "." + path);
  if (file !== DIST && !file.startsWith(DIST + sep)) { res.writeHead(403).end(); return; }
  if (!existsSync(file) || statSync(file).isDirectory()) file = join(DIST, "index.html"); // app routes
  const type = TYPES[extname(file)] || "application/octet-stream";
  res.writeHead(200, { "content-type": type, "cache-control": file.includes(`${sep}assets${sep}`) ? "private, max-age=31536000, immutable" : "no-cache" });
  createReadStream(file).pipe(res);
}

// ---------- AI questions, passed to the bridge ----------
function toBridge(req, res) {
  const target = new URL(req.url.replace(/^\/local-tutor/, "") || "/", BRIDGE);
  const headers = { "content-type": req.headers["content-type"] || "application/json" };
  const out = http.request(target, { method: req.method, headers }, (r) => {
    res.writeHead(r.statusCode || 502, { "content-type": r.headers["content-type"] || "application/json", "cache-control": "no-cache" });
    r.pipe(res);
  });
  out.on("error", () => { if (!res.headersSent) res.writeHead(502, { "content-type": "application/json" }); res.end(JSON.stringify({ error: "The tutor bridge isn't running (node local-tutor/bridge.mjs)." }) + "\n"); });
  let size = 0;
  req.on("data", (d) => { size += d.length; if (size > 50_000) req.destroy(); });
  req.pipe(out);
}

http.createServer(async (req, res) => {
  secure(res);
  const url = new URL(req.url, "http://x");
  const ip = clientIp(req);

  if (url.pathname === "/__login" && req.method === "GET") return loginPage(res);
  if (url.pathname === "/__login" && req.method === "POST") {
    if (locked(ip)) return loginPage(res, "Too many wrong tries. Wait 15 minutes. · অনেকবার ভুল হয়েছে, ১৫ মিনিট পর চেষ্টা করুন।", 429);
    let tried = "";
    try { tried = new URLSearchParams(await readBody(req, 2048)).get("password") || ""; } catch { return loginPage(res, "", 400); }
    if (!passwordOk(tried)) {
      fails.push({ ip, at: Date.now() });
      console.log(`✗ wrong password from ${ip}`);
      await new Promise((r) => setTimeout(r, 1000));
      return loginPage(res, "Wrong password. · ভুল পাসওয়ার্ড।", 401);
    }
    const token = randomBytes(32).toString("base64url");
    sessions.set(token, Date.now() + SESSION_HOURS * 3600_000);
    console.log(`✓ signed in from ${ip}`);
    res.writeHead(303, { location: "/", "set-cookie": `tong_gate=${token}; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=${SESSION_HOURS * 3600}` });
    return res.end();
  }
  if (url.pathname === "/__logout") {
    const t = cookieToken(req);
    if (t) sessions.delete(t);
    res.writeHead(303, { location: "/__login", "set-cookie": "tong_gate=; HttpOnly; Secure; SameSite=Strict; Path=/; Max-Age=0" });
    return res.end();
  }

  if (!signedIn(req)) {
    if (url.pathname.startsWith("/local-tutor")) { res.writeHead(401, { "content-type": "application/json" }); return res.end(JSON.stringify({ error: "signin" }) + "\n"); }
    res.writeHead(303, { location: "/__login", "cache-control": "no-store" });
    return res.end();
  }
  if (url.pathname.startsWith("/local-tutor/")) return toBridge(req, res);
  if (req.method !== "GET" && req.method !== "HEAD") { res.writeHead(405).end(); return; }
  serveFile(req, res);
}).listen(PORT, "127.0.0.1", () => {
  console.log(`টং password gate on http://127.0.0.1:${PORT}`);
  console.log(`Share it only through Tailscale:  tailscale funnel ${PORT}   (stop with: tailscale funnel ${PORT} off)`);
});
