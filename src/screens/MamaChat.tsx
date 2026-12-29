// টং-এর মামা's private chat (/mama): each student's own assistant. Only they see it.
// He helps with the app, keeps reminders, asks his question of the day, and helps if someone is bothering them.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { clockTime, useBi, useLang } from "../i18n";
import { useStore } from "../data/store";
import { MamaFace } from "../components/Mama";
import { Composer } from "../components/Composer";
import { questionById } from "../data/mamaQuestions";
import { MENU } from "../data/mamaBrain";
import { CARE, EMPTY_MAMA, answer, offerQuestion, talk, tap } from "../data/mamaTalk";

export default function MamaChat() {
  const { lang } = useLang();
  const tx = useBi();
  const bn = lang === "bn";
  const nav = useNavigate();
  const { me, mama, setMama } = useStore();
  const [typing, setTyping] = useState(false);
  const log = mama?.log ?? [];
  const scroller = useRef<HTMLDivElement>(null);

  // first visit: a hello; every visit: today's question if it's still to come
  useEffect(() => {
    if (!me) return;
    setMama((m) => {
      let next = m;
      if (!(m.log ?? []).length) next = { ...m, log: [{ id: "hello", at: Date.now(), who: "mama", say: { bn: `আসো ${me.name.split(" ")[0]}, বসো! আমি টং-এর মামা, তোমার নিজের সহকারী। অ্যাপের যেকোনো কিছু জিজ্ঞাসা করো, কিছু মনে করাইতে বলো, বা এমনিই গল্প করো। আমাদের কথা শুধু তুমি দেখো।`, en: `Come, sit, ${me.name.split(" ")[0]}! I'm Mama from the stall, your own assistant. Ask me anything about the app, ask me to remind you of things, or just chat. Only you see this.` }, chips: MENU }] };
      return offerQuestion(next ?? EMPTY_MAMA, me.id);
    });
  }, [me?.id]); // eslint-disable-line react-hooks/exhaustive-deps

  useLayoutEffect(() => { scroller.current?.scrollTo({ top: scroller.current.scrollHeight }); }, [log.length, typing]);
  if (!me) return null;

  /** Mama answers after a moment, like a person pouring tea. */
  const later = (change: Parameters<typeof setMama>[0], echo: string) => {
    setMama((m) => ({ ...m, log: [...(m.log ?? []), { id: "tmp", at: Date.now(), who: "me", text: echo }] }));
    setTyping(true);
    setTimeout(() => { setTyping(false); setMama((m) => change({ ...m, log: (m.log ?? []).filter((l) => l.id !== "tmp") })); }, 650);
  };
  const send = (text: string) => { if (text.trim()) later((m) => talk(m, text.trim(), me.id, me.name), text.trim()); };
  const press = (value: string, label: string) => later((m) => tap(m, value, label, me.id), label);
  const reply = (qid: string, i: number | null) => { const q = questionById(qid); if (q) setMama((m) => answer(m, q, i)); };
  const lastMama = log.map((l) => l.who).lastIndexOf("mama");

  return (
    <main className="chat mama-chat">
      <header className="chat-bar">
        <Link to="/" className="back" aria-label={bn ? "চ্যাটে ফিরে যাও" : "Back to chats"}>‹</Link>
        <span className="chat-who">
          <span className="pic pic-mama"><MamaFace size={46} /></span>
          <span>
            <h1>{bn ? "মামা" : "Mama"}</h1>
            <small>{bn ? "তোমার নিজের সহকারী · শুধু তুমি দেখো" : "Your own assistant · only you see this"}</small>
          </span>
        </span>
      </header>

      <div className="messages" ref={scroller} role="log" aria-label={bn ? "মামার সাথে কথা" : "Chat with Mama"}>
        {log.map((l, i) => {
          const q = l.q ? questionById(l.q) : undefined;
          const showChips = i === lastMama && !typing;
          return (
            <div key={l.id + i} className={`msg${l.who === "me" ? " mine" : " from-mama"} first`}>
              <div className="bub">
                <span className="body" style={{ whiteSpace: "pre-line" }}>{l.text ?? (l.say ? (l.lang ? l.say[l.lang] : tx(l.say)) : "")}</span>
                {l.care && <span className="body mama-care">{l.lang ? CARE[l.lang] : tx(CARE)}</span>}
                {q && l.a === undefined && (
                  <span className="mama-choices" role="group" aria-label={bn ? "তোমার উত্তর" : "Your answer"}>
                    {q.choices.map((c, k) => <button key={k} onClick={() => reply(q.id, k)}>{tx(c.label)}</button>)}
                    <button className="linkish" onClick={() => reply(q.id, null)}>{bn ? "পরে বলব" : "Maybe later"}</button>
                  </span>
                )}
                {l.link && <button className="btn mama-go" onClick={() => nav(l.link!.path)}>{tx(l.link.label)}</button>}
                {showChips && !!l.chips?.length && (
                  <span className="mama-choices">{l.chips.map((c) => <button key={c.value} onClick={() => press(c.value, tx(c.label))}>{tx(c.label)}</button>)}</span>
                )}
                <span className="meta">{clockTime(l.at, lang)}</span>
              </div>
            </div>
          );
        })}
        {typing && <div className="msg from-mama first"><div className="bub"><span className="body mama-typing" aria-label={bn ? "মামা লিখতেছে" : "Mama is typing"}>☕ …</span></div></div>}
      </div>

      <div className="mama-quick" role="group" aria-label={bn ? "তাড়াতাড়ি" : "Quick"}>
        {MENU.map((c) => <button key={c.value} onClick={() => press(c.value, tx(c.label))}>{tx(c.label)}</button>)}
      </div>
      <Composer onSend={send} placeholder={bn ? "মামারে লিখো… (যেমন: কাল সকাল ৮টায় মনে করাইয়ো)" : "Write to Mama… (e.g. remind me to study at 8 pm)"} />
    </main>
  );
}
