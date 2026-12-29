// ধার-বাকি খাতা: playful IOUs between friends. Fun things only, never money (owner's choice).
// "They owe me" waits for their yes; only the person who is owed marks it paid back or lets it go.
// Live: table `khata` + its functions (update 16). Demo: kept in the store.
import type { Bi } from "./types";

export type KhataItem = "cha" | "singara" | "fuchka" | "jhalmuri" | "biryani" | "notes" | "treat" | "favour";
export interface KhataEntry {
  id: string; owedTo: string; owes: string; item: KhataItem; qty: number; madeBy: string;
  status: "asked" | "open" | "settled"; at: number; settledAt?: number;
}

export const ITEMS: { id: KhataItem; icon: string; label: Bi }[] = [
  { id: "cha", icon: "☕", label: { bn: "চা", en: "tea" } },
  { id: "singara", icon: "🥟", label: { bn: "সিঙ্গারা", en: "singara" } },
  { id: "fuchka", icon: "🫓", label: { bn: "ফুচকা", en: "fuchka" } },
  { id: "jhalmuri", icon: "🥜", label: { bn: "ঝালমুড়ি", en: "jhalmuri" } },
  { id: "biryani", icon: "🍛", label: { bn: "বিরিয়ানি", en: "biryani" } },
  { id: "notes", icon: "📒", label: { bn: "নোট", en: "notes" } },
  { id: "treat", icon: "🎁", label: { bn: "ট্রিট", en: "a treat" } },
  { id: "favour", icon: "🤝", label: { bn: "উপকার", en: "a favour" } },
];
export const itemOf = (id: KhataItem) => ITEMS.find((x) => x.id === id) ?? ITEMS[0];
const BN = "০১২৩৪৫৬৭৮৯";
/** "২টা সিঙ্গারা 🥟" / "2 singara 🥟" */
export function thing(e: Pick<KhataEntry, "item" | "qty">, lang: "bn" | "en") {
  const it = itemOf(e.item);
  return lang === "bn" ? `${String(e.qty).replace(/\d/g, (d) => BN[Number(d)])}টা ${it.label.bn} ${it.icon}` : `${e.qty} ${it.label.en} ${it.icon}`;
}

/** Sample mode: a few entries with the demo friends. */
export const demoKhata = (): KhataEntry[] => {
  const d = 86_400_000, now = Date.now();
  return [
    { id: "k-1", owedTo: "me", owes: "rafi", item: "singara", qty: 2, madeBy: "me", status: "open", at: now - 9 * d },
    { id: "k-2", owedTo: "nadia", owes: "me", item: "notes", qty: 1, madeBy: "nadia", status: "asked", at: now - 3_600_000 },
    { id: "k-3", owedTo: "tanvir", owes: "me", item: "cha", qty: 3, madeBy: "me", status: "open", at: now - 2 * d },
    { id: "k-4", owedTo: "me", owes: "nadia", item: "fuchka", qty: 1, madeBy: "me", status: "settled", at: now - 20 * d, settledAt: now - 15 * d },
  ];
};
