// Cha points (☕): earned by taking part and helping, counted by the database (update 11).
// Levels and unlocks here must match private.level_of / private.on_profile_karma in SQL.
import type { Bi, User } from "./types";

export interface Level { n: number; min: number; icon: string; name: Bi }
export const LEVELS: Level[] = [
  { n: 1, min: 0, icon: "☕", name: { bn: "নতুন খদ্দের", en: "New customer" } },
  { n: 2, min: 50, icon: "🫖", name: { bn: "নিয়মিত", en: "Regular" } },
  { n: 3, min: 200, icon: "🍪", name: { bn: "আড্ডাবাজ", en: "Adda lover" } },
  { n: 4, min: 500, icon: "🔥", name: { bn: "টং-এর তারকা", en: "Stall star" } },
  { n: 5, min: 1500, icon: "👑", name: { bn: "টং-মালিক", en: "Stall owner" } },
];
export const levelOf = (points = 0) => [...LEVELS].reverse().find((l) => points >= l.min)!;
export const nextLevel = (points = 0) => LEVELS.find((l) => l.min > points);

export type Frame = "none" | "paper" | "ink" | "gold";
export type NameColor = "auto" | "red" | "blue" | "green" | "gold";
export const FRAMES: { id: Frame; level: number; name: Bi }[] = [
  { id: "none", level: 1, name: { bn: "কিছু না", en: "None" } },
  { id: "paper", level: 2, name: { bn: "কাগজ", en: "Paper" } },
  { id: "ink", level: 3, name: { bn: "কালি", en: "Ink" } },
  { id: "gold", level: 5, name: { bn: "সোনালি", en: "Gold" } },
];
export const NAME_COLORS: { id: NameColor; level: number; name: Bi }[] = [
  { id: "auto", level: 1, name: { bn: "স্বাভাবিক", en: "Normal" } },
  { id: "red", level: 2, name: { bn: "লাল", en: "Red" } },
  { id: "blue", level: 2, name: { bn: "নীল", en: "Blue" } },
  { id: "green", level: 3, name: { bn: "সবুজ", en: "Green" } },
  { id: "gold", level: 4, name: { bn: "সোনালি", en: "Gold" } },
];

/** How points are earned. The same rules run in the database. */
export const EARN: { pts: string; what: Bi }[] = [
  { pts: "+1", what: { bn: "কেউ তোমার মেসেজে রিয়্যাক্ট করলে (দিনে সর্বোচ্চ ২০)", en: "Someone reacts to your message (up to 20 a day)" } },
  { pts: "+2", what: { bn: "দিনের প্রথম গ্রুপ মেসেজ", en: "Your first group message of the day" } },
  { pts: "+2", what: { bn: "গ্রুপে ফাইল বা ছবি শেয়ার (দিনে সর্বোচ্চ ৫টা)", en: "Sharing a file or photo in a group (up to 5 a day)" } },
  { pts: "+3", what: { bn: "পড়ার সেশন শেষ করলে (দিনে সর্বোচ্চ ৩টা)", en: "Finishing a study session (up to 3 a day)" } },
];

/** The badge to show next to someone's name, if they show it. */
export const badgeOf = (u?: User) => (u && u.role !== "teacher" && u.showLevel !== false && u.id !== "ai" ? levelOf(u.chaPoints) : null);
