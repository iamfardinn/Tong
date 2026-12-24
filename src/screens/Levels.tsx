import { Link } from "react-router-dom";
import { useBi, useLang } from "../i18n";
import { useStore } from "../data/store";
import { EARN, FRAMES, LEVELS, NAME_COLORS, levelOf, nextLevel } from "../data/karma";
import { TopBar } from "../components/TopBar";
import { PageHead } from "../components/PageHead";

/** Cha points: my level, how to earn, every level's requirement, and what I've unlocked. */
export default function Levels() {
  const { lang, num } = useLang();
  const tx = useBi();
  const { me, updateProfile } = useStore();
  const bn = lang === "bn";
  if (!me) return null;
  const teacher = me.role === "teacher";
  const pts = me.chaPoints ?? 0;
  const lvl = levelOf(pts);
  const next = nextLevel(pts);
  const pct = next ? Math.round(((pts - lvl.min) / (next.min - lvl.min)) * 100) : 100;
  const unlocks = (n: number) => [
    ...FRAMES.filter((f) => f.level === n && f.id !== "none").map((f) => bn ? `${tx(f.name)} ফ্রেম` : `${tx(f.name)} frame`),
    ...NAME_COLORS.filter((c) => c.level === n && c.id !== "auto").map((c) => bn ? `${tx(c.name)} নাম` : `${tx(c.name)} name`),
  ];
  const lock = (need: number) => (lvl.n < need ? (bn ? ` · লেভেল ${num(need)}` : ` · level ${need}`) : "");
  return (
    <main className="page-pad levels-page">
      <TopBar />
      <PageHead kanji="帳面" title={bn ? "চা-পয়েন্ট ও লেভেল" : "Cha points & levels"}>
        <Link to="/" className="crumb">‹ {bn ? "চ্যাট" : "Chats"}</Link>
        <p>{bn ? "আড্ডা দাও, সাহায্য করো, পড়ো, চা-পয়েন্ট জমাও। লেভেল বাড়লে নতুন ফ্রেম আর নামের রং খুলবে।" : "Chat, help and study to collect cha points. New levels unlock frames and name colours."}</p>
      </PageHead>
      <div className="personal cha">
        <div className="form">
          {!teacher && (
            <>
              <div className="cha-head">
                <span className="cha-icon" aria-hidden="true">{lvl.icon}</span>
                <span>
                  <b>{tx(lvl.name)}</b>
                  <small>{bn ? `লেভেল ${num(lvl.n)} · ${num(pts)} পয়েন্ট` : `Level ${lvl.n} · ${pts} points`}</small>
                </span>
              </div>
              <div className="cha-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} aria-label={bn ? "পরের লেভেল পর্যন্ত" : "Progress to the next level"}><i style={{ width: `${pct}%` }} /></div>
              <p className="hint" style={{ margin: 0 }}>{next ? (bn ? `${tx(next.name)} ${next.icon} হতে আর ${num(next.min - pts)} পয়েন্ট` : `${next.min - pts} more points to ${tx(next.name)} ${next.icon}`) : bn ? "সর্বোচ্চ লেভেল! 👑" : "Top level! 👑"}</p>
            </>
          )}

          <h2 className="tk-h2">{bn ? "লেভেল ও যা লাগবে" : "Levels and what they need"}</h2>
          <ol className="lv-list">
            {LEVELS.map((l) => (
              <li key={l.n} className={!teacher && l.n === lvl.n ? "now" : !teacher && l.n < lvl.n ? "done" : undefined}>
                <span className="lv-icon" aria-hidden="true">{l.icon}</span>
                <span>
                  <b>{bn ? `লেভেল ${num(l.n)}: ${tx(l.name)}` : `Level ${l.n}: ${tx(l.name)}`}</b>
                  <small>{l.min === 0 ? (bn ? "শুরু থেকেই" : "Where everyone starts") : bn ? `${num(l.min)} পয়েন্ট লাগবে` : `Needs ${l.min} points`}{unlocks(l.n).length ? ` · ${bn ? "খোলে" : "unlocks"}: ${unlocks(l.n).join(", ")}` : ""}</small>
                </span>
                {!teacher && l.n === lvl.n && <span className="tk-pill done">{bn ? "তুমি এখানে" : "You're here"}</span>}
              </li>
            ))}
          </ol>

          <h2 className="tk-h2">{bn ? "কীভাবে পয়েন্ট পাবে" : "How to earn points"}</h2>
          <ul className="cha-earn">{EARN.map((e) => <li key={e.what.en}><b>{num(e.pts)}</b> {tx(e.what)}</li>)}</ul>
          <p className="hint" style={{ margin: 0 }}>{bn ? "বেনামে পাঠানো মেসেজে পয়েন্ট নেই, যাতে পয়েন্ট দেখে কেউ বুঝতে না পারে কে লিখেছে। শিক্ষকদের লেভেল নেই।" : "Anonymous messages earn nothing, so nobody can work out who wrote them from your points. Teachers have no level."}</p>

          {!teacher && (
            <>
              <h2 className="tk-h2">{bn ? "তোমার সাজ" : "Your look"}</h2>
              <span className="pi-label">{bn ? "ছবির ফ্রেম" : "Picture frame"}</span>
              <div className="chips-row cha-pick" role="group" aria-label={bn ? "ছবির ফ্রেম" : "Picture frame"}>
                {FRAMES.map((f) => <button key={f.id} aria-pressed={(me.frame ?? "none") === f.id} disabled={lvl.n < f.level} onClick={() => updateProfile({ frame: f.id })}>{lvl.n < f.level ? "🔒 " : ""}{tx(f.name)}{lock(f.level)}</button>)}
              </div>
              <span className="pi-label">{bn ? "গ্রুপে নামের রং" : "Name colour in groups"}</span>
              <div className="chips-row cha-pick" role="group" aria-label={bn ? "নামের রং" : "Name colour"}>
                {NAME_COLORS.map((c) => <button key={c.id} className={`nc-chip nc-${c.id}`} aria-pressed={(me.nameColor ?? "auto") === c.id} disabled={lvl.n < c.level} onClick={() => updateProfile({ nameColor: c.id })}>{lvl.n < c.level ? "🔒 " : ""}{tx(c.name)}{lock(c.level)}</button>)}
              </div>
              <label className="cha-toggle"><input type="checkbox" checked={me.showLevel !== false} onChange={(e) => updateProfile({ showLevel: e.target.checked })} /> {bn ? "নামের পাশে আমার লেভেল দেখাও" : "Show my level badge next to my name"}</label>
              <p className="hint" style={{ margin: 0 }}>{bn ? "অন্যরা শুধু তোমার লেভেল দেখে, পয়েন্টের সংখ্যা না।" : "Others see your level, not your points."}</p>
            </>
          )}
        </div>
      </div>
    </main>
  );
}

