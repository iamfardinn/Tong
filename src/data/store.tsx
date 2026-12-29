// App state, saved in the browser (localStorage). Chats come from Supabase when
// VITE_SUPABASE_URL is set (live.ts), otherwise from sample data (the demo).
// Screens only use the actions exposed here, so they don't care which.
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { clearMedia } from "./media";
import { demoTutorReply, forClass, parseTutorReply } from "./tutorDemo";
import { CLASSES } from "./syllabus";
import type { AttendanceDay, BatchRoll, Homework, MyAttendance, Progress, Submission, Media } from "./types";
import type { Chat, ClassExam, FeePayment, FeePlan, GroupType, HelpRequest, Message, Note, Notice, PayMethod, Routine, RoutineSlot, SubjectId, TeacherNote, TutorTurn, User } from "./types";
import type { Box } from "./boxes";
import { DEFAULT_SOUND, type SoundPrefs } from "../sound";
import { mamaCall, mamaPlace } from "./mamaGroup";
import { groupTopic } from "./mamaSmallTalk";
import { demoKhata, type KhataEntry, type KhataItem } from "./khata";
import * as sample from "./sample";

/** Connected to the real backend? */
export const IS_LIVE = !!import.meta.env.VITE_SUPABASE_URL;
// loaded on demand, so the demo build carries no backend code
const live = () => import("./live");
import { GAPS, addDays, dayKey, starterCards, type Card } from "./practice";

interface State {
  me: User | null;
  people: User[];       // live: everyone signed up
  chats: Chat[];
  messages: Message[];
  notes: Note[];
  help: HelpRequest[];
  tutor: TutorTurn[];
  helpfulIds: string[]; // notes I marked helpful
  savedIds: string[];   // notes kept for offline reading
  welcomed: boolean;    // first-time welcome seen
  // practice: belongs to this student and lives on this device
  cards: Card[];
  days: Record<string, Day>; // by local date
  goalMin: number;           // daily focus goal, minutes
  focus: { startedAt: number; endsAt: number; subject: SubjectId } | null;
  focusDone: number;         // minutes of the block that just finished, until dismissed
  tasks: Task[];
  exams: Exam[];
  hiddenIds: string[];       // messages this student reported and no longer sees
  blocked: { named: string[]; anon: string[] }; // people whose messages I hide; anonymous blocks stay anonymous
  lastRead: Record<string, number>; // chat id → when it was last open
  muted: string[];                  // chat ids
  contacts: string[];               // people I saved, by user id
  khata: KhataEntry[];              // ধার-বাকি খাতা: entries I'm part of (update 16)
  teacherNotes: TeacherNote[];      // teachers: all; students: only the public parts
  fileBoxes: Record<string, Box>;   // media id → box I moved it to
  chaIntroSeen?: boolean;           // the one-time cha points pop-up
  sound?: SoundPrefs;               // notification sound settings
  mama?: MamaMemory;                // টং-এর মামা: what he has asked and said (synced with study data)
  rolls: BatchRoll[];
  attendance: AttendanceDay[];      // teachers
  myAttendance: MyAttendance[];     // students: only their own
  homework: Homework[];
  submissions: Submission[];        // teachers: their batches; students: their own
  progress: Progress[];             // chapters finished per batch
  pending: { op: string; args: unknown[] }[]; // teacher changes waiting for the internet
  classExams: ClassExam[];          // teachers: theirs; students: their own marks, once sent
  feePlans: FeePlan[];
  feePayments: FeePayment[];        // students: only their own
  notices: Notice[];
  routines: Routine[];
}

export interface Day { min: number; cards: number; quiz: number }
export interface Task { id: string; text: string; subject: SubjectId; due: string; done: boolean }
export interface Exam { id: string; name: string; date: string }
/** টং-এর মামা's memory for one student: kept with the study data, so he never repeats himself on another phone. */
export interface MamaMemory {
  off?: boolean;
  seen: string[];                          // notes already waved away
  day?: string; shown?: number;            // how many notes today (at most 3)
  level?: number;                          // the cha level he last congratulated
  asked: string[];                         // questions asked in this round (never repeated until all are asked)
  lastTopic?: string; qDay?: string;       // so topics change from day to day, one question a day
  follow: { id: string; due: number }[];   // questions to come back to ("did you go on that trip?")
  round?: number;                          // how many times he has gone through every question
  log?: MamaLine[];                        // his private chat with this student (only they can see it)
  reminders?: { id: string; text: string; at: number; done?: boolean }[];
  pending?: string | null;                 // a reminder waiting for "when?"
}
/** One line in Mama's private chat. */
export interface MamaLine {
  id: string; at: number; who: "mama" | "me";
  text?: string;                                            // what the student typed, or tapped
  say?: { bn: string; en: string };                         // what Mama said
  chips?: { label: { bn: string; en: string }; value: string }[];
  link?: { path: string; label: { bn: string; en: string } };
  care?: boolean;
  q?: string;                                               // a daily question (answer buttons come from it)
  a?: number;                                               // its answer (-1: "later")
  lang?: "bn" | "en";                                       // shown in this language (the one the student wrote in)
}

/** Messages this person reported, or sent by someone they blocked. */
export function hides(p: Pick<State, "hiddenIds" | "blocked">, m: Message): boolean {
  const b = p.blocked ?? { named: [], anon: [] };
  return p.hiddenIds.includes(m.id) || (m.anon ? b.anon : b.named).includes(m.authorId);
}

/** Adds to today's totals. */
function logDay(p: State, add: Partial<Day>): Record<string, Day> {
  const k = dayKey(), d = p.days[k] ?? { min: 0, cards: 0, quiz: 0 };
  return { ...p.days, [k]: { min: d.min + (add.min ?? 0), cards: d.cards + (add.cards ?? 0), quiz: d.quiz + (add.quiz ?? 0) } };
}

/** Days in a row with some study. Today only counts once something is done, but doesn't break it. */
export function streakOf(days: Record<string, Day>): number {
  let k = dayKey(), n = 0;
  if (!days[k]) k = addDays(k, -1);
  while (days[k]) { n++; k = addDays(k, -1); }
  return n;
}

