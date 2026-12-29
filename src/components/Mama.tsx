// টং-এর মামা: the stall owner's face (original art, SVG) and his one-line card on the Chats screen.
import { useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useBi, useLang } from "../i18n";
import { useStore, type MamaMemory } from "../data/store";
import { levelOf } from "../data/karma";
import { mamaTips, type MamaTip } from "../data/mama";
import { answer as answerQ, dueReminders } from "../data/mamaTalk";
import { DEFAULT_SOUND, play } from "../sound";
import { thing } from "../data/khata";
import { postedToday, skySlot } from "../data/sky";
import { CARE, type MamaChoice } from "../data/mamaQuestions";

/** Mama: round face, big moustache, a checked gamcha on his shoulder. Blinks; steam rises from his kettle. */
export function MamaFace({ size = 56 }: { size?: number }) {
  return (
    <span className="mama-face" style={{ width: size, height: size }} aria-hidden="true">
      <svg viewBox="0 0 100 100" width={size} height={size}>
        <g className="mama-steam" fill="none" strokeLinecap="round" strokeWidth="2.4">
          <path d="M84 30 C80 24 88 20 84 13" />
          <path d="M91 32 C87 26 95 22 91 15" />
        </g>
        {/* shoulders, kurta and gamcha */}
        <path d="M14 100 Q16 78 50 76 Q84 78 86 100 Z" fill="#f3efe6" stroke="#2a2420" strokeWidth="2.5" />
        <path d="M22 100 Q24 80 44 77 L52 100 Z" className="mama-gamcha" stroke="#2a2420" strokeWidth="2.5" />
        <path d="M27 92 L46 86 M25 84 L42 80" stroke="#fff" strokeWidth="2" opacity=".7" />
        {/* head */}
        <path d="M44 72 h12 v6 h-12z" fill="#c98b5b" />
        <ellipse cx="50" cy="46" rx="25" ry="28" fill="#c98b5b" stroke="#2a2420" strokeWidth="2.5" />
        <ellipse cx="25" cy="48" rx="4" ry="6" fill="#c98b5b" stroke="#2a2420" strokeWidth="2.2" />
        <ellipse cx="75" cy="48" rx="4" ry="6" fill="#c98b5b" stroke="#2a2420" strokeWidth="2.2" />
        {/* grey hair at the sides, a little bald on top */}
        <path d="M27 38 Q28 22 42 19 M73 38 Q72 22 58 19" fill="none" stroke="#8d8a85" strokeWidth="5" strokeLinecap="round" />
        {/* eyes and brows */}
        <path d="M35 36 Q40 33 45 36 M55 36 Q60 33 65 36" fill="none" stroke="#2a2420" strokeWidth="2.4" strokeLinecap="round" />
        <g className="mama-eyes">
          <ellipse cx="40" cy="43" rx="2.8" ry="3.4" fill="#2a2420" />
          <ellipse cx="60" cy="43" rx="2.8" ry="3.4" fill="#2a2420" />
        </g>
        <ellipse cx="33" cy="54" rx="4" ry="2.4" fill="#e0675a" opacity=".45" />
        <ellipse cx="67" cy="54" rx="4" ry="2.4" fill="#e0675a" opacity=".45" />
        <path d="M47 46 Q50 53 53 46" fill="none" stroke="#2a2420" strokeWidth="2" strokeLinecap="round" />
        {/* the moustache and a smile under it */}
        <path d="M50 57 Q41 52 31 58 Q38 63 50 60 Q62 63 69 58 Q59 52 50 57 Z" fill="#3a3330" stroke="#2a2420" strokeWidth="1.5" />
        <path d="M43 65 Q50 70 57 65" fill="none" stroke="#2a2420" strokeWidth="2.2" strokeLinecap="round" />
        {/* his kettle */}
        <path d="M78 52 h14 l-2 14 h-10z" fill="#b9bcc0" stroke="#2a2420" strokeWidth="2" />
        <path d="M80 52 q5 -6 10 0" fill="none" stroke="#2a2420" strokeWidth="2" />
        <path d="M78 56 l-6 -5" stroke="#2a2420" strokeWidth="2.4" strokeLinecap="round" />
      </svg>
    </span>
  );
}

