// Shapes of the app's data. The sample store (store.tsx) and, later, the
// Supabase backend both provide these, so screens don't change when the backend arrives.

export type Role = "student" | "teacher" | "admin";
export type Bi = { bn: string; en: string }; // a label in both languages

export interface User {
  id: string;
  name: string;
  role: Role;
  schoolId: string | null; // null = independent student (no partner school)
  className?: string;
  birthYear?: number;
  theme?: string; // profile theme id (themes.ts)
  // profile personalisation, all optional
  avatar?: string;      // an emoji shown instead of the initial
  status?: string;      // "📚 পড়ছি"
  bio?: string;
  interests?: string[]; // ids from data/profile.ts
  city?: string;        // division id
  batch?: string;       // "HSC 2026"
  classLevel?: string;  // "6" | "7" | "8" | "9-10" | "11-12" (data/syllabus.ts)
  group?: string;       // "science" | "business" | "humanities", from Class 9
  // cha points (update 11): counted by the database; the rest are the person's own choices
  chaPoints?: number;
  showLevel?: boolean;  // false hides the level badge from others
  frame?: "none" | "paper" | "ink" | "gold";
  nameColor?: "auto" | "red" | "blue" | "green" | "gold";
  quietHours?: boolean; // teachers: messages after 10 pm wait until 7 am
  // birthday (update 14): day and month only, never the year. Others get it only if it's shared with friends.
  birthday?: { day: number; month: number };
  birthdayShared?: boolean; // my own: friends may see it
}

export interface School {
  id: string;
  name: Bi;
}

export interface Message {
  id: string;
  chatId: string;
  authorId: string;
  text: string;
  at: number; // epoch ms
  status: "sent" | "queued";
  replyTo?: string;                      // message being answered
  reactions?: Record<string, string[]>;  // emoji → user ids
  deleted?: boolean;
  media?: Media;
  noteId?: string;                       // a library note shared in the chat
  sticker?: string;                      // "girl:cheer"
  quizId?: string;                       // an MCQ dropped in the chat
  answers?: Record<string, number>;      // quiz: user id → option index
  anon?: boolean;                        // sent anonymously: everyone sees "Anonymous"
  mama?: { k: string; n?: string; i?: number; t?: string }; // from টং-এর মামা (authorId "mama"): words come from data/mamaGroup.ts
}

/** The file itself lives in the media store (data/media.ts); messages only point to it. */
export interface Media {
  id: string;
  kind: "photo" | "voice" | "file";
  name: string;
  size: number;
  secs?: number;  // voice
  path?: string;  // where it is stored online (Supabase Storage), once uploaded
  bucket?: string; // storage bucket, when not the chat-files one
  w?: number; h?: number; // photo
}

export interface StudySession {
  topic: string;
  endsAt: number;
  startedBy: string;
}

export interface Chat {
  id: string;
  name: string;
  kind: "group" | "direct";
  memberIds: string[];
  schoolId: string; // chats never cross schools
  pic?: string;     // group picture: a scene name
  study?: StudySession;
  anonOnly?: boolean; // a room in the Anonymous tab: open to all, every message anonymous
  groupType?: GroupType;
  createdBy?: string;
  open?: boolean;     // a public room everyone is in (the lounge)
}

/** What a group is for. Teachers make coaching, class and teachers-only groups. */
export type GroupType = "friends" | "study" | "coaching" | "class" | "teachers";

/** A teacher's note. Teachers see all of it; students see only the parts marked public. */
export interface TeacherNote {
  id: string;
  authorId: string;
  title: string;
  classLevel?: string;
  subject?: string; // syllabus subject id
  parts: { text: string; public: boolean }[];
  at: number;
}

export type SubjectId = "physics" | "chemistry" | "math" | "biology" | "bangla" | "english" | "ict";

export interface Note {
  id: string;
  title: string;
  subject: SubjectId;
  chapter: string;
  className: string;
  authorId: string;
  schoolId: string;
  kind: "photo" | "typed";
  pages: number;
  verifiedBy?: string;
  helpful: number;
  visibility: "class" | "school" | "cross";
  pending?: boolean; // cross-school share waiting for teacher approval
  body?: string; // typed notes: the text
}

export interface HelpRequest {
  id: string;
  authorId: string;
  subject: SubjectId;
  chapter: string;
  question: string;
  urgency: "tonight" | "week";
  at: number;
  status: "open" | "helping" | "solved";
  helperId?: string;
  answers?: { authorId: string; text: string; at: number }[];
  level?: string; // the asker's class; untagged = Class 9–10
}

export interface TutorTurn {
  role: "student" | "tutor";
  text: string;
}

// ---------- teacher tools ----------
/** An exam a teacher marks. Students only ever get their own marks, once sent. */
export interface ClassExam {
  id: string;
  teacherId: string;
  chatId: string;                  // the batch (a group chat)
  title: string;
  date: string;                    // YYYY-MM-DD
  parts: { name: string; full: number }[]; // e.g. Creative 70 + MCQ 30
  marks: Record<string, (number | null)[]>; // student id → marks per part
  sentAt?: number;                 // results sent to students
}
export type PayMethod = "cash" | "bkash" | "nagad" | "other";
export interface FeePlan { chatId: string; teacherId: string; amount: number }
export interface FeePayment { chatId: string; studentId: string; month: string; amount: number; method: PayMethod; at: number }
export interface Notice { id: string; chatId: string; teacherId: string; text: string; at: number }
export interface RoutineSlot { day: number; time: string; subject: string; place?: string } // day: 0 = Sunday
export interface Routine { chatId: string; teacherId: string; slots: RoutineSlot[] }

// ---------- teacher pack (update 12) ----------
export interface BatchRoll { chatId: string; studentId: string; roll: number }
/** One day of one batch: who was absent (teachers only). */
export interface AttendanceDay { chatId: string; day: string; absent: string[] }
/** A student's own attendance, from my_attendance(). */
export interface MyAttendance { chatId: string; day: string; present: boolean }
export interface Homework { id: string; chatId: string; teacherId: string; title: string; details: string; due?: string; at: number }
export interface Submission { homeworkId: string; studentId: string; note: string; photo?: Media; at: number }
export interface Progress { chatId: string; chapterId: string; at: number }
