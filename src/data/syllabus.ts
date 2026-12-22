// NCTB syllabus by class and group: subject (paper) → chapters, in Bangla and English.
//
// Lessons are added by the টং team, never by teachers in the app. Accuracy rules (CLAUDE.md):
// - Chapter lists follow the NCTB books of the 2012 curriculum (SSC 9–10, HSC 11–12).
//   `verified: true` = entered with confidence it matches that book.
//   `verified: false` = probably right; the team must check it against the book.
// - Classes 6–8 moved to new books (2023 curriculum, later revised), so their chapter
//   lists stay empty until the team adds them from the current books.
// - The team should confirm which book edition schools use this year before launch.
import type { Bi, SubjectId } from "./types";

export type ClassLevel = "6" | "7" | "8" | "9-10" | "11-12";
export type StudyGroup = "science" | "business" | "humanities";

export const CLASSES: { id: ClassLevel; stage: "school" | "college"; label: Bi; exam?: string }[] = [
  { id: "6", stage: "school", label: { bn: "ষষ্ঠ শ্রেণি", en: "Class 6" } },
  { id: "7", stage: "school", label: { bn: "সপ্তম শ্রেণি", en: "Class 7" } },
  { id: "8", stage: "school", label: { bn: "অষ্টম শ্রেণি", en: "Class 8" } },
  { id: "9-10", stage: "school", label: { bn: "নবম-দশম (এসএসসি)", en: "Class 9–10 (SSC)" }, exam: "SSC" },
  { id: "11-12", stage: "college", label: { bn: "একাদশ-দ্বাদশ (এইচএসসি)", en: "Class 11–12 (HSC)" }, exam: "HSC" },
];
export const GROUPS: { id: StudyGroup; label: Bi }[] = [
  { id: "science", label: { bn: "বিজ্ঞান", en: "Science" } },
  { id: "business", label: { bn: "ব্যবসায় শিক্ষা", en: "Business Studies" } },
  { id: "humanities", label: { bn: "মানবিক", en: "Humanities" } },
];
/** Groups start in Class 9. */
export const hasGroups = (c?: string) => c === "9-10" || c === "11-12";
export const classOf = (id?: string) => CLASSES.find((c) => c.id === id);
export const groupOf = (id?: string) => GROUPS.find((g) => g.id === id);

export interface Chapter { id: string; n: number; name: Bi; verified: boolean }
export interface Subject {
  id: string;
  name: Bi;
  classLevel: ClassLevel;
  /** empty = every group */
  groups: StudyGroup[];
  /** the matching practice subject, so the MCQ test and flashcards can use it */
  topic?: SubjectId;
  chapters: Chapter[];
}

const ch = (prefix: string, verified: boolean, list: [string, string][]): Chapter[] =>
  list.map(([bn, en], i) => ({ id: `${prefix}-${i + 1}`, n: i + 1, name: { bn, en }, verified }));
const sub = (id: string, bn: string, en: string, classLevel: ClassLevel, groups: StudyGroup[] = [], chapters: Chapter[] = [], topic?: SubjectId): Subject =>
  ({ id, name: { bn, en }, classLevel, groups, chapters, topic });

const ALL: StudyGroup[] = [];
const SCI: StudyGroup[] = ["science"], BUS: StudyGroup[] = ["business"], HUM: StudyGroup[] = ["humanities"];

