import { useMemo, useState } from "react";
import { useBi, useLang } from "../i18n";
import { BANK, MULTI_OPTIONS, type BankQuestion, type Creative, type Mcq, type Multi } from "../data/bank";
import { CLASSES, SUBJECTS } from "../data/syllabus";
import { escapeHtml as h, printHtml } from "../data/exporter";
import { TeacherPage } from "../components/TeacherKit";

const LETTERS = ["ক", "খ", "গ", "ঘ"];
const LETTERS_EN = ["a", "b", "c", "d"];
// a small seeded shuffle, so "pick again" gives a new paper but the same paper prints the same
const rng = (seed: number) => () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
function shuffle<T>(xs: T[], r: () => number) { const a = [...xs]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }

/** Question paper maker: pick class, subject and chapters, get a printable সৃজনশীল + MCQ paper and answer key. */
export default function Paper() {
  const { lang, num } = useLang();
  const tx = useBi();
  const bn = lang === "bn";
  const [plang, setPlang] = useState<"bn" | "en">(lang);
  const [level, setLevel] = useState<string>("9-10");
  const subjects = SUBJECTS.filter((s) => s.classLevel === level && BANK.some((q) => q.subject === s.id));
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const subject = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  const chapters = subject ? subject.chapters.filter((c) => BANK.some((q) => q.subject === subject.id && q.chapter === c.id)) : [];
  const [picked, setPicked] = useState<string[]>([]);
  const chosen = picked.length ? picked : chapters.map((c) => c.id);
  const pool = BANK.filter((q) => q.subject === subject?.id && chosen.includes(q.chapter));
  const mcqPool = pool.filter((q): q is Mcq | Multi => q.format === "mcq" || q.format === "multi");
  const cqPool = pool.filter((q): q is Creative => q.format === "creative");
  const [nMcq, setNMcq] = useState(10);
  const [nCq, setNCq] = useState(2);
  const [seed, setSeed] = useState(7);
  const [school, setSchool] = useState("");
  const [examName, setExamName] = useState("");
  const [time, setTime] = useState(bn ? "১ ঘণ্টা" : "1 hour");
  const paper = useMemo(() => {
    const r = rng(seed);
    return { mcq: shuffle(mcqPool, r).slice(0, Math.min(nMcq, mcqPool.length)), cq: shuffle(cqPool, r).slice(0, Math.min(nCq, cqPool.length)), order: mcqPool.map(() => shuffle([0, 1, 2, 3], r)) };
  }, [seed, nMcq, nCq, mcqPool.length, cqPool.length, subject?.id, chosen.join()]); // eslint-disable-line react-hooks/exhaustive-deps
  const T = (b: { bn: string; en: string }) => b[plang];
  const cqMarks = (q: Creative) => q.parts.reduce((a, p) => a + p.marks, 0);
  const full = paper.mcq.length + paper.cq.reduce((a, q) => a + cqMarks(q), 0);
  const L = plang === "bn" ? LETTERS : LETTERS_EN;
  const n = (x: number | string) => (plang === "bn" ? String(x).replace(/\d/g, (d) => "০১২৩৪৫৬৭৮৯"[Number(d)]) : String(x));

  const mcqHtml = (q: Mcq | Multi, i: number, key: boolean) => {
    if (q.format === "mcq") {
      const ord = paper.order[mcqPool.indexOf(q)] ?? [0, 1, 2, 3];
      const opts = ord.map((o) => q.options[o]).filter(Boolean);
      const right = ord.indexOf(0);
      return key ? `<li>${n(i + 1)}. ${L[right]}</li>` : `<li><b>${n(i + 1)}.</b> ${h(T(q.q))}<div class="opts">${opts.map((o, k) => `<span>${L[k]}) ${h(T(o))}</span>`).join("")}</div></li>`;
    }
    return key ? `<li>${n(i + 1)}. ${L[q.answer]}</li>`
      : `<li><b>${n(i + 1)}.</b> ${h(T(q.q))}<ol class="stm">${q.statements.map((s, k) => `<li>${["i", "ii", "iii"][k]}. ${h(T(s))}</li>`).join("")}</ol>${plang === "bn" ? "নিচের কোনটি সঠিক?" : "Which is correct?"}<div class="opts">${MULTI_OPTIONS.map((o, k) => `<span>${L[k]}) ${h(T(o))}</span>`).join("")}</div></li>`;
  };
  const cqHtml = (q: Creative, i: number, key: boolean) =>
    `<div class="cq"><p><b>${n(i + 1)}.</b> ${h(T(q.stem))}</p><ol class="parts">${q.parts.map((p) => `<li>${p.label}) ${h(T(p.q))} <span class="mk">${n(p.marks)}</span>${key ? `<div class="ans">${h(T(p.answer))}</div>` : ""}</li>`).join("")}</ol></div>`;
  const head = () => `<div class="hd"><h1>${h(school || (plang === "bn" ? "প্রতিষ্ঠানের নাম" : "Institution"))}</h1><h2>${h(examName || (plang === "bn" ? "পরীক্ষা" : "Examination"))}</h2>
    <p>${h(T(subject?.name ?? { bn: "", en: "" }))} · ${h(T(CLASSES.find((c) => c.id === level)!.label))}</p>
    <p class="meta"><span>${plang === "bn" ? "সময়" : "Time"}: ${h(time)}</span><span>${plang === "bn" ? "পূর্ণমান" : "Full marks"}: ${n(full)}</span></p></div>`;
  const css = `.hd{text-align:center;border-bottom:2px solid #000;margin-bottom:14px;padding-bottom:6px}.hd h1{margin:0;font-size:22px}.hd h2{margin:2px 0;font-size:17px}.hd p{margin:2px 0}.meta{display:flex;justify-content:space-between}
    h3{font-size:16px;border-bottom:1px solid #999;margin:16px 0 8px}ol{padding-left:0;list-style:none}.mcq>li{margin:0 0 10px;break-inside:avoid}.opts{display:grid;grid-template-columns:1fr 1fr;gap:2px 16px;margin:3px 0 0 18px}
    .stm{margin:2px 0 2px 18px}.cq{margin-bottom:12px;break-inside:avoid}.parts li{margin:3px 0 3px 18px}.mk{float:right}.ans{color:#333;font-size:13px;margin:2px 0 6px 18px;border-left:2px solid #aaa;padding-left:6px}.key{columns:4}`;
  const printPaper = () => printHtml(examName || "Question paper", `${head()}${paper.cq.length ? `<h3>${plang === "bn" ? "সৃজনশীল প্রশ্ন" : "Creative questions"}</h3>${paper.cq.map((q, i) => cqHtml(q, i, false)).join("")}` : ""}${paper.mcq.length ? `<h3>${plang === "bn" ? "বহুনির্বাচনি প্রশ্ন (প্রতিটি ১ নম্বর)" : "Multiple choice (1 mark each)"}</h3><ol class="mcq">${paper.mcq.map((q, i) => mcqHtml(q, i, false)).join("")}</ol>` : ""}`, css);
  const printKey = () => printHtml((examName || "Question paper") + " — key", `${head()}<h3>${plang === "bn" ? "উত্তরপত্র" : "Answer key"}</h3>${paper.mcq.length ? `<ol class="key">${paper.mcq.map((q, i) => mcqHtml(q, i, true)).join("")}</ol>` : ""}${paper.cq.map((q, i) => cqHtml(q, i, true)).join("")}`, css);

  return (
    <TeacherPage title={bn ? "প্রশ্নপত্র বানান" : "Make a question paper"} sub={bn ? "ক্লাস, বিষয় আর অধ্যায় বাছুন। টং-এর প্রশ্নব্যাংক থেকে সৃজনশীল আর বহুনির্বাচনি প্রশ্ন বসবে, সাথে উত্তরপত্র।" : "Pick the class, subject and chapters. Creative and MCQ questions come from the টং question bank, with an answer key."}>
      <span className="tk-label">{bn ? "কোন ক্লাস?" : "Which class?"}</span>
      <div className="tk-chips">{CLASSES.map((c) => <button key={c.id} aria-pressed={level === c.id} onClick={() => { setLevel(c.id); setSubjectId(SUBJECTS.find((s) => s.classLevel === c.id && BANK.some((q) => q.subject === s.id))?.id ?? ""); setPicked([]); }}>{tx(c.label)}</button>)}</div>
      {!subject ? <p className="tk-none">{bn ? "এই ক্লাসের প্রশ্ন এখনো যোগ হয়নি। এখন নবম-দশম পদার্থ ও গণিত, আর একাদশ-দ্বাদশ পদার্থ ১ম পত্র আছে।" : "No questions for this class yet. Available now: Class 9–10 Physics and Maths, Class 11–12 Physics 1st paper."}</p> : (
        <>
          <span className="tk-label">{bn ? "কোন বিষয়?" : "Which subject?"}</span>
          <div className="tk-chips">{subjects.map((s) => <button key={s.id} aria-pressed={subject.id === s.id} onClick={() => { setSubjectId(s.id); setPicked([]); }}>{tx(s.name)}</button>)}</div>
          <span className="tk-label">{bn ? "কোন অধ্যায়? (কিছু না বাছলে সব)" : "Which chapters? (none = all)"}</span>
          <div className="tk-chips">{chapters.map((c) => <button key={c.id} aria-pressed={picked.includes(c.id)} onClick={() => setPicked(picked.includes(c.id) ? picked.filter((x) => x !== c.id) : [...picked, c.id])}>{bn ? `অধ্যায় ${num(c.n)}` : `Ch ${c.n}`}</button>)}</div>
          <div className="tk-card form">
            <label className="tk-label">{bn ? "প্রতিষ্ঠানের নাম" : "Institution name"}<input className="field" value={school} onChange={(e) => setSchool(e.target.value)} placeholder={bn ? "যেমন: আলো কোচিং সেন্টার" : "e.g. Alo Coaching Centre"} /></label>
            <label className="tk-label">{bn ? "পরীক্ষার নাম" : "Exam name"}<input className="field" value={examName} onChange={(e) => setExamName(e.target.value)} placeholder={bn ? "যেমন: সাপ্তাহিক পরীক্ষা" : "e.g. Weekly test"} /></label>
            <div className="two-up">
              <label className="tk-label">{bn ? "বহুনির্বাচনি কয়টা?" : "How many MCQs?"}<input className="field tk-num tk-wide" type="number" min={0} max={mcqPool.length} value={nMcq} onChange={(e) => setNMcq(Math.max(0, Number(e.target.value)))} /><small>{bn ? `সর্বোচ্চ ${num(mcqPool.length)}` : `up to ${mcqPool.length}`}</small></label>
              <label className="tk-label">{bn ? "সৃজনশীল কয়টা?" : "How many creative?"}<input className="field tk-num tk-wide" type="number" min={0} max={cqPool.length} value={nCq} onChange={(e) => setNCq(Math.max(0, Number(e.target.value)))} /><small>{bn ? `সর্বোচ্চ ${num(cqPool.length)}` : `up to ${cqPool.length}`}</small></label>
            </div>
            <label className="tk-label">{bn ? "সময়" : "Time"}<input className="field" value={time} onChange={(e) => setTime(e.target.value)} /></label>
            <span className="tk-label">{bn ? "প্রশ্নপত্রের ভাষা" : "Paper language"}</span>
            <div className="tk-chips"><button aria-pressed={plang === "bn"} onClick={() => setPlang("bn")}>বাংলা</button><button aria-pressed={plang === "en"} onClick={() => setPlang("en")}>English</button></div>
          </div>
          <div className="tk-sum">
            <span><small>{bn ? "সৃজনশীল" : "Creative"}</small><b>{num(paper.cq.length)}</b></span>
            <span><small>{bn ? "বহুনির্বাচনি" : "MCQ"}</small><b>{num(paper.mcq.length)}</b></span>
            <span><small>{bn ? "পূর্ণমান" : "Full marks"}</small><b>{num(full)}</b></span>
          </div>
          <ol className="paper-preview">
            {paper.cq.map((q) => <li key={q.id}><b>{bn ? "সৃজনশীল" : "Creative"}</b> {T(q.stem).slice(0, 90)}…</li>)}
            {paper.mcq.map((q) => <li key={q.id}>{T(q.q).slice(0, 90)}</li>)}
          </ol>
          <div className="tk-actions">
            <button className="btn tk-big tk-primary" disabled={!full} onClick={printPaper}>🖨 {bn ? "প্রশ্নপত্র প্রিন্ট / PDF" : "Print paper / PDF"}</button>
            <button className="btn btn-ghost tk-big" disabled={!full} onClick={printKey}>🔑 {bn ? "উত্তরপত্র প্রিন্ট" : "Print answer key"}</button>
            <button className="btn btn-ghost tk-big" onClick={() => setSeed((x) => x + 13)}>🔄 {bn ? "অন্য প্রশ্ন বাছুন" : "Pick different questions"}</button>
          </div>
          <p className="tk-hint">{bn ? "প্রশ্নগুলো টং টিমের অনুশীলনী প্রশ্ন, কোনো বোর্ডের আসল প্রশ্ন নয়।" : "These are টং practice questions, not real board questions."}</p>
        </>
      )}
    </TeacherPage>
  );
}
export type { BankQuestion };
