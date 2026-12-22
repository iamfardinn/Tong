import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import { monthKey, monthName, resultOf } from "../data/teacher";
import { TopBar } from "../components/TopBar";
import { PageHead } from "../components/PageHead";
import { taka } from "../components/TeacherKit";
import { METHODS } from "./Fees";

/** A student's own exam results and fees. Nobody else's are ever here. */
export default function MyResults() {
  const { lang, num } = useLang();
  const { me, classExams, feePlans, feePayments, myChats, userById } = useStore();
  const bn = lang === "bn";
  const mine = classExams.filter((e) => e.sentAt && e.marks[me?.id ?? ""]).sort((a, b) => b.date.localeCompare(a.date));
  const month = monthKey();
  const myBatches = myChats.filter((c) => feePlans.some((p) => p.chatId === c.id));
  const pName = (n: string) => (n === "Total" ? (bn ? "মোট" : "Total") : n);
  return (
    <main className="page-pad tk">
      <TopBar />
      <PageHead kanji="帳面" title={bn ? "আমার ফলাফল ও বেতন" : "My results & fees"}>
        <Link to="/practice" className="crumb">‹ {bn ? "পড়া" : "Study"}</Link>
        <p>{bn ? "শুধু তুমি তোমার নম্বর আর বেতনের হিসাব দেখতে পাও।" : "Only you can see your marks and fees."}</p>
      </PageHead>
      <div className="tk-body">
        <h2 className="tk-h2">{bn ? "পরীক্ষার ফলাফল" : "Exam results"}</h2>
        {mine.length ? (
          <ul className="tk-list">
            {mine.map((e) => {
              const r = resultOf(e, me!.id);
              const row = e.marks[me!.id] ?? [];
              return (
                <li key={e.id} className="tk-result">
                  <span>
                    <b>{e.title}</b>
                    <small>{userById(e.teacherId)?.name ?? ""} · {num(e.date.split("-").reverse().join("/"))}</small>
                    <small>{e.parts.map((p, i) => `${pName(p.name)}: ${row[i] ?? "—"}/${p.full}`).map((x) => num(x)).join(" · ")}</small>
                  </span>
                  <span className={`tk-grade g-${r.grade.replace("+", "p").replace("-", "m")}`}>
                    <b>{r.total === null ? "—" : `${num(r.total)}/${num(r.full)}`}</b>
                    <small>{r.grade}{r.gpa !== null ? ` · GPA ${num(r.gpa.toFixed(2))}` : ""}</small>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : <p className="tk-none">{bn ? "শিক্ষক ফল পাঠালে এখানে দেখবে।" : "Results appear here when your teacher sends them."}</p>}

        <h2 className="tk-h2">{bn ? "বেতন" : "Fees"}</h2>
        {myBatches.length ? myBatches.map((c) => {
          const plan = feePlans.find((p) => p.chatId === c.id)!;
          const pays = feePayments.filter((p) => p.chatId === c.id && p.studentId === me?.id).sort((a, b) => b.month.localeCompare(a.month));
          const paidNow = pays.some((p) => p.month === month);
          return (
            <section key={c.id} className="tk-card">
              <p className="tk-fee-head"><b>{c.name}</b> · {taka(plan.amount, num)}{bn ? " / মাস" : " a month"}</p>
              <p className={paidNow ? "tk-ok" : "tk-due"}>{paidNow ? `✓ ${monthName(month, lang, num)} ${bn ? "দেওয়া হয়েছে" : "paid"}` : `${monthName(month, lang, num)} ${bn ? "বাকি" : "not paid yet"}`}</p>
              {pays.length > 0 && (
                <ul className="tk-paylist">
                  {pays.map((p) => <li key={p.month}>{monthName(p.month, lang, num)} · {taka(p.amount, num)} · {METHODS.find((m) => m.id === p.method)?.[lang]}</li>)}
                </ul>
              )}
            </section>
          );
        }) : <p className="tk-none">{bn ? "কোনো ব্যাচের বেতনের হিসাব নেই।" : "No batch fees recorded."}</p>}
      </div>
    </main>
  );
}
