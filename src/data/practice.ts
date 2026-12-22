// Starter flashcards and MCQs for SSC-level practice. Written for the demo:
// a subject teacher should check them before real students rely on them.
import type { Bi, SubjectId } from "./types";
import { BANK, MULTI_OPTIONS } from "./bank";
import { subjectOf } from "./syllabus";

export interface Card {
  id: string;
  subject: SubjectId;
  front: string | Bi;
  back: string | Bi;
  box: number; // Leitner box: higher means better known
  due: string; // local date, YYYY-MM-DD
  level?: string; // class; untagged = Class 9–10
}

/** Days until a card returns, by box. */
export const GAPS = [0, 1, 3, 7, 14, 30];

export const pad = (n: number) => String(n).padStart(2, "0");
/** Local calendar date (never UTC, which would flip the day at 6 am in Dhaka). */
export const dayKey = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export function addDays(key: string, n: number) {
  const [y, m, d] = key.split("-").map(Number);
  return dayKey(new Date(y, m - 1, d + n));
}
export function daysUntil(key: string, from = dayKey()) {
  const at = (k: string) => { const [y, m, d] = k.split("-").map(Number); return Date.UTC(y, m - 1, d); };
  return Math.round((at(key) - at(from)) / 86_400_000);
}

const c = (id: string, subject: SubjectId, front: string | Bi, back: string | Bi): Card => ({ id, subject, front, back, box: 0, due: "2000-01-01" });
export const starterCards: Card[] = [
  c("s1", "physics", { bn: "নিউটনের দ্বিতীয় সূত্রের সমীকরণ?", en: "Newton's second law as an equation?" }, "F = ma"),
  c("s2", "physics", { bn: "কাজের SI একক কী?", en: "SI unit of work?" }, { bn: "জুল (J)। 1 J = 1 N·m", en: "Joule (J). 1 J = 1 N·m" }),
  c("s3", "physics", { bn: "বেগ আর দ্রুতির পার্থক্য কী?", en: "How is velocity different from speed?" }, { bn: "বেগের দিক আছে, তাই ভেক্টর। দ্রুতির শুধু মান আছে, তাই স্কেলার।", en: "Velocity has a direction, so it is a vector. Speed has only size, so it is a scalar." }),
  c("s4", "chemistry", { bn: "পারমাণবিক সংখ্যা কী বোঝায়?", en: "What does the atomic number tell you?" }, { bn: "নিউক্লিয়াসে প্রোটনের সংখ্যা", en: "The number of protons in the nucleus" }),
  c("s5", "chemistry", { bn: "অ্যাভোগেড্রো সংখ্যা কত?", en: "What is Avogadro's number?" }, { bn: "6.02 × 10²³ (প্রতি মোলে কণার সংখ্যা)", en: "6.02 × 10²³ (particles in one mole)" }),
  c("s6", "math", "(a − b)² = ?", "a² − 2ab + b²"),
  c("s7", "math", { bn: "ax² + bx + c = 0 এর সমাধানের সূত্র?", en: "Formula for the roots of ax² + bx + c = 0?" }, "x = (−b ± √(b² − 4ac)) / 2a"),
  c("s8", "math", "sin²θ + cos²θ = ?", "1"),
  c("s9", "biology", { bn: "মাইটোসিসে একটি কোষ থেকে কয়টি কোষ হয়?", en: "How many cells does one cell make in mitosis?" }, { bn: "২টি, মাতৃকোষের মতোই ক্রোমোজোম সংখ্যা", en: "2, with the same chromosome number as the parent cell" }),
  c("s10", "ict", { bn: "1 বাইট = কত বিট?", en: "1 byte = how many bits?" }, { bn: "8 বিট", en: "8 bits" }),
];

