// Question bank in the formats Bangladeshi exams use. These are PRACTICE questions
// written for টং, not past board questions: none carries a board or year tag. Real
// board questions can be added later with `board`, once their source is checked.
// A subject teacher should review them before students rely on them.
import type { Bi } from "./types";
import type { ClassLevel } from "./syllabus";

export type QFormat = "mcq" | "multi" | "creative" | "short" | "fill" | "tf";
export const FORMATS: { id: QFormat; label: Bi }[] = [
  { id: "mcq", label: { bn: "বহুনির্বাচনি", en: "MCQ" } },
  { id: "multi", label: { bn: "বহুপদী সমাপ্তিসূচক", en: "Multiple statements" } },
  { id: "creative", label: { bn: "সৃজনশীল", en: "Creative" } },
  { id: "short", label: { bn: "সংক্ষিপ্ত", en: "Short answer" } },
  { id: "fill", label: { bn: "শূন্যস্থান", en: "Fill in the blank" } },
  { id: "tf", label: { bn: "সত্য/মিথ্যা", en: "True/false" } },
];
/** The four answers every i/ii/iii question offers. */
export const MULTI_OPTIONS: Bi[] = [
  { bn: "i ও ii", en: "i and ii" }, { bn: "i ও iii", en: "i and iii" }, { bn: "ii ও iii", en: "ii and iii" }, { bn: "i, ii ও iii", en: "i, ii and iii" },
];
export const PART_KIND: Record<CreativePart["kind"], Bi> = {
  knowledge: { bn: "জ্ঞানমূলক", en: "Knowledge" }, comprehension: { bn: "অনুধাবনমূলক", en: "Comprehension" },
  application: { bn: "প্রয়োগমূলক", en: "Application" }, higher: { bn: "উচ্চতর দক্ষতা", en: "Higher-order" },
};

interface Base { id: string; classLevel: ClassLevel; subject: string; chapter: string; board?: { board: string; year: number } }
export interface Mcq extends Base { format: "mcq"; q: Bi; options: Bi[]; why?: Bi } // options[0] is right; shown shuffled
export interface Multi extends Base { format: "multi"; q: Bi; statements: Bi[]; answer: number; why?: Bi } // answer: index in MULTI_OPTIONS
export interface CreativePart { label: "ক" | "খ" | "গ" | "ঘ"; kind: "knowledge" | "comprehension" | "application" | "higher"; marks: number; q: Bi; answer: Bi }
export interface Creative extends Base { format: "creative"; stem: Bi; parts: CreativePart[] }
export interface Short extends Base { format: "short"; q: Bi; answer: Bi }
export interface Fill extends Base { format: "fill"; q: Bi; answer: Bi; accept: string[] } // accept: typed answers counted right
export interface TrueFalse extends Base { format: "tf"; q: Bi; answer: boolean; why?: Bi }
export type BankQuestion = Mcq | Multi | Creative | Short | Fill | TrueFalse;

const b = (bn: string, en = bn): Bi => ({ bn, en });
type Where = [ClassLevel, string, string]; // class, subject, chapter
const at = (w: Where) => ({ classLevel: w[0], subject: w[1], chapter: w[2] });
const mcq = (id: string, w: Where, q: Bi, options: Bi[], why?: Bi): Mcq => ({ id, ...at(w), format: "mcq", q, options, why });
const multi = (id: string, w: Where, q: Bi, statements: Bi[], answer: number, why?: Bi): Multi => ({ id, ...at(w), format: "multi", q, statements, answer, why });
const short = (id: string, w: Where, q: Bi, answer: Bi): Short => ({ id, ...at(w), format: "short", q, answer });
const fill = (id: string, w: Where, q: Bi, answer: Bi, accept: string[]): Fill => ({ id, ...at(w), format: "fill", q, answer, accept });
const tf = (id: string, w: Where, q: Bi, answer: boolean, why?: Bi): TrueFalse => ({ id, ...at(w), format: "tf", q, answer, why });
const creative = (id: string, w: Where, stem: Bi, parts: CreativePart[]): Creative => ({ id, ...at(w), format: "creative", stem, parts });
/** Science creative questions: ক 1, খ 2, গ 3, ঘ 4 marks. */
const sci = (k: [Bi, Bi], kh: [Bi, Bi], g: [Bi, Bi], gh: [Bi, Bi]): CreativePart[] => [
  { label: "ক", kind: "knowledge", marks: 1, q: k[0], answer: k[1] }, { label: "খ", kind: "comprehension", marks: 2, q: kh[0], answer: kh[1] },
  { label: "গ", kind: "application", marks: 3, q: g[0], answer: g[1] }, { label: "ঘ", kind: "higher", marks: 4, q: gh[0], answer: gh[1] },
];
/** Maths creative questions: ক 2, খ 4, গ 4 marks. */
const maths = (k: [Bi, Bi], kh: [Bi, Bi], g: [Bi, Bi]): CreativePart[] => [
  { label: "ক", kind: "knowledge", marks: 2, q: k[0], answer: k[1] }, { label: "খ", kind: "application", marks: 4, q: kh[0], answer: kh[1] },
  { label: "গ", kind: "higher", marks: 4, q: g[0], answer: g[1] },
];

