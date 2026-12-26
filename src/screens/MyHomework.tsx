import { useState } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import type { Homework } from "../data/types";
import { savePhoto } from "../data/media";
import { TopBar } from "../components/TopBar";
import { PageHead } from "../components/PageHead";
import { dueLabel } from "./Homework";

/** A student's homework from all their batches, and handing it in with a photo. */
export default function MyHomework() {
  const { lang, num } = useLang();
  const { homework, submissions, myChats, me, myAttendance: fromDb, attendance } = useStore();
  // live: my own days from the database; demo: worked out from the sample register
  const myAttendance = fromDb.length ? fromDb : attendance.filter((a) => myChats.some((c) => c.id === a.chatId)).map((a) => ({ chatId: a.chatId, day: a.day, present: !a.absent.includes(me?.id ?? "") }));
  const bn = lang === "bn";
  const mine = homework.filter((h) => myChats.some((c) => c.id === h.chatId)).sort((a, b) => (a.due ?? "").localeCompare(b.due ?? ""));
  const done = (h: Homework) => submissions.some((x) => x.homeworkId === h.id && x.studentId === me?.id);
  const att = myAttendance.length ? Math.round((myAttendance.filter((a) => a.present).length / myAttendance.length) * 100) : null;
  return (
    <main className="page-pad tk">
      <TopBar />
      <PageHead kanji="練習" title={bn ? "বাড়ির কাজ" : "Homework"}>
        <Link to="/practice" className="crumb">‹ {bn ? "পড়া" : "Study"}</Link>
        <p>{bn ? "খাতার ছবি তুলে জমা দাও। শুধু তুমি আর তোমার শিক্ষক ছবিটা দেখতে পাবে।" : "Hand in a photo of your copy. Only you and your teacher can see it."}</p>
      </PageHead>
      <div className="tk-body">
        {att !== null && <p className="tk-card">📅 {bn ? `তোমার হাজিরা: ${num(att)}% (${num(myAttendance.length)} দিনের মধ্যে)` : `Your attendance: ${att}% (of ${myAttendance.length} days)`}</p>}
        {mine.length ? (
          <ul className="tk-list">{mine.map((h) => <HomeworkItem key={h.id} h={h} done={done(h)} />)}</ul>
        ) : <p className="tk-none">{bn ? "এখন কোনো বাড়ির কাজ নেই। 🎉" : "No homework right now. 🎉"}</p>}
      </div>
    </main>
  );
}

function HomeworkItem({ h, done }: { h: Homework; done: boolean }) {
  const { lang, num } = useLang();
  const { submitHomework, myChats, userById } = useStore();
  const bn = lang === "bn";
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState("");
  const [photo, setPhoto] = useState<Awaited<ReturnType<typeof savePhoto>> | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <li className={done ? "tk-note hw done" : "tk-note hw"}>
      <button className="tk-note-head" onClick={() => setOpen(!open)} aria-expanded={open}>
        <b>{h.title}</b>
        <small>{[myChats.find((c) => c.id === h.chatId)?.name, userById(h.teacherId)?.name, dueLabel(h.due, bn, num)].filter(Boolean).join(" · ")}</small>
        <span className={done ? "tk-pill done" : "tk-pill"}>{done ? (bn ? "✓ জমা দিয়েছ" : "✓ Handed in") : bn ? "জমা বাকি" : "To hand in"}</span>
      </button>
      {open && (
        <div className="tk-note-text form">
          {h.details && <p style={{ margin: 0 }}>{h.details}</p>}
          <label className="btn btn-ghost hw-photo">📷 {photo ? (bn ? "ছবি বদলাও" : "Change photo") : bn ? "খাতার ছবি তোলো" : "Take a photo of your copy"}
            <input type="file" accept="image/*" capture="environment" onChange={async (e) => { const f = e.target.files?.[0]; if (f) { setBusy(true); setPhoto(await savePhoto(f)); setBusy(false); } }} />
          </label>
          {photo && <p className="tk-ok" style={{ margin: 0 }}>✓ {bn ? "ছবি নেওয়া হয়েছে" : "Photo ready"}</p>}
          <input className="field" value={note} onChange={(e) => setNote(e.target.value)} maxLength={1000} placeholder={bn ? "কিছু বলবে? (না দিলেও চলবে)" : "A note? (optional)"} />
          <button className="btn tk-primary" disabled={busy || (!photo && !note.trim())} onClick={() => { submitHomework(h.id, note.trim(), photo ?? undefined); setOpen(false); setPhoto(null); setNote(""); }}>
            {done ? (bn ? "আবার জমা দাও" : "Hand in again") : bn ? "জমা দাও" : "Hand in"}
          </button>
        </div>
      )}
    </li>
  );
}
