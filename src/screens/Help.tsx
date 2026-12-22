import { useState, type FormEvent } from "react";
import { useNavigate } from "react-router-dom";
import { useLang } from "../i18n";
import { useStore, sample } from "../data/store";
import type { SubjectId } from "../data/types";
import { OfflineBanner, TopBar } from "../components/TopBar";
import { timeAgo } from "../components/ChatRows";
import { useEscape } from "../components/useEscape";
import { PageHead } from "../components/PageHead";
import { Empty } from "../components/Empty";
import { levelOf } from "../data/practice";
import { useClassLabel } from "../components/ClassPicker";

const AI_OFFER_AFTER_MIN = 30; // spec §3.4: AI offers help when a request is untaken this long

export default function Help() {
  const { t, lang, num } = useLang();
  const { help, me, userById, postHelp, takeHelp, answerHelp, solveHelp } = useStore();
  const navigate = useNavigate();
  const [asking, setAsking] = useState(false);

  const order = { open: 0, helping: 1, solved: 2 } as const;
  const [everyClass, setEveryClass] = useState(false);
  const classLabel = useClassLabel();
  const list = [...help].filter((h) => everyClass || !me?.classLevel || levelOf(h) === me.classLevel).sort((a, b) => order[a.status] - order[b.status] || b.at - a.at);

  return (
    <main className="page-pad">
      <TopBar />
      <OfflineBanner />
      <PageHead kanji="質問" title={t("helpTitle")}>
        <p>{t("helpSub")}</p>
        <button className="btn" onClick={() => setAsking(true)}>{t("askForHelp")}</button>
      </PageHead>

      {me?.classLevel && (
        <label className="every-class">
          <input type="checkbox" checked={everyClass} onChange={(e) => setEveryClass(e.target.checked)} />
          {everyClass ? (lang === "bn" ? "সব ক্লাসের প্রশ্ন দেখাচ্ছে" : "Showing every class") : lang === "bn" ? `শুধু ${classLabel(me.classLevel)} · সব ক্লাসের দেখাও` : `Only ${classLabel(me.classLevel)} · show every class`}
        </label>
      )}
      {list.length === 0 ? (
        <Empty>{t("noHelp")}</Empty>
      ) : (
        <ul className="list">
          {list.map((h) => {
            const author = h.authorId === me?.id ? t("you") : userById(h.authorId)?.name;
            const helper = h.helperId ? (h.helperId === me?.id ? t("you") : userById(h.helperId)?.name) : null;
            const mine = h.authorId === me?.id;
            const waitedMin = (Date.now() - h.at) / 60_000;
            return (
              <li key={h.id} className={`row${h.status === "open" ? " halftone" : ""}`} style={{ flexDirection: "column", alignItems: "stretch", position: "relative", overflow: "clip", opacity: h.status === "solved" ? 0.7 : 1 }}>
                <span style={{ display: "flex", gap: 8, flexWrap: "wrap", alignItems: "center", position: "relative" }}>
                  <span className="kicker">{sample.subjects[h.subject][lang]}, {t("chapter")} {num(h.chapter)}</span>
                  {h.urgency === "tonight" && h.status === "open" && <span className="tag tag-rust">{t("tonight")}</span>}
                  {h.status === "solved" && <span className="tag tag-solid">{t("solved")}</span>}
                </span>
                <span className="balloon question" lang={/[\u0980-\u09FF]/.test(h.question) ? "bn" : undefined}>{h.question}</span>
                <span className="byline" style={{ position: "relative", marginTop: 10 }}>
                  {lang === "bn"
                    ? `${author} জিজ্ঞেস করেছে, ${timeAgo(h.at, lang, num)}`
                    : `${author === t("you") ? "You" : author} asked ${timeAgo(h.at, lang, num)}`}
                  {helper && h.status === "helping" && (
                    <>
                      <br />
                      <strong style={{ color: "var(--ink)" }}>{lang === "bn" ? `${helper} সাহায্য করছে` : `${helper} is helping`}</strong>
                    </>
                  )}
                </span>
                {h.answers?.map((a, i) => (
                  <span key={i} className="answer" lang={/[\u0980-\u09FF]/.test(a.text) ? "bn" : undefined}>
                    <strong>{a.authorId === me?.id ? t("you") : userById(a.authorId)?.name}</strong> {a.text}
                  </span>
                ))}
                {h.status === "helping" && h.helperId === me?.id && <AnswerBox onSend={(text) => answerHelp(h.id, text)} />}
                {mine && h.status !== "solved" && (
                  <button className="btn btn-ghost" style={{ alignSelf: "flex-start", position: "relative" }} onClick={() => solveHelp(h.id)}>{t("gotIt")}</button>
                )}
                {h.status === "open" && !mine && (
                  <button className="btn" style={{ alignSelf: "flex-start", position: "relative" }} onClick={() => takeHelp(h.id)}>{t("illHelp")}</button>
                )}
                {h.status === "open" && mine && waitedMin >= AI_OFFER_AFTER_MIN && (
                  <span style={{ position: "relative", display: "grid", gap: 8 }}>
                    <span>{t("aiOffer")}</span>
                    <button className="btn btn-ghost" style={{ justifySelf: "start" }} onClick={() => navigate("/chats/ai", { state: { question: h.question } })}>
                      {t("aiOfferYes")}
                    </button>
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      )}

      {asking && (
        <AskSheet
          onClose={() => setAsking(false)}
          onPost={(h) => {
            postHelp(h);
            setAsking(false);
          }}
        />
      )}
    </main>
  );
}

function AnswerBox({ onSend }: { onSend: (text: string) => void }) {
  const { t } = useLang();
  const [text, setText] = useState("");
  return (
    <form className="inline-form" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onSend(text.trim()); setText(""); } }}>
      <input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder={t("writeAnswer")} aria-label={t("writeAnswer")} />
      <button className="btn" disabled={!text.trim()}>{t("send")}</button>
    </form>
  );
}

function AskSheet({ onClose, onPost }: { onClose: () => void; onPost: (h: { subject: SubjectId; chapter: string; question: string; urgency: "tonight" | "week" }) => void }) {
  const { t, lang } = useLang();
  const [subject, setSubject] = useState<SubjectId>("math");
  const [chapter, setChapter] = useState("");
  const [question, setQuestion] = useState("");
  const [urgency, setUrgency] = useState<"tonight" | "week">("tonight");
  useEscape(onClose);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!question.trim()) return;
    onPost({ subject, chapter: chapter.trim() || "—", question: question.trim(), urgency });
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="ask-title" onClick={(e) => e.stopPropagation()}>
        <h2 className="section-title" id="ask-title">{t("askForHelp")}</h2>
        <form className="form" onSubmit={submit}>
          <label>
            {t("helpQuestion")}
            <textarea value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={t("helpQuestionPh")} autoFocus required />
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 10 }}>
            <label>
              {t("subject")}
              <select value={subject} onChange={(e) => setSubject(e.target.value as SubjectId)}>
                {(Object.keys(sample.subjects) as SubjectId[]).map((s) => <option key={s} value={s}>{sample.subjects[s][lang]}</option>)}
              </select>
            </label>
            <label>
              {t("chapter")}
              <input className="field" value={chapter} onChange={(e) => setChapter(e.target.value)} inputMode="numeric" />
            </label>
          </div>
          <fieldset style={{ border: 0, padding: 0, margin: 0 }}>
            <legend style={{ fontWeight: 600, marginBottom: 6 }}>{t("urgency")}</legend>
            <div className="seg">
              <button type="button" aria-pressed={urgency === "tonight"} onClick={() => setUrgency("tonight")}>{t("tonight")}</button>
              <button type="button" aria-pressed={urgency === "week"} onClick={() => setUrgency("week")}>{t("thisWeek")}</button>
            </div>
          </fieldset>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn" type="submit" style={{ flex: 1 }} disabled={!question.trim()}>{t("post")}</button>
            <button className="btn btn-ghost" type="button" onClick={onClose}>{t("cancel")}</button>
          </div>
        </form>
      </div>
    </div>
  );
}