/** Shown once, the first time a student opens their chats. */
export function ChaIntro({ onClose }: { onClose: () => void }) {
  const { lang, num } = useLang();
  const tx = useBi();
  const { me } = useStore();
  const bn = lang === "bn";
  const lvl = levelOf(me?.chaPoints);
  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet cha-intro" role="dialog" aria-modal="true" aria-labelledby="cha-intro-t" onClick={(e) => e.stopPropagation()}>
        <span className="cha-intro-cup" aria-hidden="true">☕</span>
        <h2 id="cha-intro-t">{bn ? "চা-পয়েন্ট জমাও!" : "Collect cha points!"}</h2>
        <p>{bn ? "আড্ডা দাও, ফাইল শেয়ার করো, পড়ো। পয়েন্ট জমলে লেভেল বাড়বে, নামের পাশে ব্যাজ বসবে, নতুন ফ্রেম আর নামের রং খুলবে।" : "Chat, share files and study. Points raise your level, put a badge next to your name and unlock new frames and name colours."}</p>
        <ul className="cha-intro-steps">{LEVELS.map((l) => <li key={l.n}><span aria-hidden="true">{l.icon}</span>{tx(l.name)}<small>{num(l.min)}+</small></li>)}</ul>
        <p className="hint" style={{ margin: 0 }}>{bn ? `তুমি এখন ${lvl.icon} ${tx(lvl.name)}।` : `You're ${lvl.icon} ${tx(lvl.name)} now.`}</p>
        <Link to="/levels" className="btn btn-block" onClick={onClose}>{bn ? "লেভেলগুলো দেখো" : "See the levels"}</Link>
        <button className="btn btn-ghost btn-block" onClick={onClose}>{bn ? "পরে দেখব" : "Later"}</button>
      </div>
    </div>
  );
}
