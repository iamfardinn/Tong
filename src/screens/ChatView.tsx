import { Fragment, useEffect, useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useBi, useLang } from "../i18n";
import { sample, useStore } from "../data/store";
import { dayKey } from "../data/practice";
import { useNow } from "../components/useNow";
import { Empty } from "../components/Empty";
import { Ronin } from "../components/Ink";
import { Sheet } from "../components/Sheet";
import { AiPic, ChatPic, UserPic } from "../components/Avatar";
import { MamaAnonNote } from "../components/Mama";
import { Bubble, useAuthor, usePreview } from "../components/Bubble";
import { Composer } from "../components/Composer";
import { groupTypeLabel } from "./Chats";
import type { Notice, Routine } from "../data/types";
import { clock, DAYS, nextClass } from "../data/teacher";
import { SUBJECTS } from "../data/syllabus";
import { ProfileCard } from "../components/ProfileCard";
import { dayLabel } from "../components/ChatRows";
import type { Message } from "../data/types";

const EMOJI = ["👍", "❤️", "😂", "😮", "🙏", "💯"];

export default function ChatView() {
  const { id } = useParams();
  const { t, num, lang } = useLang();
  const s = useStore();
  const { me, userById, send, startStudy, endStudy, online, hidden, reportMessage, block, aiTyping, markRead, muted, toggleMute, react, deleteMessage, notes, people, addMembers, notices, routines } = s;
  const [adding, setAdding] = useState<string[] | null>(null);
  const tx = useBi();
  const authorOf = useAuthor();
  const navigate = useNavigate();
  const { state } = useLocation() as { state?: { jump?: string } };
  const preview = usePreview();
  const bn = lang === "bn";
  const chat = s.myChats.find((c) => c.id === id);
  const list = s.messages.filter((m) => m.chatId === id && !hidden(m));
  const [menu, setMenu] = useState<Message | null>(null);
  const [asking, setAsking] = useState(false); // report was tapped once
  const [reply, setReply] = useState<Message | null>(null);
  const [toast, setToast] = useState("");
  const [study, setStudy] = useState(false);
  const [info, setInfo] = useState(false);
  const [topic, setTopic] = useState("");
  const [mins, setMins] = useState(45);
  const [burst, setBurst] = useState(false);
  const now = useNow();
  const scroller = useRef<HTMLDivElement>(null);
  // where unread messages began when the chat was opened
  const [readUpTo] = useState(() => s.lastRead[id ?? ""] ?? 0);
  const [openedAt] = useState(Date.now);
  const fresh = list.filter((m) => m.at > readUpTo && m.at <= openedAt && m.authorId !== me?.id);
  const firstNew = fresh[0]?.id, newCount = fresh.length;

  // Mama looks in when a friends/study group is opened (hello, welcome, birthdays, a quiet nudge)
  const mamaDaily = s.mamaDaily;
  useEffect(() => { if (chat?.kind === "group" && !chat.anonOnly) mamaDaily(chat.id); }, [chat?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!toast) return;
    const x = setTimeout(() => setToast(""), 6000);
    return () => clearTimeout(x);
  }, [toast]);
  useLayoutEffect(() => {
    const el = scroller.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [list.length, aiTyping]);
  useEffect(() => {
    if (id && chat) markRead(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, list.length, !chat]);
  useEffect(() => {
    if (state?.jump) jump(state.jump);
  }, [state?.jump]);

  function jump(mid: string) {
    const el = document.getElementById(`m-${mid}`);
    if (!el) return;
    el.scrollIntoView({ block: "center" });
    el.classList.remove("flashed");
    void el.offsetWidth; // restart the highlight
    el.classList.add("flashed");
  }

  if (!chat)
    return (
      <main className="page-pad">
        <Empty action={<Link to="/" className="btn btn-ghost">{t("backToChats")}</Link>}>{t("noChat")}</Empty>
      </main>
    );

  const on = chat.study && chat.study.endsAt > now ? chat.study : undefined;
  const left = on ? Math.max(0, on.endsAt - now) : 0;
  const two = (n: number) => num(String(Math.floor(n)).padStart(2, "0"));
  const members = chat.memberIds.map((x) => userById(x)).filter((u) => !!u);
  const isTeacher = chat.kind === "direct" && members[0]?.role === "teacher";
  const shared = list.filter((m) => m.media || m.noteId).reverse();
  const quiet = muted.includes(chat.id);
  const close = () => { setMenu(null); setAsking(false); };
  const say = (text: string, extra?: Parameters<typeof send>[2]) => { send(chat.id, text, { ...extra, replyTo: reply?.id }); setReply(null); };

  return (
    <main className="chat">
      <header className="chat-bar">
        <Link to={chat.anonOnly ? "/anon" : "/"} className="back" aria-label={t("backToChats")}>‹</Link>
        <button className="chat-who" onClick={() => setInfo(true)}>
          <ChatPic chat={chat} />
          <span>
            <h1>{chat.name}{chat.groupType && chat.groupType !== "friends" && <span className="group-tag">{tx(groupTypeLabel(chat.groupType)!)}</span>}</h1>
            <small>{chat.anonOnly ? (bn ? `${num(chat.memberIds.length)} জন · সবাই বেনামে` : `${chat.memberIds.length} people · everyone is anonymous`) : chat.kind === "group" ? members.map((u) => (u.id === me?.id ? t("you") : u.name)).join(", ") : isTeacher ? t("teacherBadge") : bn ? "সহপাঠী" : "Classmate"}</small>
          </span>
        </button>
        {!on && chat.kind === "group" && <button className="btn study-btn" onClick={() => setStudy(true)}>{bn ? "পড়া শুরু" : "Study"}</button>}
        {chat.kind === "direct" && me?.role === "student" && userById(chat.memberIds[0])?.role === "student" && <Link className="khata-btn" to={`/khata?with=${chat.memberIds[0]}`} aria-label={bn ? "ধার-বাকি খাতা" : "Udhar book"} title={bn ? "ধার-বাকি খাতা" : "Udhar book"}>📒</Link>}
      </header>

      {on && (
        <div className="study-strip" role="region" aria-label={t("studyOn")}>
          <span className="clock" aria-label={`${num(Math.floor(left / 60_000))} ${t("minutes")} ${t("studyLeft")}`}>{two(left / 60_000)}:{two((left % 60_000) / 1000)}</span>
          <span className="topic"><strong>{t("studyOn")}</strong><br />{on.topic}</span>
          <button onClick={() => endStudy(chat.id)}>{t("endSession")}</button>
        </div>
      )}
      <Pinned chatId={chat.id} notices={notices} routine={routines.find((r) => r.chatId === chat.id)} />
      {chat.anonOnly && <MamaAnonNote />}
      {!online && <p className="offline">{t("offlineBanner")}</p>}

      <div className="messages" ref={scroller} tabIndex={0} role="log" aria-label={chat.name}>
        {list.length === 0 && <p className="day">{bn ? "প্রথম মেসেজটা পাঠাও" : "Say hello"} 👋</p>}
        {list.map((m, i) => {
          const prev = list[i - 1];
          const newDay = !prev || dayKey(new Date(prev.at)) !== dayKey(new Date(m.at));
          const first = newDay || prev.authorId !== m.authorId || !!prev.anon !== !!m.anon || m.at - prev.at > 10 * 60_000 || m.id === firstNew;
          return (
            <Fragment key={m.id}>
              {newDay && <p className="day">{dayLabel(m.at, lang)}</p>}
              {m.id === firstNew && <p className="day unread-line">{bn ? `${num(newCount)}টি নতুন মেসেজ` : `${newCount} new ${newCount === 1 ? "message" : "messages"}`}</p>}
              <Bubble m={m} first={first} group={chat.kind === "group"} onMenu={() => setMenu(m)} onQuote={jump} />
            </Fragment>
          );
        })}
        {aiTyping === chat.id && (
          <div className="msg first from-ai" role="status"><div className="bub"><span className="who">{t("tutorTitle")}</span><span className="dots" aria-label={t("tutorThinking")}><i /><i /><i /></span></div></div>
        )}
      </div>

      {reply && (
        <div className="replying">
          <span><b>{authorOf(reply)}</b><span>{preview(reply)}</span></span>
          <button onClick={() => setReply(null)} aria-label={t("cancel")}>×</button>
        </div>
      )}
      <Composer onSend={(x, anon) => say(x, anon ? { anon } : undefined)} onExtra={(x) => say("", x)} canAnon={chat.kind === "group" && me?.role === "student" && !chat.anonOnly} forceAnon={chat.anonOnly} aiHint placeholder={chat.kind === "group" ? (bn ? "মেসেজ, বা @AI প্রশ্ন" : "Message, or ask @AI") : t("typeMessage")} />

      {toast && <div className="toast toast-long" role="status">{toast}</div>}
      {burst && (
        <div className="burst" aria-hidden="true"><span>{bn ? "শুরু!" : "GO!"}</span><Ronin /></div>
      )}

      {menu && (
        <Sheet title={preview(menu).slice(0, 60)} onClose={close}>
          <div className="emoji" role="group" aria-label={bn ? "রিঅ্যাকশন" : "React"}>
            {EMOJI.map((e) => <button key={e} aria-pressed={!!me && !!menu.reactions?.[e]?.includes(me.id)} onClick={() => { react(menu.id, e); close(); }}>{e}</button>)}
          </div>
          <div className="actions">
            <button onClick={() => { setReply(menu); close(); }}>{bn ? "উত্তর দাও" : "Reply"}</button>
            {menu.text && menu.authorId !== "ai" && <button onClick={() => navigate("/ai", { state: { question: menu.text } })}>{bn ? "AI টিউটরকে জিজ্ঞেস করো" : "Ask the AI tutor about this"}</button>}
            {menu.text && <button onClick={() => { navigator.clipboard?.writeText(menu.text).then(() => setToast(bn ? "কপি হয়েছে।" : "Copied."), () => setToast(bn ? "কপি করা যায়নি।" : "Couldn't copy.")); close(); }}>{bn ? "কপি করো" : "Copy text"}</button>}
            {menu.authorId === me?.id
              ? <button className="danger" onClick={() => { deleteMessage(menu.id); close(); }}>{bn ? "মুছে ফেলো" : "Delete"}</button>
              : <>
                <button className="danger report" onClick={() => { if (!asking) return setAsking(true); reportMessage(menu.id); close(); setToast(t("reportDone")); }}>{t(asking ? "reportAsk" : "report")}</button>
                {menu.authorId !== "ai" && <button className="danger block" onClick={() => { block(menu); close(); setToast(menu.anon ? (bn ? "এই বেনামে পাঠানো মানুষের মেসেজ আর দেখবে না।" : "You won't see this anonymous sender's messages again.") : (bn ? "ব্লক করা হয়েছে। এর মেসেজ আর দেখবে না।" : "Blocked. You won't see their messages again.")); }}>{menu.anon ? (bn ? "এই বেনামে পাঠানোকে ব্লক করো" : "Block this anonymous sender") : (bn ? "ব্লক করো" : "Block")}</button>}
              </>}
          </div>
        </Sheet>
      )}

      {info && (
        <Sheet title={chat.name} onClose={() => setInfo(false)}>
          {chat.kind === "direct" && members[0] && <ProfileCard user={members[0]} school={sample.schools.find((x) => x.id === members[0]!.schoolId)?.name[lang]} />}
          <div className="actions">
            <button aria-pressed={quiet} onClick={() => toggleMute(chat.id)}>{quiet ? (bn ? "🔔 নোটিফিকেশন চালু করো" : "🔔 Unmute") : bn ? "🔕 নোটিফিকেশন বন্ধ করো" : "🔕 Mute"}</button>
          </div>
          <h3 className="rows-title">{bn ? "শেয়ার করা জিনিস" : "Shared here"}</h3>
          {shared.length ? (
            <ul className="pick-list">
              {shared.map((m) => (
                <li key={m.id}><button onClick={() => { if (m.noteId && notes.some((n) => n.id === m.noteId)) navigate(`/notes/${m.noteId}`); else { setInfo(false); jump(m.id); } }}><b>{preview(m)}</b><small>{m.authorId === me?.id ? t("you") : userById(m.authorId)?.name} · {dayLabel(m.at, lang)}</small></button></li>
              ))}
            </ul>
          ) : <p className="rows-none">{bn ? "ছবি, ফাইল আর নোট পাঠালে এখানে জমা থাকবে।" : "Photos, files and notes sent here are collected in this list."}</p>}
          <h3 className="rows-title">{chat.kind === "group" ? `${num(members.length)} ${t("members")}` : bn ? "যার সাথে চ্যাট" : "In this chat"}</h3>
          {chat.kind === "group" && !chat.anonOnly && !chat.open && (chat.createdBy === me?.id || me?.role === "teacher") && (
            adding ? (
              <div className="form add-people">
                <p className="hint" style={{ margin: 0 }}>{bn ? "কাকে যোগ করবে?" : "Who should join?"}</p>
                <ul className="people">
                  {people.filter((u) => !chat.memberIds.includes(u.id) && (chat.groupType !== "teachers" || u.role === "teacher")).map((u) => (
                    <li key={u.id}><button className="person" aria-pressed={adding.includes(u.id)} onClick={() => setAdding(adding.includes(u.id) ? adding.filter((x) => x !== u.id) : [...adding, u.id])}><UserPic user={u} /><span><b>{u.name}</b><small>{u.role === "teacher" ? t("teacherBadge") : bn ? "শিক্ষার্থী" : "Student"}</small></span><i aria-hidden="true">{adding.includes(u.id) ? "✓" : ""}</i></button></li>
                  ))}
                </ul>
                <button className="btn btn-block" disabled={!adding.length} onClick={() => { addMembers(chat.id, adding); setAdding(null); }}>{bn ? "যোগ করো" : "Add to group"}</button>
              </div>
            ) : <button className="btn btn-ghost btn-block add-people-btn" onClick={() => setAdding([])}>+ {bn ? "মানুষ যোগ করো" : "Add people"}</button>
          )}
          <ul className="people">
            {members.map((u) => <li key={u.id} className="person"><UserPic user={u} /><span><b>{u.id === me?.id ? t("you") : u.name}</b><small>{u.role === "teacher" ? t("teacherBadge") : bn ? "শিক্ষার্থী" : "Student"}</small></span></li>)}
            {chat.kind === "group" && <li className="person"><AiPic /><span><b>{t("tutorTitle")}</b><small>{bn ? "শুধু @AI লেখা মেসেজ পড়ে" : "Only reads messages that say @AI"}</small></span></li>}
          </ul>
        </Sheet>
      )}

      {study && (
        <Sheet title={t("startStudy")} onClose={() => setStudy(false)}>
          <form
            className="form"
            onSubmit={(e) => {
              e.preventDefault();
              startStudy(chat.id, topic.trim() || chat.name, mins);
              setStudy(false);
              // one orchestrated moment: a manga "start!" burst, skipped for reduced motion
              if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
                setBurst(true);
                setTimeout(() => setBurst(false), 1300);
              }
            }}
          >
            <label>
              {t("studyTopic")}
              <input className="field" value={topic} onChange={(e) => setTopic(e.target.value)} placeholder={t("studyTopicPh")} autoFocus />
            </label>
            <div className="seg" role="group" aria-label={t("minutes")}>
              {[25, 45, 60, 90].map((m) => <button type="button" key={m} aria-pressed={mins === m} onClick={() => setMins(m)}>{num(m)} {t("minutes")}</button>)}
            </div>
            <div style={{ display: "flex", gap: 8 }}>
              <button className="btn" type="submit" style={{ flex: 1 }}>{t("start")}</button>
              <button className="btn btn-ghost" type="button" onClick={() => setStudy(false)}>{t("cancel")}</button>
            </div>
          </form>
        </Sheet>
      )}
    </main>
  );
}

