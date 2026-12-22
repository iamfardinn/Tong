// "My boxes": every file shared with someone, sorted into topic boxes by its name
// and chat, so it can be found again by keyword weeks later.
import type { Bi, Chat, Message } from "./types";

const SUBJECTS: [string, Bi, RegExp][] = [
  // most specific first: "higher math" before "math"
  ["higher-math", { bn: "উচ্চতর গণিত", en: "Higher Maths" }, /higher\s*math|h\.?\s*math|উচ্চতর\s*গণিত/i],
  ["physics", { bn: "পদার্থবিজ্ঞান", en: "Physics" }, /phys|পদার্থ/i],
  ["chemistry", { bn: "রসায়ন", en: "Chemistry" }, /chem|রসায়ন|রসায়ন/i],
  ["biology", { bn: "জীববিজ্ঞান", en: "Biology" }, /\bbio|botany|zoology|জীব|উদ্ভিদ|প্রাণি/i],
  ["math", { bn: "গণিত", en: "Maths" }, /math|algebra|geometry|trigon|গণিত|বীজগণিত|জ্যামিতি/i],
  ["ict", { bn: "আইসিটি", en: "ICT" }, /\bict\b|তথ্য\s*ও\s*যোগাযোগ|আইসিটি/i],
  ["bangla", { bn: "বাংলা", en: "Bangla" }, /bangla|bengali|বাংলা/i],
  ["english", { bn: "ইংরেজি", en: "English" }, /english|grammar|ইংরেজি/i],
  ["accounting", { bn: "হিসাববিজ্ঞান", en: "Accounting" }, /account|হিসাব/i],
  ["finance", { bn: "ফিন্যান্স", en: "Finance" }, /finance|banking|ফিন্যান্স|ব্যাংকিং/i],
  ["economics", { bn: "অর্থনীতি", en: "Economics" }, /econ|অর্থনীতি/i],
  ["history", { bn: "ইতিহাস", en: "History" }, /history|ইতিহাস/i],
  ["geography", { bn: "ভূগোল", en: "Geography" }, /geograph|ভূগোল/i],
  ["civics", { bn: "পৌরনীতি", en: "Civics" }, /civics|পৌরনীতি/i],
];
const KINDS: [Bi, RegExp][] = [
  [{ bn: "বহুনির্বাচনি", en: "MCQ" }, /mcq|বহুনির্বাচনি|এমসিকিউ/i],
  [{ bn: "সৃজনশীল", en: "Creative" }, /\bcq\b|creative|সৃজনশীল/i],
  [{ bn: "সাজেশন", en: "Suggestion" }, /suggest|সাজেশন/i],
  [{ bn: "নোট", en: "Notes" }, /note|নোট|lecture|লেকচার|sheet|শিট/i],
  [{ bn: "প্রশ্ন", en: "Questions" }, /question|প্রশ্ন|board|বোর্ড|model\s*test|মডেল/i],
  [{ bn: "সমাধান", en: "Solutions" }, /solution|সমাধান|answer|উত্তর/i],
];
const PAPER: [number, RegExp][] = [[1, /1st|first|১ম|প্রথম/i], [2, /2nd|second|২য়|২য়|দ্বিতীয়/i]];

export interface Box { key: string; label: Bi }
export const OTHER: Box = { key: "other", label: { bn: "অন্যান্য", en: "Other" } };

/** The box a file belongs in, and keyword tags, from its name (and the chat it came from). */
export function classify(name: string, chatName = ""): { box: Box; tags: Bi[] } {
  const hay = `${name} ${chatName}`;
  const own = SUBJECTS.find(([, , re]) => re.test(name)) ?? SUBJECTS.find(([, , re]) => re.test(chatName));
  const paper = PAPER.find(([, re]) => re.test(name))?.[0];
  const tags = KINDS.filter(([, re]) => re.test(hay)).map(([label]) => label);
  if (!own) return { box: OTHER, tags };
  const [key, label] = own;
  const p = paper ? { bn: ` ${paper === 1 ? "১ম" : "২য়"} পত্র`, en: ` ${paper === 1 ? "1st" : "2nd"} paper` } : { bn: "", en: "" };
  return { box: { key: paper ? `${key}-${paper}` : key, label: { bn: label.bn + p.bn, en: label.en + p.en } }, tags };
}

export interface FileItem { m: Message; chat: Chat; box: Box; tags: Bi[] }

/** Every file and photo in my chats, newest first, with its box (a manual choice wins). */
export function indexFiles(messages: Message[], chats: Chat[], hidden: (m: Message) => boolean, override: Record<string, Box>): FileItem[] {
  return messages
    .filter((m) => m.media && (m.media.kind === "file" || m.media.kind === "photo") && !m.deleted && !hidden(m))
    .flatMap((m) => {
      const chat = chats.find((c) => c.id === m.chatId);
      if (!chat) return [];
      const c = classify(`${m.media!.name} ${m.text}`, chat.name);
      return [{ m, chat, box: override[m.media!.id] ?? c.box, tags: c.tags }];
    })
    .sort((a, b) => b.m.at - a.m.at);
}

/** Every word must appear somewhere: file name, box, tags, chat, sender or message. */
export function matches(f: FileItem, query: string, sender = ""): boolean {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return true;
  const hay = [f.m.media!.name, f.m.text, f.box.label.bn, f.box.label.en, ...f.tags.flatMap((t) => [t.bn, t.en]), f.chat.name, sender].join(" ").toLowerCase();
  return words.every((w) => hay.includes(w));
}

/** Boxes with their files, biggest first; Other last. */
export function groupBoxes(files: FileItem[]): { box: Box; files: FileItem[] }[] {
  const map = new Map<string, { box: Box; files: FileItem[] }>();
  for (const f of files) (map.get(f.box.key) ?? map.set(f.box.key, { box: f.box, files: [] }).get(f.box.key)!).files.push(f);
  return [...map.values()].sort((a, b) => Number(a.box.key === "other") - Number(b.box.key === "other") || b.files.length - a.files.length);
}
