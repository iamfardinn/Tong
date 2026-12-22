import ronin from "../assets/ronin.webp";
import sensei from "../assets/sensei.webp";

/** The wandering scholar: straw hat, red scarf, a giant writing brush for a sword. */
export const Ronin = ({ className }: { className?: string }) => <img className={`ronin ${className ?? ""}`} src={ronin} alt="" width="900" height="1240" />;

/** The tutor's portrait against the red sun. `mood` only changes how it arrives. */
export function Sensei({ size = 120, mood = "still", className }: { size?: number; mood?: "still" | "win" | "miss"; className?: string }) {
  return <span className={`sensei ${mood} ${className ?? ""}`} style={{ width: size, height: size }} aria-hidden="true"><img src={sensei} alt="" width="320" height="320" /></span>;
}

/** Ink stickers: a word slashed across a brush stroke. */
export const WORDS = ["পারবি!", "প্যারা নাই", "জোশ!", "পড়তে বস", "ঘুম পাচ্ছে", "কাল পরীক্ষা",
  "চা খাবি?", "লেজেন্ড", "হাহাহা", "চিল কর", "সত্যি?!", "থ্যাংকস ভাই", "সাজেশন দে", "ফাটায় দিছি!", "ভাই প্লিজ", "আসতেছি", "রেজাল্ট কবে?", "জিপিএ ৫ 🔥"];
export const WordSticker = ({ n }: { n: number }) => <span className={`word-sticker w-${n % 3}`} lang="bn">{WORDS[n] ?? "!"}</span>;
