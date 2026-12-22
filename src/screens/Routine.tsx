import { useState } from "react";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import type { RoutineSlot } from "../data/types";
import { clock, DAYS } from "../data/teacher";
import { BatchPicker, NoBatches, TeacherPage, useBatches } from "../components/TeacherKit";

/** Weekly class times for a batch. Students see the next class in the batch chat. */
export default function Routine() {
  const { lang, num } = useLang();
  const { routines, saveRoutine } = useStore();
  const batches = useBatches();
  const bn = lang === "bn";
  const [batch, setBatch] = useState(batches[0]?.id ?? "");
  const slots = routines.find((r) => r.chatId === batch)?.slots ?? [];
  const [day, setDay] = useState(0);
  const [time, setTime] = useState("16:00");
  const [subject, setSubject] = useState("");
  const [place, setPlace] = useState("");
  const add = () => { if (!subject.trim()) return; const s: RoutineSlot = { day, time, subject: subject.trim(), ...(place.trim() ? { place: place.trim() } : {}) }; saveRoutine(batch, [...slots, s]); setSubject(""); setPlace(""); };
  return (
    <TeacherPage title={bn ? "ক্লাস রুটিন" : "Class routine"} sub={bn ? "সপ্তাহে কবে কখন ক্লাস। শিক্ষার্থীরা চ্যাটে পরের ক্লাসের সময় দেখবে।" : "Which days and times you teach. Students see the next class in the batch chat."}>
      {!batches.length ? <NoBatches /> : (
        <>
          <BatchPicker value={batch} onChange={setBatch} />
          {slots.length ? (
            <ul className="tk-list">
              {slots.map((s, i) => (
                <li key={i} className="tk-slot">
                  <span><b>{DAYS[s.day][lang]} · {clock(s.time, lang, num)}</b><small>{s.subject}{s.place ? ` · ${s.place}` : ""}</small></span>
                  <button className="btn btn-ghost" onClick={() => saveRoutine(batch, slots.filter((_, k) => k !== i))}>{bn ? "সরান" : "Remove"}</button>
                </li>
              ))}
            </ul>
          ) : <p className="tk-none">{bn ? "এখনো কোনো ক্লাস যোগ করা হয়নি।" : "No classes added yet."}</p>}
          <form className="tk-card form" onSubmit={(e) => { e.preventDefault(); add(); }}>
            <h2 className="tk-h2">{bn ? "ক্লাস যোগ করুন" : "Add a class"}</h2>
            <span className="tk-label">{bn ? "কোন দিন?" : "Which day?"}</span>
            <div className="tk-chips tk-days">{DAYS.map((d, i) => <button type="button" key={i} aria-pressed={day === i} onClick={() => setDay(i)}>{d[lang]}</button>)}</div>
            <label className="tk-label">{bn ? "কয়টায়?" : "What time?"}<input className="field tk-wide" type="time" value={time} onChange={(e) => setTime(e.target.value)} /></label>
            <label className="tk-label">{bn ? "বিষয়" : "Subject"}<input className="field" value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={bn ? "যেমন: পদার্থবিজ্ঞান" : "e.g. Physics"} maxLength={60} /></label>
            <label className="tk-label">{bn ? "কোথায়? (না দিলেও চলবে)" : "Where? (optional)"}<input className="field" value={place} onChange={(e) => setPlace(e.target.value)} placeholder={bn ? "যেমন: ৩ নম্বর রুম" : "e.g. Room 3"} maxLength={60} /></label>
            <button className="btn tk-big tk-primary" disabled={!subject.trim()}>+ {bn ? "যোগ করুন" : "Add"}</button>
          </form>
        </>
      )}
    </TeacherPage>
  );
}
