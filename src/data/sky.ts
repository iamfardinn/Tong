// আকাশ দেখো (Same Sky): a scrolling feed of sky photos from all over Bangladesh. Open all day (owner, 29 Dec 2026),
// up to 5 a day each, shown for 7 days, ❤️ likes (only the count). No names: only the division and the time.
// The phone checks first that the photo looks like the sky (skyCheck.ts); reports are the second guard.
// Live: updates 16 + 18. Demo: painted sample skies plus your own posts on this phone.
import { IS_LIVE } from "./store";

export type SkySlot = "morning" | "day" | "sunset" | "night";
export interface Sky { id: string; url: string; division?: string; slot: SkySlot; at: number; mine: boolean; likes: number; liked: boolean }

/** The hour in Bangladesh, whatever the phone's own time zone. */
const dhakaHour = (now = new Date()) => Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Dhaka" }).format(now));
const dhakaDay = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(now);
/** The part of the day now, only to label photos (the database does the same). */
export function skySlot(now = new Date()): SkySlot {
  const h = dhakaHour(now);
  return h >= 5 && h < 9 ? "morning" : h >= 9 && h < 16 ? "day" : h >= 16 && h < 19 ? "sunset" : "night";
}
const countKey = (me: string) => `tong-sky-${me}-${dhakaDay()}`;
/** How many I posted today (on this phone). */
export const postedToday = (me: string) => Number(localStorage.getItem(countKey(me)) ?? 0);
const markPosted = (me: string) => localStorage.setItem(countKey(me), String(postedToday(me) + 1));
export const PER_DAY = 5;

/** Shrinks the photo and draws it again: this also removes hidden location data from the file. */
async function shrink(file: Blob): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1080 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("photo"))), "image/jpeg", 0.72));
}