const KEY = "porashona-demo-v2";

function fresh(): State {
  return {
    me: null,
    people: [],
    chats: IS_LIVE ? [] : sample.chats,
    messages: IS_LIVE ? [] : sample.messages,
    // the demo's made-up notes and questions never show on the live site
    notes: IS_LIVE ? [] : sample.notes,
    help: IS_LIVE ? [] : sample.helpRequests,
    tutor: [],
    helpfulIds: [],
    savedIds: [],
    welcomed: false,
    cards: starterCards,
    days: {},
    goalMin: 30,
    focus: null,
    focusDone: 0,
    tasks: [],
    exams: [],
    hiddenIds: [],
    blocked: { named: [], anon: [] },
    lastRead: {},
    muted: [],
    contacts: [],
    khata: IS_LIVE ? [] : demoKhata(),
    teacherNotes: IS_LIVE ? [] : sample.teacherNotes,
    fileBoxes: {},
    classExams: IS_LIVE ? [] : sample.classExams,
    feePlans: IS_LIVE ? [] : sample.feePlans,
    feePayments: IS_LIVE ? [] : sample.feePayments,
    notices: IS_LIVE ? [] : sample.notices,
    routines: IS_LIVE ? [] : sample.routines,
    rolls: IS_LIVE ? [] : sample.rolls,
    attendance: IS_LIVE ? [] : sample.attendance,
    myAttendance: [],
    homework: IS_LIVE ? [] : sample.homework,
    submissions: IS_LIVE ? [] : sample.submissions,
    progress: IS_LIVE ? [] : sample.progress,
    pending: [],
  };
}

/** In the demo a student belongs to every sample group of their own school, and to no other. */
const joinSchool = (chats: Chat[], me: User) =>
  chats.map((c) => (c.kind === "group" && c.schoolId === me.schoolId && !c.memberIds.includes(me.id) ? { ...c, memberIds: [...c.memberIds, me.id] } : c));

export const asksAi = (text: string) => /(^|\s)@ai\b/i.test(text);

function initial(): State {
  try {
    const saved = localStorage.getItem(KEY);
    // spread over the defaults, so data saved by an older version still loads
    if (saved) {
      const p = { ...fresh(), ...(JSON.parse(saved) as State) };
      if (IS_LIVE) {
        // older live saves still hold the demo's notes and help posts
        const demo = new Set([...sample.notes.map((n) => n.id), ...sample.helpRequests.map((h) => h.id)]);
        p.notes = p.notes.filter((n) => !demo.has(n.id));
        p.help = p.help.filter((h) => !demo.has(h.id));
      }
      // older saves have no school on their chats and miss sample chats added since
      const chats = p.chats.map((c) => ({ ...c, schoolId: c.schoolId ?? "shapla" }));
      const added = sample.chats.filter((c) => !chats.some((x) => x.id === c.id));
      const list = [...chats, ...added];
      // sample messages added since (like the sample files), in time order
      const have = new Set(p.messages.map((m) => m.id));
      const missing = IS_LIVE ? [] : sample.messages.filter((m) => !have.has(m.id));
      return {
        ...p,
        chats: p.me ? joinSchool(list, p.me) : list,
        messages: missing.length ? [...p.messages, ...missing].sort((a, b) => a.at - b.at) : p.messages,
      };
    }
  } catch {
    /* corrupt or blocked storage: start fresh */
  }
  return fresh();
}

const uid = () => Math.random().toString(36).slice(2, 10);
const awardedFocus = new Set<number>();

export function useOnline() {
  const [online, setOnline] = useState(navigator.onLine);
  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener("online", on);
    window.addEventListener("offline", off);
    return () => {
      window.removeEventListener("online", on);
      window.removeEventListener("offline", off);
    };
  }, []);
  return online;
}