// ---------- SSC Physics ----------
const P = (n: number): Where => ["9-10", "ssc-physics", `ssc-phy-${n}`];
const sscPhysics: BankQuestion[] = [
  mcq("sp-m1", P(2), b("স্থির অবস্থান থেকে 2 m/s² সুষম ত্বরণে চললে 5 s পরে বেগ কত হবে?", "Starting from rest with a uniform acceleration of 2 m/s², what is the velocity after 5 s?"), [b("10 m/s"), b("5 m/s"), b("2.5 m/s"), b("20 m/s")], b("v = u + at = 0 + 2 × 5 = 10 m/s")),
  mcq("sp-m2", P(1), b("নিচের কোনটি মৌলিক রাশি?", "Which of these is a fundamental quantity?"), [b("তাপমাত্রা", "Temperature"), b("বল", "Force"), b("বেগ", "Velocity"), b("কাজ", "Work")], b("সাতটি মৌলিক রাশির একটি তাপমাত্রা; বাকিগুলো লব্ধ রাশি।", "Temperature is one of the seven fundamental quantities; the others are derived.")),
  mcq("sp-m3", P(4), b("20 N বল প্রয়োগে একটি বস্তু বলের দিকে 5 m সরলে কৃতকাজ কত?", "A 20 N force moves an object 5 m in its own direction. How much work is done?"), [b("100 J"), b("4 J"), b("25 J"), b("15 J")], b("W = Fs = 20 × 5 = 100 J")),
  mcq("sp-m4", P(7), b("শব্দের বেগ 340 m/s এবং কম্পাঙ্ক 170 Hz হলে তরঙ্গদৈর্ঘ্য কত?", "If sound travels at 340 m/s with a frequency of 170 Hz, what is its wavelength?"), [b("2 m"), b("0.5 m"), b("510 m"), b("170 m")], b("λ = v / f = 340 / 170 = 2 m")),
  mcq("sp-m5", P(11), b("3 Ω রোধের দুই প্রান্তে 6 V বিভব পার্থক্য থাকলে তড়িৎ প্রবাহ কত?", "A 3 Ω resistor has 6 V across it. What current flows?"), [b("2 A"), b("18 A"), b("0.5 A"), b("9 A")], b("I = V / R = 6 / 3 = 2 A")),
  multi("sp-x1", P(3), b("জড়তা সম্পর্কে—", "About inertia:"), [b("ভর বেশি হলে জড়তা বেশি", "more mass means more inertia"), b("নিউটনের প্রথম সূত্র থেকে জড়তার ধারণা পাওয়া যায়", "Newton's first law gives the idea of inertia"), b("জড়তা একটি বল", "inertia is a force")], 0, b("জড়তা বস্তুর ধর্ম, বল নয়।", "Inertia is a property of a body, not a force.")),
  multi("sp-x2", P(8), b("সমতল দর্পণে গঠিত প্রতিবিম্ব—", "An image in a plane mirror is:"), [b("অসদ", "virtual"), b("দর্পণ থেকে বস্তুর সমান দূরত্বে থাকে", "as far behind the mirror as the object is in front"), b("বিবর্ধিত", "magnified")], 0, b("সমতল দর্পণের প্রতিবিম্ব বস্তুর সমান আকারের।", "A plane-mirror image is the same size as the object.")),
  multi("sp-x3", P(5), b("চাপ সম্পর্কে—", "About pressure:"), [b("P = F / A", "P = F / A"), b("এর SI একক প্যাসকেল", "its SI unit is the pascal"), b("একই বলে ক্ষেত্রফল বাড়লে চাপ বাড়ে", "for the same force, a larger area gives more pressure")], 0, b("ক্ষেত্রফল বাড়লে চাপ কমে।", "A larger area gives less pressure.")),
  multi("sp-x4", P(11), b("একটি পরিবাহীর রোধ নির্ভর করে—", "A conductor's resistance depends on:"), [b("দৈর্ঘ্যের ওপর", "its length"), b("প্রস্থচ্ছেদের ক্ষেত্রফলের ওপর", "its cross-sectional area"), b("উপাদানের ওপর", "its material")], 3, b("R = ρL / A", "R = ρL / A")),
  creative("sp-c1", P(2), b("একটি গাড়ি স্থির অবস্থান থেকে যাত্রা শুরু করে 4 m/s² সুষম ত্বরণে 5 s চলল। এরপর গাড়িটি সমবেগে আরও 10 s চলল।", "A car starts from rest and accelerates uniformly at 4 m/s² for 5 s. It then moves at a steady velocity for another 10 s."), sci(
    [b("ত্বরণ কাকে বলে?", "What is acceleration?"), b("সময়ের সাথে বেগ বৃদ্ধির হারকে ত্বরণ বলে।", "The rate at which velocity increases with time.")],
    [b("সমবেগে চলা বস্তুর ত্বরণ শূন্য কেন?", "Why is the acceleration zero for a body moving at steady velocity?"), b("বেগের পরিবর্তন না হলে বেগ পরিবর্তনের হার শূন্য, তাই ত্বরণও শূন্য।", "If velocity doesn't change, its rate of change is zero, so acceleration is zero.")],
    [b("প্রথম 5 s-এ গাড়িটি কত দূরত্ব অতিক্রম করল?", "How far does the car go in the first 5 s?"), b("s = ½at² = ½ × 4 × 25 = 50 m")],
    [b("পুরো 15 s-এ গাড়ির গড় দ্রুতি সর্বোচ্চ বেগের চেয়ে কম কি না, গাণিতিকভাবে যাচাই করো।", "Check mathematically whether the car's average speed over the 15 s is less than its top speed."),
      b("সর্বোচ্চ বেগ = 4 × 5 = 20 m/s। মোট দূরত্ব = 50 + 20 × 10 = 250 m। গড় দ্রুতি = 250 / 15 ≈ 16.7 m/s, যা 20 m/s-এর চেয়ে কম।", "Top speed = 4 × 5 = 20 m/s. Total distance = 50 + 20 × 10 = 250 m. Average speed = 250 / 15 ≈ 16.7 m/s, which is less than 20 m/s.")],
  )),
  creative("sp-c2", P(4), b("50 kg ভরের রাফি 10 s-এ 3 m উঁচু সিঁড়ি বেয়ে উঠল। একই সিঁড়ি 40 kg ভরের নাদিয়া 6 s-এ উঠল। (g = 9.8 m/s²)", "Rafi (50 kg) climbs a 3 m high staircase in 10 s. Nadia (40 kg) climbs the same stairs in 6 s. (g = 9.8 m/s²)"), sci(
    [b("ক্ষমতা কাকে বলে?", "What is power?"), b("কাজ করার হারকে ক্ষমতা বলে।", "The rate of doing work.")],
    [b("কাজ ও শক্তির একক একই কেন?", "Why do work and energy have the same unit?"), b("কাজ করার সামর্থ্যই শক্তি; যতটুকু কাজ হয় ততটুকু শক্তি খরচ হয়, তাই দুটোর একক জুল।", "Energy is the ability to do work, and doing work uses up the same amount of energy, so both are measured in joules.")],
    [b("রাফি কত কাজ করল?", "How much work does Rafi do?"), b("W = mgh = 50 × 9.8 × 3 = 1470 J")],
    [b("কার ক্ষমতা বেশি? বিশ্লেষণ করো।", "Whose power is greater? Show your working."), b("রাফি: 1470 / 10 = 147 W। নাদিয়া: 40 × 9.8 × 3 = 1176 J, 1176 / 6 = 196 W। নাদিয়ার ক্ষমতা বেশি, কারণ কম সময়ে কাজ করেছে।", "Rafi: 1470 / 10 = 147 W. Nadia: 40 × 9.8 × 3 = 1176 J, and 1176 / 6 = 196 W. Nadia's power is greater because she did her work faster.")],
  )),
  creative("sp-c3", P(11), b("একটি বর্তনীতে 12 V ব্যাটারির সাথে 4 Ω ও 2 Ω রোধ শ্রেণিতে যুক্ত আছে।", "In a circuit, a 4 Ω and a 2 Ω resistor are connected in series with a 12 V battery."), sci(
    [b("ওহমের সূত্রটি লেখো।", "State Ohm's law."), b("তাপমাত্রা স্থির থাকলে পরিবাহীর মধ্য দিয়ে প্রবাহ তার দুই প্রান্তের বিভব পার্থক্যের সমানুপাতিক।", "At constant temperature, the current through a conductor is proportional to the potential difference across it.")],
    [b("শ্রেণি সংযোগে সব রোধে প্রবাহ সমান কেন?", "Why is the current the same through every resistor in series?"), b("শ্রেণি সংযোগে প্রবাহের একটিই পথ, তাই একই আধান সব রোধের মধ্য দিয়ে যায়।", "In series there is only one path, so the same charge flows through every resistor.")],
    [b("বর্তনীর প্রবাহ নির্ণয় করো।", "Find the current in the circuit."), b("R = 4 + 2 = 6 Ω, I = 12 / 6 = 2 A")],
    [b("রোধ দুটি সমান্তরালে যুক্ত করলে প্রবাহ বাড়বে না কমবে? বিশ্লেষণ করো।", "If the resistors are connected in parallel instead, will the current rise or fall? Explain."), b("সমান্তরালে R = (4 × 2) / (4 + 2) = 4/3 Ω, I = 12 ÷ 4/3 = 9 A। তুল্য রোধ কমে যায়, তাই প্রবাহ 2 A থেকে বেড়ে 9 A হয়।", "In parallel R = (4 × 2) / (4 + 2) = 4/3 Ω, so I = 12 ÷ 4/3 = 9 A. The total resistance drops, so the current rises from 2 A to 9 A.")],
  )),
  short("sp-s1", P(3), b("বলের SI একক কী?", "What is the SI unit of force?"), b("নিউটন (N)", "The newton (N)")),
  short("sp-s2", P(9), b("আলোর প্রতিসরণ কাকে বলে?", "What is refraction of light?"), b("আলো এক স্বচ্ছ মাধ্যম থেকে অন্য স্বচ্ছ মাধ্যমে তির্যকভাবে প্রবেশের সময় দিক পরিবর্তন করে; একে প্রতিসরণ বলে।", "When light passes at an angle from one transparent medium into another, it changes direction. This is refraction.")),
  short("sp-s3", P(7), b("প্রতিধ্বনি শোনার জন্য প্রতিফলক কমপক্ষে কত দূরে থাকতে হয়?", "At least how far away must a reflector be to hear an echo?"), b("প্রায় 17 m (শব্দের বেগ 340 m/s ধরে, কারণ আলাদা করে শুনতে 0.1 s লাগে)", "About 17 m (taking sound at 340 m/s, since the ear needs 0.1 s to hear sounds separately)")),
  short("sp-s4", P(6), b("তাপ ও তাপমাত্রার একটি পার্থক্য লেখো।", "Give one difference between heat and temperature."), b("তাপ এক ধরনের শক্তি (একক J); তাপমাত্রা বস্তুর উষ্ণতার মাত্রা (একক K)।", "Heat is a form of energy (unit J); temperature is how hot a body is (unit K).")),
  short("sp-s5", P(10), b("আধানের SI একক কী?", "What is the SI unit of charge?"), b("কুলম্ব (C)", "The coulomb (C)")),
  fill("sp-f1", P(4), b("1 kWh = ___ J"), b("3.6 × 10⁶"), ["3.6×10^6", "3.6x10^6", "3600000", "3.6*10^6", "3.6×10⁶"]),
  fill("sp-f2", P(11), b("বিভব পার্থক্য মাপা হয় ___ দিয়ে।", "Potential difference is measured with a ___."), b("ভোল্টমিটার", "voltmeter"), ["ভোল্টমিটার", "voltmeter"]),
  fill("sp-f3", P(8), b("শূন্য মাধ্যমে আলোর বেগ প্রায় ___ m/s।", "In a vacuum, light travels at about ___ m/s."), b("3 × 10⁸"), ["3×10^8", "3x10^8", "300000000", "3*10^8", "3×10⁸"]),
  fill("sp-f4", P(3), b("ভরবেগ = ভর × ___", "Momentum = mass × ___"), b("বেগ", "velocity"), ["বেগ", "velocity"]),
  fill("sp-f5", P(6), b("প্রমাণ চাপে পানির স্ফুটনাঙ্ক ___ °C।", "At standard pressure, water boils at ___ °C."), b("100"), ["100", "১০০"]),
  tf("sp-t1", P(7), b("শব্দ শূন্য মাধ্যমে চলতে পারে।", "Sound can travel through a vacuum."), false, b("শব্দ চলার জন্য মাধ্যম লাগে।", "Sound needs a medium to travel.")),
  tf("sp-t2", P(9), b("উত্তল লেন্সকে অভিসারী লেন্স বলা হয়।", "A convex lens is called a converging lens."), true),
  tf("sp-t3", P(1), b("ভর একটি ভেক্টর রাশি।", "Mass is a vector quantity."), false, b("ভরের শুধু মান আছে, দিক নেই।", "Mass has only size, no direction.")),
  tf("sp-t4", P(11), b("সমান্তরাল সংযোগে প্রতিটি রোধের দুই প্রান্তে বিভব পার্থক্য সমান।", "In parallel, every resistor has the same potential difference across it."), true),
  tf("sp-t5", P(4), b("1 অশ্বক্ষমতা প্রায় 746 W।", "1 horsepower is about 746 W."), true),
];

