// টং-এর মামা: the stall owner who notices small things. Never study nagging (that's Cha Guru's job).
// He only looks at what this student can already see on their own phone: their own chats with
// friends, their own planner, their own cha level, today's date. He never reveals anything new
// about anyone, never looks at anonymous rooms, teacher groups or the open lounge, and never
// sends anything by himself: a button only fills in a message the student chooses to send.
import type { Bi, Chat, Message, User } from "./types";
import type { Exam } from "./store";
import { levelOf } from "./karma";
import { MAMA_QUESTIONS, questionById, type MamaQuestion } from "./mamaQuestions";

export interface MamaTip {
  id: string;              // dismissed tips stay hidden (ids carry the date or the chat)
  say: Bi;
  action?: { label: Bi; to?: string; send?: { chatId: string; text: Bi } };
  ask?: MamaQuestion;      // a question with answer buttons
}

/** What Mama remembers about his questions (part of MamaMemory in the store). */
export interface AskMemory { asked: string[]; lastTopic?: string; qDay?: string; follow: { id: string; due: number }[] }

/** A number from a text, to pick the same question all day without saving anything. */
const hash = (t: string) => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };

/** Today's question: a follow-up that's due, else one not asked yet in this round, on a new topic. None if already asked today. */
export function todaysQuestion(mem: AskMemory, meId: string, now = new Date()): MamaQuestion | undefined {
  const today = dateKey(now);
  if (mem.qDay === today) return undefined;
  const due = mem.follow.filter((f) => f.due <= now.getTime()).map((f) => questionById(f.id)).find(Boolean);
  if (due) return due;
  const fresh = MAMA_QUESTIONS.filter((q) => !q.followOnly && !mem.asked.includes(q.id));
  const pool = fresh.filter((q) => q.topic !== mem.lastTopic);
  const list = pool.length ? pool : fresh;
  return list.length ? list[hash(meId + today) % list.length] : undefined;
}

/** Mama's memory after the student answers (or skips) a question. */
export function afterAnswer(mem: AskMemory, q: MamaQuestion, choice: number | null, now = new Date()): AskMemory & { newRound?: boolean } {
  const c = choice === null ? undefined : q.choices[choice];
  let asked = mem.asked.includes(q.id) ? mem.asked : [...mem.asked, q.id];
  let follow = mem.follow.filter((f) => f.id !== q.id);
  if (c?.follow) follow = [...follow, { id: c.follow.id, due: now.getTime() + c.follow.after * DAY }];
  // every question asked: start a new round (follow-ups are only asked after their answer)
  const newRound = MAMA_QUESTIONS.every((x) => x.followOnly || asked.includes(x.id));
  if (newRound) asked = [];
  return { ...mem, asked, follow, lastTopic: q.topic, qDay: dateKey(now), newRound };
}

export interface MamaInput {
  meId: string;
  myChats: Chat[];
  messages: Message[];
  exams: Exam[];
  chaPoints?: number;
  seenLevel?: number;      // the level Mama last congratulated
  people?: User[];         // with birthdays only where the database (or the demo) lets me see them
  ask?: AskMemory;         // his questions; leave out for none
  khataAsks?: { id: string; from: string; what: Bi }[]; // friends who wrote "you owe me", waiting for my yes
  skyOpen?: boolean;       // the আকাশ দেখো window is open and I haven't posted yet
  myBirthday?: { day: number; month: number };
  now?: Date;
}

const DAY = 86_400_000;
const bnNum = (n: number) => String(n).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]);
const dateKey = (d: Date) => `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`;

/** Days with a fixed date. Eid and Puja move every year, so they are not guessed here. */
const DAYS: Record<string, Bi> = {
  "1-1": { bn: "নতুন বছরের প্রথম চা, মামা! এই বছর আড্ডা আরও জমবে।", en: "First tea of the new year! May the adda be even better this year." },
  "2-21": { bn: "আজ একুশে ফেব্রুয়ারি। মায়ের ভাষায় একটা মেসেজ পাঠাও কাউকে, বাংলায়।", en: "It's 21 February, Language Martyrs' Day. Send someone a message in Bangla today." },
  "3-26": { bn: "আজ স্বাধীনতা দিবস। চা আজ একটু বেশি মিষ্টি।", en: "It's Independence Day. The tea is a little sweeter today." },
  "4-14": { bn: "শুভ নববর্ষ! পান্তা-ইলিশ খাইছো, নাকি শুধু চা?", en: "Shubho Noboborsho! Had panta-ilish yet, or just tea?" },
  "12-16": { bn: "আজ বিজয় দিবস। লাল-সবুজ চায়ের কাপে, মামা।", en: "It's Victory Day. Red and green in every cup today." },
  "12-31": { bn: "বছরের শেষ চা। যাদের সাথে এই বছর আড্ডা দিছো, একটা ধন্যবাদ দিয়ে দাও।", en: "Last tea of the year. Send a thank-you to the people you hung out with this year." },
};

