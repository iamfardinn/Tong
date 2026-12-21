// App state backed by sample data and saved in the browser (localStorage).
// This stands in for the Supabase backend in the first milestone; screens only
// use the actions exposed here, so swapping the backend won't change them.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Chat, HelpRequest, Message, Note, SubjectId, TutorTurn, User } from "./types";
import * as sample from "./sample";
import { GAPS, addDays, dayKey, starterCards, type Card } from "./practice";

interface State {
  me: User | null;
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
}

export interface Day { min: number; cards: number; quiz: number }
export interface Task { id: string; text: string; subject: SubjectId; due: string; done: boolean }
export interface Exam { id: string; name: string; date: string }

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
    chats: sample.chats,
    messages: sample.messages,
    notes: sample.notes,
    help: sample.helpRequests,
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
  };
}

function initial(): State {
  try {
    const saved = localStorage.getItem(KEY);
    // spread over the defaults, so data saved by an older version still loads
    if (saved) return { ...fresh(), ...(JSON.parse(saved) as State) };
  } catch {
    /* corrupt or blocked storage: start fresh */
  }
  return fresh();
}

const uid = () => Math.random().toString(36).slice(2, 10);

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

  useEffect(() => {
    localStorage.setItem(KEY, JSON.stringify(s));
  }, [s]);

  // When the connection returns, send everything that was queued.
  useEffect(() => {
    if (!online) return;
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
        return { ...p, focus: null, focusDone: min, days: logDay(p, { min }) };
      });
    const id = setTimeout(finish, Math.max(0, s.focus.endsAt - Date.now()) + 50);
    // phones pause timers in the background, so check again on return
    document.addEventListener("visibilitychange", finish);
    return () => { clearTimeout(id); document.removeEventListener("visibilitychange", finish); };
  }, [s.focus]);

  const userById = useCallback(
    (id: string): User | undefined => (s.me?.id === id ? s.me : sample.users.find((u) => u.id === id)),
    [s.me],
  );

  return {
    ...s,
    online,
    userById,
    signIn(me: User) {
      setS((p) => ({
        ...p,
        me,
        // a school-linked student joins their class chats in the demo
        chats: me.schoolId ? p.chats.map((c) => (c.kind === "group" ? { ...c, memberIds: [...new Set([...c.memberIds, me.id])] } : c)) : [],
      }));
    },
    signOut() {
      localStorage.removeItem(KEY);
      setS({ ...initial(), me: null });
    },
    send(chatId: string, text: string) {
      if (!s.me) return;
      const m: Message = { id: uid(), chatId, authorId: s.me.id, text, at: Date.now(), status: navigator.onLine ? "sent" : "queued" };
      setS((p) => ({ ...p, messages: [...p.messages, m] }));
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
      setS((p) => ({ ...p, help: [{ ...h, id: uid(), authorId: me.id, at: Date.now(), status: "open" }, ...p.help] }));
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
      setS((p) => ({ ...p, hiddenIds: [...p.hiddenIds, id] }));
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
    addCards(list: Pick<Card, "subject" | "front" | "back">[]) {
      const made = list.map((c) => ({ ...c, id: uid(), box: 0, due: dayKey() }));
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
    finishWelcome() {
      setS((p) => ({ ...p, welcomed: true }));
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
