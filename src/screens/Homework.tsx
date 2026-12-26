import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import type { Submission } from "../data/types";
import { rollOf, studentsIn } from "../data/teacher";
import { useMediaUrl } from "../data/media";
import { BatchPicker, NoBatches, TeacherPage, useBatches } from "../components/TeacherKit";
import { VoiceButton } from "../components/VoiceButton";
import { ExportBar } from "../components/ExportBar";

const tomorrow = () => { const d = new Date(Date.now() + 86_400_000); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };
export const dueLabel = (due: string | undefined, bn: boolean, num: (n: number | string) => string) => {
  if (!due) return "";
  const [y, m, d] = due.split("-").map(Number);
  return (bn ? "জমা: " : "Due ") + num(new Date(y, m - 1, d).toLocaleDateString(bn ? "bn-BD" : "en-GB", { weekday: "short", day: "numeric", month: "short" }));
};

/** Homework: give it to a batch, then see who handed it in (with their photo). */
export default function Homework() {
  const { id } = useParams();
  return id ? <HomeworkDetail id={id} /> : <HomeworkList />;
}

function HomeworkList() {
  const { lang, num } = useLang();
  const { homework, submissions, addHomework, send, myChats, userById, rolls } = useStore();
  const batches = useBatches();
  const bn = lang === "bn";
  const [batch, setBatch] = useState(batches[0]?.id ?? "");
  const [title, setTitle] = useState("");
  const [details, setDetails] = useState("");
  const [due, setDue] = useState(tomorrow());
  const [sent, setSent] = useState(false);
  const list = homework.filter((h) => h.chatId === batch).sort((a, b) => b.at - a.at);
  const total = studentsIn(myChats.find((c) => c.id === batch), userById, rolls).length;
  const give = () => {
    const t = title.trim();
    if (!t) return;
    addHomework({ chatId: batch, title: t, details: details.trim(), due });
    send(batch, `📝 ${bn ? "বাড়ির কাজ" : "Homework"}: ${t}${details.trim() ? `\n${details.trim()}` : ""}\n${dueLabel(due, bn, num)}`);
    setTitle(""); setDetails(""); setSent(true); setTimeout(() => setSent(false), 3000);
  };
  return (
    <TeacherPage title={bn ? "বাড়ির কাজ" : "Homework"} sub={bn ? "কাজ দিন। শিক্ষার্থীরা খাতার ছবি তুলে জমা দেবে, আপনি দেখবেন কে দিল কে দিল না।" : "Give homework. Students send a photo of their copy; you see who handed it in."}>
      {!batches.length ? <NoBatches /> : (
        <>
          <BatchPicker value={batch} onChange={setBatch} />
          <form className="tk-card form" onSubmit={(e) => { e.preventDefault(); give(); }}>
            <label className="tk-label">{bn ? "কী কাজ?" : "What's the homework?"}
              <input className="field" value={title} onChange={(e) => setTitle(e.target.value)} maxLength={200} placeholder={bn ? "যেমন: অনুশীলনী ৩.২ — প্রশ্ন ১ থেকে ৫" : "e.g. Exercise 3.2, questions 1–5"} />
            </label>
            <VoiceButton onText={(t) => setTitle((x) => (x ? `${x} ${t}` : t))} />
            <label className="tk-label">{bn ? "আরও কিছু বলবেন? (না দিলেও চলবে)" : "Anything else? (optional)"}
              <textarea className="field tk-text" rows={2} value={details} onChange={(e) => setDetails(e.target.value)} maxLength={2000} />
            </label>
            <label className="tk-label">{bn ? "কবের মধ্যে জমা?" : "Due by"}<input className="field tk-wide" type="date" value={due} onChange={(e) => setDue(e.target.value)} /></label>
            <button className="btn tk-big tk-primary" disabled={!title.trim()}>{bn ? "📝 ব্যাচকে কাজ দিন" : "📝 Give to the batch"}</button>
            {sent && <p className="tk-ok" role="status">✓ {bn ? "দেওয়া হয়েছে, চ্যাটেও গেছে।" : "Given, and posted in the chat."}</p>}
          </form>
          <h2 className="tk-h2">{bn ? "দেওয়া কাজ" : "Homework given"}</h2>
          {list.length ? (
            <ul className="tk-list">
              {list.map((h) => {
                const n = submissions.filter((x) => x.homeworkId === h.id).length;
                return (
                  <li key={h.id}><Link to={`/work/homework/${h.id}`} className="tk-row">
                    <span><b>{h.title}</b><small>{dueLabel(h.due, bn, num)}</small></span>
                    <span className={n && n >= total ? "tk-pill done" : "tk-pill"}>{bn ? `${num(n)}/${num(total)} জমা` : `${n}/${total} handed in`}</span>
                  </Link></li>
                );
              })}
            </ul>
          ) : <p className="tk-none">{bn ? "এখনো কোনো কাজ দেওয়া হয়নি।" : "No homework given yet."}</p>}
        </>
      )}
    </TeacherPage>
  );
}