// ---------- SSC Mathematics ----------
const M = (n: number): Where => ["9-10", "ssc-math", `ssc-math-${n}`];
const sscMath: BankQuestion[] = [
  mcq("sm-m1", M(2), b("A = {1, 2, 3} হলে P(A)-এর উপাদান সংখ্যা কত?", "If A = {1, 2, 3}, how many elements does P(A) have?"), [b("8"), b("3"), b("6"), b("9")], b("n টি উপাদানের সেটের শক্তি সেটে 2ⁿ টি উপাদান: 2³ = 8", "A set with n elements has 2ⁿ subsets: 2³ = 8")),
  mcq("sm-m2", M(4), b("log₂ 8 = ?"), [b("3"), b("2"), b("4"), b("8")], b("2³ = 8")),
  mcq("sm-m3", M(9), b("tan 45° = ?"), [b("1"), b("0"), b("√3"), b("1/√3")], b("45° কোণে বিপরীত বাহু = সন্নিহিত বাহু", "At 45° the opposite and adjacent sides are equal")),
  mcq("sm-m4", M(13), b("1 + 2 + 3 + … + 10 = ?"), [b("55"), b("45"), b("50"), b("100")], b("n(n + 1)/2 = 10 × 11 / 2 = 55")),
  mcq("sm-m5", M(16), b("একটি ঘনকের প্রতিটি বাহু 3 cm হলে আয়তন কত?", "A cube has 3 cm sides. What is its volume?"), [b("27 cm³"), b("9 cm³"), b("18 cm³"), b("54 cm³")], b("a³ = 3³ = 27 cm³")),
  multi("sm-x1", M(1), b("নিচের তথ্যগুলো লক্ষ করো—", "Look at these statements:"), [b("√2 একটি অমূলদ সংখ্যা", "√2 is irrational"), b("0.333… একটি মূলদ সংখ্যা", "0.333… is rational"), b("π একটি মূলদ সংখ্যা", "π is rational")], 0, b("0.333… = 1/3, তাই মূলদ; π অমূলদ।", "0.333… = 1/3, so it is rational; π is irrational.")),
  multi("sm-x2", M(6), b("যেকোনো ত্রিভুজে—", "In any triangle:"), [b("তিন কোণের সমষ্টি 180°", "the three angles add up to 180°"), b("যেকোনো দুই বাহুর সমষ্টি তৃতীয় বাহু অপেক্ষা বৃহত্তর", "any two sides together are longer than the third"), b("বৃহত্তম বাহুর বিপরীত কোণ বৃহত্তম", "the largest angle is opposite the longest side")], 3),
  multi("sm-x3", M(8), b("বৃত্ত সম্পর্কে—", "About circles:"), [b("ব্যাস বৃত্তের বৃহত্তম জ্যা", "a diameter is the longest chord"), b("অর্ধবৃত্তস্থ কোণ সমকোণ", "the angle in a semicircle is a right angle"), b("কেন্দ্র থেকে জ্যা-এর ওপর লম্ব জ্যাকে সমদ্বিখণ্ডিত করে", "the perpendicular from the centre to a chord bisects it")], 3),
  multi("sm-x4", M(17), b("2, 3, 3, 5, 7 উপাত্তগুলোর—", "For the data 2, 3, 3, 5, 7:"), [b("গড় 4", "the mean is 4"), b("মধ্যক 3", "the median is 3"), b("প্রচুরক 5", "the mode is 5")], 0, b("গড় = 20/5 = 4, মধ্যক = 3, প্রচুরক = 3", "Mean = 20/5 = 4, median = 3, mode = 3")),
  creative("sm-c1", M(3), b("x + 1/x = 3"), maths(
    [b("x² + 1/x² এর মান নির্ণয় করো।", "Find x² + 1/x²."), b("(x + 1/x)² − 2 = 9 − 2 = 7")],
    [b("x³ + 1/x³ এর মান নির্ণয় করো।", "Find x³ + 1/x³."), b("(x + 1/x)³ − 3(x + 1/x) = 27 − 9 = 18")],
    [b("x⁴ + 1/x⁴ এর মান নির্ণয় করো।", "Find x⁴ + 1/x⁴."), b("(x² + 1/x²)² − 2 = 49 − 2 = 47")],
  )),
  creative("sm-c2", M(13), b("একটি সমান্তর ধারার প্রথম পদ 5 এবং সাধারণ অন্তর 3।", "An arithmetic series has first term 5 and common difference 3."), maths(
    [b("ধারাটির 10তম পদ নির্ণয় করো।", "Find the 10th term."), b("a + 9d = 5 + 27 = 32")],
    [b("প্রথম 20টি পদের সমষ্টি নির্ণয় করো।", "Find the sum of the first 20 terms."), b("n/2 [2a + (n − 1)d] = 10 × [10 + 57] = 670")],
    [b("ধারাটির কততম পদ 92?", "Which term of the series is 92?"), b("5 + (n − 1) × 3 = 92 ⇒ n − 1 = 29 ⇒ n = 30। 30তম পদ।", "5 + (n − 1) × 3 = 92 ⇒ n − 1 = 29 ⇒ n = 30. The 30th term.")],
  )),
  creative("sm-c3", M(16), b("একটি আয়তাকার বাগানের দৈর্ঘ্য 40 m ও প্রস্থ 30 m। বাগানের ভেতরে চারদিকে 2 m চওড়া একটি রাস্তা আছে।", "A rectangular garden is 40 m long and 30 m wide. A path 2 m wide runs all round the inside edge."), maths(
    [b("বাগানের কর্ণের দৈর্ঘ্য নির্ণয় করো।", "Find the length of the garden's diagonal."), b("√(40² + 30²) = √2500 = 50 m")],
    [b("রাস্তার ক্ষেত্রফল নির্ণয় করো।", "Find the area of the path."), b("ভেতরের অংশ (40 − 4) × (30 − 4) = 36 × 26 = 936 m²। রাস্তা = 1200 − 936 = 264 m²", "Inside part (40 − 4) × (30 − 4) = 36 × 26 = 936 m². Path = 1200 − 936 = 264 m²")],
    [b("প্রতি বর্গমিটারে ৳50 খরচে রাস্তাটি পাকা করতে মোট কত খরচ হবে?", "Paving costs ৳50 per square metre. What does the whole path cost?"), b("264 × 50 = ৳13,200")],
  )),
  short("sm-s1", M(2), b("দুইটি সেটের সংযোগ কোন চিহ্ন দিয়ে প্রকাশ করা হয়?", "Which symbol shows the union of two sets?"), b("∪")),
  short("sm-s2", M(4), b("a⁰ = কত? (a ≠ 0)", "What is a⁰? (a ≠ 0)"), b("1")),
  short("sm-s3", M(9), b("sin²θ + cos²θ = কত?", "What is sin²θ + cos²θ?"), b("1")),
  short("sm-s4", M(8), b("বৃত্তের পরিধির সূত্র লেখো।", "Write the formula for the circumference of a circle."), b("2πr")),
  short("sm-s5", M(6), b("পিথাগোরাসের উপপাদ্যটি লেখো।", "State Pythagoras' theorem."), b("সমকোণী ত্রিভুজে অতিভুজের ওপর অঙ্কিত বর্গক্ষেত্র অপর দুই বাহুর ওপর অঙ্কিত বর্গক্ষেত্রদ্বয়ের সমষ্টির সমান।", "In a right-angled triangle, the square on the hypotenuse equals the sum of the squares on the other two sides.")),
  fill("sm-f1", M(3), b("(a + b)² − (a − b)² = ___"), b("4ab"), ["4ab"]),
  fill("sm-f2", M(4), b("log 1 = ___"), b("0"), ["0", "০"]),
  fill("sm-f3", M(6), b("সমকোণী ত্রিভুজে সমকোণের বিপরীত বাহুকে ___ বলে।", "In a right-angled triangle, the side opposite the right angle is the ___."), b("অতিভুজ", "hypotenuse"), ["অতিভুজ", "hypotenuse"]),
  fill("sm-f4", M(5), b("3x − 6 = 0 হলে x = ___", "If 3x − 6 = 0, then x = ___"), b("2"), ["2", "২"]),
  fill("sm-f5", M(13), b("1 + 3 + 5 + … + 19 = ___"), b("100"), ["100", "১০০"]),
  tf("sm-t1", M(1), b("√9 একটি অমূলদ সংখ্যা।", "√9 is an irrational number."), false, b("√9 = 3, একটি মূলদ সংখ্যা।", "√9 = 3, which is rational.")),
  tf("sm-t2", M(2), b("ফাঁকা সেট প্রত্যেক সেটের উপসেট।", "The empty set is a subset of every set."), true),
  tf("sm-t3", M(9), b("cos 0° = 0", "cos 0° = 0"), false, b("cos 0° = 1")),
  tf("sm-t4", M(8), b("একটি বৃত্তের সকল ব্যাসার্ধ সমান।", "All radii of a circle are equal."), true),
  tf("sm-t5", M(3), b("x² − 1 = (x + 1)(x − 1)"), true),
];