export interface Question { id: string; subject: SubjectId; q: string | Bi; options: (string | Bi)[]; why: string | Bi; level?: string } // options[0] is correct; shown shuffled
const q = (id: string, subject: SubjectId, text: string | Bi, options: (string | Bi)[], why: string | Bi): Question => ({ id, subject, q: text, options, why });
export const questions: Question[] = [
  q("p1", "physics", { bn: "5 kg ভরের বস্তুর ত্বরণ 2 m/s² হলে বল কত?", en: "A 5 kg object accelerates at 2 m/s². What is the force?" }, ["10 N", "2.5 N", "7 N", "20 N"], "F = ma = 5 × 2 = 10 N"),
  q("p2", "physics", { bn: "কোনটি ভেক্টর রাশি?", en: "Which one is a vector?" }, [{ bn: "বেগ", en: "Velocity" }, { bn: "ভর", en: "Mass" }, { bn: "সময়", en: "Time" }, { bn: "দ্রুতি", en: "Speed" }], { bn: "বেগের মান ও দিক দুটোই আছে।", en: "Velocity has both size and direction." }),
  q("p3", "physics", "72 km/h = ?", ["20 m/s", "7.2 m/s", "36 m/s", "40 m/s"], "72 × 1000 ÷ 3600 = 20 m/s"),
  q("p4", "physics", { bn: "ক্রিয়া ও প্রতিক্রিয়া বল একে অপরকে বাতিল করে না কেন?", en: "Why don't action and reaction forces cancel out?" }, [{ bn: "দুটি আলাদা বস্তুর ওপর কাজ করে", en: "They act on different bodies" }, { bn: "মান সমান নয়", en: "They are not equal in size" }, { bn: "একই দিকে কাজ করে", en: "They act in the same direction" }, { bn: "একটি আগে, অন্যটি পরে ঘটে", en: "One happens after the other" }], { bn: "বল দুটি সমান ও বিপরীত, কিন্তু একই বস্তুর ওপর নয়।", en: "The forces are equal and opposite, but not on the same body." }),
  q("p5", "physics", { bn: "10 kg ভরের বস্তুর ওজন কত? (g = 9.8 m/s²)", en: "What is the weight of a 10 kg object? (g = 9.8 m/s²)" }, ["98 N", "10 N", "9.8 N", "0.98 N"], "W = mg = 10 × 9.8 = 98 N"),
  q("c1", "chemistry", { bn: "পানির (H₂O) মোলার ভর কত?", en: "What is the molar mass of water (H₂O)?" }, ["18 g/mol", "16 g/mol", "20 g/mol", "10 g/mol"], "2 × 1 + 16 = 18 g/mol"),
  q("c2", "chemistry", { bn: "18 g পানিতে কয়টি অণু আছে?", en: "How many molecules are in 18 g of water?" }, ["6.02 × 10²³", "3.01 × 10²³", "1.204 × 10²⁴", "18"], { bn: "18 g পানি = 1 মোল = 6.02 × 10²³টি অণু", en: "18 g of water = 1 mole = 6.02 × 10²³ molecules" }),
  q("c3", "chemistry", { bn: "NaCl-এ কোন ধরনের বন্ধন আছে?", en: "What kind of bond does NaCl have?" }, [{ bn: "আয়নিক", en: "Ionic" }, { bn: "সমযোজী", en: "Covalent" }, { bn: "ধাতব", en: "Metallic" }, { bn: "হাইড্রোজেন", en: "Hydrogen" }], { bn: "Na একটি ইলেকট্রন ছাড়ে, Cl সেটি নেয়।", en: "Na gives up one electron and Cl takes it." }),
  q("c4", "chemistry", { bn: "একই মৌলের আইসোটোপের মধ্যে কোনটি আলাদা?", en: "What differs between isotopes of one element?" }, [{ bn: "নিউট্রন সংখ্যা", en: "Number of neutrons" }, { bn: "প্রোটন সংখ্যা", en: "Number of protons" }, { bn: "পারমাণবিক সংখ্যা", en: "Atomic number" }, { bn: "মৌলের প্রতীক", en: "Element symbol" }], { bn: "প্রোটন সমান থাকে, নিউট্রন বদলায়, তাই ভরসংখ্যা আলাদা হয়।", en: "Protons stay the same and neutrons change, so the mass number differs." }),
  q("c5", "chemistry", { bn: "25 °C তাপমাত্রায় নিরপেক্ষ দ্রবণের pH কত?", en: "What is the pH of a neutral solution at 25 °C?" }, ["7", "0", "1", "14"], { bn: "7-এর কম হলে অম্লীয়, বেশি হলে ক্ষারীয়।", en: "Below 7 is acidic, above 7 is basic." }),
  q("m1", "math", { bn: "x² − 5x + 6 = 0 এর মূল কোনগুলো?", en: "What are the roots of x² − 5x + 6 = 0?" }, ["2, 3", "−2, −3", "1, 6", "−1, 6"], "(x − 2)(x − 3) = 0"),
  q("m2", "math", "(a + b)² = ?", ["a² + 2ab + b²", "a² + b²", "a² − 2ab + b²", "2a + 2b"], "(a + b)(a + b) = a² + ab + ab + b²"),
  q("m3", "math", "sin 30° = ?", ["1/2", "√3/2", "1", "1/√2"], { bn: "30° কোণের বিপরীত বাহু অতিভুজের অর্ধেক।", en: "The side opposite 30° is half the hypotenuse." }),
  q("m4", "math", { bn: "7 cm ব্যাসার্ধের বৃত্তের ক্ষেত্রফল কত? (π = 22/7)", en: "Area of a circle of radius 7 cm? (π = 22/7)" }, ["154 cm²", "44 cm²", "49 cm²", "308 cm²"], "πr² = 22/7 × 49 = 154 cm²"),
  q("m5", "math", { bn: "(1, 2) ও (3, 6) বিন্দুগামী রেখার ঢাল কত?", en: "Slope of the line through (1, 2) and (3, 6)?" }, ["2", "1/2", "4", "3"], "(6 − 2) ÷ (3 − 1) = 2"),
  q("b1", "biology", { bn: "কোষের শক্তিঘর বলা হয় কোনটিকে?", en: "Which is called the powerhouse of the cell?" }, [{ bn: "মাইটোকন্ড্রিয়া", en: "Mitochondria" }, { bn: "রাইবোজোম", en: "Ribosome" }, { bn: "নিউক্লিয়াস", en: "Nucleus" }, { bn: "গলজি বস্তু", en: "Golgi body" }], { bn: "এখানে শ্বসনে শক্তি (ATP) তৈরি হয়।", en: "Respiration makes energy (ATP) there." }),
  q("b2", "biology", { bn: "সালোকসংশ্লেষণে কোন গ্যাস বের হয়?", en: "Which gas is given off in photosynthesis?" }, [{ bn: "অক্সিজেন", en: "Oxygen" }, { bn: "কার্বন ডাইঅক্সাইড", en: "Carbon dioxide" }, { bn: "নাইট্রোজেন", en: "Nitrogen" }, { bn: "হাইড্রোজেন", en: "Hydrogen" }], { bn: "পানি ভেঙে অক্সিজেন তৈরি হয়।", en: "The oxygen comes from splitting water." }),
  q("b3", "biology", { bn: "মানুষের দেহকোষে সাধারণত কয়টি ক্রোমোজোম থাকে?", en: "How many chromosomes does a human body cell normally have?" }, ["46", "23", "44", "48"], { bn: "23 জোড়া = 46টি", en: "23 pairs = 46" }),
  q("b4", "biology", { bn: "উদ্ভিদের কোষপ্রাচীরের প্রধান উপাদান কী?", en: "What are plant cell walls mainly made of?" }, [{ bn: "সেলুলোজ", en: "Cellulose" }, { bn: "কাইটিন", en: "Chitin" }, { bn: "গ্লাইকোজেন", en: "Glycogen" }, { bn: "কেরাটিন", en: "Keratin" }], { bn: "কাইটিন থাকে ছত্রাকের কোষপ্রাচীরে।", en: "Chitin is found in the cell walls of fungi." }),
  q("i1", "ict", { bn: "বাইনারি 1010 দশমিকে কত?", en: "What is binary 1010 in decimal?" }, ["10", "8", "12", "1010"], "8 + 0 + 2 + 0 = 10"),
  q("i2", "ict", { bn: "কোনটি আউটপুট ডিভাইস?", en: "Which one is an output device?" }, [{ bn: "প্রিন্টার", en: "Printer" }, { bn: "কিবোর্ড", en: "Keyboard" }, { bn: "মাউস", en: "Mouse" }, { bn: "স্ক্যানার", en: "Scanner" }], { bn: "প্রিন্টার কম্পিউটারের ফল কাগজে দেয়; বাকিগুলো তথ্য ভেতরে পাঠায়।", en: "A printer puts results on paper; the others send data in." }),
  q("i3", "ict", { bn: "HTML দিয়ে মূলত কী করা হয়?", en: "What is HTML mainly used for?" }, [{ bn: "ওয়েবপেজের কাঠামো তৈরি", en: "Structuring web pages" }, { bn: "ছবি সম্পাদনা", en: "Editing photos" }, { bn: "ভাইরাস সরানো", en: "Removing viruses" }, { bn: "হিসাব রাখা", en: "Keeping accounts" }], "HTML = HyperText Markup Language"),
  q("bn1", "bangla", "‘বিদ্যালয়’ শব্দের সন্ধি বিচ্ছেদ কোনটি?", ["বিদ্যা + আলয়", "বিদ্য + আলয়", "বিদ্যা + লয়", "বিদ্যাল + অয়"], "আ + আ = আ: স্বরসন্ধি"),
  q("bn2", "bangla", "‘নিশ্চয়’ শব্দের সন্ধি বিচ্ছেদ কোনটি?", ["নিঃ + চয়", "নি + চয়", "নিশ + চয়", "নিস + অচয়"], "বিসর্গের পরে চ থাকলে বিসর্গের জায়গায় শ হয়।"),
  q("e1", "english", "She ___ to school every day.", ["goes", "go", "going", "gone"], { bn: "Third person singular, present tense: verb-এর সাথে es যোগ হয়।", en: "Third person singular in the present tense takes -es." }),
  q("e2", "english", "I have lived here ___ 2015.", ["since", "for", "from", "at"], { bn: "নির্দিষ্ট শুরুর সময়ের আগে since বসে; সময়ের দৈর্ঘ্যের আগে for।", en: "Use since with a starting point, and for with a length of time." }),
  q("e3", "english", "Passive voice: “Rafi wrote a letter.”", ["A letter was written by Rafi.", "A letter is written by Rafi.", "A letter has written by Rafi.", "A letter was wrote by Rafi."], { bn: "Past simple-এর passive: was/were + past participle", en: "Past simple passive: was/were + past participle" }),
];

