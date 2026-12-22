import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useBi, useLang } from "../i18n";
import { useStore } from "../data/store";
import { CLASSES, GROUPS, hasGroups, subjectOf, subjectsFor, chapterOf } from "../data/syllabus";
import { FORMATS, bankFor, type QFormat } from "../data/bank";
import { TopBar } from "../components/TopBar";
import { PageHead } from "../components/PageHead";
import { BankQuestionCard } from "../components/BankQuestion";
import { useClassLabel } from "../components/ClassPicker";

/**
 * My class & syllabus: subjects for my class and group → chapters (NCTB) → questions
 * in every exam format. "Other classes" lets anyone browse the rest on purpose.
 */
export default function Syllabus() {
  const { subject: subjectId, chapter: chapterId } = useParams();
  const { lang, num } = useLang();
  const tx = useBi();
  const { me } = useStore();
  const bn = lang === "bn";
  const label = useClassLabel();
  const [browse, setBrowse] = useState<{ classLevel: string; group: string } | null>(null);
  const [format, setFormat] = useState<QFormat | "all">("all");
  const cls = browse ?? { classLevel: me?.classLevel ?? "", group: me?.group ?? "" };
  const subject = subjectOf(subjectId);
  const chapter = chapterOf(subjectId, chapterId);

  const notChecked = <span className="badge-check" title={bn ? "এই অধ্যায়ের নাম শিক্ষকের যাচাই বাকি" : "A teacher still has to check this chapter name"}>{bn ? "যাচাই বাকি" : "To check"}</span>;
  const count = (f: Parameters<typeof bankFor>[0]) => bankFor(f).length;

  // ---------- one chapter (or a whole subject): its questions ----------
  if (subject && (chapter || chapterId === "all")) {
    const list = bankFor({ subject: subject.id, chapter: chapter?.id });
    const shown = format === "all" ? list : list.filter((q) => q.format === format);
    return (
      <main className="page-pad syllabus">
        <TopBar />
        <PageHead kanji="帳面" title={chapter ? `${num(chapter.n)}. ${tx(chapter.name)}` : tx(subject.name)}>
          <Link to={`/practice/syllabus/${subject.id}`} className="crumb">‹ {tx(subject.name)}</Link>
          {chapter && !chapter.verified && notChecked}
        </PageHead>
        <div className="chips-row format-tabs" role="tablist">
          <button role="tab" aria-selected={format === "all"} onClick={() => setFormat("all")}>{bn ? "সব" : "All"} · {num(list.length)}</button>
          {FORMATS.map((f) => {
            const n = list.filter((q) => q.format === f.id).length;
            return n ? <button key={f.id} role="tab" aria-selected={format === f.id} onClick={() => setFormat(f.id)}>{tx(f.label)} · {num(n)}</button> : null;
          })}
        </div>
        {shown.length ? (
          <div className="bq-list">{shown.map((q, i) => <BankQuestionCard key={q.id} q={q} n={i + 1} />)}</div>
        ) : (
          <p className="rows-none">{bn ? "এই অধ্যায়ের প্রশ্ন এখনো যোগ হয়নি। শীঘ্রই আসছে।" : "No questions for this chapter yet. Coming soon."}</p>
        )}
        <p className="hint bank-note">{bn ? "এগুলো অনুশীলনের প্রশ্ন, বোর্ড পরীক্ষার আসল প্রশ্ন নয়।" : "These are practice questions, not real board exam questions."}</p>
      </main>
    );
  }

  // ---------- one subject: its chapters ----------
  if (subject) {
    return (
      <main className="page-pad syllabus">
        <TopBar />
        <PageHead kanji="帳面" title={tx(subject.name)}>
          <Link to="/practice/syllabus" className="crumb">‹ {bn ? "সিলেবাস" : "Syllabus"}</Link>
          <p>{label(subject.classLevel)}</p>
        </PageHead>
        {subject.chapters.length ? (
          <ul className="list chapter-list">
            {count({ subject: subject.id }) > 0 && (
              <li><Link className="row chapter-row all" to={`/practice/syllabus/${subject.id}/all`}><b>{bn ? "সব অধ্যায়ের প্রশ্ন" : "Questions from every chapter"}</b><span className="q-count">{num(count({ subject: subject.id }))}</span></Link></li>
            )}
            {subject.chapters.map((c) => {
              const n = count({ subject: subject.id, chapter: c.id });
              return (
                <li key={c.id}>
                  <Link className="row chapter-row" to={`/practice/syllabus/${subject.id}/${c.id}`}>
                    <span className="ch-n">{num(c.n)}</span>
                    <span className="ch-name">{tx(c.name)}{!c.verified && notChecked}</span>
                    <span className="q-count">{n ? (bn ? `${num(n)}টি প্রশ্ন` : `${n} q`) : "—"}</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="rows-none">{bn ? "এই বিষয়ের অধ্যায়গুলো এখনো যোগ হয়নি। শিক্ষক চলতি বই দেখে যোগ করবেন।" : "This subject's chapters haven't been added yet. A teacher will add them from the current book."}</p>
        )}
      </main>
    );
  }

  // ---------- my class: its subjects ----------
  const list = subjectsFor(cls.classLevel, cls.group);
  return (
    <main className="page-pad syllabus">
      <TopBar />
      <PageHead kanji="帳面" title={bn ? "সিলেবাস" : "Syllabus"}>
        <Link to="/practice" className="crumb">‹ {bn ? "পড়া" : "Study"}</Link>
        <p>{bn ? "এনসিটিবি বই অনুযায়ী অধ্যায় আর প্রশ্ন।" : "Chapters and questions that follow the NCTB books."}</p>
      </PageHead>

      <div className="class-bar">
        {cls.classLevel ? (
          <p><b>{browse ? (bn ? "দেখছ:" : "Browsing:") : bn ? "তোমার ক্লাস:" : "Your class:"}</b> {label(cls.classLevel, cls.group)}</p>
        ) : (
          <p><b>{bn ? "তোমার ক্লাস বেছে নাও" : "Choose your class"}</b> {bn ? "যাতে শুধু তোমার বিষয়গুলো দেখায়।" : "so you only see your subjects."}</p>
        )}
        <div className="class-bar-actions">
          {!browse && <Link className="btn btn-ghost" to="/profile">{me?.classLevel ? (bn ? "বদলাও" : "Change") : bn ? "ক্লাস বেছে নাও" : "Choose class"}</Link>}
          <label className="browse">
            <span>{bn ? "অন্য ক্লাস দেখো" : "Other classes"}</span>
            <select value={browse ? cls.classLevel : ""} onChange={(e) => setBrowse(e.target.value ? { classLevel: e.target.value, group: hasGroups(e.target.value) ? cls.group || "science" : "" } : null)}>
              <option value="">{bn ? "আমার ক্লাস" : "My class"}</option>
              {CLASSES.map((c) => <option key={c.id} value={c.id}>{tx(c.label)}</option>)}
            </select>
          </label>
          {browse && hasGroups(browse.classLevel) && (
            <label className="browse">
              <span>{bn ? "বিভাগ" : "Group"}</span>
              <select value={browse.group} onChange={(e) => setBrowse({ ...browse, group: e.target.value })}>
                {GROUPS.map((g) => <option key={g.id} value={g.id}>{tx(g.label)}</option>)}
              </select>
            </label>
          )}
        </div>
      </div>

      {list.length ? (
        <ul className="subject-grid">
          {list.map((s) => {
            const n = count({ subject: s.id });
            return (
              <li key={s.id}>
                <Link className="subject-card" to={`/practice/syllabus/${s.id}`}>
                  <b>{tx(s.name)}</b>
                  <small>
                    {s.chapters.length ? (bn ? `${num(s.chapters.length)}টি অধ্যায়` : `${s.chapters.length} chapters`) : bn ? "অধ্যায় আসছে" : "Chapters coming"}
                    {n ? (bn ? ` · ${num(n)}টি প্রশ্ন` : ` · ${n} questions`) : ""}
                  </small>
                </Link>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rows-none">{bn ? "ক্লাস বেছে নিলে বিষয়গুলো এখানে দেখাবে।" : "Pick a class to see its subjects here."}</p>
      )}
    </main>
  );
}