function useStoreState() {
  const [s, setS] = useState<State>(initial);
  const online = useOnline();
  const [aiTyping, setAiTyping] = useState<string | null>(null); // chat where the AI is writing

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(s));
    } catch {
      /* storage full or blocked: keep working from memory */
    }
  }, [s]);

  // Live: flashcards, planner, streak and saved notes are kept online too (update 10),
  // so signing out or changing phone loses nothing. Loaded once per sign-in, then saved
  // a moment after each change. Until it has loaded, nothing is written (no overwriting).
  const [studySynced, setStudySynced] = useState(false);
  const studyFor = useRef<string | null>(null);
  const studyData = { cards: s.cards, days: s.days, goalMin: s.goalMin, tasks: s.tasks, exams: s.exams, savedIds: s.savedIds, helpfulIds: s.helpfulIds, chaIntroSeen: s.chaIntroSeen, sound: s.sound, mama: s.mama };
  const studyJson = JSON.stringify(studyData);
  useEffect(() => {
    const id = s.me?.id;
    if (!IS_LIVE || !id || studyFor.current === id) return;
    studyFor.current = id;
    setStudySynced(false);
    void live().then(async (L) => {
      const row = await L.loadStudy();
      if (row === undefined || studyFor.current !== id) return; // update 10 not run yet
      if (row) setS((p) => ({ ...p, ...row }));
      else await L.saveStudy(id, JSON.parse(studyJson)); // first time: keep what this phone has
      setStudySynced(true);
    }).catch(() => {});
    // studyJson is read once here on purpose
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s.me?.id]);
  useEffect(() => {
    if (!IS_LIVE || !studySynced || !s.me) return;
    const id = s.me.id;
    const t = setTimeout(() => void live().then((L) => L.saveStudy(id, JSON.parse(studyJson))).catch(() => {}), 1500);
    return () => clearTimeout(t);
  }, [studyJson, studySynced, s.me]);

  // Teachers' changes (marks, fees, attendance…) made without internet wait here and are sent
  // as soon as the phone is online again, in the order they were made.
  const liveOp = (op: string, args: unknown[]) => {
    if (!IS_LIVE) return;
    const queue = () => setS((p) => ({ ...p, pending: [...p.pending, { op, args }] }));
    if (!navigator.onLine) return queue();
    void live().then((L) => (L as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>)[op](...args)).catch((e: unknown) => {
      if (!navigator.onLine || /fetch|network|load failed/i.test(String((e as { message?: string })?.message ?? e))) queue();
    });
  };
  const flushing = useRef(false);
  useEffect(() => {
    if (!IS_LIVE || !online || !s.me || !s.pending.length || flushing.current) return;
    flushing.current = true;
    const ops = s.pending;
    setS((p) => ({ ...p, pending: p.pending.slice(ops.length) }));
    void (async () => {
      const L = (await live()) as unknown as Record<string, (...a: unknown[]) => Promise<unknown>>;
      for (const [i, o] of ops.entries()) {
        try { await L[o.op](...o.args); }
        catch (e) {
          if (/fetch|network|load failed/i.test(String((e as { message?: string })?.message ?? e))) {
            const rest = ops.slice(i); // still offline: put the rest back, in order
            setS((p) => ({ ...p, pending: [...rest, ...p.pending] }));
            break;
          }
        }
      }
      flushing.current = false;
      void reload();
    })();
  }, [online, s.pending.length, s.me]); // eslint-disable-line react-hooks/exhaustive-deps

  // Live: load my chats, then follow changes as they happen.
  const reload = useCallback(async () => {
    if (!IS_LIVE || !s.me) return;
    const L = await live();
    const me = s.me.id;
    try {
      if ((await L.session()) !== me) { setS({ ...fresh(), welcomed: false }); return; } // signed out elsewhere
      const snap = await L.load(me);
      setS((p) => ({
        ...p,
        people: snap.people,
        // my cha points are counted by the database
        me: p.me ? (() => {
          const mine = snap.people.find((u) => u.id === me);
          // my cha points come from the database; so does my birthday (update 14)
          return { ...p.me, chaPoints: mine?.chaPoints ?? p.me.chaPoints, birthday: mine?.birthday, birthdayShared: mine?.birthdayShared };
        })() : p.me,
        contacts: snap.contacts ?? p.contacts,
        khata: snap.khata ?? p.khata,
        teacherNotes: snap.teacherNotes ?? p.teacherNotes,
        classExams: snap.classExams ?? p.classExams,
        feePlans: snap.feePlans ?? p.feePlans,
        feePayments: snap.feePayments ?? p.feePayments,
        notices: snap.notices ?? p.notices,
        routines: snap.routines ?? p.routines,
        rolls: snap.rolls ?? p.rolls,
        attendance: snap.attendance ?? p.attendance,
        myAttendance: snap.myAttendance ?? p.myAttendance,
        homework: snap.homework ?? p.homework,
        submissions: snap.submissions ?? p.submissions,
        progress: snap.progress ?? p.progress,
        chats: snap.chats.map((c) => ({ ...c, study: p.chats.find((x) => x.id === c.id)?.study })),
        // keep what only exists here: tutor answers and messages still on their way
        messages: [...snap.messages, ...p.messages.filter((m) => m.id.startsWith("local-") || (m.status === "queued" && m.id.startsWith("out-")))].sort((a, b) => a.at - b.at),
      }));
    } catch { /* offline or not set up yet: keep what we have */ }
  }, [s.me?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!IS_LIVE || !s.me) return;
    void reload();
    let ch: Awaited<ReturnType<Awaited<ReturnType<typeof live>>["watch"]>> | undefined, gone = false;
    void live().then((L) => { if (!gone) ch = L.watch(() => void reload()); });
    return () => { gone = true; if (ch) void live().then((L) => L.unwatch(ch!)); };
  }, [reload, s.me?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  /** Live: send queued messages. Each one is replaced by the server's copy on the next load. */
  async function flush(only?: Message[]) {
    if (!IS_LIVE || !navigator.onLine) return;
    const L = await live();
    const out = (only ?? s.messages.filter((m) => m.status === "queued" && m.id.startsWith("out-"))).filter((m) => !sending.current.has(m.id));
    for (const m of out) {
      sending.current.add(m.id); // never send the same message twice at once
      try {
        await L.send(m.chatId, m.text, m);
        setS((p) => ({ ...p, messages: p.messages.filter((x) => x.id !== m.id) }));
      } catch (e) {
        console.warn("Tong: message not sent yet, will retry", e); // stays queued
      } finally {
        sending.current.delete(m.id);
      }
    }
    void reload();
  }
  const sending = useRef(new Set<string>());
  const mamaOpened = useRef(new Set<string>()); // groups Mama has looked at this session
  const userOf = (id: string) => (IS_LIVE ? s.people : sample.users).find((u) => u.id === id) ?? (s.me?.id === id ? s.me : undefined);
  // Anything still waiting is tried again every few seconds, not only when the network returns.
  const waiting = IS_LIVE && s.messages.some((m) => m.status === "queued" && m.id.startsWith("out-"));
  useEffect(() => {
    if (!waiting || !online) return;
    const t = setTimeout(() => void flush(), 4000);
    return () => clearTimeout(t);
  }); // eslint-disable-line react-hooks/exhaustive-deps

  // When the connection returns, send everything that was queued.
  useEffect(() => {
    if (!online) return;
    if (IS_LIVE) { void flush(); return; }
    setS((p) =>
      p.messages.some((m) => m.status === "queued")
        ? { ...p, messages: p.messages.map((m) => (m.status === "queued" ? { ...m, status: "sent" } : m)) }
        : p,
    );
  }, [online]);

  // Finish a focus block when its time is up, also if the app was closed meanwhile.
  useEffect(() => {
    if (!s.focus) return;
    const finish = () =>
      setS((p) => {
        if (!p.focus || p.focus.endsAt > Date.now()) return p;
        const min = Math.round((p.focus.endsAt - p.focus.startedAt) / 60_000);
        // a finished session earns cha points: counted by the database live, here in the demo
        if (IS_LIVE && !awardedFocus.has(p.focus.startedAt)) {
          awardedFocus.add(p.focus.startedAt); // updaters can run twice; award once
          void live().then((L) => L.studyDone()).then((pts) => { if (typeof pts === "number") setS((q) => (q.me ? { ...q, me: { ...q.me, chaPoints: pts } } : q)); }, () => {});
        }
        const me = p.me && !IS_LIVE ? { ...p.me, chaPoints: (p.me.chaPoints ?? 0) + 3 } : p.me;
        return { ...p, me, focus: null, focusDone: min, days: logDay(p, { min }) };
      });
    const id = setTimeout(finish, Math.max(0, s.focus.endsAt - Date.now()) + 50);
    // phones pause timers in the background, so check again on return
    document.addEventListener("visibilitychange", finish);
    return () => { clearTimeout(id); document.removeEventListener("visibilitychange", finish); };
  }, [s.focus]);

  const userById = useCallback(
    (id: string): User | undefined => (s.me?.id === id ? s.me : (IS_LIVE ? s.people : sample.users).find((u) => u.id === id)),
    [s.me, s.people],
  );

  return {
    ...s,
    studySynced,
    online,
    userById,
    hidden: (m: Message) => hides(s, m),
    /** People I can start a chat with. */
    people: (IS_LIVE ? s.people : sample.users).filter((u) => u.schoolId && u.schoolId === s.me?.schoolId && u.id !== s.me?.id),
    aiTyping,
    /** The chats this person may see: their own school only. */
    myChats: s.chats.filter((c) => {
      if (!s.me?.schoolId || c.schoolId !== s.me.schoolId) return false;
      return c.kind === "direct" ? !c.memberIds.includes(s.me.id) : c.memberIds.includes(s.me.id);
    }),
    unread: (chatId: string) =>
      s.messages.filter((m) => m.chatId === chatId && m.authorId !== s.me?.id && !m.deleted && !hides(s, m) && m.at > (s.lastRead[chatId] ?? 0)).length,
    signIn(me: User) {
      setS((p) => ({
        ...p,
        me,
        chats: joinSchool(p.chats, me),
      }));
    },
    signOut() {
      studyFor.current = null;
      setStudySynced(false);
      if (IS_LIVE) void live().then((L) => L.signOut());
      localStorage.removeItem(KEY);
      void clearMedia();
      setS({ ...initial(), me: null });
    },
    send(chatId: string, text: string, extra?: Pick<Message, "replyTo" | "media" | "noteId" | "sticker" | "quizId" | "anon">) {
      if (!s.me) return;
      if (s.chats.find((c) => c.id === chatId)?.anonOnly) extra = { ...extra, anon: true };
      const m: Message = { ...extra, id: (IS_LIVE ? "out-" : "") + uid(), chatId, authorId: s.me.id, text, at: Date.now(), status: navigator.onLine && !IS_LIVE ? "sent" : "queued" };
      // demo only: the same cha-point rules the database uses live (first group message of the day, files)
      let pts = 0;
      const isGroup = (id: string) => s.chats.find((c) => c.id === id)?.kind === "group";
      if (!IS_LIVE && isGroup(chatId) && !m.anon) {
        const dayStart = new Date().setHours(0, 0, 0, 0);
        if (!s.messages.some((x) => x.authorId === s.me!.id && !x.anon && x.at >= dayStart && isGroup(x.chatId))) pts += 2;
        if (m.media && m.media.kind !== "voice") pts += 2;
      }
      setS((p) => ({ ...p, messages: [...p.messages, m], me: pts && p.me ? { ...p.me, chaPoints: (p.me.chaPoints ?? 0) + pts } : p.me }));
      // "@মামা …" in a group he may speak in: the database answers live; the demo answers here
      let call = mamaCall(text);
      // a plain "@মামা kemon acho": one of his conversation topics (only its name goes to the database)
      const topic = call ? groupTopic(text) : "";
      if (call && topic === "private") call = "hi";
      const chat = s.chats.find((c) => c.id === chatId);
      const place = call && !m.anon ? mamaPlace(chat, !!chat?.memberIds.some((id) => userOf(id)?.role === "teacher")) : null;
      const talk = call === "hi";
      if (IS_LIVE) void flush([m]).then(() => (place ? live().then((L) => (talk ? L.callMamaTalk(chatId, topic) : L.callMama(chatId, call!))) : undefined)).catch(() => {});
      else if (place) {
        const name = s.me.name;
        setTimeout(() => setS((p) => ({ ...p, messages: [...p.messages, { id: uid(), chatId, authorId: "mama", text: "", at: Date.now(), status: "sent", mama: talk ? { k: "talk", t: topic, n: name, i: Math.floor(Math.random() * 1000) } : { k: call!, n: name, i: Math.floor(Math.random() * 1000) } }] })), 900);
      }
      if (!asksAi(text) || !navigator.onLine) return;
      // the AI only reads messages that call it by name
      const question = text.replace(/@ai\b/gi, "").trim();
      setAiTyping(chatId);
      setTimeout(() => {
        const reply: Message = { id: (IS_LIVE ? "local-" : "") + uid(), chatId, authorId: "ai", text: parseTutorReply(forClass(demoTutorReply(question), (() => { const c = CLASSES.find((x) => x.id === s.me?.classLevel); return c ? c.label[/[\u0980-\u09FF]/.test(question) ? "bn" : "en"] : ""; })(), question)).text, at: Date.now(), status: "sent", replyTo: m.id };
        setAiTyping(null);
        setS((p) => (p.me ? { ...p, messages: [...p.messages, reply] } : p));
      }, 1300);
    },
    /** ধার-বাকি খাতা. theyOwe: "they owe me" (waits for their yes); otherwise "I owe them". Errors come back as text codes. */
    async khataAdd(other: string, item: KhataItem, qty: number, theyOwe: boolean): Promise<void> {
      if (!s.me) return;
      const me = s.me.id;
      if (IS_LIVE) { const L = await live(); await L.khataAdd(other, item, qty, theyOwe); await reload(); return; }
      const e: KhataEntry = { id: uid(), owedTo: theyOwe ? me : other, owes: theyOwe ? other : me, item, qty, madeBy: me, status: theyOwe ? "asked" : "open", at: Date.now() };
      setS((p) => ({ ...p, khata: [...p.khata, e] }));
      // demo: the friend says yes a moment later
      if (theyOwe) setTimeout(() => setS((p) => ({ ...p, khata: p.khata.map((x) => (x.id === e.id && x.status === "asked" ? { ...x, status: "open" } : x)) })), 4000);
    },
    async khataAnswer(id: string, yes: boolean) {
      setS((p) => ({ ...p, khata: yes ? p.khata.map((x) => (x.id === id ? { ...x, status: "open" } : x)) : p.khata.filter((x) => x.id !== id) }));
      if (IS_LIVE) { const L = await live(); await L.khataAnswer(id, yes).catch(() => {}); void reload(); }
    },
    async khataSettle(id: string) {
      setS((p) => ({ ...p, khata: p.khata.map((x) => (x.id === id ? { ...x, status: "settled", settledAt: Date.now() } : x)) }));
      if (IS_LIVE) { const L = await live(); await L.khataSettle(id).catch(() => {}); void reload(); }
    },
    async khataRemove(id: string) {
      setS((p) => ({ ...p, khata: p.khata.filter((x) => x.id !== id) }));
      if (IS_LIVE) { const L = await live(); await L.khataRemove(id).catch(() => {}); void reload(); }
    },
    /** Opening a friends/study group: Mama says what's due there (once each). */
    mamaDaily(chatId: string) {
      if (!s.me || mamaOpened.current.has(chatId)) return;
      mamaOpened.current.add(chatId);
      if (IS_LIVE) { void live().then((L) => L.mamaDaily(chatId)).then(() => reload()).catch(() => {}); return; }
      const chat = s.chats.find((c) => c.id === chatId);
      if (mamaPlace(chat, !!chat?.memberIds.some((id) => userOf(id)?.role === "teacher")) !== "friends") return;
      const now = new Date(), today = `${now.getFullYear()}-${now.getMonth() + 1}-${now.getDate()}`;
      const add: Message[] = [];
      const say = (key: string, mama: Message["mama"]) => { const id = `mama-${chatId}-${key}`; if (!s.messages.some((x) => x.id === id)) add.push({ id, chatId, authorId: "mama", text: "", at: Date.now(), status: "sent", mama }); };
      for (const id of chat!.memberIds) {
        const u = userOf(id);
        if (u?.birthday && u.birthday.day === now.getDate() && u.birthday.month === now.getMonth() + 1) say(`bday-${id}-${today}`, { k: "bday", n: u.name });
      }
      const last = s.messages.filter((x) => x.chatId === chatId && x.authorId !== "mama" && !x.deleted).at(-1);
      if (last && Date.now() - last.at > 10 * 86_400_000) say(`quiet-${last.id}`, { k: "quiet" });
      if (add.length) setS((p) => ({ ...p, messages: [...p.messages, ...add] }));
    },
    react(id: string, emoji: string) {
      if (!s.me) return;
      const me = s.me.id;
      setS((p) => ({
        ...p,
        messages: p.messages.map((m) => {
          if (m.id !== id) return m;
          const had = m.reactions?.[emoji]?.includes(me);
          // one reaction each: a new one replaces the old one
          const next: Record<string, string[]> = {};
          for (const [e, who] of Object.entries(m.reactions ?? {})) {
            const rest = who.filter((w) => w !== me);
            if (rest.length) next[e] = rest;
          }
          if (!had) next[emoji] = [...(next[emoji] ?? []), me];
          if (IS_LIVE) void live().then((L) => L.react(id, me, had ? null : emoji)).catch(() => void reload());
          return { ...m, reactions: next };
        }),
      }));
    },
    /** Only the author can delete; the others see that something was removed. */
    deleteMessage(id: string) {
      if (IS_LIVE) void live().then((L) => L.removeMessage(id)).catch(() => void reload());
      setS((p) => ({
        ...p,
        messages: p.messages.map((m) =>
          m.id === id && m.authorId === p.me?.id ? { id: m.id, chatId: m.chatId, authorId: m.authorId, at: m.at, status: m.status, text: "", deleted: true } : m),
      }));
    },
    answerQuiz(id: string, option: number) {
      setS((p) => {
        const me = p.me?.id, msg = p.messages.find((m) => m.id === id);
        if (!me || !msg || msg.answers?.[me] !== undefined) return p;
        if (IS_LIVE) void live().then((L) => L.answerQuiz(id, option)).catch(() => void reload());
        return { ...p, days: logDay(p, { quiz: 1 }), messages: p.messages.map((m) => (m.id === id ? { ...m, answers: { ...m.answers, [me]: option } } : m)) };
      });
    },
    markRead(chatId: string) {
      setS((p) => ({ ...p, lastRead: { ...p.lastRead, [chatId]: Date.now() } }));
    },
    toggleMute(chatId: string) {
      setS((p) => ({ ...p, muted: p.muted.includes(chatId) ? p.muted.filter((x) => x !== chatId) : [...p.muted, chatId] }));
    },
    /** Opens the private chat with someone at the same school, creating it if needed. */
    openDirect(userId: string): string | Promise<string | undefined> | undefined {
      if (IS_LIVE) return live().then((L) => L.openDirect(userId)).then(async (id) => { await reload(); return id; }, () => undefined);
      const other = sample.users.find((u) => u.id === userId);
      if (!s.me?.schoolId || !other || other.schoolId !== s.me.schoolId) return;
      const have = s.chats.find((c) => c.kind === "direct" && c.memberIds.includes(userId));
      if (have) return have.id;
      const c: Chat = { id: uid(), name: other.name, kind: "direct", memberIds: [userId], schoolId: s.me.schoolId };
      setS((p) => ({ ...p, chats: [...p.chats, c] }));
      return c.id;
    },
    /** Add people to a group I made. */
    addMembers(chatId: string, userIds: string[]) {
      if (IS_LIVE) { void live().then((L) => L.addMembers(chatId, userIds)).then(() => reload(), () => {}); return; }
      setS((p) => ({ ...p, chats: p.chats.map((c) => (c.id === chatId ? { ...c, memberIds: [...new Set([...c.memberIds, ...userIds])] } : c)) }));
    },
    addContact(userId: string) {
      setS((p) => (p.contacts.includes(userId) ? p : { ...p, contacts: [...p.contacts, userId] }));
      if (IS_LIVE) void live().then((L) => L.addContact(userId)).catch(() => {});
    },
    removeContact(userId: string) {
      setS((p) => ({ ...p, contacts: p.contacts.filter((x) => x !== userId) }));
      if (IS_LIVE) void live().then((L) => L.removeContact(userId)).catch(() => {});
    },
    /** Teachers: write or change a note, and choose which parts students see. */
    saveTeacherNote(n: Omit<TeacherNote, "authorId" | "at" | "id"> & { id?: string }) {
      if (s.me?.role !== "teacher") return;
      const me = s.me;
      const note: TeacherNote = { ...n, id: n.id ?? uid(), authorId: me.id, at: Date.now() };
      setS((p) => ({ ...p, teacherNotes: [note, ...p.teacherNotes.filter((x) => x.id !== note.id)] }));
      if (IS_LIVE) void live().then((L) => L.saveTeacherNote(note, !n.id)).then(() => reload(), () => {});
      return note.id;
    },
    deleteTeacherNote(id: string) {
      setS((p) => ({ ...p, teacherNotes: p.teacherNotes.filter((x) => x.id !== id) }));
      if (IS_LIVE) void live().then((L) => L.deleteTeacherNote(id)).catch(() => {});
    },
    // ---------- teacher tools ----------
    /** Create or change an exam (title, date, parts). Returns its id. */
    saveExam(x: Pick<ClassExam, "chatId" | "title" | "date" | "parts"> & { id?: string }): string | undefined {
      if (s.me?.role !== "teacher") return;
      const old = x.id ? s.classExams.find((e) => e.id === x.id) : undefined;
      const exam: ClassExam = { marks: {}, ...old, ...x, id: x.id ?? (IS_LIVE ? crypto.randomUUID() : uid()), teacherId: old?.teacherId ?? s.me.id };
      setS((p) => ({ ...p, classExams: [exam, ...p.classExams.filter((e) => e.id !== exam.id)] }));
      liveOp("saveExam", [exam, !old]);
      return exam.id;
    },
    deleteExam(id: string) {
      setS((p) => ({ ...p, classExams: p.classExams.filter((e) => e.id !== id) }));
      liveOp("deleteExam", [id]);
    },
    /** One student's mark for one part; null clears it. */
    setMark(examId: string, studentId: string, part: number, value: number | null) {
      const fill = (e: ClassExam) => {
        const row = [...(e.marks[studentId] ?? [])];
        while (row.length < e.parts.length) row.push(null);
        row[part] = value;
        return row;
      };
      const cur = s.classExams.find((e) => e.id === examId);
      setS((p) => ({ ...p, classExams: p.classExams.map((e) => (e.id === examId ? { ...e, marks: { ...e.marks, [studentId]: fill(e) } } : e)) }));
      if (cur) liveOp("saveMarks", [examId, studentId, fill(cur)]);
    },
    /** Each student can now see their own result (and only theirs). */
    sendResults(examId: string) {
      const at = Date.now();
      setS((p) => ({ ...p, classExams: p.classExams.map((e) => (e.id === examId ? { ...e, sentAt: at } : e)) }));
      liveOp("sendResults", [examId]);
    },
    setFeePlan(chatId: string, amount: number) {
      if (s.me?.role !== "teacher") return;
      const plan: FeePlan = { chatId, teacherId: s.me.id, amount };
      setS((p) => ({ ...p, feePlans: [plan, ...p.feePlans.filter((x) => x.chatId !== chatId)] }));
      liveOp("setFeePlan", [plan]);
    },
    /** Tick a month as paid (method), or untick it with method null. */
    setPaid(chatId: string, studentId: string, month: string, method: PayMethod | null, amount: number) {
      const pay: FeePayment = { chatId, studentId, month, amount, method: method ?? "cash", at: Date.now() };
      setS((p) => ({ ...p, feePayments: [...p.feePayments.filter((x) => !(x.chatId === chatId && x.studentId === studentId && x.month === month)), ...(method ? [pay] : [])] }));
      if (method) liveOp("savePayment", [pay]); else liveOp("deletePayment", [chatId, studentId, month]);
    },
    postNotice(chatId: string, text: string) {
      if (s.me?.role !== "teacher") return;
      const n: Notice = { id: uid(), chatId, teacherId: s.me.id, text, at: Date.now() };
      setS((p) => ({ ...p, notices: [n, ...p.notices] }));
      liveOp("postNotice", [n]);
    },
    deleteNotice(id: string) {
      setS((p) => ({ ...p, notices: p.notices.filter((n) => n.id !== id) }));
      liveOp("deleteNotice", [id]);
    },
    // ---------- teacher pack ----------
    /** A roll number in a batch; null removes it. */
    setRoll(chatId: string, studentId: string, roll: number | null) {
      setS((p) => ({ ...p, rolls: [...p.rolls.filter((r) => !(r.chatId === chatId && r.studentId === studentId)), ...(roll ? [{ chatId, studentId, roll }] : [])] }));
      liveOp("setRoll", [chatId, studentId, roll]);
    },
    /** One day's attendance: the list of absent students. */
    saveAttendance(chatId: string, day: string, absent: string[]) {
      if (s.me?.role !== "teacher") return;
      setS((p) => ({ ...p, attendance: [...p.attendance.filter((a) => !(a.chatId === chatId && a.day === day)), { chatId, day, absent }] }));
      liveOp("saveAttendance", [chatId, day, absent]);
    },
    addHomework(h: Pick<Homework, "chatId" | "title" | "details" | "due">) {
      if (s.me?.role !== "teacher") return;
      const hw: Homework = { ...h, id: IS_LIVE ? crypto.randomUUID() : uid(), teacherId: s.me.id, at: Date.now() };
      setS((p) => ({ ...p, homework: [hw, ...p.homework] }));
      liveOp("addHomework", [hw]);
      return hw.id;
    },
    deleteHomework(id: string) {
      setS((p) => ({ ...p, homework: p.homework.filter((h) => h.id !== id), submissions: p.submissions.filter((x) => x.homeworkId !== id) }));
      liveOp("deleteHomework", [id]);
    },
    /** A student hands in homework: a note and/or a photo (kept on the phone, uploaded live). */
    submitHomework(homeworkId: string, note: string, photo?: Media) {
      if (!s.me) return;
      const me = s.me.id;
      const sub: Submission = { homeworkId, studentId: me, note, ...(photo ? { photo } : {}), at: Date.now() };
      setS((p) => ({ ...p, submissions: [...p.submissions.filter((x) => !(x.homeworkId === homeworkId && x.studentId === me)), sub] }));
      liveOp("submitHomework", [homeworkId, me, note, photo]);
    },
    /** Tick or untick a chapter as finished with a batch. */
    toggleProgress(chatId: string, chapterId: string) {
      const done = s.progress.some((x) => x.chatId === chatId && x.chapterId === chapterId);
      setS((p) => ({ ...p, progress: done ? p.progress.filter((x) => !(x.chatId === chatId && x.chapterId === chapterId)) : [...p.progress, { chatId, chapterId, at: Date.now() }] }));
      liveOp("markProgress", [chatId, chapterId, !done]);
    },
    saveRoutine(chatId: string, slots: RoutineSlot[]) {
      if (s.me?.role !== "teacher") return;
      const r: Routine = { chatId, teacherId: s.me.id, slots: [...slots].sort((a, b) => a.day - b.day || a.time.localeCompare(b.time)) };
      setS((p) => ({ ...p, routines: [r, ...p.routines.filter((x) => x.chatId !== chatId)] }));
      liveOp("saveRoutine", [r]);
    },
    setSound(patch: Partial<SoundPrefs>) {
      setS((p) => ({ ...p, sound: { ...(p.sound ?? DEFAULT_SOUND), ...patch } }));
    },
    seeChaIntro() {
      setS((p) => ({ ...p, chaIntroSeen: true }));
    },
    /** Change Mama's memory. */
    setMama(change: (m: MamaMemory) => MamaMemory) {
      setS((p) => ({ ...p, mama: change(p.mama ?? { seen: [], asked: [], follow: [] }) }));
    },
    /** Move a file into another box (only for me). */
    setFileBox(mediaId: string, box: Box) {
      setS((p) => ({ ...p, fileBoxes: { ...p.fileBoxes, [mediaId]: box } }));
    },
    /** A new room in the Anonymous tab, open to everyone. */
    createAnonRoom(name: string): string | Promise<string | undefined> | undefined {
      if (IS_LIVE) return live().then((L) => L.createAnonRoom(name)).then(async (id) => { await reload(); return id; }, () => undefined);
      const me = s.me;
      if (!me?.schoolId) return;
      const c: Chat = { id: uid(), name, kind: "group", memberIds: [me.id], schoolId: me.schoolId, anonOnly: true };
      setS((p) => ({ ...p, chats: [...p.chats, c] }));
      return c.id;
    },
    createGroup(name: string, userIds: string[], groupType: GroupType = "friends"): string | Promise<string | undefined> | undefined {
      if (IS_LIVE) return live().then((L) => L.createGroup(name, userIds, groupType)).then(async (id) => { await reload(); return id; }, () => undefined);
      const me = s.me;
      if (!me?.schoolId) return;
      const ok = userIds.filter((id) => sample.users.find((u) => u.id === id)?.schoolId === me.schoolId);
      const c: Chat = { id: uid(), name, kind: "group", memberIds: [...ok, me.id], schoolId: me.schoolId, groupType, createdBy: me.id };
      setS((p) => ({ ...p, chats: [...p.chats, c] }));
      return c.id;
    },
    startStudy(chatId: string, topic: string, minutes: number) {
      if (!s.me) return;
      const me = s.me;
      setS((p) => ({
        ...p,
        chats: p.chats.map((c) => (c.id === chatId ? { ...c, study: { topic, endsAt: Date.now() + minutes * 60_000, startedBy: me.id } } : c)),
      }));
    },
    endStudy(chatId: string) {
      setS((p) => ({ ...p, chats: p.chats.map((c) => (c.id === chatId ? { ...c, study: undefined } : c)) }));
    },
    addNote(n: Omit<Note, "id" | "authorId" | "schoolId" | "helpful" | "className">) {
      if (!s.me?.schoolId) return;
      const me = s.me;
      const note: Note = {
        ...n,
        id: uid(),
        authorId: me.id,
        schoolId: me.schoolId!,
        className: me.className ?? "",
        helpful: 0,
        pending: n.visibility === "cross" && me.role === "student",
      };
      setS((p) => ({ ...p, notes: [note, ...p.notes] }));
    },
    postHelp(h: Pick<HelpRequest, "subject" | "chapter" | "question" | "urgency">) {
      if (!s.me) return;
      const me = s.me;
      setS((p) => ({ ...p, help: [{ ...h, id: uid(), authorId: me.id, at: Date.now(), status: "open", level: me.classLevel }, ...p.help] }));
    },
    takeHelp(id: string) {
      if (!s.me) return;
      const me = s.me;
      setS((p) => ({ ...p, help: p.help.map((h) => (h.id === id ? { ...h, status: "helping", helperId: me.id } : h)) }));
    },
    answerHelp(id: string, text: string) {
      if (!s.me) return;
      const a = { authorId: s.me.id, text, at: Date.now() };
      setS((p) => ({ ...p, help: p.help.map((h) => (h.id === id ? { ...h, answers: [...(h.answers ?? []), a] } : h)) }));
    },
    solveHelp(id: string) {
      setS((p) => ({ ...p, help: p.help.map((h) => (h.id === id ? { ...h, status: "solved" } : h)) }));
    },
    reportMessage(id: string) {
      if (IS_LIVE) void live().then((L) => L.report(id)).catch(() => {});
      setS((p) => ({ ...p, hiddenIds: [...p.hiddenIds, id] }));
    },
    /** Hide everything this sender writes from now on. Blocking an anonymous sender
     *  hides only their anonymous messages, so it never shows which named person it was. */
    block(m: Message) {
      setS((p) => {
        const b = p.blocked ?? { named: [], anon: [] }, k = m.anon ? "anon" : "named";
        return { ...p, blocked: { ...b, [k]: [...b[k], m.authorId] } };
      });
    },
    startFocus(minutes: number, subject: SubjectId) {
      const startedAt = Date.now();
      setS((p) => ({ ...p, focusDone: 0, focus: { startedAt, endsAt: startedAt + minutes * 60_000, subject } }));
    },
    /** Stopping early still counts the full minutes already done. */
    stopFocus() {
      setS((p) => {
        if (!p.focus) return p;
        const min = Math.floor((Date.now() - p.focus.startedAt) / 60_000);
        return { ...p, focus: null, days: min > 0 ? logDay(p, { min }) : p.days };
      });
    },
    clearFocusDone() {
      setS((p) => ({ ...p, focusDone: 0 }));
    },
    setGoal(goalMin: number) {
      setS((p) => ({ ...p, goalMin }));
    },
    addCards(list: Pick<Card, "subject" | "front" | "back" | "level">[]) {
      const made = list.map((c) => ({ level: s.me?.classLevel, ...c, id: uid(), box: 0, due: dayKey() }));
      setS((p) => ({ ...p, cards: [...p.cards, ...made] }));
    },
    removeCard(id: string) {
      setS((p) => ({ ...p, cards: p.cards.filter((c) => c.id !== id) }));
    },
    /** Again sends a card back to the start; Good and Easy move it to a longer gap. */
    gradeCard(id: string, grade: "again" | "good" | "easy") {
      setS((p) => ({
        ...p,
        days: logDay(p, { cards: 1 }),
        cards: p.cards.map((c) => {
          if (c.id !== id) return c;
          const box = grade === "again" ? 0 : Math.min(GAPS.length - 1, c.box + (grade === "easy" ? 2 : 1));
          return { ...c, box, due: addDays(dayKey(), GAPS[box]) };
        }),
      }));
    },
    logQuiz(answered: number) {
      setS((p) => ({ ...p, days: logDay(p, { quiz: answered }) }));
    },
    addTask(t: Omit<Task, "id" | "done">) {
      const task = { ...t, id: uid(), done: false };
      setS((p) => ({ ...p, tasks: [...p.tasks, task] }));
    },
    toggleTask(id: string) {
      setS((p) => ({ ...p, tasks: p.tasks.map((t) => (t.id === id ? { ...t, done: !t.done } : t)) }));
    },
    removeTask(id: string) {
      setS((p) => ({ ...p, tasks: p.tasks.filter((t) => t.id !== id) }));
    },
    addExam(e: Omit<Exam, "id">) {
      const exam = { ...e, id: uid() };
      setS((p) => ({ ...p, exams: [...p.exams, exam] }));
    },
    removeExam(id: string) {
      setS((p) => ({ ...p, exams: p.exams.filter((e) => e.id !== id) }));
    },
    toggleHelpful(id: string) {
      setS((p) => {
        const on = p.helpfulIds.includes(id);
        return {
          ...p,
          helpfulIds: on ? p.helpfulIds.filter((x) => x !== id) : [...p.helpfulIds, id],
          notes: p.notes.map((n) => (n.id === id ? { ...n, helpful: n.helpful + (on ? -1 : 1) } : n)),
        };
      });
    },
    toggleSaved(id: string) {
      setS((p) => ({ ...p, savedIds: p.savedIds.includes(id) ? p.savedIds.filter((x) => x !== id) : [...p.savedIds, id] }));
    },
    /** Teacher: approve a student note for the cross-school shelf. */
    approveNote(id: string) {
      setS((p) => ({ ...p, notes: p.notes.map((n) => (n.id === id ? { ...n, pending: false } : n)) }));
    },
    /** Teacher: mark a note as checked and correct. */
    verifyNote(id: string) {
      if (s.me?.role !== "teacher") return;
      const me = s.me;
      setS((p) => ({ ...p, notes: p.notes.map((n) => (n.id === id ? { ...n, verifiedBy: n.verifiedBy ? undefined : me.id } : n)) }));
    },
    /** Change my name, status, bio and the rest of my profile. */
    updateProfile(patch: Partial<Pick<User, "name" | "avatar" | "status" | "bio" | "interests" | "city" | "batch" | "classLevel" | "group" | "showLevel" | "frame" | "nameColor" | "quietHours">>) {
      if (!s.me) return;
      setS((p) => (p.me ? { ...p, me: { ...p.me, ...patch } } : p));
      if (IS_LIVE) void live().then((L) => L.updateProfile(patch)).catch(() => {});
    },
    /** My birthday (day and month) and whether friends may see it; null removes it. */
    setBirthday(birthday: { day: number; month: number } | null, share: boolean) {
      if (!s.me) return;
      setS((p) => (p.me ? { ...p, me: { ...p.me, birthday: birthday ?? undefined, birthdayShared: birthday ? share : undefined } } : p));
      if (IS_LIVE) void live().then((L) => L.setBirthday(birthday, share)).catch(() => {});
    },
    /** Pick a profile theme: re-skins the app here and shows on my profile card. */
    setTheme(theme: string) {
      if (!s.me) return;
      setS((p) => (p.me ? { ...p, me: { ...p.me, theme } } : p));
      if (IS_LIVE) void live().then((L) => L.setTheme(theme)).catch(() => {});
    },
    finishWelcome() {
      setS((p) => ({ ...p, welcomed: true }));
    },
    tutorClear() {
      setS((p) => ({ ...p, tutor: [] }));
    },
    tutorSay(text: string, reply: string) {
      setS((p) => ({ ...p, tutor: [...p.tutor, { role: "student", text }, { role: "tutor", text: reply }] }));
    },
  };
}

type Store = ReturnType<typeof useStoreState>;
const Ctx = createContext<Store>(null!);

export function StoreProvider({ children }: { children: ReactNode }) {
  return <Ctx.Provider value={useStoreState()}>{children}</Ctx.Provider>;
}

export const useStore = () => useContext(Ctx);
export { sample };
