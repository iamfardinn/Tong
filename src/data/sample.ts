// Sample data so the app can be tried before the backend exists.
// All people and schools are fictional.
import type { TeacherNote, Chat, HelpRequest, Message, Note, School, SubjectId, User, Bi } from "./types";

const min = 60_000;
const now = Date.now();

export const subjects: Record<SubjectId, Bi> = {
  physics: { bn: "পদার্থবিজ্ঞান", en: "Physics" },
  chemistry: { bn: "রসায়ন", en: "Chemistry" },
  math: { bn: "গণিত", en: "Mathematics" },
  biology: { bn: "জীববিজ্ঞান", en: "Biology" },
  bangla: { bn: "বাংলা", en: "Bangla" },
  english: { bn: "ইংরেজি", en: "English" },
  ict: { bn: "আইসিটি", en: "ICT" },
};

export const schools: School[] = [
  { id: "shapla", name: { bn: "শাপলা উচ্চ বিদ্যালয়", en: "Shapla High School" } },
  { id: "kadam", name: { bn: "কদম মডেল স্কুল", en: "Kadam Model School" } },
];

// Class codes a student can join with in the demo.
export const classCodes: Record<string, { schoolId: string; className: string; role?: "teacher" }> = {
  "SHAPLA-9A": { schoolId: "shapla", className: "Class 9" },
  "SHAPLA-T9": { schoolId: "shapla", className: "Class 9", role: "teacher" }, // teacher demo: signs in as Mr. Rahman
  "KADAM-10B": { schoolId: "kadam", className: "Class 10" },
};

export const users: User[] = [
  { id: "rafi", name: "Rafi", role: "student", schoolId: "shapla", className: "Class 9", theme: "street" },
  { id: "nadia", name: "Nadia", role: "student", schoolId: "shapla", className: "Class 9", theme: "zine" },
  { id: "tanvir", name: "Tanvir", role: "student", schoolId: "shapla", className: "Class 9", theme: "powerup" },
  { id: "mitu", name: "Mitu", role: "student", schoolId: "kadam", className: "Class 10" },
  { id: "rahman", name: "Mr. Rahman", role: "teacher", schoolId: "shapla", theme: "pitwall" },
  { id: "arif", name: "Arif", role: "student", schoolId: "kadam", className: "Class 10" },
  { id: "ai", name: "AI tutor", role: "student", schoolId: null }, // answers in groups when someone writes @AI
];

export const chats: Chat[] = [
  {
    id: "c9a",
    name: "Class 9A Science",
    kind: "group",
    memberIds: ["rafi", "nadia", "tanvir", "rahman"],
    schoolId: "shapla",
    pic: "fuji",
    study: { topic: "পদার্থবিজ্ঞান, অধ্যায় ৩: বল", endsAt: now + 32 * min, startedBy: "nadia" },
  },
  { id: "dm-nadia", name: "Nadia", kind: "direct", memberIds: ["nadia"], schoolId: "shapla" },
  { id: "dm-rahman", name: "Mr. Rahman", kind: "direct", memberIds: ["rahman"], schoolId: "shapla" },
  { id: "c9a-math", name: "Math doubt corner", kind: "group", memberIds: ["rafi", "tanvir", "nadia"], schoolId: "shapla", pic: "torii" },
  { id: "k10b", name: "Class 10B", kind: "group", memberIds: ["mitu", "arif"], schoolId: "kadam", pic: "garden" },
  // the Anonymous tab: open rooms where nobody's name is shown
  { id: "anon-adda", name: "বেনামে আড্ডা", kind: "group", memberIds: ["rafi", "tanvir", "nadia"], schoolId: "shapla", anonOnly: true },
  { id: "anon-exam", name: "Exam stress", kind: "group", memberIds: ["rafi", "nadia"], schoolId: "shapla", anonOnly: true },
  { id: "anon-confess", name: "Confessions", kind: "group", memberIds: ["tanvir", "nadia"], schoolId: "shapla", anonOnly: true },
];

