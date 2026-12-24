import { createContext, useContext, useEffect, useState, type ReactNode } from "react";

export type Lang = "bn" | "en";

// Every piece of interface text lives here, in both languages.
const dict = {
  appName: { bn: "টং", en: "Tong" },
  tagline: { bn: "বন্ধু, ক্লাস, বেনামি আড্ডা আর AI টিউটর, সব এক টং-এ।", en: "Friends, class, anonymous rooms and an AI tutor, all at one tong." },

  // sign-in
  signInTitle: { bn: "শুরু করো", en: "Get started" },
  iAm: { bn: "আমি", en: "I am" },
  iAmStudent: { bn: "আমি শিক্ষার্থী", en: "I'm a student" },
  iAmTeacher: { bn: "আমি শিক্ষক", en: "I'm a teacher" },
  classCode: { bn: "ক্লাস কোড", en: "Class code" },
  classCodeHint: { bn: "শিক্ষক বা স্কুল যে কোড দিয়েছে", en: "The code from your teacher or school" },
  phone: { bn: "মোবাইল নম্বর", en: "Mobile number" },
  yourName: { bn: "তোমার নাম", en: "Your name" },
  sendCode: { bn: "কোড পাঠাও", en: "Send code" },
  otp: { bn: "SMS-এ আসা ৬ অঙ্কের কোড", en: "6-digit code from SMS" },
  otpDemo: { bn: "ডেমো: যেকোনো ৬টি অঙ্ক দিলেই হবে", en: "Demo: any 6 digits work" },
  verify: { bn: "যোগ দাও", en: "Join" },
  noSchool: { bn: "আমার স্কুল এখানে নেই", en: "My school isn't here yet" },
  noSchoolNote: {
    bn: "স্কুল ছাড়া যোগ দিলে AI টিউটর, নোট পড়া আর সাহায্য চাওয়া যাবে। ব্যক্তিগত মেসেজ আর গ্রুপ বানানো যাবে না।",
    en: "Without a school you can use the AI tutor, read shared notes and ask for help. Private messages and groups are off.",
  },
  joinWithoutSchool: { bn: "স্কুল ছাড়া যোগ দাও", en: "Join without a school" },
  backToClassCode: { bn: "ক্লাস কোড দিয়ে যোগ দাও", en: "Join with a class code" },
  errClassCode: { bn: "এই কোডটি মিলছে না। শিক্ষককে আবার জিজ্ঞেস করো।", en: "This code doesn't match a class. Check it with your teacher." },
  errPhone: { bn: "০১ দিয়ে শুরু ১১ অঙ্কের নম্বর দাও।", en: "Enter an 11-digit number starting with 01." },
  errOtp: { bn: "৬টি অঙ্ক দাও।", en: "Enter all 6 digits." },
  errName: { bn: "তোমার নাম লেখো।", en: "Enter your name." },

  // nav
  navHome: { bn: "হোম", en: "Home" },
  navChats: { bn: "চ্যাট", en: "Chats" },
  navNotes: { bn: "নোট", en: "Notes" },
  navAnon: { bn: "বেনামে", en: "Anonymous" },
  navTeachers: { bn: "শিক্ষক কক্ষ", en: "Teachers" },
  navWork: { bn: "আমার কাজ", en: "My work" },
  navAi: { bn: "AI টিউটর", en: "AI tutor" },
  navHelp: { bn: "সাহায্য", en: "Help" },
  navTutor: { bn: "টিউটর", en: "Tutor" },

  // home
  homeHello: { bn: "আজ কী পড়বে?", en: "What are we studying today?" },
  panelStudy: { bn: "স্টাডি মোড", en: "Study Mode" },
  panelStudyLive: { bn: "জন এখন পড়ছে", en: "studying now" },
  panelStudyJoin: { bn: "যোগ দাও", en: "Join" },
  panelHelp: { bn: "কেউ আটকে আছে", en: "Someone is stuck" },
  panelHelpCount: { bn: "টি প্রশ্নের উত্তর দরকার", en: " questions need an answer" },
  chatsSub: { bn: "ক্লাস আর শিক্ষকের সাথে কথা বলো।", en: "Talk with your class and your teacher." },
  notesSub: { bn: "নিজের নোট দাও, অন্যের নোট নাও।", en: "Share what you wrote. Borrow what you missed." },
  helpSub: { bn: "আটকে গেলে জিজ্ঞেস করো, পারলে উত্তর দাও।", en: "Ask when you're stuck. Answer when you can." },
  navPractice: { bn: "পড়া", en: "Study" },
  practiceSub: { bn: "প্রতিদিন একটু করে। গাছটা ফুলে ভরে উঠবে।", en: "A little every day, and your tree blooms." },
  focusTitle: { bn: "মনোযোগ", en: "Focus" },
  cardsTitle: { bn: "ফ্ল্যাশকার্ড", en: "Flashcards" },
  quizTitle: { bn: "এমসিকিউ", en: "MCQ test" },
  planTitle: { bn: "পরিকল্পনা", en: "Planner" },
  searchNotes: { bn: "নোট খোঁজো", en: "Search notes" },
  savedOnly: { bn: "সেভ করা", en: "Saved" },
  noNoteMatch: { bn: "এমন কোনো নোট নেই। অন্য শব্দ বা বিষয় দিয়ে দেখো।", en: "No notes match. Try another word or subject." },
  writeAnswer: { bn: "উত্তর লেখো", en: "Write an answer" },
  gotIt: { bn: "বুঝেছি, সমাধান হয়েছে", en: "Got it, mark solved" },
  report: { bn: "রিপোর্ট", en: "Report" },
  reportAsk: { bn: "রিপোর্ট করে লুকাবে?", en: "Report and hide?" },
  reportDone: { bn: "মেসেজটা লুকানো হয়েছে। আসল অ্যাপে রিপোর্ট টং-এর মডারেটরদের কাছে যাবে; ডেমোতে এটা এই ফোনেই থাকে।", en: "Message hidden. In the real app reports go to Tong's moderators; in this demo they stay on this device." },
  signOutSure: { bn: "নিশ্চিত? আবার \"সাইন আউট\" চাপো। চ্যাট থেকে যাবে, শুধু এই ফোনের ফ্ল্যাশকার্ড, পরিকল্পনা আর স্ট্রিক মুছে যাবে।", en: "Sure? Tap Sign out again. Your chats stay; only the flashcards, planner and streak saved on this phone are cleared." },
  tutorThinking: { bn: "ভাবছি…", en: "Thinking…" },
  pokeMascot: { bn: "হাই বলো", en: "Say hi" },
  panelHelpCountOne: { bn: "টি প্রশ্নের উত্তর দরকার", en: " question needs an answer" },
  panelNotes: { bn: "নতুন নোট", en: "New notes" },
  panelTutor: { bn: "AI টিউটরকে জিজ্ঞেস করো", en: "Ask the AI tutor" },
  panelTutorSub: { bn: "কেউ না জানলেও উত্তর আছে", en: "When nobody knows, it does" },
  recentChats: { bn: "সাম্প্রতিক চ্যাট", en: "Recent chats" },
  offlineBanner: { bn: "ইন্টারনেট নেই। মেসেজ জমা থাকবে, নেট এলে যাবে।", en: "You're offline. Messages will send when you're back online." },

  // chat
  typeMessage: { bn: "মেসেজ লেখো…", en: "Write a message…" },
  send: { bn: "পাঠাও", en: "Send" },
  queued: { bn: "অপেক্ষায়", en: "Waiting to send" },
  sent: { bn: "পাঠানো হয়েছে", en: "Sent" },
  members: { bn: "জন", en: "members" },
  startStudy: { bn: "স্টাডি মোড শুরু", en: "Start Study Mode" },
  studyTopic: { bn: "আজকের বিষয়", en: "Today's topic" },
  studyTopicPh: { bn: "যেমন: পদার্থবিজ্ঞান, অধ্যায় ৫", en: "e.g. Physics, chapter 5" },
  minutes: { bn: "মিনিট", en: "min" },
  start: { bn: "শুরু করো", en: "Start" },
  cancel: { bn: "বাতিল", en: "Cancel" },
  studyOn: { bn: "স্টাডি মোড চলছে", en: "Study Mode is on" },
  studyLeft: { bn: "বাকি", en: "left" },
  endSession: { bn: "শেষ করো", en: "End session" },
  studyMuted: { bn: "অন্য চ্যাটের নোটিফিকেশন বন্ধ", en: "Other chats are muted" },
  askAiHere: { bn: "AI-কে জিজ্ঞেস করো", en: "Ask AI" },
  noChat: { bn: "এই চ্যাটটি পাওয়া যায়নি।", en: "This chat doesn't exist." },
  backToChats: { bn: "চ্যাটে ফিরে যাও", en: "Back to chats" },

  // notes
  notesTitle: { bn: "নোট লাইব্রেরি", en: "Note library" },
  allSubjects: { bn: "সব বিষয়", en: "All subjects" },
  verified: { bn: "শিক্ষক যাচাই করেছেন", en: "Teacher verified" },
  crossSchool: { bn: "অন্য স্কুলের", en: "From another school" },
  helpful: { bn: "কাজে লেগেছে", en: "helpful" },
  uploadNote: { bn: "নোট যোগ করো", en: "Add a note" },
  noteTitle: { bn: "শিরোনাম", en: "Title" },
  subject: { bn: "বিষয়", en: "Subject" },
  chapter: { bn: "অধ্যায়", en: "Chapter" },
  visibility: { bn: "কারা দেখবে", en: "Who can see it" },
  visClass: { bn: "আমার ক্লাস", en: "My class" },
  visSchool: { bn: "আমার স্কুল", en: "My school" },
  visCross: { bn: "সব স্কুল (শিক্ষকের অনুমোদন লাগবে)", en: "All schools (needs teacher approval)" },
  saveNote: { bn: "নোট সেভ করো", en: "Save note" },
  noteSaved: { bn: "নোট সেভ হয়েছে।", en: "Note saved." },
  pendingApproval: { bn: "অনুমোদনের অপেক্ষায়", en: "Waiting for approval" },
  noNotes: { bn: "এই বিষয়ে এখনো নোট নেই। প্রথম নোটটা তুমিই দাও।", en: "No notes for this subject yet. Add the first one." },
  photoNote: { bn: "ছবি", en: "Photo" },
  typedNote: { bn: "লেখা", en: "Typed" },
  pages: { bn: "পৃষ্ঠা", en: "pages" },

  // help
  helpTitle: { bn: "সাহায্য চাই", en: "Help requests" },
  askForHelp: { bn: "সাহায্য চাও", en: "Ask for help" },
  helpQuestion: { bn: "কোথায় আটকে আছ?", en: "Where are you stuck?" },
  helpQuestionPh: { bn: "প্রশ্নটা লেখো, যত পরিষ্কার পারো", en: "Write your question as clearly as you can" },
  urgency: { bn: "কখন দরকার", en: "When do you need it" },
  tonight: { bn: "আজ রাতেই", en: "Tonight" },
  thisWeek: { bn: "এই সপ্তাহে", en: "This week" },
  post: { bn: "পোস্ট করো", en: "Post" },
  illHelp: { bn: "আমি সাহায্য করব", en: "I'll help" },
  helping: { bn: "সাহায্য করছে", en: "is helping" },
  solved: { bn: "সমাধান হয়েছে", en: "Solved" },
  open: { bn: "উত্তরের অপেক্ষায়", en: "Waiting for an answer" },
  askedBy: { bn: "জিজ্ঞেস করেছে", en: "asked by" },
  minsAgo: { bn: "মিনিট আগে", en: "min ago" },
  aiOffer: { bn: "কেউ এখনো ধরেনি। অপেক্ষার সময় AI সাহায্য করবে?", en: "Nobody has picked this up yet. Want the AI to help while you wait?" },
  aiOfferYes: { bn: "হ্যাঁ, AI-কে জিজ্ঞেস করো", en: "Yes, ask the AI" },
  noHelp: { bn: "এখন কেউ আটকে নেই। আটকে গেলে এখানে জিজ্ঞেস করো।", en: "Nobody is stuck right now. If you get stuck, ask here." },

  // tutor
  tutorTitle: { bn: "AI টিউটর", en: "AI tutor" },
  tutorIntro: {
    bn: "যেকোনো প্রশ্ন বাংলা, ইংরেজি বা বাংলিশে লেখো। আমি ধাপে ধাপে বুঝিয়ে দেব, সরাসরি উত্তর বলে দেব না।",
    en: "Ask anything in Bangla, English or Banglish. I'll explain step by step rather than just give the answer.",
  },
  tutorDemo: {
    bn: "ডেমো: এখনো আসল AI যুক্ত হয়নি, উত্তরগুলো নমুনা।",
    en: "Demo: the real AI isn't connected yet; replies are samples.",
  },
  tutorPh: { bn: "প্রশ্ন লেখো…", en: "Type your question…" },
  // standard tutor buttons (codes from the tutor instructions)
  chip_try: { bn: "আমি চেষ্টা করব", en: "I'll try" },
  chip_hint: { bn: "একটা হিন্ট দাও", en: "Give me a hint" },
  chip_full_solution: { bn: "পুরো সমাধান দেখাও", en: "Show full solution" },
  chip_ask_classmate: { bn: "সহপাঠীকে জিজ্ঞেস করো", en: "Ask a classmate" },
  chip_ask_teacher: { bn: "শিক্ষককে জিজ্ঞেস করো", en: "Ask a teacher" },
  chip_more_detail: { bn: "আরও বিস্তারিত", en: "Tell me more" },

  // note viewer
  markHelpful: { bn: "কাজে লেগেছে", en: "Helpful" },
  markedHelpful: { bn: "কাজে লেগেছে বলেছ", en: "Marked helpful" },
  saveOffline: { bn: "অফলাইনে রাখো", en: "Save offline" },
  savedOffline: { bn: "অফলাইনে রাখা আছে", en: "Saved offline" },
  askTutorAboutNote: { bn: "এই নোট নিয়ে AI-কে জিজ্ঞেস করো", en: "Ask the AI about this note" },
  photoPage: { bn: "পৃষ্ঠা", en: "Page" },
  photoDemo: { bn: "ডেমো: আসল ছবির নোট পরের ধাপে আসবে।", en: "Demo: real photo notes come in the next milestone." },
  noNote: { bn: "এই নোটটি পাওয়া যায়নি।", en: "This note doesn't exist." },
  backToNotes: { bn: "নোটে ফিরে যাও", en: "Back to notes" },
  verifyNote: { bn: "যাচাই করো", en: "Verify" },
  unverifyNote: { bn: "যাচাই তুলে নাও", en: "Remove verification" },

  // teacher class view
  navClass: { bn: "ক্লাস", en: "Class" },
  classTitle: { bn: "আমার ক্লাস", en: "My class" },
  classWeek: { bn: "এই সপ্তাহে কোথায় আটকাচ্ছে", en: "Where they got stuck this week" },
  classWeekNote: { bn: "সাহায্যের প্রশ্ন আর AI প্রশ্ন, অধ্যায় অনুযায়ী। কারও ব্যক্তিগত কথোপকথন এখানে দেখা যায় না।", en: "Help requests and AI questions by chapter. Nobody's private conversations are shown." },
  questions: { bn: "প্রশ্ন", en: "questions" },
  approvals: { bn: "অনুমোদনের অপেক্ষায় থাকা নোট", en: "Notes waiting for approval" },
  approve: { bn: "অনুমোদন দাও", en: "Approve" },
  approved: { bn: "অনুমোদিত", en: "Approved" },
  noApprovals: { bn: "অনুমোদনের অপেক্ষায় কোনো নোট নেই।", en: "No notes are waiting for approval." },
  openInClass: { bn: "ক্লাসে উত্তরের অপেক্ষায়", en: "Waiting for an answer in your class" },
  teacherDemoCode: { bn: "শিক্ষক ডেমো: SHAPLA-T9", en: "Teacher demo: SHAPLA-T9" },

  // welcome
  welcome1Title: { bn: "ক্লাসের সাথে চ্যাট", en: "Chat with your class" },
  welcome1: { bn: "মেসেজ, ছবি, ভয়েস আর নোট পাঠাও। শিক্ষকও এখানে আছেন।", en: "Send messages, photos, voice and notes. Your teachers are here too." },
  welcome2Title: { bn: "একসাথে পড়ো", en: "Study together" },
  welcome2: { bn: "স্টাডি মোড চালু করলে টাইমার চলে, অন্য চ্যাট চুপ থাকে।", en: "Start Study Mode: a timer runs and other chats go quiet." },
  welcome3Title: { bn: "আটকে গেলে @AI", en: "Stuck? Ask @AI" },
  welcome3: { bn: "AI টিউটরকে মেসেজ দাও, বা গ্রুপে @AI লিখে প্রশ্ন করো।", en: "Message the AI tutor, or write @AI in any group and everyone sees the answer." },
  next: { bn: "পরের", en: "Next" },
  letsGo: { bn: "শুরু করি", en: "Let's start" },
  skip: { bn: "বাদ দাও", en: "Skip" },

  // profile
  language: { bn: "ভাষা", en: "Language" },
  signOut: { bn: "বের হও", en: "Sign out" },
  teacherBadge: { bn: "শিক্ষক", en: "Teacher" },
  you: { bn: "তুমি", en: "You" },
} as const;