export const SUBJECTS: Subject[] = [
  // ---------- Classes 6–8: subjects only, chapters to be added from the current books ----------
  ...(["6", "7", "8"] as ClassLevel[]).flatMap((c) => [
    sub(`c${c}-bangla`, "বাংলা", "Bangla", c, ALL, [], "bangla"),
    sub(`c${c}-english`, "ইংরেজি", "English", c, ALL, [], "english"),
    sub(`c${c}-math`, "গণিত", "Mathematics", c, ALL, [], "math"),
    sub(`c${c}-science`, "বিজ্ঞান", "Science", c, ALL),
    sub(`c${c}-ict`, "ডিজিটাল প্রযুক্তি / তথ্য ও যোগাযোগ প্রযুক্তি", "Digital Technology / ICT", c, ALL, [], "ict"),
  ]),

  // ---------- Class 9–10 (SSC) ----------
  sub("ssc-bangla-1", "বাংলা ১ম পত্র", "Bangla 1st paper", "9-10", ALL, [], "bangla"),
  sub("ssc-bangla-2", "বাংলা ২য় পত্র", "Bangla 2nd paper", "9-10", ALL, [], "bangla"),
  sub("ssc-english-1", "ইংরেজি ১ম পত্র", "English 1st paper", "9-10", ALL, [], "english"),
  sub("ssc-english-2", "ইংরেজি ২য় পত্র", "English 2nd paper", "9-10", ALL, [], "english"),
  sub("ssc-math", "গণিত", "Mathematics", "9-10", ALL, ch("ssc-math", true, [
    ["বাস্তব সংখ্যা", "Real numbers"], ["সেট ও ফাংশন", "Sets and functions"], ["বীজগাণিতিক রাশি", "Algebraic expressions"],
    ["সূচক ও লগারিদম", "Exponents and logarithms"], ["এক চলকবিশিষ্ট সমীকরণ", "Equations in one variable"], ["রেখা, কোণ ও ত্রিভুজ", "Lines, angles and triangles"],
    ["ব্যবহারিক জ্যামিতি", "Practical geometry"], ["বৃত্ত", "Circles"], ["ত্রিকোণমিতিক অনুপাত", "Trigonometric ratios"],
    ["দূরত্ব ও উচ্চতা", "Distance and height"], ["বীজগাণিতিক অনুপাত ও সমানুপাত", "Algebraic ratio and proportion"],
    ["দুই চলকবিশিষ্ট সরল সহসমীকরণ", "Simple simultaneous equations in two variables"], ["সসীম ধারা", "Finite series"],
    ["অনুপাত, সদৃশতা ও প্রতিসমতা", "Ratio, similarity and symmetry"], ["ক্ষেত্রফল সম্পর্কিত উপপাদ্য ও সম্পাদ্য", "Theorems and constructions on area"],
    ["পরিমিতি", "Mensuration"], ["পরিসংখ্যান", "Statistics"],
  ]), "math"),
  sub("ssc-ict", "তথ্য ও যোগাযোগ প্রযুক্তি", "ICT", "9-10", ALL, [], "ict"),
  sub("ssc-physics", "পদার্থবিজ্ঞান", "Physics", "9-10", SCI, ch("ssc-phy", true, [
    ["ভৌত রাশি ও পরিমাপ", "Physical quantities and measurement"], ["গতি", "Motion"], ["বল", "Force"], ["কাজ, ক্ষমতা ও শক্তি", "Work, power and energy"],
    ["পদার্থের অবস্থা ও চাপ", "States of matter and pressure"], ["বস্তুর উপর তাপের প্রভাব", "Effect of heat on matter"], ["তরঙ্গ ও শব্দ", "Waves and sound"],
    ["আলোর প্রতিফলন", "Reflection of light"], ["আলোর প্রতিসরণ", "Refraction of light"], ["স্থির তড়িৎ", "Static electricity"], ["চল তড়িৎ", "Current electricity"],
    ["বিদ্যুতের চৌম্বক ক্রিয়া", "Magnetic effects of current"], ["আধুনিক পদার্থবিজ্ঞান ও ইলেকট্রনিক্স", "Modern physics and electronics"],
    ["জীবন বাঁচাতে পদার্থবিজ্ঞান", "Physics to save life"],
  ]), "physics"),
  sub("ssc-chemistry", "রসায়ন", "Chemistry", "9-10", SCI, ch("ssc-chem", true, [
    ["রসায়নের ধারণা", "Concepts of chemistry"], ["পদার্থের অবস্থা", "States of matter"], ["পদার্থের গঠন", "Structure of matter"], ["পর্যায় সারণি", "The periodic table"],
    ["রাসায়নিক বন্ধন", "Chemical bonds"], ["মোলের ধারণা ও রাসায়নিক গণনা", "The mole and chemical calculations"], ["রাসায়নিক বিক্রিয়া", "Chemical reactions"],
    ["রসায়ন ও শক্তি", "Chemistry and energy"], ["এসিড-ক্ষার সমতা", "Acid–base balance"], ["খনিজ সম্পদ: ধাতু-অধাতু", "Mineral resources: metals and non-metals"],
    ["খনিজ সম্পদ: জীবাশ্ম", "Mineral resources: fossil fuels"], ["আমাদের জীবনে রসায়ন", "Chemistry in our lives"],
  ]), "chemistry"),
  sub("ssc-biology", "জীববিজ্ঞান", "Biology", "9-10", SCI, ch("ssc-bio", true, [
    ["জীবন পাঠ", "Lessons on life"], ["জীবকোষ ও টিস্যু", "Cells and tissues"], ["কোষ বিভাজন", "Cell division"], ["জীবনীশক্তি", "Bioenergetics"],
    ["খাদ্য, পুষ্টি এবং পরিপাক", "Food, nutrition and digestion"], ["জীবে পরিবহন", "Transport in organisms"], ["গ্যাসীয় বিনিময়", "Exchange of gases"],
    ["রেচন প্রক্রিয়া", "Excretion"], ["দৃঢ়তা প্রদান ও চলন", "Support and movement"], ["সমন্বয়", "Coordination"], ["জীবের প্রজনন", "Reproduction in organisms"],
    ["জীবের বংশগতি ও বিবর্তন", "Heredity and evolution"], ["জীবের পরিবেশ", "Environment of organisms"], ["জীবপ্রযুক্তি", "Biotechnology"],
  ]), "biology"),
  sub("ssc-higher-math", "উচ্চতর গণিত", "Higher Mathematics", "9-10", SCI, ch("ssc-hmath", false, [
    ["সেট ও ফাংশন", "Sets and functions"], ["বীজগাণিতিক রাশি", "Algebraic expressions"], ["জ্যামিতি", "Geometry"], ["জ্যামিতিক অঙ্কন", "Geometric constructions"],
    ["সমীকরণ", "Equations"], ["অসমতা", "Inequalities"], ["অসীম ধারা", "Infinite series"], ["ত্রিকোণমিতি", "Trigonometry"],
    ["সূচকীয় ও লগারিদমীয় ফাংশন", "Exponential and logarithmic functions"], ["দ্বিপদী বিস্তৃতি", "Binomial expansion"], ["স্থানাঙ্ক জ্যামিতি", "Coordinate geometry"],
    ["সমতলীয় ভেক্টর", "Plane vectors"], ["ঘন জ্যামিতি", "Solid geometry"], ["সম্ভাবনা", "Probability"],
  ]), "math"),
  sub("ssc-general-science", "বিজ্ঞান", "General Science", "9-10", [...BUS, ...HUM]),
  sub("ssc-accounting", "হিসাববিজ্ঞান", "Accounting", "9-10", BUS),
  sub("ssc-finance", "ফিন্যান্স ও ব্যাংকিং", "Finance and Banking", "9-10", BUS),
  sub("ssc-entrepreneurship", "ব্যবসায় উদ্যোগ", "Business Entrepreneurship", "9-10", BUS),
  sub("ssc-history", "বাংলাদেশের ইতিহাস ও বিশ্বসভ্যতা", "History of Bangladesh and World Civilisation", "9-10", HUM),
  sub("ssc-geography", "ভূগোল ও পরিবেশ", "Geography and Environment", "9-10", HUM),
  sub("ssc-civics", "পৌরনীতি ও নাগরিকতা", "Civics and Citizenship", "9-10", HUM),
  sub("ssc-economics", "অর্থনীতি", "Economics", "9-10", HUM),

  // ---------- Class 11–12 (HSC) ----------
  sub("hsc-bangla-1", "বাংলা ১ম পত্র", "Bangla 1st paper", "11-12", ALL, [], "bangla"),
  sub("hsc-bangla-2", "বাংলা ২য় পত্র", "Bangla 2nd paper", "11-12", ALL, [], "bangla"),
  sub("hsc-english-1", "ইংরেজি ১ম পত্র", "English 1st paper", "11-12", ALL, [], "english"),
  sub("hsc-english-2", "ইংরেজি ২য় পত্র", "English 2nd paper", "11-12", ALL, [], "english"),
  sub("hsc-ict", "তথ্য ও যোগাযোগ প্রযুক্তি", "ICT", "11-12", ALL, [], "ict"),
  sub("hsc-physics-1", "পদার্থবিজ্ঞান ১ম পত্র", "Physics 1st paper", "11-12", SCI, ch("hsc-phy1", true, [
    ["ভৌতজগৎ ও পরিমাপ", "Physical world and measurement"], ["ভেক্টর", "Vectors"], ["গতিবিদ্যা", "Kinematics"], ["নিউটনিয়ান বলবিদ্যা", "Newtonian mechanics"],
    ["কাজ, শক্তি ও ক্ষমতা", "Work, energy and power"], ["মহাকর্ষ ও অভিকর্ষ", "Gravitation and gravity"], ["পদার্থের গাঠনিক ধর্ম", "Structural properties of matter"],
    ["পর্যাবৃত্ত গতি", "Periodic motion"], ["তরঙ্গ", "Waves"], ["আদর্শ গ্যাস ও গ্যাসের গতিতত্ত্ব", "Ideal gases and kinetic theory"],
  ]), "physics"),
  sub("hsc-physics-2", "পদার্থবিজ্ঞান ২য় পত্র", "Physics 2nd paper", "11-12", SCI, ch("hsc-phy2", true, [
    ["তাপগতিবিদ্যা", "Thermodynamics"], ["স্থির তড়িৎ", "Static electricity"], ["চল তড়িৎ", "Current electricity"], ["তড়িৎ প্রবাহের চৌম্বক ক্রিয়া ও চুম্বকত্ব", "Magnetic effects of current and magnetism"],
    ["তাড়িতচৌম্বক আবেশ ও পরিবর্তী প্রবাহ", "Electromagnetic induction and alternating current"], ["জ্যামিতিক আলোকবিজ্ঞান", "Geometrical optics"], ["ভৌত আলোকবিজ্ঞান", "Physical optics"],
    ["আধুনিক পদার্থবিজ্ঞানের সূচনা", "Introduction to modern physics"], ["পরমাণুর মডেল এবং নিউক্লিয়ার পদার্থবিজ্ঞান", "Atomic models and nuclear physics"],
    ["সেমিকন্ডাক্টর ও ইলেকট্রনিক্স", "Semiconductors and electronics"], ["জ্যোতির্বিজ্ঞান", "Astronomy"],
  ]), "physics"),
  sub("hsc-chemistry-1", "রসায়ন ১ম পত্র", "Chemistry 1st paper", "11-12", SCI, ch("hsc-chem1", true, [
    ["ল্যাবরেটরির নিরাপদ ব্যবহার", "Safe use of the laboratory"], ["গুণগত রসায়ন", "Qualitative chemistry"], ["মৌলের পর্যায়বৃত্ত ধর্ম ও রাসায়নিক বন্ধন", "Periodic properties and chemical bonding"],
    ["রাসায়নিক পরিবর্তন", "Chemical change"], ["কর্মমুখী রসায়ন", "Vocational chemistry"],
  ]), "chemistry"),
  sub("hsc-chemistry-2", "রসায়ন ২য় পত্র", "Chemistry 2nd paper", "11-12", SCI, ch("hsc-chem2", true, [
    ["পরিবেশ রসায়ন", "Environmental chemistry"], ["জৈব রসায়ন", "Organic chemistry"], ["পরিমাণগত রসায়ন", "Quantitative chemistry"], ["তড়িৎ রসায়ন", "Electrochemistry"],
    ["অর্থনৈতিক রসায়ন", "Economic chemistry"],
  ]), "chemistry"),
  sub("hsc-biology-1", "জীববিজ্ঞান ১ম পত্র (উদ্ভিদবিজ্ঞান)", "Biology 1st paper (Botany)", "11-12", SCI, [], "biology"),
  sub("hsc-biology-2", "জীববিজ্ঞান ২য় পত্র (প্রাণিবিজ্ঞান)", "Biology 2nd paper (Zoology)", "11-12", SCI, [], "biology"),
  sub("hsc-higher-math-1", "উচ্চতর গণিত ১ম পত্র", "Higher Mathematics 1st paper", "11-12", SCI, ch("hsc-hmath1", false, [
    ["ম্যাট্রিক্স ও নির্ণায়ক", "Matrices and determinants"], ["ভেক্টর", "Vectors"], ["সরলরেখা", "Straight lines"], ["বৃত্ত", "Circles"], ["বিন্যাস ও সমাবেশ", "Permutations and combinations"],
    ["ত্রিকোণমিতিক অনুপাত", "Trigonometric ratios"], ["সংযুক্ত কোণের ত্রিকোণমিতিক অনুপাত", "Trigonometric ratios of associated angles"],
    ["ফাংশন ও ফাংশনের লেখচিত্র", "Functions and their graphs"], ["অন্তরীকরণ", "Differentiation"], ["যোগজীকরণ", "Integration"],
  ]), "math"),
  sub("hsc-higher-math-2", "উচ্চতর গণিত ২য় পত্র", "Higher Mathematics 2nd paper", "11-12", SCI, ch("hsc-hmath2", false, [
    ["বাস্তব সংখ্যা ও অসমতা", "Real numbers and inequalities"], ["যোগাশ্রয়ী প্রোগ্রাম", "Linear programming"], ["জটিল সংখ্যা", "Complex numbers"],
    ["বহুপদী ও বহুপদী সমীকরণ", "Polynomials and polynomial equations"], ["দ্বিপদী বিস্তৃতি", "Binomial expansion"], ["কণিক", "Conics"],
    ["বিপরীত ত্রিকোণমিতিক ফাংশন ও ত্রিকোণমিতিক সমীকরণ", "Inverse trigonometric functions and equations"], ["স্থিতিবিদ্যা", "Statics"],
    ["সমতলে বস্তুকণার গতি", "Motion of a particle in a plane"], ["বিস্তার পরিমাপ ও সম্ভাবনা", "Measures of dispersion and probability"],
  ]), "math"),
  ...([
    ["accounting", "হিসাববিজ্ঞান", "Accounting", BUS], ["management", "ব্যবসায় সংগঠন ও ব্যবস্থাপনা", "Business Organisation and Management", BUS],
    ["finance", "ফিন্যান্স, ব্যাংকিং ও বিমা", "Finance, Banking and Insurance", BUS], ["marketing", "উৎপাদন ব্যবস্থাপনা ও বিপণন", "Production Management and Marketing", BUS],
    ["economics", "অর্থনীতি", "Economics", HUM], ["civics", "পৌরনীতি ও সুশাসন", "Civics and Good Governance", HUM], ["history", "ইতিহাস", "History", HUM],
    ["logic", "যুক্তিবিদ্যা", "Logic", HUM], ["sociology", "সমাজবিজ্ঞান", "Sociology", HUM], ["geography", "ভূগোল", "Geography", HUM],
  ] as [string, string, string, StudyGroup[]][]).flatMap(([id, bn, en, g]) => [
    sub(`hsc-${id}-1`, `${bn} ১ম পত্র`, `${en} 1st paper`, "11-12", g),
    sub(`hsc-${id}-2`, `${bn} ২য় পত্র`, `${en} 2nd paper`, "11-12", g),
  ]),
];

/** The subjects a student takes: everyone's subjects plus their group's. */
export const subjectsFor = (classLevel?: string, group?: string) =>
  SUBJECTS.filter((s) => s.classLevel === classLevel && (!s.groups.length || !group || s.groups.includes(group as StudyGroup)));
export const subjectOf = (id?: string) => SUBJECTS.find((s) => s.id === id);
export const chapterOf = (subjectId?: string, chapterId?: string) => subjectOf(subjectId)?.chapters.find((c) => c.id === chapterId);
/** Chapters the টং team still has to check against the book. */
export const unverified = () => SUBJECTS.flatMap((s) => s.chapters.filter((c) => !c.verified).map((c) => ({ subject: s, chapter: c })));
