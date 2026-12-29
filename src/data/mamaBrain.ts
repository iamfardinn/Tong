// টং-এর মামা's private chat: what he understands and how he answers. No AI and no internet: he matches
// words in Bangla, Banglish and English, and always offers buttons, so nobody gets stuck.
// (A real AI Mama can replace mamaReply later; the screen stays the same.)
// Order: danger → someone bothering me → reminders → feelings → app help → small talk → "didn't get that".
import type { Bi } from "./types";
import { RIDDLES, nextRiddle, smallTalk } from "./mamaSmallTalk";

export interface MamaChip { label: Bi; value: string }
export interface MamaAnswer {
  say: Bi;
  chips?: MamaChip[];
  link?: { path: string; label: Bi };
  care?: boolean;                      // add the helpline line
  remind?: { text: string; at: number }; // make a reminder
  cancel?: string;                     // cancel a reminder (id)
  pending?: string | null;             // remember what to remind about while asking "when?"
  checkIn?: boolean;                   // show today's question
  lang?: "bn" | "en";                  // answer in the student's own language (set by the chat)
}
export interface Reminder { id: string; text: string; at: number; done?: boolean }

const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
const norm = (t: string) => t.toLowerCase().replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d))).replace(/\s+/g, " ").trim();
/** Short words must be whole words ("ai" is not inside "remind", "চা" is not inside "চাই"); longer ones may be part of a word. */
const tokens = (t: string) => t.split(/[\s,.!?।:;()"'@-]+/).filter(Boolean);
const hit = (t: string, w: string) => {
  if (w.includes(" ") || w.length > 4 || w.startsWith("@")) return t.includes(w);
  // Bangla words take endings ("থিমটা"), so a token may start with them; tiny ones ("চা") must match whole
  if (/[^\x00-\x7f]/.test(w) && w.length >= 3) return tokens(t).some((x) => x.startsWith(w));
  return tokens(t).includes(w);
};
const has = (t: string, words: string[]) => words.some((w) => hit(t, w));

export const MENU: MamaChip[] = [
  { label: { bn: "📱 অ্যাপের সাহায্য", en: "📱 App help" }, value: "help" },
  { label: { bn: "⏰ মনে করাইয়ো", en: "⏰ Remind me" }, value: "rem" },
  { label: { bn: "📋 আমার রিমাইন্ডার", en: "📋 My reminders" }, value: "rem:list" },
  { label: { bn: "☕ আজকের প্রশ্ন", en: "☕ Today's question" }, value: "q" },
  { label: { bn: "🛡️ কেউ বিরক্ত করতেছে", en: "🛡️ Someone's bothering me" }, value: "safety" },
];

// ---------- app help ----------
interface Topic { id: string; words: string[]; label: Bi; say: Bi; link?: { path: string; label: Bi } }
const go = (path: string, bn: string, en: string) => ({ path, label: { bn, en } });
export const TOPICS: Topic[] = [
  { id: "theme", words: ["theme", "থিম", "রং", "color", "colour", "design", "ডিজাইন", "look", "সাজা", "saja"], label: { bn: "থিম বদলানো", en: "Change theme" },
    say: { bn: "উপরের লাল প্যালেট বোতামটা চাপো, বা প্রোফাইলে গিয়া 'থিম বাছো'। যে থিম বাছবা, পুরা অ্যাপ সেই রূপে সাজবে।", en: "Tap the red palette button at the top, or go to Profile → Pick a theme. The whole app changes to match." }, link: go("/profile", "প্রোফাইলে যাও", "Open Profile") },
  { id: "anon", words: ["anonymous", "anon", "বেনাম", "benam", "মুখোশ", "mask", "নাম ছাড়া", "nam chara"], label: { bn: "বেনামে কথা", en: "Anonymous chat" },
    say: { bn: "নিচের 'বেনামে' ট্যাবে রুম আছে, ওইখানে কেউ তোমার নাম দেখবে না, শিক্ষকরাও না। গ্রুপে মুখোশ বোতাম চাপলে ওই মেসেজটা বেনামে যায়।", en: "The Anonymous tab has rooms where nobody sees your name, teachers included. In a group, tap the mask button to send one message anonymously." }, link: go("/anon", "বেনামে ট্যাবে যাও", "Open Anonymous") },
  { id: "block", words: ["block", "ব্লক", "report", "রিপোর্ট", "mute", "মিউট"], label: { bn: "ব্লক / রিপোর্ট", en: "Block / report" },
    say: { bn: "যার মেসেজ, তার মেসেজের পাশের ⌄ চাপো (বা চাইপা ধরো): 'রিপোর্ট' আর 'ব্লক করো' পাবা। ব্লক করলে তার মেসেজ আর দেখবা না। বেনামে কাউকে ব্লক করলেও কে সে, তা কেউ জানবে না।", en: "Tap ⌄ next to their message (or press and hold): you'll see Report and Block. Once blocked, you won't see their messages. Blocking an anonymous sender never reveals who they are." } },
  { id: "password", words: ["password", "পাসওয়ার্ড", "পাসওয়ার্ড", "pass word", "passward"], label: { bn: "পাসওয়ার্ড", en: "Password" },
    say: { bn: "প্রোফাইলে '🔑 পাসওয়ার্ড' অংশে 'পাসওয়ার্ড বদলাও'। আর ভুলে গেলে: লগআউট কইরা লগইন পেজে 'পাসওয়ার্ড ভুলে গেছ?' চাপো, ইমেইলে লিংক যাবে।", en: "Profile → 🔑 Password → Change password. Forgot it? Log out and tap 'Forgot password?' on the log-in page; a link goes to your email." }, link: go("/profile", "প্রোফাইলে যাও", "Open Profile") },
  { id: "birthday", words: ["birthday", "জন্মদিন", "jonmodin", "jonmo din", "bday"], label: { bn: "জন্মদিন", en: "Birthday" },
    say: { bn: "প্রোফাইলে '🎂 জন্মদিন'-এ দিন আর মাস দাও। 'বন্ধুরা আমার জন্মদিন জানুক' টিক দিলে বন্ধুরা জানবে, আর আমি গ্রুপে শুভেচ্ছা দিমু।", en: "Profile → 🎂 Birthday: add the day and month. Tick 'Let my friends know' and I'll wish you in your groups." }, link: go("/profile", "প্রোফাইলে যাও", "Open Profile") },
  { id: "levels", words: ["level", "লেভেল", "point", "পয়েন্ট", "cha point", "চা-পয়েন্ট", "badge", "ব্যাজ", "frame", "ফ্রেম", "karma"], label: { bn: "চা-পয়েন্ট ও লেভেল", en: "Cha points & levels" },
    say: { bn: "রিঅ্যাকশন পাইলে, গ্রুপে রোজ প্রথম মেসেজে, ফাইল শেয়ারে আর পড়া শেষ করলে চা-পয়েন্ট পাবা। লেভেল বাড়লে নতুন ফ্রেম আর নামের রং খোলে।", en: "Earn cha points from reactions, your first group message each day, sharing files and finishing study sessions. New levels unlock frames and name colours." }, link: go("/levels", "লেভেল দেখো", "See levels") },
  { id: "files", words: ["file", "ফাইল", "box", "বক্স", "pdf", "খুঁজ", "khuj", "find", "suggestion", "সাজেশন"], label: { bn: "ফাইল খোঁজা", en: "Find files" },
    say: { bn: "চ্যাটে যত ফাইল-ছবি আসছে, সব 'আমার বক্স'-এ বিষয় অনুযায়ী সাজানো থাকে। যেকোনো শব্দ লিখা খুঁজো, 'চ্যাটে দেখাও' চাপলে মেসেজে নিয়া যাবে।", en: "Every file and photo from your chats is sorted by topic in My boxes. Search any word; 'Show in chat' takes you to the message." }, link: go("/boxes", "আমার বক্স খোলো", "Open My boxes") },
  { id: "group", words: ["group", "গ্রুপ", "new chat", "নতুন চ্যাট", "add friend", "বন্ধু যোগ", "contact", "কন্টাক্ট", "add korbo", "যোগ কর"], label: { bn: "নতুন চ্যাট / গ্রুপ", en: "New chat / group" },
    say: { bn: "চ্যাট পেজের নিচে ডানদিকের লাল গোল বোতাম চাপো। নাম লিখা খুঁজো, '+ যোগ' দিলে কন্টাক্টে থাকবে। কয়েকজন বাছলে গ্রুপ হয়ে যাবে।", en: "Tap the round red button at the bottom right of Chats. Search a name; '+ Add' saves a contact. Pick several people to make a group." }, link: go("/", "চ্যাটে যাও", "Go to Chats") },
  { id: "sound", words: ["sound", "শব্দ", "notification", "নোটিফিকেশন", "ring", "আওয়াজ", "awaj", "tone"], label: { bn: "মেসেজের শব্দ", en: "Message sound" },
    say: { bn: "প্রোফাইলে '🔔 মেসেজের শব্দ': চালু/বন্ধ, কোন শব্দ, কত জোরে, আর রাতে চুপ থাকার সময়।", en: "Profile → 🔔 Message sound: on/off, which sound, how loud, and quiet hours at night." }, link: go("/profile", "প্রোফাইলে যাও", "Open Profile") },
  { id: "tutor", words: ["ai", "টিউটর", "tutor", "বুঝি না", "bujhi na", "bujhina", "অংক", "ongko", "math", "explain", "বুঝাও", "bujhao"], label: { bn: "AI টিউটর", en: "AI tutor" },
    say: { bn: "পড়ার যেকোনো প্রশ্ন AI টিউটররে করো (নিচে মাঝখানের চায়ের কাপ)। ধাপে ধাপে বুঝায়, লজ্জা পাওয়ার কিছু নাই। পড়ার জিনিস ওর কাছে, বাকি সব আমার কাছে!", en: "Ask the AI tutor any study question (the tea cup in the middle at the bottom). It explains step by step. Study goes to it; everything else, to me!" }, link: go("/ai", "AI টিউটরে যাও", "Open the AI tutor") },
  { id: "planner", words: ["planner", "প্ল্যানার", "plan", "exam date", "পরীক্ষার তারিখ", "routine", "রুটিন", "task", "কাজের লিস্ট"], label: { bn: "পড়ার প্ল্যানার", en: "Study planner" },
    say: { bn: "প্ল্যানারে পরীক্ষার তারিখ আর কাজ লিখা রাখো। পরীক্ষার আগের দিন আমি মনে করায় দিমু।", en: "Put exam dates and tasks in the planner. I'll remind you the day before an exam." }, link: go("/practice/plan", "প্ল্যানার খোলো", "Open the planner") },
  { id: "focus", words: ["study mode", "স্টাডি মোড", "focus", "ফোকাস", "timer", "টাইমার", "pomodoro", "mon bose na", "মন বসে না"], label: { bn: "স্টাডি মোড", en: "Study Mode" },
    say: { bn: "স্টাডি মোডে ২৫ মিনিটের টাইমার চালু কইরা পড়ো, তারপর ৫ মিনিট বিরতি। শেষ করলে চা-পয়েন্টও পাবা।", en: "Study Mode runs a 25-minute timer, then a 5-minute break. You earn cha points for finishing." }, link: go("/practice/focus", "স্টাডি মোড খোলো", "Open Study Mode") },
  { id: "cards", words: ["flashcard", "ফ্ল্যাশকার্ড", "mcq", "এমসিকিউ", "quiz", "কুইজ", "test", "টেস্ট"], label: { bn: "ফ্ল্যাশকার্ড ও MCQ", en: "Flashcards & MCQ" },
    say: { bn: "পড়া ট্যাবে ফ্ল্যাশকার্ড আর MCQ টেস্ট আছে, তোমার ক্লাস অনুযায়ী।", en: "The Study tab has flashcards and MCQ tests for your class." }, link: go("/practice", "পড়া ট্যাবে যাও", "Open Study") },
  { id: "syllabus", words: ["syllabus", "সিলেবাস", "chapter", "অধ্যায়", "class", "ক্লাস", "group change", "বিভাগ"], label: { bn: "ক্লাস ও সিলেবাস", en: "Class & syllabus" },
    say: { bn: "পড়া → 'আমার ক্লাস ও সিলেবাস'-এ অধ্যায় ধইরা পড়া আর প্রশ্ন। ক্লাস বা বিভাগ বদলাইতে প্রোফাইলে 'আমার ক্লাস'।", en: "Study → My class & syllabus has chapters and questions. Change your class or group on Profile → My class." }, link: go("/practice/syllabus", "সিলেবাস খোলো", "Open syllabus") },
  { id: "profile", words: ["profile", "প্রোফাইল", "name", "নাম বদ", "nam bodl", "photo", "ছবি", "bio", "status", "স্ট্যাটাস"], label: { bn: "প্রোফাইল", en: "Profile" },
    say: { bn: "প্রোফাইলে নাম, ইমোজি ছবি, স্ট্যাটাস, নিজের কথা, পছন্দের জিনিস সব বদলাইতে পারো। উপরের ডানদিকের গোল বোতামে প্রোফাইল আর লগআউট।", en: "On Profile you can change your name, emoji picture, status, bio and interests. The round button at the top right has Profile and Log out." }, link: go("/profile", "প্রোফাইলে যাও", "Open Profile") },
  { id: "language", words: ["language", "ভাষা", "english", "ইংরেজি", "bangla", "বাংলা"], label: { bn: "ভাষা বদলানো", en: "Change language" },
    say: { bn: "উপরে 'EN' / 'বাং' বোতাম চাপলেই পুরা অ্যাপ ইংরেজি বা বাংলায়।", en: "Tap the 'EN' / 'বাং' button at the top to switch the whole app." } },
  { id: "results", words: ["result", "ফলাফল", "রেজাল্ট", "marks", "নম্বর", "fee", "বেতন", "attendance", "হাজিরা"], label: { bn: "ফলাফল, বেতন, হাজিরা", en: "Results, fees, attendance" },
    say: { bn: "শিক্ষক পাঠাইলে তোমার নিজের ফলাফল আর বেতনের হিসাব 'আমার ফলাফল ও বেতন'-এ থাকে। অন্য কেউ তোমারটা দেখে না।", en: "When your teacher sends them, your own results and fees are in 'My results & fees'. Nobody else sees yours." }, link: go("/practice/results", "খোলো", "Open") },
  { id: "homework", words: ["homework", "হোমওয়ার্ক", "বাড়ির কাজ", "barir kaj", "assignment"], label: { bn: "হোমওয়ার্ক", en: "Homework" },
    say: { bn: "শিক্ষকের দেওয়া হোমওয়ার্ক দেখো আর ছবি তুইলা জমা দাও।", en: "See homework from your teacher and hand it in with a photo." }, link: go("/practice/homework", "হোমওয়ার্ক খোলো", "Open homework") },
  { id: "notes", words: ["note", "নোট"], label: { bn: "নোট", en: "Notes" },
    say: { bn: "নোট ট্যাবে নিজের নোট, শিক্ষকদের শেয়ার করা নোট আর আমার বক্স।", en: "The Notes tab has your notes, notes shared by teachers, and My boxes." }, link: go("/notes", "নোট খোলো", "Open Notes") },
  { id: "mention", words: ["@ai", "@মামা", "@mama", "mention", "ডাকব", "dakbo", "call mama", "গ্রুপে মামা"], label: { bn: "গ্রুপে @মামা / @AI", en: "@mama / @AI in groups" },
    say: { bn: "বন্ধুদের গ্রুপে '@মামা চা', '@মামা প্রশ্ন', '@মামা কৌতুক' বা '@মামা কে কে আসবা' লিখো, আমি হাজির! আর পড়ার প্রশ্ন হইলে '@AI' লিখো।", en: "In a friends group write '@mama tea', '@mama question', '@mama joke' or '@mama who's coming' and I'll be there! For study questions write '@AI'." } },
  { id: "delete", words: ["delete", "মুছ", "much", "remove message", "unsend"], label: { bn: "মেসেজ মুছা", en: "Delete a message" },
    say: { bn: "নিজের মেসেজের ⌄ চাপো, 'মুছে দাও' পাবা।", en: "Tap ⌄ on your own message and choose Delete." } },
  { id: "khata", words: ["udhar", "ধার", "বাকি", "baki", "khata", "খাতা", "owe", "debt", "পাওনা", "paona"], label: { bn: "ধার-বাকি খাতা", en: "Udhar book" },
    say: { bn: "ধার-বাকি খাতায় বন্ধুদের সাথে চা-সিঙ্গারার হিসাব রাখো (টাকা না!)। 'সে আমারে দিবে' লিখলে সে হ্যাঁ বললে খাতায় ওঠে। পাইলে '✓ পাইছি' চাপো, কালির দাগে কাইটা যাবে।", en: "Keep track of who owes whom a tea or a singara (never money!). 'They owe me' goes in once they say yes. Tap '✓ Got it' when you get it and it's crossed out." }, link: go("/khata", "খাতা খোলো", "Open the book") },
  { id: "sky", words: ["sky", "আকাশ", "akash", "sunset", "সূর্যাস্ত", "sky photo"], label: { bn: "আকাশ দেখো", en: "Same Sky" },
    say: { bn: "যেকোনো সময় নিজের আকাশের ছবি দাও (দিনে ৫টা)। সারা দেশের আকাশ এক ফিডে, কারো নাম ছাড়া, শুধু বিভাগ দেখায়। ❤️ দিয়া ভালো লাগা জানাও। শুধু আকাশের ছবি চলে, মামা নিজেই দেখে নেয়।", en: "Share a photo of your sky any time (5 a day). One feed of skies from the whole country, no names, just the division. Tap ❤️ to like. Only sky photos go in: I check them first." }, link: go("/sky", "আকাশ দেখো", "Open Same Sky") },
  { id: "mamaoff", words: ["mama bondho", "মামা বন্ধ", "turn off mama", "mama off", "চুপ থাকো", "chup thako"], label: { bn: "মামারে চুপ করানো", en: "Quiet Mama" },
    say: { bn: "ঠিক আছে মামা, মন খারাপ করি নাই! প্রোফাইলে 'টং-এর মামা' থেকে চ্যাটের উপরের কার্ডটা বন্ধ করতে পারো। এই চ্যাটে আমি সবসময় থাকমু।", en: "No hard feelings! Turn off my card above your chats on Profile → Mama at the stall. I'll still be here in this chat." }, link: go("/profile", "প্রোফাইলে যাও", "Open Profile") },
];
export const topicChips = (): MamaChip[] => TOPICS.filter((t) => t.id !== "mamaoff").map((t) => ({ label: t.label, value: `help:${t.id}` }));

// ---------- reminders ----------
const REMIND = ["remind", "reminder", "রিমাইন্ডার", "mone kor", "mone koria", "mone koraio", "mone koraiyo", "mone koriye", "mone koraba", "মনে কর", "মনে করি", "মনে করা", "alarm", "এলার্ম", "অ্যালার্ম"];
const FILLER = /\b(amake|amare|me|to|je|ke|please|plz|pls|dio|diyo|diba|deo|dao|at|in|on|ta|tay|e|er|por|pore|after|the|a|ar|o)\b|আমাকে|আমারে|যে|দিও|দিয়ো|দিবা|দাও|প্লিজ|পরে|টায়|টা/g;

/** "kal sokal 8tay" → a time. `true` in .found when some time was named. */
export function parseWhen(raw: string, now = new Date()): { at: number | null; rest: string } {
  let t = norm(raw);
  let at: Date | null = null;
  const cut = (re: RegExp) => { t = t.replace(re, " "); };
  // "in 30 minutes", "1 ghonta pore", "আধা ঘণ্টা"
  const half = /(adha|আধা|half an?) ?(ghonta|ঘণ্টা|ঘন্টা|hour)/;
  const mins = /(\d+) ?(minutes|minute|mins|mint|min|মিনিট)/;
  const hours = /(\d+(?:\.\d)?) ?(hours|hour|hrs|hr|ghonta|ঘণ্টা|ঘন্টা)/;
  if (half.test(t)) { at = new Date(now.getTime() + 30 * 60_000); cut(half); }
  else if (mins.test(t)) { at = new Date(now.getTime() + Number(t.match(mins)![1]) * 60_000); cut(mins); }
  else if (hours.test(t)) { at = new Date(now.getTime() + Number(t.match(hours)![1]) * 3_600_000); cut(hours); }
  if (!at) {
    let day = 0;
    if (/porshu|পরশু|day after/.test(t)) { day = 2; cut(/porshu|পরশু|day after tomorrow|day after/); }
    else if (/\b(kal|kalke|tomorrow)\b|কাল|কালকে|আগামীকাল/.test(t)) { day = 1; cut(/\b(kal|kalke|tomorrow)\b|আগামীকাল|কালকে|কাল/); }
    cut(/\b(aj|aaj|ajke|today|tonight)\b|আজকে|আজ/);
    const period = /sokal|সকাল|morning|bhor|ভোর/.test(t) ? "am" : /dupur|দুপুর|noon/.test(t) ? "noon" : /bikal|bikel|বিকাল|বিকেল|afternoon/.test(t) ? "pm" : /sondha|shondha|সন্ধ্যা|evening/.test(t) ? "pm" : /\brat\b|raat|রাত|night|tonight/.test(raw.toLowerCase()) ? "night" : "";
    cut(/sokal|সকাল|morning|bhor|ভোর|dupur|দুপুর|noon|bikal|bikel|বিকাল|বিকেল|afternoon|sondha|shondha|সন্ধ্যা|evening|\brat\b|raat|রাত|night/);
    const clock = /(\d{1,2})(?:[:.](\d{2}))? ?(a\.?m\.?|p\.?m\.?)?(?= ?(ta|tay|tai|টা|টায়|baje|বাজে|o'?clock)|\b| ?(a\.?m|p\.?m))/;
    const m = t.match(clock);
    if (m && Number(m[1]) <= 23) {
      let h = Number(m[1]); const mi = Number(m[2] ?? 0); const ap = (m[3] ?? "").replace(/\./g, "");
      cut(clock); cut(/\b(ta|tay|tai|baje|o'?clock)\b|টায়|টা|বাজে/);
      if (ap === "pm" && h < 12) h += 12; else if (ap === "am" && h === 12) h = 0;
      else if (!ap && h <= 12) {
        if (period === "pm" || (period === "night" && h >= 6 && h < 12)) h = h === 12 ? 12 : h + 12;
        else if (period === "noon") h = h < 6 ? h + 12 : h;
        else if (period === "night" && h === 12) h = 0;
        else if (!period) {
          // no "am/pm": the next time that clock time comes round (8 → 8 am if it's early, else 8 pm)
          const base = new Date(now); base.setDate(base.getDate() + day); base.setHours(h, mi, 0, 0);
          if (day === 0 && base <= now && h < 12) h += 12;
          else if (day > 0 && h < 7) h += 12;
        }
      }
      at = new Date(now); at.setDate(at.getDate() + day); at.setHours(h, mi, 0, 0);
      if (day === 0 && at <= now) at.setDate(at.getDate() + 1);
    } else if (day || period) {
      at = new Date(now); at.setDate(at.getDate() + day);
      at.setHours(period === "night" ? 21 : period === "pm" ? 17 : period === "noon" ? 13 : 9, 0, 0, 0);
      if (at <= now) at.setDate(at.getDate() + 1);
    }
  }
  return { at: at ? at.getTime() : null, rest: t };
}

/** What to remind about, after taking out the time and the asking words. */
function remindWhat(rest: string): string {
  let t = rest;
  // whole asking words, with their endings: "mone koraio", "মনে করাইয়ো", "reminder"
  t = t.replace(/mone ko\w*|mone rakh\w*|মনে ক\S*|মনে রাখ\S*|remind\w*|রিমাইন্ডার\S*|alarm\w*|এলার্ম\S*|অ্যালার্ম\S*/g, " ");
  t = t.replace(FILLER, " ").replace(/[,.!?।]+/g, " ").replace(/\s+/g, " ").trim();
  return t.length >= 2 ? t : "";
}

export const whenText = (at: number, bn: boolean, now = Date.now()) => {
  const d = new Date(at), today = new Date(now);
  const sameDay = (a: Date, b: Date) => a.toDateString() === b.toDateString();
  const tomorrow = new Date(now + 86_400_000);
  const h = d.getHours(), m = String(d.getMinutes()).padStart(2, "0");
  const h12 = ((h + 11) % 12) + 1;
  const part = bn ? (h < 5 ? "রাত" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত") : h < 12 ? "am" : "pm";
  const day = sameDay(d, today) ? (bn ? "আজ" : "today") : sameDay(d, tomorrow) ? (bn ? "কাল" : "tomorrow") : d.toLocaleDateString(bn ? "bn-BD" : "en-GB", { day: "numeric", month: "long" });
  const clock = bn ? `${part} ${h12}:${m}` : `${h12}:${m} ${part}`;
  const s = bn ? `${day} ${clock}` : `${day} at ${clock}`;
  return bn ? s.replace(/\d/g, (x) => BN_DIGITS[Number(x)]) : s;
};

// ---------- the reply ----------
const DANGER = ["bachte chai na", "bachte chaina", "বাঁচতে চাই না", "বাচতে চাই না", "মরে যেতে", "মরতে চাই", "more jete", "morte chai", "suicide", "আত্মহত্যা", "attohotta", "kill myself", "nijeke sesh", "নিজেকে শেষ", "want to die", "end my life", "শেষ করে দিব"];
const SAFETY = ["bully", "harass", "disturb", "birokto", "বিরক্ত", "jalay", "jalai", "জ্বালা", "blackmail", "ব্ল্যাকমেইল", "threat", "হুমকি", "humki", "nude", "ছবি চায়", "chobi chay", "pic chay", "stalk", "kharap kotha", "খারাপ কথা", "gali", "গালি", "উত্যক্ত", "teasing", "tease", "bothering", "bother", "ভয় দেখা", "bhoy dekha"];
const MOOD = ["mon kharap", "মন খারাপ", "sad", "upset", "একা", "eka lage", "lonely", "tension", "টেনশন", "stress", "depress", "kanna", "কান্না", "ভালো লাগে না", "bhalo lage na", "bhalo lagena", "কষ্ট", "kosto", "hopeless"];
const WHO = ["ke tumi", "কে তুমি", "who are you", "ki korte paro", "কী করতে পারো", "কি করতে পারো", "what can you do", "help", "সাহায্য", "menu", "মেনু"];
const CHECKIN = ["ajker proshno", "আজকের প্রশ্ন", "question", "প্রশ্ন কর", "check in", "চেক ইন"];
const LIST = ["amar reminder", "আমার রিমাইন্ডার", "reminder dekhao", "রিমাইন্ডার দেখাও", "my reminders", "reminders", "রিমাইন্ডারগুলা"];

const WHEN_CHIPS: MamaChip[] = [
  { label: { bn: "১ ঘণ্টা পরে", en: "In 1 hour" }, value: "time:60" },
  { label: { bn: "আজ রাত ৯টায়", en: "Tonight 9 pm" }, value: "time:tonight" },
  { label: { bn: "কাল সকাল ৮টায়", en: "Tomorrow 8 am" }, value: "time:tomorrow" },
];

/** Mama's answer to something the student typed. */
export function mamaReply(input: string, ctx: { reminders: Reminder[]; pending?: string | null; name?: string; now?: Date }): MamaAnswer {
  const now = ctx.now ?? new Date();
  const t = norm(input);
  const name = ctx.name?.split(" ")[0] ?? "";
  if (has(t, DANGER)) return {
    say: { bn: "মামা, তুমি এই কথা আমারে বলছো, এইটা অনেক সাহসের কাজ। তুমি একা না। এখনই কাছের কোনো বড় মানুষ, বাসার কেউ বা বিশ্বাসী বন্ধুর সাথে কথা বলো। কান পেতে রই-তে ফোন দাও: 09612 119911। এখনই বিপদ মনে হইলে 999-এ ফোন দাও।", en: "Thank you for telling me; that took courage. You're not alone. Please talk to an adult you trust, someone at home or a close friend right now. Call Kaan Pete Roi: 09612 119911. If you're in danger right now, call 999." },
    chips: [{ label: { bn: "একটু কথা বলি", en: "Talk a little" }, value: "talk" }],
  };
  if (has(t, SAFETY)) return safetyAnswer();
  // reminders
  if (has(t, LIST)) return listAnswer(ctx.reminders, now);
  if (has(t, REMIND) || (ctx.pending !== undefined && ctx.pending !== null && parseWhen(input, now).at)) {
    const { at, rest } = parseWhen(input, now);
    const what = remindWhat(rest) || ctx.pending || "";
    if (!at) return { say: { bn: what ? `"${what}" কখন মনে করামু, মামা?` : "কী মনে করামু আর কখন? যেমন: 'রাত ৮টায় রাফিরে ফোন দিতে মনে করাইয়ো'।", en: what ? `When should I remind you about "${what}"?` : "What should I remind you about, and when? E.g. 'remind me to call Rafi at 8 pm'." }, chips: what ? WHEN_CHIPS : undefined, pending: what || null };
    return remindAnswer(what, at, now);
  }
  if (has(t, MOOD)) return {
    say: { bn: `কী হইছে ${name ? name + ", " : ""}মামা? মন খারাপ হইলে চাইপা রাইখো না। কাছের কারো সাথে কথা বলো, বা এখানে আমারে বলো। একটু হাঁটো, এক গ্লাস পানি খাও, তারপর দেখো একটু হালকা লাগে কি না।`, en: `What's wrong${name ? ", " + name : ""}? Don't keep it bottled up. Talk to someone close, or tell me here. Take a short walk and a glass of water, and see if it feels a little lighter.` },
    care: true, chips: [{ label: { bn: "একটা কৌতুক শুনাও", en: "Tell me a joke" }, value: "joke" }, ...MENU.slice(0, 1)],
  };
  if (has(t, CHECKIN)) return { say: { bn: "এই নাও আজকের প্রশ্ন:", en: "Here's today's question:" }, checkIn: true };
  if (has(t, WHO)) return { say: { bn: "আমি টং-এর মামা। তোমার নিজের সহকারী: অ্যাপের সব কিছু শিখায় দেই, মনে করায় দেই, রোজ খোঁজ নেই, গল্প করি, আর বিপদে পাশে থাকি। আমাদের কথা শুধু তুমি দেখো।", en: "I'm Mama from the stall, your own assistant: I explain the app, remind you of things, check in every day, chat with you and stand by you if anything's wrong. Only you see our chat." }, chips: MENU };
  // app help ("how do I…", "where is…") or everyday talk: whichever matches more strongly
  const best = TOPICS.map((tp) => ({ tp, n: tp.words.filter((w) => hit(t, w)).length })).sort((a, b) => b.n - a.n)[0];
  const talk = smallTalk(input, { name, now });
  const asksHow = has(t, ["kivabe", "kibhabe", "কিভাবে", "কীভাবে", "kothay", "কোথায়", "how do i", "how to", "how can i", "where is", "where do i", "korbo kivabe", "kemne", "কেমনে"]);
  const topicWins = best.n > 0 && (asksHow ? talk.score <= best.n + 1 : talk.score < best.n);
  if (topicWins) return topicAnswer(best.tp.id)!;
  if (talk.score > 0 && talk.say) {
    if (talk.id === "riddle") return riddleAsk();
    return { say: talk.say, chips: talk.chips, link: talk.link, care: talk.id === "lonely2" ? false : undefined };
  }
  if (best.n > 0) return topicAnswer(best.tp.id)!;
  return { say: { bn: "এইটা ঠিক বুঝি নাই, মামা। আমি এখনো শিখতেছি। আমারে জিজ্ঞাসা করতে পারো: কেমন আছো, কয়টা বাজে, একটা কৌতুক বা ধাঁধা, বাংলাদেশের মজার তথ্য, ছোট হিসাব (১২ গুণ ৫), বা অ্যাপের যেকোনো কিছু।", en: "I didn't quite get that. I'm still learning. You can ask me: how are you, what time is it, a joke or a riddle, a fun fact about Bangladesh, a small sum (12 x 5), or anything about the app." }, chips: MENU };
}

let jokeN = Math.floor(Math.random() * 100);
const JOKE = (): Bi => {
  const list: Bi[] = [
    { bn: "শিক্ষক: 'হোমওয়ার্ক কই?' ছাত্র: 'স্যার, ওয়াইফাই ছিল না, ক্লাউডে আটকায় গেছে।' 😄", en: "Teacher: 'Where's your homework?' Student: 'No Wi-Fi, sir, it's stuck in the cloud.' 😄" },
    { bn: "আমার কেটলি আর আমি একই রকম: সকালে গরম, রাতে ঠান্ডা, হা হা! ☕", en: "My kettle and I are alike: hot in the morning, cold at night, ha! ☕" },
    { bn: "এলার্ম: ৬টা, ৬:০৫, ৬:১০... ঘুম: আমি জিতছি। ⏰", en: "Alarm: 6:00, 6:05, 6:10... Sleep: I win. ⏰" },
    { bn: "মা: 'ফোনটা রাখো।' আমি রাখলাম... টেবিলে, চোখের সামনে। 📱", en: "Mum: 'Put the phone down.' I did... on the table, right in front of me. 📱" },
    { bn: "রিকশাওয়ালা মামা: 'কই যাইবেন?' আমি: 'জীবনে কোথায় যাবো, এখনো জানি না।' 😄", en: "Rickshaw driver: 'Where to?' Me: 'In life? Still figuring it out.' 😄" },
    { bn: "গ্রুপ প্রজেক্ট: একজন কাজ করে, বাকিরা বলে 'ভাই, তুই তো পারবি'। 😄", en: "Group project: one person works, the rest say 'you've got this, bro'. 😄" },
  ];
  return list[jokeN++ % list.length];
};

/** Mama asks a riddle; the button shows the answer. */
function riddleAsk(): MamaAnswer {
  const { i, q } = nextRiddle();
  return { say: { bn: `🧩 ধাঁধা: ${q.bn}`, en: `🧩 Riddle: ${q.en}` }, chips: [{ label: { bn: "উত্তর বলো", en: "Tell me" }, value: `riddle:${i}` }] };
}

export function topicAnswer(id: string): MamaAnswer | undefined {
  const tp = TOPICS.find((x) => x.id === id);
  return tp && { say: tp.say, link: tp.link, chips: [{ label: { bn: "আরো কিছু জানতে চাই", en: "Something else" }, value: "help" }] };
}

export function safetyAnswer(): MamaAnswer {
  return {
    say: { bn: "শুইনা খারাপ লাগলো, মামা। তোমার দোষ না। এইগুলা করো:\n1) তার মেসেজের ⌄ চাপো → 'ব্লক করো', আর 'রিপোর্ট' দাও। সে জানবে না কে করছে।\n2) কোনো ছবি বা ব্যক্তিগত তথ্য পাঠাইও না, ভয় দেখাইলেও না।\n3) স্ক্রিনশট রাইখা দাও।\n4) বাসার বা বিশ্বাসী কোনো বড় মানুষরে জানাও।\nহুমকি দিলে বা বিপদ মনে হইলে 999-এ ফোন দাও। আমি কাউরে কিছু বলমু না।", en: "I'm sorry this is happening; it's not your fault. Do this:\n1) Tap ⌄ on their message → Block, and Report. They won't know who did it.\n2) Never send photos or personal details, even if they threaten you.\n3) Keep screenshots.\n4) Tell an adult you trust at home.\nIf they threaten you or you feel in danger, call 999. I won't tell anyone about this." },
    care: true,
  };
}

export function listAnswer(reminders: Reminder[], now = new Date()): MamaAnswer {
  const up = reminders.filter((r) => !r.done && r.at > now.getTime() - 60_000).sort((a, b) => a.at - b.at);
  if (!up.length) return { say: { bn: "এখন কোনো রিমাইন্ডার নাই। বলো, কী মনে করামু?", en: "No reminders right now. What should I remind you about?" }, chips: [MENU[1]] };
  return {
    say: { bn: "তোমার রিমাইন্ডারগুলা:\n" + up.map((r) => `⏰ ${whenText(r.at, true, now.getTime())}: ${r.text}`).join("\n"), en: "Your reminders:\n" + up.map((r) => `⏰ ${whenText(r.at, false, now.getTime())}: ${r.text}`).join("\n") },
    chips: up.slice(0, 4).map((r) => ({ label: { bn: `✕ বাদ দাও: ${r.text.slice(0, 18)}`, en: `✕ Cancel: ${r.text.slice(0, 18)}` }, value: `cancel:${r.id}` })),
  };
}

export function remindAnswer(what: string, at: number, now = new Date()): MamaAnswer {
  const text = what || "";
  return {
    say: { bn: `ঠিক আছে! ${whenText(at, true, now.getTime())}-এ মনে করামু${text ? `: "${text}"` : ""}। ⏰ (অ্যাপ খোলা থাকলে তখনই, না থাকলে পরের বার খুললেই বলমু।)`, en: `Done! I'll remind you ${whenText(at, false, now.getTime())}${text ? `: "${text}"` : ""}. ⏰ (Right then if the app is open, otherwise as soon as you open it.)` },
    remind: { text: text || "…", at }, pending: null,
    chips: [{ label: { bn: "📋 আমার রিমাইন্ডার", en: "📋 My reminders" }, value: "rem:list" }],
  };
}

/** A tap on one of Mama's buttons. */
export function mamaChip(value: string, ctx: { reminders: Reminder[]; pending?: string | null; now?: Date }): MamaAnswer {
  const now = ctx.now ?? new Date();
  if (value === "help") return { say: { bn: "কোনটা নিয়া জানতে চাও?", en: "What would you like to know about?" }, chips: topicChips() };
  if (value.startsWith("help:")) return topicAnswer(value.slice(5)) ?? { say: { bn: "হুম।", en: "Hmm." } };
  if (value === "rem") return { say: { bn: "কী মনে করামু আর কখন? লিখো, যেমন: 'রাত ৮টায় রাফিরে ফোন দিতে মনে করাইয়ো' বা 'remind me to study in 30 minutes'।", en: "What and when? Type e.g. 'remind me to study in 30 minutes' or 'kal sokal 8tay mone koraio'." } };
  if (value === "rem:list") return listAnswer(ctx.reminders, now);
  if (value.startsWith("cancel:")) return { say: { bn: "বাদ দিলাম। ✓", en: "Cancelled. ✓" }, cancel: value.slice(7) };
  if (value.startsWith("time:")) {
    const v = value.slice(5); const d = new Date(now);
    if (v === "tonight") { d.setHours(21, 0, 0, 0); if (d <= now) d.setDate(d.getDate() + 1); }
    else if (v === "tomorrow") { d.setDate(d.getDate() + 1); d.setHours(8, 0, 0, 0); }
    else d.setTime(now.getTime() + Number(v) * 60_000);
    return remindAnswer(ctx.pending ?? "", d.getTime(), now);
  }
  if (value === "q") return { say: { bn: "এই নাও আজকের প্রশ্ন:", en: "Here's today's question:" }, checkIn: true };
  if (value === "safety") return safetyAnswer();
  if (value === "joke") { const j = smallTalk("joke", { name: "", now }); return { say: j.say ?? JOKE(), chips: [{ label: { bn: "আরেকটা!", en: "Another!" }, value: "joke" }] }; }
  if (value === "riddle") return riddleAsk();
  if (value.startsWith("riddle:")) { const r = RIDDLES[Number(value.slice(7))]; return r ? { say: r.a, chips: [{ label: { bn: "🧩 আরেকটা ধাঁধা", en: "🧩 Another riddle" }, value: "riddle" }] } : riddleAsk(); }
  if (value.startsWith("say:")) return mamaReply(value.slice(4), { reminders: ctx.reminders, pending: ctx.pending, now });
  if (value === "talk") return { say: { bn: "আমি আছি, মামা। যা মনে আসে লিখো। আর মনে রাইখো, একজন মানুষের সাথে কথা বলা সবচেয়ে বেশি কাজে দেয়: কান পেতে রই 09612 119911।", en: "I'm here. Write whatever comes to mind. And remember, talking to a person helps most: Kaan Pete Roi 09612 119911." } };
  return { say: { bn: "কী লাগবে বলো:", en: "What do you need?" }, chips: MENU };
}

export const CARE_LINE: Bi = { bn: "মন বেশি খারাপ থাকলে কান পেতে রই-তে ফোন দিতে পারো: 09612 119911। বিপদে 999।", en: "If it's a lot to carry, call Kaan Pete Roi: 09612 119911. In danger: 999." };
