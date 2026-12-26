import { useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import type { ClassExam } from "../data/types";
import { ordinal, ranks, resultOf, rollOf, studentsIn } from "../data/teacher";
import { ExportBar } from "../components/ExportBar";
import { BatchPicker, NoBatches, TeacherPage, useBatches } from "../components/TeacherKit";
import { Sheet } from "../components/Sheet";
import { UserPic } from "../components/Avatar";

const PRESETS: { bn: string; en: string; parts: ClassExam["parts"] }[] = [
  { bn: "মোট ১০০", en: "Total 100", parts: [{ name: "Total", full: 100 }] },
  { bn: "সৃজনশীল ৭০ + বহুনির্বাচনি ৩০", en: "Creative 70 + MCQ 30", parts: [{ name: "সৃজনশীল", full: 70 }, { name: "বহুনির্বাচনি", full: 30 }] },
  { bn: "সৃজনশীল ৩৫ + বহুনির্বাচনি ১৫", en: "Creative 35 + MCQ 15", parts: [{ name: "সৃজনশীল", full: 35 }, { name: "বহুনির্বাচনি", full: 15 }] },
  { bn: "মোট ২০ (ক্লাস টেস্ট)", en: "Total 20 (class test)", parts: [{ name: "Total", full: 20 }] },
];
const partName = (n: string, lang: "bn" | "en") => (n === "Total" ? (lang === "bn" ? "মোট" : "Total") : n);

/** List of exams for a batch. */
export default function Marks() {
  const { id } = useParams();
  return id ? <ExamSheet id={id} /> : <ExamList />;
}

function ExamList() {
  const { lang, num } = useLang();
  const { classExams, me } = useStore();
  const batches = useBatches();
  const bn = lang === "bn";
  const [batch, setBatch] = useState(batches[0]?.id ?? "");
  const [adding, setAdding] = useState(false);
  const list = classExams.filter((e) => e.chatId === batch && e.teacherId === me?.id).sort((a, b) => b.date.localeCompare(a.date));
  return (
    <TeacherPage title={bn ? "নম্বর ও ফলাফল" : "Marks & results"} sub={bn ? "পরীক্ষা বানান, নম্বর লিখুন। মোট, গ্রেড আর মেধাক্রম অ্যাপ নিজে বের করবে।" : "Make an exam and type the marks. Totals, grades and ranks are worked out for you."}>
      {!batches.length ? <NoBatches /> : (
        <>
          <BatchPicker value={batch} onChange={setBatch} />
          <button className="btn tk-big tk-primary" onClick={() => setAdding(true)}>+ {bn ? "নতুন পরীক্ষা" : "New exam"}</button>
          {list.length ? (
            <ul className="tk-list">
              {list.map((e) => {
                const entered = Object.values(e.marks).filter((m) => m.some((x) => typeof x === "number")).length;
                return (
                  <li key={e.id}>
                    <Link to={`/work/marks/${e.id}`} className="tk-row">
                      <span><b>{e.title}</b><small>{num(e.date.split("-").reverse().join("/"))} · {e.parts.map((p) => `${partName(p.name, lang)} ${num(p.full)}`).join(" + ")}</small></span>
                      <span className={e.sentAt ? "tk-pill done" : "tk-pill"}>{e.sentAt ? (bn ? "✓ ফল পাঠানো হয়েছে" : "✓ Results sent") : bn ? `${num(entered)} জনের নম্বর` : `${entered} marked`}</span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          ) : <p className="tk-none">{bn ? "এই ব্যাচে এখনো কোনো পরীক্ষা নেই।" : "No exams in this batch yet."}</p>}
          {adding && <ExamForm batch={batch} onClose={() => setAdding(false)} />}
        </>
      )}
    </TeacherPage>
  );
}

function ExamForm({ batch, exam, onClose }: { batch: string; exam?: ClassExam; onClose: () => void }) {
  const { lang, num } = useLang();
  const { saveExam } = useStore();
  const navigate = useNavigate();
  const bn = lang === "bn";
  const [title, setTitle] = useState(exam?.title ?? "");
  const [date, setDate] = useState(exam?.date ?? new Date().toISOString().slice(0, 10));
  const [parts, setParts] = useState<ClassExam["parts"]>(exam?.parts ?? PRESETS[1].parts);
  const ok = title.trim() && parts.length && parts.every((p) => p.name.trim() && p.full > 0);
  return (
    <Sheet title={exam ? (bn ? "পরীক্ষা বদলান" : "Change exam") : bn ? "নতুন পরীক্ষা" : "New exam"} onClose={onClose}>
      <form className="form tk-form" onSubmit={(e) => { e.preventDefault(); if (!ok) return; const id = saveExam({ id: exam?.id, chatId: exam?.chatId ?? batch, title: title.trim(), date, parts }); onClose(); if (id && !exam) navigate(`/work/marks/${id}`); }}>
        <label>{bn ? "পরীক্ষার নাম" : "Exam name"}<input className="field" value={title} onChange={(e) => setTitle(e.target.value)} placeholder={bn ? "যেমন: মাসিক পরীক্ষা — পদার্থ" : "e.g. Monthly exam — Physics"} maxLength={100} autoFocus /></label>
        <label>{bn ? "তারিখ" : "Date"}<input className="field" type="date" value={date} onChange={(e) => setDate(e.target.value)} /></label>
        <span className="tk-label">{bn ? "নম্বর কীভাবে ভাগ?" : "How are the marks split?"}</span>
        <div className="tk-chips">
          {PRESETS.map((p) => <button type="button" key={p.en} aria-pressed={JSON.stringify(p.parts) === JSON.stringify(parts)} onClick={() => setParts(p.parts)}>{p[lang]}</button>)}
        </div>
        {parts.map((p, i) => (
          <div key={i} className="tk-part">
            <input className="field" value={partName(p.name, lang)} aria-label={bn ? "অংশের নাম" : "Part name"} onChange={(e) => setParts(parts.map((x, k) => (k === i ? { ...x, name: e.target.value } : x)))} />
            <input className="field tk-num" type="number" inputMode="numeric" min={1} max={1000} value={p.full} aria-label={bn ? "পূর্ণমান" : "Full marks"} onChange={(e) => setParts(parts.map((x, k) => (k === i ? { ...x, full: Number(e.target.value) } : x)))} />
            {parts.length > 1 && <button type="button" className="linkish" onClick={() => setParts(parts.filter((_, k) => k !== i))}>{bn ? "সরান" : "Remove"}</button>}
          </div>
        ))}
        <button type="button" className="btn btn-ghost" onClick={() => setParts([...parts, { name: bn ? "ব্যবহারিক" : "Practical", full: 25 }])}>+ {bn ? "আরেকটা অংশ" : "Add a part"}</button>
        <p className="hint" style={{ margin: 0 }}>{bn ? `পূর্ণমান: ${num(parts.reduce((a, p) => a + (p.full || 0), 0))}` : `Full marks: ${parts.reduce((a, p) => a + (p.full || 0), 0)}`}</p>
        <button className="btn btn-block tk-big" disabled={!ok}>{exam ? (bn ? "সেভ করুন" : "Save") : bn ? "পরীক্ষা বানান" : "Create exam"}</button>
      </form>
    </Sheet>
  );
}

function ExamSheet({ id }: { id: string }) {
  const { lang, num } = useLang();
  const { classExams, myChats, userById, setMark, sendResults, deleteExam, rolls } = useStore();
  const navigate = useNavigate();
  const bn = lang === "bn";
  const [editing, setEditing] = useState(false);
  const [sure, setSure] = useState<"" | "send" | "delete">("");
  const exam = classExams.find((e) => e.id === id);
  if (!exam) return <TeacherPage title={bn ? "পরীক্ষা পাওয়া যায়নি" : "Exam not found"}><Link to="/work/marks" className="btn tk-big">{bn ? "সব পরীক্ষা" : "All exams"}</Link></TeacherPage>;
  const batch = myChats.find((c) => c.id === exam.chatId);
  const students = studentsIn(batch, userById, rolls);
  const rk = ranks(exam, students.map((s) => s.id));
  const results = students.map((s) => resultOf(exam, s.id)).filter((r) => r.complete);
  const avg = results.length ? Math.round(results.reduce((a, r) => a + r.total!, 0) / results.length) : 0;
  const top = results.length ? Math.max(...results.map((r) => r.total!)) : 0;
  const passed = results.filter((r) => r.grade !== "F").length;
  const full = exam.parts.reduce((a, p) => a + p.full, 0);
  const missing = students.filter((s) => !resultOf(exam, s.id).complete).length;

  return (
    <TeacherPage title={exam.title} sub={`${batch?.name ?? ""} · ${num(exam.date.split("-").reverse().join("/"))} · ${bn ? "পূর্ণমান" : "Full marks"} ${num(full)}`}>
      <Link to="/work/marks" className="tk-back inline">‹ {bn ? "সব পরীক্ষা" : "All exams"}</Link>
      <div className="tk-sum">
        <span><small>{bn ? "গড়" : "Average"}</small><b>{num(avg)}</b></span>
        <span><small>{bn ? "সর্বোচ্চ" : "Highest"}</small><b>{num(top)}</b></span>
        <span><small>{bn ? "পাস" : "Passed"}</small><b>{num(passed)}/{num(results.length)}</b></span>
      </div>
      <p className="tk-hint">{bn ? "প্রতিটি ঘরে নম্বর লিখুন। নিজে থেকেই সেভ হয়।" : "Type the marks in each box. They save by themselves."}</p>
      <ul className="tk-marks">
        {students.map((s) => {
          const r = resultOf(exam, s.id);
          const row = exam.marks[s.id] ?? [];
          return (
            <li key={s.id} className={r.complete ? "tk-mrow" : "tk-mrow todo"}>
              <span className="tk-who"><UserPic user={s} /><b>{rollOf(rolls, exam.chatId, s.id) ? `${num(rollOf(rolls, exam.chatId, s.id)!)}. ` : ""}{s.name}</b>{rk[s.id] && <small>{bn ? `মেধাক্রম ${ordinal(rk[s.id], "bn", num)}` : `${ordinal(rk[s.id], "en", num)} place`}</small>}</span>
              <span className="tk-inputs">
                {exam.parts.map((p, i) => (
                  <label key={i} className="tk-mark">
                    <small>{partName(p.name, lang)} ({num(p.full)})</small>
                    <input className="field tk-num" type="number" inputMode="decimal" min={0} max={p.full} step="0.5" value={row[i] ?? ""} aria-label={`${s.name} ${partName(p.name, lang)}`}
                      onChange={(e) => { const v = e.target.value === "" ? null : Math.max(0, Math.min(p.full, Number(e.target.value))); setMark(exam.id, s.id, i, v); }} />
                  </label>
                ))}
              </span>
              <span className={`tk-grade g-${r.grade.replace("+", "p").replace("-", "m")}`}>
                <b>{r.total === null ? "—" : num(r.total)}</b>
                <small>{r.total === null ? (bn ? "নম্বর দিন" : "No marks") : !r.complete ? (bn ? "অসম্পূর্ণ" : "Incomplete") : `${r.grade} · ${num(r.gpa!.toFixed(2))}`}</small>
              </span>
            </li>
          );
        })}
      </ul>
      {!students.length && <p className="tk-none">{bn ? "এই ব্যাচে কোনো শিক্ষার্থী নেই।" : "There are no students in this batch."}</p>}

      <ExportBar
        title={`${exam.title} — ${batch?.name ?? ""}`} subtitle={`${exam.date.split("-").reverse().join("/")} · ${bn ? "পূর্ণমান" : "Full marks"} ${full}`} file={`result-${exam.title}`}
        header={[bn ? "রোল" : "Roll", bn ? "নাম" : "Name", ...exam.parts.map((p) => `${partName(p.name, lang)} (${p.full})`), bn ? "মোট" : "Total", bn ? "গ্রেড" : "Grade", "GPA", bn ? "মেধাক্রম" : "Rank"]}
        rows={students.map((s) => { const r = resultOf(exam, s.id); const row = exam.marks[s.id] ?? []; return [rollOf(rolls, exam.chatId, s.id) ?? "", s.name, ...exam.parts.map((_, i) => row[i] ?? ""), r.total ?? "", r.complete ? r.grade : "", r.complete && r.gpa !== null ? r.gpa.toFixed(2) : "", rk[s.id] ?? ""]; })}
      />
      <div className="tk-actions">
        {exam.sentAt ? (
          <p className="tk-ok">✓ {bn ? "ফল পাঠানো হয়েছে। প্রত্যেকে শুধু নিজের ফল দেখে। নম্বর বদলালে তারাও নতুনটা দেখবে।" : "Results sent. Each student sees only their own. If you change a mark, they see the new one."}</p>
        ) : sure === "send" ? (
          <div className="tk-confirm">
            <p>{missing ? (bn ? `${num(missing)} জনের নম্বর এখনো পুরো দেওয়া হয়নি। তবুও পাঠাবেন?` : `${missing} student${missing > 1 ? "s have" : " has"} missing marks. Send anyway?`) : bn ? "প্রত্যেক শিক্ষার্থী শুধু নিজের নম্বর আর গ্রেড দেখবে। পাঠাবেন?" : "Each student will see only their own marks and grade. Send now?"}</p>
            <button className="btn tk-big tk-primary" onClick={() => { sendResults(exam.id); setSure(""); }}>{bn ? "হ্যাঁ, পাঠান" : "Yes, send"}</button>
            <button className="btn btn-ghost tk-big" onClick={() => setSure("")}>{bn ? "না" : "No"}</button>
          </div>
        ) : (
          <button className="btn tk-big tk-primary" disabled={!results.length} onClick={() => setSure("send")}>{bn ? "শিক্ষার্থীদের ফল পাঠান" : "Send results to students"}</button>
        )}
        <button className="btn btn-ghost tk-big" onClick={() => setEditing(true)}>{bn ? "নাম, তারিখ বা পূর্ণমান বদলান" : "Change name, date or marks split"}</button>
        {sure === "delete" ? (
          <div className="tk-confirm">
            <p>{bn ? "পরীক্ষা আর সব নম্বর মুছে যাবে। নিশ্চিত?" : "The exam and all its marks will be deleted. Are you sure?"}</p>
            <button className="btn tk-big danger-fill" onClick={() => { deleteExam(exam.id); navigate("/work/marks"); }}>{bn ? "হ্যাঁ, মুছুন" : "Yes, delete"}</button>
            <button className="btn btn-ghost tk-big" onClick={() => setSure("")}>{bn ? "না" : "No"}</button>
          </div>
        ) : <button className="linkish tk-del" onClick={() => setSure("delete")}>{bn ? "পরীক্ষা মুছুন" : "Delete exam"}</button>}
      </div>
      {editing && <ExamForm batch={exam.chatId} exam={exam} onClose={() => setEditing(false)} />}
    </TeacherPage>
  );
}