export const messages: Message[] = [
  { id: "f1", chatId: "c9a", authorId: "rahman", text: "আগামী সপ্তাহের ক্লাস টেস্টের জন্য", media: { id: "sample-f1", kind: "file", name: "Physics 1st paper MCQ.pdf", size: 412_000 }, at: now - 30 * 60 * min, status: "sent" },
  { id: "f2", chatId: "dm-nadia", authorId: "nadia", text: "", media: { id: "sample-f2", kind: "file", name: "রসায়ন সৃজনশীল সাজেশন.pdf", size: 268_000 }, at: now - 3 * 24 * 60 * min, status: "sent" },
  { id: "f3", chatId: "c9a-math", authorId: "rafi", text: "এই অঙ্কগুলো বোর্ডে আসছিল", media: { id: "sample-f3", kind: "file", name: "Higher Math 2nd paper board questions.pdf", size: 530_000 }, at: now - 9 * 24 * 60 * min, status: "sent" },
  { id: "f4", chatId: "c9a", authorId: "tanvir", text: "English grammar sheet", media: { id: "sample-f4", kind: "file", name: "English 2nd paper grammar notes.docx", size: 88_000 }, at: now - 14 * 24 * 60 * min, status: "sent" },
  { id: "f5", chatId: "c9a", authorId: "rafi", anon: true, text: "", media: { id: "sample-f5", kind: "file", name: "Biology suggestion.pdf", size: 120_000 }, at: now - 6 * 24 * 60 * min, status: "sent" },
  { id: "m1", chatId: "c9a", authorId: "nadia", text: "স্টাডি মোড চালু করলাম। বল অধ্যায়টা আজ শেষ করি?", at: now - 14 * min, status: "sent" },
  { id: "m2", chatId: "c9a", authorId: "tanvir", text: "ok ami ashchi. newton er 3rd law ta ekhono confusing", at: now - 12 * min, status: "sent" },
  { id: "m12", chatId: "c9a", authorId: "rafi", anon: true, text: "একটা বোকা প্রশ্ন: ভর আর ওজন কি একই জিনিস?", at: now - 11 * min, status: "sent" },
  { id: "m13", chatId: "c9a", authorId: "nadia", text: "আমারও এটা মাথায় ছিল 😅", at: now - 10 * min, status: "sent", replyTo: "m12" },
  { id: "m3", chatId: "c9a", authorId: "rahman", text: "নৌকা থেকে লাফ দেওয়ার কথা ভাবো। তুমি নৌকাকে পেছনে ঠেলো, নৌকা তোমাকে সামনে। দুটো বল আলাদা বস্তুর উপর।", at: now - 9 * min, status: "sent" },
  { id: "m4", chatId: "c9a", authorId: "tanvir", text: "ohh ekhon bujhlam 🙌", at: now - 8 * min, status: "sent", replyTo: "m3", reactions: { "👍": ["nadia", "rahman"] } },
  { id: "m7", chatId: "c9a", authorId: "tanvir", text: "", sticker: "word:2", at: now - 8 * min + 5000, status: "sent" },
  { id: "m8", chatId: "c9a", authorId: "rahman", text: "", noteId: "n1", at: now - 6 * min, status: "sent" },
  { id: "m9", chatId: "c9a", authorId: "rahman", text: "", quizId: "p4", at: now - 4 * min, status: "sent", answers: { nadia: 0, rafi: 1 } },
  { id: "m10", chatId: "dm-rahman", authorId: "rahman", text: "কাল ক্লাসে জ্যামিতি বক্স নিয়ে এসো।", at: now - 26 * 60 * min, status: "sent" },
  { id: "m11", chatId: "k10b", authorId: "mitu", text: "mole concept er note ta library te dilam, dekho", at: now - 35 * min, status: "sent" },
  { id: "m5", chatId: "dm-nadia", authorId: "nadia", text: "কালকের রসায়নের নোটটা লাইব্রেরিতে দিয়েছি, দেখো।", at: now - 55 * min, status: "sent" },
  { id: "a1", chatId: "anon-adda", authorId: "tanvir", anon: true, text: "কেউ জেগে আছো? ঘুম আসছে না 🫠", at: now - 40 * min, status: "sent" },
  { id: "a2", chatId: "anon-adda", authorId: "nadia", anon: true, text: "আছি। কাল পরীক্ষা আর আমি সিরিজ দেখছি", at: now - 38 * min, status: "sent", replyTo: "a1" },
  { id: "a3", chatId: "anon-exam", authorId: "rafi", anon: true, text: "Physics e fail korar voy lagtese. keu tips dibe?", at: now - 90 * min, status: "sent" },
  { id: "a4", chatId: "anon-confess", authorId: "nadia", anon: true, text: "Amar best friend ke bolte parchi na je ami onno college e jacchi.", at: now - 3 * 60 * min, status: "sent" },
  { id: "m6", chatId: "c9a-math", authorId: "rafi", text: "x² − 5x + 6 = 0 কেউ বুঝিয়ে দিবে?", at: now - 130 * min, status: "sent" },
];

