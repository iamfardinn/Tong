// টং-এর মামা's questions: one a day, never the same one twice for a profile (until every one has been asked).
// He asks like a tea-stall owner who has known you for years: family, trips, food, friends, dreams, how you are,
// and now and then, study. Answers are buttons, so there's nothing to type and nothing private to write down.
// A few answers make him ask again later ("follow"). Answers stay in the student's own study data; nobody else sees them.
import type { Bi } from "./types";

export type MamaTopic = "family" | "trips" | "food" | "friends" | "dreams" | "mood" | "study" | "life" | "fun" | "home";

export interface MamaChoice {
  label: Bi;
  reply: Bi;
  follow?: { after: number; id: string }; // ask question `id` again after this many days
  to?: { path: string; label: Bi };      // a helpful place in the app
  care?: boolean;                         // a low mood: add a gentle line about talking to someone
}
export interface MamaQuestion { id: string; topic: MamaTopic; q: Bi; choices: MamaChoice[]; followOnly?: boolean }

// [bn label, en label, bn reply, en reply, extra]
type C = [string, string, string, string, Partial<MamaChoice>?];
const Q = (id: string, topic: MamaTopic, bn: string, en: string, choices: C[], followOnly?: boolean): MamaQuestion => ({
  id, topic, q: { bn, en }, followOnly,
  choices: choices.map(([lb, le, rb, re, x]) => ({ label: { bn: lb, en: le }, reply: { bn: rb, en: re }, ...x })),
});

const AI = { path: "/ai", label: { bn: "AI টিউটরের কাছে যাও", en: "Go to the AI tutor" } };
const PLAN = { path: "/practice/plan", label: { bn: "প্ল্যানার খোলো", en: "Open the planner" } };
const FOCUS = { path: "/practice/focus", label: { bn: "স্টাডি মোড চালু করো", en: "Start Study Mode" } };