/** Friendly chats only: one-to-one and friends/study groups the student is in. */
const friendly = (c: Chat) => !c.anonOnly && !c.open && (c.kind === "direct" || c.groupType === "friends" || c.groupType === "study" || !c.groupType);

export function mamaTips(x: MamaInput): MamaTip[] {
  const now = x.now ?? new Date();
  const t = now.getTime();
  const today = dateKey(now);
  const tips: MamaTip[] = [];
  const midnight = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();

  // 0. Birthdays: mine, then friends' (only people in a one-to-one chat or friends/study group with me;
  //    the database already hides everyone else's, this is a second check).
  const leap = (y: number) => (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0;
  const isToday = (b?: { day: number; month: number }) => !!b && b.month === now.getMonth() + 1 &&
    (b.day === now.getDate() || (b.month === 2 && b.day === 29 && !leap(now.getFullYear()) && now.getDate() === 28));
  const year = now.getFullYear();
  if (isToday(x.myBirthday)) tips.push({ id: `bday-me-${year}`, say: { bn: "শুভ জন্মদিন, মামা! 🎂 আজকের চা পুরা ফ্রি। অনেক বড় হও।", en: "Happy birthday! 🎂 Today's tea is on the house. Have a wonderful year." } });
  const friendChats = x.myChats.filter(friendly);
  for (const p of x.people ?? []) {
    if (p.id === x.meId || !isToday(p.birthday)) continue;
    const dm = friendChats.find((c) => c.kind === "direct" && c.memberIds.includes(p.id));
    const group = dm ? undefined : friendChats.find((c) => c.kind === "group" && c.memberIds.includes(p.id));
    const where = dm ?? group;
    if (!where) continue; // not a friend: say nothing
    tips.push({
      id: `bday-${p.id}-${year}`,
      say: { bn: `আজ ${p.name}-এর জন্মদিন 🎂! একটা শুভেচ্ছা পাঠাবা?`, en: `It's ${p.name}'s birthday today 🎂! Send a wish?` },
      action: {
        label: { bn: "🎂 শুভেচ্ছা পাঠাও", en: "🎂 Send a wish" },
        send: { chatId: where.id, text: dm ? { bn: "🎂 শুভ জন্মদিন! আজকের চা আমার পক্ষ থেকে ☕", en: "🎂 Happy birthday! Tea's on me today ☕" } : { bn: `🎂 শুভ জন্মদিন, ${p.name}!`, en: `🎂 Happy birthday, ${p.name}!` } },
      },
    });
  }

  // 0b. A friend wrote me in the udhar book: right or not?
  for (const k of x.khataAsks ?? []) tips.push({ id: `khata-${k.id}`, say: { bn: `${k.from} খাতায় লিখছে: তুমি তারে ${k.what.bn} দিবা। ঠিক নাকি, মামা?`, en: `${k.from} wrote in the udhar book that you owe them ${k.what.en}. True?` }, action: { label: { bn: "📒 খাতা দেখো", en: "📒 Open the book" }, to: "/khata" } });
  // 0c. Sky time
  if (x.skyOpen) tips.push({ id: `sky-${dateKey(now)}-${now.getHours() < 12 ? "am" : "pm"}`, say: { bn: "আকাশ দেখো, মামা! এখন সারা দেশ আকাশের ছবি দিতেছে। তোমার জানালার আকাশটা কেমন?", en: "Look up! Right now the whole country is sharing the sky. What does yours look like?" }, action: { label: { bn: "☁️ আকাশ দেখো", en: "☁️ Same Sky" }, to: "/sky" } });

  // 1. Exams in the student's own planner: kind words the day before and on the day.
  for (const e of x.exams) {
    const d = Math.round((new Date(e.date + "T00:00").getTime() - midnight) / DAY);
    if (d === 1) tips.push({ id: `exam-${e.id}-1`, say: { bn: `কাল তোমার "${e.name}" পরীক্ষা, না? আজ রাতে বেশি জাইগো না মামা। ঘুম ভালো হইলে মাথা খোলে।`, en: `Your "${e.name}" exam is tomorrow, right? Don't stay up too late. A good sleep is worth more than one more chapter.` } });
    if (d === 0) tips.push({ id: `exam-${e.id}-0`, say: { bn: `আজ "${e.name}"! ধীরে-সুস্থে লিখবা। ফিরে আসলে চা আমার পক্ষ থেকে।`, en: `"${e.name}" today! Take it slow and steady. Tea's on me when you're back.` } });
  }

  // 2. A new cha level since Mama last saw the student.
  const lvl = levelOf(x.chaPoints);
  if (x.seenLevel !== undefined && lvl.n > x.seenLevel) {
    tips.push({ id: `level-${lvl.n}`, say: { bn: `আরে! তুমি তো এখন "${lvl.name.bn}" ${lvl.icon}। টং-এ তোমার জায়গা পাকা।`, en: `Look at you, "${lvl.name.en}" now ${lvl.icon}. You've got a regular seat at this stall.` }, action: { label: { bn: "লেভেল দেখো", en: "See my level" }, to: "/levels" } });
  }

  // 3. Special days.
  const day = DAYS[`${now.getMonth() + 1}-${now.getDate()}`];
  if (day) tips.push({ id: `day-${today}`, say: day });

  // 3b. His question of the day.
  if (x.ask) {
    const q = todaysQuestion(x.ask, x.meId, now);
    if (q) tips.push({ id: `q-${q.id}-${today}`, say: q.q, ask: q });
  }

  // 4. Friend chats gone cold: the student was part of it, and nobody has written for 10+ days.
  const cold = x.myChats.filter(friendly).map((c) => {
    const ms = x.messages.filter((m) => m.chatId === c.id && !m.deleted && !m.anon);
    const last = ms[ms.length - 1];
    return { c, last, mine: ms.some((m) => m.authorId === x.meId) };
  }).filter((r) => r.last && r.mine && t - r.last.at > 10 * DAY).sort((a, b) => a.last!.at - b.last!.at);
  for (const { c, last } of cold.slice(0, 2)) {
    const days = Math.floor((t - last!.at) / DAY);
    const group = c.kind === "group";
    tips.push({
      id: `cold-${c.id}-${last!.id}`,
      say: group
        ? { bn: `"${c.name}" গ্রুপের কাপটা ${bnNum(days)} দিন ধরে ঠান্ডা পইড়া আছে, মামা। একটা চা পাঠায় দিবা?`, en: `The cup in "${c.name}" has been cold for ${days} days. Send a round of tea?` }
        : { bn: `${c.name}-এর সাথে ${bnNum(days)} দিন কোনো কথা নাই। একটু খোঁজ নিবা?`, en: `You and ${c.name} haven't talked for ${days} days. Check in on them?` },
      action: {
        label: { bn: "☕ চা পাঠাও", en: "☕ Send tea" },
        send: { chatId: c.id, text: group ? { bn: "☕ চা হবে নাকি সবার? অনেকদিন আড্ডা হয় না!", en: "☕ Tea, anyone? It's been ages since we hung out!" } : { bn: "☕ কী খবর? অনেকদিন কথা হয় না। চা খাবি?", en: "☕ Hey, how are you? It's been a while. Tea sometime?" } },
      },
    });
  }

  // 5. The time of day. One a day, so Mama is never only silent and never chatty.
  const h = now.getHours();
  const clock: Bi | null =
    h >= 1 && h < 5 ? { bn: "এত রাতে জাইগা আছো? আজকের মতো চা বন্ধ, মামা। এবার ঘুম।", en: "Still up at this hour? The stall's closed for tonight. Time to sleep." }
    : h >= 5 && h < 10 ? { bn: "সকালের প্রথম চা! আজকের দিনটা ভালো যাক।", en: "First tea of the morning! Have a good day." }
    : h >= 16 && h < 19 ? { bn: "বিকালের আড্ডার সময়। কে কে আছো টং-এ?", en: "Afternoon adda time. Who's at the stall?" }
    : h >= 22 || h < 1 ? { bn: "রাত হইছে। চোখ বেশি স্ক্রিনে রাইখো না, মামা।", en: "It's getting late. Give your eyes a rest from the screen." }
    : null;
  if (clock) tips.push({ id: `clock-${today}`, say: clock });
  return tips;
}
