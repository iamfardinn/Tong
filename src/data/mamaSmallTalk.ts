// টং-এর মামা's everyday talk: greetings, how are you, tea, food, feelings, weather, jokes, riddles, facts,
// the time and date, simple maths, goodbyes... in Bangla, Banglish and English. No AI: word matching.
// Each topic has a few replies and Mama picks a different one each time, so he doesn't repeat himself.
// Owner (Dec 2026): "Mama can't answer easy English or Bangla questions; give him tons of normal conversation."
// To add more: append a new T(...) with its words and replies. Phrases (with a space) count double.
import type { Bi } from "./types";

type Ctx = { name: string; now: Date };
type Say = Bi | ((c: Ctx) => Bi);
interface Talk { id: string; words: string[]; says: Say[]; chips?: { label: Bi; value: string }[]; link?: { path: string; label: Bi } }

const T = (id: string, words: string[], says: ([string, string] | Say)[], extra: Partial<Talk> = {}): Talk => ({
  id, words, says: (says as unknown[]).map((x) => (Array.isArray(x) ? { bn: x[0], en: x[1] } : x)) as Say[], ...extra,
});

// ---------- matching (same rules as the rest of Mama: short words must be whole words) ----------
const BN_DIGITS = "০১২৩৪৫৬৭৮৯";
export const normTalk = (t: string) => t.toLowerCase().replace(/[০-৯]/g, (d) => String(BN_DIGITS.indexOf(d))).replace(/[’']/g, "'").replace(/\s+/g, " ").trim();
const tokens = (t: string) => t.split(/[\s,.!?।:;()"'@-]+/).filter(Boolean);
const hit = (t: string, w: string) => {
  if (w.includes(" ") || w.length > 4) return t.includes(w);
  if (/[^\x00-\x7f]/.test(w) && w.length >= 3) return tokens(t).some((x) => x.startsWith(w));
  return tokens(t).includes(w);
};
const bnNum = (n: number | string) => String(n).replace(/\d/g, (d) => BN_DIGITS[Number(d)]);
const dhaka = (now: Date, o: Intl.DateTimeFormatOptions, bn: boolean) => new Intl.DateTimeFormat(bn ? "bn-BD" : "en-GB", { timeZone: "Asia/Dhaka", ...o }).format(now);

/** Which language the student wrote in: Bangla script or Banglish → "bn", plain English → "en". */
const BANGLISH = ["ami", "amar", "amake", "tumi", "tomar", "tomake", "apni", "apnar", "ki", "keno", "kothay", "kemon", "acho", "achen", "achi", "aso", "valo", "bhalo", "nai", "kori", "koro", "korbo", "korsi", "korchi", "korte", "hobe", "hoise", "hoyeche", "ase", "ache", "kal", "aj", "ajke", "ekhon", "onek", "khub", "bhai", "apu", "jabo", "khabo", "khaiso", "dao", "dio", "bolo", "shuno", "sotti", "accha", "acha", "thik", "mama", "kisu", "kichu", "pari", "parbo", "lage", "lagche", "lagse", "jani", "jano", "bujhi", "dekho", "chai", "nam", "baje", "koyta", "koto", "keu", "kar", "ke", "tui", "tor", "hoy", "na",
  "ammu", "abbu", "amma", "abba", "bokse", "boklo", "kharap", "mon", "lagse", "lage", "gese", "geche", "gelo", "dekhi", "dekhbo", "shob", "sob", "amra", "tomra", "oi", "eita", "oita", "eta", "ota",
  "korse", "korlam", "korlo", "korbe", "jai", "gelam", "porbo", "porte", "pora", "porsi", "khawa", "khaisi", "ghum", "ghumabo", "bari", "basa", "basay", "keno", "hocche", "hoitese", "hoise", "parina", "pari", "lagtese",
  "dhadha", "golpo", "bolo", "shono", "jinish", "manush", "bondhu", "taka", "current", "khela", "gaan", "kemne", "kivabe", "kothay", "koi", "ekta", "duita", "aro", "abar", "shudhu", "ar", "o", "to", "naki", "re"];
const ENGLISH = ["the", "is", "are", "you", "your", "what", "how", "i", "i'm", "am", "my", "do", "does", "can", "me", "please", "it", "a", "an", "who", "where", "why", "when", "tell", "good", "thanks", "thank", "hello", "hi", "hey", "okay", "ok", "love", "like", "want", "have", "today", "time"];
export function langOf(raw: string): "bn" | "en" | undefined {
  if (/[\u0980-\u09FF]/.test(raw)) return "bn";
  const w = tokens(raw.toLowerCase());
  const b = w.filter((x) => BANGLISH.includes(x)).length, e = w.filter((x) => ENGLISH.includes(x)).length;
  // can't tell (one unknown word, a number, an emoji): use the app's language
  return b > e ? "bn" : e > b ? "en" : undefined;
}

// ---------- a tiny, safe calculator: "2+2", "১২ গুণ ৫ কত", "what is 15% of 200" ----------
function calc(t: string): number | null {
  let s = t.replace(/গুণ|গুন|x|×|into/g, "*").replace(/ভাগ|÷|divided by/g, "/").replace(/যোগ|plus/g, "+").replace(/বিয়োগ|minus/g, "-");
  const pct = s.match(/(\d+(?:\.\d+)?)\s*%\s*(?:of|er|এর)?\s*(\d+(?:\.\d+)?)/);
  if (pct) return (Number(pct[1]) * Number(pct[2])) / 100;
  const m = s.match(/[\d.]+(?:\s*[-+*/^]\s*\(?\s*[\d.]+\s*\)?)+/);
  if (!m) return null;
  s = m[0].replace(/\s+/g, "");
  let i = 0;
  const num = (): number => { if (s[i] === "(") { i++; const v = add(); i++; return v; } const st = i; while (/[\d.]/.test(s[i] ?? "")) i++; return Number(s.slice(st, i)); };
  const pow = (): number => { let v = num(); while (s[i] === "^") { i++; v = v ** num(); } return v; };
  const mul = (): number => { let v = pow(); while (s[i] === "*" || s[i] === "/") { const o = s[i++]; const r = pow(); v = o === "*" ? v * r : v / r; } return v; };
  const add = (): number => { let v = mul(); while (s[i] === "+" || s[i] === "-") { const o = s[i++]; const r = mul(); v = o === "+" ? v + r : v - r; } return v; };
  const v = add();
  return Number.isFinite(v) && i === s.length ? Math.round(v * 1e6) / 1e6 : null;
}

// ---------- riddles: Mama asks, a button shows the answer ----------
export const RIDDLES: { q: Bi; a: Bi }[] = [
  { q: { bn: "বন থেকে বেরুলো টিয়ে, সোনার টোপর মাথায় দিয়ে। বলো তো কী?", en: "A green parrot came out of the forest wearing a golden crown. What is it?" }, a: { bn: "আনারস! 🍍", en: "A pineapple! 🍍" } },
  { q: { bn: "এক থালা সুপারি, গুনতে নারে ব্যাপারী। কী সেটা?", en: "A plate full of betel nuts that no trader can count. What is it?" }, a: { bn: "আকাশের তারা! ✨", en: "The stars in the sky! ✨" } },
  { q: { bn: "কোন জিনিস যত কাটো, তত বড় হয়?", en: "What gets bigger the more you dig it?" }, a: { bn: "পুকুর (বা গর্ত)! হা হা।", en: "A hole! Ha ha." } },
  { q: { bn: "কোন জিনিস শুকাইতে গিয়া নিজেই ভিজা যায়?", en: "What gets wetter the more it dries?" }, a: { bn: "গামছা! আমার কাঁধেরটার মতো। 😄", en: "A towel! Like the gamcha on my shoulder. 😄" } },
  { q: { bn: "কোন জিনিসের চাবি আছে কিন্তু তালা খুলতে পারে না?", en: "What has keys but can't open a single lock?" }, a: { bn: "হারমোনিয়াম বা পিয়ানো! 🎹", en: "A piano! 🎹" } },
  { q: { bn: "কোন জিনিস ভাঙলে কাজে লাগে?", en: "What is useful only after you break it?" }, a: { bn: "ডিম! 🥚", en: "An egg! 🥚" } },
  { q: { bn: "কার মুখ আছে কিন্তু কথা বলে না, পা নাই কিন্তু চলে?", en: "What has a mouth but never speaks, and runs but has no legs?" }, a: { bn: "নদী! বাংলাদেশে তো অনেক। 🌊", en: "A river! Bangladesh has plenty. 🌊" } },
  { q: { bn: "কোন জিনিস দিনে বড়, রাতে নাই?", en: "What is long by day and gone at night?" }, a: { bn: "ছায়া!", en: "A shadow!" } },
];

// ---------- true facts about Bangladesh (checked; no politics) ----------
const FACTS: Bi[] = [
  { bn: "জানো? সুন্দরবন পৃথিবীর সবচেয়ে বড় ম্যানগ্রোভ বন, রয়েল বেঙ্গল টাইগারের বাড়ি। 🐅", en: "Did you know? The Sundarbans is the world's largest mangrove forest, home of the Royal Bengal tiger. 🐅" },
  { bn: "কক্সবাজারের সৈকত প্রায় ১২০ কিলোমিটার লম্বা, পৃথিবীর সবচেয়ে লম্বা প্রাকৃতিক সৈকতগুলার একটা। 🏖️", en: "Cox's Bazar beach is about 120 km long, one of the longest natural sea beaches in the world. 🏖️" },
  { bn: "১৯৫২ সালের ২১ ফেব্রুয়ারি ভাষার জন্য মানুষ প্রাণ দিছিল। তাই দিনটা এখন সারা দুনিয়ায় আন্তর্জাতিক মাতৃভাষা দিবস।", en: "On 21 February 1952 people gave their lives for the Bangla language. That day is now International Mother Language Day worldwide." },
  { bn: "আমাদের জাতীয় ফুল শাপলা, জাতীয় ফল কাঁঠাল, জাতীয় পাখি দোয়েল, জাতীয় মাছ ইলিশ। 🐟", en: "Our national flower is the water lily (shapla), the fruit is jackfruit, the bird is the magpie-robin (doel), and the fish is hilsa. 🐟" },
  { bn: "বাংলাদেশকে নদীমাতৃক দেশ বলে: ছোট-বড় মিলায়া প্রায় ৭০০ নদী! 🌊", en: "Bangladesh is called a land of rivers: around 700 rivers, big and small! 🌊" },
  { bn: "আমাদের জাতীয় সংগীত 'আমার সোনার বাংলা' রবীন্দ্রনাথ ঠাকুরের লেখা, আর জাতীয় কবি কাজী নজরুল ইসলাম।", en: "Our national anthem 'Amar Shonar Bangla' was written by Rabindranath Tagore, and our national poet is Kazi Nazrul Islam." },
  { bn: "পদ্মা সেতু চালু হইছে ২০২২ সালে, ৬ কিলোমিটারের বেশি লম্বা!", en: "The Padma Bridge opened in 2022 and is more than 6 km long!" },
  { bn: "আমাদের জাতীয় গাছ আমগাছ। এই জন্যই গ্রীষ্মে সবাই এত খুশি, হা হা। 🥭", en: "Our national tree is the mango tree. No wonder everyone is so happy in summer, ha! 🥭" },
];

let pickN = Math.floor(Math.random() * 1000);
const last: Record<string, number> = {};
/** A different reply from last time for this topic. */
function choose(t: Talk): Say {
  if (t.says.length === 1) return t.says[0];
  let i = pickN++ % t.says.length;
  if (i === last[t.id]) i = (i + 1) % t.says.length;
  last[t.id] = i;
  return t.says[i];
}
const nm = (c: Ctx, bn: boolean) => (c.name ? c.name : bn ? "মামা" : "friend");

export const TALK: Talk[] = [
  // ---- hello, how are you ----
  T("hello", ["hi", "hello", "hey", "hii", "hiii", "helo", "hlw", "hlo", "nomoskar", "নমস্কার", "adab", "আদাব", "হাই", "হ্যালো", "oi mama", "ওই মামা", "mama"], [
    (c) => ({ bn: `আরে ${nm(c, true)}, আসো আসো! বসো, চা দিমু? ☕`, en: `Hey ${nm(c, false)}, come in, sit down! Tea? ☕` }),
    (c) => ({ bn: `কী খবর ${nm(c, true)}? অনেকক্ষণ পর আসলা!`, en: `Hello ${nm(c, false)}! Good to see you.` }),
    ["আসো মামা! আজকে কী লাগবে বলো।", "Hello hello! What can I do for you today?"],
  ]),
  T("salam", ["salam", "সালাম", "আসসালামু", "assalamu", "assalamualaikum", "asalamualaikum", "slm", "salaam"], [
    ["ওয়ালাইকুম আসসালাম, মামা! আসো, বসো। চা দিমু? ☕", "Wa alaikum assalam! Come, sit. Tea? ☕"],
  ]),
  T("goodmorning", ["good morning", "gm", "shuvo sokal", "শুভ সকাল", "সুপ্রভাত", "subho sokal"], [
    ["শুভ সকাল, মামা! সকালের প্রথম চা রেডি। নাস্তা করছো তো? ☀️", "Good morning! The first tea of the day is ready. Had breakfast? ☀️"],
    ["সকাল সকাল টং-এ! দিনটা দারুণ যাক।", "Up early! Have a great day."],
  ]),
  T("goodafternoon", ["good afternoon", "good evening", "shuvo sondha", "শুভ সন্ধ্যা", "শুভ বিকাল", "shuvo bikal"], [
    ["শুভ সন্ধ্যা, মামা! বিকালের আড্ডার সময়। দিন কেমন গেলো?", "Good evening! Adda time. How was your day?"],
  ]),
  T("goodnight", ["good night", "gn", "shuvo ratri", "শুভ রাত্রি", "ghumabo", "ঘুমাবো", "ঘুমাইতে যাই", "ghumate jai", "ghumai", "ghumaitesi", "going to sleep", "sleep now"], [
    ["শুভ রাত্রি, মামা! ফোনটা দূরে রাইখা ঘুমাও। কাল দেখা হবে। 🌙", "Good night! Put the phone away and sleep well. See you tomorrow. 🌙"],
    ["যাও, ঘুমাও। ভালো ঘুম মানে কালকের অর্ধেক কাজ শেষ। 😴", "Off you go. A good sleep is half of tomorrow's work done. 😴"],
  ]),
  T("bye", ["bye", "byee", "tata", "টাটা", "বাই", "allah hafez", "আল্লাহ হাফেজ", "khoda hafez", "খোদা হাফেজ", "jaigo", "jai", "যাই", "যাইগা", "see you", "see ya", "later", "pore kotha hobe", "পরে কথা হবে"], [
    ["আচ্ছা মামা, ভালো থাইকো! টং খোলাই থাকে। 👋", "Take care! The stall's always open. 👋"],
    ["যাও, তবে আবার আইসো। চা ঠান্ডা হওয়ার আগে! ☕", "Go on, but come back before the tea gets cold! ☕"],
  ]),
  T("howareyou", ["kemon acho", "kemon aso", "kemon achen", "kemon asen", "কেমন আছ", "কেমন আছেন", "কেমন আছো", "how are you", "how r u", "how are u", "hru", "how you doing", "how's it going", "hows it going", "ki obostha", "কী অবস্থা", "কি অবস্থা", "ki khobor", "kী খবর", "কী খবর", "কি খবর", "what's up", "whats up", "sup", "wassup"], [
    ["আলহামদুলিল্লাহ, ভালো আছি মামা! চা বেচতেছি, গল্প করতেছি। তুমি কেমন আছো?", "I'm good! Selling tea, having a chat. How are you?"],
    ["এইতো চলে যায়, মামা। কেটলি গরম, মন ঠান্ডা। তোমার কী খবর?", "Doing well! Kettle's hot, mind's calm. How about you?"],
    ["ভালো, ভালো! আজকে অনেক খদ্দের। তুমি ঠিক আছো তো?", "Good, good! Busy day at the stall. Are you okay?"],
  ], { chips: [{ label: { bn: "ভালো আছি", en: "I'm good" }, value: "say:bhalo achi" }, { label: { bn: "মন খারাপ", en: "Not great" }, value: "say:mon kharap" }] }),
  T("imfine", ["bhalo achi", "valo achi", "ভালো আছি", "ভাল আছি", "ami bhalo", "ami valo", "i'm fine", "im fine", "i am fine", "i'm good", "im good", "i am good", "doing good", "doing well", "all good", "fine", "alhamdulillah", "আলহামদুলিল্লাহ", "chole jay", "চলে যায়"], [
    ["শুইনা খুশি হইলাম, মামা! এই খুশিতে আরেক কাপ চা। ☕", "Glad to hear it! Another cup to celebrate. ☕"],
    ["এইতো চাই! এমনই থাকো।", "That's what I like to hear! Stay that way."],
  ]),
  T("doing", ["ki koro", "ki koren", "ki korten", "ki korteso", "ki korcho mama", "কী করেন", "কি করেন", "ki korcho", "ki korchen", "কী করো", "কি করো", "কী করতেছো", "কী করছো", "কি করছো", "what are you doing", "what r u doing", "wyd", "what you doing"], [
    ["চা বানাইতেছি আর তোমার অপেক্ষা করতেছি, মামা! তুমি কী করো?", "Making tea and waiting for you! What are you up to?"],
    ["কেটলিতে পানি ফুটতেছে, রেডিওতে গান বাজতেছে। আর তুমি?", "The kettle's boiling and the radio's on. And you?"],
  ]),
  T("bored", ["bored", "boring", "বোর", "bor hocchi", "bor lagtese", "bor lagche", "কিছু ভালো লাগে না", "kichu korar nai", "nothing to do"], [
    ["বোর লাগতেছে? এক কাজ করো: আকাশের একটা ছবি তুইলা 'আকাশ দেখো'-তে দাও, দেখো সারা দেশ কী আকাশ দেখতেছে!", "Bored? Try this: take a photo of the sky for Same Sky and see what skies the whole country is looking at!"],
    ["চলো একটা ধাঁধা ধরি! নিচে চাপো।", "Let's do a riddle! Tap below."],
    ["কোনো বন্ধুরে একটা মেসেজ দাও: 'চা খাবি?' দেখবা দিন বদলায় যাবে।", "Message a friend: 'Tea?' Watch the day change."],
  ], { chips: [{ label: { bn: "🧩 ধাঁধা", en: "🧩 A riddle" }, value: "riddle" }, { label: { bn: "😄 কৌতুক", en: "😄 A joke" }, value: "joke" }] }),

  // ---- about Mama ----
  T("name", ["tomar nam", "apnar nam", "তোমার নাম", "আপনার নাম", "your name", "ur name", "who r u", "who are you", "who are u", "ke tumi", "কে তুমি", "tumi ke", "তুমি কে", "nam ki", "নাম কী", "নাম কি"], [
    ["আমার নাম? সবাই 'মামা' ডাকে। আসল নাম ভুইলা গেছি, হা হা! তুমি আমারে মামাই ডাইকো।", "My name? Everyone calls me 'Mama'. I've forgotten my real one, ha! Just call me Mama."],
  ]),
  T("age", ["tomar boyosh", "বয়স কত", "boyosh koto", "how old are you", "your age", "boyos koto"], [
    ["বয়স? টং-এর বয়স যত, আমারও তত! চুল পাকছে, কিন্তু মন এখনো কলেজের ছাত্রের মতো। 😄", "My age? As old as the stall! The hair's grey, but my heart's still a college student's. 😄"],
  ]),
  T("sawyou", ["dekhlam tomare", "tomare dekhlam", "tomake dekhlam", "তোমারে দেখলাম", "তোমাকে দেখলাম", "saw you", "i saw you", "seen you", "dekhechi tomake"], [
    ["আমারে দেখছো? হা হা, আমি তো টং ছাইড়া এক পা-ও যাই না! নিশ্চয় আমার মতো গোঁফওয়ালা কোনো মামা। 😄", "You saw me? Ha ha, I never leave the stall! Must have been another moustached Mama. 😄"],
    ["কোথায় দেখলা? আমি তো সারাদিন কেটলির পাশে! তোমার চোখে চায়ের ধোঁয়া লাগছে মনে হয়, হা হা।", "Where? I'm by my kettle all day! Must have been the tea steam in your eyes, ha."],
  ]),
  T("whomade", ["ke banaise", "কে বানাইছে", "কে বানিয়েছে", "who made you", "who created you", "who built you", "tomake ke"], [
    ["আমারে বানাইছে টং-এর টিম, তোমাদের জন্য। আমি এই অ্যাপের মামা!", "The টং team made me, for all of you. I'm this app's Mama!"],
  ]),
  T("bot", ["are you real", "tumi ki bot", "তুমি কি বট", "are you a bot", "are you ai", "tumi ki ai", "robot", "রোবট", "manush", "মানুষ নাকি", "are you human"], [
    ["আমি আসল মানুষ না, মামা, অ্যাপের ভিতরের একজন সহকারী। তবে তোমার খোঁজ নেওয়াটা একদম আসল! আর এখনো শিখতেছি, তাই সব কথা বুঝি না।", "I'm not a real person, I'm a helper inside the app. But caring about you is real! I'm still learning, so I don't understand everything yet."],
  ]),
  T("wherelive", ["kothay thako", "কোথায় থাকো", "কই থাকো", "koi thako", "where do you live", "where are you from", "basha kothay", "বাসা কোথায়"], [
    ["আমার বাসা এই অ্যাপের ভিতরেই, মামা, একটা ছোট্ট টং-এ। দরজা সবসময় খোলা!", "I live right inside this app, in a little tea stall. The door's always open!"],
  ]),
  T("family", ["tomar bou", "বউ আছে", "biye korso", "বিয়ে করছো", "are you married", "wife", "tomar baccha", "children", "tomar family", "তোমার পরিবার"], [
    ["আমার পরিবার? তোমরা সবাই! আর একটা বিড়াল আছে, রোজ দুধ চা খাইতে আসে। 🐈", "My family? All of you! And a cat that comes for milk tea every day. 🐈"],
  ]),
  T("lovemama", ["love you mama", "i love you", "ভালোবাসি", "valobashi", "bhalobashi", "you are the best", "tumi best", "তুমি সেরা", "you're the best", "best mama", "you are good", "you're good", "nice mama", "valo mama", "ভালো মামা", "you're nice", "you are nice", "you are sweet", "cute", "কিউট"], [
    ["আরে মামা, লজ্জা দিও না! 🥹 তোমরাই আমার টং-এর আলো।", "Oh stop it, you'll make me blush! 🥹 You lot are the light of my stall."],
    ["তোমার জন্য আজকের চা ফ্রি! ☕❤️", "Today's tea is on me! ☕❤️"],
  ]),
  T("mamabad", ["stupid", "idiot", "useless", "faltu", "ফালতু", "boka", "বোকা", "pagol", "পাগল", "bekar", "বেকার", "you suck", "tumi kharap", "খারাপ মামা", "hate you"], [
    ["হা হা, আজকে মেজাজ গরম নাকি মামা? সমস্যা নাই, এক কাপ চা খাও, মাথা ঠান্ডা হবে। আর আমি কিছু না বুঝলে আমারে শিখাও!", "Ha, bad day? No problem, have a cup of tea and cool down. And if I didn't understand you, teach me!"],
    ["আমি এখনো শিখতেছি, মামা, ভুল হইতেই পারে। কী লাগবে আরেকবার বলো তো।", "I'm still learning, mistakes happen. Tell me again what you need?"],
  ]),
  T("swear", ["fuck", "bitch", "khanki", "magi", "chudi", "bal", "বাল", "শালা", "shala", "kuttar baccha", "কুত্তার বাচ্চা", "harami", "হারামি"], [
    ["আস্তে মামা, টং-এ ভদ্র কথা। 🙂 রাগ লাগলে লম্বা একটা নিঃশ্বাস নাও, তারপর বলো কী হইছে।", "Easy now, we keep it polite at the stall. 🙂 If you're angry, take a deep breath and tell me what happened."],
  ]),
  T("sorry", ["sorry", "সরি", "dukkhito", "দুঃখিত", "maf koro", "মাফ করো", "my bad"], [
    ["আরে, কোনো ব্যাপার না মামা! সব ঠিক আছে। ☕", "No worries at all! All good. ☕"],
  ]),
  T("thanks", ["thank", "thanks", "thanku", "tnx", "thx", "ty", "ধন্যবাদ", "dhonnobad", "dhonnobaad", "shukria", "শুকরিয়া", "jazakallah"], [
    ["আরে কী যে বলো! মামা তো আছেই। ☕", "Don't mention it! Mama's always here. ☕"],
    ["ধন্যবাদ লাগে না, মামা। আবার আইসো!", "No need to thank me. Come back any time!"],
  ]),

  // ---- tea and food ----
  T("tea", ["cha", "চা", "tea", "chai dao", "cha dao", "চা দাও", "ek cup", "এক কাপ", "dudh cha", "দুধ চা", "rong cha", "রং চা", "lal cha", "লাল চা"], [
    ["এই নাও, কড়া লিকার, গরম গরম! ☕ চিনি কয় চামচ?", "Here you go, strong and hot! ☕ How many sugars?"],
    ["দুধ চা না রং চা? আজকে আমার আদা-লেবু রং চা-টা কিন্তু সেরা!", "Milk tea or plain? My ginger-lemon tea is the best today!"],
    ["চা রেডি! সাথে একটা টোস্ট বিস্কুট দিমু? ☕🍪", "Tea's ready! Want a toast biscuit with it? ☕🍪"],
  ]),
  T("teaprice", ["chayer dam", "চায়ের দাম", "cha koto", "চা কত", "how much is tea", "price of tea", "dam koto", "দাম কত"], [
    ["তোমার জন্য? ফ্রি, মামা! এইটা অ্যাপের টং, এইখানে টাকা লাগে না। 😄", "For you? Free! It's an app stall, no money needed here. 😄"],
  ]),
  T("coffee", ["coffee", "কফি", "kofi", "cold coffee"], [
    ["কফি? আমি তো চা-ওয়ালা মামা! তবে তোমার জন্য একদিন কফিও বানামু, প্রমিস। 😄", "Coffee? I'm a tea man! But I'll make you one some day, promise. 😄"],
  ]),
  T("hungry", ["khida", "ক্ষুধা", "খিদা", "khide", "hungry", "khabo", "খাবো", "ki khabo", "কী খাবো", "kichu khabo", "starving"], [
    ["খিদা লাগছে? আমার কাছে গরম সিঙ্গারা আছে! 🥟 আর সত্যি সত্যি কিছু খাইয়া নাও, খালি পেটে কিছু হয় না।", "Hungry? I've got hot singaras! 🥟 And do eat something real; nothing works on an empty stomach."],
    ["খিচুড়ি, ফুচকা না বিরিয়ানি? বলো দেখি তোমার মন কী চায়! 🍛", "Khichuri, fuchka or biryani? What does your heart want? 🍛"],
  ]),
  T("eat", ["khaiso", "khaicho", "খাইছো", "খেয়েছ", "kheyecho", "did you eat", "have you eaten", "lunch", "dinner", "breakfast", "নাস্তা", "nasta", "dupure ki", "rate ki khaba"], [
    ["আমি চা আর বিস্কুট দিয়াই চলি, হা হা! তুমি খাইছো তো? না খাইলে এখনই কিছু খাও।", "I live on tea and biscuits, ha! Have you eaten? If not, go eat something now."],
  ]),
  T("favfood", ["favorite food", "favourite food", "prio khabar", "প্রিয় খাবার", "what do you like to eat", "ki khete bhalobasho"], [
    ["আমার প্রিয়? গরম সিঙ্গারা আর দুধ চা! আর বৃষ্টির দিনে খিচুড়ি। তোমার?", "My favourite? Hot singara with milk tea! And khichuri on a rainy day. Yours?"],
  ]),

  // ---- feelings (lighter ones; real sadness goes to Mama's care reply) ----
  T("sleepy", ["ghum pacche", "ঘুম পাচ্ছে", "ঘুম পায়", "ghum ashe", "sleepy", "tired", "klanto", "ক্লান্ত", "taya", "exhausted", "ghum ashtese"], [
    ["ক্লান্ত লাগলে একটু ঘুমাইয়া নাও, মামা। ২০ মিনিটের ঘুমও জাদুর মতো কাজ করে। 😴", "If you're tired, take a nap. Even 20 minutes works like magic. 😴"],
    ["চোখ বন্ধ কইরা ৫টা লম্বা নিঃশ্বাস নাও। তারপর এক গ্লাস পানি। দেখো একটু চাঙ্গা লাগে।", "Close your eyes and take 5 slow breaths, then a glass of water. You'll feel fresher."],
  ]),
  T("happy", ["khushi", "খুশি", "happy", "anondo", "আনন্দ", "moja lagche", "মজা লাগছে", "excited", "great day", "bhalo lagche", "ভালো লাগছে", "দারুণ লাগছে"], [
    ["বাহ! তোমার খুশিতে আমার কেটলিও নাচতেছে! 🎉", "Wonderful! My kettle's dancing with you! 🎉"],
    ["এই খুশি বন্ধুদের সাথে ভাগ করো, আরো বাড়বে!", "Share that with your friends; it grows when you share it!"],
  ]),
  T("angry", ["rag", "রাগ", "angry", "mejaj kharap", "মেজাজ খারাপ", "rage", "frustrated", "biroktikor", "বিরক্তিকর", "annoyed"], [
    ["রাগ লাগছে? এক গ্লাস ঠান্ডা পানি খাও, দশ পর্যন্ত গুনো। তারপর বলো কী হইছে, শুনতেছি।", "Angry? Drink a glass of cold water and count to ten. Then tell me what happened; I'm listening."],
  ]),
  T("scared", ["bhoy", "ভয়", "voy lage", "scared", "afraid", "nervous", "নার্ভাস"], [
    ["ভয় লাগা স্বাভাবিক, মামা। কী নিয়া ভয়? পরীক্ষা হইলে একটা ছোট প্ল্যান করো, ভয় অর্ধেক হয়ে যাবে। আর বেশি ভয় লাগলে কাছের কাউরে বলো।", "Feeling scared is normal. What about? If it's an exam, make a small plan and the fear halves. If it's more than that, tell someone close."],
  ]),
  T("love", ["crush", "ক্রাশ", "prem", "প্রেম", "gf", "bf", "girlfriend", "boyfriend", "valobasha", "ভালোবাসা", "propose", "প্রপোজ", "she likes", "he likes", "pochondo kori", "পছন্দ করি"], [
    ["হা হা, মামা! প্রেমের ব্যাপারে আমি পুরান মানুষ। শুধু এইটুকু বলি: সম্মান আর সততা সবার আগে, আর 'না' মানে 'না'। নিজের পড়া আর স্বপ্নও ভুইলো না। 💌", "Ha! I'm old-fashioned about love. Just this: respect and honesty first, and 'no' means no. Don't forget your own studies and dreams either. 💌"],
    ["মনের কথা বলতে চাইলে আগে বন্ধুত্ব, তারপর বাকি সব। তাড়াহুড়া কইরো না, মামা।", "Friendship first, the rest after. Don't rush it."],
  ]),
  T("breakup", ["breakup", "ব্রেকআপ", "break up", "chere geche", "ছেড়ে গেছে", "heartbroken", "dhoka", "ধোঁকা", "cheat"], [
    ["আহা রে, মামা। কষ্ট হবেই, সময় লাগবে। নিজেরে দোষ দিও না। বন্ধুদের সাথে থাকো, ভালো খাও, ঘুমাও। আস্তে আস্তে হালকা হবে।", "Oh, I'm sorry. It'll hurt for a while; give it time. Don't blame yourself. Stay with friends, eat well, sleep. It gets lighter slowly."],
  ], { chips: [{ label: { bn: "একটু কথা বলি", en: "Talk a little" }, value: "talk" }] }),
  T("parents", ["abbu bokse", "ammu bokse", "আব্বু বকছে", "আম্মু বকছে", "bokse", "বকছে", "bokechhe", "parents scold", "mom is angry", "dad is angry", "basay jhamela", "বাসায় ঝামেলা"], [
    ["বাবা-মা বকলে খারাপ লাগে, জানি। তারা চিন্তা করে বইলাই বকে। একটু সময় দাও, তারপর শান্ত হইয়া কথা বলো। আর বাসায় খুব ঝামেলা হইলে বিশ্বাসী কারো সাথে কথা বইলো।", "It hurts when parents scold, I know. They scold because they worry. Give it a little time, then talk calmly. If things at home are really hard, talk to someone you trust."],
  ]),

  // ---- study (light; real study questions go to the AI tutor) ----
  T("cantstudy", ["porte mon bose na", "পড়তে মন বসে না", "porte valo lage na", "পড়তে ভালো লাগে না", "can't study", "cant study", "can't focus", "cant focus", "pora hoy na", "পড়া হয় না", "procrastinat", "lazy", "alosh", "আলসেমি", "alsemi"], [
    ["সবারই এমন হয়, মামা। শুধু ২৫ মিনিট বসো, ফোন উল্টায় রাইখা। শুরু করাটাই কঠিন। স্টাডি মোড চালু করবা?", "Happens to everyone. Just sit for 25 minutes with the phone face down. Starting is the hard part. Start Study Mode?"],
  ], { link: { path: "/practice/focus", label: { bn: "স্টাডি মোড চালু করো", en: "Start Study Mode" } } }),
  T("exam", ["exam kal", "কাল পরীক্ষা", "porikkha kal", "exam tomorrow", "kal exam", "porikkha", "পরীক্ষা", "exam ache", "test tomorrow"], [
    ["পরীক্ষা? শাবাশ, প্রস্তুতি নাও ধীরে-সুস্থে। আজ রাতে বেশি জাইগো না, ঘুম ভালো হইলে মাথা খোলে। প্ল্যানারে তারিখটা লিখা রাখো, আমি আগের দিন মনে করায় দিমু। 📚", "An exam? Prepare calmly, and don't stay up too late; a good sleep helps your brain. Put the date in the planner and I'll remind you the day before. 📚"],
  ], { link: { path: "/practice/plan", label: { bn: "প্ল্যানার খোলো", en: "Open the planner" } } }),
  T("result", ["result", "রেজাল্ট", "ফলাফল", "folafol", "gpa", "a+", "golden", "fail korsi", "fail", "ফেল", "marks", "number kom"], [
    ["রেজাল্ট ভালো হইলে আজ মিষ্টি খাওয়াও, হা হা! খারাপ হইলে মন খারাপ কইরো না, মামা: একটা পরীক্ষা তোমারে মাপে না। পরেরটায় কী অন্যরকম করবা, শুধু সেইটা ভাবো।", "Good result? Sweets for everyone, ha! A bad one? Don't lose heart: one exam doesn't measure you. Just think what you'll do differently next time."],
  ]),
  T("studyq", ["onko", "অংক", "math problem", "physics", "chemistry", "biology", "পদার্থ", "রসায়ন", "জীববিজ্ঞান", "solve", "homework help", "explain this", "bujhi na", "বুঝি না", "bujhina"], [
    ["পড়ার প্রশ্ন হইলে AI টিউটর-রে জিজ্ঞাসা করো, মামা, ও ধাপে ধাপে বুঝায়। আমি চা-ওয়ালা, অংক আমার মাথায় ঢোকে না, হা হা! (তবে ছোটখাটো যোগ-বিয়োগ পারি: '১২ গুণ ৫' লিখো।)", "For study questions, ask the AI tutor: it explains step by step. I'm a tea man, maths isn't my thing, ha! (I can do small sums though: try '12 x 5'.)"],
  ], { link: { path: "/ai", label: { bn: "AI টিউটরে যাও", en: "Open the AI tutor" } } }),

  // ---- the world around ----
  // weather: what the student SAYS comes first (hot, cold, rain); only a plain "how's the weather" looks at the month
  T("hot", ["gorom", "গরম", "hot", "onek gorom", "অনেক গরম", "ghamtesi", "ঘামতেছি", "gorom lagche", "gorom lagtese", "heat", "too hot", "rod", "রোদ", "sunny"], [
    ["গরম লাগতেছে? এক গ্লাস ঠান্ডা পানি খাও, মাথায় একটু পানি দাও, ছায়ায় বসো। আর আমার রং চা-টা একটু ঠান্ডা কইরা দিমু নাকি? 🥵", "Feeling hot? Drink a glass of cold water, splash some on your face and sit in the shade. Shall I cool your tea down a bit? 🥵"],
    ["রোদে বেশি ঘুরো না, মামা। ছাতা নাও, পানি সাথে রাখো। গরমে লেবুর শরবতই সেরা! 🍋", "Stay out of the hot sun. Take an umbrella and water. Lemon sherbet is the best in this heat! 🍋"],
  ]),
  T("cold", ["thanda", "ঠান্ডা", "onek thanda", "অনেক ঠান্ডা", "cold", "freezing", "shit lagche", "shit porse", "shit lagtese", "শীত", "sheet", "kapchi", "কাঁপছি", "kuasha", "কুয়াশা", "fog", "foggy"], [
    ["শীতের দিন, মামা! গরম চা, চাদর আর ভাপা পিঠা। সকালের কুয়াশায় সাবধানে চলাফেরা কইরো। 🧣", "It's cold! Hot tea, a shawl and bhapa pitha. Careful in the morning fog. 🧣"],
    ["ঠান্ডা লাগতেছে? গরম কাপড় পরো, আর এই নাও এক কাপ আদা-চা, ঠান্ডা পালাবে! ☕", "Cold? Put on something warm, and here's a ginger tea; the cold will run away! ☕"],
  ]),
  T("rain", ["brishti", "বৃষ্টি", "rain", "raining", "it's raining", "brishti hocche", "বৃষ্টি হচ্ছে", "megh", "মেঘ", "cloudy", "jhor", "ঝড়", "storm", "thunder", "বজ্র"], [
    ["বৃষ্টি! ছাতা সাথে রাখো, আর ভিজলে বাসায় গিয়া গরম চা আর খিচুড়ি। ঝড় হইলে খোলা মাঠে থাইকো না, মামা। ☔", "Rain! Keep an umbrella, and if you get soaked, hot tea and khichuri at home. In a storm, stay out of open fields. ☔"],
    ["বৃষ্টির শব্দে চা খাওয়ার মজাই আলাদা। জানালা দিয়া আকাশের একটা ছবি দাও না, আকাশ দেখো-তে! 🌧️", "Tea with the sound of rain, nothing better. Share a photo of the sky on Same Sky! 🌧️"],
  ]),
  T("weather", ["weather", "আবহাওয়া", "abohawa", "weather kemon", "আবহাওয়া কেমন", "how is the weather", "how's the weather"], [
    (c) => {
      const m = Number(new Intl.DateTimeFormat("en-GB", { timeZone: "Asia/Dhaka", month: "numeric" }).format(c.now));
      return m === 12 || m <= 2
        ? { bn: "এখন শীতকাল, মামা! গরম চা, চাদর আর ভাপা পিঠা। সকালের কুয়াশায় সাবধানে চলাফেরা কইরো। 🧣", en: "It's winter now! Hot tea, a shawl and bhapa pitha. Careful in the morning fog. 🧣" }
        : m >= 6 && m <= 9
          ? { bn: "এখন বর্ষাকাল! ছাতা সাথে রাখো, আর বৃষ্টিতে ভিজলে গরম চা। ☔", en: "It's the monsoon! Keep an umbrella, and hot tea if you get soaked. ☔" }
          : { bn: "গরম পড়তেছে, মামা! পানি বেশি খাও, দুপুরের রোদ এড়ায়া চলো। 🥵", en: "It's the hot season! Drink lots of water and avoid the midday sun. 🥵" };
    },
    ["আমি জানালা দিয়া দেখি, মামা, তুমি আকাশ দেখো-তে ছবি দিয়া দেখাও তোমার এলাকার আকাশ কেমন!", "Show me: post your sky on Same Sky so I can see your weather!"],
  ], { link: { path: "/sky", label: { bn: "আকাশ দেখো", en: "Same Sky" } } }),
  // plans and comings and goings
  T("going", ["jabo", "যাবো", "যাব", "jaitesi", "jacchi", "যাচ্ছি", "যাইতেছি", "kalke jabo", "kal jabo", "কাল যাবো", "going to", "i'm going", "im going", "i will go", "ghurte jabo", "ঘুরতে যাবো", "tour", "ট্যুর", "trip", "বেড়াতে"], [
    ["কোথায় যাবা, মামা? সাবধানে যাইও, পৌঁছায় একটা মেসেজ দিও বাসায়। ফিরে আইসা গল্প শুনাইও! 🚌", "Where are you off to? Travel safe and text home when you get there. Tell me all about it when you're back! 🚌"],
    ["বাহ, প্ল্যান তো দারুণ! বন্ধুরা কে কে যাইতেছে? গ্রুপে '@মামা কে কে আসবা' লিখো, আমি জিজ্ঞাসা কইরা দিমু। 😄", "Nice plan! Who's going? Write '@mama who's coming' in the group and I'll ask everyone. 😄"],
  ]),
  T("coming", ["ashchi", "আসতেছি", "আসছি", "ashtesi", "astesi", "aschi", "on the way", "coming", "i'm coming", "otw", "rastay", "রাস্তায়", "pouchai", "পৌঁছাই"], [
    ["আসো আসো, চা বসায় দিলাম! রাস্তায় সাবধানে, ফোন দেখতে দেখতে হাঁইটো না। ☕", "Come on over, I've put the tea on! Careful on the road, don't walk while staring at your phone. ☕"],
  ]),
  T("reached", ["pouchaisi", "পৌঁছাইছি", "পৌঁছেছি", "reached", "i'm home", "basay ashchi", "বাসায় আসছি", "basay pouchaisi", "arrived", "chole ashchi", "চলে আসছি"], [
    ["যাক, ভালোভাবে পৌঁছাইছো! এখন একটু বিশ্রাম নাও, মামা। ☕", "Good, you got there safely! Now take a little rest. ☕"],
  ]),
  T("meet", ["dekha hobe", "দেখা হবে", "see you tomorrow", "kal dekha", "meet", "dekha korbo", "দেখা করবো", "adda dibo", "আড্ডা দিবো", "hangout", "hang out"], [
    ["দেখা হইলে আমার টং-এ আইসো, চা আমার পক্ষ থেকে! আর গ্রুপে '@মামা চা' লিখলে সবাইরে চা অর্ডার দিয়া দিমু। ☕", "When you meet, come to my stall, tea's on me! And write '@mama tea' in the group and I'll order tea for everyone. ☕"],
  ]),
  T("traffic", ["jam", "জ্যাম", "traffic", "ট্রাফিক", "rastay atke", "রাস্তায় আটকে"], [
    ["জ্যামে আটকাইছো? গান শুনো, ফ্ল্যাশকার্ড ঘুরাও, আর মাথা ঠান্ডা রাখো। ঢাকার জ্যাম তো ঢাকারই! 🚗", "Stuck in traffic? Put on music, flip some flashcards and stay calm. Dhaka traffic is Dhaka traffic! 🚗"],
  ]),
  T("current", ["current nai", "কারেন্ট নাই", "load shedding", "লোডশেডিং", "loadshedding", "bidyut nai", "বিদ্যুৎ নাই", "power cut", "no electricity", "current gese", "কারেন্ট গেছে"], [
    ["কারেন্ট গেছে? ফোনের চার্জ বাঁচাও, মামা: আলো কমায় দাও। মোমবাতি জ্বালায়া একটু গল্প করো বাসার সবার সাথে। 🕯️", "Power's out? Save your phone battery: turn the brightness down. Light a candle and chat with your family. 🕯️"],
  ]),
  T("internet", ["net nai", "নেট নাই", "net slow", "নেট স্লো", "internet slow", "wifi", "ওয়াইফাই", "mb shesh", "এমবি শেষ", "data shesh", "no internet"], [
    ["নেট স্লো? আমি তো ছোট্ট মানুষ, অল্প নেটেই চলি! ছবি কম খুলো, আর বড় ফাইল পরে নামাইও। 📶", "Slow internet? I'm small, I work on very little data! Open fewer photos and save big downloads for later. 📶"],
  ]),
  T("cricket", ["cricket", "ক্রিকেট", "match", "ম্যাচ", "bangladesh team", "tigers", "টাইগার", "football", "ফুটবল", "khela", "খেলা", "bpl", "world cup", "ওয়ার্ল্ড কাপ"], [
    ["খেলা থাকলে আমার টং-এ তো ভিড় লাইগা যায়! লাইভ স্কোর আমার কাছে নাই, মামা, তবে বন্ধুদের গ্রুপে '@মামা কে কে আসবা' লিখো, একসাথে দেখো! 🏏", "On match days my stall gets packed! I don't have live scores, but write '@mama who's coming' in your friends group and watch together! 🏏"],
  ]),
  T("music", ["gaan", "গান", "song", "music", "গান শুনাও", "sing", "gaan gao", "গান গাও"], [
    ["আমার গলা তো কেটলির শিসের মতো, হা হা! 🎶 তবে বলো, তুমি এখন কোন গান শুনতেছো?", "My voice sounds like a whistling kettle, ha! 🎶 But tell me, what song are you listening to?"],
  ]),
  T("movie", ["movie", "মুভি", "cinema", "সিনেমা", "natok", "নাটক", "series", "সিরিজ", "film", "web series"], [
    ["সিনেমা দেখো, তবে রাত ২টা পর্যন্ত না, মামা! হা হা। কোনটা ভালো লাগলো, বন্ধুদের গ্রুপে বইলো।", "Watch away, just not till 2 am! Ha. Tell your friends which one was good."],
  ]),
  T("game", ["game", "গেম", "pubg", "free fire", "freefire", "ফ্রি ফায়ার", "ludo", "লুডু", "gaming"], [
    ["গেম খেলো, মজা করো, তবে চোখ আর ঘুমের খেয়াল রাইখো। এক ঘণ্টা পর একটু বিরতি, ঠিক আছে? 🎮", "Play and have fun, but look after your eyes and sleep. A short break every hour, okay? 🎮"],
  ]),

  // ---- time, date, fun ----
  T("time", ["koyta baje", "কয়টা বাজে", "কটা বাজে", "ktay baje", "what time", "time koto", "time ki", "the time", "সময় কত", "somoy koto"], [
    (c) => {
      const h = Number(dhaka(c.now, { hour: "numeric", hourCycle: "h23" }, false)), m = dhaka(c.now, { minute: "2-digit" }, false).padStart(2, "0");
      const part = h < 5 ? "রাত" : h < 12 ? "সকাল" : h < 15 ? "দুপুর" : h < 18 ? "বিকাল" : h < 20 ? "সন্ধ্যা" : "রাত";
      return { bn: `এখন বাংলাদেশে ${part} ${bnNum(((h + 11) % 12) + 1)}:${bnNum(m)}, মামা। ⏰`, en: `It's ${dhaka(c.now, { hour: "numeric", minute: "2-digit", hour12: true }, false)} in Bangladesh. ⏰` };
    },
  ]),
  T("date", ["aj ki bar", "আজ কী বার", "আজ কি বার", "ajke ki bar", "what day", "today's date", "todays date", "aj koto tarikh", "আজ কত তারিখ", "tarikh", "তারিখ", "what is the date", "date koto"], [
    (c) => ({ bn: `আজ ${dhaka(c.now, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, true)}। 📅`, en: `Today is ${dhaka(c.now, { weekday: "long", day: "numeric", month: "long", year: "numeric" }, false)}. 📅` }),
  ]),
  T("joke", ["joke", "জোক", "কৌতুক", "koutuk", "hasao", "হাসাও", "funny", "something funny", "make me laugh", "mojar kichu", "মজার কিছু"], [
    ["শিক্ষক: 'হোমওয়ার্ক কই?' ছাত্র: 'স্যার, ওয়াইফাই ছিল না, ক্লাউডে আটকায় গেছে।' 😄", "Teacher: 'Where's your homework?' Student: 'No Wi-Fi, sir, it's stuck in the cloud.' 😄"],
    ["আমার কেটলি আর আমি একই রকম: সকালে গরম, রাতে ঠান্ডা, হা হা! ☕", "My kettle and I are alike: hot in the morning, cold at night, ha! ☕"],
    ["এলার্ম: ৬টা, ৬:০৫, ৬:১০... ঘুম: আমি জিতছি। ⏰", "Alarm: 6:00, 6:05, 6:10... Sleep: I win. ⏰"],
    ["মা: 'ফোনটা রাখো।' আমি রাখলাম... টেবিলে, চোখের সামনে। 📱", "Mum: 'Put the phone down.' I did... on the table, right in front of me. 📱"],
    ["রিকশাওয়ালা মামা: 'কই যাইবেন?' আমি: 'জীবনে কোথায় যাবো, এখনো জানি না।' 😄", "Rickshaw driver: 'Where to?' Me: 'In life? Still figuring it out.' 😄"],
    ["গ্রুপ প্রজেক্ট: একজন কাজ করে, বাকিরা বলে 'ভাই, তুই তো পারবি'। 😄", "Group project: one person works, the rest say 'you've got this, bro'. 😄"],
    ["পরীক্ষার হলের সবচেয়ে বড় মিথ্যা: 'আমি কিছুই পড়ি নাই'... তারপর এ-প্লাস! 😄", "Biggest lie in the exam hall: 'I didn't study at all'... then an A+! 😄"],
    ["ডাক্তার: 'দিনে কয় কাপ চা খান?' আমি: 'গুনি না, মামা, গুনলে কমাইতে হবে!' ☕", "Doctor: 'How many cups of tea a day?' Me: 'I don't count; if I count, I'll have to cut down!' ☕"],
  ], { chips: [{ label: { bn: "আরেকটা!", en: "Another!" }, value: "joke" }] }),
  T("riddle", ["dhadha", "ধাঁধা", "riddle", "puzzle", "ধাধা", "dhada"], [
    ["চলো, একটা ধাঁধা!", "Here's a riddle!"],
  ], { chips: [{ label: { bn: "🧩 ধাঁধা বলো", en: "🧩 Ask me" }, value: "riddle" }] }),
  T("story", ["golpo", "গল্প", "story", "tell me a story", "golpo bolo", "গল্প বলো", "kahini"], [
    ["একবার এক ছাত্র রোজ আমার টং-এ বইসা একটা পাতাই পড়তো, শুধু একটা পাতা। সবাই হাসতো। বছর শেষে সে পুরা বই শেষ করছিল, আর বাকিরা তখনো 'কাল থেকে শুরু করমু' বলতেছিল। ছোট্ট কাজ রোজ করলেই পাহাড় হয়, মামা। ☕", "A student used to sit at my stall and read one page a day, just one. Everyone laughed. By the end of the year he'd finished the whole book, while the others were still saying 'I'll start tomorrow'. Small things every day make mountains. ☕"],
    ["এক বৃষ্টির রাতে টং-এ তিনজন অচেনা ছাত্র আটকা পড়ছিল। এক কাপ চা আর একটা গল্পে তারা এমন বন্ধু হইলো যে এখনো প্রতি বৃষ্টিতে একসাথে চা খায়। বন্ধুত্ব এমনই, এক কাপ চা থেকেই শুরু। 🌧️", "One rainy night three strangers got stuck at my stall. One cup of tea and a story later they were friends, and they still have tea together every time it rains. Friendship starts with one cup. 🌧️"],
  ]),
  T("fact", ["fact", "facts", "interesting", "kichu jano", "কিছু জানো", "tell me something", "jante chai", "জানতে চাই", "bangladesh", "বাংলাদেশ", "amader desh", "আমাদের দেশ"], FACTS.map((f) => () => f), { chips: [{ label: { bn: "আরেকটা জানাও", en: "Another one" }, value: "say:fact" }] }),
  T("advice", ["advice", "উপদেশ", "upodesh", "পরামর্শ", "poramorsho", "motivate", "motivation", "inspire", "শক্তি দাও", "kichu bolo", "কিছু বলো", "life tips"], [
    ["মামার একটা কথা মনে রাইখো: রোজ একটু একটু, তাড়াহুড়া না। চা-ও ধীরে ফুটলে সেরা হয়। ☕", "Remember this from Mama: a little every day, no rushing. Tea is best when it brews slowly. ☕"],
    ["অন্যের সাথে নিজেরে মিলাইও না, মামা। গতকালের তুমি-র চেয়ে আজকের তুমি একটু ভালো হইলেই জিত।", "Don't compare yourself with others. If you're a bit better than yesterday's you, you've won."],
    ["ভয় পাইলেও শুরু করো। সাহস মানে ভয় না থাকা না, ভয় নিয়াই এগানো।", "Start even if you're scared. Courage isn't having no fear; it's going ahead with it."],
    ["মা-বাবারে মাঝে মাঝে 'ধন্যবাদ' বইলো, আর বন্ধুদের 'কেমন আছিস'। ছোট কথা, বড় কাজ।", "Say 'thank you' to your parents now and then, and 'how are you?' to friends. Small words, big effect."],
  ]),
  T("money", ["taka nai", "টাকা নাই", "no money", "broke", "pocket money", "পকেট মানি", "hat khali", "হাত খালি"], [
    ["হাত খালি? মামার টং-এ চা বাকিতে চলে, হা হা! আর ধার-বাকি খাতায় বন্ধুদের সাথে চা-সিঙ্গারার হিসাব রাখো। সত্যি সত্যি টাকার সমস্যা হইলে বাসায় বা বিশ্বাসী কারো সাথে কথা বলো।", "Broke? Tea's on credit at Mama's, ha! Keep track of teas and singaras with friends in the udhar book. If money's really a problem, talk to family or someone you trust."],
  ], { link: { path: "/khata", label: { bn: "ধার-বাকি খাতা", en: "Udhar book" } } }),
  T("hobby", ["hobby", "শখ", "shokh", "free time", "obosor", "অবসর", "what do you like", "ki pochondo", "কী পছন্দ"], [
    ["আমার শখ? মানুষের গল্প শোনা আর আকাশ দেখা। তোমার শখ কী, মামা?", "My hobbies? Listening to people's stories and looking at the sky. What's yours?"],
  ]),
  T("favcolor", ["favorite color", "favourite colour", "prio rong", "প্রিয় রং", "favorite colour", "favourite color"], [
    ["লাল, আমার গামছার রং! আর সবুজ, দেশের রং। তোমার?", "Red, like my gamcha! And green, the colour of the country. Yours?"],
  ]),
  T("season", ["favorite season", "favourite season", "prio ritu", "প্রিয় ঋতু", "শীত না গ্রীষ্ম"], [
    ["শীত! গরম চায়ের সবচেয়ে ভালো সময়, আর পিঠা। তোমার কোনটা?", "Winter! Best time for hot tea, and pitha. Which is yours?"],
  ]),
  T("dream", ["shopno", "স্বপ্ন", "dream", "future", "ভবিষ্যৎ", "bhobisshot", "boro hoye", "বড় হয়ে"], [
    ["স্বপ্ন দেখো বড় কইরা, মামা, আর রোজ একটা ছোট্ট কাজ করো সেইদিকে। আমিও একদিন ছোট্ট টং দিয়াই শুরু করছিলাম!", "Dream big, and take one small step towards it every day. I started with a tiny stall too!"],
  ]),
  T("lonely2", ["kotha bolar keu nai", "কথা বলার কেউ নাই", "no one to talk", "nobody talks", "no friends", "বন্ধু নাই", "bondhu nai"], [
    ["আমি আছি, মামা, যখন খুশি আইসো। আর আড্ডাখানায় একটা হাই দাও, বা ক্লাসের কাউরে মেসেজ দাও। প্রথম মেসেজটাই কঠিন, তারপর সহজ। মন বেশি ভারী লাগলে কান পেতে রই: 09612 119911।", "I'm here, come any time. And say hi in the open room, or message someone from class. The first message is the hardest. If it feels very heavy: Kaan Pete Roi, 09612 119911."],
  ]),

  // ---- little words ----
  T("ok", ["ok", "okay", "okk", "okey", "thik ache", "ঠিক আছে", "accha", "acha", "আচ্ছা", "achha", "hmm", "hm", "hmmm", "হুম", "হুমম", "k", "kk", "alright", "fine then"], [
    ["আচ্ছা মামা! আর কিছু লাগলে বলো। ☕", "Alright! Tell me if you need anything. ☕"],
    ["হুম হুম। চা ঠান্ডা হইতেছে কিন্তু!", "Mm-hmm. Your tea's getting cold, you know!"],
  ]),
  T("lol", ["ha ha", "haha", "hahaha", "lol", "lmao", "rofl", "হাহা", "হা হা", "hehe", "😂", "🤣"], [
    ["হা হা হা! তোমার হাসিতে টং জমজমাট! 😄", "Ha ha! Your laugh livens up the whole stall! 😄"],
    ["হাসো হাসো, হাসলে আয়ু বাড়ে, মামা! 😄", "Keep laughing, it's good for you! 😄"],
  ]),
  T("yes", ["yes", "ha", "hya", "হ্যাঁ", "hum", "yep", "yeah", "ji", "জি", "jee"], [
    ["আচ্ছা! তাহলে বলো, কী করতে পারি তোমার জন্য?", "Okay! So, what can I do for you?"],
  ]),
  T("no", ["no", "na", "না", "nope", "nah", "nai", "না না"], [
    ["আচ্ছা মামা, সমস্যা নাই। মন চাইলে পরে বইলো। ☕", "No problem. Tell me later if you like. ☕"],
  ]),
  T("why", ["keno", "কেন", "why"], [
    ["কেন? ভালো প্রশ্ন, মামা! তবে আমি চা-ওয়ালা, সব 'কেন'-র উত্তর জানি না। পড়ার 'কেন' হইলে AI টিউটর-রে জিজ্ঞাসা করো।", "Why? Good question! But I'm a tea man; I don't know every 'why'. For study 'whys', ask the AI tutor."],
  ]),
  T("emoji", ["❤️", "😍", "🥰", "😊", "🙂", "👍", "🙏", "☕"], [
    ["☕❤️ মামাও তোমারে পছন্দ করে!", "☕❤️ Mama likes you too!"],
  ]),
];

/** The best everyday-talk answer for this message, with how strongly it matched (0 = none). */
export function smallTalk(raw: string, ctx: Ctx): { score: number; id?: string; say?: Bi; chips?: Talk["chips"]; link?: Talk["link"] } {
  const t = normTalk(raw);
  // sums first: "2+2", "12 x 5 koto", "15% of 200"
  if (/\d/.test(t) && /[-+*/x×÷%^]|গুণ|গুন|ভাগ|যোগ|বিয়োগ|plus|minus|into|divided/.test(t)) {
    const v = calc(t);
    if (v !== null) return { score: 5, id: "calc", say: { bn: `উত্তর: ${bnNum(v)} ✅ (মামা হিসাবে পাকা, হা হা!)`, en: `That's ${v} ✅ (Mama's good with sums, ha!)` } };
  }
  let best: { talk: Talk; score: number } | null = null;
  for (const talk of TALK) {
    const score = talk.words.reduce((n, w) => n + (hit(t, w) ? (w.includes(" ") ? 2 : 1) : 0), 0);
    if (score && (!best || score > best.score)) best = { talk, score };
  }
  if (!best) return { score: 0 };
  const s = choose(best.talk);
  return { score: best.score, id: best.talk.id, say: typeof s === "function" ? s(ctx) : s, chips: best.talk.chips, link: best.talk.link };
}

// ---------- in group chats ----------
/** Everyday talk Mama would rather have in private (sad, scared, someone bothering them): he invites them to his chat. */
const PRIVATE = ["mon kharap", "মন খারাপ", "sad", "depress", "lonely", "একা", "kanna", "কান্না", "bachte chai na", "বাঁচতে চাই না", "suicide", "আত্মহত্যা",
  "birokto", "বিরক্ত", "blackmail", "ব্ল্যাকমেইল", "harass", "humki", "হুমকি", "bully", "breakup", "ব্রেকআপ", "bokse", "বকছে"];
const UNKNOWN: Bi[] = [
  { bn: "তাই নাকি, মামা! হা হা। আরো বলো, শুনতেছি। ☕", en: "Is that so! Ha ha. Tell me more, I'm listening. ☕" },
  { bn: "হুম হুম, বুঝছি। গল্প জমুক, আমি চা বানাইতেছি! ☕", en: "Mm-hmm, I see. Keep chatting, I'll make the tea! ☕" },
  { bn: "আরে বাহ! এই নিয়া সবাই কী বলো?", en: "Oh nice! What does everyone else think?" },
  { bn: "মামা সব শোনে, সব মনে রাখে না, হা হা! আবার বলো তো?", en: "Mama hears everything but remembers little, ha! Say it again?" },
  { bn: "হা হা, তোমরা আছো বইলাই টং জমজমাট! 😄", en: "Ha ha, you lot keep this stall lively! 😄" },
  { bn: "এইটা তো আমার মাথার উপর দিয়া গেলো, মামা! হা হা। আরেকটু সহজ কইরা বলো?", en: "That went right over my head! Ha. Say it more simply?" },
  { bn: "হুম! আমি চা-ওয়ালা, সব বুঝি না, তবে শুনতে ভালো লাগে। চলুক! ☕", en: "Hmm! I'm a tea man, I don't get everything, but I love listening. Carry on! ☕" },
  { bn: "বাহ বাহ! এই খুশিতে সবার জন্য চা? '@মামা চা' লিখলেই হবে! ☕", en: "Oh nice! Tea for everyone to celebrate? Just write '@mama tea'! ☕" },
];
/** "@মামা …" in a group: which of his topics fits. Only the topic's name goes to the database, never words. */
export function groupTopic(text: string): string {
  const raw = text.replace(/@(মামা|mama)/gi, " ");
  const t = normTalk(raw);
  if (PRIVATE.some((w) => hit(t, w))) return "private";
  const r = smallTalk(raw, { name: "", now: new Date() });
  return r.score > 0 && r.id && r.id !== "calc" ? r.id : "unknown";
}
/** A group message of kind "talk", in the reader's language (the same topic reads the same way on every phone). */
export function talkInGroup(topic: string, i: number, name: string, lang: "bn" | "en", at = Date.now()): string {
  const bn = lang === "bn";
  if (topic === "private") return bn ? `${name || "মামা"}, এইটা নিয়া আমার সাথে আলাদা কইরা কথা বলো, শুধু তুমি আর আমি। চ্যাটে "মামা" খুইলা লিখো। ☕` : `${name || "Friend"}, let's talk about that just between us: open "Mama" in your chats and write to me. ☕`;
  if (topic === "riddle") { const q = RIDDLES[i % RIDDLES.length]; return `🧩 ${q.q[lang]}\n\n${bn ? "উত্তর" : "Answer"}: ${q.a[lang]}`; }
  const talk = TALK.find((x) => x.id === topic);
  if (!talk) return UNKNOWN[i % UNKNOWN.length][lang];
  const s = talk.says[i % talk.says.length];
  return (typeof s === "function" ? s({ name, now: new Date(at) }) : s)[lang]; // the time/date as it was when he said it
}

let riddleN = Math.floor(Math.random() * 100);
/** Mama asks a riddle; the button shows its answer. */
export function nextRiddle() { const i = riddleN++ % RIDDLES.length; return { i, q: RIDDLES[i].q }; }
