// Profile themes. Each one re-skins the whole app for the person using it, and
// colours their profile card for everyone who opens it. A theme's stylesheet
// (fonts and artwork included) only downloads when someone uses or views it.
import type { Bi } from "./data/types";
import pitwall from "./assets/themes/pitwall-thumb.webp";
import redsky from "./assets/themes/redsky-thumb.webp";
import powerup from "./assets/themes/powerup-thumb.webp";
import comic from "./assets/themes/comic-thumb.webp";
import ember from "./assets/themes/ember-thumb.webp";
import zine from "./assets/themes/zine-thumb.webp";
import street from "./assets/themes/street-thumb.webp";
import scrapbook from "./assets/themes/scrapbook-thumb.webp";

export type ThemeId = "ink" | "pitwall" | "redsky" | "powerup" | "comic" | "ember" | "zine" | "street" | "scrapbook";

export interface Theme { id: ThemeId; name: Bi; vibe: Bi; thumb?: string; load?: () => Promise<unknown> }

export const THEMES: Theme[] = [
  { id: "scrapbook", name: { en: "Scrapbook", bn: "স্ক্র্যাপবুক" }, vibe: { en: "Newspaper collage, tape, a name tag", bn: "খবরের কাগজের কোলাজ, টেপ, নামের ট্যাগ" }, thumb: scrapbook, load: () => import("./themes/scrapbook.css") },
  { id: "ink", name: { en: "Ink Ronin", bn: "কালি রোনিন" }, vibe: { en: "Brush ink, crumpled paper, one red sun", bn: "তুলির কালি, কোঁচকানো কাগজ, লাল সূর্য" } },
  { id: "pitwall", name: { en: "Pit Wall", bn: "পিট ওয়াল" }, vibe: { en: "Race-car blueprint, navy, red and yellow", bn: "রেস কারের নকশা, নেভি, লাল আর হলুদ" }, thumb: pitwall, load: () => import("./themes/pitwall.css") },
  { id: "redsky", name: { en: "Red Sky '85", bn: "লাল আকাশ '৮৫" }, vibe: { en: "Burning sky, storm clouds, retro titles", bn: "জ্বলন্ত আকাশ, ঝড়ের মেঘ, রেট্রো লেখা" }, thumb: redsky, load: () => import("./themes/redsky.css") },
  { id: "powerup", name: { en: "Power Up", bn: "পাওয়ার আপ" }, vibe: { en: "Orange aura, ink spikes, sparks", bn: "কমলা আভা, কালির কাঁটা, স্ফুলিঙ্গ" }, thumb: powerup, load: () => import("./themes/powerup.css") },
  { id: "comic", name: { en: "Comic Chaos", bn: "কমিক কেওস" }, vibe: { en: "Graffiti collage, halftone, POW!", bn: "গ্রাফিতি কোলাজ, হাফটোন, পাও!" }, thumb: comic, load: () => import("./themes/comic.css") },
  { id: "ember", name: { en: "Ember Riso", bn: "এম্বার রিসো" }, vibe: { en: "Maroon riso print, peach ink, blade cuts", bn: "মেরুন রিসো প্রিন্ট, পীচ কালি, তলোয়ারের দাগ" }, thumb: ember, load: () => import("./themes/ember.css") },
  { id: "zine", name: { en: "Punk Zine", bn: "পাঙ্ক জিন" }, vibe: { en: "Photocopy grain, red blocks, cyan scribbles", bn: "ফটোকপির দানা, লাল ব্লক, নীল আঁকিবুঁকি" }, thumb: zine, load: () => import("./themes/zine.css") },
  { id: "street", name: { en: "Street Manga", bn: "স্ট্রিট মাঙ্গা" }, vibe: { en: "Colour manga, rooftop rails, ゴゴゴ", bn: "রঙিন মাঙ্গা, ছাদের রেলিং, ゴゴゴ" }, thumb: street, load: () => import("./themes/street.css") },
];

/** What everyone gets until they pick something else. */
export const DEFAULT_THEME: ThemeId = "scrapbook";

export const themeOf = (id?: string): Theme => THEMES.find((t) => t.id === id) ?? THEMES.find((t) => t.id === DEFAULT_THEME)!;

/** Downloads a theme's look once; safe to call again. */
export const loadTheme = (id?: string) => void themeOf(id).load?.();
