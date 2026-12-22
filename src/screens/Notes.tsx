import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { IS_LIVE, useStore, sample } from "../data/store";
import type { Note, SubjectId } from "../data/types";
import { OfflineBanner, TopBar } from "../components/TopBar";
import { useEscape } from "../components/useEscape";
import { PageHead } from "../components/PageHead";
import { Empty } from "../components/Empty";

const subjectIds = Object.keys(sample.subjects) as SubjectId[];

export default function Notes() {
  const { t, lang, num } = useLang();
  const { notes, me, userById, addNote, savedIds } = useStore();
  const [query, setQuery] = useState("");
  const [saved, setSaved] = useState(false);
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const [filter, setFilter] = useState<SubjectId | "all">("all");
  const [adding, setAdding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Independent students only see notes shared across schools.
  const visible = notes
    .filter((n) => (me?.schoolId ? n.schoolId === me.schoolId || (n.visibility === "cross" && !n.pending) : n.visibility === "cross" && !n.pending))
    .filter((n) => filter === "all" || n.subject === filter)
    .filter((n) => !saved || savedIds.includes(n.id))
    .filter((n) => {
      const hay = [n.title, n.body, userById(n.authorId)?.name, sample.subjects[n.subject].bn, sample.subjects[n.subject].en].join(" ").toLowerCase();
      return words.every((w) => hay.includes(w));
    })
    .sort((a, b) => Number(!!b.verifiedBy) - Number(!!a.verifiedBy) || b.helpful - a.helpful);

  return (
    <main className="page-pad">
      <TopBar />
      <OfflineBanner />
      <PageHead kanji="帳面" title={t("notesTitle")}>
        <p>{t("notesSub")}</p>
        <div className="head-actions">
          {me?.schoolId && !IS_LIVE && <button className="btn" onClick={() => setAdding(true)}>{t("uploadNote")}</button>}
          <Link className="btn btn-ghost" to="/boxes">📦 {lang === "bn" ? "আমার বাক্স" : "My boxes"}</Link>
        </div>
      </PageHead>
      <FromTeachers />

      <div className="search"><input className="field" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchNotes")} aria-label={t("searchNotes")} /></div>
      <div className="chips-row" role="group" aria-label={t("subject")}>
        <button aria-pressed={filter === "all"} onClick={() => setFilter("all")}>{t("allSubjects")}</button>
        <button aria-pressed={saved} onClick={() => setSaved(!saved)}>{t("savedOnly")}</button>
        {subjectIds.map((s) => (
          <button key={s} aria-pressed={filter === s} onClick={() => setFilter(s)}>{sample.subjects[s][lang]}</button>
        ))}
      </div>

      {visible.length === 0 ? (
        <Empty>{IS_LIVE && !query && !saved ? (lang === "bn" ? "চ্যাটে নোট বা ফাইল পাঠাও, সেগুলো 📦 আমার বাক্সে জমা হবে। শিক্ষকদের নোট উপরে দেখাবে।" : "Send notes and files in your chats: they collect in 📦 My boxes. Teachers' notes show above.") : t(query || saved ? "noNoteMatch" : "noNotes")}</Empty>
      ) : (
        <ul className="list">
          {visible.map((n) => {
            const author = userById(n.authorId);
            const school = sample.schools.find((s) => s.id === n.schoolId);
            const other = n.schoolId !== me?.schoolId;
            return (
              <li key={n.id}>
                <Link to={`/notes/${n.id}`} className="row note-row">
                <span className={`thumb thumb-${n.kind}`} aria-label={n.kind === "photo" ? t("photoNote") : t("typedNote")}>
                  <span>{num(n.pages)}</span>
                </span>
                <span className="main">
                  <span className="kicker">{sample.subjects[n.subject][lang]}, {t("chapter")} {num(n.chapter)}</span>
                  <span className="title" style={{ display: "block" }} lang={/[\u0980-\u09FF]/.test(n.title) ? "bn" : "en"}>{n.title}</span>
                  <span className="byline">{author?.name}, {school?.name[lang]}</span>
                  <span className="tags">
                    {n.verifiedBy && <span className="tag tag-solid">{t("verified")}</span>}
                    {other && <span className="tag">{t("crossSchool")}</span>}
                    {n.pending && <span className="tag tag-rust">{t("pendingApproval")}</span>}
                    <span className="count">{num(n.helpful)} {t("helpful")}</span>
                  </span>
                </span>
                </Link>
              </li>
            );
          })}
        </ul>
      )}

      {adding && (
        <AddNote
          onClose={() => setAdding(false)}
          onSave={(n) => {
            addNote(n);
            setAdding(false);
            setToast(t("noteSaved"));
            setTimeout(() => setToast(null), 2500);
          }}
        />
      )}
      {toast && <div className="toast" role="status">{toast}</div>}
    </main>
  );
}

function AddNote({ onClose, onSave }: { onClose: () => void; onSave: (n: Omit<Note, "id" | "authorId" | "schoolId" | "helpful" | "className">) => void }) {
  const { t, lang } = useLang();
  const [title, setTitle] = useState("");
  const [subject, setSubject] = useState<SubjectId>("physics");
  const [chapter, setChapter] = useState("");
  const [visibility, setVisibility] = useState<Note["visibility"]>("class");
  useEscape(onClose);

  function submit(e: FormEvent) {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({ title: title.trim(), subject, chapter: chapter.trim() || "—", kind: "typed", pages: 1, visibility });
  }

  return (
    <div className="sheet-backdrop" onClick={onClose}>
      <div className="sheet" role="dialog" aria-modal="true" aria-labelledby="add-note" onClick={(e) => e.stopPropagation()}>
        <h2 className="section-title" id="add-note">{t("uploadNote")}</h2>
        <form className="form" onSubmit={submit}>
          <label>
            {t("noteTitle")}
            <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} autoFocus required />
          </label>
          <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 10 }}>
            <label>
              {t("subject")}
              <select value={subject} onChange={(e) => setSubject(e.target.value as SubjectId)}>
                {subjectIds.map((s) => <option key={s} value={s}>{sample.subjects[s][lang]}</option>)}
              </select>
            </label>
            <label>
              {t("chapter")}
              <input className="field" value={chapter} onChange={(e) => setChapter(e.target.value)} inputMode="numeric" />
            </label>
          </div>
          <fieldset style={{ border: 0, padding: 0, margin: 0, display: "grid", gap: 6 }}>
            <legend style={{ fontWeight: 600, marginBottom: 6 }}>{t("visibility")}</legend>
            <div className="seg">
              {(["class", "school", "cross"] as const).map((v) => (
                <button type="button" key={v} aria-pressed={visibility === v} onClick={() => setVisibility(v)}>
                  {t(v === "class" ? "visClass" : v === "school" ? "visSchool" : "visCross")}
                </button>
              ))}
            </div>
          </fieldset>
          <div style={{ display: "flex", gap: 8 }}>
            <button className="btn" type="submit" style={{ flex: 1 }} disabled={!title.trim()}>{t("saveNote")}</button>
            <button className="btn btn-ghost" type="button" onClick={onClose}>{t("cancel")}</button>
          </div>
        </form>
      </div>
    </div>
  );
}

