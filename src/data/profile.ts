// Choices for personalising a profile, in Bangla and English.
import type { Bi } from "./types";

export const AVATARS = ["😎", "🦁", "🐯", "🦊", "🐼", "🐸", "👾", "🤖", "🧋", "🍵", "🏏", "⚽", "🎧", "🎮", "📚", "🌸", "🌙", "⚡", "🔥", "🫶"];

export const STATUSES: Bi[] = [
  { bn: "📚 পড়ছি", en: "📚 Studying" },
  { bn: "🎮 গেমিং", en: "🎮 Gaming" },
  { bn: "🏏 খেলা দেখছি", en: "🏏 Watching the match" },
  { bn: "🍵 চা-আড্ডা", en: "🍵 Tea and adda" },
  { bn: "🎧 গান শুনছি", en: "🎧 Listening to music" },
  { bn: "📝 পরীক্ষা চলছে", en: "📝 Exams on" },
  { bn: "😴 ঘুমাচ্ছি", en: "😴 Sleeping" },
  { bn: "🔌 লোডশেডিং", en: "🔌 Load-shedding" },
];

export const INTERESTS: { id: string; label: Bi }[] = [
  { id: "cricket", label: { bn: "🏏 ক্রিকেট", en: "🏏 Cricket" } },
  { id: "football", label: { bn: "⚽ ফুটবল", en: "⚽ Football" } },
  { id: "anime", label: { bn: "🍥 অ্যানিমে", en: "🍥 Anime" } },
  { id: "kdrama", label: { bn: "🎬 কে-ড্রামা", en: "🎬 K-drama" } },
  { id: "movies", label: { bn: "🍿 সিনেমা", en: "🍿 Movies" } },
  { id: "music", label: { bn: "🎸 গান", en: "🎸 Music" } },
  { id: "gaming", label: { bn: "🎮 গেমিং", en: "🎮 Gaming" } },
  { id: "coding", label: { bn: "💻 কোডিং", en: "💻 Coding" } },
  { id: "art", label: { bn: "🎨 আঁকা", en: "🎨 Art" } },
  { id: "photo", label: { bn: "📸 ছবি তোলা", en: "📸 Photography" } },
  { id: "books", label: { bn: "📖 বই", en: "📖 Books" } },
  { id: "debate", label: { bn: "🎤 বিতর্ক", en: "🎤 Debate" } },
  { id: "travel", label: { bn: "🧳 ঘোরাঘুরি", en: "🧳 Travel" } },
  { id: "food", label: { bn: "🍛 খাওয়াদাওয়া", en: "🍛 Food" } },
  { id: "memes", label: { bn: "😂 মিম", en: "😂 Memes" } },
  { id: "fitness", label: { bn: "💪 জিম", en: "💪 Fitness" } },
];
export const MAX_INTERESTS = 6;

export const CITIES: { id: string; label: Bi }[] = [
  { id: "dhaka", label: { bn: "ঢাকা", en: "Dhaka" } },
  { id: "chattogram", label: { bn: "চট্টগ্রাম", en: "Chattogram" } },
  { id: "rajshahi", label: { bn: "রাজশাহী", en: "Rajshahi" } },
  { id: "khulna", label: { bn: "খুলনা", en: "Khulna" } },
  { id: "barishal", label: { bn: "বরিশাল", en: "Barishal" } },
  { id: "sylhet", label: { bn: "সিলেট", en: "Sylhet" } },
  { id: "rangpur", label: { bn: "রংপুর", en: "Rangpur" } },
  { id: "mymensingh", label: { bn: "ময়মনসিংহ", en: "Mymensingh" } },
];

export const BATCHES: Bi[] = [
  { bn: "এসএসসি ২০২৬", en: "SSC 2026" },
  { bn: "এইচএসসি ২০২৬", en: "HSC 2026" },
  { bn: "এইচএসসি ২০২৭", en: "HSC 2027" },
  { bn: "এডমিশন ২০২৭", en: "Admission 2027" },
  { bn: "ভার্সিটি", en: "University" },
  { bn: "পাস করেছি", en: "Graduated" },
];

/** Month names, for birthdays. */
export const MONTHS: { bn: string; en: string }[] = [
  ["জানুয়ারি", "January"], ["ফেব্রুয়ারি", "February"], ["মার্চ", "March"], ["এপ্রিল", "April"], ["মে", "May"], ["জুন", "June"],
  ["জুলাই", "July"], ["আগস্ট", "August"], ["সেপ্টেম্বর", "September"], ["অক্টোবর", "October"], ["নভেম্বর", "November"], ["ডিসেম্বর", "December"],
].map(([bn, en]) => ({ bn, en }));
/** Days in a month, counting 29 February (a birthday has no year). */
export const daysIn = (month: number) => (month === 2 ? 29 : [4, 6, 9, 11].includes(month) ? 30 : 31);