export type TKey = keyof typeof dict;

const LangContext = createContext<{ lang: Lang; setLang: (l: Lang) => void; t: (k: TKey) => string; num: (n: number | string) => string }>(
  null!,
);

const bnDigits = "০১২৩৪৫৬৭৮৯";
/** Shows numbers in the digits of the interface language. */
export function toLocalDigits(n: number | string, lang: Lang) {
  const s = String(n);
  return lang === "bn" ? s.replace(/[0-9]/g, (d) => bnDigits[Number(d)]) : toAsciiDigits(s);
}

/** Turns Bangla digits (০-৯) typed on a Bangla keyboard into 0-9, so number checks accept both. */
export function toAsciiDigits(s: string) {
  return s.replace(/[০-৯]/g, (d) => String(bnDigits.indexOf(d)));
}

/** "Class 9" → "নবম শ্রেণি" in Bangla; HSC labels pass through. */
export function classLabel(className: string | undefined, lang: Lang) {
  if (!className) return "";
  const n = Number(className.match(/Class (\d+)/)?.[1]);
  if (lang === "en" || !n) return className;
  const bn: Record<number, string> = { 6: "ষষ্ঠ", 7: "সপ্তম", 8: "অষ্টম", 9: "নবম", 10: "দশম" };
  return bn[n] ? `${bn[n]} শ্রেণি` : className;
}

