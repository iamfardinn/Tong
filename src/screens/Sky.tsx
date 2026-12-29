// আকাশ দেখো (/sky): a scrolling feed of skies from all over Bangladesh, any time of day.
// No names: only the division and the time. The phone checks the photo looks like the sky before it goes up.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { clockTime, useBi, useLang } from "../i18n";
import { useStore } from "../data/store";
import { CITIES } from "../data/profile";
import { PER_DAY, markSkiesSeen, likeSky, loadWall, postSky, postedToday, removeSky, reportSky, type Sky as SkyT, type SkySlot } from "../data/sky";
import { checkSky } from "../data/skyCheck";
import { MamaFace } from "../components/Mama";
import { SkyWindow } from "../components/SkyWindow";

const SLOT: Record<SkySlot, { bn: string; en: string; icon: string }> = {
  morning: { bn: "সকালের আকাশ", en: "Morning sky", icon: "🌤️" },
  day: { bn: "দুপুরের আকাশ", en: "Daytime sky", icon: "☀️" },
  sunset: { bn: "সন্ধ্যার আকাশ", en: "Sunset", icon: "🌇" },
  night: { bn: "রাতের আকাশ", en: "Night sky", icon: "🌙" },
};

export default function Sky() {
  const { lang, num } = useLang();
  const tx = useBi();
  const bn = lang === "bn";
  const { me } = useStore();
  const [feed, setFeed] = useState<SkyT[] | null>(null);
  const [step, setStep] = useState<"" | "checking" | "sending">("");
  const [note, setNote] = useState<{ text: string; bad?: boolean } | null>(null);
  const [menu, setMenu] = useState<SkyT | null>(null);
  const [open, setOpen] = useState<number | null>(null); // the photo shown full screen (its place in the feed)
  const pick = useRef<HTMLInputElement>(null);

  const refresh = () => loadWall().then(setFeed, () => setFeed([]));
  useEffect(() => { markSkiesSeen(); void refresh(); const t = setInterval(() => void refresh(), 60_000); return () => clearInterval(t); }, []);
  if (!me) return null;
  const left = Math.max(0, PER_DAY - postedToday(me.id));

  const place = (d?: string) => { const c = CITIES.find((x) => x.id === d); return c ? tx(c.label) : bn ? "বাংলাদেশ" : "Bangladesh"; };
  const ago = (at: number) => {
    const m = Math.round((Date.now() - at) / 60_000);
    if (m < 1) return bn ? "এইমাত্র" : "just now";
    if (m < 60) return bn ? `${num(m)} মিনিট আগে` : `${m} min ago`;
    const h = Math.round(m / 60);
    if (h < 24) return bn ? `${num(h)} ঘণ্টা আগে` : `${h} h ago`;
    return new Date(at).toLocaleDateString(bn ? "bn-BD" : "en-GB", { day: "numeric", month: "short" }) + " · " + clockTime(at, lang);
  };

  async function onFile(f?: File) {
    if (!f || !me) return;
    setNote(null); setStep("checking");
    const v = await checkSky(f).catch(() => ({ ok: false as const, reason: "not-sky" as const, score: 0 }));
    if (!v.ok) {
      setStep("");
      setNote({ bad: true, text: v.reason === "face" ? (bn ? "এইখানে মানুষের মুখ দেখা যাইতেছে, মামা। আকাশ দেখো-তে শুধু আকাশ। মুখ ছাড়া আকাশের দিকে তাক কইরা তোলো।" : "That looks like a face. Same Sky is for the sky only: point the camera up, no faces.")
        : v.reason === "blank" ? (bn ? "ছবিটা একদম ফাঁকা লাগতেছে। আরেকবার তোলো।" : "That photo looks blank. Try again.")
        : bn ? "এইটা আকাশের ছবি মনে হইতেছে না, মামা। ছবির উপরের দিকটা বেশির ভাগ আকাশ রাইখা তোলো (ঘর, খাবার, স্ক্রিনশট বা লেখা না)।" : "That doesn't look like the sky. Keep most of the top of the photo sky (no rooms, food, screenshots or text)." });
      return;
    }
    setStep("sending");
    postSky(f, me.id, me.city).then(
      () => { setStep(""); setNote({ text: bn ? "তোমার আকাশ ফিডে উঠছে! ☁️" : "Your sky is in the feed! ☁️" }); void refresh(); },
      (e) => { setStep(""); setNote({ bad: true, text: e === "enough" ? (bn ? `আজ ${num(PER_DAY)}টা আকাশ দিছো, কাল আবার!` : `That's ${PER_DAY} skies today. More tomorrow!`)
        // the database still has the old morning/sunset times (update 18 not run yet)
        : e === "closed" ? (bn ? "এখন আকাশ দেওয়া যাইতেছে না: টং-এর সার্ভারে এখনো শুধু সকাল ৬টা-৯টা আর সন্ধ্যা ৫টা-৭টা খোলা। একটু পরে আবার চেষ্টা করো।" : "Sky posts aren't open right now: the server still only allows 6–9 am and 5–7 pm. Try again later.")
        : bn ? "ছবি পাঠানো গেল না। ইন্টারনেট দেখো।" : "Couldn't send the photo. Check your internet." }); },
    );
  }
  const like = (s: SkyT) => {
    setFeed((f) => f?.map((x) => (x.id === s.id ? { ...x, liked: !x.liked, likes: x.likes + (x.liked ? -1 : 1) } : x)) ?? f);
    void likeSky(s).then((n) => setFeed((f) => f?.map((x) => (x.id === s.id ? { ...x, likes: n } : x)) ?? f)).catch(() => {});
  };

  return (
    <main className="sky">
      <header className="chat-bar sky-bar">
        <Link to="/" className="back" aria-label={bn ? "ফিরে যাও" : "Back"}>‹</Link>
        <span className="chat-who"><SkyWindow size={44} />
          <span><h1>{bn ? "আকাশ দেখো" : "Same Sky"}</h1><small>{bn ? "সারা দেশের আকাশ · কারো নাম দেখায় না" : "Skies from all over · no names shown"}</small></span>
        </span>
        <button className="btn sky-post" disabled={!!step || left === 0} onClick={() => pick.current?.click()}>{step === "checking" ? (bn ? "দেখতেছি…" : "Checking…") : step === "sending" ? (bn ? "পাঠাইতেছি…" : "Sending…") : bn ? "📷 আকাশ দাও" : "📷 Post"}</button>
        <input ref={pick} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ""; }} />
      </header>

      {note && (
        <div className={`sky-note${note.bad ? " bad" : ""}`} role="status">
          <MamaFace size={36} /><p>{note.text}</p>
          <button className="linkish" onClick={() => setNote(null)} aria-label={bn ? "বন্ধ করো" : "Close"}>✕</button>
        </div>
      )}
      <p className="sky-rules">{bn ? `শুধু আকাশের ছবি · দিনে ${num(PER_DAY)}টা (আজ বাকি ${num(left)}টা) · ছবির সাথে শুধু বিভাগ আর সময় যায়, লোকেশন মুছে দেওয়া হয় · ৭ দিন থাকে` : `Sky photos only · ${PER_DAY} a day (${left} left today) · only your division and the time go with it; location data is removed · stays 7 days`}</p>

      {feed === null && <p className="hint" style={{ textAlign: "center" }}>{bn ? "আকাশ আনতেছি…" : "Fetching the skies…"}</p>}
      {feed?.length === 0 && <p className="hint" style={{ textAlign: "center" }}>{bn ? "এখনো কেউ আকাশ দেয় নাই। তুমিই প্রথম হও!" : "No skies yet. Be the first!"}</p>}
      <ul className="sky-feed">
        {feed?.map((s) => (
          <li key={s.id} className="sky-post-card">
            <div className="sky-head">
              <span className="sky-who"><SkyWindow size={28} slot={s.slot} /> <b>{place(s.division)}</b>{s.mine && <i className="sky-mine">{bn ? "আমার" : "Mine"}</i>}</span>
              <button className="linkish" onClick={() => setMenu(s)} aria-label={bn ? "আরো" : "More"}>⋯</button>
            </div>
            <button className="sky-open" onClick={() => setOpen(feed.indexOf(s))} aria-label={bn ? "পুরো আকাশ দেখো" : "See the whole sky"}>
              <img src={s.url} alt={`${tx(SLOT[s.slot] ?? SLOT.day)}, ${place(s.division)}`} loading="lazy" />
            </button>
            <div className="sky-foot">
              <button className={`sky-like${s.liked ? " on" : ""}`} aria-pressed={s.liked} onClick={() => like(s)} aria-label={bn ? "ভালো লাগছে" : "Like"}>{s.liked ? "❤️" : "🤍"} {num(s.likes)}</button>
              <small>{tx(SLOT[s.slot] ?? SLOT.day)} · {ago(s.at)}</small>
            </div>
          </li>
        ))}
      </ul>

      {open !== null && feed?.[open] && (
        <SkyViewer feed={feed} at={open} onMove={setOpen} onClose={() => setOpen(null)} onLike={like} place={place} ago={ago} />
      )}

      {menu && (
        <div className="sheet-backdrop" onClick={() => setMenu(null)}>
          <div className="sheet" role="dialog" aria-modal="true" onClick={(e) => e.stopPropagation()}>
            {menu.mine
              ? <button className="btn btn-ghost btn-block" onClick={() => { void removeSky(menu.id).then(refresh); setMenu(null); }}>{bn ? "আমারটা মুছে দাও" : "Remove mine"}</button>
              : <button className="btn btn-ghost btn-block" onClick={() => { void reportSky(menu.id); setNote({ text: bn ? "রিপোর্ট পাঠানো হইছে, ধন্যবাদ। ৩ জন রিপোর্ট করলে ছবিটা সরে যায়।" : "Reported, thank you. A photo is hidden after 3 reports." }); setMenu(null); }}>{bn ? "⚑ এইটা আকাশ না / খারাপ ছবি" : "⚑ Not a sky / bad photo"}</button>}
            <button className="btn btn-block" onClick={() => setMenu(null)}>{bn ? "বন্ধ করো" : "Close"}</button>
          </div>
        </div>
      )}
    </main>
  );
}

