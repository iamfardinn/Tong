// The real backend: Supabase. Loaded only when VITE_SUPABASE_URL is set, so the
// sample-data demo (and its tests) never touch the network.
//
// Accounts are email + password (auth.ts). Students sign up themselves; teacher
// accounts are made by the owner (supabase/006). Phone codes need a paid SMS provider.
import { createClient, type RealtimeChannel } from "@supabase/supabase-js";
import type { AttendanceDay, BatchRoll, Chat, ClassExam, FeePayment, FeePlan, GroupType, Homework, Media, Message, MyAttendance, Notice, Progress, Role, Routine, Submission, TeacherNote, User } from "./types";
import { loadBlob } from "./media";
import type { KhataEntry } from "./khata";

const url = import.meta.env.VITE_SUPABASE_URL as string;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string;
export const db = createClient(url, key);

/** Every live chat and user belongs to this one "school" so the app's school checks pass. */
export const LIVE = "live";

type Row = {
  id: string; chat_id: string; author_id: string | null; anon: boolean; anon_tag: string | null; text: string;
  reply_to: string | null; sticker: string | null; note_id: string | null; quiz_id: string | null;
  answers: Record<string, number>; deleted: boolean; created_at: string; media?: Media | null;
  by_mama?: boolean; mama?: Message["mama"] | null; // update 15
};
type Reaction = { message_id: string; user_id: string; emoji: string };
type Profile = { id: string; name: string; role: Role; birth_year: number; theme?: string | null; avatar?: string; status?: string; bio?: string; interests?: string[]; city?: string; batch?: string; class_level?: string | null; study_group?: string | null; quiet_hours?: boolean; cha_points?: number; show_level?: boolean; frame?: User["frame"]; name_color?: User["nameColor"] };

const toUser = (p: Profile): User => {
  const u: User = { id: p.id, name: p.name, role: p.role, schoolId: LIVE, birthYear: p.birth_year };
  // only what's filled in, so a profile without update 5 still loads
  for (const k of ["theme", "avatar", "status", "bio", "city", "batch"] as const) if (p[k]) u[k] = p[k]!;
  if (p.interests?.length) u.interests = p.interests;
  if (p.class_level) u.classLevel = p.class_level;
  if (p.study_group) u.group = p.study_group;
  if (typeof p.cha_points === "number") u.chaPoints = p.cha_points;
  if (p.quiet_hours) u.quietHours = true;
  if (p.show_level === false) u.showLevel = false;
  if (p.frame && p.frame !== "none") u.frame = p.frame;
  if (p.name_color && p.name_color !== "auto") u.nameColor = p.name_color;
  return u;
};

/** One message as the app shows it. Someone else's anonymous message gets a
 *  stand-in sender ("anon:" + tag) that can be blocked but names nobody. */
export function toMessage(r: Row, me: string, mine: Set<string>, reactions: Reaction[]): Message {
  const by: Record<string, string[]> = {};
  for (const x of reactions) if (x.message_id === r.id) (by[x.emoji] ??= []).push(x.user_id);
  const m: Message = {
    id: r.id, chatId: r.chat_id, text: r.text, at: Date.parse(r.created_at), status: "sent",
    authorId: r.by_mama ? "mama" : r.anon ? (mine.has(r.id) ? me : `anon:${r.anon_tag}`) : (r.author_id ?? "gone"),
  };
  if (r.by_mama && r.mama) m.mama = r.mama;
  if (r.anon) m.anon = true;
  if (r.reply_to) m.replyTo = r.reply_to;
  if (r.sticker) m.sticker = r.sticker;
  if (r.note_id) m.noteId = r.note_id;
  if (r.quiz_id) { m.quizId = r.quiz_id; m.answers = r.answers; }
  if (r.deleted) m.deleted = true;
  if (r.media && !r.deleted) m.media = r.media;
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

/** Email a link to choose a new password. Supabase sends nothing (and says nothing) for an unknown email. */
export async function sendResetLink(email: string, back: string) {
  const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: back });
  if (error) throw /rate|security purposes/i.test(error.message) ? "too-many" : "network";
}

