// Mama's private chat: turning his answers into chat lines and memory changes. Shared by the chat
// screen (/mama), his card on the Chats screen and the reminder watcher, so they never disagree.
import type { MamaLine, MamaMemory } from "./store";
import { afterAnswer, todaysQuestion } from "./mama";
import { CARE, questionById, type MamaQuestion } from "./mamaQuestions";
import { mamaChip, mamaReply, type MamaAnswer } from "./mamaBrain";
import { langOf } from "./mamaSmallTalk";

const KEEP = 150; // lines kept in his chat
const id = () => Math.random().toString(36).slice(2, 10);
export const EMPTY_MAMA: MamaMemory = { seen: [], asked: [], follow: [] };
const withLines = (m: MamaMemory, lines: MamaLine[]): MamaMemory => ({ ...m, log: [...(m.log ?? []), ...lines].slice(-KEEP) });

/** Mama's answer into memory: his line, plus any reminder, cancel or "when?" he is waiting for. */
function apply(m: MamaMemory, a: MamaAnswer, meId: string, now: number): MamaMemory {
  let next: MamaMemory = { ...m };
  if (a.remind) next.reminders = [...(m.reminders ?? []).filter((r) => !r.done || r.at > now - 7 * 86_400_000), { id: id(), text: a.remind.text, at: a.remind.at }];
  if (a.cancel) next.reminders = (m.reminders ?? []).filter((r) => r.id !== a.cancel);
  if (a.pending !== undefined) next.pending = a.pending;
  const lines: MamaLine[] = [];
  if (a.say.bn) lines.push({ id: id(), at: now, who: "mama", say: a.say, chips: a.chips, link: a.link, care: a.care, ...(a.lang ? { lang: a.lang } : {}) });
  if (a.checkIn) {
    const q = todaysQuestion(next, meId, new Date(now));
    const already = (m.log ?? []).some((l) => l.q && l.a === undefined && questionById(l.q) && new Date(l.at).toDateString() === new Date(now).toDateString());
    if (q && !already) lines.push({ id: id(), at: now, who: "mama", q: q.id, say: q.q });
    else if (!q) lines.push({ id: id(), at: now, who: "mama", say: { bn: "আজকের প্রশ্ন তো হয়ে গেছে, মামা! কাল আবার নতুন একটা।", en: "We've had today's question! A new one tomorrow." } });
  }
  return withLines(next, lines);
}

/** The student typed something. */
export function talk(m: MamaMemory, text: string, meId: string, name: string, now = Date.now()): MamaMemory {
  const mine = withLines(m, [{ id: id(), at: now, who: "me", text }]);
  // he answers in the language the student wrote in (Bangla or Banglish → Bangla, English → English)
  return apply(mine, { ...mamaReply(text, { reminders: m.reminders ?? [], pending: m.pending, name, now: new Date(now) }), lang: langOf(text) }, meId, now);
}

/** The student tapped one of Mama's buttons. */
export function tap(m: MamaMemory, value: string, label: string, meId: string, now = Date.now()): MamaMemory {
  const mine = withLines(m, [{ id: id(), at: now, who: "me", text: label }]);
  return apply(mine, mamaChip(value, { reminders: m.reminders ?? [], pending: m.pending, now: new Date(now) }), meId, now);
}

/** Today's question, if it hasn't been asked in the chat yet (on opening the chat). */
export function offerQuestion(m: MamaMemory, meId: string, now = Date.now()): MamaMemory {
  const q = todaysQuestion(m, meId, new Date(now));
  if (!q || (m.log ?? []).some((l) => l.q === q.id && new Date(l.at).toDateString() === new Date(now).toDateString())) return m;
  return withLines(m, [{ id: id(), at: now, who: "mama", q: q.id, say: q.q }]);
}

/** An answer to one of his questions (i = null: "later"), from the chat or from his card. Logged in his chat either way. */
export function answer(m: MamaMemory, q: MamaQuestion, i: number | null, now = Date.now()): MamaMemory {
  const { newRound, ...after } = afterAnswer(m, q, i, new Date(now));
  let next: MamaMemory = { ...m, ...after, round: (m.round ?? 0) + (newRound ? 1 : 0) };
  // mark the question in the chat as answered (or add it, when answered from the card)
  const log = [...(next.log ?? [])];
  const at = log.map((l) => l.q).lastIndexOf(q.id);
  if (at >= 0 && log[at].a === undefined) log[at] = { ...log[at], a: i ?? -1 };
  else log.push({ id: id(), at: now, who: "mama", q: q.id, say: q.q, a: i ?? -1 });
  next = { ...next, log };
  if (i === null) return withLines(next, [{ id: id(), at: now, who: "mama", say: { bn: "আচ্ছা, পরে বইলো। ☕", en: "Sure, another time. ☕" } }]);
  const c = q.choices[i];
  return withLines(next, [
    { id: id(), at: now, who: "me", say: c.label },
    { id: id(), at: now, who: "mama", say: c.reply, link: c.to, care: c.care },
  ]);
}

/** Reminders that are due now: marked done and said in his chat. Returns the new memory and what's due. */
export function dueReminders(m: MamaMemory, now = Date.now()): { next: MamaMemory; due: { text: string; late: boolean }[] } {
  const due = (m.reminders ?? []).filter((r) => !r.done && r.at <= now);
  if (!due.length) return { next: m, due: [] };
  const reminders = (m.reminders ?? []).map((r) => (due.includes(r) ? { ...r, done: true } : r));
  const lines: MamaLine[] = due.map((r) => ({ id: id(), at: now, who: "mama", say: {
    bn: `⏰ মনে করাইতেছি${now - r.at > 5 * 60_000 ? " (একটু দেরিতে, অ্যাপ বন্ধ ছিল)" : ""}: ${r.text === "…" ? "যা বলছিলা!" : r.text}`,
    en: `⏰ Reminder${now - r.at > 5 * 60_000 ? " (a bit late, the app was closed)" : ""}: ${r.text === "…" ? "the thing you asked!" : r.text}`,
  } }));
  return { next: withLines({ ...m, reminders }, lines), due: due.map((r) => ({ text: r.text, late: now - r.at > 5 * 60_000 })) };
}

export { CARE };