export const MAMA_QUESTIONS: MamaQuestion[] = [
  // ---- family ----
  Q("fam-home", "family", "বাসার সবাই ভালো আছে তো, মামা?", "Is everyone at home doing well?", [
    ["সবাই ভালো", "All good", "শুনে মনটা ভালো হইলো। সবাইরে আমার সালাম দিও।", "Glad to hear it. Give them my regards."],
    ["কেউ অসুস্থ", "Someone's unwell", "আহা রে। তাড়াতাড়ি সুস্থ হয়ে যাক। তুমিও নিজের খেয়াল রাইখো।", "Oh no. Wishing them a quick recovery. Look after yourself too.", { follow: { after: 4, id: "fam-better" } }],
    ["টেনশনে আছি", "A bit tense", "সব বাসাতেই কখনো কখনো এমন হয়। কারো সাথে মন খুলে কথা বলো, হালকা লাগবে।", "Every home has days like that. Talk it out with someone, it'll feel lighter.", { care: true }],
  ]),
  Q("fam-better", "family", "ঐদিন বলছিলা বাসায় কেউ অসুস্থ। এখন কেমন আছে?", "You said someone at home was unwell. How are they now?", [
    ["ভালো হয়ে গেছে", "Much better", "যাক, বাঁচলাম! এই খুশিতে এক কাপ চা ফ্রি।", "What a relief! A free cup of tea for that news."],
    ["এখনো অসুস্থ", "Still unwell", "দোয়া রইলো, মামা। তুমি ভাইঙ্গা পইড়ো না।", "My best wishes to them. Don't let it wear you down."],
  ], true),
  Q("fam-ammu", "family", "আম্মুর হাতের কোন রান্নাটা সবচেয়ে মিস করো?", "Which of your mum's dishes would you miss most?", [
    ["ভুনা খিচুড়ি", "Bhuna khichuri", "বৃষ্টির দিনে খিচুড়ি... আহা, মামার জিভে পানি আইসা গেলো।", "Khichuri on a rainy day... my mouth is watering."],
    ["মাছের ঝোল", "Fish curry", "মায়ের হাতের মাছের ঝোলের কোনো তুলনা নাই।", "Nothing beats a mother's fish curry."],
    ["পিঠা", "Pitha", "শীতের পিঠা! এই সময়টাই তো পিঠার।", "Winter pitha! It's the season for it."],
    ["সবই", "All of it", "ঠিক কথা, মায়ের রান্না সবই সেরা।", "Fair enough, it's all the best."],
  ]),
  Q("fam-siblings", "family", "ভাই-বোন আছে? ঝগড়া বেশি হয় নাকি ভাব বেশি?", "Any brothers or sisters? More fights or more friendship?", [
    ["ঝগড়া বেশি", "More fights", "হা হা! ঝগড়া যত বেশি, ভালোবাসাও তত বেশি।", "Ha! The more you fight, the more you love each other."],
    ["ভাব বেশি", "More friends", "বাহ! এমন ভাই-বোন ভাগ্যে থাকে।", "Lucky you, that's a real gift."],
    ["আমি একা", "Only child", "তাহলে বন্ধুরাই ভাই-বোন। টং তো আছেই।", "Then your friends are your siblings. And there's always the stall."],
  ]),
  Q("fam-nanu", "family", "নানু-দাদুর বাড়ি শেষ কবে গেছো?", "When did you last visit your grandparents?", [
    ["এই মাসে", "This month", "ভালো করছো। বুড়া মানুষেরা নাতি-নাতনি দেখলে দশ বছর কম বয়সী হয়ে যায়।", "Good on you. Grandparents grow ten years younger when they see you."],
    ["অনেকদিন আগে", "Ages ago", "একটা ফোন দিও আজকে। পাঁচ মিনিটের ফোনে তাদের পুরা দিন ভালো যায়।", "Give them a call today. Five minutes makes their whole day."],
    ["তারা আমাদের সাথেই থাকে", "They live with us", "তাহলে তো তুমি সৌভাগ্যবান। গল্প শুইনো তাদের, পুরান দিনের।", "Lucky you. Ask them for stories from the old days."],
  ]),
  Q("fam-abbu", "family", "আব্বুর সাথে শেষ কবে লম্বা গল্প করছো?", "When did you last have a long chat with your dad?", [
    ["এই সপ্তাহে", "This week", "বাহ! বাবারা মুখে বলে না, কিন্তু খুব খুশি হয়।", "Nice! Dads don't say it, but it means a lot to them."],
    ["মনে নাই", "Can't remember", "আজ রাতে খাবার টেবিলে একটা প্রশ্ন কইরো: 'তোমার ছাত্রজীবন কেমন ছিল?' দেখো কী হয়।", "Tonight at dinner, ask: 'What were you like as a student?' See what happens."],
    ["কথা কম হয়", "We don't talk much", "অনেক বাসায় এমন। ছোট্ট একটা কাপ চা নিয়া পাশে বইসো, কথা নিজেই আসবে।", "Many homes are like that. Sit beside him with a cup of tea; the words will come."],
  ]),
  Q("fam-help", "family", "আজ বাসায় কোনো কাজে হাত লাগাইছো?", "Did you help with anything at home today?", [
    ["হ্যাঁ", "Yes", "শাবাশ! এমন ছেলেমেয়েরেই সবাই ভালোবাসে।", "Well done! That's how you win everyone's heart."],
    ["এখনো না", "Not yet", "এখনো দিন বাকি। বাজারের ব্যাগটা ধরলেও চলবে।", "The day's not over. Even carrying the shopping counts."],
  ]),

  // ---- trips ----
  Q("trip-last", "trips", "শেষ কবে কোথাও ঘুরতে গেছো?", "When did you last go somewhere for a trip?", [
    ["এই মাসেই", "This month", "কোথায় গেছিলা? টং-এ ছবি দিও, সবাই দেখুক।", "Where to? Share a photo in a group, let everyone see."],
    ["অনেকদিন হয়", "Ages ago", "পরীক্ষার পর একটা ছোট ট্যুর প্ল্যান করো, বন্ধুরা মিলে।", "Plan a small trip with friends after your exams."],
    ["প্ল্যান করছি", "Planning one", "বাহ! কোথায় যাবা? ফিরলে গল্প শুনাইও।", "Nice! Tell me all about it when you're back.", { follow: { after: 10, id: "trip-went" } }],
  ]),
  Q("trip-went", "trips", "ঐদিন বলছিলা ঘুরতে যাবা। গেছিলা? কেমন লাগলো?", "You said you were planning a trip. Did you go? How was it?", [
    ["দারুণ!", "Amazing!", "শুইনা আমারও ঘুরতে যাইতে মন চাইতেছে! ছবিগুলা বন্ধুদের গ্রুপে দিও।", "Now I want to travel too! Share the photos with your friends."],
    ["যাওয়া হয়নি", "Didn't happen", "সমস্যা নাই, মামা। প্ল্যান বাতিল হয়, আবার হয়।", "No worries. Plans fall through, and new ones come."],
  ], true),
  Q("trip-sea-hill", "trips", "সমুদ্র না পাহাড়, কোনটা বেশি টানে?", "Sea or hills, which calls you more?", [
    ["সমুদ্র", "The sea", "কক্সবাজারের ঢেউ আর সন্ধ্যার সূর্য... আহা।", "Cox's Bazar waves and a sunset... lovely."],
    ["পাহাড়", "The hills", "বান্দরবানের মেঘ, সাজেকের সকাল! জীবনে একবার যাইতেই হবে।", "Bandarban clouds, a Sajek sunrise. Go at least once in your life."],
    ["চা-বাগান", "Tea gardens", "শ্রীমঙ্গল! সেখানে তো আমার আত্মীয়রা থাকে, হা হা।", "Sreemangal! That's where my relatives live, ha ha."],
  ]),
  Q("trip-dream", "trips", "জীবনে একটা জায়গায় যাইতে পারলে কোথায় যাইতা?", "If you could go anywhere once in your life, where?", [
    ["দেশের ভিতরে", "Somewhere in Bangladesh", "ভালো! নিজের দেশটা আগে ভালো কইরা দেখো, অনেক সুন্দর।", "Good choice. See your own country first, it's beautiful."],
    ["বিদেশে", "Abroad", "স্বপ্ন দেখো বড় কইরা। পড়াশোনা ভালো হইলে স্কলারশিপেও যাওয়া যায়।", "Dream big. Good grades can take you there on a scholarship."],
    ["গ্রামের বাড়ি", "My village home", "সবচেয়ে সুন্দর জায়গা তো সেইটাই, মামা।", "That's the most beautiful place of all."],
  ]),
  Q("trip-village", "trips", "গ্রামের বাড়ি আছে? শেষ কবে গেছো?", "Do you have a village home? When did you last go?", [
    ["ছুটিতে যাই", "In the holidays", "পুকুরে গোসল, খোলা মাঠ... শহরে এসব কই পাবা!", "Pond swims, open fields... you can't get that in the city!"],
    ["অনেকদিন যাই না", "Not for ages", "পরের ছুটিতে একবার ঘুইরা আসো। মাটির ঘ্রাণ মন ভালো কইরা দেয়।", "Go back next holiday. The smell of the soil does wonders."],
    ["নাই", "No", "তাহলে কোনো বন্ধুর গ্রামে যাইও কোনোদিন, দাওয়াত নিয়া।", "Then visit a friend's village some day, when they invite you."],
  ]),
  Q("trip-friends", "trips", "বন্ধুদের সাথে কখনো ট্যুরে গেছো?", "Ever been on a trip with just your friends?", [
    ["হ্যাঁ, দারুণ ছিল", "Yes, loved it", "বন্ধুদের সাথে ট্যুরের গল্প বুড়া বয়সেও মনে থাকে।", "Trips with friends are stories you'll tell when you're old."],
    ["বাসা থেকে দেয় না", "Not allowed yet", "আস্তে আস্তে হবে। আগে কাছের কোথাও দিনে দিনে ঘুইরা আসো।", "It'll come. Start with a day trip somewhere close."],
    ["প্ল্যান হয়, যাওয়া হয় না", "Always planned, never happens", "টং-এর সব গ্রুপেরই এক অবস্থা, হা হা! এবার তারিখ ঠিক কইরা ফালাও।", "Every group's story, ha! Fix a date this time."],
  ]),

  // ---- food ----
  Q("food-street", "food", "রাস্তার খাবারের মধ্যে প্রিয় কোনটা?", "Favourite street food?", [
    ["ফুচকা", "Fuchka", "টক বেশি, ঝাল বেশি, তাই না? হা হা।", "Extra tangy, extra spicy, right? Ha!"],
    ["চটপটি", "Chotpoti", "চটপটি আর এক কাপ চা, বিকাল জমে যায়।", "Chotpoti and a cup of tea, the perfect afternoon."],
    ["সিঙ্গারা-সমুচা", "Singara, samosa", "আমার টং-এর সিঙ্গারা কিন্তু সবচেয়ে মচমচা!", "My stall's singaras are the crispiest, you know!"],
    ["ঝালমুড়ি", "Jhalmuri", "ঝালমুড়ি ছাড়া আড্ডা হয় নাকি!", "What's an adda without jhalmuri!"],
  ]),
  Q("food-breakfast", "food", "আজ সকালে নাস্তা করছো তো?", "Did you have breakfast this morning?", [
    ["হ্যাঁ", "Yes", "শাবাশ। খালি পেটে মাথা চলে না।", "Good. An empty stomach makes an empty head."],
    ["সময় পাই নাই", "No time", "কাল একটা কলা আর রুটি হইলেও খাইয়া বাইর হইও, মামা।", "Tomorrow, grab at least a banana and bread on the way out."],
    ["চা-ই নাস্তা", "Tea is breakfast", "হা হা! চা আমার প্রিয়, কিন্তু শুধু চা দিয়া চলবে না।", "Ha! I love tea too, but tea alone won't do."],
  ]),
  Q("food-cha", "food", "চা কেমন খাও? দুধ চা না রং চা?", "How do you take your tea? Milk or plain?", [
    ["দুধ চা", "Milk tea", "কড়া লিকার, ঘন দুধ, চিনি একটু বেশি? বুঝছি।", "Strong brew, thick milk, a bit extra sugar? Got it."],
    ["রং চা", "Plain tea", "আদা-লেবু দিয়া রং চা, শরীর-মন দুইটাই চাঙ্গা।", "Plain tea with ginger and lemon, wakes up body and mind."],
    ["চা খাই না", "I don't drink tea", "টং-এ আইসা চা খাও না! ঠিক আছে, তোমার জন্য এক গ্লাস পানি।", "At a tea stall and no tea! Fine, a glass of water for you."],
  ]),
  Q("food-cook", "food", "নিজে কিছু রান্না করতে পারো?", "Can you cook anything yourself?", [
    ["ডিম ভাজি পর্যন্ত", "Up to fried eggs", "শুরু তো ভালোই! পরের ধাপ খিচুড়ি।", "A good start! Khichuri is the next step."],
    ["অনেক কিছু", "Quite a lot", "বাহ! একদিন বন্ধুদের দাওয়াত দাও।", "Wow! Invite your friends over one day."],
    ["কিছুই না", "Nothing", "একটা সহজ জিনিস শিখা ফালাও। বড় হইলে কাজে লাগবে।", "Learn one simple dish. You'll thank yourself later."],
  ]),
  Q("food-eid", "food", "উৎসবের খাবারের মধ্যে কোনটা সবচেয়ে ভালো লাগে?", "Which festival food do you love most?", [
    ["সেমাই", "Shemai", "মিষ্টি সেমাই না হইলে উৎসব অসম্পূর্ণ।", "No festival is complete without sweet shemai."],
    ["বিরিয়ানি", "Biryani", "বিরিয়ানির কথা শুনলেই খিদা লাইগা যায়!", "Just hearing biryani makes me hungry!"],
    ["মিষ্টি", "Sweets", "রসগোল্লা না চমচম? দুইটাই চলে।", "Roshogolla or chomchom? Both, obviously."],
    ["পায়েস", "Payesh", "নতুন চালের পায়েস, আহা।", "Payesh with new rice, lovely."],
  ]),
  Q("food-water", "food", "আজ পানি খাইছো ঠিকমতো?", "Have you been drinking enough water today?", [
    ["হ্যাঁ", "Yes", "ভালো। পানি কম খাইলে মাথা ধরে, পড়াও আগায় না।", "Good. Too little water means headaches and slow studying."],
    ["ভুইলা গেছি", "Forgot", "এখনই এক গ্লাস খাও তো, মামা। আমি অপেক্ষা করতেছি।", "Go drink a glass right now. I'll wait."],
  ]),

  // ---- friends ----
  Q("fr-best", "friends", "সবচেয়ে কাছের বন্ধুর সাথে শেষ কবে দেখা হইছে?", "When did you last meet your closest friend?", [
    ["আজকেই", "Today", "বাহ! বন্ধুত্ব এমনই থাকুক।", "Lovely, may it stay that way."],
    ["অনেকদিন হয়", "It's been a while", "একটা মেসেজ দাও আজ, 'চা খাবি?' ব্যস, এইটুকুই।", "Send a message today: 'Tea?' That's all it takes."],
    ["দূরে থাকে", "They live far away", "দূরে থাকলেও কাছের থাকা যায়। একটা ভয়েস মেসেজ পাঠাও।", "Far away can still be close. Send a voice message."],
  ]),
  Q("fr-new", "friends", "এই বছর নতুন কোনো বন্ধু হইছে?", "Made any new friends this year?", [
    ["হ্যাঁ", "Yes", "নতুন বন্ধু মানে নতুন গল্প। টং-এ নিয়া আসো একদিন।", "New friends, new stories. Bring them to the stall."],
    ["না", "Not really", "ক্লাসের যে চুপচাপ থাকে, তারে একদিন হাই বইলো। অনেক সময় সেরা বন্ধুরা ওইখানেই থাকে।", "Say hi to the quiet one in class. The best friends are often there."],
  ]),
  Q("fr-fight", "friends", "কোনো বন্ধুর সাথে রাগ কইরা আছো?", "Are you upset with any friend right now?", [
    ["না, সব ঠিক", "No, all fine", "যাক, শান্তি।", "Good, peace all round."],
    ["একটু আছে", "A little", "রাগ বেশিদিন রাখলে বন্ধুত্ব ঠান্ডা হয়ে যায়। আগে তুমিই 'সরি' বইলা দেখো।", "Anger held too long cools a friendship. Try being the first to say sorry.", { follow: { after: 5, id: "fr-fight-after" } }],
  ]),
  Q("fr-fight-after", "friends", "ঐ বন্ধুর সাথে রাগটা মিটছে?", "Did you and that friend make up?", [
    ["হ্যাঁ, মিটে গেছে", "Yes, we're fine", "এইতো! এই খুশিতে দুই কাপ চা, তোমাদের দুইজনের।", "There we go! Two cups of tea, one for each of you."],
    ["এখনো না", "Not yet", "তাড়াহুড়া নাই। সময় দাও, তবে দরজাটা খোলা রাইখো।", "No rush. Give it time, but keep the door open."],
  ], true),
  Q("fr-group", "friends", "তোমাদের বন্ধুদের গ্রুপের নাম কী রাখছো?", "What's your friend group called?", [
    ["অদ্ভুত একটা নাম", "Something weird", "সব সেরা গ্রুপের নামই অদ্ভুত হয়, হা হা।", "The best groups always have weird names, ha!"],
    ["নাম নাই", "No name", "একটা নাম দিয়া দাও! টং-এ একটা গ্রুপ খুইলা ফালাও।", "Give it one! Start a group on টং."],
  ]),
  Q("fr-thanks", "friends", "এমন কেউ আছে যারে অনেকদিন ধন্যবাদ বলা হয় নাই?", "Is there someone you've been meaning to thank?", [
    ["হ্যাঁ, আছে", "Yes", "আজকেই বইলা দাও। একটা ছোট্ট মেসেজ, অনেক বড় খুশি।", "Tell them today. A tiny message, a big smile."],
    ["মনে পড়ছে না", "Can't think of anyone", "আচ্ছা। মনে পড়লে বইলা দিও, দেরি কইরো না।", "Okay. When someone comes to mind, don't wait."],
  ]),

  // ---- dreams ----
  Q("dr-job", "dreams", "বড় হয়ে কী হইতে চাও?", "What do you want to become?", [
    ["ডাক্তার/ইঞ্জিনিয়ার", "Doctor or engineer", "ভালো স্বপ্ন। মনে রাইখো, মানুষের পাশে থাকাটাই আসল।", "A fine dream. Remember, being there for people is what matters."],
    ["নিজের ব্যবসা", "My own business", "আমিও তো ব্যবসায়ী, ছোট্ট টং-এর! শুরু ছোট থেকেই হয়।", "I'm a businessman too, of a tiny stall! Every start is small."],
    ["এখনো জানি না", "Not sure yet", "না জানাটাই স্বাভাবিক, মামা। যা ভালো লাগে, সেইটা খুঁজতে থাকো।", "Not knowing is normal. Keep looking for what you enjoy."],
    ["শিল্পী/লেখক", "Artist or writer", "বাহ! টং-এর দেয়ালে একদিন তোমার ছবি টাঙামু।", "Wow! One day I'll hang your art on my stall's wall."],
  ]),
  Q("dr-skill", "dreams", "পড়ার বাইরে কোন জিনিসটা শিখতে চাও?", "What would you like to learn outside your studies?", [
    ["গান/বাজনা", "Music", "গলা খুলে গাও। টং-এর আড্ডায় একদিন শুনামু।", "Sing out loud. You can perform at the stall one day."],
    ["কম্পিউটার/কোডিং", "Computers, coding", "ভবিষ্যৎ তো ওইটাই। আইসিটি বইটা দিয়াই শুরু করো।", "That's the future. Start with your ICT book."],
    ["আঁকা", "Drawing", "একটা খাতা আর পেন্সিল, শুরু করতে আর কিছু লাগে না।", "A notebook and a pencil, that's all you need to start."],
    ["খেলা", "A sport", "শরীর ঠিক তো মন ঠিক। মাঠে যাও।", "Healthy body, healthy mind. Get out on the field."],
  ]),
  Q("dr-proud", "dreams", "এই মাসে নিজের কোন কাজটা নিয়া গর্ব হয়?", "What are you proud of this month?", [
    ["পড়ায় ভালো করছি", "Did well in studies", "শাবাশ! কষ্টের ফল মিষ্টি হয়।", "Well done! Hard work pays off."],
    ["কাউকে সাহায্য করছি", "Helped someone", "এইটাই তো আসল বড় কাজ, মামা।", "That's the biggest thing of all."],
    ["নতুন কিছু শিখছি", "Learned something new", "শেখার শেষ নাই। চালায় যাও।", "There's no end to learning. Keep going."],
    ["কিছু মনে পড়ছে না", "Nothing comes to mind", "তুমি আজ আসছো, কথা বলছো, এইটাও কম না। ছোট জিনিসও গোনা যায়।", "You showed up today. Small things count too."],
  ]),
  Q("dr-hero", "dreams", "তোমার চেনা মানুষদের মধ্যে কারে সবচেয়ে বেশি শ্রদ্ধা করো?", "Who do you look up to among people you know?", [
    ["আব্বু-আম্মু", "My parents", "তাদের বইলো একদিন। শুনলে চোখে পানি আসবে।", "Tell them one day. It'll bring tears to their eyes."],
    ["কোনো শিক্ষক", "A teacher", "ভালো শিক্ষক জীবন বদলায় দেয়। তারে একটা ধন্যবাদ দিও।", "Good teachers change lives. Send them a thank-you."],
    ["কোনো বন্ধু", "A friend", "এমন বন্ধু ধইরা রাইখো।", "Hold on to a friend like that."],
  ]),

  // ---- mood (gentle; low answers get a caring line) ----
  Q("mood-week", "mood", "সপ্তাহটা কেমন যাইতেছে?", "How's your week going?", [
    ["দারুণ", "Great", "এইতো চাই! আরেক কাপ চা হয়ে যাক।", "That's what I like to hear! Another cup?"],
    ["চলে যায়", "Okay", "চলতে থাকুক। সপ্তাহের শেষে একটু নিজের জন্য সময় রাইখো।", "Keep going. Save a little time for yourself at the weekend."],
    ["ভালো না", "Not good", "কী হইছে, মামা? একা রাইখো না, বন্ধু বা বাসার কারো সাথে কথা বলো।", "What's wrong? Don't keep it to yourself; talk to a friend or someone at home.", { care: true }],
  ]),
  Q("mood-sleep", "mood", "রাতে ঘুম ঠিকমতো হইতেছে?", "Are you sleeping well at night?", [
    ["হ্যাঁ", "Yes", "ভালো ঘুম মানে অর্ধেক পড়া হয়ে গেলো।", "Good sleep is half the studying done."],
    ["রাত জাগি অনেক", "I stay up late", "রাত ১২টার পর ফোন রাইখা দাও, মামা। সকালে মাথা অনেক পরিষ্কার থাকবে।", "Put the phone down after midnight. Your head will be clearer in the morning."],
    ["ঘুম আসে না", "Can't sleep", "মাথায় অনেক চিন্তা থাকলে এমন হয়। কারো সাথে কথা বলো; লম্বা নিঃশ্বাস নিয়া শুইয়া থাকো।", "That happens when the mind is busy. Talk to someone; lie down and take slow breaths.", { care: true }],
  ]),
  Q("mood-smile", "mood", "আজকে কোনো কিছুতে হাসি আসছে?", "Did anything make you smile today?", [
    ["হ্যাঁ!", "Yes!", "কীসে? থাক, বইলো না, শুধু হাসিটা ধইরা রাখো।", "Keep that smile, whatever it was."],
    ["এখনো না", "Not yet", "তাহলে শোনো: আমার কেটলি আজ তিনবার পইড়া গেছে। এবার হাসো, হা হা।", "Then here: my kettle fell over three times today. Now laugh!"],
  ]),
  Q("mood-stress", "mood", "পড়াশোনা নিয়া চাপ কেমন লাগে এখন?", "How much is study pressure weighing on you?", [
    ["ঠিক আছে", "It's fine", "ভালো। এইভাবেই ধীরে-সুস্থে চলো।", "Good. Keep a steady pace."],
    ["অনেক চাপ", "A lot", "একবারে সব না, একটা একটা কইরা। আজকের জন্য শুধু একটা ছোট কাজ ঠিক করো।", "Not everything at once. Pick one small task for today.", { to: PLAN, care: true }],
  ]),
  Q("mood-alone", "mood", "কখনো একা একা লাগে?", "Do you ever feel lonely?", [
    ["না", "No", "ভালো। আর কাউরে একা দেখলে তারে ডাক দিও।", "Good. If you see someone alone, call them over."],
    ["মাঝে মাঝে", "Sometimes", "সবারই লাগে, মামা। টং-এর আড্ডাখানায় ঢুকে একটা হাই দাও।", "Everyone does sometimes. Drop a hi in the open room.", { care: true }],
    ["প্রায়ই", "Often", "তুমি একা না, মামা। কাছের কারো সাথে কথা বলো, একটু হইলেও।", "You're not alone. Talk to someone close, even a little.", { care: true }],
  ]),

  // ---- study (Mama-style, never nagging) ----
  Q("st-subject", "study", "কোন সাবজেক্টটা এখন সবচেয়ে কঠিন লাগে?", "Which subject feels hardest right now?", [
    ["গণিত", "Maths", "গণিত রোজ একটু একটু, দেখবা একদিন সহজ হয়ে গেছে।", "A little maths every day, and one day it gets easy.", { to: AI }],
    ["ইংরেজি", "English", "রোজ একটা প্যারাগ্রাফ জোরে পইড়ো। মুখ খুললেই ইংরেজি আসে।", "Read one paragraph aloud a day. English comes when you speak it.", { to: AI }],
    ["বিজ্ঞান", "Science", "বিজ্ঞান মুখস্থ না, বুঝতে হয়। AI টিউটররে জিজ্ঞাসা করো, ধাপে ধাপে বুঝায়।", "Science is about understanding, not memorising. Ask the AI tutor.", { to: AI }],
    ["সবই সহজ", "All easy", "বাহ, বাহ! তাহলে বন্ধুদের একটু সাহায্য কইরো।", "Wow! Then help your friends a little."],
  ]),
  Q("st-today", "study", "আজকে পড়ার টেবিলে বসছো?", "Did you sit down to study today?", [
    ["হ্যাঁ", "Yes", "শাবাশ, মামা! পড়া শেষে এক কাপ চা তোমার পাওনা।", "Well done! You've earned a cup of tea."],
    ["এখনো না", "Not yet", "মাত্র ২৫ মিনিট বসো। শুরুটাই কঠিন, তারপর চলে।", "Just 25 minutes. Starting is the hard part.", { to: FOCUS }],
    ["আজ ছুটি", "Day off", "বিশ্রামও দরকার। কাল আবার শুরু।", "Rest matters too. Back at it tomorrow."],
  ]),
  Q("st-exam", "study", "সামনে কোনো পরীক্ষা আছে?", "Any exams coming up?", [
    ["হ্যাঁ", "Yes", "প্ল্যানারে তারিখটা লিখা রাখো, আমি আগের দিন মনে করায় দিমু।", "Put the date in your planner; I'll remind you the day before.", { to: PLAN, follow: { after: 14, id: "st-exam-after" } }],
    ["না", "No", "তাহলে এখনই সময়, চাপ ছাড়া একটু আগায় রাখার।", "Then it's the perfect time to get ahead without pressure."],
  ]),
  Q("st-exam-after", "study", "ঐ পরীক্ষাটা কেমন হইলো?", "How did that exam go?", [
    ["ভালো হইছে", "Went well", "শাবাশ, মামা! এই খুশিতে এক কাপ চা খাও!", "Celebrate with a cup of tea!"],
    ["মোটামুটি", "So-so", "যা হইছে হইছে। পরেরটায় কী অন্যরকম করবা, শুধু সেইটা ভাবো।", "What's done is done. Just think what you'll do differently next time."],
    ["খারাপ", "Badly", "একটা পরীক্ষা তোমারে মাপে না, মামা। মন খারাপ কইরো না।", "One exam doesn't measure you. Don't lose heart.", { care: true }],
  ], true),
  Q("st-place", "study", "কোথায় বইসা পড়তে সবচেয়ে ভালো লাগে?", "Where do you like studying most?", [
    ["নিজের রুমে", "My room", "দরজা বন্ধ, ফোন দূরে, তাহলেই জাদু।", "Door shut, phone away, and the magic happens."],
    ["ছাদে", "On the roof", "খোলা হাওয়ায় পড়া, মাথা ঠান্ডা থাকে।", "Studying in the open air keeps the head cool."],
    ["লাইব্রেরিতে", "Library", "লাইব্রেরির চুপচাপ, পড়ার জন্য সেরা।", "That library quiet is the best."],
    ["বিছানায়", "In bed", "হা হা! তারপর ঘুম আইসা পড়ে, তাই না?", "Ha! And then you fall asleep, right?"],
  ]),
  Q("st-friends", "study", "বন্ধুদের সাথে একসাথে পড়ো কখনো?", "Do you ever study with friends?", [
    ["হ্যাঁ", "Yes", "একজন বুঝাইলে দুইজন শিখে। চালায় যাও।", "When one explains, two learn. Keep it up."],
    ["না, একা পড়ি", "No, alone", "একা পড়াও ভালো। তবে আটকাইলে টং-এ একটা স্টাডি গ্রুপ খুলো।", "Alone works too. If you get stuck, start a study group here."],
  ]),
  Q("st-phone", "study", "পড়ার সময় ফোন কতবার হাতে নাও? সত্যি বলবা!", "How often do you pick up your phone while studying? Honestly!", [
    ["খুব কম", "Rarely", "বাহ, তুমি তো ওস্তাদ!", "You're a master!"],
    ["অনেকবার", "A lot", "হা হা, সবারই এক রোগ। স্টাডি মোড চালু কইরা ফোন উল্টায় রাখো।", "Ha, everyone's got that bug. Turn on Study Mode and flip the phone over.", { to: FOCUS }],
  ]),
  Q("st-teacher", "study", "এখনকার কোন শিক্ষকের ক্লাস সবচেয়ে ভালো লাগে?", "Whose class do you enjoy most these days?", [
    ["আছে একজন", "There's one", "তারে বইলো একদিন। শিক্ষকরা এমন কথা শুনলে খুব খুশি হন।", "Tell them some day. Teachers love hearing that."],
    ["কারোটাই না", "Nobody's", "হয়তো সাবজেক্টটা ভালো লাগবে একদিন, শিক্ষকের জন্য না, নিজের জন্য।", "Maybe you'll love a subject one day, for yourself, not the teacher."],
  ]),

  // ---- life ----
  Q("life-rain", "life", "বৃষ্টি হইলে কী করতে ইচ্ছা করে?", "What do you feel like doing when it rains?", [
    ["ভিজতে", "Get soaked", "হা হা! তবে জ্বর বাধাইও না।", "Ha! Just don't catch a fever."],
    ["খিচুড়ি খাইতে", "Eat khichuri", "এইটাই তো বাঙালির বৃষ্টি।", "That's the true Bengali rain."],
    ["ঘুমাইতে", "Sleep", "বৃষ্টির শব্দে ঘুম, আহা।", "Sleeping to the sound of rain, perfect."],
  ]),
  Q("life-season", "life", "কোন ঋতুটা সবচেয়ে প্রিয়?", "Which season do you love most?", [
    ["শীত", "Winter", "পিঠা, লেপ আর ভাপা পিঠার ধোঁয়া!", "Pitha, blankets and steaming bhapa pitha!"],
    ["বর্ষা", "Monsoon", "কদম ফুল আর টিনের চালে বৃষ্টি।", "Kadam flowers and rain on a tin roof."],
    ["বসন্ত", "Spring", "হলুদ শাড়ি-পাঞ্জাবি আর কোকিলের ডাক।", "Yellow clothes and the koel's song."],
    ["গ্রীষ্ম", "Summer", "আম-কাঁঠালের দিন! আর কী লাগে।", "Mango and jackfruit season! What more could you want."],
  ]),
  Q("life-morning", "life", "তুমি সকালের মানুষ না রাতের মানুষ?", "Are you a morning person or a night owl?", [
    ["সকালের", "Morning", "আমার মতো! ভোরে টং খুলি আমি।", "Like me! I open the stall at dawn."],
    ["রাতের", "Night", "রাত জাগা ভালো, কিন্তু ঘুমটা পুরা কইরো।", "Night is fine, but get your full sleep."],
  ]),
  Q("life-walk", "life", "শেষ কবে খোলা আকাশের নিচে হাঁটছো?", "When did you last go for a walk outside?", [
    ["আজকেই", "Today", "ভালো। শরীর আর মন দুইটাই খুশি।", "Good, body and mind both happy."],
    ["মনে নাই", "Can't remember", "আজ বিকালে দশ মিনিট হাঁইটা আসো, ফোন ছাড়া।", "Take a ten-minute walk this afternoon, no phone."],
  ]),
  Q("life-kind", "life", "আজকে কারো জন্য ছোট্ট কোনো ভালো কাজ করছো?", "Did you do something kind for someone today?", [
    ["হ্যাঁ", "Yes", "দুনিয়া তোমাদের মতো মানুষের জন্যই সুন্দর।", "People like you make the world lovely."],
    ["এখনো না", "Not yet", "রিকশাওয়ালা মামারে একটা হাসি দিয়া ধন্যবাদ, ওইটাও গোনা হয়।", "A smile and thanks to the rickshaw driver counts too."],
  ]),
  Q("life-cricket", "life", "ক্রিকেট দেখো? বাংলাদেশের খেলা থাকলে টং-এ ভিড় লাইগা যায়!", "Do you watch cricket? My stall gets packed on match days!", [
    ["অবশ্যই!", "Of course!", "তাইলে পরের ম্যাচে টং-এ চইলা আসো, এক সাথে চিল্লামু।", "Then come to the stall for the next match, we'll cheer together."],
    ["ফুটবল বেশি", "More football", "ফুটবলের দলও আছে আমার টং-এ, ঝগড়াও হয় অনেক, হা হা।", "There's a football crowd here too, and plenty of arguments, ha!"],
    ["খেলা দেখি না", "I don't watch", "তাতে কী, আড্ডার জন্য খেলা লাগে না।", "No matter, an adda doesn't need a match."],
  ]),

  // ---- fun ----
  Q("fun-song", "fun", "এখন কোন গানটা মাথায় ঘুরতেছে?", "What song is stuck in your head these days?", [
    ["বাংলা গান", "A Bangla song", "বাংলা গানের মতো কিছু নাই, মামা।", "Nothing like a Bangla song."],
    ["ইংরেজি গান", "An English song", "আমারে একদিন শুনাইও, আমি তো বুঝি না, হা হা।", "Play it for me some day, though I won't understand a word!"],
    ["কোনো গান না", "None", "তাহলে আমার রেডিওতে যা বাজে তাই শুনো!", "Then listen to whatever my radio's playing!"],
  ]),
  Q("fun-movie", "fun", "শেষ কোন সিনেমা বা নাটক দেখছো, ভালো লাগছে?", "Seen a good film or drama lately?", [
    ["হ্যাঁ, দারুণ", "Yes, loved it", "বন্ধুদের গ্রুপে নামটা দিও, সবাই দেখুক।", "Share the name with your friends."],
    ["সময় পাই না", "No time", "ছুটির দিনে একটা দেখো, পরিবারের সবার সাথে।", "Watch one on a day off, with the family."],
  ]),
  Q("fun-superpower", "fun", "একটা জাদুর ক্ষমতা পাইলে কোনটা নিতা?", "If you could have one superpower, which?", [
    ["উড়তে পারা", "Flying", "জ্যাম ছাড়া ঢাকা পার! সবাই তোমারে হিংসা করবে।", "Crossing Dhaka with no traffic jam! Everyone would envy you."],
    ["মনের কথা পড়া", "Reading minds", "সাবধান, সবার মনের কথা জানলে মাথা ঘুরবে, হা হা।", "Careful, knowing everyone's thoughts would make your head spin!"],
    ["সময় থামানো", "Stopping time", "পরীক্ষার আগের রাতে কাজে লাগতো, তাই না?", "Handy the night before an exam, eh?"],
  ]),
  Q("fun-pet", "fun", "বিড়াল না কুকুর?", "Cats or dogs?", [
    ["বিড়াল", "Cats", "আমার টং-এর বিড়ালটা প্রতিদিন দুধ চা খাইতে আসে!", "My stall's cat comes for milk tea every day!"],
    ["কুকুর", "Dogs", "পাড়ার কুকুরগুলা আমার সবচেয়ে বড় পাহারাদার।", "The neighbourhood dogs are my best guards."],
    ["দুইটাই", "Both", "তোমার মন অনেক বড়, মামা।", "You've got a big heart."],
  ]),
  Q("fun-hobby", "fun", "অবসরে সবচেয়ে বেশি কী করো?", "What do you do most in your free time?", [
    ["ফোন", "Phone", "হা হা, সৎ উত্তর! মাঝে মাঝে ফোনটারও ছুটি দাও।", "Ha, an honest answer! Give the phone a holiday sometimes."],
    ["বই পড়া", "Reading", "বাহ! কোন বইটা ভালো লাগলো, বন্ধুদের বইলো।", "Tell your friends which book you liked."],
    ["খেলাধুলা", "Sports", "শরীর ঠিক রাখো, মাঠই সেরা জিম।", "The field is the best gym."],
    ["আড্ডা", "Hanging out", "এই না হইলে টং-এর খদ্দের!", "Spoken like a true customer of my stall!"],
  ]),

  // ---- home & city ----
  Q("home-city", "home", "তোমার এলাকার সবচেয়ে ভালো জিনিস কী?", "What's the best thing about your area?", [
    ["খাবারের দোকান", "The food", "কোন দোকানের কী ভালো, বন্ধুদের জানাও।", "Tell your friends which shop is best for what."],
    ["মানুষজন", "The people", "ভালো প্রতিবেশী মানে অর্ধেক শান্তি।", "Good neighbours are half of happiness."],
    ["চুপচাপ পরিবেশ", "It's quiet", "শান্ত জায়গায় পড়াও ভালো হয়।", "Quiet places are good for studying too."],
  ]),
  Q("home-jam", "home", "জ্যামে বইসা সময় কী কইরা কাটাও?", "How do you pass the time stuck in traffic?", [
    ["গান শুনি", "Music", "জ্যাম আর গান, ঢাকার জীবন।", "Traffic and music, the Dhaka life."],
    ["পড়ার কিছু দেখি", "Revise something", "বাহ! ফ্ল্যাশকার্ডগুলা ওই সময়েই কাজে লাগে।", "Flashcards are perfect for that.", { to: { path: "/practice/cards", label: { bn: "ফ্ল্যাশকার্ড খোলো", en: "Open flashcards" } } }],
    ["রাগ করি", "Get angry", "হা হা, সবারই এক অবস্থা! লম্বা নিঃশ্বাস, মামা।", "Ha, same for everyone! Deep breath."],
  ]),
  Q("home-room", "home", "তোমার রুমটা এখন গোছানো নাকি...?", "Is your room tidy right now, or...?", [
    ["একদম গোছানো", "Spotless", "বাহ! আমার টং-টাও যদি এমন থাকতো।", "Wow, I wish my stall were that tidy."],
    ["যুদ্ধক্ষেত্র", "A battlefield", "হা হা! দশ মিনিট দাও, ঘর গোছাইলে মাথাও গোছায়।", "Ha! Give it ten minutes; a tidy room makes a tidy mind."],
  ]),
  // ---- more, so a round lasts over three months ----
  Q("fam-name", "family", "তোমার নামটা কে রাখছিল, জানো?", "Do you know who chose your name?", [
    ["জানি", "Yes", "নামের পিছনের গল্পটা খুব সুন্দর হয়। কোনোদিন আমারেও শুনাইও।", "There's always a lovely story behind a name. Tell me some day."],
    ["জানি না", "No idea", "আজ বাসায় জিজ্ঞাসা কইরো। দেখবা, সবাই হাসি মুখে গল্প করবে।", "Ask at home today. Everyone will smile telling you."],
  ]),
  Q("fam-photo", "family", "ছোটবেলার কোনো ছবি দেখলে সবচেয়ে বেশি হাসি পায়?", "Which childhood photo makes you laugh most?", [
    ["আছে একটা!", "There's one!", "সব বাসাতেই এমন একটা ছবি থাকে, যেইটা বড়রা সবাইরে দেখায়, হা হা।", "Every home has that one photo the grown-ups show everyone, ha!"],
    ["ছবি কম", "Not many photos", "তাহলে এখন থেকে পরিবারের সাথে ছবি তুলো। পরে অনেক দামি হবে।", "Then take family photos from now on. They'll be priceless later."],
  ]),
  Q("fam-call", "family", "বাসার বাইরে থাকো? বাড়িতে ফোন দাও তো ঠিকমতো?", "Living away from home? Calling home enough?", [
    ["বাসায়ই থাকি", "I live at home", "তাহলে আজ রাতে খাবার টেবিলে একটু বেশি গল্প কইরো।", "Then chat a bit more at dinner tonight."],
    ["রোজ ফোন দিই", "Every day", "লক্ষ্মী! মায়েরা এই ফোনের জন্য অপেক্ষা করে।", "Good on you! Mums wait for that call."],
    ["মাঝে মাঝে", "Now and then", "আজকে একটা দাও। শুধু 'কেমন আছো' বললেও চলবে।", "Call today. Even just 'how are you' is enough."],
  ]),
  Q("fam-tradition", "family", "তোমাদের বাসায় এমন কোনো নিয়ম আছে যা শুধু তোমাদেরই?", "Does your family have a little tradition of its own?", [
    ["হ্যাঁ, আছে", "Yes", "এইগুলাই পরিবারের আঠা, মামা। ধইরা রাইখো।", "That's what holds a family together. Keep it."],
    ["মনে হয় না", "Don't think so", "একটা শুরু কইরা দাও! শুক্রবার বিকালে সবাই মিলে চা, কেমন?", "Start one! Friday afternoon tea together, how about that?"],
  ]),
  Q("fam-cousins", "family", "কাজিনদের সাথে শেষ কবে আড্ডা হইছে?", "When did you last hang out with your cousins?", [
    ["সম্প্রতি", "Recently", "কাজিনদের আড্ডা মানেই হাসাহাসি আর পুরান গল্প।", "Cousins mean laughter and old stories."],
    ["অনেকদিন আগে", "Long ago", "একটা গ্রুপ খুইলা ফালাও টং-এ, সবাইরে ডাক দাও।", "Start a group on টং and call them all in."],
  ]),
  Q("trip-river", "trips", "লঞ্চ বা নৌকায় কখনো চড়ছো?", "Ever been on a launch or a boat?", [
    ["হ্যাঁ, দারুণ!", "Yes, loved it", "নদীর বাতাস আর চা, দুনিয়ার সেরা জিনিস।", "River breeze and tea, the best thing in the world."],
    ["না, কখনো না", "Never", "একবার চইড়ো। আমাদের দেশটা নদীর দেশ, নদী থেকে না দেখলে অর্ধেক দেখা।", "Try it once. This is a land of rivers; you've only seen half of it from the road."],
  ]),
  Q("trip-train", "trips", "ট্রেন না বাস, লম্বা পথে কোনটা ভালো লাগে?", "Train or bus for a long journey?", [
    ["ট্রেন", "Train", "জানালার পাশের সিট আর চা-ওয়ালার ডাক, আহা!", "A window seat and the tea-seller's call, lovely!"],
    ["বাস", "Bus", "দ্রুত যাওয়া যায়, ঠিক। তবে বমি-টমি না হইলেই হলো, হা হা।", "Faster, true. As long as you don't get travel-sick, ha!"],
    ["প্লেন!", "Plane!", "বড়লোক! আমারে একদিন নিয়া যাইও, হা হা।", "Fancy! Take me along some day, ha ha."],
  ]),
  Q("trip-history", "trips", "কোনো ঐতিহাসিক জায়গায় গেছো? যেমন মহাস্থানগড়, পানাম নগর, ষাট গম্বুজ?", "Visited a historical place, like Mahasthangarh, Panam Nagar or the Sixty Dome Mosque?", [
    ["হ্যাঁ, গেছি", "Yes", "ইতিহাস বই থেকে উইঠা আসে ওইসব জায়গায় গেলে।", "History jumps out of the textbook when you go there."],
    ["না, যাইতে চাই", "No, I'd like to", "পরের ছুটিতে প্ল্যান করো, ইতিহাস পরীক্ষাতেও কাজে লাগবে।", "Plan it for the next holiday; it'll help with history exams too."],
  ]),
  Q("trip-pack", "trips", "ট্যুরে গেলে ব্যাগে কোন জিনিসটা না নিলেই না?", "What's the one thing you always pack for a trip?", [
    ["চার্জার", "Charger", "হা হা, আজকালকার সবার উত্তর এইটাই!", "Ha, everyone's answer these days!"],
    ["খাবার", "Snacks", "জ্ঞানী মানুষ! খালি পেটে ঘোরা যায় না।", "Wise! You can't explore on an empty stomach."],
    ["ক্যামেরা", "Camera", "ছবি তুলো, কিন্তু চোখ দিয়াও দেইখো।", "Take photos, but look with your eyes too."],
  ]),
  Q("trip-dhaka", "trips", "ঢাকায় (বা তোমার শহরে) এমন কোনো জায়গা আছে যেখানে এখনো যাও নাই?", "Is there a place in your own city you've never been to?", [
    ["অনেক আছে", "Lots", "নিজের শহরটাই ঘুইরা দেখো একদিন, ট্যুরিস্টের মতো।", "Explore your own city like a tourist one day."],
    ["সব দেখা শেষ", "Seen it all", "সত্যি? তাহলে তুমিই বন্ধুদের গাইড!", "Really? Then you're the tour guide for your friends!"],
  ]),
  Q("food-mango", "food", "আমের মধ্যে কোনটা সেরা?", "Which mango is the best?", [
    ["হিমসাগর", "Himsagar", "রাজশাহীর মানুষ নাকি? হা হা।", "Are you from Rajshahi? Ha!"],
    ["ল্যাংড়া", "Langra", "ল্যাংড়ার ঘ্রাণ, অসাধারণ।", "That Langra smell, amazing."],
    ["ফজলি", "Fazli", "বড় বড় ফজলি, একটাতেই পেট ভরে।", "Huge Fazlis, one fills you up."],
    ["সব আমই ভালো", "All mangoes", "আম নিয়া ঝগড়া নাই, ঠিক কথা।", "No arguing about mangoes, fair enough."],
  ]),
  Q("food-spicy", "food", "ঝাল কেমন খাইতে পারো?", "How much spice can you handle?", [
    ["অনেক ঝাল!", "Very spicy!", "বাহ, বীর! কাঁচামরিচ চিবাইতে পারো?", "A hero! Can you chew a green chilli?"],
    ["মাঝামাঝি", "Medium", "মাঝামাঝিই নিরাপদ।", "Medium is the safe zone."],
    ["ঝাল খাই না", "No spice", "তাহলে ফুচকা খাও কেমনে? হা হা।", "Then how do you eat fuchka? Ha!"],
  ]),
  Q("food-fruit", "food", "এই সপ্তাহে কোনো ফল খাইছো?", "Had any fruit this week?", [
    ["হ্যাঁ", "Yes", "শাবাশ, শরীরের যত্ন নিতেছো।", "Good, you're looking after yourself."],
    ["না", "No", "একটা পেয়ারা হইলেও খাও আজকে। লবণ-মরিচ দিয়া!", "Have a guava today, with salt and chilli!"],
  ]),
  Q("food-tiffin", "food", "স্কুল-কলেজে টিফিনে কী খাও?", "What do you eat at school or college break?", [
    ["বাসা থেকে আনি", "Bring from home", "বাসার টিফিনের মতো ভালো কিছু নাই।", "Nothing beats a tiffin from home."],
    ["ক্যান্টিন", "Canteen", "ক্যান্টিনের শিঙ্গাড়া আর চা, ক্লাসের সেরা মুহূর্ত।", "Canteen singara and tea, the best part of class."],
    ["কিছু না", "Nothing", "খালি পেটে ক্লাস কইরো না, মামা। ছোট কিছু হইলেও নিয়া যাইও।", "Don't do classes hungry. Take something small."],
  ]),
  Q("food-biscuit", "food", "চায়ের সাথে কোন বিস্কুট?", "Which biscuit with your tea?", [
    ["টোস্ট", "Toast biscuit", "চায়ে ডুবায়া টোস্ট, আহা! কিন্তু বেশিক্ষণ ডুবাইলে পইড়া যায়।", "Dunked toast, lovely! Just don't dunk too long."],
    ["নোনতা বিস্কুট", "Salty biscuit", "নোনতা-মিষ্টির জোড়া, ঠিক আছে।", "Salty with sweet tea, good pairing."],
    ["কিছু না, শুধু চা", "Just tea", "খাঁটি চা-প্রেমী!", "A true tea lover!"],
  ]),
  Q("fr-memory", "friends", "বন্ধুদের সাথে সবচেয়ে মজার স্মৃতিটা কী?", "What's your funniest memory with friends?", [
    ["মনে পড়লেই হাসি পায়", "Still makes me laugh", "ঐ গল্পটা গ্রুপে আবার কও, সবাই আবার হাসবে।", "Tell it in the group again, everyone will laugh all over."],
    ["অনেকগুলা", "Too many", "এমন বন্ধু ভাগ্যে থাকে।", "Lucky to have friends like that."],
  ]),
  Q("fr-help", "friends", "কোনো বন্ধুর এখন সাহায্য দরকার মনে হয়?", "Does any friend seem to need some help right now?", [
    ["হ্যাঁ, মনে হয়", "I think so", "একটা মেসেজ দাও, শুধু 'আছি তোর পাশে'। অনেক বড় কাজ হয়।", "Send a message: 'I'm here for you.' It means a lot."],
    ["না, সবাই ঠিক", "No, all fine", "যাক। তবু চোখ-কান খোলা রাইখো।", "Good. Keep your eyes open anyway."],
  ]),
  Q("fr-birthday", "friends", "শেষ কোন বন্ধুর জন্মদিনে কী দিছিলা?", "What did you give a friend for their last birthday?", [
    ["উপহার", "A gift", "উপহারের দাম না, মনটাই আসল।", "It's the thought that counts."],
    ["শুধু শুভেচ্ছা", "Just wishes", "শুভেচ্ছাও উপহার। প্রোফাইলে জন্মদিন দিলে আমি মনে করায় দিমু।", "Wishes are a gift too. Add birthdays on profiles and I'll remind you."],
    ["ভুইলা গেছিলাম", "Forgot", "হা হা, হয়। এবার থেকে আমি আছি মনে করাইতে।", "Ha, happens. I'll remind you from now on."],
  ]),
  Q("fr-online", "friends", "অনলাইনের বন্ধু আর সামনাসামনি বন্ধু, কোনগুলা বেশি?", "More friends online or face to face?", [
    ["সামনাসামনি", "Face to face", "সামনাসামনি আড্ডার মজাই আলাদা।", "Nothing like hanging out in person."],
    ["অনলাইনে", "Online", "অনলাইনেও ভালো বন্ধু হয়। তবে অচেনা কাউরে ব্যক্তিগত কিছু দিও না, মামা।", "Good friends can be online too. Just never share personal things with strangers."],
  ]),
  Q("dr-future", "dreams", "দশ বছর পর নিজেরে কোথায় দেখতে চাও?", "Where do you see yourself in ten years?", [
    ["বড় চাকরিতে", "A good job", "পারবা। তখন আমার টং-এ আইসা পুরানা দিনের গল্প কইরো।", "You will. Then come back and tell me stories of the old days."],
    ["নিজের কিছু করতে", "Running my own thing", "সাহস রাখো। টং দিয়াও তো শুরু করছিলাম আমি।", "Be brave. I started with just this little stall."],
    ["জানি না এখনো", "Don't know yet", "দশ বছর অনেক সময়। আপাতত পরের দশ দিন ভালো কইরা কাটাও।", "Ten years is long. For now, make the next ten days good."],
  ]),
  Q("dr-help", "dreams", "সুযোগ পাইলে দেশের কোন একটা সমস্যা ঠিক করতা?", "If you could fix one problem in the country, which?", [
    ["যানজট", "Traffic", "তুমি পারলে আমি সারাজীবন ফ্রি চা খাওয়ামু!", "Fix that and you get free tea for life!"],
    ["পরিবেশ দূষণ", "Pollution", "একটা গাছ লাগায়া শুরু করা যায়, মামা।", "You can start by planting one tree."],
    ["শিক্ষা", "Education", "তুমিই হয়তো একদিন সেরা শিক্ষক হবা।", "Maybe you'll be the best teacher one day."],
    ["দারিদ্র্য", "Poverty", "বড় মন তোমার। ছোট ছোট সাহায্য দিয়াই শুরু।", "Big heart. Every bit of help starts small."],
  ]),
  Q("dr-letter", "dreams", "নিজের ছোটবেলার 'তুমি'রে একটা কথা বলতে পারলে কী বলতা?", "If you could tell your younger self one thing, what would it be?", [
    ["চিন্তা কইরো না", "Don't worry so much", "সত্যি কথা। এখনকার তুমিরেও এইটা বলো।", "So true. Tell your present self that too."],
    ["আরো পড়ো", "Study more", "হা হা, সবারই এক আফসোস!", "Ha, everyone's regret!"],
    ["বেশি খেলো", "Play more", "শৈশব একবারই আসে, ঠিক কথা।", "Childhood comes only once, true."],
  ]),
  Q("dr-book", "dreams", "এমন কোনো বই আছে যেটা সবাইরে পড়তে বলবা?", "Is there a book you'd tell everyone to read?", [
    ["হ্যাঁ, আছে", "Yes", "বন্ধুদের গ্রুপে নামটা দাও। একটা বই অনেক জীবন বদলায়।", "Share it with your friends. One book can change lives."],
    ["বই কম পড়ি", "I don't read much", "দিনে দশ পাতা, বছরে দশটা বই! শুরু করো ছোট গল্প দিয়া।", "Ten pages a day is ten books a year. Start with short stories."],
  ]),
  Q("mood-today", "mood", "আজকের দিনটারে এক শব্দে বলো তো?", "Describe your day in one word?", [
    ["দারুণ", "Great", "এইরকম দিনই চাই!", "More days like this!"],
    ["ক্লান্ত", "Tired", "আজ একটু আগে ঘুমাইও। কাল নতুন দিন।", "Sleep a little early tonight. Tomorrow's a new day."],
    ["বিরক্ত", "Annoyed", "এক কাপ চা আর দশ মিনিট চুপচাপ, অনেক কিছু ঠিক হয়ে যায়।", "A cup of tea and ten quiet minutes fix a lot."],
    ["মন খারাপ", "Sad", "মন খারাপ হইলে বলাটাই সাহসের কাজ, মামা। কাছের কারো সাথে কথা বলো।", "Saying you're sad takes courage. Talk to someone close.", { care: true }],
  ]),
  Q("mood-worry", "mood", "এখন কোন জিনিসটা নিয়া সবচেয়ে বেশি চিন্তা হয়?", "What's worrying you most these days?", [
    ["পরীক্ষা", "Exams", "পরীক্ষা আসবে, যাবে। ছোট ছোট প্ল্যান করো, চাপ কমবে।", "Exams come and go. Small plans make it lighter.", { to: PLAN }],
    ["ভবিষ্যৎ", "The future", "ভবিষ্যৎ আজকের ছোট ছোট দিন দিয়া বানানো। আজকেরটা ভালো করো।", "The future is built from small todays. Make today a good one."],
    ["বাসার ব্যাপার", "Things at home", "এইগুলা ভারী, মামা। বিশ্বাসী কারো সাথে ভাগ কইরো।", "That's heavy. Share it with someone you trust.", { care: true }],
    ["কিছু না", "Nothing really", "বাহ, মন হালকা! এমনই থাকুক।", "A light heart! Keep it that way."],
  ]),
  Q("mood-energy", "mood", "শরীরটা কেমন? জ্বর-সর্দি নাই তো?", "How are you feeling physically? No cold or fever?", [
    ["একদম ফিট", "Fit and fine", "শাবাশ!", "Great!"],
    ["একটু খারাপ", "A bit unwell", "আজ বেশি জোর দিও না। পানি খাও, বিশ্রাম নাও।", "Take it easy today. Drink water and rest.", { follow: { after: 3, id: "mood-energy-after" } }],
  ]),
  Q("mood-energy-after", "mood", "ঐদিন শরীর খারাপ বলছিলা। এখন ভালো?", "You weren't feeling well the other day. Better now?", [
    ["ভালো হয়ে গেছি", "All better", "যাক! এই খুশিতে আদা-চা।", "Good! Ginger tea to celebrate."],
    ["এখনো না", "Not yet", "ডাক্তার দেখাইও, মামা। বাসায় বইলো।", "See a doctor, and tell someone at home."],
  ], true),
  Q("mood-proud", "mood", "নিজের কোন জিনিসটা তোমার নিজের কাছেই ভালো লাগে?", "What do you like about yourself?", [
    ["আমি সাহায্য করি", "I help people", "এইটাই সবচেয়ে বড় গুণ।", "That's the best quality there is."],
    ["আমি পরিশ্রমী", "I work hard", "পরিশ্রম কখনো বৃথা যায় না।", "Hard work never goes to waste."],
    ["জানি না", "Not sure", "আমি বলি: তুমি প্রতিদিন আইসা আমার খবর নেও। তুমি ভালো মানুষ।", "I'll tell you: you come by every day. You're a good person."],
  ]),
  Q("st-why", "study", "কোন সাবজেক্টটা পড়তে আসলেই মজা লাগে?", "Which subject do you actually enjoy?", [
    ["বিজ্ঞান", "Science", "দুনিয়া কেমনে চলে, তা জানার মজা!", "Learning how the world works is fun!"],
    ["সাহিত্য", "Literature", "গল্প-কবিতার মধ্যে মানুষ চেনা যায়।", "Stories and poems teach you people."],
    ["গণিত", "Maths", "গণিতে মজা পাও? তুমি তো অসাধারণ!", "You enjoy maths? You're remarkable!"],
    ["ইতিহাস/সমাজ", "History, social studies", "পুরান দিনের গল্প, আমারও ভালো লাগে।", "Stories from the past, I love them too."],
  ]),
  Q("st-notes", "study", "নোট নিজে বানাও, নাকি অন্যেরটা দিয়া চলে?", "Do you make your own notes or use others'?", [
    ["নিজে বানাই", "My own", "নিজের হাতে লিখলে মাথায় বসে। শাবাশ।", "Writing it yourself makes it stick. Well done."],
    ["অন্যেরটা", "Others'", "চলে, তবে পড়ার পর নিজের ভাষায় ছোট কইরা লিখো।", "That's fine, but rewrite it short in your own words."],
    ["নোটই নাই", "No notes", "আজ একটা অধ্যায়ের পাঁচ লাইনের নোট বানাও, দেখো কত কাজে লাগে।", "Make a five-line note for one chapter today. You'll see."],
  ]),
  Q("st-morning", "study", "সকালে পড়া মাথায় ঢোকে নাকি রাতে?", "Do you study better in the morning or at night?", [
    ["সকালে", "Morning", "সকালের মাথা পরিষ্কার, ঠিক।", "A morning mind is clear, true."],
    ["রাতে", "Night", "রাতে পড়ো, কিন্তু ঘুম কম কইরো না।", "Night is fine, just don't cut sleep."],
    ["কোনোটাতেই না!", "Neither!", "হা হা! তাহলে বিকালে, চায়ের পরে চেষ্টা করো।", "Ha! Try the afternoon then, after tea."],
  ]),
  Q("st-goal", "study", "এই সপ্তাহের পড়ার একটা ছোট লক্ষ্য কী?", "What's one small study goal for this week?", [
    ["একটা অধ্যায় শেষ", "Finish a chapter", "এক অধ্যায়, এক সপ্তাহ। পারবা।", "One chapter, one week. You can do it.", { to: PLAN }],
    ["প্রতিদিন একটু", "A little every day", "এইটাই আসল জাদু, মামা।", "That's the real magic."],
    ["ঠিক করি নাই", "Haven't set one", "একটা ছোট লক্ষ্য লিখা ফালাও প্ল্যানারে।", "Write a small one in your planner.", { to: PLAN }],
  ]),
  Q("st-ask", "study", "ক্লাসে প্রশ্ন জিজ্ঞাসা করতে লজ্জা লাগে?", "Do you feel shy asking questions in class?", [
    ["হ্যাঁ, লাগে", "Yes", "প্রশ্ন করা বোকামি না, মামা। না বুঝে থাকাটাই ক্ষতি। আর AI টিউটর তো আছেই, লজ্জা ছাড়া।", "Asking isn't silly; not understanding is the loss. The AI tutor is there too, no shyness needed.", { to: AI }],
    ["না, জিজ্ঞাসা করি", "No, I ask", "শাবাশ! তোমার প্রশ্নে আরো দশজন শিখে।", "Well done! Your questions help ten others learn."],
  ]),
  Q("st-break", "study", "পড়ার মাঝে বিরতি নাও?", "Do you take breaks while studying?", [
    ["হ্যাঁ", "Yes", "২৫ মিনিট পড়া, ৫ মিনিট বিরতি, এইটাই সেরা নিয়ম।", "25 minutes on, 5 off, the best rule."],
    ["একটানা পড়ি", "Straight through", "মাথারও চা-বিরতি লাগে, মামা!", "Your brain needs a tea break too!", { to: FOCUS }],
  ]),
  Q("life-help-home", "life", "পাড়ার কোনো বয়স্ক মানুষের সাথে শেষ কবে কথা বলছো?", "When did you last chat with an elderly neighbour?", [
    ["সম্প্রতি", "Recently", "তারা অনেক কিছু জানে, অনেক গল্প।", "They know so much, so many stories."],
    ["মনে নাই", "Can't remember", "পরের বার দেখা হইলে একটা সালাম দিও, খুশি হবে।", "Greet them next time; it'll make their day."],
  ]),
  Q("life-tree", "life", "কোনোদিন নিজের হাতে গাছ লাগাইছো?", "Ever planted a tree yourself?", [
    ["হ্যাঁ", "Yes", "তোমার গাছ কত বড় হইছে? দেখতে যাইও।", "How big is it now? Go and see."],
    ["না", "No", "বর্ষায় একটা লাগাও। দশ বছর পর ছায়া দিবে।", "Plant one in the rains. It'll give shade in ten years."],
  ]),
  Q("life-money", "life", "পকেট খরচ জমাইতে পারো?", "Can you save some pocket money?", [
    ["হ্যাঁ, জমাই", "Yes", "বুদ্ধিমান! ছোট সঞ্চয়, বড় কাজে লাগে।", "Smart! Small savings help big plans."],
    ["সব খরচ হয়ে যায়", "It all goes", "হা হা, ফুচকাতেই যায় নিশ্চয়! সপ্তাহে দশ টাকা দিয়া শুরু করো।", "Ha, on fuchka, I bet! Start with ten taka a week."],
  ]),
  Q("life-screen", "life", "আজকে ফোনে কতক্ষণ কাটাইছো, আন্দাজে?", "Roughly how long on your phone today?", [
    ["অল্প", "Not much", "বাহ, নিয়ন্ত্রণ আছে তোমার।", "You've got it under control."],
    ["অনেকক্ষণ", "Ages", "চোখটারে একটু বিশ্রাম দাও। জানালা দিয়া দূরে তাকাও কিছুক্ষণ।", "Rest your eyes. Look out of a window for a bit."],
    ["বলব না", "Not telling", "হা হা, বুঝছি!", "Ha, I get it!"],
  ]),
  Q("life-sky", "life", "আজ আকাশের দিকে তাকাইছো?", "Did you look up at the sky today?", [
    ["হ্যাঁ, সুন্দর ছিল", "Yes, it was lovely", "আকাশ দেখলে ছোট চিন্তাগুলা ছোটই লাগে।", "Looking at the sky makes small worries feel small."],
    ["না তো", "No", "এখনই একবার তাকাও। আমি অপেক্ষা করতেছি, হা হা।", "Look now. I'll wait, ha!"],
  ]),
  Q("life-sport", "life", "নিজে কোনো খেলা খেলো?", "Do you play any sport yourself?", [
    ["ক্রিকেট", "Cricket", "গলির ক্রিকেট না মাঠের? দুইটাই সেরা।", "Street cricket or the field? Both are the best."],
    ["ফুটবল", "Football", "দৌড়াদৌড়ি, ঘাম, তারপর ঠান্ডা পানি, আহা।", "Running, sweat, then cold water, lovely."],
    ["ব্যাডমিন্টন", "Badminton", "শীতের রাতে ব্যাডমিন্টন, বাংলাদেশের সেরা জিনিস।", "Winter-night badminton, a Bangladeshi classic."],
    ["খেলি না", "I don't", "অন্তত হাঁটো, মামা। শরীরটারে নাড়াইও।", "At least walk. Keep your body moving."],
  ]),
  Q("fun-joke", "fun", "আমি একটা কৌতুক বলি? ক্লাসে শিক্ষক: 'তোমার হোমওয়ার্ক কই?' ছাত্র: 'স্যার, ওয়াইফাই ছিল না, ক্লাউডে আটকে গেছে।' হা হা! কেমন?", "Can I tell a joke? Teacher: 'Where's your homework?' Student: 'No Wi-Fi, sir, it's stuck in the cloud.' Ha! Any good?", [
    ["হা হা হা!", "Ha ha!", "জানতাম তুমি হাসবা!", "Knew you'd laugh!"],
    ["আরো ভালো চাই", "I want a better one", "কাল আরেকটা নিয়া আসমু, প্রমিস।", "I'll bring a better one, promise."],
    ["পুরানা কৌতুক", "Heard it", "হা হা, মামার কৌতুক পুরানাই হয়!", "Ha, Mama's jokes are always old ones!"],
  ]),
  Q("fun-color", "fun", "তোমার প্রিয় রং কোনটা?", "What's your favourite colour?", [
    ["লাল", "Red", "আমার গামছার রং! ভালো রুচি।", "The colour of my gamcha! Good taste."],
    ["নীল", "Blue", "আকাশের রং, শান্তির রং।", "Sky colour, calm colour."],
    ["সবুজ", "Green", "দেশের রং, ধানক্ষেতের রং।", "The country's colour, the paddy fields' colour."],
    ["কালো", "Black", "কড়া লিকারের রং, হা হা।", "The colour of strong tea, ha!"],
  ]),
  Q("fun-game", "fun", "ছোটবেলায় কোন খেলাটা সবচেয়ে বেশি খেলছো?", "What game did you play most as a kid?", [
    ["কানামাছি/লুকোচুরি", "Blind man's buff, hide and seek", "আহা, সন্ধ্যা পর্যন্ত লুকোচুরি!", "Hide and seek till sunset!"],
    ["মোবাইল গেম", "Phone games", "তোমাদের যুগের খেলা, ঠিক আছে।", "The games of your generation, fair enough."],
    ["লুডু/ক্যারম", "Ludo, carrom", "ক্যারমের আড্ডা, আমার টং-এর পিছনেও হয়!", "Carrom sessions happen behind my stall too!"],
  ]),
  Q("fun-talent", "fun", "তোমার একটা লুকানো প্রতিভা বলো তো?", "Tell me a hidden talent of yours?", [
    ["গান গাই", "I sing", "একদিন টং-এ গাইও, আমি চা ফ্রি দিমু।", "Sing at the stall one day; tea's on me."],
    ["আঁকি", "I draw", "আমার টং-এর একটা ছবি আঁইকা দিও তো!", "Draw my stall for me!"],
    ["রান্না", "Cooking", "তাহলে তো তুমিই আমার পার্টনার!", "Then you're my business partner!"],
    ["নাই মনে হয়", "None, I think", "সবারই আছে, মামা। খুঁজতে থাকো।", "Everyone has one. Keep looking."],
  ]),
  Q("fun-dream", "fun", "গতকাল রাতে কোনো স্বপ্ন দেখছো?", "Did you dream last night?", [
    ["অদ্ভুত স্বপ্ন!", "A weird one!", "হা হা, স্বপ্নের কোনো মাথামুণ্ডু থাকে না।", "Ha, dreams never make sense."],
    ["মনে নাই", "Can't remember", "ভালো ঘুম হইলে এমনই হয়।", "That's what a deep sleep does."],
    ["পরীক্ষার স্বপ্ন", "An exam dream", "সবচেয়ে ভয়ের স্বপ্ন! হলে গিয়া দেখো প্রশ্ন সব অচেনা, তাই না?", "The scariest dream! Every question unfamiliar, right?"],
  ]),
  Q("home-sound", "home", "তোমার এলাকার কোন শব্দটা সবচেয়ে চেনা?", "Which sound is most 'home' where you live?", [
    ["রিকশার বেল", "Rickshaw bells", "টুংটাং! এই শব্দেই শহর জাগে।", "Ring ring! The city wakes to that."],
    ["আজান/মন্দিরের ঘণ্টা", "Prayer calls, temple bells", "এই শব্দগুলা দিনের ঘড়ি।", "Those sounds are the day's clock."],
    ["হর্ন!", "Horns!", "হা হা, ঢাকার জাতীয় সংগীত!", "Ha, Dhaka's national anthem!"],
    ["পাখির ডাক", "Birds", "ভাগ্যবান তুমি, মামা।", "You're lucky."],
  ]),
  Q("home-roof", "home", "ছাদে শেষ কবে উঠছো?", "When were you last up on the roof?", [
    ["আজ-কালের মধ্যে", "Recently", "ছাদের বিকাল, শহরের সবচেয়ে সুন্দর জিনিস।", "Rooftop afternoons are the city's best."],
    ["অনেকদিন", "Ages", "আজ সন্ধ্যায় একবার যাও, ঘুড়ি থাকলে আরো ভালো।", "Go up this evening; even better with a kite."],
  ]),
  Q("home-neighbour", "home", "পাশের বাসার মানুষদের চেনো?", "Do you know your neighbours?", [
    ["খুব ভালো কইরা", "Very well", "আগের দিনের মতো! এইটা এখন খুব কম দেখা যায়।", "Like the old days! That's rare now."],
    ["অল্প", "A little", "একদিন হাসি দিয়া সালাম দিও, সম্পর্ক শুরু হয়।", "Start with a smile and a greeting."],
    ["চিনি না", "Not at all", "শহরের এই এক কষ্ট। কাছের মানুষ চিনা রাখা ভালো, বিপদে কাজে লাগে।", "That's city life. It's good to know them; they help in hard times."],
  ]),
];

export const questionById = (id: string) => MAMA_QUESTIONS.find((q) => q.id === id);

/** A caring line added after a low answer. */
export const CARE: { bn: string; en: string } = {
  bn: "মন বেশি খারাপ থাকলে কান পেতে রই-তে ফোন দিতে পারো: 09612 119911। তুমি একা না।",
  en: "If it's weighing on you a lot, you can call Kaan Pete Roi: 09612 119911. You're not alone.",
};
