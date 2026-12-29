// টং-এর মামা in group chats. Everyone in the group sees these, so Mama never says anything free-form:
// a message holds only a short code ({ k: kind, n: a name, i: a random number }) that the database made,
// and each phone turns it into words here, in the reader's own language.
// Where: friends/study groups (he also posts on his own there) and the open lounge (only when called).
// Never in anonymous rooms, coaching/class/teacher groups or one-to-one chats.
import type { Bi, Chat } from "./types";
import { talkInGroup } from "./mamaSmallTalk";

export type MamaKind = "hello" | "hi" | "tea" | "question" | "joke" | "who" | "help" | "welcome" | "bday" | "quiet" | "talk";
export interface MamaMsg { k: MamaKind; n?: string; i?: number; t?: string } // t: a conversation topic (talk)

/** Kinds anyone can ask for with "@মামা …". */
export const CALLS: MamaKind[] = ["hi", "tea", "question", "joke", "who", "help"];

/** Questions for the whole group: light, fun, nothing personal. */
const GROUP_QUESTIONS: Bi[] = [
  { bn: "সবাই বলো তো, জীবনের সেরা ফুচকা কোথায় খাইছো?", en: "Everyone: where did you have the best fuchka of your life?" },
  { bn: "সমুদ্র না পাহাড়? এক শব্দে উত্তর দাও সবাই!", en: "Sea or hills? One word each!" },
  { bn: "এই গ্রুপে সবচেয়ে বেশি দেরি কইরা আসে কে? সৎ উত্তর চাই, হা হা।", en: "Who in this group is always late? Honest answers only, ha!" },
  { bn: "পরের ছুটিতে সবাই মিলে কোথায় যাওয়া যায়?", en: "Where should this group go together next holiday?" },
  { bn: "সবার প্রিয় চা: দুধ চা না রং চা?", en: "Everyone's tea: milk or plain?" },
  { bn: "এখন কোন গানটা সবাই শুনতেছো? একটা কইরা নাম দাও।", en: "What song is everyone listening to? One each." },
  { bn: "বৃষ্টির দিনে সেরা খাবার কোনটা? খিচুড়ি ছাড়া আর কিছু আছে নাকি?", en: "Best rainy-day food? Is there anything besides khichuri?" },
  { bn: "ছোটবেলার কোন খেলাটা আবার খেলতে ইচ্ছা করে?", en: "Which childhood game would you play again?" },
  { bn: "একটা জাদুর ক্ষমতা পাইলে কে কী নিবা?", en: "If you could have one superpower, what would each of you pick?" },
  { bn: "এই গ্রুপের সবচেয়ে মজার স্মৃতিটা কী?", en: "What's this group's funniest memory?" },
  { bn: "সবাই একটা কইরা ভালো সিনেমা বা নাটকের নাম বলো।", en: "Everyone name one good film or drama." },
  { bn: "আম না কাঁঠাল? এই নিয়া ঝগড়া শুরু হোক!", en: "Mango or jackfruit? Let the debate begin!" },
  { bn: "এই সপ্তাহের সবচেয়ে ভালো খবরটা কার কী?", en: "What's everyone's best news this week?" },
  { bn: "পরীক্ষার আগের রাতে কে কী করো? সত্যি কইরা!", en: "What does everyone do the night before an exam? Honestly!" },
  { bn: "সবচেয়ে প্রিয় ঋতু কোনটা, আর কেন?", en: "Favourite season, and why?" },
  { bn: "ক্রিকেট না ফুটবল? দল ভাগ হয়ে যাক!", en: "Cricket or football? Pick your side!" },
  { bn: "দশ বছর পর এই গ্রুপটা কোথায় দেখা করবে?", en: "Where will this group meet up in ten years?" },
  { bn: "সবার ফোনের শেষ ছবিটা কীসের? (দেখাইতে হবে না, শুধু বলো!)", en: "What's the last photo on your phone? (Just say, no need to show!)" },
  { bn: "সবচেয়ে ভালো শিঙ্গাড়া কোন দোকানের?", en: "Which shop makes the best singara?" },
  { bn: "এই গ্রুপে কার রান্না সবচেয়ে ভালো?", en: "Who in this group cooks best?" },
  { bn: "একদিন ফোন ছাড়া থাকতে পারবা কে কে?", en: "Who here could last a whole day without a phone?" },
  { bn: "সবাই একটা কইরা স্বপ্নের কাজের নাম বলো।", en: "Everyone name a dream job." },
  { bn: "এই মাসে নতুন কী শিখছো সবাই?", en: "What has everyone learned this month?" },
  { bn: "পড়ার সময় সবাই কী শোনো, গান না চুপচাপ?", en: "Music or silence while studying?" },
];

