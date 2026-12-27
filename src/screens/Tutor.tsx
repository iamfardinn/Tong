import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { hasKey, useBi, useLang } from "../i18n";
import { useStore } from "../data/store";
import { demoTutorReply, forClass, parseTutorReply, replyLanguage } from "../data/tutorDemo";
import { subjectsFor } from "../data/syllabus";
import { useClassLabel } from "../components/ClassPicker";
import { Composer } from "../components/Composer";
import { ChaGuru, type GuruMood } from "../components/ChaGuru";

// "I understood / thanks" makes the cup cheer. Careful: বুঝিয়ে ("explain") must not match.
// Local pilot only: when VITE_LOCAL_TUTOR is set (in .env.local), answers come from the
// bridge on this PC (local-tutor/bridge.mjs). Not in the GitHub version.
const LOCAL_TUTOR = import.meta.env.VITE_LOCAL_TUTOR as string | undefined;

const THANKS = /বুঝেছি|বুঝলাম|বুঝতে পেরেছি|bujhechi|bujhlam|bujhte perechi|got it|understood|thank|ধন্যবাদ|পেরেছি|perechi/i;

/** The AI tutor: its own tab, with a cup of cha that listens, thinks, talks and cheers. */
export default function Tutor() {
  const { t, lang } = useLang();
  const tx = useBi();
  const { tutor, tutorSay, tutorClear, me } = useStore();
  const classLabel = useClassLabel();
  const level = classLabel(me?.classLevel, me?.group);
  const navigate = useNavigate();
  const location = useLocation() as { state?: { question?: string } };
  const bn = lang === "bn";
  const scroller = useRef<HTMLDivElement>(null);
  const [thinking, setThinking] = useState(false);
  const [typing, setTyping] = useState(false);
  const [happy, setHappy] = useState(false);
  const [shown, setShown] = useState(Infinity); // words of the newest answer shown so far
  const [draft, setDraft] = useState<{ text: string; n: number }>({ text: location.state?.question ?? "", n: 0 });
  const timers = useRef<number[]>([]);
  const [waiting, setWaiting] = useState<string | null>(null); // local tutor: question sent, answer not back yet
  const [partial, setPartial] = useState(""); // local tutor: the answer so far, as it is written
  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn: () => void, ms: number) => { timers.current.push(window.setTimeout(fn, ms)); };

  const newest = tutor.at(-1);
  const newestWords = newest?.role === "tutor" ? parseTutorReply(newest.text).text.split(/(\s+)/) : [];
  const revealing = !thinking && shown < newestWords.length;

  // Unfold the newest answer a few words at a time.
  useEffect(() => {
    if (!revealing) return;
    const step = Math.max(1, Math.round(newestWords.length / 60));
    const id = window.setTimeout(() => setShown((n) => n + step), 28);
    return () => clearTimeout(id);
  }, [revealing, shown, newestWords.length]);

  function say(q: string, reply: string) {
    setTyping(false);
    tutorSay(q, reply);
    setThinking(true);
    setShown(0);
    later(() => setThinking(false), 1200);
    if (THANKS.test(q)) cheer();
  }
  async function askLocal(q: string, shownQ = q) {
    setTyping(false);
    setWaiting(shownQ);
    setThinking(true);
    setPartial("");
    let reply = "";
    try {
      const res = await fetch(`${LOCAL_TUTOR}/ask`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ question: q, history: tutor, classLabel: level }),
      });
      if (!res.body) throw new Error(String(res.status));
      // the bridge sends one JSON line per piece of text, then the whole answer
      const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
      let buf = "", soFar = "";
      for (;;) {
        const { value, done } = await reader.read();
        if (done) break;
        buf += value;
        let i;
        while ((i = buf.indexOf("\n")) >= 0) {
          const line = buf.slice(0, i);
          buf = buf.slice(i + 1);
          if (!line.trim()) continue;
          const j = JSON.parse(line) as { text?: string; done?: boolean; reply?: string; error?: string };
          if (j.error) throw new Error(j.error);
          if (j.text) { soFar += j.text; setPartial(soFar); }
          if (j.done) reply = j.reply ?? soFar;
        }
      }
      if (!reply) reply = soFar;
      if (!reply) throw new Error("empty answer");
    } catch (e) {
      // the password gate (local-tutor/gateway.mjs) wants a fresh sign-in
      if (e instanceof Error && e.message === "signin") { window.location.href = "/__login"; return; }
      reply = (bn ? "লোকাল টিউটরের সাথে যোগাযোগ হলো না। ব্রিজটা চালু আছে তো? " : "Couldn't reach the local tutor. Is the bridge running? ") + (e instanceof Error ? e.message : String(e));
    }
    setWaiting(null);
    setPartial("");
    tutorSay(shownQ, reply);
    setShown(Infinity); // already shown word by word while it arrived
    setThinking(false);
    if (THANKS.test(shownQ)) cheer();
  }
  function cheer() {
    setHappy(true);
    later(() => setHappy(false), 1900);
  }

  useLayoutEffect(() => {
    const el = scroller.current;
    if (!el) return;
    el.scrollTop = tutor.length ? el.scrollHeight : 0; // the welcome starts at the top
  }, [tutor.length, thinking, shown, waiting, partial]);

  const lastQuestion = [...tutor].reverse().find((x) => x.role === "student")?.text ?? "";
  function pressChip(code: string) {
    if (code === "ask_classmate" || code === "ask_teacher") return navigate("/help");
    const label = hasKey(`chip_${code}`) ? t(`chip_${code}` as Parameters<typeof t>[0]) : code;
    if (code === "try") cheer();
    if (LOCAL_TUTOR) return void askLocal(`[button pressed: ${code}] ${label}`, label);
    say(label, demoTutorReply(lastQuestion, code));
  }
  const ask = (q: string) => (LOCAL_TUTOR ? void askLocal(q) : say(q, forClass(demoTutorReply(q), level, q)));
  const prefill = (text: string) => setDraft((d) => ({ text, n: d.n + 1 }));

  const mood: GuruMood = happy ? "happy" : thinking ? "think" : revealing ? "answer" : typing ? "listen" : "idle";
  const status = { happy: bn ? "দারুণ! 🎉" : "Brilliant! 🎉", think: t("tutorThinking"), answer: bn ? "বুঝিয়ে বলছি…" : "Explaining…", listen: bn ? "শুনছি…" : "Listening…", idle: bn ? "যেকোনো প্রশ্ন করো" : "Ask me anything" }[mood];
  const empty = tutor.length === 0 && waiting === null;
  const starts = [
    { icon: "📖", title: bn ? "অধ্যায় বুঝিয়ে দাও" : "Explain a chapter", sub: bn ? "সহজ কথায়, উদাহরণসহ" : "Simply, with examples", fill: bn ? "এটা সহজ করে বুঝিয়ে দাও: " : "Explain this simply: " },
    { icon: "🧮", title: bn ? "অঙ্ক ধাপে ধাপে" : "Solve step by step", sub: bn ? "শুধু উত্তর না, পদ্ধতি" : "The method, not just the answer", fill: bn ? "এই অঙ্কটা ধাপে ধাপে বোঝাও: " : "Walk me through this problem: " },
    { icon: "❓", title: bn ? "আমাকে কুইজ দাও" : "Quiz me", sub: bn ? "৩টা ছোট প্রশ্ন" : "Three quick questions", send: bn ? "আমাকে ৩টা ছোট প্রশ্ন দিয়ে কুইজ নাও" : "Quiz me with three quick questions" },
    { icon: "✅", title: bn ? "আমার উত্তর মেলাও" : "Check my answer", sub: bn ? "কোথায় ভুল, দেখিয়ে দেবে" : "Shows where it went wrong", fill: bn ? "আমার উত্তরটা ঠিক কিনা দেখো: " : "Is my answer right? " },
  ];
  const subjects = subjectsFor(me?.classLevel, me?.group).slice(0, 8);

  return (
    <main className={`ai-page${empty ? " ai-empty" : ""}`}>
      <header className="ai-top">
        <ChaGuru mood={mood} size={empty ? 0 : 54} className={empty ? "ai-top-hidden" : undefined} />
        <span className="ai-title">
          <h1>{t("tutorTitle")}</h1>
          <small role="status">{status}</small>
        </span>
        {!empty && <button className="btn btn-ghost ai-new" onClick={() => { tutorClear(); setShown(Infinity); setThinking(false); }}>{bn ? "＋ নতুন প্রশ্ন" : "＋ New question"}</button>}
      </header>

      <div className="ai-scroll" ref={scroller} tabIndex={0} role="log" aria-label={t("tutorTitle")}>
        {empty && (
          <section className="ai-hero">
            <button type="button" className="ai-hero-guru" aria-label={t("pokeMascot")} onClick={cheer}><ChaGuru mood={mood} size={150} /></button>
            <h2>{bn ? `হাই ${me?.name ?? ""}! আজ কী শিখবে?` : `Hi ${me?.name ?? ""}! What shall we learn today?`}</h2>
            <p>{t("tutorIntro")}{level ? ` ${bn ? "তোমার ক্লাস" : "Your class"}: ${level}.` : ""}</p>
            <ul className="ai-starts">
              {starts.map((s, i) => (
                <li key={s.title} style={{ animationDelay: `${120 + i * 70}ms` }}>
                  <button onClick={() => (s.send ? ask(s.send) : prefill(s.fill!))}>
                    <span aria-hidden="true">{s.icon}</span><b>{s.title}</b><small>{s.sub}</small>
                  </button>
                </li>
              ))}
            </ul>
            {subjects.length > 0 && (
              <div className="ai-subjects" role="group" aria-label={bn ? "বিষয়" : "Subjects"}>
                {subjects.map((s) => <button key={s.id} onClick={() => prefill(`${tx(s.name)}: `)}>{tx(s.name)}</button>)}
              </div>
            )}
            <p className="ai-demo">{LOCAL_TUTOR ? (bn ? "লোকাল পাইলট: তোমার পিসির Claude উত্তর দিচ্ছে।" : "Local pilot: answers come from Claude on your PC.") : t("tutorDemo")}</p>
          </section>
        )}
        {tutor.map((turn, i) => {
          const last = i === tutor.length - 1;
          if (turn.role === "student")
            return <div key={i} className="ai-msg me"><p lang={replyLanguage(turn.text)}>{turn.text}</p></div>;
          if (last && thinking && waiting === null)
            return <div key="thinking" className="ai-msg guru thinking" role="status"><span className="dots" aria-label={t("tutorThinking")}><i /><i /><i /></span></div>;
          const r = parseTutorReply(turn.text);
          const text = last && revealing ? newestWords.slice(0, shown).join("") : r.text;
          return (
            <div key={i} className={`ai-msg guru${last ? " newest" : ""}`} onClick={() => last && revealing && setShown(Infinity)}>
              <div className="ai-lines" lang={replyLanguage(r.text)}>
                {text.split("\n").filter((l) => l.trim()).map((line, k) => <p key={k} className={/^\s*(\d+[.)]|[-•]|ধাপ|step)/i.test(line) ? "step" : undefined}>{line}</p>)}
              </div>
              {last && !revealing && r.chips.length > 0 && (
                <div className="tutor-chips">
                  {r.chips.map((c) => <button key={c} onClick={() => pressChip(c)}>{hasKey(`chip_${c}`) ? t(`chip_${c}` as Parameters<typeof t>[0]) : c}</button>)}
                </div>
              )}
            </div>
          );
        })}
        {waiting !== null && (
          <>
            <div className="ai-msg me"><p lang={replyLanguage(waiting)}>{waiting}</p></div>
            {partial ? (
              <div className="ai-msg guru newest">
                <div className="ai-lines" lang={replyLanguage(partial)}>
                  {parseTutorReply(partial.replace(/\[\[[^\]]*$/, "")).text.split("\n").filter((l) => l.trim()).map((line, k) => <p key={k}>{line}</p>)}
                </div>
              </div>
            ) : (
              <div className="ai-msg guru thinking" role="status"><span className="dots" aria-label={t("tutorThinking")}><i /><i /><i /></span></div>
            )}
          </>
        )}
      </div>

      {/* the cup leans in only while something is being typed */}
      <div className="ai-compose">
        <Composer key={draft.n} initial={draft.text} onSend={ask} busy={thinking} placeholder={t("tutorPh")} onTyping={setTyping} />
      </div>
    </main>
  );
}
