// Helpers for the teacher tools: grades, batches, months, routines.
import type { BatchRoll, Chat, ClassExam, Routine, RoutineSlot, User } from "./types";

/** Bangladesh SSC/HSC grading. A part under 33% (e.g. failing CQ or MCQ alone) is an F. */
const SCALE: [number, string, number][] = [[80, "A+", 5], [70, "A", 4], [60, "A-", 3.5], [50, "B", 3], [40, "C", 2], [33, "D", 1], [0, "F", 0]];

export interface Result { total: number | null; full: number; percent: number | null; grade: string; gpa: number | null; complete: boolean }

export function resultOf(exam: ClassExam, studentId: string): Result {
  const marks = exam.marks[studentId] ?? [];
  const full = exam.parts.reduce((a, p) => a + p.full, 0);
  const complete = exam.parts.every((_, i) => typeof marks[i] === "number");
  if (!marks.some((m) => typeof m === "number")) return { total: null, full, percent: null, grade: "—", gpa: null, complete: false };
  const total = marks.reduce<number>((a, m) => a + (m ?? 0), 0);
  const percent = full ? Math.round((total / full) * 1000) / 10 : 0;
  const failedPart = exam.parts.some((p, i) => typeof marks[i] === "number" && (marks[i] as number) < p.full * 0.33);
  const [, grade, gpa] = failedPart ? SCALE[SCALE.length - 1] : SCALE.find(([min]) => percent >= min)!;
  return { total, full, percent, grade, gpa, complete };
}

/** Rank by total (1 = top); equal totals share a rank. */
export function ranks(exam: ClassExam, studentIds: string[]): Record<string, number> {
  const scored = studentIds.map((id) => ({ id, r: resultOf(exam, id) })).filter((x) => x.r.complete).map((x) => ({ id: x.id, t: x.r.total as number }));
  scored.sort((a, b) => b.t - a.t);
  const out: Record<string, number> = {};
  scored.forEach((x, i) => (out[x.id] = i > 0 && scored[i - 1].t === x.t ? out[scored[i - 1].id] : i + 1));
  return out;
}

/** A teacher's batches: groups they are in (not anonymous rooms, not open lounges). */
export const batchesOf = (me: User | null, chats: Chat[]) =>
  // never the public lounge or anonymous rooms: marks, fees and notices are for a teacher's own students
  me?.role === "teacher" ? chats.filter((c) => c.kind === "group" && !c.anonOnly && !c.open && c.memberIds.includes(me.id)) : [];

/** A student's roll number in a batch, if set. */
export const rollOf = (rolls: BatchRoll[], chatId: string | undefined, studentId: string) => rolls.find((r) => r.chatId === chatId && r.studentId === studentId)?.roll;

/** Students in a batch, by roll number (teachers know them that way), then by name. */
export const studentsIn = (chat: Chat | undefined, userById: (id: string) => User | undefined, rolls: BatchRoll[] = []) =>
  (chat?.memberIds ?? []).map(userById).filter((u): u is User => !!u && u.role === "student" && u.id !== "ai").sort((a, b) => {
    const ra = rollOf(rolls, chat?.id, a.id) ?? 1e9, rb = rollOf(rolls, chat?.id, b.id) ?? 1e9;
    return ra - rb || a.name.localeCompare(b.name);
  });

/** 1st, 2nd… / ১ম, ২য়… */
export function ordinal(n: number, lang: "bn" | "en", num: (n: number | string) => string) {
  if (lang === "bn") {
    const end = n === 2 || n === 3 ? "য়" : n === 4 ? "র্থ" : n === 6 ? "ষ্ঠ" : n <= 10 ? "ম" : "তম";
    return num(n) + end;
  }
  const s = n % 100 >= 11 && n % 100 <= 13 ? "th" : ["th", "st", "nd", "rd"][n % 10] ?? "th";
  return `${n}${s}`;
}

export const monthKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
export function shiftMonth(key: string, by: number) {
  const [y, m] = key.split("-").map(Number);
  return monthKey(new Date(y, m - 1 + by, 1));
}
const MONTHS_BN = ["জানুয়ারি", "ফেব্রুয়ারি", "মার্চ", "এপ্রিল", "মে", "জুন", "জুলাই", "আগস্ট", "সেপ্টেম্বর", "অক্টোবর", "নভেম্বর", "ডিসেম্বর"];
const MONTHS_EN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
export function monthName(key: string, lang: "bn" | "en", num: (n: number | string) => string) {
  const [y, m] = key.split("-").map(Number);
  return `${(lang === "bn" ? MONTHS_BN : MONTHS_EN)[m - 1]} ${num(y)}`;
}

export const DAYS: { bn: string; en: string }[] = [
  { bn: "রবিবার", en: "Sunday" }, { bn: "সোমবার", en: "Monday" }, { bn: "মঙ্গলবার", en: "Tuesday" }, { bn: "বুধবার", en: "Wednesday" },
  { bn: "বৃহস্পতিবার", en: "Thursday" }, { bn: "শুক্রবার", en: "Friday" }, { bn: "শনিবার", en: "Saturday" },
];

/** The next class from now in a weekly routine. */
export function nextClass(r: Routine | undefined, now = new Date()): { slot: RoutineSlot; at: Date } | null {
  if (!r?.slots.length) return null;
  let best: { slot: RoutineSlot; at: Date } | null = null;
  for (const slot of r.slots) {
    const [h, mi] = slot.time.split(":").map(Number);
    for (let add = 0; add <= 7; add++) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() + add, h, mi);
      if (d.getDay() !== slot.day || d <= now) continue;
      if (!best || d < best.at) best = { slot, at: d };
      break;
    }
  }
  return best;
}

/** "4:30 pm" / "বিকাল ৪:৩০" from "16:30". */
export function clock(time: string, lang: "bn" | "en", num: (n: number | string) => string) {
  const [h, m] = time.split(":").map(Number);
  const h12 = ((h + 11) % 12) + 1;
  const mm = String(m).padStart(2, "0");
  if (lang === "en") return `${h12}:${mm} ${h < 12 ? "am" : "pm"}`;
  const part = h < 5 ? "রাত" : h < 12 ? "সকাল" : h < 16 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত";
  return `${part} ${num(`${h12}:${mm}`)}`;
}
