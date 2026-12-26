import { Link } from "react-router-dom";
import { classLabel, useLang } from "../i18n";
import { IS_LIVE, useStore, sample } from "../data/store";
import { monthKey, resultOf, studentsIn, batchesOf } from "../data/teacher";
import { taka } from "../components/TeacherKit";
import { OfflineBanner, TopBar } from "../components/TopBar";
import { PageHead } from "../components/PageHead";
import { Empty } from "../components/Empty";

const isBn = (s: string) => /[\u0980-\u09FF]/.test(s);

// Teacher's class view (spec §3.6): aggregated counts only, approvals, open requests.
export default function ClassView() {
  const { t, lang, num } = useLang();
  const { me, notes, help, userById, approveNote, myChats, classExams, feePlans, feePayments, rolls } = useStore();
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
      <PageHead kanji="教室" title={t("classTitle")}><p>{IS_LIVE ? (lang === "bn" ? "আপনার ব্যাচগুলোর এক নজরে হিসাব" : "Your batches at a glance") : classLabel(me.className, lang)}</p></PageHead>

      <h2 className="section-title">{lang === "bn" ? "আমার ব্যাচ" : "My batches"}</h2>
      {(() => {
        const batches = batchesOf(me, myChats);
        if (!batches.length) return <Empty>{lang === "bn" ? "এখনো কোনো ব্যাচ নেই। চ্যাট → + → নতুন গ্রুপ → কোচিং / ব্যাচ।" : "No batches yet. Chats → + → New group → Coaching / batch."}</Empty>;
        const month = monthKey();
        return (
          <ul className="tk-list class-batches">
            {batches.map((b) => {
              const students = studentsIn(b, userById, rolls);
              const last = classExams.filter((e) => e.chatId === b.id && e.teacherId === me.id).sort((x, y) => y.date.localeCompare(x.date))[0];
              const done = last ? students.map((s) => resultOf(last, s.id)).filter((r) => r.complete) : [];
              const avg = done.length ? Math.round(done.reduce((a, r) => a + (r.percent ?? 0), 0) / done.length) : null;
              const plan = feePlans.find((p) => p.chatId === b.id);
              const due = plan ? students.filter((s) => !feePayments.some((p) => p.chatId === b.id && p.studentId === s.id && p.month === month)).length : 0;
              return (
                <li key={b.id}>
                  <Link to={`/chats/${b.id}`} className="tk-row">
                    <span><b>{b.name}</b><small>{lang === "bn" ? `${num(students.length)} জন শিক্ষার্থী` : `${students.length} student${students.length === 1 ? "" : "s"}`}</small></span>
                    <span className="class-stats">
                      {last && <small>{last.title}: {avg === null ? (lang === "bn" ? "নম্বর বাকি" : "not marked") : `${lang === "bn" ? "গড়" : "avg"} ${num(avg)}%`}</small>}
                      {plan && <small className={due ? "due" : undefined}>{due ? (lang === "bn" ? `বেতন বাকি: ${num(due)} জন (${taka(due * plan.amount, num)})` : `Fees due: ${due} (${taka(due * plan.amount, String)})`) : lang === "bn" ? "এই মাসের বেতন সবার দেওয়া" : "Everyone paid this month"}</small>}
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        );
      })()}

      {!IS_LIVE && <>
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

      </>}
      {!IS_LIVE && <>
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
      </>}
    </main>
  );
}
