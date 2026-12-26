import { useState } from "react";
import { useBi, useLang } from "../i18n";
import { useStore } from "../data/store";
import { CLASSES, SUBJECTS } from "../data/syllabus";
import { BatchPicker, NoBatches, TeacherPage, useBatches } from "../components/TeacherKit";

/** Syllabus tracker: tick the chapters you've finished with a batch. Students see it in the chat. */
export default function BatchSyllabus() {
  const { lang, num } = useLang();
  const tx = useBi();
  const { progress, toggleProgress, send } = useStore();
  const batches = useBatches();
  const bn = lang === "bn";
  const [batch, setBatch] = useState(batches[0]?.id ?? "");
  const [level, setLevel] = useState<string>("9-10");
  const subjects = SUBJECTS.filter((s) => s.classLevel === level && s.chapters.length);
  const [subjectId, setSubjectId] = useState(subjects[0]?.id ?? "");
  const subject = subjects.find((s) => s.id === subjectId) ?? subjects[0];
  const [told, setTold] = useState(false);
  const isDone = (ch: string) => progress.some((p) => p.chatId === batch && p.chapterId === ch);
  const done = subject ? subject.chapters.filter((c) => isDone(c.id)) : [];
  const pct = subject?.chapters.length ? Math.round((done.length / subject.chapters.length) * 100) : 0;
  const tell = () => {
    if (!subject || !done.length) return;
    const last = done[done.length - 1];
    send(batch, bn
      ? `📚 ${tx(subject.name)}: ${num(subject.chapters.length)}টির মধ্যে ${num(done.length)}টি অধ্যায় শেষ। সর্বশেষ: অধ্যায় ${num(last.n)} (${last.name.bn})।`
      : `📚 ${subject.name.en}: ${done.length} of ${subject.chapters.length} chapters done. Latest: chapter ${last.n} (${last.name.en}).`);
    setTold(true);
    setTimeout(() => setTold(false), 3000);
  };
  return (
    <TeacherPage title={bn ? "সিলেবাস কতদূর" : "Syllabus progress"} sub={bn ? "যে অধ্যায় পড়ানো শেষ, টিক দিন। শিক্ষার্থীরা ব্যাচের চ্যাটে দেখবে ক্লাস কতদূর এগোল।" : "Tick the chapters you've finished. Students see in the batch chat how far the class has got."}>
      {!batches.length ? <NoBatches /> : (
        <>
          <BatchPicker value={batch} onChange={setBatch} />
          <span className="tk-label">{bn ? "কোন ক্লাস?" : "Which class?"}</span>
          <div className="tk-chips">{CLASSES.map((c) => <button key={c.id} aria-pressed={level === c.id} onClick={() => { setLevel(c.id); setSubjectId(SUBJECTS.find((s) => s.classLevel === c.id && s.chapters.length)?.id ?? ""); }}>{tx(c.label)}</button>)}</div>
          {subjects.length ? (
            <>
              <span className="tk-label">{bn ? "কোন বিষয়?" : "Which subject?"}</span>
              <div className="tk-chips">{subjects.map((s) => <button key={s.id} aria-pressed={subject?.id === s.id} onClick={() => setSubjectId(s.id)}>{tx(s.name)}</button>)}</div>
              <div className="cha-bar" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct}><i style={{ width: `${pct}%` }} /></div>
              <p className="tk-label">{bn ? `${num(subject!.chapters.length)}টির মধ্যে ${num(done.length)}টি অধ্যায় শেষ (${num(pct)}%)` : `${done.length} of ${subject!.chapters.length} chapters done (${pct}%)`}</p>
              <ul className="sy-checks">
                {subject!.chapters.map((c) => (
                  <li key={c.id}>
                    <label className={isDone(c.id) ? "done" : undefined}>
                      <input type="checkbox" checked={isDone(c.id)} onChange={() => toggleProgress(batch, c.id)} />
                      <span><b>{bn ? `অধ্যায় ${num(c.n)}` : `Chapter ${c.n}`}</b> {tx(c.name)}</span>
                    </label>
                  </li>
                ))}
              </ul>
              <button className="btn tk-big tk-primary" disabled={!done.length} onClick={tell}>{bn ? "📣 ব্যাচকে জানান" : "📣 Tell the batch"}</button>
              {told && <p className="tk-ok" role="status">✓ {bn ? "চ্যাটে জানানো হয়েছে" : "Posted in the chat"}</p>}
            </>
          ) : <p className="tk-none">{bn ? "এই ক্লাসের অধ্যায় তালিকা এখনো যোগ হয়নি।" : "This class's chapter lists aren't added yet."}</p>}
        </>
      )}
    </TeacherPage>
  );
}
