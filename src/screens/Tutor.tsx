import { useEffect, useRef, useState, type FormEvent } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { hasKey, useLang } from "../i18n";
import { useStore } from "../data/store";
import { demoTutorReply, parseTutorReply, replyLanguage } from "../data/tutorDemo";
import { TopBar } from "../components/TopBar";
import { PageHead } from "../components/PageHead";
import night from "../assets/night.webp";
import { Mascot, type Mood } from "../components/Mascot";

export default function Tutor() {
  const { t } = useLang();
  const { tutor, tutorSay } = useStore();
  const navigate = useNavigate();
  const location = useLocation() as { state?: { question?: string } };
  const [text, setText] = useState(location.state?.question ?? "");
  const end = useRef<HTMLDivElement>(null);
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

  const mood: Mood = thinking ? "think" : poked ? "cheer" : tutor.length ? "happy" : "think";

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [tutor.length, thinking]);

  function ask(e: FormEvent) {
    e.preventDefault();
    const q = text.trim();
    if (!q || thinking) return;
    say(q, demoTutorReply(q));
    setText("");
  }

  // The student's last question decides the reply language for button presses.
  const lastQuestion = [...tutor].reverse().find((x) => x.role === "student")?.text ?? "";

  function pressChip(code: string) {
    if (code === "ask_classmate" || code === "ask_teacher") return navigate("/help");
    const label = hasKey(`chip_${code}`) ? t(`chip_${code}` as Parameters<typeof t>[0]) : code;
    say(label, demoTutorReply(lastQuestion, code));
  }

  return (
    <main className="page-pad">
      <TopBar />
      <PageHead no="05" kanji="先生" title={t("tutorTitle")} scene={night}>
        <p>{t("tutorIntro")}</p>
      </PageHead>
      <button type="button" className="poke" aria-label={t("pokeMascot")} onClick={() => setPoked((n) => n + 1)}>
        <Mascot key={poked} mood={mood} size={150} className={poked ? "hop" : undefined} />
      </button>
      <p className="demo-note">{t("tutorDemo")}</p>

      <div className="messages" style={{ paddingTop: 6 }}>
        {tutor.map((turn, i) => {
          if (turn.role === "student")
            return (
              <div key={i} className="msg mine">
                <div className="balloon" lang={replyLanguage(turn.text)}>{turn.text}</div>
              </div>
            );
          const { text: body, chips } = parseTutorReply(turn.text);
          const isLast = i === tutor.length - 1;
          if (isLast && thinking)
            return (
              <div key="thinking" className="msg teacher" role="status">
                <span className="who"><Mascot face mood="think" size={36} className="avatar-mascot" /><span className="tag tag-rust">{t("tutorTitle")}</span></span>
                <div className="balloon dots" aria-label={t("tutorThinking")}><i /><i /><i /></div>
              </div>
            );
          return (
            <div key={i} className="msg teacher">
              <span className="who"><Mascot face size={36} className="avatar-mascot" /><span className="tag tag-rust">{t("tutorTitle")}</span></span>
              <div className="balloon" lang={replyLanguage(body)}>
                {body}
                {isLast && chips.length > 0 && (
                  <div className="tutor-chips">
                    {chips.map((c) => (
                      <button key={c} onClick={() => pressChip(c)}>
                        {hasKey(`chip_${c}`) ? t(`chip_${c}` as Parameters<typeof t>[0]) : c}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={end} />
      </div>

      <form className="composer" onSubmit={ask}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t("tutorPh")} aria-label={t("tutorPh")} />
        <button className="btn" type="submit" disabled={!text.trim()}>{t("send")}</button>
      </form>
    </main>
  );
}
