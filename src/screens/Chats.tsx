import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useBi, useLang } from "../i18n";
import type { Bi, GroupType, User } from "../data/types";
import { useStore } from "../data/store";
import { OfflineBanner, TopBar } from "../components/TopBar";
import { ChatRows, type Filter } from "../components/ChatRows";
import { UserPic } from "../components/Avatar";
import { Sheet } from "../components/Sheet";
import { Mask } from "../components/Bubble";

import { levelOf } from "../data/karma";
import { MamaCard } from "../components/Mama";
import { SkyWindow } from "../components/SkyWindow";
import { freshSkies } from "../data/sky";
const ChaIntro = lazy(() => import("./Levels").then((m) => ({ default: m.ChaIntro })));

export default function Chats({ anon = false }: { anon?: boolean }) {
  const { t, lang } = useLang();
  const { me, chaIntroSeen, seeChaIntro } = useStore();
  const bn = lang === "bn";
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [adding, setAdding] = useState(false);
  const [fresh, setFresh] = useState(0); // new skies since my last look
  useEffect(() => { if (!anon) void freshSkies().then(setFresh); }, [anon]);
  const filters: [Filter, string][] = [["all", bn ? "সব" : "All"], ["unread", bn ? "না পড়া" : "Unread"], ["groups", bn ? "গ্রুপ" : "Groups"]];

  return (
    <main className="chats">
      <TopBar />
      <OfflineBanner />
      <h1 className="sr-only">{t(anon ? "navAnon" : "navChats")}</h1>
      {anon && (
        <div className="anon-intro">
          <Mask />
          <p><b>{bn ? "এখানে কেউ তোমার নাম দেখবে না।" : "Nobody sees your name here."}</b>{bn ? "যেকোনো রুমে ঢুকে মন খুলে বলো। কেউ খারাপ ব্যবহার করলে রিপোর্ট বা ব্লক করো।" : "Join any room and say what's on your mind. Report or block anyone who's unkind."}</p>
        </div>
      )}
      <div className="chats-find">
        <div className="find-row">
          <input className="field" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={bn ? "চ্যাট বা মেসেজ খোঁজো" : "Search chats and messages"} aria-label={bn ? "চ্যাট খোঁজো" : "Search chats"} />
          {!anon && <Link to="/sky" className="sky-door" aria-label={fresh ? (bn ? `আকাশ দেখো: ${fresh}টা নতুন আকাশ` : `Same Sky: ${fresh} new skies`) : bn ? "আকাশ দেখো" : "Same Sky"} title={bn ? "আকাশ দেখো" : "Same Sky"}><SkyWindow size={44} fresh={fresh > 0} /></Link>}
        </div>
        {me?.schoolId && !anon && (
          <div className="chats-filter" role="group" aria-label={bn ? "বাছাই" : "Filter"}>
            {filters.map(([k, label]) => <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>)}
            <Link to="/levels" className="levels-btn" aria-label={bn ? "চা-পয়েন্ট ও লেভেল" : "Cha points & levels"}>{me?.role === "teacher" ? "☕" : levelOf(me?.chaPoints).icon}<span className="pill-word"> {bn ? "লেভেল" : "Levels"}</span></Link>
          </div>
        )}
      </div>
      {!anon && !query && me?.role === "student" && chaIntroSeen && <MamaCard />}
      <ChatRows query={query} filter={anon ? "all" : filter} anon={anon} />
      {!me?.schoolId && <p className="rows-none">{t("noSchoolNote")}</p>}
      {me?.schoolId && (
        <button className="fab" onClick={() => setAdding(true)} aria-label={anon ? (bn ? "নতুন বেনামি রুম" : "New anonymous room") : bn ? "নতুন চ্যাট" : "New chat"}>
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H10l-5 4v-4H4zM12 8v5M9.500 10.500h5" /></svg>
        </button>
      )}
      {adding && (anon ? <NewRoom onClose={() => setAdding(false)} /> : <NewChat onClose={() => setAdding(false)} />)}
      {!anon && me?.role === "student" && !chaIntroSeen && (
        <Suspense fallback={null}><ChaIntro onClose={seeChaIntro} /></Suspense>
      )}
    </main>
  );
}

