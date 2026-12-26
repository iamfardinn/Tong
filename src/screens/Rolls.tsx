import { useState } from "react";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import { rollOf, studentsIn } from "../data/teacher";
import { BatchPicker, NoBatches, TeacherPage, useBatches } from "../components/TeacherKit";
import { UserPic } from "../components/Avatar";

/** Roll numbers per batch: set once, then every list follows them. */
export default function Rolls() {
  const { lang, num } = useLang();
  const { myChats, userById, rolls, setRoll } = useStore();
  const batches = useBatches();
  const bn = lang === "bn";
  const [batch, setBatch] = useState(batches[0]?.id ?? "");
  const chat = myChats.find((c) => c.id === batch);
  const students = studentsIn(chat, userById, rolls);
  const autoFill = () => [...students].sort((a, b) => a.name.localeCompare(b.name)).forEach((u, i) => setRoll(batch, u.id, i + 1));
  return (
    <TeacherPage title={bn ? "রোল নম্বর" : "Roll numbers"} sub={bn ? "একবার রোল দিন। হাজিরা, নম্বর আর বেতনের তালিকা রোল অনুযায়ী সাজানো থাকবে।" : "Set roll numbers once. Attendance, marks and fee lists follow them."}>
      {!batches.length ? <NoBatches /> : (
        <>
          <BatchPicker value={batch} onChange={setBatch} />
          <button className="btn btn-ghost tk-big" onClick={autoFill}>{bn ? "নাম অনুযায়ী ১, ২, ৩… দিয়ে দিন" : "Number them 1, 2, 3… by name"}</button>
          <ul className="tk-list">
            {students.map((u) => (
              <li key={u.id} className="tk-slot">
                <span className="tk-who"><UserPic user={u} /><b>{u.name}</b></span>
                <label className="tk-mark"><small>{bn ? "রোল" : "Roll"}</small>
                  <input className="field tk-num" type="number" inputMode="numeric" min={1} max={9999} value={rollOf(rolls, batch, u.id) ?? ""} aria-label={`${u.name} ${bn ? "রোল" : "roll"}`}
                    onChange={(e) => setRoll(batch, u.id, e.target.value ? Math.max(1, Math.min(9999, Math.round(Number(e.target.value)))) : null)} />
                </label>
              </li>
            ))}
          </ul>
          {!students.length && <p className="tk-none">{bn ? "এই ব্যাচে কোনো শিক্ষার্থী নেই।" : "There are no students in this batch."}</p>}
          <p className="tk-hint">{bn ? `${num(students.filter((u) => rollOf(rolls, batch, u.id)).length)}/${num(students.length)} জনের রোল দেওয়া আছে।` : `${students.filter((u) => rollOf(rolls, batch, u.id)).length} of ${students.length} have a roll number.`}</p>
        </>
      )}
    </TeacherPage>
  );
}
