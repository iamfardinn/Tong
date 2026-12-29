// আকাশ দেখো (Same Sky): twice a day, everyone shares a photo of their sky. One wall, no names.
// Live: update 16 (sky_start / sky_done / sky_wall, public "sky" bucket with random file names).
// Demo: a few painted sample skies, and your own posts kept on this phone. Demo lets you post any time.
import { IS_LIVE } from "./store";

export type SkySlot = "morning" | "sunset";
export interface Sky { id: string; url: string; division?: string; slot: SkySlot; at: number; mine: boolean }

/** The hour in Bangladesh, whatever the phone's own time zone. */
const dhakaHour = (now = new Date()) => Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone: "Asia/Dhaka" }).format(now));
const dhakaDay = (now = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" }).format(now);

/** The open window now: 6–9 am or 5–7 pm Bangladesh time (the database checks the same). */
export function skySlot(now = new Date()): SkySlot | null {
  const h = dhakaHour(now);
  return h >= 6 && h < 9 ? "morning" : h >= 17 && h < 19 ? "sunset" : null;
}
const postedKey = (me: string, now = new Date()) => `tong-sky-${me}-${dhakaDay(now)}-${skySlot(now)}`;
export const skyPostedNow = (me: string) => !!skySlot() && localStorage.getItem(postedKey(me)) === "1";
const markPosted = (me: string) => localStorage.setItem(postedKey(me), "1");

/** Shrinks the photo and draws it again: this also removes hidden location data from the file. */
async function shrink(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, 1080 / Math.max(bmp.width, bmp.height));
  const c = document.createElement("canvas");
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext("2d")!.drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return new Promise<Blob>((ok, fail) => c.toBlob((b) => (b ? ok(b) : fail(new Error("photo"))), "image/jpeg", 0.72));
}

// ---------- demo ----------
const DEMO_KEY = "tong-sky-demo";
function painted(i: number, slot: SkySlot): string {
  const sets = slot === "sunset"
    ? [["#2b1b4a", "#c2456b", "#f6a04d"], ["#20305c", "#e0627a", "#ffcf7a"], ["#3a2152", "#ff7e5f", "#feb47b"], ["#1c2541", "#a44a8c", "#f7b267"]]
    : [["#7ec8e3", "#bfe6f3", "#fff4d6"], ["#5aa9e6", "#a9d6f5", "#fde2b8"], ["#89c2d9", "#cfe8ef", "#ffffff"], ["#6fb1d6", "#d6ecf3", "#ffe8c2"]];
  const [a, b, c] = sets[i % sets.length];
  const ground = ["M0 300 L0 250 L40 250 L40 220 L70 220 L70 240 L110 240 L110 200 L140 200 L140 250 L200 250 L200 230 L230 230 L230 260 L300 260 L300 300 Z",
    "M0 300 L0 260 Q60 230 120 255 T240 250 T300 245 L300 300 Z",
    "M0 300 L0 265 L300 265 L300 300 Z M60 265 L60 215 M60 215 q-18 -6 -30 4 M60 215 q16 -10 30 -2 M60 215 q-4 -16 6 -24",
    "M0 300 L0 240 L60 200 L120 245 L180 210 L240 250 L300 225 L300 300 Z"][i % 4];
  const sun = slot === "sunset" ? `<circle cx="${80 + (i * 47) % 160}" cy="215" r="26" fill="#ffd27a" opacity=".9"/>` : `<circle cx="${60 + (i * 53) % 180}" cy="70" r="20" fill="#fff6c9"/>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 300 300"><defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".6" stop-color="${b}"/><stop offset="1" stop-color="${c}"/></linearGradient></defs><rect width="300" height="300" fill="url(#g)"/>${sun}<ellipse cx="${200 - i * 13}" cy="${90 + i * 7}" rx="46" ry="10" fill="#fff" opacity=".35"/><path d="${ground}" fill="#1d1b26" stroke="#1d1b26" stroke-width="3"/></svg>`;
  return "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
}
function demoWall(): Sky[] {
  const places = ["dhaka", "sylhet", "chattogram", "rajshahi", "khulna", "barishal", "rangpur", "mymensingh", "dhaka", ""];
  // the last sunset (5:40 pm) and the last morning (7:40 am) before now, so the times look right
  const last = (h: number) => { const t = new Date(); t.setHours(h, 40, 0, 0); if (t.getTime() > Date.now()) t.setDate(t.getDate() - 1); return t.getTime(); };
  const sample: Sky[] = places.map((d, i) => {
    const slot: SkySlot = i < 6 ? "sunset" : "morning";
    return { id: `demo-${i}`, url: painted(i, slot), division: d || undefined, slot, at: (slot === "sunset" ? last(17) : last(7)) - (i % 6) * 6 * 60_000, mine: false };
  });
  const mine: Sky[] = JSON.parse(localStorage.getItem(DEMO_KEY) ?? "[]");
  return [...mine, ...sample].sort((a, b) => b.at - a.at);
}

// ---------- both ----------
export async function loadWall(): Promise<Sky[]> {
  if (!IS_LIVE) return demoWall();
  const L = await import("./live");
  return L.skyWall();
}

/** Post my sky now. Errors: "closed" (not sky time), "already" (one per window), "network". */
export async function postSky(file: File, me: string, division?: string): Promise<void> {
  const photo = await shrink(file);
  if (!IS_LIVE) {
    const url = await new Promise<string>((ok) => { const r = new FileReader(); r.onload = () => ok(String(r.result)); r.readAsDataURL(photo); });
    const mine: Sky[] = JSON.parse(localStorage.getItem(DEMO_KEY) ?? "[]");
    const sky: Sky = { id: `mine-${Date.now()}`, url, division, slot: skySlot() ?? (dhakaHour() < 12 ? "morning" : "sunset"), at: Date.now(), mine: true };
    try { localStorage.setItem(DEMO_KEY, JSON.stringify([sky, ...mine].slice(0, 6))); } catch { /* phone storage full: show it this time only */ }
    markPosted(me);
    return;
  }
  if (!skySlot()) throw "closed";
  const L = await import("./live");
  await L.skyPost(photo);
  markPosted(me);
}

export async function reportSky(id: string) { if (IS_LIVE) { const L = await import("./live"); await L.skyReport(id); } }
export async function removeSky(id: string) {
  if (!IS_LIVE) { const mine: Sky[] = JSON.parse(localStorage.getItem(DEMO_KEY) ?? "[]"); localStorage.setItem(DEMO_KEY, JSON.stringify(mine.filter((s) => s.id !== id))); return; }
  const L = await import("./live"); await L.skyRemove(id);
}
