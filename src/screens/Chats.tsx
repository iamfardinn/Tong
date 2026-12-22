import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useLang } from "../i18n";
import { sample, useStore } from "../data/store";
import { OfflineBanner, TopBar } from "../components/TopBar";
import { ChatRows, type Filter } from "../components/ChatRows";
import { UserPic } from "../components/Avatar";
import { Sheet } from "../components/Sheet";

export default function Chats() {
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
      <h1 className="sr-only">{t("navChats")}</h1>
      <div className="chats-find">
        <input className="field" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={bn ? "চ্যাট বা মেসেজ খোঁজো" : "Search chats and messages"} aria-label={bn ? "চ্যাট খোঁজো" : "Search chats"} />
        {me?.schoolId && (
          <div className="chats-filter" role="group" aria-label={bn ? "বাছাই" : "Filter"}>
            {filters.map(([k, label]) => <button key={k} aria-pressed={filter === k} onClick={() => setFilter(k)}>{label}</button>)}
          </div>
        )}
      </div>
      <ChatRows query={query} filter={filter} />
      {!me?.schoolId && <p className="rows-none">{t("noSchoolNote")}</p>}
      {me?.schoolId && (
        <button className="fab" onClick={() => setAdding(true)} aria-label={bn ? "নতুন চ্যাট" : "New chat"}>
          <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.200" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 5h16v11H10l-5 4v-4H4zM12 8v5M9.500 10.500h5" /></svg>
        </button>
      )}
      {adding && <NewChat onClose={() => setAdding(false)} />}
    </main>
  );
}

function NewChat({ onClose }: { onClose: () => void }) {
  const { t, lang } = useLang();
  const { me, openDirect, createGroup } = useStore();
  const navigate = useNavigate();
  const bn = lang === "bn";
  const [group, setGroup] = useState(false);
  const [name, setName] = useState("");
  const [ids, setIds] = useState<string[]>([]);
  // only people from the same school can be messaged
  const people = sample.users.filter((u) => u.schoolId && u.schoolId === me?.schoolId && u.id !== me.id);
  const go = (id?: string) => { onClose(); if (id) navigate(`/chats/${id}`); };

  return (
    <Sheet title={group ? (bn ? "নতুন গ্রুপ" : "New group") : bn ? "নতুন চ্যাট" : "New chat"} onClose={onClose}>
      {group ? (
        <form className="form" onSubmit={(e) => { e.preventDefault(); if (name.trim() && ids.length) go(createGroup(name.trim(), ids)); }}>
          <label>{bn ? "গ্রুপের নাম" : "Group name"}<input className="field" autoFocus maxLength={60} value={name} onChange={(e) => setName(e.target.value)} placeholder={bn ? "যেমন: পদার্থ পরীক্ষার প্রস্তুতি" : "e.g. Physics exam prep"} /></label>
        </form>
      ) : (
        <button className="person" onClick={() => setGroup(true)}><span className="pic hue-0" aria-hidden="true">+</span><b>{bn ? "নতুন গ্রুপ" : "New group"}</b></button>
      )}
      <ul className="people">
        {people.map((u) => (
          <li key={u.id}>
            <button className="person" aria-pressed={group ? ids.includes(u.id) : undefined} onClick={() => (group ? setIds(ids.includes(u.id) ? ids.filter((x) => x !== u.id) : [...ids, u.id]) : go(openDirect(u.id)))}>
              <UserPic user={u} />
              <span><b>{u.name}</b><small>{u.role === "teacher" ? t("teacherBadge") : bn ? "সহপাঠী" : "Classmate"}</small></span>
              {group && <i aria-hidden="true">{ids.includes(u.id) ? "✓" : ""}</i>}
            </button>
          </li>
        ))}
      </ul>
      {group && <div className="form"><button className="btn btn-block" disabled={!name.trim() || !ids.length} onClick={() => go(createGroup(name.trim(), ids))}>{bn ? "গ্রুপ বানাও" : "Create group"}</button></div>}
    </Sheet>
  );
}