// ---------- HSC Physics 1st paper ----------
const H = (n: number): Where => ["11-12", "hsc-physics-1", `hsc-phy1-${n}`];
const hscPhysics1: BankQuestion[] = [
  mcq("hp-m1", H(2), b("A⃗ = 3î + 4ĵ হলে |A⃗| কত?", "If A⃗ = 3î + 4ĵ, what is |A⃗|?"), [b("5"), b("7"), b("1"), b("25")], b("√(3² + 4²) = 5")),
  mcq("hp-m2", H(3), b("অনুভূমিকের সাথে 45° কোণে প্রক্ষিপ্ত বস্তুর ক্ষেত্রে কোনটি সর্বোচ্চ হয়?", "For a projectile launched at 45° to the horizontal, which is greatest?"), [b("অনুভূমিক পাল্লা", "Horizontal range"), b("সর্বোচ্চ উচ্চতা", "Maximum height"), b("উড্ডয়নকাল", "Time of flight"), b("শীর্ষবিন্দুতে বেগ", "Velocity at the top")], b("R = u² sin 2θ / g, যা θ = 45° হলে সর্বোচ্চ।", "R = u² sin 2θ / g, which is greatest at θ = 45°.")),
  mcq("hp-m3", H(6), b("পৃথিবীপৃষ্ঠে মুক্তিবেগ প্রায় কত?", "What is the escape velocity at the Earth's surface?"), [b("11.2 km/s"), b("7.9 km/s"), b("9.8 km/s"), b("3 km/s")], b("vₑ = √(2gR) ≈ 11.2 km/s")),
  mcq("hp-m4", H(8), b("সরল দোলকের দৈর্ঘ্য চারগুণ করলে পর্যায়কাল কতগুণ হয়?", "If a simple pendulum's length is made four times longer, how does its period change?"), [b("2 গুণ", "It doubles"), b("4 গুণ", "×4"), b("অর্ধেক", "It halves"), b("16 গুণ", "×16")], b("T ∝ √L, √4 = 2")),
  mcq("hp-m5", H(10), b("n মোল আদর্শ গ্যাসের অবস্থার সমীকরণ কোনটি?", "Which is the equation of state for n moles of an ideal gas?"), [b("PV = nRT"), b("PV = RT/n"), b("PV = nR/T"), b("P = nRTV")]),
  multi("hp-x1", H(4), b("রৈখিক ভরবেগ—", "Linear momentum:"), [b("একটি ভেক্টর রাশি", "is a vector"), b("এর একক kg m s⁻¹", "has the unit kg m s⁻¹"), b("বাহ্যিক বল না থাকলে সংরক্ষিত থাকে", "is conserved when no external force acts")], 3),
  multi("hp-x2", H(5), b("সংরক্ষণশীল বলের ক্ষেত্রে—", "For a conservative force:"), [b("কৃতকাজ পথের ওপর নির্ভর করে না", "the work done does not depend on the path"), b("বদ্ধ পথে কৃতকাজ শূন্য", "the work done round a closed path is zero"), b("ঘর্ষণ বল এর একটি উদাহরণ", "friction is an example")], 0, b("ঘর্ষণ অসংরক্ষণশীল বল।", "Friction is a non-conservative force.")),
  multi("hp-x3", H(7), b("তরলের পৃষ্ঠটান—", "Surface tension of a liquid:"), [b("তাপমাত্রা বাড়লে কমে", "falls as temperature rises"), b("এর একক N m⁻¹", "has the unit N m⁻¹"), b("তরলের মুক্ত তলে দেখা যায়", "acts at the liquid's free surface")], 3),
  multi("hp-x4", H(9), b("অনুপ্রস্থ তরঙ্গের ক্ষেত্রে—", "For transverse waves:"), [b("আলো এর একটি উদাহরণ", "light is an example"), b("বায়ুতে শব্দ অনুপ্রস্থ তরঙ্গ", "sound in air is transverse"), b("মাধ্যমের কণাগুলো তরঙ্গ চলার দিকের লম্ব বরাবর কাঁপে", "the particles vibrate at right angles to the direction of travel")], 1, b("বায়ুতে শব্দ অনুদৈর্ঘ্য তরঙ্গ।", "Sound in air is a longitudinal wave.")),
  creative("hp-c1", H(3), b("একটি বল ভূমি থেকে 20 m/s বেগে অনুভূমিকের সাথে 30° কোণে নিক্ষেপ করা হলো। (g = 9.8 m/s²)", "A ball is thrown from the ground at 20 m/s, 30° above the horizontal. (g = 9.8 m/s²)"), sci(
    [b("প্রক্ষেপকের পাল্লা কাকে বলে?", "What is the range of a projectile?"), b("নিক্ষেপ বিন্দু থেকে একই অনুভূমিক তলে পতন বিন্দুর দূরত্বকে পাল্লা বলে।", "The horizontal distance from the launch point to where it lands on the same level.")],
    [b("সর্বোচ্চ উচ্চতায় প্রক্ষেপকের বেগ শূন্য হয় না কেন?", "Why isn't a projectile's velocity zero at its highest point?"), b("শীর্ষে উল্লম্ব বেগ শূন্য হলেও অনুভূমিক বেগ u cos θ অপরিবর্তিত থাকে।", "At the top the vertical velocity is zero, but the horizontal velocity u cos θ stays the same.")],
    [b("বলটির উড্ডয়নকাল নির্ণয় করো।", "Find the ball's time of flight."), b("T = 2u sin θ / g = 2 × 20 × 0.5 / 9.8 ≈ 2.04 s")],
    [b("নিক্ষেপ কোণ 60° করলে পাল্লা একই থাকবে কি? গাণিতিকভাবে বিশ্লেষণ করো।", "If the angle is 60° instead, is the range the same? Show it mathematically."),
      b("R = u² sin 2θ / g। sin 60° = sin 120° ≈ 0.866, তাই দুই ক্ষেত্রেই R = 400 × 0.866 / 9.8 ≈ 35.3 m। পাল্লা একই থাকবে।", "R = u² sin 2θ / g. sin 60° = sin 120° ≈ 0.866, so in both cases R = 400 × 0.866 / 9.8 ≈ 35.3 m. The range stays the same.")],
  )),
  creative("hp-c2", H(6), b("একটি কৃত্রিম উপগ্রহ পৃথিবীপৃষ্ঠ থেকে 600 km উচ্চতায় বৃত্তাকার কক্ষপথে ঘুরছে। পৃথিবীর ব্যাসার্ধ 6400 km, পৃথিবীপৃষ্ঠে g = 9.8 m/s²।", "A satellite orbits in a circle 600 km above the Earth's surface. The Earth's radius is 6400 km and g = 9.8 m/s² at the surface."), sci(
    [b("মহাকর্ষীয় ধ্রুবকের মান কত?", "What is the value of the gravitational constant?"), b("G = 6.67 × 10⁻¹¹ N m² kg⁻²")],
    [b("ভূস্থির উপগ্রহের পর্যায়কাল 24 ঘণ্টা হয় কেন?", "Why is a geostationary satellite's period 24 hours?"), b("পৃথিবী 24 ঘণ্টায় একবার ঘোরে; উপগ্রহটিও একই সময়ে একবার ঘুরলে পৃথিবীর একই স্থানের ওপর স্থির মনে হয়।", "The Earth turns once in 24 hours; a satellite that orbits in the same time stays over the same spot.")],
    [b("ঐ উচ্চতায় g-এর মান নির্ণয় করো।", "Find g at that height."), b("g′ = g (R / (R + h))² = 9.8 × (6400 / 7000)² ≈ 8.19 m/s²")],
    [b("উপগ্রহটির কক্ষীয় বেগ নির্ণয় করে দেখাও যে তা মুক্তিবেগের চেয়ে কম।", "Find the satellite's orbital speed and show that it is below escape velocity."),
      b("v = √(g′ r) = √(8.19 × 7.0 × 10⁶) ≈ 7.57 × 10³ m/s ≈ 7.6 km/s, যা 11.2 km/s মুক্তিবেগের চেয়ে কম; তাই উপগ্রহটি পৃথিবীর চারদিকে ঘুরতে থাকে।", "v = √(g′ r) = √(8.19 × 7.0 × 10⁶) ≈ 7.57 × 10³ m/s ≈ 7.6 km/s, less than the 11.2 km/s escape velocity, so the satellite stays in orbit.")],
  )),
  creative("hp-c3", H(8), b("একটি সরল দোলকের কার্যকর দৈর্ঘ্য 1 m। (পৃথিবীতে g = 9.8 m/s²)", "A simple pendulum has an effective length of 1 m. (g = 9.8 m/s² on Earth)"), sci(
    [b("সরল ছন্দিত স্পন্দন কাকে বলে?", "What is simple harmonic motion?"), b("যে পর্যাবৃত্ত গতিতে ত্বরণ সাম্যাবস্থান থেকে সরণের সমানুপাতিক ও বিপরীতমুখী, তাকে সরল ছন্দিত স্পন্দন বলে।", "Periodic motion in which the acceleration is proportional to the displacement from equilibrium and opposite to it.")],
    [b("দোলকের ববের ভর বাড়ালে পর্যায়কাল বদলায় না কেন?", "Why doesn't a heavier bob change the period?"), b("T = 2π√(L/g) সূত্রে ভর নেই; পর্যায়কাল শুধু দৈর্ঘ্য ও g-এর ওপর নির্ভর করে।", "T = 2π√(L/g) has no mass in it; the period depends only on the length and g.")],
    [b("দোলকটির পর্যায়কাল নির্ণয় করো।", "Find the pendulum's period."), b("T = 2π√(1 / 9.8) ≈ 2.01 s")],
    [b("চাঁদে g পৃথিবীর 1/6 অংশ। দোলকটি চাঁদে নিলে কি সেকেন্ড দোলক থাকবে? বিশ্লেষণ করো।", "On the Moon g is 1/6 of the Earth's. Would this still be a seconds pendulum there? Explain."), b("চাঁদে T = 2.01 × √6 ≈ 4.9 s। সেকেন্ড দোলকের পর্যায়কাল 2 s, তাই চাঁদে এটি সেকেন্ড দোলক থাকবে না।", "On the Moon T = 2.01 × √6 ≈ 4.9 s. A seconds pendulum has a period of 2 s, so it would no longer be one.")],
  )),
  short("hp-s1", H(2), b("স্কেলার গুণফলের একটি উদাহরণ দাও।", "Give an example of a scalar (dot) product."), b("কাজ: W = F⃗ · s⃗", "Work: W = F⃗ · s⃗")),
  short("hp-s2", H(4), b("ঘূর্ণন গতিতে ভরের সমতুল্য রাশি কোনটি?", "In rotation, which quantity plays the part of mass?"), b("জড়তার ভ্রামক", "Moment of inertia")),
  short("hp-s3", H(7), b("ইয়ং-এর গুণাঙ্কের SI একক কী?", "What is the SI unit of Young's modulus?"), b("N m⁻² (Pa)")),
  short("hp-s4", H(6), b("কেপলারের দ্বিতীয় সূত্রটি লেখো।", "State Kepler's second law."), b("সূর্য ও কোনো গ্রহের সংযোজক রেখা সমান সময়ে সমান ক্ষেত্রফল অতিক্রম করে।", "The line joining the Sun and a planet sweeps out equal areas in equal times.")),
  short("hp-s5", H(10), b("পরম শূন্য তাপমাত্রা সেলসিয়াস স্কেলে কত?", "What is absolute zero on the Celsius scale?"), b("−273.15 °C")),
  fill("hp-f1", H(2), b("î · î = ___"), b("1"), ["1", "১"]),
  fill("hp-f2", H(2), b("î × î = ___"), b("0"), ["0", "০"]),
  fill("hp-f3", H(4), b("কৌণিক ভরবেগ L = I × ___", "Angular momentum L = I × ___"), b("ω"), ["ω", "w", "omega"]),
  fill("hp-f4", H(9), b("শব্দের তীব্রতা লেভেলের একক ___", "The unit of sound intensity level is the ___"), b("ডেসিবেল (dB)", "decibel (dB)"), ["ডেসিবেল", "decibel", "db"]),
  fill("hp-f5", H(10), b("বোল্টজম্যান ধ্রুবক k = R ÷ ___", "Boltzmann's constant k = R ÷ ___"), b("Nₐ (অ্যাভোগেড্রো সংখ্যা)", "Nₐ (Avogadro's number)"), ["na", "nₐ", "অ্যাভোগেড্রো সংখ্যা", "avogadro's number", "avogadro number", "avogadro"]),
  tf("hp-t1", H(2), b("দুটি ভেক্টরের ভেক্টর গুণফল একটি স্কেলার রাশি।", "The vector (cross) product of two vectors is a scalar."), false, b("ভেক্টর গুণফল একটি ভেক্টর।", "The cross product is a vector.")),
  tf("hp-t2", H(6), b("মেরু অঞ্চলে অভিকর্ষজ ত্বরণ বিষুবীয় অঞ্চলের চেয়ে বেশি।", "Gravitational acceleration is greater at the poles than at the equator."), true),
  tf("hp-t3", H(8), b("সরল ছন্দিত স্পন্দনে ত্বরণ সরণের সমানুপাতিক ও বিপরীতমুখী।", "In SHM, acceleration is proportional to displacement and opposite to it."), true),
  tf("hp-t4", H(9), b("স্থির তরঙ্গ শক্তিকে এক স্থান থেকে অন্য স্থানে বহন করে।", "A stationary wave carries energy from place to place."), false, b("স্থির তরঙ্গে শক্তি স্থানান্তরিত হয় না।", "A stationary wave does not transfer energy.")),
  tf("hp-t5", H(10), b("আদর্শ গ্যাসের অণুগুলোর মধ্যে কোনো আন্তঃআণবিক আকর্ষণ নেই বলে ধরা হয়।", "Ideal gas molecules are assumed to have no forces of attraction between them."), true),
];

export const BANK: BankQuestion[] = [...sscPhysics, ...sscMath, ...hscPhysics1];

/** Questions for a chapter, a subject or a class, optionally of one format. */
export const bankFor = (f: { classLevel?: string; subject?: string; chapter?: string; format?: QFormat }) =>
  BANK.filter((q) => (!f.classLevel || q.classLevel === f.classLevel) && (!f.subject || q.subject === f.subject) && (!f.chapter || q.chapter === f.chapter) && (!f.format || q.format === f.format));

/** Lenient check for typed answers: case, spaces and Bangla digits don't matter. */
export function fillMatches(q: Fill, typed: string): boolean {
  const norm = (s: string) => s.toLowerCase().replace(/[০-৯]/g, (d) => String("০১২৩৪৫৬৭৮৯".indexOf(d))).replace(/\s+/g, "").replace(/[()।.]/g, "");
  const t = norm(typed);
  return !!t && q.accept.some((a) => norm(a) === t);
}
