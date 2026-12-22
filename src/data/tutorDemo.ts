// Sample AI tutor replies for the demo. They follow the tutor rules
// (docs/ai-tutor/SYSTEM_PROMPT.md): reply in the student's language, Banglish
// gets Bangla script, problems get a first step plus button codes, concepts
// get an explanation and a check question. The real tutor runs on the server later.

const banglishWords = /\b(ami|tumi|ki|keno|kivabe|bujhi|bujhina|na|ta|er|ekta|korte|parchi|dao|bolo|hoy)\b/i;

export function replyLanguage(text: string): "bn" | "en" {
  if (/[\u0980-\u09FF]/.test(text)) return "bn";
  return banglishWords.test(text) ? "bn" : "en";
}

const looksLikeProblem = (t: string) => /[0-9০-৯].*[=+\-×÷*/^²]|[=]|solve|find|নির্ণয়|সমাধান|কত/i.test(t);

export function demoTutorReply(text: string, chip?: string): string {
  const bn = replyLanguage(text) === "bn";

  if (chip === "hint")
    return bn
      ? "হিন্ট: যা জানা আছে সেগুলো আগে লিখে ফেলো, তারপর ভাবো কোন সূত্রে এগুলো একসাথে আছে। এবার আরেকবার চেষ্টা করো!\n[[chips: try | full_solution]]"
      : "Hint: write down what you already know first, then think which formula connects them. Give it another go!\n[[chips: try | full_solution]]";
  if (chip === "full_solution")
    return bn
      ? "ঠিক আছে, পুরো সমাধান দেখাই। (ডেমো: আসল টিউটর এখানে ধাপে ধাপে পুরো সমাধান দেবে, তারপর একটা অনুশীলনের প্রশ্ন।)\n[[chips: ask_classmate | ask_teacher]]"
      : "Okay, here's the full solution. (Demo: the real tutor gives every step here, then one practice question.)\n[[chips: ask_classmate | ask_teacher]]";
  if (chip === "try")
    return bn ? "দারুণ! উত্তরটা লিখে পাঠাও, আমি দেখে দেব।" : "Great! Send me your answer and I'll check it.";
  if (chip === "more_detail")
    return bn
      ? "(ডেমো: আসল টিউটর এখানে আরও উদাহরণ আর বিশেষ ক্ষেত্রগুলো বুঝিয়ে দেবে।)"
      : "(Demo: the real tutor adds more examples and special cases here.)";

  if (looksLikeProblem(text))
    return bn
      ? "এটা একটা সমাধান করার মতো অংক। প্রথম ধাপ: প্রশ্নে যা দেওয়া আছে আর যা বের করতে হবে, আলাদা করে লেখো। তারপর কোন সূত্র লাগবে ভাবো।\n\nপরের ধাপটা তুমি চেষ্টা করবে?\n[[chips: try | hint | full_solution]]"
      : "This is a problem to solve. First step: write down what's given and what you need to find. Then think which formula links them.\n\nWant to try the next step?\n[[chips: try | hint | full_solution]]";

  return bn
    ? "ভালো প্রশ্ন! ধারণাটা আগে সহজ করে বুঝি, তারপর একটা উদাহরণ দেখি। (ডেমো: আসল টিউটর এখানে তোমার ক্লাসের বই অনুযায়ী ব্যাখ্যা দেবে, আর শেয়ার করা নোট থেকে উৎস দেখাবে।)\n\nযাচাই প্রশ্ন: নিজের ভাষায় এক লাইনে বলো তো, ধারণাটা কী?\n[[chips: more_detail]]"
    : "Good question! Let's understand the idea simply first, then look at an example. (Demo: the real tutor explains this at your class level and cites shared notes.)\n\nCheck: can you say the idea in one line, in your own words?\n[[chips: more_detail]]";
}

/** Splits a tutor reply into text and button codes ([[chips: a | b]]); drops [[safety_flag]] from view. */
export function parseTutorReply(reply: string): { text: string; chips: string[]; safety: boolean } {
  const chips: string[] = [];
  let safety = false;
  const text = reply
    .replace(/\[\[chips:([^\]]*)\]\]/g, (_, list: string) => {
      chips.push(...list.split("|").map((c) => c.trim()).filter(Boolean));
      return "";
    })
    .replace(/\[\[safety_flag\]\]/g, () => {
      safety = true;
      return "";
    })
    .trim();
  return { text, chips, safety };
}

/** Puts the student's class at the top of a reply, so the tutor answers at that level. */
export function forClass(reply: string, classLabel: string, question: string): string {
  if (!classLabel) return reply;
  return (replyLanguage(question) === "bn" ? `(${classLabel} অনুযায়ী)\n` : `(For ${classLabel})\n`) + reply;
}
