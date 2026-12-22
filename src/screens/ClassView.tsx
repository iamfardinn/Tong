import { Link } from "react-router-dom";
import { classLabel, useLang } from "../i18n";
import { useStore, sample } from "../data/store";
import { OfflineBanner, TopBar } from "../components/TopBar";
import { PageHead } from "../components/PageHead";
import { unverified } from "../data/syllabus";
import { Empty } from "../components/Empty";

const isBn = (s: string) => /[\u0980-\u09FF]/.test(s);

// Teacher's class view (spec §3.6): aggregated counts only, approvals, open requests.
export default function ClassView() {
  const { t, lang, num } = useLang();
  const { me, notes, help, userById, approveNote } = useStore();
  if (me?.role !== "teacher")
    return (
      <main className="page-pad">
        <TopBar />
        <Empty>{lang === "bn" ? "এই পাতা শুধু শিক্ষকদের জন্য।" : "This page is for teachers."}</Empty>
      </main>
    );

  const week = [...sample.weekQuestions].sort((a, b) => b.help + b.ai - (a.help + a.ai));
  const max = Math.max(...week.map((w) => w.help + w.ai));
  const pending = notes.filter((n) => n.schoolId === me.schoolId && n.pending);
  const open = help.filter((h) => h.status === "open" && userById(h.authorId)?.schoolId === me.schoolId);

  return (
    <main className="page-pad">
      <TopBar />
      <OfflineBanner />
      <PageHead kanji="教室" title={t("classTitle")}><p>{classLabel(me.className, lang)}</p></PageHead>

      <h2 className="section-title">{t("classWeek")}</h2>
      <p className="byline" style={{ margin: "-4px 16px 12px", maxWidth: "52ch" }}>{t("classWeekNote")}</p>
      <ol className="bars">
        {week.map((w) => {
          const total = w.help + w.ai;
          return (
            <li key={w.subject + w.chapter}>
              <span className="bar-label">{sample.subjects[w.subject][lang]}, {t("chapter")} {num(w.chapter)}</span>
              <span className="bar-track" aria-hidden="true">
                <span className="bar-fill" style={{ width: `${(total / max) * 100}%` }} />
              </span>
              <span className="bar-num">{num(total)} <small>{t("questions")}</small></span>
            </li>
          );
        })}
      </ol>

      <h2 className="section-title">{t("approvals")}</h2>
      {pending.length === 0 ? (
        <Empty>{t("noApprovals")}</Empty>
      ) : (
        <ul className="list">
          {pending.map((n) => (
            <li key={n.id} className="row note-row">
              <span className={`thumb thumb-${n.kind}`} aria-hidden="true"><span>{num(n.pages)}</span></span>
              <span className="main">
                <span className="kicker">{sample.subjects[n.subject][lang]}, {t("chapter")} {num(n.chapter)}</span>
                <Link to={`/notes/${n.id}`} className="title" style={{ display: "block" }} lang={isBn(n.title) ? "bn" : "en"}>{n.title}</Link>
                <span className="byline">{userById(n.authorId)?.name}</span>
                <span className="tags">
                  <button className="btn" style={{ minHeight: 38, padding: "4px 14px" }} onClick={() => approveNote(n.id)}>{t("approve")}</button>
                </span>
              </span>
            </li>
          ))}
        </ul>
      )}

      <h2 className="section-title">{t("openInClass")}</h2>
      {open.length === 0 ? (
        <Empty>{t("noHelp")}</Empty>
      ) : (
        <ul className="list">
          {open.map((h) => (
            <li key={h.id}>
              <Link to="/help" className="row" style={{ flexDirection: "column", alignItems: "stretch" }}>
                <span className="kicker">{sample.subjects[h.subject][lang]}, {t("chapter")} {num(h.chapter)}</span>
                <span lang={isBn(h.question) ? "bn" : undefined} style={{ fontWeight: 600 }}>{h.question}</span>
                <span className="byline">{userById(h.authorId)?.name}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      <h2 className="section-title">{lang === "bn" ? "যাচাই করার অধ্যায়" : "Chapters to check"}</h2>
      <p className="hint" style={{ margin: "0 16px 8px" }}>{lang === "bn" ? "এই অধ্যায়গুলোর নাম চলতি এনসিটিবি বইয়ের সাথে মিলিয়ে দেখুন। ভুল পেলে অ্যাডমিনকে জানান।" : "Please match these chapter names against the current NCTB book and tell the admin about anything wrong."}</p>
      <ul className="list to-check">
        {unverified().map(({ subject, chapter }) => (
          <li key={chapter.id} className="row"><b>{subject.name[lang]}</b> · {chapter.n}. {chapter.name[lang]}</li>
        ))}
      </ul>
    </main>
  );
}
