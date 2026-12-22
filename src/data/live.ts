// The real backend: Supabase. Loaded only when VITE_SUPABASE_URL is set, so the
// sample-data demo (and its tests) never touch the network.
//
// Accounts are email + password (auth.ts). Students sign up themselves; teacher
// accounts are made by the owner (supabase/006). Phone codes need a paid SMS provider.
import { createClient, type RealtimeChannel } from "@supabase/supabase-js";
import type { Chat, Message, Role, User } from "./types";

const url = import.meta.env.VITE_SUPABASE_URL as string;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
export const db = createClient(url, key);

/** Every live chat and user belongs to this one "school" so the app's school checks pass. */
export const LIVE = "live";

type Row = {
  id: string; chat_id: string; author_id: string | null; anon: boolean; anon_tag: string | null; text: string;
  reply_to: string | null; sticker: string | null; note_id: string | null; quiz_id: string | null;
  answers: Record<string, number>; deleted: boolean; created_at: string;
};
type Reaction = { message_id: string; user_id: string; emoji: string };
type Profile = { id: string; name: string; role: Role; birth_year: number; theme?: string | null; avatar?: string; status?: string; bio?: string; interests?: string[]; city?: string; batch?: string; class_level?: string | null; study_group?: string | null };

const toUser = (p: Profile): User => {
  const u: User = { id: p.id, name: p.name, role: p.role, schoolId: LIVE, birthYear: p.birth_year };
  // only what's filled in, so a profile without update 5 still loads
  for (const k of ["theme", "avatar", "status", "bio", "city", "batch"] as const) if (p[k]) u[k] = p[k]!;
  if (p.interests?.length) u.interests = p.interests;
  if (p.class_level) u.classLevel = p.class_level;
  if (p.study_group) u.group = p.study_group;
  return u;
};

/** One message as the app shows it. Someone else's anonymous message gets a
 *  stand-in sender ("anon:" + tag) that can be blocked but names nobody. */
export function toMessage(r: Row, me: string, mine: Set<string>, reactions: Reaction[]): Message {
  const by: Record<string, string[]> = {};
  for (const x of reactions) if (x.message_id === r.id) (by[x.emoji] ??= []).push(x.user_id);
  const m: Message = {
    id: r.id, chatId: r.chat_id, text: r.text, at: Date.parse(r.created_at), status: "sent",
    authorId: r.anon ? (mine.has(r.id) ? me : `anon:${r.anon_tag}`) : (r.author_id ?? "gone"),
  };
  if (r.anon) m.anon = true;
  if (r.reply_to) m.replyTo = r.reply_to;
  if (r.sticker) m.sticker = r.sticker;
  if (r.note_id) m.noteId = r.note_id;
  if (r.quiz_id) { m.quizId = r.quiz_id; m.answers = r.answers; }
  if (r.deleted) m.deleted = true;
  if (Object.keys(by).length) m.reactions = by;
  return m;
}

/** A new student account. Throws "confirm-email" when Supabase wants the address confirmed first. */
export async function signUpWithEmail(name: string, birthYear: number, email: string, password: string, cls?: { classLevel?: string; group?: string }): Promise<User> {
  const { data, error } = await db.auth.signUp({ email, password, options: { data: { name, birth_year: birthYear } } });
  if (error) throw /already|registered/i.test(error.message) ? "email-taken" : /password/i.test(error.message) ? "weak-password" : "network";
  // an existing email comes back with no identities (Supabase hides that it exists)
  if (data.user && !data.user.identities?.length) throw "email-taken";
  if (!data.session || !data.user) throw "confirm-email";
  const me = await ensureProfile(data.user.id, name, birthYear);
  if (cls?.classLevel) { await updateProfile(cls).catch(() => {}); return { ...me, ...cls }; }
  return me;
}

/** Log in; the teacher portal only lets teacher accounts in. */
export async function logInWithEmail(email: string, password: string, portal: "student" | "teacher"): Promise<User> {
  const { data, error } = await db.auth.signInWithPassword({ email, password });
  if (error) throw /confirm/i.test(error.message) ? "confirm-email" : /invalid|credentials/i.test(error.message) ? "bad-login" : "network";
  const meta = data.user.user_metadata as { name?: string; birth_year?: number };
  const me = await ensureProfile(data.user.id, meta.name ?? email.split("@")[0], meta.birth_year ?? 0);
  if (portal === "teacher" && me.role !== "teacher") { await db.auth.signOut(); throw "not-teacher"; }
  return me;
}

/** The profile row, made on first log-in (always as a student; only the owner makes teachers). */
async function ensureProfile(id: string, name: string, birthYear: number): Promise<User> {
  const got = await db.from("profiles").select("*").eq("id", id).maybeSingle();
  if (got.data) return toUser(got.data as Profile);
  const p = { id, name, birth_year: birthYear };
  const { data, error } = await db.from("profiles").insert(p).select("*").single();
  if (error) throw "network";
  return toUser(data as Profile);
}

/** Still signed in on this device? */
export async function session(): Promise<string | null> {
  const { data } = await db.auth.getSession();
  return data.session?.user.id ?? null;
}

export async function signOut() {
  await db.auth.signOut();
}

export interface Snapshot { people: User[]; chats: Chat[]; messages: Message[] }