/** Opened from the reset email: sign in with the tokens from the link, set the new password, return the user. */
export async function setPasswordFromLink(tokens: { access_token: string; refresh_token: string }, password: string): Promise<User> {
  const got = await db.auth.setSession(tokens);
  if (got.error || !got.data.user) throw "link-expired";
  await setPassword(password);
  const meta = got.data.user.user_metadata as { name?: string; birth_year?: number };
  return ensureProfile(got.data.user.id, meta.name ?? (got.data.user.email ?? "").split("@")[0], meta.birth_year ?? 0);
}

/** Signed in already: check the old password, then save the new one. */
export async function changePassword(current: string, next: string) {
  const { data } = await db.auth.getUser();
  const email = data.user?.email;
  if (!email) throw "network";
  const check = await db.auth.signInWithPassword({ email, password: current });
  if (check.error) throw /invalid|credentials/i.test(check.error.message) ? "wrong-password" : "network";
  await setPassword(next);
}

async function setPassword(password: string) {
  const { error } = await db.auth.updateUser({ password });
  if (error) throw /different|same/i.test(error.message) ? "same-password" : /weak|password/i.test(error.message) ? "weak-password" : "network";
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

export interface Snapshot { khata?: KhataEntry[]; people: User[]; chats: Chat[]; messages: Message[]; contacts?: string[]; teacherNotes?: TeacherNote[]; classExams?: ClassExam[]; feePlans?: FeePlan[]; feePayments?: FeePayment[]; notices?: Notice[]; routines?: Routine[]; rolls?: BatchRoll[]; attendance?: AttendanceDay[]; myAttendance?: MyAttendance[]; homework?: Homework[]; submissions?: Submission[]; progress?: Progress[] }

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
  const list: Chat[] = (chats.data as { id: string; name: string; kind: Chat["kind"]; anon_only: boolean; open?: boolean; group_type?: GroupType | null; created_by?: string | null }[])
    .map((c) => {
      const ids = (members.data as { chat_id: string; user_id: string }[]).filter((x) => x.chat_id === c.id).map((x) => x.user_id);
      if (!ids.includes(me)) return null;
      // the app keeps a private chat's members as "the other person" only
      if (c.kind === "direct") { const other = ids.find((x) => x !== me) ?? me; return { id: c.id, name: name(other), kind: c.kind, memberIds: [other], schoolId: LIVE }; }
      return { id: c.id, name: c.name, kind: c.kind, memberIds: ids, schoolId: LIVE, ...(c.anon_only ? { anonOnly: true } : {}), ...(c.group_type ? { groupType: c.group_type } : {}), ...(c.created_by ? { createdBy: c.created_by } : {}), ...(c.open ? { open: true } : {}) };
    })
    .filter((c): c is Chat => !!c);
  const messages = (rows.data as Row[]).map((r) => toMessage(r, me, mineSet, reacts.data as Reaction[]));
  // contacts and teachers' notes need update 8; before it, leave them out rather than fail
  const teacher = users.find((u) => u.id === me)?.role === "teacher";
  const [cons, notes, bdays, book] = await Promise.all([
    db.from("contacts").select("contact_id"),
    teacher ? db.from("teacher_notes").select("*").order("updated_at", { ascending: false }) : db.rpc("public_teacher_notes"),
    // update 14; the database returns only my own and friends' shared birthdays. Before it, none.
    db.from("birthdays").select("user_id,day,month,share"),
    db.from("khata").select("*").order("created_at"), // update 16
  ]);
  if (!bdays.error) for (const b of bdays.data as { user_id: string; day: number; month: number; share: boolean }[]) {
    const u = users.find((x) => x.id === b.user_id);
    if (!u) continue;
    u.birthday = { day: b.day, month: b.month };
    if (u.id === me) u.birthdayShared = b.share;
  }
  return {
    people: users, chats: list, messages,
    contacts: cons.error ? undefined : (cons.data as { contact_id: string }[]).map((x) => x.contact_id),
    khata: book.error ? undefined : (book.data as { id: string; owed_to: string; owes: string; item: KhataEntry["item"]; qty: number; made_by: string; status: KhataEntry["status"]; created_at: string; settled_at: string | null }[])
      .map((k) => ({ id: k.id, owedTo: k.owed_to, owes: k.owes, item: k.item, qty: k.qty, madeBy: k.made_by, status: k.status, at: Date.parse(k.created_at), ...(k.settled_at ? { settledAt: Date.parse(k.settled_at) } : {}) })),
    teacherNotes: notes.error ? undefined : (notes.data as NoteRow[]).map(toNote),
    ...(await teacherTools()),
    ...(await teacherPack(teacher)),
  };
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

export async function send(chatId: string, text: string, x: Pick<Message, "replyTo" | "sticker" | "noteId" | "quizId" | "anon" | "media">) {
  const row: Record<string, unknown> = {
    chat_id: chatId, text, anon: !!x.anon, reply_to: x.replyTo ?? null, sticker: x.sticker ?? null, note_id: x.noteId ?? null, quiz_id: x.quizId ?? null,
  };
  if (x.media) row.media = await upload(chatId, x.media);
  const { error } = await db.from("messages").insert(row);
  if (error) throw error;
}

const BUCKET = "chat-files";
/** Puts a photo, voice message or file online (once), under the chat it was sent in. */
async function upload(chatId: string, m: Media): Promise<Media> {
  if (m.path) return m;
  const blob = await loadBlob(m.id);
  if (!blob) throw new Error("file gone");
  const safe = m.name.replace(/[^\w.\-]+/g, "_").slice(-80) || m.kind;
  const path = `${chatId}/${crypto.randomUUID()}-${safe}`;
  const { error } = await db.storage.from(BUCKET).upload(path, blob, { contentType: blob.type || undefined });
  if (error) throw error;
  return { ...m, path };
}
/** Fetches a shared file from online storage. The caller keeps a copy on the device. */
export async function download(path: string, bucket = BUCKET): Promise<Blob | undefined> {
  const { data, error } = await db.storage.from(bucket).download(path);
  return error ? undefined : data;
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
export const createGroup = async (name: string, people: string[], groupType: GroupType = "friends") =>
  (await call("create_group_typed", { group_name: name, people, group_type: groupType }).catch(() => call("create_group", { group_name: name, people }))) as string;
export const addMembers = (chatId: string, people: string[]) => call("add_members", { chat: chatId, people });
export async function addContact(id: string) { await db.from("contacts").upsert({ contact_id: id }); }
export async function removeContact(id: string) { await db.from("contacts").delete().eq("contact_id", id); }

type NoteRow = { id: string; author_id: string; title: string; class_level: string | null; subject: string | null; parts: TeacherNote["parts"]; updated_at: string };
const toNote = (r: NoteRow): TeacherNote => ({ id: r.id, authorId: r.author_id, title: r.title, classLevel: r.class_level ?? undefined, subject: r.subject ?? undefined, parts: r.parts, at: Date.parse(r.updated_at) });
export async function saveTeacherNote(n: TeacherNote, isNew: boolean) {
  const row = { title: n.title, class_level: n.classLevel ?? null, subject: n.subject ?? null, parts: n.parts, updated_at: new Date().toISOString() };
  const { error } = isNew ? await db.from("teacher_notes").insert(row) : await db.from("teacher_notes").update(row).eq("id", n.id);
  if (error) throw error;
}
export async function deleteTeacherNote(id: string) { await db.from("teacher_notes").delete().eq("id", id); }
/** Save my theme (needs database update 3; ignored before it). */
export async function setTheme(theme: string) {
  const { data } = await db.auth.getSession();
  const me = data.session?.user.id;
  if (me) await db.from("profiles").update({ theme }).eq("id", me);
}
/** Save my profile details (needs database update 5). */
export async function updateProfile(patch: Partial<Pick<User, "name" | "avatar" | "status" | "bio" | "interests" | "city" | "batch" | "classLevel" | "group" | "showLevel" | "frame" | "nameColor" | "quietHours">>) {
  const { data } = await db.auth.getSession();
  const me = data.session?.user.id;
  if (!me) return;
  // class and group live in columns named for the database (update 7)
  const { classLevel, group, showLevel, nameColor, quietHours, ...rest } = patch;
  if (quietHours !== undefined) (rest as Record<string, unknown>).quiet_hours = quietHours;
  const row: Record<string, unknown> = { ...rest };
  if (showLevel !== undefined) row.show_level = showLevel;
  if (nameColor !== undefined) row.name_color = nameColor;
  if (classLevel !== undefined) row.class_level = classLevel || null;
  if (group !== undefined) row.study_group = group || null;
  await db.from("profiles").update(row).eq("id", me);
}
/** My birthday (update 14): day and month, and whether friends may see it. null removes it. */
export async function setBirthday(b: { day: number; month: number } | null, share: boolean) {
  const { data } = await db.auth.getSession();
  const me = data.session?.user.id;
  if (!me) return;
  if (!b) return must(db.from("birthdays").delete().eq("user_id", me));
  return must(db.from("birthdays").upsert({ user_id: me, day: b.day, month: b.month, share }));
}
/** ধার-বাকি খাতা (update 16): every change goes through the database's own functions. */
export async function khataAdd(other: string, item: string, qty: number, theyOwe: boolean) { return must(db.rpc("khata_add", { other, what: item, how_many: qty, they_owe: theyOwe })); }
export const khataAnswer = (id: string, yes: boolean) => must(db.rpc("khata_answer", { k: id, yes }));
export const khataSettle = (id: string) => must(db.rpc("khata_settle", { k: id }));
export const khataRemove = (id: string) => must(db.rpc("khata_remove", { k: id }));

/** আকাশ দেখো (update 16): the wall, with no names. Photos are public files with random names. */
export async function skyWall() {
  const { data, error } = await db.rpc("sky_wall");
  if (error) throw error;
  return (data as { id: string; day: string; slot: "morning" | "day" | "sunset" | "night"; division: string | null; created_at: string; mine: boolean; likes?: number; liked?: boolean }[])
    .map((s) => ({ id: s.id, slot: s.slot, division: s.division || undefined, at: Date.parse(s.created_at), mine: s.mine, likes: s.likes ?? 0, liked: !!s.liked, url: db.storage.from("sky").getPublicUrl(`${s.id}.jpg`).data.publicUrl }));
}
export async function skyPost(photo: Blob) {
  const { data: id, error } = await db.rpc("sky_start");
  if (error) throw /enough/.test(error.message) ? "enough" : /already/.test(error.message) ? "already" : /not sky time/.test(error.message) ? "closed" : "network";
  const up = await db.storage.from("sky").upload(`${id}.jpg`, photo, { contentType: "image/jpeg" });
  if (up.error) throw "network";
  await must(db.rpc("sky_done", { k: id }));
}
export const skyReport = (id: string) => must(db.rpc("sky_report", { k: id }));
/** ❤️ on or off (update 18); returns the new count. */
export async function skyLike(id: string) { const { data, error } = await db.rpc("sky_like", { k: id }); if (error) throw error; return data as number; }
export const skyRemove = (id: string) => must(db.rpc("sky_remove", { k: id }));

/** "@মামা …" in a group (update 15). The database decides whether Mama may answer there. */
export async function callMama(chatId: string, kind: string) { await db.rpc("call_mama", { chat: chatId, what: kind }); }
/** "@মামা kemon acho": one of his conversation topics, by name only (update 19). Before update 19, a plain hello. */
export async function callMamaTalk(chatId: string, topic: string) {
  const { error } = await db.rpc("call_mama_talk", { chat: chatId, topic });
  if (error) await callMama(chatId, "hi");
}
/** Opening a friends/study group: Mama says what's due (hello, welcome, birthdays, a quiet nudge). */
export async function mamaDaily(chatId: string) { await db.rpc("mama_daily", { chat: chatId }); }
export async function report(messageId: string) {
  // a second report of the same message is fine to ignore
  await db.from("reports").insert({ message_id: messageId });
}

// ---------- teacher tools (update 9). Row-level security decides what each person gets:
// teachers their own batches' records; students only their own marks and fees. ----------
type ExamRow = { id: string; teacher_id: string; chat_id: string; title: string; exam_date: string; parts: ClassExam["parts"]; sent_at: string | null };
async function teacherTools(): Promise<Partial<Snapshot>> {
  const [ex, mk, plans, pays, nots, rts] = await Promise.all([
    db.from("exams").select("*").order("exam_date", { ascending: false }),
    db.from("exam_marks").select("exam_id, student_id, marks"),
    db.from("fee_plans").select("chat_id, teacher_id, amount"),
    db.from("fee_payments").select("chat_id, student_id, month, amount, method, paid_at"),
    db.from("notices").select("id, chat_id, teacher_id, text, created_at").order("created_at", { ascending: false }).limit(200),
    db.from("routines").select("chat_id, teacher_id, slots"),
  ]);
  if (ex.error) return {}; // update 9 not run yet
  const marks = (mk.data ?? []) as { exam_id: string; student_id: string; marks: (number | null)[] }[];
  return {
    classExams: (ex.data as ExamRow[]).map((r) => ({
      id: r.id, teacherId: r.teacher_id, chatId: r.chat_id, title: r.title, date: r.exam_date, parts: r.parts,
      marks: Object.fromEntries(marks.filter((m) => m.exam_id === r.id).map((m) => [m.student_id, m.marks])),
      ...(r.sent_at ? { sentAt: Date.parse(r.sent_at) } : {}),
    })),
    feePlans: ((plans.data ?? []) as { chat_id: string; teacher_id: string; amount: number }[]).map((r) => ({ chatId: r.chat_id, teacherId: r.teacher_id, amount: r.amount })),
    feePayments: ((pays.data ?? []) as { chat_id: string; student_id: string; month: string; amount: number; method: FeePayment["method"]; paid_at: string }[])
      .map((r) => ({ chatId: r.chat_id, studentId: r.student_id, month: r.month, amount: r.amount, method: r.method, at: Date.parse(r.paid_at) })),
    notices: ((nots.data ?? []) as { id: string; chat_id: string; teacher_id: string; text: string; created_at: string }[]).map((r) => ({ id: r.id, chatId: r.chat_id, teacherId: r.teacher_id, text: r.text, at: Date.parse(r.created_at) })),
    routines: ((rts.data ?? []) as { chat_id: string; teacher_id: string; slots: Routine["slots"] }[]).map((r) => ({ chatId: r.chat_id, teacherId: r.teacher_id, slots: r.slots })),
  };
}
const must = async (q: PromiseLike<{ error: unknown }>) => { const { error } = await q; if (error) throw error; };
export const saveExam = (e: ClassExam, isNew: boolean) => {
  const row = { title: e.title, exam_date: e.date, parts: e.parts, chat_id: e.chatId };
  return must(isNew ? db.from("exams").insert({ id: e.id, ...row }) : db.from("exams").update(row).eq("id", e.id));
};
export const deleteExam = (id: string) => must(db.from("exams").delete().eq("id", id));
export const saveMarks = (examId: string, studentId: string, marks: (number | null)[]) =>
  must(db.from("exam_marks").upsert({ exam_id: examId, student_id: studentId, marks }));
export const sendResults = (examId: string) => must(db.from("exams").update({ sent_at: new Date().toISOString() }).eq("id", examId));
export const setFeePlan = (p: FeePlan) => must(db.from("fee_plans").upsert({ chat_id: p.chatId, amount: p.amount }));
export const savePayment = (p: FeePayment) =>
  must(db.from("fee_payments").upsert({ chat_id: p.chatId, student_id: p.studentId, month: p.month, amount: p.amount, method: p.method }));
export const deletePayment = (chatId: string, studentId: string, month: string) =>
  must(db.from("fee_payments").delete().eq("chat_id", chatId).eq("student_id", studentId).eq("month", month));
export const postNotice = (n: Notice) => must(db.from("notices").insert({ chat_id: n.chatId, text: n.text }));
export const deleteNotice = (id: string) => must(db.from("notices").delete().eq("id", id));
export const saveRoutine = (r: Routine) => must(db.from("routines").upsert({ chat_id: r.chatId, slots: r.slots, updated_at: new Date().toISOString() }));

// ---------- my own study data (update 10): flashcards, planner, streak, saved notes ----------
type Study = Record<string, unknown>;
/** null: nothing saved yet; undefined: update 10 not run yet. */
export async function loadStudy(): Promise<Study | null | undefined> {
  const { data, error } = await db.from("study_data").select("data").maybeSingle();
  if (error) return undefined;
  return data ? (data as { data: Study }).data : null;
}
// the id is sent so a second save updates the row instead of clashing with it
export const saveStudy = (userId: string, data: Study) => must(db.from("study_data").upsert({ user_id: userId, data, updated_at: new Date().toISOString() }));

/** Cha points for a finished study session (update 11). Returns my new total, or undefined. */
export async function studyDone(): Promise<number | undefined> {
  const { data, error } = await db.rpc("study_done");
  return error ? undefined : (data as number);
}

// ---------- teacher pack (update 12): rolls, attendance, homework, syllabus progress ----------
async function teacherPack(teacher: boolean): Promise<Partial<Snapshot>> {
  const [rolls, att, hw, subs, prog] = await Promise.all([
    db.from("batch_rolls").select("chat_id, student_id, roll"),
    teacher ? db.from("attendance").select("chat_id, day, absent") : db.rpc("my_attendance"),
    db.from("homework").select("*").order("created_at", { ascending: false }).limit(300),
    db.from("homework_submissions").select("homework_id, student_id, note, photo, submitted_at"),
    db.from("batch_progress").select("chat_id, chapter_id, done_at"),
  ]);
  if (rolls.error) return {}; // update 12 not run yet
  const out: Partial<Snapshot> = {
    rolls: (rolls.data as { chat_id: string; student_id: string; roll: number }[]).map((r) => ({ chatId: r.chat_id, studentId: r.student_id, roll: r.roll })),
    homework: ((hw.data ?? []) as { id: string; chat_id: string; teacher_id: string; title: string; details: string; due: string | null; created_at: string }[])
      .map((h) => ({ id: h.id, chatId: h.chat_id, teacherId: h.teacher_id, title: h.title, details: h.details, ...(h.due ? { due: h.due } : {}), at: Date.parse(h.created_at) })),
    submissions: ((subs.data ?? []) as { homework_id: string; student_id: string; note: string; photo: string | null; submitted_at: string }[]).map((x) => ({
      homeworkId: x.homework_id, studentId: x.student_id, note: x.note, at: Date.parse(x.submitted_at),
      ...(x.photo ? { photo: { id: x.photo, kind: "photo" as const, name: "homework.jpg", size: 0, path: x.photo, bucket: "homework" } } : {}),
    })),
    progress: ((prog.data ?? []) as { chat_id: string; chapter_id: string; done_at: string }[]).map((p) => ({ chatId: p.chat_id, chapterId: p.chapter_id, at: Date.parse(p.done_at) })),
  };
  if (teacher) out.attendance = ((att.data ?? []) as { chat_id: string; day: string; absent: string[] }[]).map((a) => ({ chatId: a.chat_id, day: a.day, absent: a.absent }));
  else out.myAttendance = ((att.data ?? []) as { chat_id: string; day: string; present: boolean }[]).map((a) => ({ chatId: a.chat_id, day: a.day, present: a.present }));
  return out;
}
export const setRoll = (chatId: string, studentId: string, roll: number | null) =>
  must(roll === null ? db.from("batch_rolls").delete().eq("chat_id", chatId).eq("student_id", studentId) : db.from("batch_rolls").upsert({ chat_id: chatId, student_id: studentId, roll }));
export const saveAttendance = (chatId: string, day: string, absent: string[]) =>
  must(db.from("attendance").upsert({ chat_id: chatId, day, absent, updated_at: new Date().toISOString() }));
export const addHomework = (h: Homework) => must(db.from("homework").insert({ id: h.id, chat_id: h.chatId, title: h.title, details: h.details, due: h.due ?? null }));
export const deleteHomework = (id: string) => must(db.from("homework").delete().eq("id", id));
/** A student hands in homework; the photo goes to the private homework bucket. */
export async function submitHomework(homeworkId: string, me: string, note: string, photo?: Media) {
  let path: string | null = photo?.path ?? null;
  if (photo && !path) {
    const blob = await loadBlob(photo.id);
    if (!blob) throw new Error("photo gone");
    path = `${homeworkId}/${me}/${crypto.randomUUID()}.jpg`;
    const up = await db.storage.from("homework").upload(path, blob, { contentType: blob.type || "image/jpeg" });
    if (up.error) throw up.error;
  }
  await must(db.from("homework_submissions").upsert({ homework_id: homeworkId, student_id: me, note, photo: path, submitted_at: new Date().toISOString() }));
}
export const markProgress = (chatId: string, chapterId: string, done: boolean) =>
  must(done ? db.from("batch_progress").upsert({ chat_id: chatId, chapter_id: chapterId }) : db.from("batch_progress").delete().eq("chat_id", chatId).eq("chapter_id", chapterId));
