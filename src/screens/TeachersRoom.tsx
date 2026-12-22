import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useBi, useLang } from "../i18n";
import { useStore } from "../data/store";
import type { TeacherNote } from "../data/types";
import { CLASSES, SUBJECTS, subjectOf } from "../data/syllabus";
import { TopBar } from "../components/TopBar";
import { PageHead } from "../components/PageHead";
import { Sheet } from "../components/Sheet";
import { useClassLabel } from "../components/ClassPicker";

/**
 * Teachers' room: only teachers come in. Teachers write notes in parts and choose,
 * part by part, what students may read. Students see only those parts, in Notes.
 */
export default function TeachersRoom() {
  const { lang, num } = useLang();
  const tx = useBi();
  const { me, teacherNotes, userById, saveTeacherNote, deleteTeacherNote } = useStore();
  const classLabel = useClassLabel();
  const bn = lang === "bn";
  const [editing, setEditing] = useState<TeacherNote | "new" | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  if (me?.role !== "teacher") return <Navigate to="/" replace />;

  const setAll = (n: TeacherNote, pub: boolean) => saveTeacherNote({ ...n, parts: n.parts.map((p) => ({ ...p, public: pub })) });

  return (
    <main className="page-pad teachers-room">
      <TopBar />
      <PageHead kanji="先生" title={bn ? "শিক্ষক কক্ষ" : "Teachers' room"}>
        <p>{bn ? "শুধু শিক্ষকরা এখানে ঢুকতে পারেন। কোন অংশ শিক্ষার্থীরা দেখবে, আপনি ঠিক করেন।" : "Only teachers can open this. You choose which parts students can see."}</p>
        <button className="btn" onClick={() => setEditing("new")}>{bn ? "নতুন নোট" : "New note"}</button>
      </PageHead>

      <section className="tr-tips">
        <p>🔒 {bn ? "লক করা অংশ শুধু শিক্ষকরা দেখেন।" : "Locked parts are for teachers only."} 🌐 {bn ? "পাবলিক অংশ শিক্ষার্থীরা নোট ট্যাবে দেখে।" : "Public parts show for students in Notes."}</p>
        <p>👥 {bn ? "কোচিং, ক্লাস বা শিক্ষকদের গ্রুপ বানাতে: চ্যাট → নতুন চ্যাট → নতুন গ্রুপ।" : "To make a coaching, class or teachers-only group: Chats → New chat → New group."} <Link to="/">{bn ? "চ্যাটে যাও" : "Go to chats"}</Link></p>
      </section>

      {teacherNotes.length ? (
        <ul className="list tr-notes">
          {teacherNotes.map((n) => {
            const pub = n.parts.filter((p) => p.public).length;
            const mine = n.authorId === me.id;
            return (
              <li key={n.id} className="row tr-note">
                <button className="tr-note-head" onClick={() => setOpen(open === n.id ? null : n.id)} aria-expanded={open === n.id}>
                  <b>{n.title}</b>
                  <small>{[mine ? (bn ? "আপনি" : "You") : userById(n.authorId)?.name, n.classLevel && classLabel(n.classLevel), n.subject && tx(subjectOf(n.subject)?.name ?? { bn: "", en: "" })].filter(Boolean).join(" · ")}</small>
                  <span className={pub ? "tr-badge public" : "tr-badge"}>{pub === 0 ? (bn ? "🔒 শুধু শিক্ষক" : "🔒 Teachers only") : pub === n.parts.length ? (bn ? "🌐 পুরোটা পাবলিক" : "🌐 All public") : bn ? `🌐 ${num(pub)}/${num(n.parts.length)} অংশ পাবলিক` : `🌐 ${pub} of ${n.parts.length} parts public`}</span>
                </button>
                {open === n.id && (
                  <div className="tr-note-body">
                    {n.parts.map((p, i) => <p key={i} className={p.public ? "part public" : "part"}><span aria-hidden="true">{p.public ? "🌐" : "🔒"}</span> {p.text}</p>)}
                    {mine && (
                      <div className="tr-actions">
                        <button className="btn btn-ghost" onClick={() => setEditing(n)}>{bn ? "সম্পাদনা" : "Edit"}</button>
                        <button className="btn btn-ghost" onClick={() => setAll(n, pub !== n.parts.length)}>{pub !== n.parts.length ? (bn ? "পুরোটা পাবলিক করুন" : "Make all public") : bn ? "সব লক করুন" : "Lock all"}</button>
                        <button className="btn btn-ghost danger" onClick={() => deleteTeacherNote(n.id)}>{bn ? "মুছুন" : "Delete"}</button>
                      </div>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="rows-none">{bn ? "এখনো কোনো নোট নেই। প্রথম নোটটা লিখুন।" : "No notes yet. Write the first one."}</p>
      )}

      {editing && <NoteEditor note={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSave={(n) => { saveTeacherNote(n); setEditing(null); }} />}
    </main>
  );
}

function NoteEditor({ note, onClose, onSave }: { note: TeacherNote | null; onClose: () => void; onSave: (n: Omit<TeacherNote, "authorId" | "at" | "id"> & { id?: string }) => void }) {
  const { lang } = useLang();
  const tx = useBi();
  const bn = lang === "bn";
  const [title, setTitle] = useState(note?.title ?? "");
  const [classLevel, setClassLevel] = useState<string>(note?.classLevel ?? "9-10");
  const [subject, setSubject] = useState(note?.subject ?? "");
  const [parts, setParts] = useState(note?.parts.length ? note.parts : [{ text: "", public: false }]);
  const set = (i: number, patch: Partial<{ text: string; public: boolean }>) => setParts(parts.map((p, k) => (k === i ? { ...p, ...patch } : p)));
  const filled = parts.filter((p) => p.text.trim());

  return (
    <Sheet title={note ? (bn ? "নোট সম্পাদনা" : "Edit note") : bn ? "নতুন নোট" : "New note"} onClose={onClose}>
      <form className="form" onSubmit={(e) => { e.preventDefault(); if (!title.trim() || !filled.length) return; onSave({ id: note?.id, title: title.trim(), classLevel, subject: subject || undefined, parts: filled.map((p) => ({ ...p, text: p.text.trim() })) }); }}>
        <label>{bn ? "শিরোনাম" : "Title"}<input className="field" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} autoFocus /></label>
        <div className="two-up">
          <label>{bn ? "ক্লাস" : "Class"}
            <select className="field" value={classLevel} onChange={(e) => { setClassLevel(e.target.value); setSubject(""); }}>
              {CLASSES.map((c) => <option key={c.id} value={c.id}>{tx(c.label)}</option>)}
            </select>
          </label>
          <label>{bn ? "বিষয়" : "Subject"}
            <select className="field" value={subject} onChange={(e) => setSubject(e.target.value)}>
              <option value="">{bn ? "বাছাই নেই" : "None"}</option>
              {SUBJECTS.filter((s) => s.classLevel === classLevel).map((s) => <option key={s.id} value={s.id}>{tx(s.name)}</option>)}
            </select>
          </label>
        </div>
        <p className="hint" style={{ margin: 0 }}>{bn ? "প্রতিটি অংশ আলাদা করে পাবলিক বা লক করুন।" : "Make each part public or keep it locked."}</p>
        {parts.map((p, i) => (
          <div key={i} className="part-edit">
            <textarea className="field" rows={3} value={p.text} onChange={(e) => set(i, { text: e.target.value })} placeholder={bn ? `অংশ ${i + 1}` : `Part ${i + 1}`} aria-label={bn ? `অংশ ${i + 1}` : `Part ${i + 1}`} />
            <div className="part-tools">
              <button type="button" className={p.public ? "part-vis public" : "part-vis"} aria-pressed={p.public} onClick={() => set(i, { public: !p.public })}>{p.public ? (bn ? "🌐 পাবলিক" : "🌐 Public") : bn ? "🔒 শুধু শিক্ষক" : "🔒 Teachers only"}</button>
              {parts.length > 1 && <button type="button" className="linkish" onClick={() => setParts(parts.filter((_, k) => k !== i))}>{bn ? "সরান" : "Remove"}</button>}
            </div>
          </div>
        ))}
        <button type="button" className="btn btn-ghost" onClick={() => setParts([...parts, { text: "", public: false }])}>+ {bn ? "আরেকটা অংশ" : "Add a part"}</button>
        <button className="btn btn-block" disabled={!title.trim() || !filled.length}>{bn ? "সেভ করুন" : "Save"}</button>
      </form>
    </Sheet>
  );
}