export const notes: Note[] = [
  { id: "n1", title: "Newton's laws — summary", subject: "physics", chapter: "৩", className: "Class 9", authorId: "rahman", schoolId: "shapla", kind: "typed", pages: 2, verifiedBy: "rahman", helpful: 41, visibility: "cross",
    body: `First law (inertia)
A body stays at rest, or keeps moving in a straight line at the same speed, unless an unbalanced force acts on it.
Class example: passengers lurch forward when a bus brakes suddenly.

Second law
F = ma. The bigger the force, the bigger the acceleration; the bigger the mass, the smaller the acceleration.

Third law
Every action has an equal and opposite reaction. The two forces act on different bodies, so they don't cancel. Example: jumping from a boat onto the ghat.` },
  { id: "n2", title: "রাসায়নিক বন্ধন: আয়নিক বনাম সমযোজী", subject: "chemistry", chapter: "৫", className: "Class 9", authorId: "nadia", schoolId: "shapla", kind: "photo", pages: 4, verifiedBy: "rahman", helpful: 23, visibility: "school" },
  { id: "n3", title: "Mole concept tricks", subject: "chemistry", chapter: "৬", className: "Class 10", authorId: "mitu", schoolId: "kadam", kind: "photo", pages: 3, helpful: 57, visibility: "cross" },
  { id: "n4", title: "দ্বিঘাত সমীকরণ — উৎপাদকে বিশ্লেষণ", subject: "math", chapter: "৪", className: "Class 9", authorId: "tanvir", schoolId: "shapla", kind: "photo", pages: 2, helpful: 9, visibility: "class" },
  { id: "n6", title: "Mitosis vs meiosis table", subject: "biology", chapter: "৩", className: "Class 9", authorId: "nadia", schoolId: "shapla", kind: "photo", pages: 1, helpful: 4, visibility: "cross", pending: true },
  { id: "n5", title: "সন্ধি — সব নিয়ম এক পাতায়", subject: "bangla", chapter: "২", className: "Class 9", authorId: "mitu", schoolId: "kadam", kind: "typed", pages: 1, helpful: 33, visibility: "cross",
    body: `সন্ধি: পাশাপাশি দুটি ধ্বনির মিলন।

স্বরসন্ধি
অ + আ = আ: হিম + আলয় = হিমালয়
আ + আ = আ: বিদ্যা + আলয় = বিদ্যালয়

ব্যঞ্জনসন্ধি
সৎ + জন = সজ্জন

বিসর্গসন্ধি
নিঃ + চয় = নিশ্চয়` },
];

export const helpRequests: HelpRequest[] = [
  { id: "h1", authorId: "rafi", subject: "math", chapter: "৪", question: "x² − 5x + 6 = 0 উৎপাদকে বিশ্লেষণ করতে পারছি না। কোন দুটি সংখ্যা নেব?", urgency: "tonight", at: now - 42 * min, status: "open" },
  { id: "h2", authorId: "mitu", subject: "chemistry", chapter: "৬", question: "18 g পানিতে কয়টি অণু? mole থেকে molecule এ কীভাবে যাব?", urgency: "week", at: now - 3 * 60 * min, status: "helping", helperId: "nadia" },
  { id: "h3", authorId: "tanvir", subject: "physics", chapter: "৩", question: "newton er 3rd law e bol duita keno cancel hoy na?", urgency: "tonight", at: now - 20 * 60 * min, status: "solved", helperId: "rahman" },
];

// Teacher view: this week's questions per chapter in Class 9 at Shapla (help requests + AI questions, counts only).
export const weekQuestions: { subject: SubjectId; chapter: string; help: number; ai: number }[] = [
  { subject: "physics", chapter: "৩", help: 4, ai: 19 },
  { subject: "math", chapter: "৪", help: 6, ai: 11 },
  { subject: "chemistry", chapter: "৫", help: 2, ai: 8 },
  { subject: "biology", chapter: "৩", help: 1, ai: 5 },
  { subject: "bangla", chapter: "২", help: 0, ai: 3 },
];

/** Teachers' room: teachers see whole notes; students see only the parts marked public. */
export const teacherNotes: TeacherNote[] = [
  { id: "tn1", authorId: "rahman", title: "Newton's third law — class 9 plan", classLevel: "9-10", subject: "ssc-physics", at: now - 2 * 24 * 60 * min, parts: [
    { text: "ক্রিয়া ও প্রতিক্রিয়া সমান ও বিপরীত, কিন্তু দুটি আলাদা বস্তুর উপর কাজ করে। তাই একে অপরকে বাতিল করে না।", public: true },
    { text: "উদাহরণ: নৌকা থেকে লাফ দিলে তুমি নৌকাকে পেছনে ঠেলো, নৌকা তোমাকে সামনে ঠেলে।", public: true },
    { text: "Teaching tip: start with the boat demo, then ask why the forces don't cancel. Most students say they do.", public: false },
  ] },
  { id: "tn2", authorId: "rahman", title: "Class test 3 — answer key", classLevel: "9-10", subject: "ssc-physics", at: now - 5 * 24 * 60 * min, parts: [
    { text: "1 (a), 2 (c), 3 (b), 4 (d), 5 (a)", public: false },
  ] },
];