/** Untagged practice content is Class 9–10 (SSC) level. */
export const levelOf = (x: { level?: string }) => x.level ?? "9-10";

/** The question bank's MCQs, and its i/ii/iii questions as MCQs, in the shape the test and chats use. */
const fromBank: Question[] = BANK.flatMap((x): Question[] => {
  const subject = subjectOf(x.subject)?.topic ?? "physics";
  if (x.format === "mcq") return [{ id: x.id, subject, q: x.q, options: x.options, why: x.why ?? "", level: x.classLevel }];
  if (x.format === "multi") {
    const roman = ["i", "ii", "iii", "iv"];
    const text = (l: "bn" | "en") => `${x.q[l]}\n${x.statements.map((st, i) => `${roman[i]}. ${st[l]}`).join("\n")}\n${l === "bn" ? "নিচের কোনটি সঠিক?" : "Which is correct?"}`;
    const options = [MULTI_OPTIONS[x.answer], ...MULTI_OPTIONS.filter((_, i) => i !== x.answer)];
    return [{ id: x.id, subject, q: { bn: text("bn"), en: text("en") }, options, why: x.why ?? "", level: x.classLevel }];
  }
  return [];
});
export const allQuestions: Question[] = [...questions, ...fromBank];
export const findQuestion = (id?: string) => allQuestions.find((x) => x.id === id);
/** MCQs for a class; no class (or "all") gives everything. */
export const quizPool = (level?: string) => (level && level !== "all" ? allQuestions.filter((x) => levelOf(x) === level) : allQuestions);
