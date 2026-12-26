import { useState } from "react";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import type { User } from "../data/types";
import { monthKey, monthName, rollOf, studentsIn } from "../data/teacher";
import { BatchPicker, NoBatches, TeacherPage, useBatches } from "../components/TeacherKit";
import { ExportBar } from "../components/ExportBar";

const dayKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const shiftDay = (key: string, by: number) => { const [y, m, d] = key.split("-").map(Number); return dayKey(new Date(y, m - 1, d + by)); };

/** Attendance by roll: everyone is present until you tap the absent ones. Saves by itself. */
export default function Attendance() {
  const { lang, num } = useLang();
  const { myChats, userById, rolls, attendance, saveAttendance, openDirect, send } = useStore();
  const batches = useBatches();
  const bn = lang === "bn";
  const [batch, setBatch] = useState(batches[0]?.id ?? "");
  const [day, setDay] = useState(dayKey(new Date()));
  const [view, setView] = useState<"day" | "month">("day");
  const [nudged, setNudged] = useState<string[]>([]);
  const chat = myChats.find((c) => c.id === batch);
  const students = studentsIn(chat, userById, rolls);
  const today = dayKey(new Date());
  const rec = attendance.find((a) => a.chatId === batch && a.day === day);
  const absent = rec?.absent ?? [];
  const toggle = (id: string) => saveAttendance(batch, day, absent.includes(id) ? absent.filter((x) => x !== id) : [...absent, id]);
  const dateLabel = (k: string) => { const [y, m, d] = k.split("-").map(Number); return new Date(y, m - 1, d).toLocaleDateString(bn ? "bn-BD" : "en-GB", { weekday: "long", day: "numeric", month: "long" }); };

  // this month
  const month = monthKey(new Date(day));
  const days = attendance.filter((a) => a.chatId === batch && a.day.startsWith(month)).sort((a, b) => a.day.localeCompare(b.day));
  const pct = (u: User) => (days.length ? Math.round((days.filter((d) => !d.absent.includes(u.id)).length / days.length) * 100) : null);
  const streak = (u: User) => { let n = 0; for (const d of [...attendance.filter((a) => a.chatId === batch)].sort((a, b) => b.day.localeCompare(a.day))) { if (d.absent.includes(u.id)) n++; else break; } return n; };
  const nudge = async (u: User) => {
    const id = await openDirect(u.id);
    if (!id) return;
    send(id, bn ? `প্রিয় ${u.name}, কয়েক দিন তোমাকে ক্লাসে দেখছি না। সব ঠিক আছে তো? কোনো সমস্যা হলে জানিও।` : `Dear ${u.name}, I haven't seen you in class for a few days. Is everything all right? Let me know if something is wrong.`);
    setNudged((n) => [...n, u.id]);
  };
  const roll = (u: User) => rollOf(rolls, batch, u.id);

  return (
    <TeacherPage title={bn ? "হাজিরা" : "Attendance"} sub={bn ? "সবাই উপস্থিত ধরা আছে। শুধু যারা আসেনি তাদের নাম চাপুন। নিজে থেকেই সেভ হয়।" : "Everyone starts as present. Just tap the ones who are absent. It saves by itself."}>
      {!batches.length ? <NoBatches /> : (
        <>
          <BatchPicker value={batch} onChange={setBatch} />
          <div className="tk-chips" role="group" aria-label={bn ? "দেখুন" : "View"}>
            <button aria-pressed={view === "day"} onClick={() => setView("day")}>{bn ? "আজকের হাজিরা" : "Take attendance"}</button>
            <button aria-pressed={view === "month"} onClick={() => setView("month")}>{bn ? "মাসের হিসাব" : "This month"}</button>
          </div>
          {view === "day" ? (
            <>
              <div className="tk-month">
                <button className="btn btn-ghost" onClick={() => setDay(shiftDay(day, -1))} aria-label={bn ? "আগের দিন" : "Previous day"}>‹</button>
                <b>{day === today ? (bn ? "আজ · " : "Today · ") : ""}{dateLabel(day)}</b>
                <button className="btn btn-ghost" onClick={() => setDay(shiftDay(day, 1))} disabled={day >= today} aria-label={bn ? "পরের দিন" : "Next day"}>›</button>
              </div>
              <div className="tk-sum">
                <span><small>{bn ? "উপস্থিত" : "Present"}</small><b>{num(students.length - absent.length)}</b></span>
                <span><small>{bn ? "অনুপস্থিত" : "Absent"}</small><b>{num(absent.length)}</b></span>
                <span><small>{bn ? "মোট" : "Total"}</small><b>{num(students.length)}</b></span>
              </div>
              <ul className="att-grid">
                {students.map((u) => {
                  const off = absent.includes(u.id);
                  return (
                    <li key={u.id}>
                      <button className={off ? "att off" : "att"} aria-pressed={off} onClick={() => toggle(u.id)} aria-label={`${roll(u) ? `${bn ? "রোল" : "Roll"} ${roll(u)}, ` : ""}${u.name}: ${off ? (bn ? "অনুপস্থিত" : "absent") : bn ? "উপস্থিত" : "present"}`}>
                        <span className="att-roll">{roll(u) ? num(roll(u)!) : "–"}</span>
                        <span className="att-name">{u.name}</span>
                        <span className="att-mark" aria-hidden="true">{off ? "✗" : "✓"}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
              {!rec && students.length > 0 && <p className="tk-hint">{bn ? "এই দিনের হাজিরা এখনো সেভ হয়নি।" : "This day isn't saved yet."} <button className="linkish" onClick={() => saveAttendance(batch, day, [])}>{bn ? "সবাই উপস্থিত — সেভ করুন" : "Everyone present — save"}</button></p>}
              {rec && <p className="tk-ok">✓ {bn ? "সেভ হয়েছে" : "Saved"}</p>}
            </>
          ) : (
            <>
              <p className="tk-label">{monthName(month, lang, num)} · {bn ? `${num(days.length)} দিন ক্লাস` : `${days.length} class days`}</p>
              <ul className="tk-list">
                {students.map((u) => {
                  const p = pct(u);
                  const s = streak(u);
                  return (
                    <li key={u.id} className="tk-slot">
                      <span><b>{roll(u) ? `${num(roll(u)!)}. ` : ""}{u.name}</b>
                        <small>{p === null ? "—" : `${num(p)}% ${bn ? "উপস্থিত" : "present"}`}{s >= 3 ? ` · ${bn ? `পরপর ${num(s)} দিন আসেনি` : `absent ${s} days in a row`}` : ""}</small></span>
                      {s >= 3 && <button className="btn btn-ghost" disabled={nudged.includes(u.id)} onClick={() => void nudge(u)}>{nudged.includes(u.id) ? (bn ? "✓ খোঁজ নেওয়া হয়েছে" : "✓ Checked in") : bn ? "খোঁজ নিন" : "Check in"}</button>}
                    </li>
                  );
                })}
              </ul>
              <ExportBar
                title={`${chat?.name ?? ""} — ${bn ? "হাজিরা" : "Attendance"}`} subtitle={monthName(month, lang, num)} file={`attendance-${chat?.name ?? ""}-${month}`}
                header={[bn ? "রোল" : "Roll", bn ? "নাম" : "Name", ...days.map((d) => d.day.slice(8)), bn ? "উপস্থিত %" : "Present %"]}
                rows={students.map((u) => [roll(u) ?? "", u.name, ...days.map((d) => (d.absent.includes(u.id) ? "A" : "P")), pct(u) ?? ""])}
              />
            </>
          )}
        </>
      )}
    </TeacherPage>
  );
}