/** Everything this person can see, shaped like the sample data. */
export async function load(me: string): Promise<Snapshot> {
  await db.rpc("join_open_chats");
  const [people, chats, members, rows, reacts, mine] = await Promise.all([
    db.from("profiles").select("*"), // "*": works before update 3 adds theme
    db.from("chats").select("*"), // "*": still works before update 2 adds anon_only
    db.from("chat_members").select("chat_id,user_id"),
    db.from("messages").select("*").order("created_at").limit(2000),
    db.from("reactions").select("message_id,user_id,emoji"),
    db.rpc("my_anonymous_messages"),
  ]);
  const err = people.error ?? chats.error ?? members.error ?? rows.error ?? reacts.error ?? mine.error;
  if (err) throw err;
  const users = (people.data as Profile[]).map(toUser);
  const name = (id: string) => users.find((u) => u.id === id)?.name ?? "?";
  const mineSet = new Set((mine.data as string[] | null) ?? []);
  const list: Chat[] = (chats.data as { id: string; name: string; kind: Chat["kind"]; anon_only: boolean }[])
    .map((c) => {
      const ids = (members.data as { chat_id: string; user_id: string }[]).filter((x) => x.chat_id === c.id).map((x) => x.user_id);
      if (!ids.includes(me)) return null;
      // the app keeps a private chat's members as "the other person" only
      if (c.kind === "direct") { const other = ids.find((x) => x !== me) ?? me; return { id: c.id, name: name(other), kind: c.kind, memberIds: [other], schoolId: LIVE }; }
      return { id: c.id, name: c.name, kind: c.kind, memberIds: ids, schoolId: LIVE, ...(c.anon_only ? { anonOnly: true } : {}) };
    })
    .filter((c): c is Chat => !!c);
  const messages = (rows.data as Row[]).map((r) => toMessage(r, me, mineSet, reacts.data as Reaction[]));
  return { people: users, chats: list, messages };
}

/** Calls back on anything new in my chats; the caller reloads.
 *  New rooms have their own channel: if the database lacks update 2, that one
 *  fails alone instead of taking messages down with it. */
export function watch(onChange: () => void): RealtimeChannel[] {
  let t = 0;
  const soon = () => { clearTimeout(t); t = window.setTimeout(onChange, 150); };
  return [
    db.channel("porashona")
      .on("postgres_changes", { event: "*", schema: "public", table: "messages" }, soon)
      .on("postgres_changes", { event: "*", schema: "public", table: "reactions" }, soon)
      .on("postgres_changes", { event: "*", schema: "public", table: "chat_members" }, soon)
      .subscribe(),
    db.channel("porashona-rooms")
      .on("postgres_changes", { event: "INSERT", schema: "public", table: "chats" }, soon)
      .subscribe(),
  ];
}
export const unwatch = (cs: RealtimeChannel[]) => cs.forEach((c) => void db.removeChannel(c));

export async function send(chatId: string, text: string, x: Pick<Message, "replyTo" | "sticker" | "noteId" | "quizId" | "anon">) {
  const { error } = await db.from("messages").insert({
    chat_id: chatId, text, anon: !!x.anon, reply_to: x.replyTo ?? null, sticker: x.sticker ?? null, note_id: x.noteId ?? null, quiz_id: x.quizId ?? null,
  });
  if (error) throw error;
}

export async function react(messageId: string, me: string, emoji: string | null) {
  const q = emoji
    ? db.from("reactions").upsert({ message_id: messageId, user_id: me, emoji })
    : db.from("reactions").delete().match({ message_id: messageId, user_id: me });
  const { error } = await q;
  if (error) throw error;
}

const call = async (fn: string, args?: Record<string, unknown>) => {
  const { data, error } = await db.rpc(fn, args);
  if (error) throw error;
  return data as unknown;
};
export const removeMessage = (id: string) => call("delete_message", { mid: id });
export const answerQuiz = (id: string, choice: number) => call("answer_quiz", { mid: id, choice });
export const openDirect = async (other: string) => (await call("open_direct", { other })) as string;
export const createAnonRoom = async (name: string) => (await call("create_anon_room", { room_name: name })) as string;
export const createGroup = async (name: string, people: string[]) => (await call("create_group", { group_name: name, people })) as string;
/** Save my theme (needs database update 3; ignored before it). */
export async function setTheme(theme: string) {
  const { data } = await db.auth.getSession();
  const me = data.session?.user.id;
  if (me) await db.from("profiles").update({ theme }).eq("id", me);
}
/** Save my profile details (needs database update 5). */
export async function updateProfile(patch: Partial<Pick<User, "name" | "avatar" | "status" | "bio" | "interests" | "city" | "batch" | "classLevel" | "group">>) {
  const { data } = await db.auth.getSession();
  const me = data.session?.user.id;
  if (!me) return;
  // class and group live in columns named for the database (update 7)
  const { classLevel, group, ...rest } = patch;
  const row: Record<string, unknown> = { ...rest };
  if (classLevel !== undefined) row.class_level = classLevel || null;
  if (group !== undefined) row.study_group = group || null;
  await db.from("profiles").update(row).eq("id", me);
}
export async function report(messageId: string) {
  // a second report of the same message is fine to ignore
  await db.from("reports").insert({ message_id: messageId });
}