/** Teachers' notes, showing students only the parts teachers made public. */
function FromTeachers() {
  const { lang } = useLang();
  const { teacherNotes, userById, me } = useStore();
  const [open, setOpen] = useState<string | null>(null);
  const bn = lang === "bn";
  const shared = teacherNotes.filter((n) => n.parts.some((p) => p.public) && (!me?.classLevel || !n.classLevel || n.classLevel === me.classLevel || me.role === "teacher"));
  if (!shared.length) return null;
  return (
    <section className="from-teachers">
      <h2 className="section-title">{bn ? "শিক্ষকদের নোট" : "From teachers"}</h2>
      <ul className="list">
        {shared.map((n) => {
          const hiddenParts = n.parts.filter((p) => !p.public).length;
          return (
            <li key={n.id} className="row tr-note">
              <button className="tr-note-head" onClick={() => setOpen(open === n.id ? null : n.id)} aria-expanded={open === n.id}>
                <b>{n.title}</b>
                <small>{userById(n.authorId)?.name ?? (bn ? "শিক্ষক" : "Teacher")}</small>
              </button>
              {open === n.id && (
                <div className="tr-note-body">
                  {n.parts.filter((p) => p.public).map((p, i) => <p key={i} className="part public">{p.text}</p>)}
                  {hiddenParts > 0 && <p className="hint" style={{ margin: 0 }}>🔒 {bn ? "বাকি অংশ শুধু শিক্ষকদের জন্য।" : "The rest is for teachers only."}</p>}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
