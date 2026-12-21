import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { clockTime, useLang } from "../i18n";
import { useStore } from "../data/store";
import { useEscape } from "../components/useEscape";
import { useNow } from "../components/useNow";
import { Empty } from "../components/Empty";
import { Mascot } from "../components/Mascot";

export default function ChatView() {
  const { id } = useParams();
  const { t, num, lang } = useLang();
  const { chats, messages, me, userById, send, startStudy, endStudy, online, hiddenIds, reportMessage } = useStore();
  const chat = chats.find((c) => c.id === id);
  const list = messages.filter((m) => m.chatId === id && !hiddenIds.includes(m.id));
  const [asking, setAsking] = useState<string | null>(null); // message whose report button was tapped once
  const [toast, setToast] = useState(false);
  useEffect(() => {
    if (!toast) return;
    const x = setTimeout(() => setToast(false), 7000);
    return () => clearTimeout(x);
  }, [toast]);
  const [text, setText] = useState("");
  const [sheet, setSheet] = useState(false);
  const [topic, setTopic] = useState("");
  const [mins, setMins] = useState(45);
  const [burst, setBurst] = useState(false);
  useEscape(() => setSheet(false), sheet);
  const now = useNow();
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: "end" });
  }, [list.length]);

  if (!chat)
    return (
      <main className="page-pad">
        <Empty action={<Link to="/chats" className="btn btn-ghost">{t("backToChats")}</Link>}>{t("noChat")}</Empty>
      </main>
    );

  const study = chat.study && chat.study.endsAt > now ? chat.study : undefined;
  const left = study ? Math.max(0, study.endsAt - now) : 0;
  const mm = Math.floor(left / 60_000);
  const ss = Math.floor((left % 60_000) / 1000);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || !chat) return;
    send(chat.id, text.trim());
    setText("");
  }

  return (
    <main>
      <div className="chat-top">
      <header className="chat-head">
        <Link to="/chats" className="back" aria-label={t("backToChats")}>‹</Link>
        <div>
          <h1>{chat.name}</h1>
          {chat.kind === "group" && <small>{num(chat.memberIds.length)} {t("members")}</small>}
        </div>
        <span className="spacer" />
        {!study && chat.kind === "group" && (
          <button className="btn" style={{ padding: "6px 12px", minHeight: 38, fontSize: 15 }} onClick={() => setSheet(true)}>
            {t("startStudy")}
          </button>
        )}
      </header>

      {study && (
        <div className="study-strip" role="region" aria-label={t("studyOn")}>
          <span className="clock" aria-label={`${mm} ${t("minutes")} ${t("studyLeft")}`}>
            {num(String(mm).padStart(2, "0"))}:{num(String(ss).padStart(2, "0"))}
          </span>
          <span className="topic">
            <strong>{t("studyOn")}</strong> · {study.topic}
            <br />
            <small style={{ opacity: 0.8 }}>{t("studyMuted")}</small>
          </span>
          <Link to="/tutor" className="btn" style={{ minHeight: 36, padding: "4px 12px", fontSize: 14 }}>{t("askAiHere")}</Link>
          <button onClick={() => endStudy(chat.id)}>{t("endSession")}</button>
        </div>
      )}
      </div>

      {!online && <p className="offline" style={{ marginTop: 12 }}>{t("offlineBanner")}</p>}

      <div className="messages">
        {list.map((m) => {
          const author = userById(m.authorId);
          const mine = m.authorId === me?.id;
          const teacher = author?.role === "teacher";
          const isBn = /[\u0980-\u09FF]/.test(m.text);
          return (
            <div key={m.id} className={`msg${mine ? " mine" : ""}${teacher ? " teacher" : ""}`}>
              {!mine && (
                <span className="who">
                  {author?.name}
                  {teacher && <span className="tag tag-rust">{t("teacherBadge")}</span>}
                </span>
              )}
              <div className="balloon" lang={isBn ? "bn" : undefined}>{m.text}</div>
              <span className={`meta${m.status === "queued" ? " queued" : ""}`}>
                {m.status === "queued"
                  ? t("queued")
                  : clockTime(m.at, lang)}
                {!mine && (
                  <button className="report" onBlur={() => setAsking(null)} onClick={() => {
                    if (asking !== m.id) return setAsking(m.id);
                    reportMessage(m.id);
                    setAsking(null);
                    setToast(true);
                  }}>
                    {t(asking === m.id ? "reportAsk" : "report")}
                  </button>
                )}
              </span>
            </div>
          );
        })}
        <div ref={end} />
      </div>

      <form className="composer" onSubmit={submit}>
        <input value={text} onChange={(e) => setText(e.target.value)} placeholder={t("typeMessage")} aria-label={t("typeMessage")} />
        <button className="btn" type="submit" disabled={!text.trim()}>{t("send")}</button>
      </form>

      {toast && <div className="toast toast-long" role="status">{t("reportDone")}</div>}
      {burst && (
        <div className="burst" aria-hidden="true">
          <span>{lang === "bn" ? "শুরু!" : "GO!"}</span>
          <Mascot mood="cheer" size={240} className="burst-mascot" />
        </div>
      )}

      {sheet && (
        <div className="sheet-backdrop" onClick={() => setSheet(false)}>
          <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="study-title" onClick={(e) => e.stopPropagation()}>
            <h2 className="section-title" id="study-title">{t("startStudy")}</h2>
            <form
              className="form"
              onSubmit={(e) => {
                e.preventDefault();
                startStudy(chat.id, topic.trim() || chat.name, mins);
                setSheet(false);
                // one orchestrated moment: a manga "start!" burst, skipped for reduced motion
                if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                  setBurst(true);
                  setTimeout(() => setBurst(false), 1300);
                }
              }}
            >
              <label>
                {t("studyTopic")}
                <input className="field" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder={t("studyTopicPh")} autoFocus />
              </label>
              <div className="seg" role="group" aria-label={t("minutes")}>
                {[25, 45, 60, 90].map((m) => (
                  <button type="button" key={m} aria-pressed={mins === m} onClick={() => setMins(m)}>
                    {num(m)} {t("minutes")}
                  </button>
                ))}
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <button className="btn" type="submit" style={{ flex: 1 }}>{t("start")}</button>
                <button className="btn btn-ghost" type="button" onClick={() => setSheet(false)}>{t("cancel")}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </main>
  );
}