/** A teacher's latest notice (pinned) and the batch's next class. */
function Pinned({ chatId, notices, routine }: { chatId: string; notices: Notice[]; routine?: Routine }) {
  const { lang, num } = useLang();
  const [open, setOpen] = useState(false);
  const [hidden, setHidden] = useState(() => localStorage.getItem(`pin-hidden-${chatId}`) ?? "");
  const bn = lang === "bn";
  const { me, homework, submissions, progress, chats, userById } = useStore();
  const tx = useBi();
  const notice = notices.filter((n) => n.chatId === chatId && Date.now() - n.at < 30 * 24 * 3600_000).sort((a, b) => b.at - a.at)[0];
  const next = nextClass(routine);
  const showNotice = notice && hidden !== notice.id;
  const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const todo = me?.role === "student" ? homework.filter((h) => h.chatId === chatId && (!h.due || h.due >= ymd(new Date())) && !submissions.some((x) => x.homeworkId === h.id && x.studentId === me.id)).length : 0;
  // how far the class has got, per subject: "Physics: chapter 3"
  const done = progress.filter((p) => p.chatId === chatId);
  const reach = SUBJECTS.map((s) => ({ s, last: s.chapters.filter((c) => done.some((d) => d.chapterId === c.id)).at(-1) })).filter((x) => x.last);
  // a private chat with a teacher who keeps office hours, at night
  const chat = chats.find((c) => c.id === chatId);
  const other = chat?.kind === "direct" ? userById(chat.memberIds[0]) : undefined;
  const h = new Date().getHours();
  const teacherAsleep = !!other?.quietHours && other.role === "teacher" && (h >= 22 || h < 7) && me?.role === "student";
  if (!showNotice && !next && !todo && !reach.length && !teacherAsleep) return null;
  return (
    <div className="pinned" role="region" aria-label={bn ? "আটকানো নোটিশ" : "Pinned notice"}>
      {showNotice && (
        <div className="pin-notice">
          <button className={open ? "pin-text open" : "pin-text"} onClick={() => setOpen(!open)} aria-expanded={open}><span aria-hidden="true">📌</span> {notice.text}</button>
          <button className="pin-x" aria-label={bn ? "নোটিশ লুকাও" : "Hide notice"} onClick={() => { localStorage.setItem(`pin-hidden-${chatId}`, notice.id); setHidden(notice.id); }}>×</button>
        </div>
      )}
      {teacherAsleep && <p className="pin-next">🌙 {bn ? `${other!.name} রাত ১০টা থেকে সকাল ৭টা মেসেজ দেখেন না। মেসেজ রেখে দাও, সকালে উত্তর পাবে।` : `${other!.name} doesn't read messages from 10 pm to 7 am. Leave your message; you'll get a reply in the morning.`}</p>}
      {todo > 0 && <p className="pin-next"><Link to="/practice/homework">📒 {bn ? `${num(todo)}টি বাড়ির কাজ জমা দিতে হবে ›` : `${todo} homework to hand in ›`}</Link></p>}
      {reach.length > 0 && <p className="pin-next">📚 {bn ? "ক্লাস যতদূর এগিয়েছে" : "Class has reached"}: {reach.map((x) => `${tx(x.s.name)} ${bn ? "অধ্যায়" : "ch"} ${num(x.last!.n)}`).join(" · ")}</p>}
      {next && <p className="pin-next">🗓️ {bn ? "পরের ক্লাস" : "Next class"}: <b>{DAYS[next.slot.day][lang]} {clock(next.slot.time, lang, num)}</b> · {next.slot.subject}{next.slot.place ? ` · ${next.slot.place}` : ""}</p>}
    </div>
  );
}