const todayKey = () => new Date().toDateString();
/** Mama says at most this many things a day. */
const PER_DAY = 3;
const EMPTY: MamaMemory = { seen: [], asked: [], follow: [] };

/** Is Mama switched on for me? (Profile → টং-এর মামা) */
export function useMamaOn(): [boolean, (on: boolean) => void] {
  const { mama, setMama } = useStore();
  return [!mama?.off, (on) => setMama((m) => ({ ...m, off: !on }))];
}

/** Mama's card at the top of the Chats list: one thing at a time, a few a day, easy to wave away. */
export function MamaCard() {
  const { lang } = useLang();
  const tx = useBi();
  const bn = lang === "bn";
  const nav = useNavigate();
  const { me, myChats, messages, exams, people, send, mama, setMama, khata, userById } = useStore();
  const mem = mama ?? EMPTY;
  const [answer, setAnswer] = useState<{ tip: MamaTip; choice: MamaChoice } | null>(null);
  // a new day: count from zero; first time: start counting levels from now, so he doesn't congratulate old news
  useEffect(() => {
    if (!me) return;
    if (mem.day !== todayKey() || mem.level === undefined)
      setMama((m) => ({ ...m, day: todayKey(), shown: m.day === todayKey() ? m.shown : 0, level: m.level ?? levelOf(me.chaPoints).n }));
  }, [me, mem.day, mem.level, setMama]);
  const next: MamaTip | undefined = useMemo(() => {
    if (!me || mem.off || mem.day !== todayKey() || (mem.shown ?? 0) >= PER_DAY) return undefined;
    return mamaTips({ meId: me.id, myChats, messages, exams, chaPoints: me.chaPoints, seenLevel: mem.level, people, myBirthday: me.birthday, ask: mem,
      khataAsks: khata.filter((k) => k.status === "asked" && k.owes === me.id && k.madeBy !== me.id).map((k) => ({ id: k.id, from: userById(k.owedTo)?.name ?? "?", what: { bn: thing(k, "bn"), en: thing(k, "en") } })),
      skyOpen: skySlot() === "sunset" && postedToday(me.id) === 0 })
      .find((t) => !mem.seen.includes(t.id));
  }, [me, myChats, messages, exams, people, mem, khata, userById]);
  // an answered question stays on screen with his reply until "Okay, Mama"
  const tip = answer?.tip ?? next;
  if (!me || me.role !== "student" || !tip) return null;

  const done = () => {
    setAnswer(null);
    setMama((m) => ({ ...m, seen: [...m.seen, tip.id].slice(-300), shown: (m.shown ?? 0) + 1, ...(tip.id.startsWith("level-") ? { level: levelOf(me.chaPoints).n } : {}) }));
  };
  const act = () => {
    const a = tip.action!;
    if (a.send) { send(a.send.chatId, tx(a.send.text)); nav(`/chats/${a.send.chatId}`); }
    else if (a.to) nav(a.to);
    done();
  };
  /** An answer button (or "later", null): remember it, and show his reply until "Okay, Mama". */
  const reply = (i: number | null) => {
    const q = tip.ask!;
    setMama((m) => answerQ(m, q, i)); // also kept in his private chat
    if (i === null) return done();
    setAnswer({ tip, choice: q.choices[i] });
  };
  const said = answer?.choice ?? null;

  return (
    <aside className="mama-card" aria-label={bn ? "টং-এর মামা" : "Mama at the stall"} aria-live="polite">
      <MamaFace />
      <div className="mama-talk">
        <b>{bn ? "মামা" : "Mama"}</b>
        {said ? (
          <>
            <p className="mama-you">“{tx(said.label)}”</p>
            <p>{tx(said.reply)}</p>
            {said.care && <p className="mama-care">{tx(CARE)}</p>}
            <div className="mama-acts">
              {said.to && <button className="btn mama-go" onClick={() => { nav(said.to!.path); done(); }}>{tx(said.to.label)}</button>}
              <button className="linkish" onClick={done}>{bn ? "ঠিক আছে মামা" : "Okay, Mama"}</button>
            </div>
          </>
        ) : (
          <>
            <p>{tx(tip.say)}</p>
            <div className="mama-acts">
              {tip.ask ? (
                <>
                  <div className="mama-choices" role="group" aria-label={bn ? "তোমার উত্তর" : "Your answer"}>
                    {tip.ask.choices.map((c, i) => <button key={i} onClick={() => reply(i)}>{tx(c.label)}</button>)}
                  </div>
                  <button className="linkish" onClick={() => reply(null)}>{bn ? "পরে বলব" : "Maybe later"}</button>
                </>
              ) : (
                <>
                  {tip.action && <button className="btn mama-go" onClick={act}>{tx(tip.action.label)}</button>}
                  <button className="linkish" onClick={done}>{bn ? "ঠিক আছে মামা" : "Okay, Mama"}</button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}

/** Pinned at the top of anonymous rooms. Mama never reads or answers anonymous messages: this is only a kind note. */
export function MamaAnonNote() {
  const { lang } = useLang();
  const bn = lang === "bn";
  const [open, setOpen] = useState(() => localStorage.getItem("tong-mama-anon-note") !== "small");
  const toggle = () => { localStorage.setItem("tong-mama-anon-note", open ? "small" : "open"); setOpen(!open); };
  return (
    <aside className={`mama-anon${open ? "" : " small"}`} aria-label={bn ? "মামার কথা" : "A note from Mama"}>
      <MamaFace size={open ? 40 : 26} />
      {open ? (
        <p>{bn ? "এখানে কেউ কারো নাম জানে না, তাই একটু বেশি দয়ালু হইও, মামা। কেউ খারাপ ব্যবহার করলে মেসেজের ⌄ চাপো: রিপোর্ট বা ব্লক। মন বেশি খারাপ থাকলে: কান পেতে রই 09612 119911, বিপদে 999।" : "Nobody knows anyone's name here, so be extra kind. If someone is unkind, tap ⌄ on their message to report or block. If you're struggling: Kaan Pete Roi 09612 119911, in danger 999."}</p>
      ) : <p>{bn ? "দয়ালু হইও। রিপোর্ট/ব্লক: মেসেজের ⌄" : "Be kind. Report/block: ⌄ on a message"}</p>}
      <button className="linkish" onClick={toggle} aria-expanded={open}>{open ? (bn ? "ছোট করো" : "Hide") : (bn ? "পুরোটা" : "More")}</button>
    </aside>
  );
}

/** Reminders: checked every 15 seconds while the app is open (and on opening it). Shows Mama's note and plays the message sound. */
export function MamaWatcher() {
  const { lang } = useLang();
  const bn = lang === "bn";
  const nav = useNavigate();
  const { me, mama, setMama, sound } = useStore();
  const [shown, setShown] = useState<{ text: string; late: boolean }[]>([]);
  useEffect(() => {
    if (!me || me.role !== "student") return;
    const check = () => {
      const { due } = dueReminders(mama ?? { seen: [], asked: [], follow: [] });
      if (!due.length) return;
      setMama((m) => dueReminders(m).next);
      setShown((s) => [...s, ...due]);
      const p = sound ?? DEFAULT_SOUND;
      if (p.on) play(p.tone, p.volume);
    };
    check();
    const t = setInterval(check, 15_000);
    return () => clearInterval(t);
  }, [me, mama, setMama, sound]);
  const r = shown[0];
  if (!r) return null;
  const close = () => setShown((s) => s.slice(1));
  const snooze = () => { const text = r.text; setMama((m) => ({ ...m, reminders: [...(m.reminders ?? []), { id: Math.random().toString(36).slice(2, 10), text, at: Date.now() + 10 * 60_000 }] })); close(); };
  return (
    <aside className="mama-toast" role="alert">
      <MamaFace size={44} />
      <div>
        <b>{bn ? "মামা মনে করাইতেছে ⏰" : "Mama's reminder ⏰"}</b>
        <p>{r.text === "…" ? (bn ? "যা বলছিলা!" : "The thing you asked!") : r.text}{r.late && <small>{bn ? " (একটু দেরিতে)" : " (a bit late)"}</small>}</p>
        <div className="mama-acts">
          <button className="btn mama-go" onClick={close}>{bn ? "দেখলাম" : "Got it"}</button>
          <button className="linkish" onClick={snooze}>{bn ? "১০ মিনিট পরে" : "In 10 minutes"}</button>
          <button className="linkish" onClick={() => { close(); nav("/mama"); }}>{bn ? "মামার চ্যাট" : "Open chat"}</button>
        </div>
      </div>
    </aside>
  );
}
