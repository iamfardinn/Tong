import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { hasKey, useLang } from "../i18n";
import { useStore } from "../data/store";
import { demoTutorReply, forClass, parseTutorReply, replyLanguage } from "../data/tutorDemo";
import { useClassLabel } from "../components/ClassPicker";
import { AiPic } from "../components/Avatar";
import { Composer } from "../components/Composer";
import { Sensei } from "../components/Ink";

export default function Tutor() {
  const { t } = useLang();
  const { tutor, tutorSay, me } = useStore();
  const classLabel = useClassLabel();
  const level = classLabel(me?.classLevel, me?.group);
  const navigate = useNavigate();
  const location = useLocation() as { state?: { question?: string } };
  const scroller = useRef<HTMLDivElement>(null);
  // The demo reply is instant; hold it back briefly so the tutor is seen thinking.
  const [thinking, setThinking] = useState(false);
  const [poked, setPoked] = useState(0);
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  function say(q: string, reply: string) {
    tutorSay(q, reply);
    setThinking(true);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setThinking(false), 1100);
  }

  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [tutor.length, thinking]);

  // The student's last question decides the reply language for button presses.
  const lastQuestion = [...tutor].reverse().find((x) => x.role === "student")?.text ?? "";

  function pressChip(code: string) {
    if (code === "ask_classmate" || code === "ask_teacher") return navigate("/help");
    const label = hasKey(`chip_${code}`) ? t(`chip_${code}` as Parameters<typeof t>[0]) : code;
    say(label, demoTutorReply(lastQuestion, code));
  }

  const chips = (list: string[]) => (
    <div className="tutor-chips">
      {list.map((c) => <button key={c} onClick={() => pressChip(c)}>{hasKey(`chip_${c}`) ? t(`chip_${c}` as Parameters<typeof t>[0]) : c}</button>)}
    </div>
  );

  return (
    <main className="chat">
      <header className="chat-bar">
        <Link to="/" className="back" aria-label={t("backToChats")}>‹</Link>
        <span className="chat-who"><AiPic think={thinking} /><span><h1>{t("tutorTitle")}</h1><small>{thinking ? t("tutorThinking") : t("tutorDemo")}</small></span></span>
      </header>
      <div className="messages" ref={scroller} tabIndex={0} role="log" aria-label={t("tutorTitle")}>
        <div className="ai-hello">
          <button type="button" className="poke" aria-label={t("pokeMascot")} onClick={() => setPoked((n) => n + 1)}>
            <Sensei key={poked} size={92} mood={poked ? "win" : "still"} />
          </button>
          <p>{t("tutorIntro")}</p>
        </div>
        {tutor.map((turn, i) => {
          const last = i === tutor.length - 1;
          if (turn.role === "student")
            return <div key={i} className="msg mine first"><div className="bub"><span className="body" lang={replyLanguage(turn.text)}>{turn.text}</span></div></div>;
          if (last && thinking)
            return <div key="thinking" className="msg first from-ai" role="status"><div className="bub"><span className="dots" aria-label={t("tutorThinking")}><i /><i /><i /></span></div></div>;
          const r = parseTutorReply(turn.text);
          return <div key={i} className="msg first from-ai"><div className="bub"><span className="body" lang={replyLanguage(r.text)}>{r.text}</span>{last && r.chips.length > 0 && chips(r.chips)}</div></div>;
        })}
      </div>
      <Composer key={location.state?.question} initial={location.state?.question} onSend={(q) => say(q, forClass(demoTutorReply(q), level, q))} busy={thinking} placeholder={t("tutorPh")} />
    </main>
  );
}
