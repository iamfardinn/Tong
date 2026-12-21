import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { sample, useStore } from "../data/store";
import { dayKey, daysUntil } from "../data/practice";
import type { SubjectId } from "../data/types";
import { TopBar } from "../components/TopBar";
import { PageHead } from "../components/PageHead";
import { SubjectPicker } from "../components/SubjectPicker";
import garden from "../assets/garden.webp";

export default function Planner() {
  const { t, lang, num } = useLang();
  const { tasks, exams, addTask, toggleTask, removeTask, addExam, removeExam } = useStore();
  const bn = lang === "bn";
  const today = dayKey();
  const [exam, setExam] = useState("");
  const [examDate, setExamDate] = useState("");
  const [text, setText] = useState("");
  const [subject, setSubject] = useState<SubjectId>("math");
  const [due, setDue] = useState(today);

  const when = (k: string) => {
    const d = daysUntil(k);
    if (d === 0) return bn ? "আজ" : "Today";
    if (d === 1) return bn ? "আগামীকাল" : "Tomorrow";
    if (d < 0) return bn ? `${num(-d)} দিন আগে ছিল` : `${-d} ${d === -1 ? "day" : "days"} late`;
    return bn ? `${num(d)} দিন পর` : `In ${d} days`;
  };
  const list = [...tasks].sort((a, b) => Number(a.done) - Number(b.done) || a.due.localeCompare(b.due));
  const ahead = exams.filter((e) => e.date >= today).sort((a, b) => a.date.localeCompare(b.date));

  function saveExam(e: FormEvent) {
    e.preventDefault();
    if (!exam.trim() || !examDate) return;
    addExam({ name: exam.trim(), date: examDate });
    setExam("");
    setExamDate("");
  }
  function saveTask(e: FormEvent) {
    e.preventDefault();
    if (!text.trim() || !due) return;
    addTask({ text: text.trim(), subject, due });
    setText("");
  }

  return (
    <main className="page-pad">
      <TopBar />
      <PageHead no="06" kanji="計画" title={t("planTitle")} scene={garden}>
        <Link to="/practice" className="crumb">‹ {t("navPractice")}</Link>
      </PageHead>

      <div className="plan">
        <section>
          <h2 className="section-title">{bn ? "বাড়ির কাজ" : "Homework"}</h2>
          <form className="form" onSubmit={saveTask}>
            <label>{bn ? "কী করতে হবে?" : "What do you need to do?"}<input className="field" value={text} onChange={(e) => setText(e.target.value)} placeholder={bn ? "যেমন: অনুশীলনী ৪.২" : "e.g. Exercise 4.2"} /></label>
            <div className="two">
              <SubjectPicker value={subject} onChange={setSubject} />
              <label>{bn ? "কবে জমা" : "Due"}<input className="field" type="date" value={due} min={today} onChange={(e) => setDue(e.target.value)} /></label>
            </div>
            <button className="btn" disabled={!text.trim() || !due}>{bn ? "যোগ করো" : "Add homework"}</button>
          </form>
          <ul className="list">
            {list.map((x) => (
              <li key={x.id} className={`row task${x.done ? " done" : ""}`}>
                <label>
                  <input type="checkbox" checked={x.done} onChange={() => toggleTask(x.id)} />
                  <span className="main">
                    <span className="title">{x.text}</span>
                    <span className="byline">{sample.subjects[x.subject][lang]}{!x.done && <> · <b className={x.due < today ? "late" : undefined}>{when(x.due)}</b></>}</span>
                  </span>
                </label>
                <button className="del" onClick={() => removeTask(x.id)} aria-label={`${bn ? "মুছো" : "Delete"}: ${x.text}`}>×</button>
              </li>
            ))}
          </ul>
        </section>

        <section>
          <h2 className="section-title">{bn ? "পরীক্ষা" : "Exams"}</h2>
          <form className="form" onSubmit={saveExam}>
            <label>{bn ? "পরীক্ষার নাম" : "Exam name"}<input className="field" value={exam} onChange={(e) => setExam(e.target.value)} placeholder={bn ? "যেমন: পদার্থবিজ্ঞান ১ম পত্র" : "e.g. Physics half-yearly"} /></label>
            <label>{bn ? "তারিখ" : "Date"}<input className="field" type="date" value={examDate} min={today} onChange={(e) => setExamDate(e.target.value)} /></label>
            <button className="btn" disabled={!exam.trim() || !examDate}>{bn ? "যোগ করো" : "Add exam"}</button>
          </form>
          <ul className="list">
            {ahead.map((e) => (
              <li key={e.id} className="row exam">
                <span className="exam-days">{num(daysUntil(e.date))}<small>{bn ? "দিন" : daysUntil(e.date) === 1 ? "day" : "days"}</small></span>
                <span className="main"><span className="title">{e.name}</span><span className="byline">{when(e.date)}</span></span>
                <button className="del" onClick={() => removeExam(e.id)} aria-label={`${bn ? "মুছো" : "Delete"}: ${e.name}`}>×</button>
              </li>
            ))}
          </ul>
        </section>
      </div>
    </main>
  );
}
