// App state backed by sample data and saved in the browser (localStorage).
// This stands in for the Supabase backend in the first milestone; screens only
// use the actions exposed here, so swapping the backend won't change them.
import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from "react";
import type { Chat, HelpRequest, Message, Note, TutorTurn, User } from "./types";
import * as sample from "./sample";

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
}

const KEY = "porashona-demo-v2";

function initial(): State {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved) return JSON.parse(saved) as State;
  } catch {
    /* corrupt or blocked storage: start fresh */
  }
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
  };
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
