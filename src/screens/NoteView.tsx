import { Link, useNavigate, useParams } from "react-router-dom";
import { useLang } from "../i18n";
import { useStore, sample } from "../data/store";
import { Empty } from "../components/Empty";
import { Sheet } from "../components/Sheet";
import { ChatPic } from "../components/Avatar";
import { useState } from "react";

const isBn = (s: string) => /[\u0980-\u09FF]/.test(s);

export default function NoteView() {
  const { id } = useParams();
  const { t, lang, num } = useLang();
  const { notes, me, userById, helpfulIds, savedIds, toggleHelpful, toggleSaved, verifyNote, myChats, send } = useStore();
  const [sharing, setSharing] = useState(false);
  const navigate = useNavigate();
  const n = notes.find((x) => x.id === id);

  if (!n)
    return (
      <main className="page-pad">
        <Empty action={<Link to="/notes" className="btn btn-ghost">{t("backToNotes")}</Link>}>{t("noNote")}</Empty>
      </main>
    );

  const author = userById(n.authorId);
  const verifier = n.verifiedBy ? userById(n.verifiedBy) : undefined;
  const school = sample.schools.find((s) => s.id === n.schoolId);
  const helpful = helpfulIds.includes(n.id);
  const saved = savedIds.includes(n.id);
  const teacherHere = me?.role === "teacher" && me.schoolId === n.schoolId;

  return (
    <main>
      <header className="chat-head">
        <Link to="/notes" className="back" aria-label={t("backToNotes")}>‹</Link>
        <div style={{ minWidth: 0 }}>
          <span className="kicker">{sample.subjects[n.subject][lang]}, {t("chapter")} {num(n.chapter)}</span>
          <h1 lang={isBn(n.title) ? "bn" : "en"}>{n.title}</h1>
        </div>
      </header>

      <div className="note-meta">
        <span className="byline">{author?.name}, {school?.name[lang]}</span>
        <span className="tags">
          {n.verifiedBy && <span className="tag tag-solid">{t("verified")}{verifier ? `: ${verifier.name}` : ""}</span>}
          {n.pending && <span className="tag tag-rust">{t("pendingApproval")}</span>}
          <span className="count">{num(n.helpful)} {t("helpful")}</span>
        </span>
      </div>

      {/* pages: typed text on ruled paper, or photo placeholders */}
      <div className="pages">
        {n.kind === "typed" && n.body ? (
          <article className="page page-typed" lang={isBn(n.body) ? "bn" : "en"}>{n.body}</article>
        ) : (
          Array.from({ length: n.pages }, (_, i) => (
            <figure className="page page-photo" key={i}>
              <figcaption>{t("photoPage")} {num(i + 1)}</figcaption>
            </figure>
          ))
        )}
        {n.kind === "photo" && <p className="demo-note" style={{ margin: 0 }}>{t("photoDemo")}</p>}
      </div>

      <div className="note-actions">
        <button className={helpful ? "btn" : "btn btn-ghost"} aria-pressed={helpful} onClick={() => toggleHelpful(n.id)}>
          {helpful ? t("markedHelpful") : t("markHelpful")}
        </button>
        <button className="btn btn-ghost" aria-pressed={saved} onClick={() => toggleSaved(n.id)}>
          {saved ? t("savedOffline") : t("saveOffline")}
        </button>
        {teacherHere && (
          <button className="btn btn-ghost" onClick={() => verifyNote(n.id)}>
            {n.verifiedBy ? t("unverifyNote") : t("verifyNote")}
          </button>
        )}
        {myChats.length > 0 && <button className="btn btn-block" onClick={() => setSharing(true)}>{lang === "bn" ? "চ্যাটে পাঠাও" : "Send to a chat"}</button>}
        {sharing && (
          <Sheet title={lang === "bn" ? "কোথায় পাঠাবে?" : "Send to"} onClose={() => setSharing(false)}>
            <ul className="people">
              {myChats.map((c) => <li key={c.id}><button className="person" onClick={() => { send(c.id, "", { noteId: n.id }); navigate(`/chats/${c.id}`); }}><ChatPic chat={c} /><b>{c.name}</b></button></li>)}
            </ul>
          </Sheet>
        )}
        <button className="btn btn-ghost btn-block" onClick={() => navigate("/chats/ai", { state: { question: lang === "bn" ? `"${n.title}" নোটটা বুঝিয়ে দাও` : `Explain the note "${n.title}"` } })}>
          {t("askTutorAboutNote")}
        </button>
      </div>
    </main>
  );
}
