import { Link } from "react-router-dom";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import { TeacherPage, useBatches } from "../components/TeacherKit";
import { clock, DAYS, monthKey, nextClass, studentsIn } from "../data/teacher";

const todayKey = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/** A teacher's home: "Today" first (what needs doing now), then every tool as one big button. */
export default function Work() {
  const { lang, num } = useLang();
  const { me, classExams, feePlans, feePayments, routines, userById, rolls, attendance, homework, submissions, pending, unread, myChats } = useStore();
  const batches = useBatches();
  const bn = lang === "bn";
  const ids = new Set(batches.map((b) => b.id));
  const now = new Date();
  const today = todayKey();
  const unsent = classExams.filter((e) => e.teacherId === me?.id && !e.sentAt).length;
  const month = monthKey();
  const due = batches.reduce((n, b) => (feePlans.some((p) => p.chatId === b.id) ? n + studentsIn(b, userById, rolls).filter((u) => !feePayments.some((p) => p.chatId === b.id && p.studentId === u.id && p.month === month)).length : n), 0);
  // today's classes from the routine
  const todays = routines.filter((r) => ids.has(r.chatId)).flatMap((r) => r.slots.filter((s) => s.day === now.getDay()).map((s) => ({ r, s }))).sort((a, b) => a.s.time.localeCompare(b.s.time));
  const noAttendance = [...new Set(todays.map((x) => x.r.chatId))].filter((id) => !attendance.some((a) => a.chatId === id && a.day === today));
  const hwOpen = homework.filter((h) => ids.has(h.chatId) && (!h.due || h.due >= today));
  const hwWaiting = hwOpen.reduce((n, h) => n + Math.max(0, studentsIn(myChats.find((c) => c.id === h.chatId), userById, rolls).length - submissions.filter((x) => x.homeworkId === h.id).length), 0);
  const unreadMsgs = batches.reduce((n, b) => n + unread(b.id), 0);
  const next = routines.filter((r) => ids.has(r.chatId)).map((r) => ({ r, n: nextClass(r) })).filter((x) => x.n).sort((a, b) => a.n!.at.getTime() - b.n!.at.getTime())[0];
  const name = (id: string) => batches.find((b) => b.id === id)?.name ?? "";

  const todo = [
    ...todays.map(({ r, s }) => ({ to: "/work/attendance", icon: "🕓", text: `${clock(s.time, lang, num)} · ${name(r.chatId)} · ${s.subject}${s.place ? ` · ${s.place}` : ""}`, tag: bn ? "আজ ক্লাস" : "Class today" })),
    ...(noAttendance.length ? [{ to: "/work/attendance", icon: "✋", text: bn ? `${noAttendance.map(name).join(", ")}: আজকের হাজিরা নেওয়া হয়নি` : `${noAttendance.map(name).join(", ")}: today's attendance not taken`, tag: bn ? "হাজিরা" : "Attendance" }] : []),
    ...(due ? [{ to: "/work/fees", icon: "💰", text: bn ? `এই মাসে ${num(due)} জনের বেতন বাকি` : `${due} fees not paid this month`, tag: bn ? "বেতন" : "Fees" }] : []),
    ...(unsent ? [{ to: "/work/marks", icon: "📝", text: bn ? `${num(unsent)}টি পরীক্ষার ফল পাঠানো বাকি` : `${unsent} exam result${unsent > 1 ? "s" : ""} not sent`, tag: bn ? "ফলাফল" : "Results" }] : []),
    ...(hwWaiting ? [{ to: "/work/homework", icon: "📒", text: bn ? `${num(hwWaiting)}টি বাড়ির কাজ এখনো জমা হয়নি` : `${hwWaiting} homework hand-ins still missing`, tag: bn ? "বাড়ির কাজ" : "Homework" }] : []),
    ...(unreadMsgs ? [{ to: "/", icon: "💬", text: bn ? `ব্যাচে ${num(unreadMsgs)}টি নতুন মেসেজ` : `${unreadMsgs} new message${unreadMsgs > 1 ? "s" : ""} in your batches`, tag: bn ? "চ্যাট" : "Chats" }] : []),
  ];

  const tools = [
    { to: "/work/attendance", icon: "✋", title: bn ? "হাজিরা" : "Attendance", sub: bn ? "রোল ধরে, শুধু অনুপস্থিতদের চাপুন" : "By roll, tap only who's absent" },
    { to: "/work/marks", icon: "📝", title: bn ? "নম্বর ও ফলাফল" : "Marks & results", sub: bn ? "নম্বর দিন, গ্রেড নিজে হবে" : "Type marks, grades are worked out" },
    { to: "/work/homework", icon: "📒", title: bn ? "বাড়ির কাজ" : "Homework", sub: bn ? "কাজ দিন, কে জমা দিল দেখুন" : "Give it, see who handed it in" },
    { to: "/work/fees", icon: "💰", title: bn ? "বেতন" : "Fees", sub: bn ? "কে দিল, কে বাকি" : "Who paid, who hasn't" },
    { to: "/work/notices", icon: "📢", title: bn ? "নোটিশ" : "Notices", sub: bn ? "তৈরি নোটিশ বেছে এক চাপে পাঠান" : "Ready-made notices, one tap" },
    { to: "/teachers", icon: "📷", title: bn ? "নোট ও ছবি শেয়ার" : "Share notes & photos", sub: bn ? "বোর্ড বা খাতার ছবি পাঠান" : "Send a photo of the board or notes" },
    { to: "/work/syllabus", icon: "📚", title: bn ? "সিলেবাস কতদূর" : "Syllabus progress", sub: bn ? "শেষ হওয়া অধ্যায়ে টিক দিন" : "Tick finished chapters" },
    { to: "/work/paper", icon: "🧾", title: bn ? "প্রশ্নপত্র বানান" : "Make a question paper", sub: bn ? "প্রিন্ট করার মতো, উত্তরপত্রসহ" : "Printable, with an answer key" },
    { to: "/work/routine", icon: "🗓️", title: bn ? "ক্লাস রুটিন" : "Class routine", sub: next ? `${bn ? "পরের ক্লাস" : "Next"}: ${DAYS[next.n!.slot.day][lang]} ${clock(next.n!.slot.time, lang, num)}` : bn ? "সপ্তাহের ক্লাসের সময়" : "Weekly class times" },
    { to: "/work/rolls", icon: "🔢", title: bn ? "রোল নম্বর" : "Roll numbers", sub: bn ? "একবার দিন, সব তালিকা রোল ধরে" : "Set once, every list follows" },
  ];
  return (
    <TeacherPage back={false} title={bn ? "আমার কাজ" : "My work"} sub={bn ? `${me?.name ?? ""}, আজ ${now.toLocaleDateString("bn-BD", { weekday: "long", day: "numeric", month: "long" })}` : `${me?.name ?? ""}, ${now.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}`}>
      {pending.length > 0 && <p className="tk-due" role="status">⏳ {bn ? `ইন্টারনেট নেই। ${num(pending.length)}টি পরিবর্তন জমা আছে, নেট এলেই নিজে থেকে চলে যাবে।` : `No internet. ${pending.length} change${pending.length > 1 ? "s are" : " is"} saved and will be sent when you're back online.`}</p>}
      <section className="tk-today" aria-labelledby="today-h">
        <h2 className="tk-h2" id="today-h">☀️ {bn ? "আজ" : "Today"}</h2>
        {todo.length ? (
          <ul className="tk-list">
            {todo.map((x, i) => (
              <li key={i}><Link to={x.to} className="tk-row today-row"><span className="today-ico" aria-hidden="true">{x.icon}</span><span><b>{x.text}</b></span><span className="tk-pill">{x.tag}</span></Link></li>
            ))}
          </ul>
        ) : <p className="tk-ok">✓ {bn ? "আজ আর কিছু বাকি নেই। ভালো থাকবেন!" : "Nothing left for today. Well done!"}</p>}
      </section>
      <h2 className="tk-h2">{bn ? "সব কাজ" : "All tools"}</h2>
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