function HomeworkDetail({ id }: { id: string }) {
  const { lang, num } = useLang();
  const { homework, submissions, myChats, userById, rolls, deleteHomework, openDirect, send } = useStore();
  const bn = lang === "bn";
  const [sure, setSure] = useState(false);
  const [reminded, setReminded] = useState<string[]>([]);
  const h = homework.find((x) => x.id === id);
  if (!h) return <TeacherPage title={bn ? "কাজ পাওয়া যায়নি" : "Homework not found"}><Link to="/work/homework" className="btn tk-big">{bn ? "সব কাজ" : "All homework"}</Link></TeacherPage>;
  const chat = myChats.find((c) => c.id === h.chatId);
  const students = studentsIn(chat, userById, rolls);
  const subOf = (sid: string) => submissions.find((x) => x.homeworkId === h.id && x.studentId === sid);
  const missing = students.filter((u) => !subOf(u.id));
  const remind = async (sid: string, name: string) => {
    const dm = await openDirect(sid);
    if (!dm) return;
    send(dm, bn ? `প্রিয় ${name}, "${h.title}" কাজটা এখনো জমা হয়নি। ${dueLabel(h.due, true, num)}।` : `Dear ${name}, "${h.title}" isn't handed in yet. ${dueLabel(h.due, false, String)}.`);
    setReminded((r) => [...r, sid]);
  };
  return (
    <TeacherPage title={h.title} sub={`${chat?.name ?? ""} · ${dueLabel(h.due, bn, num)}`}>
      <Link to="/work/homework" className="tk-back inline">‹ {bn ? "সব কাজ" : "All homework"}</Link>
      {h.details && <p className="tk-card">{h.details}</p>}
      <div className="tk-sum">
        <span><small>{bn ? "জমা দিয়েছে" : "Handed in"}</small><b>{num(students.length - missing.length)}</b></span>
        <span><small>{bn ? "বাকি" : "Not yet"}</small><b>{num(missing.length)}</b></span>
        <span><small>{bn ? "মোট" : "Total"}</small><b>{num(students.length)}</b></span>
      </div>
      <ul className="tk-list">
        {students.map((u) => {
          const sub = subOf(u.id);
          const r = rollOf(rolls, h.chatId, u.id);
          return (
            <li key={u.id} className={sub ? "tk-frow paid" : "tk-frow"}>
              <span className="tk-who"><b>{r ? `${num(r)}. ` : ""}{u.name}</b><small>{sub ? `✓ ${bn ? "জমা দিয়েছে" : "Handed in"}${sub.note ? ` · "${sub.note}"` : ""}` : bn ? "এখনো দেয়নি" : "Not yet"}</small></span>
              {sub?.photo && <SubPhoto sub={sub} />}
              {!sub && <button className="btn btn-ghost" disabled={reminded.includes(u.id)} onClick={() => void remind(u.id, u.name)}>{reminded.includes(u.id) ? (bn ? "✓ মনে করানো হয়েছে" : "✓ Reminded") : bn ? "মনে করিয়ে দিন" : "Remind"}</button>}
            </li>
          );
        })}
      </ul>
      <ExportBar title={`${h.title} — ${chat?.name ?? ""}`} subtitle={dueLabel(h.due, bn, num)} file={`homework-${h.title}`}
        header={[bn ? "রোল" : "Roll", bn ? "নাম" : "Name", bn ? "জমা" : "Handed in", bn ? "মন্তব্য" : "Note"]}
        rows={students.map((u) => [rollOf(rolls, h.chatId, u.id) ?? "", u.name, subOf(u.id) ? (bn ? "হ্যাঁ" : "Yes") : bn ? "না" : "No", subOf(u.id)?.note ?? ""])} />
      {sure ? (
        <div className="tk-confirm"><p>{bn ? "কাজ আর সব জমা মুছে যাবে। নিশ্চিত?" : "The homework and all hand-ins will be deleted. Sure?"}</p>
          <button className="btn tk-big danger-fill" onClick={() => { deleteHomework(h.id); history.back(); }}>{bn ? "হ্যাঁ, মুছুন" : "Yes, delete"}</button>
          <button className="btn btn-ghost tk-big" onClick={() => setSure(false)}>{bn ? "না" : "No"}</button></div>
      ) : <button className="linkish tk-del" onClick={() => setSure(true)}>{bn ? "কাজটা মুছুন" : "Delete homework"}</button>}
    </TeacherPage>
  );
}

function SubPhoto({ sub }: { sub: Submission }) {
  const url = useMediaUrl(sub.photo!.id, sub.photo!.path, sub.photo!.bucket);
  if (!url) return <span className="hint">{url === null ? "📷 —" : "…"}</span>;
  return <a href={url} target="_blank" rel="noopener noreferrer" className="sub-photo"><img src={url} alt="" /></a>;
}