/** Clock time the way people say it: "সকাল ৯:২০" / "9:20 am". */
export function clockTime(at: number, lang: Lang) {
  const d = new Date(at);
  const h24 = d.getHours();
  const h12 = h24 % 12 || 12;
  const mm = String(d.getMinutes()).padStart(2, "0");
  if (lang === "en") return `${h12}:${mm} ${h24 < 12 ? "am" : "pm"}`;
  const period = h24 >= 4 && h24 < 12 ? "সকাল" : h24 < 16 && h24 >= 12 ? "দুপুর" : h24 >= 16 && h24 < 18 ? "বিকেল" : h24 >= 18 && h24 < 20 ? "সন্ধ্যা" : "রাত";
  return `${period} ${toLocalDigits(`${h12}:${mm}`, "bn")}`;
}

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(() => {
    const saved = localStorage.getItem("lang");
    if (saved === "bn" || saved === "en") return saved;
    return navigator.language.startsWith("en") ? "en" : "bn";
  });
  useEffect(() => {
    localStorage.setItem("lang", lang);
    document.documentElement.lang = lang;
  }, [lang]);
  const t = (k: TKey) => dict[k][lang];
  const num = (n: number | string) => toLocalDigits(n, lang);
  return <LangContext.Provider value={{ lang, setLang, t, num }}>{children}</LangContext.Provider>;
}

export const useLang = () => useContext(LangContext);

/** True if the key exists in the dictionary (used to translate tutor button codes). */
export const hasKey = (k: string): k is TKey => k in dict;

/** Picks the interface language from content that may exist in both. */
export function useBi() {
  const { lang } = useLang();
  return (x: string | { bn: string; en: string }) => (typeof x === "string" ? x : x[lang]);
}
