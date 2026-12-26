import { useState } from "react";
import { useBi, useLang } from "../i18n";
import { useStore } from "../data/store";
import type { TeacherNote } from "../data/types";
import { CLASSES, SUBJECTS, subjectOf } from "../data/syllabus";
import { Sheet } from "../components/Sheet";
import { useClassLabel } from "../components/ClassPicker";
import { TeacherPage, useBatches } from "../components/TeacherKit";
import { dayLabel } from "../components/ChatRows";
import { VoiceButton } from "../components/VoiceButton";
import { savePhoto } from "../data/media";
import type { Media } from "../data/types";

const textOf = (n: TeacherNote) => n.parts.map((p) => p.text).join("\n\n");
const forStudents = (n: TeacherNote) => n.parts.length > 0 && n.parts.every((p) => p.public);

/**
 * Notes for students: write a note, choose "Only me" or "My students", and share it into
 * a batch chat with one button. Students read shared notes in Notes → From teachers.
 */
export default function TeachersRoom() {
  const { lang } = useLang();
  const tx = useBi();
  const { me, teacherNotes, userById, saveTeacherNote, deleteTeacherNote } = useStore();
  const classLabel = useClassLabel();
  const bn = lang === "bn";
  const [editing, setEditing] = useState<TeacherNote | "new" | null>(null);
  const [sharing, setSharing] = useState<TeacherNote | null>(null);
  const [open, setOpen] = useState<string | null>(null);
  const [sure, setSure] = useState<string | null>(null);
  const [snap, setSnap] = useState(false);

  return (
    <TeacherPage title={bn ? "নোট শেয়ার" : "Share notes"} sub={bn ? "নোট লিখুন, তারপর \"শিক্ষার্থীদের পাঠান\" চাপুন।" : "Write a note, then press \"Share with students\"."}>
      <div className="tk-two">
        <button className="btn tk-big tk-primary" onClick={() => setEditing("new")}>✍️ {bn ? "নোট লিখুন" : "Write a note"}</button>
        <button className="btn tk-big tk-primary" onClick={() => setSnap(true)}>📷 {bn ? "ছবি তুলে পাঠান" : "Send a photo"}</button>
      </div>
      {teacherNotes.length ? (
        <ul className="tk-list">
          {teacherNotes.map((n) => {
            const mine = n.authorId === me?.id;
            const pub = forStudents(n);
            return (
              <li key={n.id} className="tk-note">
                <button className="tk-note-head" onClick={() => setOpen(open === n.id ? null : n.id)} aria-expanded={open === n.id}>
                  <b>{n.title}</b>
                  <small>{[mine ? (bn ? "আপনি" : "You") : userById(n.authorId)?.name, n.classLevel && classLabel(n.classLevel), n.subject && tx(subjectOf(n.subject)?.name ?? { bn: "", en: "" }), dayLabel(n.at, lang)].filter(Boolean).join(" · ")}</small>
                  <span className={pub ? "tk-pill done" : "tk-pill"}>{pub ? (bn ? "👥 শিক্ষার্থীরা দেখতে পায়" : "👥 Students can see") : bn ? "🔒 শুধু আমি" : "🔒 Only me"}</span>
                </button>
                {open === n.id && <p className="tk-note-text">{textOf(n)}</p>}
                {mine && (
                  <div className="tk-note-actions">
                    <button className="btn tk-primary" onClick={() => setSharing(n)}>{bn ? "📤 শিক্ষার্থীদের পাঠান" : "📤 Share with students"}</button>
                    <button className="btn btn-ghost" onClick={() => setEditing(n)}>{bn ? "বদলান" : "Edit"}</button>
                    {sure === n.id
                      ? <button className="btn danger-fill" onClick={() => { deleteTeacherNote(n.id); setSure(null); }}>{bn ? "হ্যাঁ, মুছুন" : "Yes, delete"}</button>
                      : <button className="linkish" onClick={() => setSure(n.id)}>{bn ? "মুছুন" : "Delete"}</button>}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : <p className="tk-none">{bn ? "এখনো কোনো নোট নেই।" : "No notes yet."}</p>}

      {editing && <NoteEditor note={editing === "new" ? null : editing} onClose={() => setEditing(null)} onSave={(n) => { saveTeacherNote(n); setEditing(null); }} />}
      {sharing && <ShareNote note={sharing} onClose={() => setSharing(null)} />}
      {snap && <PhotoNote onClose={() => setSnap(false)} />}
    </TeacherPage>
  );
}

function NoteEditor({ note, onClose, onSave }: { note: TeacherNote | null; onClose: () => void; onSave: (n: Omit<TeacherNote, "authorId" | "at" | "id"> & { id?: string }) => void }) {
  const { lang } = useLang();
  const tx = useBi();
  const bn = lang === "bn";
  const [title, setTitle] = useState(note?.title ?? "");
  const [text, setText] = useState(note ? textOf(note) : "");
  const [pub, setPub] = useState(note ? forStudents(note) : true);
  const [classLevel, setClassLevel] = useState<string>(note?.classLevel ?? "9-10");
  const [subject, setSubject] = useState(note?.subject ?? "");
  const ok = title.trim() && text.trim();
  return (
    <Sheet title={note ? (bn ? "নোট বদলান" : "Edit note") : bn ? "নতুন নোট" : "New note"} onClose={onClose}>
      <form className="form tk-form" onSubmit={(e) => { e.preventDefault(); if (!ok) return; onSave({ id: note?.id, title: title.trim(), classLevel, subject: subject || undefined, parts: [{ text: text.trim(), public: pub }] }); }}>
        <label>{bn ? "শিরোনাম" : "Title"}<input className="field" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={100} autoFocus placeholder={bn ? "যেমন: নিউটনের তৃতীয় সূত্র" : "e.g. Newton's third law"} /></label>
        <label>{bn ? "নোট" : "Note"}<textarea className="field tk-text" rows={8} value={text} onChange={(e) => setText(e.target.value)} /></label>
        <VoiceButton onText={(t) => setText((x) => (x ? `${x} ${t}` : t))} />
        <span className="tk-label">{bn ? "কে দেখতে পাবে?" : "Who can see it?"}</span>
        <div className="tk-choice">
          <button type="button" aria-pressed={pub} onClick={() => setPub(true)}>👥 <b>{bn ? "আমার শিক্ষার্থীরা" : "My students"}</b><small>{bn ? "নোট ট্যাবে দেখবে" : "They see it in Notes"}</small></button>
          <button type="button" aria-pressed={!pub} onClick={() => setPub(false)}>🔒 <b>{bn ? "শুধু আমি" : "Only me"}</b><small>{bn ? "নিজের জন্য রাখা" : "Kept for yourself"}</small></button>
        </div>
        <details className="tk-more">
          <summary>{bn ? "ক্লাস ও বিষয় (না দিলেও চলবে)" : "Class and subject (optional)"}</summary>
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
        </details>
        <button className="btn btn-block tk-big tk-primary" disabled={!ok}>{bn ? "সেভ করুন" : "Save"}</button>
      </form>
    </Sheet>
  );
}

/** Sends the note into one or more batch chats, and makes it visible to students. */
function ShareNote({ note, onClose }: { note: TeacherNote; onClose: () => void }) {
  const { lang } = useLang();
  const { send, saveTeacherNote } = useStore();
  const batches = useBatches();
  const bn = lang === "bn";
  const [ids, setIds] = useState<string[]>(batches.length === 1 ? [batches[0].id] : []);
  const [done, setDone] = useState(false);
  const share = () => {
    const body = textOf(note);
    for (const id of ids) send(id, `📒 ${note.title}\n\n${body}`);
    if (!forStudents(note)) saveTeacherNote({ ...note, parts: [{ text: body, public: true }] });
    setDone(true);
  };
  return (
    <Sheet title={bn ? "শিক্ষার্থীদের পাঠান" : "Share with students"} onClose={onClose}>
      {done ? (
        <div className="form tk-form">
          <p className="tk-ok">✓ {bn ? "পাঠানো হয়েছে। শিক্ষার্থীরা চ্যাটে আর নোট ট্যাবে দেখবে।" : "Shared. Students see it in the chat and in Notes."}</p>
          <button className="btn tk-big tk-primary" onClick={onClose}>{bn ? "ঠিক আছে" : "OK"}</button>
        </div>
      ) : (
        <div className="form tk-form">
          <p className="tk-label">{bn ? `"${note.title}" কোন ব্যাচে পাঠাবেন?` : `Which batch should get "${note.title}"?`}</p>
          {batches.length ? (
            <div className="tk-choice tk-choice-list">
              {batches.map((b) => <button type="button" key={b.id} aria-pressed={ids.includes(b.id)} onClick={() => setIds(ids.includes(b.id) ? ids.filter((x) => x !== b.id) : [...ids, b.id])}><b>{ids.includes(b.id) ? "✓ " : ""}{b.name}</b></button>)}
            </div>
          ) : <p className="tk-none">{bn ? "আগে শিক্ষার্থীদের নিয়ে একটা গ্রুপ বানান।" : "First make a group with your students."}</p>}
          <button className="btn tk-big tk-primary" disabled={!ids.length} onClick={share}>{bn ? "📤 পাঠান" : "📤 Share"}</button>
        </div>
      )}
    </Sheet>
  );
}

/** Snap the board or a handwritten page and send it to batches. It lands in students' My boxes. */
function PhotoNote({ onClose }: { onClose: () => void }) {
  const { lang } = useLang();
  const { send } = useStore();
  const batches = useBatches();
  const bn = lang === "bn";
  const [photos, setPhotos] = useState<Media[]>([]);
  const [caption, setCaption] = useState("");
  const [ids, setIds] = useState<string[]>(batches.length === 1 ? [batches[0].id] : []);
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState(false);
  const add = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true);
    const got: Media[] = [];
    for (const f of [...files].slice(0, 6)) got.push(await savePhoto(f));
    setPhotos((p) => [...p, ...got]);
    setBusy(false);
  };
  const go = () => {
    for (const id of ids) photos.forEach((m, i) => send(id, i === 0 ? caption.trim() : "", { media: m }));
    setDone(true);
  };
  return (
    <Sheet title={bn ? "ছবি তুলে পাঠান" : "Send a photo"} onClose={onClose}>
      {done ? (
        <div className="form tk-form">
          <p className="tk-ok">✓ {bn ? "পাঠানো হয়েছে। শিক্ষার্থীরা চ্যাটে আর \"আমার বাক্স\"-এ পাবে।" : "Sent. Students find it in the chat and in My boxes."}</p>
          <button className="btn tk-big tk-primary" onClick={onClose}>{bn ? "ঠিক আছে" : "OK"}</button>
        </div>
      ) : (
        <div className="form tk-form">
          <label className="btn tk-big tk-primary photo-pick">📷 {photos.length ? (bn ? "আরও ছবি" : "Add more") : bn ? "ক্যামেরা খুলুন" : "Open the camera"}
            <input type="file" accept="image/*" capture="environment" multiple onChange={(e) => void add(e.target.files)} />
          </label>
          <label className="btn btn-ghost photo-pick">🖼️ {bn ? "গ্যালারি থেকে বাছুন" : "Choose from gallery"}
            <input type="file" accept="image/*" multiple onChange={(e) => void add(e.target.files)} />
          </label>
          {busy && <p className="tk-hint">{bn ? "ছবি ঠিক করছি…" : "Preparing photos…"}</p>}
          {photos.length > 0 && <p className="tk-ok">✓ {bn ? `${photos.length}টি ছবি তৈরি` : `${photos.length} photo${photos.length > 1 ? "s" : ""} ready`}</p>}
          <label>{bn ? "ছবির সাথে কিছু লিখবেন? (না দিলেও চলবে)" : "A caption? (optional)"}<input className="field" value={caption} onChange={(e) => setCaption(e.target.value)} placeholder={bn ? "যেমন: আজকের বোর্ডের নোট — অধ্যায় ৩" : "e.g. Today's board notes — chapter 3"} /></label>
          <VoiceButton onText={(t) => setCaption((x) => (x ? `${x} ${t}` : t))} />
          <p className="tk-label">{bn ? "কোন ব্যাচে?" : "Which batch?"}</p>
          <div className="tk-choice tk-choice-list">
            {batches.map((b) => <button type="button" key={b.id} aria-pressed={ids.includes(b.id)} onClick={() => setIds(ids.includes(b.id) ? ids.filter((x) => x !== b.id) : [...ids, b.id])}><b>{ids.includes(b.id) ? "✓ " : ""}{b.name}</b></button>)}
          </div>
          <button className="btn tk-big tk-primary" disabled={!photos.length || !ids.length || busy} onClick={go}>{bn ? "📤 পাঠান" : "📤 Send"}</button>
        </div>
      )}
    </Sheet>
  );
}