/** Tap a photo: it pops up full screen, whole. Swipe or ←/→ for the next one; swipe down, ✕ or Esc to close; double-tap to ❤️. */
function SkyViewer({ feed, at, onMove, onClose, onLike, place, ago }: {
  feed: SkyT[]; at: number; onMove: (i: number) => void; onClose: () => void; onLike: (s: SkyT) => void;
  place: (d?: string) => string; ago: (at: number) => string;
}) {
  const { lang, num } = useLang();
  const tx = useBi();
  const bn = lang === "bn";
  const s = feed[at];
  const touch = useRef<{ x: number; y: number } | null>(null);
  const lastTap = useRef(0);
  const go = (d: number) => { const i = at + d; if (i >= 0 && i < feed.length) onMove(i); };
  useEffect(() => {
    const key = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); else if (e.key === "ArrowRight") go(1); else if (e.key === "ArrowLeft") go(-1); };
    document.addEventListener("keydown", key);
    const old = document.body.style.overflow; document.body.style.overflow = "hidden"; // the feed behind doesn't scroll
    return () => { document.removeEventListener("keydown", key); document.body.style.overflow = old; };
  });
  return (
    <div className="sky-viewer" role="dialog" aria-modal="true" aria-label={`${place(s.division)}, ${ago(s.at)}`}
      onTouchStart={(e) => { touch.current = { x: e.touches[0].clientX, y: e.touches[0].clientY }; }}
      onTouchEnd={(e) => {
        const t = touch.current; touch.current = null; if (!t) return;
        const dx = e.changedTouches[0].clientX - t.x, dy = e.changedTouches[0].clientY - t.y;
        if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? 1 : -1);
        else if (dy > 80) onClose();
      }}>
      <div className="sv-top">
        <span className="sky-who"><SkyWindow size={30} slot={s.slot} /> <b>{place(s.division)}</b> · {ago(s.at)}</span>
        <button className="sv-close" onClick={onClose} aria-label={bn ? "বন্ধ করো" : "Close"}>✕</button>
      </div>
      <img key={s.id} className="sv-img" src={s.url} alt={`${tx(SLOT[s.slot] ?? SLOT.day)}, ${place(s.division)}`}
        onClick={() => { const n = Date.now(); if (n - lastTap.current < 300 && !s.liked) onLike(s); lastTap.current = n; }} />
      {at > 0 && <button className="sv-nav prev" onClick={() => go(-1)} aria-label={bn ? "আগেরটা" : "Previous"}>‹</button>}
      {at < feed.length - 1 && <button className="sv-nav next" onClick={() => go(1)} aria-label={bn ? "পরেরটা" : "Next"}>›</button>}
      <div className="sv-bottom">
        <button className={`sky-like${s.liked ? " on" : ""}`} aria-pressed={s.liked} onClick={() => onLike(s)}>{s.liked ? "❤️" : "🤍"} {num(s.likes)}</button>
        <small>{num(at + 1)} / {num(feed.length)} · {bn ? "পাশে সরাও: পরের আকাশ" : "swipe for the next sky"}</small>
      </div>
    </div>
  );
}