const GROUP_TYPES: { id: GroupType; label: Bi; teacher?: boolean }[] = [
  { id: "friends", label: { bn: "বন্ধুদের গ্রুপ", en: "Friends" } },
  { id: "study", label: { bn: "পড়ার গ্রুপ", en: "Study group" } },
  { id: "coaching", label: { bn: "কোচিং / ব্যাচ", en: "Coaching / batch" }, teacher: true },
  { id: "class", label: { bn: "ক্লাস / সেকশন", en: "Class / section" }, teacher: true },
  { id: "teachers", label: { bn: "শিক্ষকদের গ্রুপ", en: "Teachers only" }, teacher: true },
];
export const groupTypeLabel = (t?: GroupType) => GROUP_TYPES.find((x) => x.id === t)?.label;

/** New chat: search people, keep contacts, start a private chat or make a group. */
function NewChat({ onClose }: { onClose: () => void }) {
  const { t, lang } = useLang();
  const tx = useBi();
  const { me, people, contacts, addContact, removeContact, openDirect, createGroup } = useStore();
  const navigate = useNavigate();
  const bn = lang === "bn";
  const teacher = me?.role === "teacher";
  const [step, setStep] = useState<"people" | "group">("people");
  const [query, setQuery] = useState("");
  const [name, setName] = useState("");
  const [type, setType] = useState<GroupType>(teacher ? "class" : "friends");
  const [ids, setIds] = useState<string[]>([]);
  const go = async (made?: string | Promise<string | undefined>) => { const id = await made; onClose(); if (id) navigate(`/chats/${id}`); };

  const q = query.trim().toLowerCase();
  const found = (list: User[]) => list.filter((u) => !q || u.name.toLowerCase().includes(q));
  // teachers-only groups can only hold teachers
  const allowed = (u: User) => step !== "group" || type !== "teachers" || u.role === "teacher";
  const mine = found(people.filter((u) => contacts.includes(u.id) && allowed(u)));
  const myStudents = teacher ? found(people.filter((u) => u.role === "student" && !contacts.includes(u.id) && (!me?.className || u.className === me.className) && allowed(u))) : [];
  const rest = people.filter((u) => !contacts.includes(u.id) && !myStudents.includes(u) && allowed(u));
  // nothing typed yet: suggest people from my class, so a group can be made without searching
  const sameClass = (u: User) => (!!me?.classLevel && u.classLevel === me.classLevel) || (!!me?.className && u.className === me.className) || (type === "teachers" && u.role === "teacher");
  const others = q ? found(rest) : rest.filter(sameClass).slice(0, 30);
  const pick = (id: string) => setIds(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  const who = (u: User) => (u.role === "teacher" ? t("teacherBadge") : [bn ? "শিক্ষার্থী" : "Student", u.className].filter(Boolean).join(" · "));

  const row = (u: User) => (
    <li key={u.id}>
      <div className="person-row">
        <button className="person" aria-pressed={step === "group" ? ids.includes(u.id) : undefined} onClick={() => (step === "group" ? pick(u.id) : void go(openDirect(u.id)))}>
          <UserPic user={u} />
          <span><b>{u.name}</b><small>{who(u)}</small></span>
          {step === "group" && <i aria-hidden="true">{ids.includes(u.id) ? "✓" : ""}</i>}
        </button>
        {step === "people" && (contacts.includes(u.id)
          ? <button className="contact-btn" onClick={() => removeContact(u.id)} aria-label={bn ? `${u.name} কে কন্টাক্ট থেকে সরাও` : `Remove ${u.name} from contacts`}>✓ {bn ? "কন্টাক্ট" : "Contact"}</button>
          : <button className="contact-btn add" onClick={() => addContact(u.id)} aria-label={bn ? `${u.name} কে কন্টাক্টে রাখো` : `Add ${u.name} to contacts`}>+ {bn ? "কন্টাক্ট" : "Add"}</button>)}
      </div>
    </li>
  );
  const section = (title: string, list: User[]) => list.length ? <><h3 className="rows-title">{title}</h3><ul className="people">{list.map(row)}</ul></> : null;

  return (
    <Sheet title={step === "group" ? (bn ? "নতুন গ্রুপ" : "New group") : bn ? "নতুন চ্যাট" : "New chat"} onClose={onClose}>
      {step === "group" && (
        <div className="form">
          <label>{bn ? "গ্রুপের নাম" : "Group name"}<input className="field" autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder={type === "coaching" ? (bn ? "যেমন: পদার্থ ব্যাচ — বিকেল ৪টা" : "e.g. Physics batch — 4 pm") : type === "teachers" ? (bn ? "যেমন: শাপলা স্কুলের শিক্ষক" : "e.g. Shapla school teachers") : bn ? "যেমন: পরীক্ষার প্রস্তুতি" : "e.g. Exam prep"} /></label>
          <div className="chips-row group-types" role="group" aria-label={bn ? "গ্রুপের ধরন" : "Group type"}>
            {GROUP_TYPES.filter((g) => teacher || !g.teacher).map((g) => <button type="button" key={g.id} aria-pressed={type === g.id} onClick={() => { setType(g.id); setIds([]); }}>{tx(g.label)}</button>)}
          </div>
          {ids.length > 0 && <p className="picked">{bn ? `${ids.length} জন বাছাই করা` : `${ids.length} chosen`}: {ids.map((id) => people.find((u) => u.id === id)?.name).join(", ")}</p>}
        </div>
      )}
      <div className="form">
        <input className="field" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={bn ? "নাম লিখে খোঁজো" : "Search by name"} aria-label={bn ? "মানুষ খোঁজো" : "Search people"} />
      </div>
      {step === "people" && (
        <button className="person new-group" onClick={() => setStep("group")}><span className="pic hue-0" aria-hidden="true">+</span><b>{teacher ? (bn ? "নতুন গ্রুপ (ক্লাস, কোচিং, শিক্ষক)" : "New group (class, coaching, teachers)") : bn ? "নতুন গ্রুপ" : "New group"}</b></button>
      )}
      {section(bn ? "আমার কন্টাক্ট" : "My contacts", mine)}
      {section(bn ? "আমার ক্লাসের শিক্ষার্থী" : "Students in my class", myStudents)}
      {section(q ? (bn ? "খোঁজার ফল" : "Search results") : bn ? "সাজেস্টেড" : "Suggested", others)}
      {!mine.length && !myStudents.length && !others.length && (
        <p className="rows-none">{q ? (bn ? "এই নামে কাউকে পাওয়া যায়নি।" : "Nobody found with that name.") : bn ? "নাম লিখে কাউকে খোঁজো, তারপর + দিয়ে কন্টাক্টে রাখো।" : "Search for someone by name, then tap + to save them as a contact."}</p>
      )}
      {step === "group" && (
        <div className="form sheet-foot">
          <button className="btn btn-block" disabled={!name.trim() || !ids.length} onClick={() => void go(createGroup(name.trim(), ids, type))}>{bn ? "গ্রুপ বানাও" : "Create group"}</button>
          <button className="btn btn-ghost btn-block" onClick={() => { setStep("people"); setIds([]); }}>{t("cancel")}</button>
        </div>
      )}
    </Sheet>
  );
}

function NewRoom({ onClose }: { onClose: () => void }) {
  const { lang } = useLang();
  const { createAnonRoom } = useStore();
  const navigate = useNavigate();
  const bn = lang === "bn";
  const [name, setName] = useState("");
  const make = async () => {
    if (!name.trim()) return;
    const id = await createAnonRoom(name.trim());
    onClose();
    if (id) navigate(`/anon/${id}`);
  };
  return (
    <Sheet title={bn ? "নতুন বেনামি রুম" : "New anonymous room"} onClose={onClose}>
      <form className="form" onSubmit={(e) => { e.preventDefault(); void make(); }}>
        <label>{bn ? "রুমের নাম" : "Room name"}<input className="field" autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder={bn ? "যেমন: রাত জাগা পাখি" : "e.g. Late night thoughts"} /></label>
        <p className="hint" style={{ margin: 0 }}>{bn ? "সবাই এই রুমে ঢুকতে পারবে। কারো নাম দেখা যাবে না, তোমারও না।" : "Everyone can join this room. Nobody's name is shown, yours included."}</p>
        <button className="btn btn-block" disabled={!name.trim()}>{bn ? "রুম খোলো" : "Open room"}</button>
      </form>
    </Sheet>
  );
}