const JOKES: Bi[] = [
  { bn: "শিক্ষক: 'হোমওয়ার্ক কই?' ছাত্র: 'স্যার, ওয়াইফাই ছিল না, ক্লাউডে আটকায় গেছে।' 😄", en: "Teacher: 'Where's your homework?' Student: 'No Wi-Fi, sir, it's stuck in the cloud.' 😄" },
  { bn: "আমার কেটলি আর আমি একই রকম: সকালে গরম, রাতে ঠান্ডা, হা হা! ☕", en: "My kettle and I are alike: hot in the morning, cold at night, ha! ☕" },
  { bn: "পরীক্ষার হলে সবচেয়ে বড় মিথ্যা: 'আমি কিছুই পড়ি নাই' (তারপর এ-প্লাস)। 😄", en: "Biggest lie in the exam hall: 'I didn't study at all' (then gets an A+). 😄" },
  { bn: "ঢাকার জ্যামে বইসা থাকতে থাকতে একজন পুরা উপন্যাস লিখা ফালাইছে। দ্বিতীয় খণ্ড আসতেছে, পরের জ্যামে। 🚗", en: "Someone wrote a whole novel stuck in Dhaka traffic. Part two is coming, next traffic jam. 🚗" },
  { bn: "মা: 'ফোনটা রাখো।' আমি রাখলাম... টেবিলে, চোখের সামনে। 📱", en: "Mum: 'Put the phone down.' I did... on the table, right in front of me. 📱" },
  { bn: "গ্রুপ প্রজেক্ট মানে: একজন কাজ করে, বাকিরা 'ভাই, তুই তো পারবি' বলে। 😄", en: "Group project: one person works, the rest say 'you've got this, bro'. 😄" },
  { bn: "আমি তিনবার চিনি দিলাম, চা তবুও তোমাদের মতো মিষ্টি হইলো না, হা হা। ☕", en: "Three spoons of sugar and the tea still isn't as sweet as you lot, ha! ☕" },
  { bn: "এলার্ম: ৬টা, ৬:০৫, ৬:১০, ৬:১৫... ঘুম: আমি জিতছি। ⏰", en: "Alarm: 6:00, 6:05, 6:10, 6:15... Sleep: I win. ⏰" },
  { bn: "বাংলাদেশের খেলা থাকলে আমার টং-এ চা না, শুধু চিল্লানি বিক্রি হয়! 🏏", en: "On match days my stall sells more shouting than tea! 🏏" },
  { bn: "রিকশাওয়ালা মামা: 'কই যাইবেন?' আমি: 'জীবনে কোথায় যাবো, এখনো জানি না।' 😄", en: "Rickshaw driver: 'Where to?' Me: 'In life? Still figuring it out.' 😄" },
];

const pick = <T,>(list: T[], i = 0) => list[Math.abs(i) % list.length];

