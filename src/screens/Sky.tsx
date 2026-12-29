// আকাশ দেখো (/sky): one wall of skies from all over Bangladesh, morning and sunset. No names, only the division.
import { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { clockTime, useBi, useLang } from "../i18n";
import { IS_LIVE, useStore } from "../data/store";
import { CITIES } from "../data/profile";
import { loadWall, postSky, removeSky, reportSky, skyPostedNow, skySlot, type Sky as SkyT } from "../data/sky";

export default function Sky() {
  const { lang, num } = useLang();
  const tx = useBi();
  const bn = lang === "bn";
  const { me } = useStore();
  const [wall, setWall] = useState<SkyT[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [big, setBig] = useState<SkyT | null>(null);
  const [, tick] = useState(0);
  const pick = useRef<HTMLInputElement>(null);
  const slot = skySlot();
  const canPost = (slot || !IS_LIVE) && me && !skyPostedNow(me.id);

  const refresh = () => loadWall().then(setWall, () => setWall([]));
  useEffect(() => { void refresh(); const t = setInterval(() => { tick((n) => n + 1); void refresh(); }, 60_000); return () => clearInterval(t); }, []);
  if (!me) return null;

  const place = (d?: string) => { const c = CITIES.find((x) => x.id === d); return c ? tx(c.label) : bn ? "বাংলাদেশ" : "Bangladesh"; };
  const onFile = (f?: File) => {
    if (!f) return;
    setBusy(true); setNote("");
    postSky(f, me.id, me.city).then(
      () => { setBusy(false); setNote(bn ? "তোমার আকাশ দেয়ালে উঠছে! ☁️" : "Your sky is on the wall! ☁️"); void refresh(); },
      (e) => { setBusy(false); setNote(e === "closed" ? (bn ? "এখন আকাশ দেখার সময় না। সকাল ৬টা-৯টা বা সন্ধ্যা ৫টা-৭টায় আসো।" : "It's not sky time. Come back 6–9 am or 5–7 pm.") : e === "already" ? (bn ? "এই বেলার আকাশ আগেই দিছো। পরের বেলায় আবার!" : "You've already shared this one. See you next time!") : bn ? "ছবি পাঠানো গেল না। ইন্টারনেট দেখো।" : "Couldn't send the photo. Check your internet."); },
    );
  };
  // group the wall by day and window: "আজ সন্ধ্যা", "আজ সকাল", "গতকাল সন্ধ্যা"
  const groups: { key: string; label: string; skies: SkyT[] }[] = [];
  for (const s of wall ?? []) {
    const d = new Date(s.at), today = new Date();
    const yest = new Date(Date.now() - 86_400_000);
    const day = d.toDateString() === today.toDateString() ? (bn ? "আজ" : "Today") : d.toDateString() === yest.toDateString() ? (bn ? "গতকাল" : "Yesterday") : d.toLocaleDateString(bn ? "bn-BD" : "en-GB", { day: "numeric", month: "short" });
    const key = d.toDateString() + s.slot;
    const label = `${day} · ${s.slot === "sunset" ? (bn ? "সন্ধ্যার আকাশ" : "sunset") : bn ? "সকালের আকাশ" : "morning"}`;
    const g = groups.find((x) => x.key === key);
    if (g) g.skies.push(s); else groups.push({ key, label, skies: [s] });
  }

  return (
    <main className="sky">
      <header className="chat-bar">
        <Link to="/" className="back" aria-label={bn ? "ফিরে যাও" : "Back"}>‹</Link>
        <span className="chat-who"><span className="khata-ico" aria-hidden="true">🌅</span>
          <span><h1>{bn ? "আকাশ দেখো" : "Same Sky"}</h1><small>{bn ? "সারা দেশের আকাশ, একসাথে · কারো নাম দেখায় না" : "The whole country's sky, together · no names shown"}</small></span>
        </span>
      </header>

      <section className={`sky-call${canPost ? " open" : ""}`}>
        {canPost ? (
          <>
            <p><b>{slot === "morning" ? (bn ? "সকালের আকাশ দেখো!" : "Look at the morning sky!") : bn ? "সন্ধ্যার আকাশ দেখো!" : "Look at the sunset!"}</b> {bn ? "জানালা দিয়া বা ছাদে গিয়া একটা ছবি তোলো। মানুষের মুখ না, শুধু আকাশ।" : "Take one photo from a window or the roof. Just the sky, no faces."}</p>
            <button className="btn" disabled={busy} onClick={() => pick.current?.click()}>{busy ? (bn ? "পাঠাইতেছি…" : "Sending…") : bn ? "📷 এখনকার আকাশ" : "📷 My sky now"}</button>
            <input ref={pick} type="file" accept="image/*" capture="environment" hidden onChange={(e) => onFile(e.target.files?.[0])} />
          </>
        ) : (
          <p>{slot ? (bn ? "এই বেলার আকাশ দিছো, শাবাশ! ☁️" : "You've shared this one, lovely! ☁️") : bn ? "আকাশ দেখার সময়: রোজ সকাল ৬টা-৯টা আর সন্ধ্যা ৫টা-৭টা। তখন সবাই একসাথে আকাশের ছবি দেয়।" : "Sky time: every day 6–9 am and 5–7 pm. Everyone shares the sky together then."}</p>
        )}
        {!IS_LIVE && <small className="hint">{bn ? "(ডেমোতে যেকোনো সময় দেওয়া যায়)" : "(In the demo you can post any time)"}</small>}
        {note && <p className="note" role="status">{note}</p>}
        <small className="hint">{bn ? "ছবির সাথে শুধু তোমার বিভাগ (প্রোফাইলে দিলে) আর সময় যায়। ছবির ভিতরের লোকেশনের তথ্য মুছে দেওয়া হয়। দুই দিন পর দেয়াল থেকে চলে যায়।" : "Only your division (if it's on your profile) and the time go with the photo. Hidden location data is removed. Photos leave the wall after 2 days."}</small>
      </section>

      {wall === null && <p className="hint" style={{ textAlign: "center" }}>{bn ? "আকাশ আনতেছি…" : "Fetching the skies…"}</p>}
      {wall?.length === 0 && <p className="hint" style={{ textAlign: "center" }}>{bn ? "এখনো কেউ আকাশ দেয় নাই। তুমিই প্রথম হও!" : "No skies yet. Be the first!"}</p>}
      {groups.map((g) => (
        <section key={g.key} className="sky-day">
          <h2 className="section-title">{g.label} <small>{bn ? `${num(g.skies.length)}টা আকাশ` : `${g.skies.length} skies`}</small></h2>
          <ul className="sky-grid">
            {g.skies.map((s) => (
              <li key={s.id}>
                <button className="sky-pic" onClick={() => setBig(s)} aria-label={`${place(s.division)}, ${clockTime(s.at, lang)}`}><img src={s.url} alt="" loading="lazy" /></button>
                <span className="sky-meta">{s.mine && <b>{bn ? "আমার · " : "Mine · "}</b>}{place(s.division)} · {clockTime(s.at, lang)}</span>
              </li>
            ))}
          </ul>
        </section>
      ))}

      {big && (
        <div className="sky-big" role="dialog" aria-modal="true" onClick={() => setBig(null)}>
          <img src={big.url} alt="" />
          <p>{place(big.division)} · {clockTime(big.at, lang)}</p>
          <div className="mama-acts" onClick={(e) => e.stopPropagation()}>
            {big.mine
              ? <button className="linkish" onClick={() => { void removeSky(big.id).then(refresh); setBig(null); }}>{bn ? "আমারটা মুছে দাও" : "Remove mine"}</button>
              : <button className="linkish" onClick={() => { void reportSky(big.id); setNote(bn ? "রিপোর্ট পাঠানো হইছে, ধন্যবাদ।" : "Reported, thank you."); setBig(null); }}>{bn ? "⚑ এইটা আকাশ না / খারাপ ছবি" : "⚑ Not a sky / bad photo"}</button>}
            <button className="btn mama-go" onClick={() => setBig(null)}>{bn ? "বন্ধ করো" : "Close"}</button>
          </div>
        </div>
      )}
    </main>
  );
}
