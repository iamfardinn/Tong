import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import { TeacherPage, useBatches } from "../components/TeacherKit";
import { monthKey, nextClass, clock, DAYS, studentsIn } from "../data/teacher";

/** A teacher's home: every tool is one big button. */
export default function Work() {
  const { lang, num } = useLang();
  const { me, classExams, feePlans, feePayments, routines, userById } = useStore();
  const batches = useBatches();
  const bn = lang === "bn";
  const ids = new Set(batches.map((b) => b.id));
  const unmarked = classExams.filter((e) => e.teacherId === me?.id && !e.sentAt).length;
  const month = monthKey();
  const due = batches.reduce((n, b) => {
    if (!feePlans.some((p) => p.chatId === b.id)) return n;
    return n + studentsIn(b, userById).filter((u) => !feePayments.some((p) => p.chatId === b.id && p.studentId === u.id && p.month === month)).length;
  }, 0);
  const next = routines.filter((r) => ids.has(r.chatId)).map((r) => ({ r, n: nextClass(r) })).filter((x) => x.n).sort((a, b) => a.n!.at.getTime() - b.n!.at.getTime())[0];

  const tools = [
    { to: "/work/marks", icon: "📝", title: bn ? "নম্বর ও ফলাফল" : "Marks & results", sub: unmarked ? (bn ? `${num(unmarked)}টি পরীক্ষার ফল পাঠানো বাকি` : `${unmarked} exam${unmarked > 1 ? "s" : ""} not sent yet`) : bn ? "পরীক্ষার নম্বর দিন, গ্রেড নিজে হবে" : "Type marks, grades are worked out" },
    { to: "/work/fees", icon: "💰", title: bn ? "বেতন" : "Fees", sub: due ? (bn ? `এই মাসে ${num(due)} জনের বাকি` : `${due} not paid this month`) : bn ? "কে দিল, কে বাকি" : "Who paid, who hasn't" },
    { to: "/work/notices", icon: "📢", title: bn ? "নোটিশ" : "Notices", sub: bn ? "পুরো ব্যাচকে একসাথে জানান" : "Tell the whole batch at once" },
    { to: "/work/routine", icon: "🗓️", title: bn ? "ক্লাস রুটিন" : "Class routine", sub: next ? `${bn ? "পরের ক্লাস" : "Next"}: ${DAYS[next.n!.slot.day][lang]} ${clock(next.n!.slot.time, lang, num)}` : bn ? "সপ্তাহের ক্লাসের সময়" : "Weekly class times" },
    { to: "/teachers", icon: "📒", title: bn ? "নোট শেয়ার" : "Share notes", sub: bn ? "শিক্ষার্থীদের নোট দিন" : "Give notes to students" },
    { to: "/", icon: "👥", title: bn ? "ব্যাচ ও চ্যাট" : "Batches & chats", sub: bn ? `${num(batches.length)}টি ব্যাচ` : `${batches.length} batch${batches.length === 1 ? "" : "es"}` },
  ];
  return (
    <TeacherPage back={false} title={bn ? "আমার কাজ" : "My work"} sub={bn ? `${me?.name ?? ""}, আজ কী করবেন?` : `${me?.name ?? ""}, what would you like to do?`}>
      <ul className="tk-tools">
        {tools.map((x) => (
          <li key={x.to}>
            <Link to={x.to} className="tk-tool">
              <span className="tk-ico" aria-hidden="true">{x.icon}</span>
              <span><b>{x.title}</b><small>{x.sub}</small></span>
              <span className="tk-go" aria-hidden="true">›</span>
            </Link>
          </li>
        ))}
      </ul>
    </TeacherPage>
  );
}
