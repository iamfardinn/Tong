import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import { dayKey, levelOf, quizPool } from "../data/practice";
import { useClassLabel } from "../components/ClassPicker";
import { OfflineBanner, TopBar } from "../components/TopBar";
import { Kanji, PageHead } from "../components/PageHead";
import { BloomTree } from "../components/BloomTree";
import { TodayStrip } from "../components/Today";

export default function Practice() {
  const { t, lang, num } = useLang();
  const { cards, days, goalMin, tasks, exams, focus, help, me, classExams, feePlans, myChats, homework, submissions } = useStore();
  const ymdToday = (() => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; })();
  const hwTodo = homework.filter((h) => myChats.some((c) => c.id === h.chatId) && (!h.due || h.due >= ymdToday) && !submissions.some((x) => x.homeworkId === h.id && x.studentId === me?.id)).length;
  const hasHw = homework.some((h) => myChats.some((c) => c.id === h.chatId));
  const newResults = classExams.filter((e) => e.sentAt && me && e.marks[me.id]).length;
  const hasFees = feePlans.some((p) => myChats.some((c) => c.id === p.chatId));
  const classLabel = useClassLabel();
  const level = me?.classLevel;
  const pool = quizPool(level);
  const bn = lang === "bn";
  const today = dayKey();
  const due = cards.filter((c) => c.due <= today && (!level || levelOf(c) === level)).length;
  const left = tasks.filter((x) => !x.done).length;
  const upcoming = exams.filter((e) => e.date >= today).length;

  const stuck = help.filter((h) => h.status === "open" && (!level || levelOf(h) === level)).length;

  const doors = [
    { to: "focus", kanji: "集中", title: t("focusTitle"), sub: focus ? (bn ? "এখন চলছে" : "Running now") : bn ? "টাইমার দিয়ে মন দিয়ে পড়ো" : "Study with a timer, one block at a time" },
    { to: "cards", kanji: "暗記", title: t("cardsTitle"), sub: due ? (bn ? `আজ ${num(due)}টি কার্ড দেখার আছে` : `${due} to review today`) : bn ? "আজকের সব কার্ড শেষ" : "All done for today" },
    { to: "quiz", kanji: "試験", title: t("quizTitle"), sub: bn ? `ব্যাখ্যাসহ ${num(pool.length)}টি প্রশ্ন` : `${pool.length} questions, each explained` },
    { to: "plan", kanji: "計画", title: t("planTitle"), sub: bn ? `${num(left)}টি কাজ, ${num(upcoming)}টি পরীক্ষা` : `${left} to do, ${upcoming} ${upcoming === 1 ? "exam" : "exams"}` },
    { to: "/help", kanji: "質問", title: t("helpTitle"), sub: bn ? `${num(stuck)}টি প্রশ্নের উত্তর দরকার` : `${stuck} ${stuck === 1 ? "question needs" : "questions need"} an answer` },
  ];

  return (
    <main className="page-pad">
      <TopBar />
      <OfflineBanner />
      <PageHead kanji="練習" title={t("navPractice")}><p>{t("practiceSub")}</p></PageHead>
      <TodayStrip />
      <div className="practice">
        <Link to="/practice/syllabus" className="syllabus-card">
          <span className="kanji" aria-hidden="true">帳面</span>
          <span>
            <strong>{bn ? "আমার ক্লাস ও সিলেবাস" : "My class & syllabus"}</strong>
            {level ? classLabel(level, me?.group) : bn ? "ক্লাস বেছে নাও, তারপর অধ্যায় ধরে পড়ো" : "Pick your class, then study chapter by chapter"}
            <small>{bn ? "এনসিটিবি অধ্যায় · বহুনির্বাচনি · সৃজনশীল · সংক্ষিপ্ত · শূন্যস্থান · সত্য/মিথ্যা" : "NCTB chapters · MCQ · creative · short · fill in · true/false"}</small>
          </span>
        </Link>
        {hasHw && (
          <Link to="/practice/homework" className="results-card">
            <span aria-hidden="true">📒</span>
            <span><strong>{bn ? "বাড়ির কাজ" : "Homework"}</strong>
              <small>{hwTodo ? (bn ? `${num(hwTodo)}টি জমা দিতে হবে` : `${hwTodo} to hand in`) : bn ? "সব জমা দেওয়া হয়েছে ✓" : "All handed in ✓"}</small></span>
            <span aria-hidden="true">›</span>
          </Link>
        )}
        {(newResults > 0 || hasFees) && (
          <Link to="/practice/results" className="results-card">
            <span aria-hidden="true">📝</span>
            <span><strong>{bn ? "আমার ফলাফল ও বেতন" : "My results & fees"}</strong>
              <small>{newResults ? (bn ? `${num(newResults)}টি পরীক্ষার ফল এসেছে` : `${newResults} exam result${newResults > 1 ? "s" : ""}`) : bn ? "বেতনের হিসাব" : "Your fee record"}</small></span>
            <span aria-hidden="true">›</span>
          </Link>
        )}
        <section className="tree-card">
          <BloomTree progress={(days[today]?.min ?? 0) / goalMin} />
          <p>{bn ? `আজ ${num(days[today]?.min ?? 0)} মিনিট পড়েছ। ${num(goalMin)} মিনিটে গাছ ফুলে ভরে যাবে।` : `${days[today]?.min ?? 0} min of focus today. The tree is in full bloom at ${goalMin}.`}</p>
        </section>
        <div className="doors">
          {doors.map((d) => (
            <Link key={d.to} to={d.to.startsWith("/") ? d.to : `/practice/${d.to}`} className="door">
              <Kanji>{d.kanji}</Kanji>
              <span><strong>{d.title}</strong>{d.sub}</span>
            </Link>
          ))}
        </div>
      </div>
    </main>
  );
}
