import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLang } from "../i18n";
import { useStore } from "../data/store";
import { OfflineBanner, TopBar } from "../components/TopBar";
import { ChatRows, type Filter } from "../components/ChatRows";
import { UserPic } from "../components/Avatar";
import { Sheet } from "../components/Sheet";
import { Mask } from "../components/Bubble";

export default function Chats({ anon = false }: { anon?: boolean }) {
  const { t, lang } = useLang();
  const { me } = useStore();
  const bn = lang === "bn";
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [adding, setAdding] = useState(false);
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
        <input className="field" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={bn ? "চ্যাট বা মেসেজ খোঁজো" : "Search chats and messages"} aria-label={bn ? "চ্যাট খোঁজো" : "Search chats"} />
        {me?.schoolId && !anon && (
          <div className="chats-filter" role="group" aria-label={bn ? "বাছাই" : "Filter"}>
            {filters.map(([k, label]) => <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>)}
          </div>
        )}
      </div>
      <ChatRows query={query} filter={anon ? "all" : filter} anon={anon} />
      {!me?.schoolId && <p className="rows-none">{t("noSchoolNote")}</p>}
      {me?.schoolId && (
        <button className="fab" onClick={() => setAdding(true)} aria-label={anon ? (bn ? "নতুন বেনামি রুম" : "New anonymous room") : bn ? "নতুন চ্যাট" : "New chat"}>
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H10l-5 4v-4H4zM12 8v5M9.500 10.500h5" /></svg>
        </button>
      )}
      {adding && (anon ? <NewRoom onClose={() => setAdding(false)} /> : <NewChat onClose={() => setAdding(false)} />)}
    </main>
  );
}

function NewChat({ onClose }: { onClose: () => void }) {
  const { t, lang } = useLang();
  const { people, openDirect, createGroup } = useStore();
  const navigate = useNavigate();
  const bn = lang === "bn";
  const [group, setGroup] = useState(false);
  const [name, setName] = useState("");
  const [ids, setIds] = useState<string[]>([]);
  const go = async (made?: string | Promise<string | undefined>) => { const id = await made; onClose(); if (id) navigate(`/chats/${id}`); };

  return (
    <Sheet title={group ? (bn ? "নতুন গ্রুপ" : "New group") : bn ? "নতুন চ্যাট" : "New chat"} onClose={onClose}>
      {group ? (
        <form className="form" onSubmit={(e) => { e.preventDefault(); if (name.trim() && ids.length) void go(createGroup(name.trim(), ids)); }}>
          <label>{bn ? "গ্রুপের নাম" : "Group name"}<input className="field" autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder={bn ? "যেমন: পদার্থ পরীক্ষার প্রস্তুতি" : "e.g. Physics exam prep"} /></label>
        </form>
      ) : (
        <button className="person" onClick={() => setGroup(true)}><span className="pic hue-0" aria-hidden="true">+</span><b>{bn ? "নতুন গ্রুপ" : "New group"}</b></button>
      )}
      <ul className="people">
        {people.map((u) => (
          <li key={u.id}>
            <button className="person" aria-pressed={group ? ids.includes(u.id) : undefined} onClick={() => (group ? setIds(ids.includes(u.id) ? ids.filter((x) => x !== u.id) : [...ids, u.id]) : void go(openDirect(u.id)))}>
              <UserPic user={u} />
              <span><b>{u.name}</b><small>{u.role === "teacher" ? t("teacherBadge") : bn ? "সহপাঠী" : "Classmate"}</small></span>
              {group && <i aria-hidden="true">{ids.includes(u.id) ? "✓" : ""}</i>}
            </button>
          </li>
        ))}
      </ul>
      {group && <div className="form"><button className="btn btn-block" disabled={!name.trim() || !ids.length} onClick={() => void go(createGroup(name.trim(), ids))}>{bn ? "গ্রুপ বানাও" : "Create group"}</button></div>}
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