// ---------- demo ----------
const DEMO_KEY = "tong-sky-demo", LIKES_KEY = "tong-sky-demo-likes";
function painted(i: number, slot: SkySlot): string {
  const sets = slot === "sunset"
    ? [["#2b1b4a", "#c2456b", "#f6a04d"], ["#20305c", "#e0627a", "#ffcf7a"], ["#3a2152", "#ff7e5f", "#feb47b"], ["#1c2541", "#a44a8c", "#f7b267"]]
    : slot === "night" ? [["#05070f", "#111a33", "#25305a"], ["#020409", "#0d1530", "#1d2a50"]]
    : [["#7ec8e3", "#bfe6f3", "#fff4d6"], ["#5aa9e6", "#a9d6f5", "#fde2b8"], ["#89c2d9", "#cfe8ef", "#ffffff"], ["#6fb1d6", "#d6ecf3", "#ffe8c2"]];
  const [a, b, c] = sets[i % sets.length];
  const ground = ["M0 300 L0 250 L40 250 L40 220 L70 220 L70 240 L110 240 L110 200 L140 200 L140 250 L200 250 L200 230 L230 230 L230 260 L300 260 L300 300 Z",
    "M0 300 L0 260 Q60 230 120 255 T240 250 T300 245 L300 300 Z",
    "M0 300 L0 265 L300 265 L300 300 Z M60 265 L60 215 M60 215 q-18 -6 -30 4 M60 215 q16 -10 30 -2 M60 215 q-4 -16 6 -24",
    "M0 300 L0 240 L60 200 L120 245 L180 210 L240 250 L300 225 L300 300 Z"][i % 4];
  const sun = slot === "sunset" ? `<circle cx="${80 + (i * 47) % 160}" cy="215" r="26" fill="#ffd27a" opacity=".9"/>` : slot === "night" ? `<circle cx="${70 + (i * 61) % 160}" cy="70" r="16" fill="#f4f1de"/><g fill="#fff">${[0, 1, 2, 3, 4, 5, 6].map((k) => `<circle cx="${(k * 43 + i * 17) % 300}" cy="${(k * 29 + 20) % 160}" r="1.4"/>`).join("")}</g>` : `<circle cx="${60 + (i * 53) % 180}" cy="70" r="20" fill="#fff6c9"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs><rect width="300" height="300" fill="url(#g)"/>${sun}<ellipse cx="${200 - i * 13}" cy="${90 + i * 7}" rx="46" ry="10" fill="#fff" opacity=".3"/><path d="${ground}" fill="#1d1b26" stroke="#1d1b26" stroke-width="3"/></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
function demoWall(): Sky[] {
  const places = ["dhaka", "sylhet", "chattogram", "rajshahi", "khulna", "barishal", "rangpur", "mymensingh", "dhaka", "", "sylhet", "khulna"];
  const slots: SkySlot[] = ["sunset", "sunset", "sunset", "day", "day", "night", "night", "morning", "morning", "sunset", "day", "morning"];
  const liked: string[] = JSON.parse(localStorage.getItem(LIKES_KEY) ?? "[]");
  const sample: Sky[] = places.map((d, i) => ({ id: `demo-${i}`, url: painted(i, slots[i]), division: d || undefined, slot: slots[i], at: Date.now() - (i * 3 + 1) * 3_600_000, mine: false, likes: ((i * 7) % 13) + (liked.includes(`demo-${i}`) ? 1 : 0), liked: liked.includes(`demo-${i}`) }));
  const mine: Sky[] = JSON.parse(localStorage.getItem(DEMO_KEY) ?? "[]");
  return [...mine.map((m) => ({ ...m, likes: liked.includes(m.id) ? 1 : 0, liked: liked.includes(m.id) })), ...sample].sort((a, b) => b.at - a.at);
}

// ---------- new skies since my last look (for the dot on the sky window) ----------
const SEEN_KEY = "tong-sky-seen";
let cache: { at: number; skies: Sky[] } | null = null;
export const markSkiesSeen = () => localStorage.setItem(SEEN_KEY, String(Date.now()));
/** How many skies others posted since I last opened the feed (checked at most every 5 minutes). */
export async function freshSkies(): Promise<number> {
  if (!cache || Date.now() - cache.at > 5 * 60_000) cache = { at: Date.now(), skies: await loadWall().catch(() => []) };
  const seen = Number(localStorage.getItem(SEEN_KEY) ?? 0);
  return cache.skies.filter((s) => !s.mine && s.at > seen).length;
}

// ---------- both ----------
export async function loadWall(): Promise<Sky[]> {
  if (!IS_LIVE) return demoWall();
  const L = await import("./live");
  return L.skyWall();
}

/** Post my sky now (after the sky check). Errors: "enough" (5 today), "network". */
export async function postSky(file: Blob, me: string, division?: string): Promise<void> {
  const photo = await shrink(file);
  if (!IS_LIVE) {
    if (postedToday(me) >= PER_DAY) throw "enough";
    const url = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(photo); });
    const mine: Sky[] = JSON.parse(localStorage.getItem(DEMO_KEY) ?? "[]");
    const sky: Sky = { id: `mine-${Date.now()}`, url, division, slot: skySlot(), at: Date.now(), mine: true, likes: 0, liked: false };
    try { localStorage.setItem(DEMO_KEY, JSON.stringify([sky, ...mine].slice(0, 6))); } catch { /* phone storage full */ }
    markPosted(me);
    return;
  }
  const L = await import("./live");
  await L.skyPost(photo);
  markPosted(me);
}

/** ❤️ on or off; returns the new count (demo: kept on this phone). */
export async function likeSky(s: Sky): Promise<number> {
  if (!IS_LIVE) {
    const liked: string[] = JSON.parse(localStorage.getItem(LIKES_KEY) ?? "[]");
    localStorage.setItem(LIKES_KEY, JSON.stringify(s.liked ? liked.filter((x) => x !== s.id) : [...liked, s.id]));
    return s.likes + (s.liked ? -1 : 1);
  }
  const L = await import("./live");
  return L.skyLike(s.id);
}
export async function reportSky(id: string) { if (IS_LIVE) { const L = await import("./live"); await L.skyReport(id); } }
export async function removeSky(id: string) {
  if (!IS_LIVE) { const mine: Sky[] = JSON.parse(localStorage.getItem(DEMO_KEY) ?? "[]"); localStorage.setItem(DEMO_KEY, JSON.stringify(mine.filter((s) => s.id !== id))); return; }
  const L = await import("./live"); await L.skyRemove(id);
}