/** Mama's words for a group message, in one language. */
export function mamaText(m: MamaMsg, lang: "bn" | "en", at = Date.now()): string {
  const bn = lang === "bn";
  const n = m.n ?? (bn ? "কেউ একজন" : "Someone");
  switch (m.k) {
    case "hello": return bn ? "নতুন আড্ডা! আমি মামা, এই টং-এর মালিক। কিছু লাগলে \"@মামা\" লিখো: চা, প্রশ্ন, কৌতুক, কে কে আসবা... সব আছে। ☕" : "A new hangout! I'm Mama, I run this stall. Write \"@mama\" any time: tea, a question, a joke, who's coming... ☕";
    case "talk": return talkInGroup(m.t ?? "", m.i ?? 0, m.n ?? "", lang, at);
    case "hi": return bn ? `কী খবর ${n}? মামা হাজির! চা দিমু? ☕` : `Hey ${n}! Mama's here. Tea? ☕`;
    case "tea": return bn ? `☕☕☕ ${n} সবার জন্য চা অর্ডার দিছে! কড়া লিকার, গরম গরম। আড্ডা জমুক!` : `☕☕☕ ${n} ordered tea for everyone! Strong and hot. Let the adda begin!`;
    case "question": return (bn ? "মামার প্রশ্ন: " : "Mama's question: ") + pick(GROUP_QUESTIONS, m.i)[lang];
    case "joke": return pick(JOKES, m.i)[lang];
    case "who": return bn ? `${n} জানতে চায়: কে কে আসতেছো? আসলে 👍 দাও, না পারলে 😢।` : `${n} wants to know: who's coming? React 👍 if you're in, 😢 if you can't.`;
    case "help": return bn ? "আমারে যা বলতে পারো: \"@মামা চা\" (সবার জন্য চা), \"@মামা প্রশ্ন\" (মজার প্রশ্ন), \"@মামা কৌতুক\", \"@মামা কে কে আসবা\"। আর জন্মদিন, নতুন বন্ধু আসলে আমি নিজেই বলমু।" : "Try: \"@mama tea\" (tea for all), \"@mama question\" (a fun question), \"@mama joke\", \"@mama who's coming\". I'll also speak up for birthdays and new friends.";
    case "welcome": return bn ? `স্বাগতম ${n}! টং-এ নতুন মুখ, এক কাপ চা ফ্রি। সবাই একটা হাই দাও! 👋` : `Welcome ${n}! A new face at the stall, first tea's free. Everyone say hi! 👋`;
    case "bday": return bn ? `🎂 আজ ${n}-এর জন্মদিন! সবাই শুভেচ্ছা জানাও। আজকের চা মামার পক্ষ থেকে! ☕` : `🎂 It's ${n}'s birthday today! Send your wishes. Tea's on Mama today! ☕`;
    case "quiet": return bn ? "এই গ্রুপের কাপটা অনেকদিন ঠান্ডা পইড়া আছে, মামা। কে প্রথম একটা হাই দিবা? ☕" : "This group's cup has gone cold. Who'll be first to say hi? ☕";
  }
}

/** "@মামা চা" → "tea". Null if the message doesn't call Mama. */
export function mamaCall(text: string): MamaKind | null {
  const t = text.toLowerCase();
  if (!/@(মামা|mama)\b|@মামা/.test(t)) return null;
  const rest = t.replace(/@(মামা|mama)/g, " ");
  if (/(^|\s)(চা|cha|tea|chai)(\s|$|\?|!)|চা দাও|cha dao|tea for/.test(rest) && !/\b(chai na|cha na)\b/.test(rest)) return "tea";
  if (/প্রশ্ন|proshno|question|q\b|quiz/.test(rest)) return "question";
  if (/কৌতুক|জোক|হাসা|koutuk|joke|funny|hasao/.test(rest)) return "joke";
  if (/কে কে|কারা|আসবা|আসবে|যাবা|ke ke|kara|asba|jaba|who'?s coming|who is coming|who all|who will come|who wants|coming\b|plan\b/.test(rest)) return "who";
  if (/সাহায্য|কী পারো|কি পারো|help|ki paro|what can/.test(rest)) return "help";
  return "hi";
}

/** Where Mama may speak in a chat: "friends" (also on his own), "lounge" (only when called), or nowhere. */
export function mamaPlace(c: Chat | undefined, hasTeacher: boolean): "friends" | "lounge" | null {
  if (!c || c.kind !== "group" || c.anonOnly) return null;
  if (c.open) return "lounge";
  if (c.groupType === "friends" || c.groupType === "study" || (!c.groupType && !hasTeacher)) return "friends";
  return null;
}
